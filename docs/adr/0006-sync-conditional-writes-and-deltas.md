# 0006 — Sync: conditional writes for every device, delta uploads, coalesced binding

Status: Proposed
Date: 2026-11-30

## Context
SPEC F6 as first written: each device uploads its full Yjs state to its own S3 key; human devices write unconditionally; agent instances sharing a key use If-Match. P0.5 tested it with a seeded fault simulation (`research/sync/sim.mjs`: dropped requests, dropped responses, duplicates, reordering, 10,000 seeds) and a six-month growth simulation driven by captured tldraw change rates (`research/sync/growth.mjs`).

## Options considered
### Option A — SPEC v1: unconditional writes for human devices
Why not: fails the pre-registered kill criterion. 18 of 10,000 seeds never converged; 4 lost a record that was never deleted; 7 left S3 without data a device held. Mechanism, confirmed by replaying seed 853: a delayed duplicate of an older upload lands after a newer one and overwrites it; the device has nothing new to send, so its latest data never reaches the others.

### Option B — v2: every write conditional (If-Match / If-None-Match)
Passes: 10,000 of 10,000 seeds converged, 0 lost records, 0 corrupted values, 0 S3 durability failures, healing in at most 2 rounds.

### Option C — Full-state uploads (as in A and B) vs delta uploads
Full-state uploads send the whole page each time: 2.48 MB for a typical six-month page, 17.35 MB for a heavy one. A whole session's changes encode to 49–55 KB (typical) and 150–187 KB (heavy), 50–100× less.

## Decision
- Every S3 write is conditional, for every device.
- Pushes upload deltas as new keys (`d-<seq>.yupd`, If-None-Match: *); a device compacts its own deltas into a conditional `snapshot.ystate` past 1 MB or 200 files.
- The binding writes one `Y.Map.set` per record per finished gesture (flushed at least every 250 ms), not every tldraw store change, and never splits records into per-property maps.
- Before P5 builds this, the simulation is extended to the delta + compaction design and must pass the same criteria.

## Consequences
- **Delete vs edit:** a concurrent edit wins over a delete (Y.Map semantics). In the simulation's deliberately high-contention workload, 25 % of deletes were undone this way. Real rates will be far lower (one person, rarely editing the same shape on two devices at once), but SYNC.md documents it and page history (F16.5) recovers.
- **Growth is not the risk:** encoded state stays below the live content size (2.45–2.48 MB vs 2.60 MB typical; 17.1–17.4 MB vs 18.2 MB heavy) because Yjs compacts deleted history. Load: 16–19 ms typical, 125–149 ms heavy, inside the 500 ms change threshold. Per-property maps loaded in 465 ms on the heavy page, close to it.
- **Capture finding:** tldraw emits one store change per pointer move while drawing (20/60/150/400 changes for 20/60/150/400 moves); a 30-move drag emitted 19; typing 48 characters emitted 33.

## Evidence
- `research/sync/results/sim-v1.json`, `sim-v2.json` (10,000 seeds each, ~8 minutes each in the build container).
- `research/sync/results/growth.json`; `research/sync/fixtures/tldraw-records.json`.
