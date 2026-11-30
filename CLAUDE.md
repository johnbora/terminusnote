# TerminusNote

Personal infinite-canvas notebook (Electron desktop + iPad PWA): ink, nested tables, PDF printouts, vector export, S3 sync, an MCP server and a Claude agent.
Requirements live in `SPEC.md`. Read it in full before starting any phase.

## Working rules
- One phase at a time (SPEC §8). Plan first, build only after approval, stop at the end of the phase and report as §8 specifies. Use `/phase P<n>`.
- Branch per phase: `phase/p<n>-<slug>`. Small commits, clear messages. Never commit to `main` directly; open a PR with the template.
- Ask before adding any dependency not listed in SPEC §3.
- Significant decisions and deviations → ADR (`/adr`). Phase close → journal draft (`/journal`).
- Changes to the in-app agent's instructions or MCP tool descriptions → `/agent-prompt-change` (eval before and after).
- The repo is public: synthetic data only. Never commit secrets, real notebook content or third-party reference images.
- `core/` stays free of React, Electron and DOM imports. UI and agent actions share one ops implementation in `core/`.
- Telemetry is metadata only (SPEC F15.1).
- Read current docs for the installed version before using an API (SPEC §2). Do not rely on memory.
- The owner develops on Windows. Every script and command must work on Windows and macOS: no bash-only package.json scripts, no hard-coded `/` paths in Node code (use `path`).
- MCP servers for development are in `.mcp.json`. Playwright MCP drives the running app for UI checks.

## Commands
Exact and current. Run from the repo root.
- install: `corepack enable` then `pnpm install`
- dev desktop: `pnpm dev:desktop`
- dev PWA: `pnpm dev:pwa` (http://localhost:5173; HTTPS on the LAN after `pnpm certs`)
- test: `pnpm test` (Vitest: core + app)
- e2e: `pnpm e2e` (Playwright: Chromium, WebKit, PWA build) · `pnpm e2e:desktop` (Electron; on Linux wrap in `xvfb-run --auto-servernum`)
  - Containers with a preinstalled Chromium and no WebKit: `PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium pnpm e2e --project chromium --project pwa`
- checks: `pnpm typecheck` · `pnpm lint` · `pnpm format:check`
- bench: `pnpm bench` (writes `bench/results/*.json` and `metrics.json`)
- build: `pnpm build`
- icons: `node app/scripts/render-icons.mjs` (after editing `app/public/icon.svg`)
- research (P0.5): `pnpm --filter @terminusnote/research test` (unit tests) · `node research/sync/sim.mjs --mode both --seeds 10000` (~16 min) · `node research/sync/growth.mjs` · `node research/claim/check.mjs` · `node research/latency/analyze.mjs` · `node research/onenote/stats.mjs`
- spike pages (dev server only): `/spikes/tables.html`, `/spikes/latency.html`

## Repo map
- `core/` — platform-neutral TypeScript. `test/boundaries.test.ts` enforces no React/Electron/tldraw/Node imports.
- `app/` — React renderer (PWA + Electron window). `src/design/` tokens, contrast, theme, fonts · `src/chrome/` command strip, status bar, command line · `src/canvas/` grid · `e2e/` Playwright · `vite.config.ts` PWA build.
- `desktop/` — Electron main + preload (`src/`), `electron.vite.config.ts` (renderer built from `app/`), `e2e/`.
- `site/` — Astro portfolio skeleton.
- `bench/` — lab benchmarks (`boot/`), `aggregate.mjs`, `results/`.
- `research/` — P0.5 spikes: `sync/` (fault simulation, growth), `claim/` (model check), `latency/` (Pencil kit), `onenote/` (export + aggregate stats). Personal data never enters it.
- `app/spikes/` + `app/src/spikes/` — dev-only spike pages, not in production builds.
- `scripts/certs.mjs` — mkcert certificates for iPad HTTPS.
- `docs/` — SETUP, FORMAT (page format v0), DECISIONS + `adr/`, `journal/`, `research/` (pre-registration, protocols, results, data), LICENSES.
- `.github/workflows/ci.yml` — CI.

## Status
Current phase: P0 and P0.5 in review (pull requests open). Waiting on the owner: Pencil latency measurement, OneNote statistics, OneNote task timings. Next: P1. Update at the end of every phase.
