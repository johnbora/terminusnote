# 0008 — Nested tables: TipTap TableKit inside a tldraw shape (spike passed)

Status: Proposed
Date: 2026-11-30

## Context
F3 needs tables nested to any depth, with merged and split cells, inside a canvas note block. The SPEC planned to test this at the start of P2; P0.5 moved the test forward with seven pre-registered checks (`docs/research/P0.5-preregistration.md`).

## Options considered
### Option A — TipTap 3 TableKit (prosemirror-tables) in a tldraw shape
Chosen: all seven checks pass in Chromium.

### Option B — Custom recursive table component
Why not now: it was the fallback if A failed. A passed, and B would mean rebuilding selection, merge/split and keyboard handling that prosemirror-tables already has.

## Decision
- F3 builds on the spike's approach: a `note-block` shape with an HTML container, a TipTap editor (the same 3.35.1 tldraw already ships), editable only while tldraw's editing state is on, and pointer events stopped from reaching tldraw while editing.
- The stored form is TipTap's JSON inside the tldraw record for now; `docs/FORMAT.md` defines the library-neutral block model the Mirror writes.

## Consequences
- Open before P2 closes: the same checks by hand on the real iPad with the Pencil and the on-screen keyboard, and WebKit in CI.
- prosemirror-tables merges cell contents when merging, so a merge across cells that hold nested tables concatenates them. Acceptable; flagged for the F3 UI (confirm before merging cells with content).
- Column resizing was off in the spike (`resizable: false`); F3 needs to test it under tldraw's zoom transform.

## Evidence
- `app/e2e/spike-tables.spec.ts` (6 tests covering the 7 checks): pass in Chromium in the build container; WebKit result in CI on the P0.5 pull request.
- `app/src/spikes/tables/NoteBlockShape.tsx`.
