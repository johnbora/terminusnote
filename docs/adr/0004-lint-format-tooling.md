# 0004 — ESLint, typescript-eslint and Prettier

Status: Proposed
Date: 2026-11-28

## Context
SPEC §3 doesn't name a linter or formatter. The repo is public portfolio evidence (F13), and CI must fail on lint or format drift. The owner approved adding these tools at the P0 plan gate.

## Options considered
### Option A — ESLint 10 (flat config) + typescript-eslint 8 + Prettier 3
Chosen.

### Option B — Biome
Why not: one tool, but fewer TypeScript-specific rules and a smaller ecosystem; not the option approved.

### Option C — No linter
Why not: weaker code-quality evidence for a public repo, and no automated guard for the SPEC §9 rules that lint can enforce later.

## Decision
- `eslint.config.js`: `@eslint/js` recommended + `typescript-eslint` recommended. `no-undef` is off for TypeScript (the compiler checks names).
- Prettier: 100 columns, single quotes, no semicolons, trailing commas. Markdown is excluded so documents stay as written.
- CI runs `pnpm lint` and `pnpm format:check`.

## Consequences
- Two tools to keep in step.
- TypeScript is pinned below 6.1 for typescript-eslint (ADR 0003).

## Evidence
- `eslint.config.js`, `.prettierrc.json`, `.github/workflows/ci.yml` (job `checks`).
