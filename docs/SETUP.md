# TerminusNote — setup

How this repo is set up and built, phase by phase, from `SPEC.md`.

## 1. Install

### Windows (owner's dev machine)
- Git for Windows (Claude Code and the commit hook use its bash): `winget install Git.Git`
- Node 26 LTS: `winget install OpenJS.NodeJS.LTS`, then `corepack enable` for pnpm
- gitleaks: `winget install gitleaks`, then restart GitHub Desktop so it sees it
- mkcert, for HTTPS on the LAN so the iPad can test the app: `winget install FiloSottile.mkcert`
- Claude Code desktop app, GitHub Desktop

### macOS
- `brew install git node gitleaks mkcert`, then `corepack enable`
- Claude Code desktop app, GitHub Desktop (optional)

### iPad testing from the dev machine
- The dev server serves HTTPS on the LAN with an mkcert certificate. Microphone, service worker and offline storage only work on HTTPS.
- Install mkcert's root certificate on the iPad once: send `rootCA.pem` (location: `mkcert -CAROOT`) to the iPad, install the profile in Settings, then enable it under Settings → General → About → Certificate Trust Settings.
- Allow Node through Windows Firewall on private networks when Windows asks.
- Phase reviews can also use the HTTPS preview URL Vercel builds for each branch (from P10).

## 2. Create the repo
1. On GitHub, create a new **public** repo named `terminusnote` (done: github.com/johnbora/terminusnote).
2. Clone it (GitHub Desktop: File → Clone repository).
3. Copy everything from this kit into the clone, dot-folders included (`.claude`, `.githooks`, `.github`, `.mcp.json`, `.gitignore`, `.gitattributes`). Do not copy a `.git` folder from anywhere else.
4. Put your name in `LICENSE`.
5. In the clone, turn on the commit checks:
   ```
   git config core.hooksPath .githooks
   ```
6. Commit on `main` ("Starter kit") and push.

## 3. Build
1. Open the folder in Claude Code. Approve the Playwright MCP server when asked.
2. Type `/phase P0`.
3. Read the plan, approve it, let it build.
4. Review the pull request on GitHub, merge, then `/phase P1`. Repeat.

## Commands in this kit
| Command | Does |
|---|---|
| `/phase P<n>` | Plans, builds and closes one phase from SPEC §8 |
| `/adr` | Writes a decision record and indexes it |
| `/journal` | Drafts the phase journal entry for you to rewrite |
| `/agent-prompt-change` | Changes the in-app agent with an eval before and after |

## Accounts, by phase
| Phase | Account |
|---|---|
| P0 | GitHub |
| P5 | AWS, Grafana Cloud (free tier) |
| P8 | Anthropic API key (Claude Console), billed separately from your Claude plan |
| Before first web deploy | tldraw hobby license key |
| P10–P11 | Vercel |
| P8 (optional) | Accounts for any outside MCP servers you connect (GitHub, Notion, Google Drive) |

## What the safety settings do
- `.githooks/pre-commit`: blocks any commit containing a secret; runs typecheck once the code exists. Runs under Git's bash on Windows too.
- `.claude/settings.json`: tests, builds and local git run without prompts. Pushing, the paid agent eval, `ant apply` and AWS commands ask first. Force-push and reading `.env` files are blocked.
