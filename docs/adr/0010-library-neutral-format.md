# 0010 — The page format is library-neutral

Status: Proposed
Date: 2026-11-30

## Context
The captured tldraw records (`research/sync/fixtures/tldraw-records.json`) store ink as a base64 delta encoding (`props.segments[].path`), and TipTap stores rich text as ProseMirror JSON. Writing those into `page.json` would tie every agent, script and future reader to two libraries' internals and their version changes.

## Options considered
### Option A — Mirror the tldraw records as they are
Why not: readers need tldraw's decoder; a tldraw major version can change the encoding (it already changed between majors).

### Option B — Own block and element model, mapped in `core/`
Chosen.

## Decision
`docs/FORMAT.md`: plain point arrays for ink, an own block model for rich text and tables, sorted keys and rounded numbers for small diffs, golden round-trip tests per sample file.

## Consequences
- `core/` carries mappers tldraw ↔ format and TipTap ↔ format, each tested both ways.
- The Yjs docs keep the libraries' native records (fast, no conversion on every edit); the conversion happens when the Mirror is written.

## Evidence
- `docs/FORMAT.md` v0; the captured draw record's `path` field in the fixture.
