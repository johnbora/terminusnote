# Raw material — your OneNote notebooks, measured

Goal: design for how you actually use OneNote, not for memory. Your notes stay on your PC; only numbers are committed.

## Run it (Windows, PowerShell 7)
1. One time: `Install-Module Microsoft.Graph.Authentication -Scope CurrentUser`
2. Export (read-only, saves to `%USERPROFILE%\TerminusNote-research\onenote-export`, never inside the repo):
   ```
   pwsh -File research/onenote/Export-OneNote.ps1
   ```
   A browser window asks you to sign in to Microsoft and allow "Read your OneNote notebooks". Large notebooks take a while because OneNote limits request rates; the script resumes where it stopped. `-MaxPages 50` tries a small sample first.
3. Measure:
   ```
   node research/onenote/stats.mjs
   ```
   This writes `docs/research/data/onenote-stats.json`.
4. Read that file before committing it. It holds counts and distributions only (a test enforces this: `pnpm --filter @terminusnote/research test`).

## What it measures
- Pages; share of pages with tables, nested tables, handwriting, PDF printouts, images.
- Tables per page, deepest nesting per page, a histogram of nesting depth, rows and cells per row, how many tables use merged cells.
- Handwriting strokes per page and points per stroke.
- Text characters per page, outlines (text containers) per page, images and PDF objects per page.
- How far content spreads across the page (width and height in pixels): the canvas size you really use.

## How the numbers are used
- `docs/FORMAT.md` sample files are reshaped to match your distributions.
- Performance budgets (SPEC §9) are checked against your real page sizes, not guesses.
- The table spike's depth-6 target is checked against your deepest real nesting.

Untested against a real account from the build container; your first run is the test. If the export fails, the error text is enough to fix it.
