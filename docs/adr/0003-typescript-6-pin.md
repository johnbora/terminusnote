# 0003 — Pin TypeScript 6.0.3

Status: Proposed
Date: 2026-11-28

## Context
SPEC §3 requires strict TypeScript. The newest release is TypeScript 7.0.2, the native compiler. The linter, typescript-eslint 8.74.0, declares a peer range of `typescript >=4.8.4 <6.1.0`.

## Options considered
### Option A — TypeScript 7.0.2
Why not: outside typescript-eslint's supported range.

### Option B — TypeScript 7 with a different linter (oxlint or Biome)
Why not: adds dependencies the SPEC doesn't list and drops typescript-eslint's rules.

### Option C — TypeScript 6.0.3
Chosen.

## Decision
`typescript` pinned to exactly 6.0.3 at the workspace root. Revisit when typescript-eslint supports TypeScript 7.

## Consequences
- Slower type checks than the native compiler.
- The dependency updater (Renovate, P10) must not bump TypeScript's major version automatically.

## Evidence
- `npm view typescript-eslint@8.74.0 peerDependencies` → `typescript: >=4.8.4 <6.1.0` (checked 2026-11-28).
