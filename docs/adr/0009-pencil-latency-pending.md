# 0009 — iPad as a web app: pending the Pencil latency measurement

Status: Proposed — waiting for the owner's measurement
Date: 2026-11-30

## Context
SPEC §3 runs the iPad side as a PWA in Safari. If Safari adds too much lag under the Pencil compared with native PencilKit, writing feels worse than OneNote and the iPad side needs a native app. This is the most consequential open question in the project, and only a real iPad can answer it.

## Options considered
### Option A — PWA in Safari (current SPEC)
Keep if the measurement passes.

### Option B — Native iPad app (Swift, PencilKit) sharing `core/` through a JavaScript engine or a port
Adopt if the measurement fails the owner's threshold.

### Option C — PWA, with the drawing path rewritten outside tldraw
Adopt if Safari itself is fast enough but tldraw's drawing path adds the lag (the "change" outcome).

## Decision
Pending. Protocol: `docs/research/pencil-latency.md`. The owner commits the threshold in `docs/research/data/pencil-threshold.json` before filming; `research/latency/analyze.mjs` returns keep / change / kill.

## Consequences
- P1 can start on desktop-first work, but its pull request should not merge before this verdict: P1's pen pipeline depends on it.

## Evidence
To come: `docs/research/data/pencil-latency.csv`, `research/latency/results/latency.json`.
