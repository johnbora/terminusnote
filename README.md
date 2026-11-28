# Canvas Notebook — starter kit

Drop these files into an empty repo, then let Claude Code build the app phase by phase from `SPEC.md`.

## 1. Install (Mac)
- Node 22 LTS and pnpm (`corepack enable`)
- git and gitleaks: `brew install git gitleaks`
- Claude Code desktop app
- GitHub Desktop (optional, visual git)

## 2. Create the repo
1. On GitHub, create a new **public** repo, e.g. `canvas-notebook`, with no README.
2. Clone it to your Mac.
3. Copy everything from this kit into the clone, dot-folders included (`.claude`, `.githooks`, `.github`, `.mcp.json`, `.gitignore`).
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
- `.githooks/pre-commit`: blocks any commit containing a secret; runs typecheck once the code exists.
- `.claude/settings.json`: tests, builds and local git run without prompts. Pushing, the paid agent eval, `ant apply` and AWS commands ask first. Force-push and reading `.env` files are blocked.
