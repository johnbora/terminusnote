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
Filled in during P0. Keep exact and current.
- install:
- dev desktop:
- dev PWA:
- test:
- e2e:
- bench:
- build:

## Repo map
Filled in during P0 (SPEC §4).

## Status
Current phase: P0, not started. Update at the end of every phase.
