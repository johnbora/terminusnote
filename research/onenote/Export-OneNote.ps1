<#
.SYNOPSIS
    Exports your OneNote pages through Microsoft Graph for TerminusNote P0.5 research. Read-only.

.DESCRIPTION
    Saves every page's HTML (plus handwriting as InkML where present) to a folder OUTSIDE the
    repository. Nothing is uploaded anywhere. `node research/onenote/stats.mjs` then reads that
    folder and writes aggregate numbers only; those are what get committed.

    One-time setup:
        Install-Module Microsoft.Graph.Authentication -Scope CurrentUser

    Sign-in uses Microsoft's own Graph PowerShell app with the read-only Notes.Read permission.
    Untested in the build container (no Microsoft account there): first run is the test.

.PARAMETER OutDir
    Where pages are saved. Default: $HOME\TerminusNote-research\onenote-export
    Refuses any folder inside the repository.

.PARAMETER MaxPages
    Stop after this many pages. Default 0 = all pages.

.EXAMPLE
    pwsh -File research/onenote/Export-OneNote.ps1
.EXAMPLE
    pwsh -File research/onenote/Export-OneNote.ps1 -MaxPages 50
#>
[CmdletBinding()]
param(
    [string]$OutDir = (Join-Path $HOME 'TerminusNote-research\onenote-export'),
    [int]$MaxPages = 0
)

$ErrorActionPreference = 'Stop'
$graph = 'https://graph.microsoft.com/v1.0'

# Personal notes never go inside the public repository.
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$target = [IO.Path]::GetFullPath($OutDir)
if ($target.StartsWith($repoRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw "OutDir is inside the repository ($repoRoot). Choose a folder outside it."
}

Import-Module Microsoft.Graph.Authentication
Connect-MgGraph -Scopes 'Notes.Read' -NoWelcome
New-Item -ItemType Directory -Force -Path $target | Out-Null

function Invoke-Graph([string]$Uri, [switch]$Raw) {
    for ($attempt = 1; $attempt -le 6; $attempt++) {
        try {
            if ($Raw) { return Invoke-MgGraphRequest -Method GET -Uri $Uri -OutputType HttpResponseMessage }
            return Invoke-MgGraphRequest -Method GET -Uri $Uri
        } catch {
            # OneNote throttles heavily (429); back off and retry.
            if ($attempt -eq 6) { throw }
            Start-Sleep -Seconds ([math]::Min(60, 5 * $attempt))
        }
    }
}

function Get-All([string]$Uri) {
    $items = @()
    while ($Uri) {
        $resp = Invoke-Graph $Uri
        $items += $resp.value
        $Uri = $resp.'@odata.nextLink'
    }
    return $items
}

# Iterate per section: listing /me/onenote/pages directly fails on large accounts.
$sections = Get-All "$graph/me/onenote/sections?`$select=id&`$top=100"
Write-Host ("Sections: {0}" -f $sections.Count)

$count = 0
foreach ($section in $sections) {
    $pages = Get-All "$graph/me/onenote/sections/$($section.id)/pages?`$select=id&`$top=100"
    $dir = Join-Path $target ($section.id -replace '[^A-Za-z0-9-]', '_')
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    foreach ($page in $pages) {
        $file = Join-Path $dir (($page.id -replace '[^A-Za-z0-9-]', '_') + '.page')
        if (Test-Path -LiteralPath $file) { $count++; continue }   # resumable
        $resp = Invoke-Graph "$graph/me/onenote/pages/$($page.id)/content?includeInkML=true" -Raw
        $contentType = $resp.Content.Headers.ContentType.ToString()
        $body = $resp.Content.ReadAsStringAsync().Result
        # File format read by stats.mjs: a Content-Type line, a blank line, then the body.
        [IO.File]::WriteAllText($file, "Content-Type: $contentType`r`n`r`n$body", [Text.UTF8Encoding]::new($false))
        $count++
        if ($count % 25 -eq 0) { Write-Host ("Pages saved: {0}" -f $count) }
        if ($MaxPages -gt 0 -and $count -ge $MaxPages) { break }
    }
    if ($MaxPages -gt 0 -and $count -ge $MaxPages) { break }
}

Write-Host ''
Write-Host ("Saved {0} pages to {1}" -f $count, $target)
Write-Host 'Next: node research/onenote/stats.mjs (writes aggregate numbers only)'
