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

## 2. Clone and install
1. Clone `johnbora/terminusnote` (GitHub Desktop: File → Clone repository).
2. In the clone, turn on the commit checks once:
   ```
   git config core.hooksPath .githooks
   ```
3. Install dependencies:
   ```
   corepack enable
   pnpm install
   ```

## 3. Run the app
| Command | Does |
|---|---|
| `pnpm dev:pwa` | Web app dev server at http://localhost:5173 (HTTPS when certificates exist, see below) |
| `pnpm dev:desktop` | Electron app with hot reload |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm e2e` | Browser tests: Chromium, WebKit, and the PWA production build |
| `pnpm e2e:desktop` | Builds the desktop app and runs the Electron start test |
| `pnpm typecheck` · `pnpm lint` · `pnpm format:check` | The checks CI runs |
| `pnpm build` | Builds every package |
| `pnpm bench` | Lab benchmarks; results in `bench/results/` |

First run of the browser tests: `pnpm --filter @terminusnote/app exec playwright install chromium webkit`.

## 4. Test on the iPad over HTTPS
The iPad needs HTTPS for the microphone, the service worker and offline storage.
1. Create a certificate for this computer (needs mkcert from step 1):
   ```
   pnpm certs
   ```
   It covers `localhost`, this computer's network addresses and `<computer-name>.local`, and prints the address to open. Re-run it after the computer's network address changes.
2. One time on the iPad: send `rootCA.pem` to the iPad (the command prints its location), open it, install the profile under **Settings → General → VPN & Device Management**, then turn on full trust under **Settings → General → About → Certificate Trust Settings**.
3. Start the dev server: `pnpm dev:pwa`. Allow Node through Windows Firewall on private networks when Windows asks.
4. In Safari on the iPad, open `https://<computer-address>:5173`. Share → **Add to Home Screen** installs it as an app.

Use the dev server for iPad testing. A production build served on a network address counts as production to tldraw and stops drawing after 5 seconds without a license key; `localhost` is exempt.

## 5. Troubleshooting
- **Electron fails with "Electron failed to install correctly".** pnpm skipped Electron's download script. Run `node node_modules/electron/install.js` inside `desktop/`.
- **Port 5173 already in use.** Another dev server is running. Stop it, or close the old terminal.
- **The iPad shows a certificate warning.** Step 2 of section 4 isn't finished, or the computer's address changed: run `pnpm certs` again and restart the dev server.

## 6. Build with Claude Code
1. Open the folder in Claude Code. Approve the Playwright MCP server when asked.
2. Type `/phase P0`.
3. Read the plan, approve it, let it build.
4. Review the pull request on GitHub, merge, then `/phase P1`. Repeat.

## Claude Code commands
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
