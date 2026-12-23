# 0005 — Muted UI text raised to #8A95AE

Status: Proposed
Date: 2026-11-28

## Context
SPEC F14.2 requires every text/background pair to meet WCAG AA. The earlier draft palette used `#6B7793` for secondary text. On the chrome background `#171F30` it measures 3.67:1, below the 4.5:1 AA minimum for body text. The status bar's coordinates and labels are essential information, not decoration.

## Options considered
### Option A — Keep `#6B7793` for "non-essential" text
Why not: status-bar labels, coordinates and hints are needed to use the app.

### Option B — Use the main text colour for everything
Why not: loses the visual hierarchy between labels and values.

### Option C — Raise muted text to `#8A95AE`
Chosen: 5.79:1 on the canvas, 5.48:1 on chrome, 4.98:1 on raised chrome.

## Decision
`muted` is `#8A95AE` in MODEL and `#5E5E5E` in PAPER. `tokens.test.ts` checks every text colour against every surface (4.5:1), and every accent and trace colour against every surface (3:1, WCAG 1.4.11).

## Consequences
- Any new token or surface must be added to `CONTRAST_PAIRS`; the test fails otherwise.
- The accent red is for graphics and states only: at 3.8:1 on chrome it passes 3:1 but not 4.5:1.

## Evidence
- `app/src/design/tokens.test.ts` (passes).
