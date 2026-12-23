# Spike 1 — Pencil latency: filming protocol

Question: is the web app fast enough under the Pencil, compared with a native app?
Kill criterion and thresholds: `docs/research/P0.5-preregistration.md`, numbers in `docs/research/data/pencil-threshold.json`.

## Before anything else
1. Decide your kill threshold: how many milliseconds slower than native you'd accept. Write it in `docs/research/data/pencil-threshold.json` (`"killMs": 15`, or your number), set `"committedBeforeFilming": true`, commit and push. The analysis gives no verdict without this, so the result can't nudge the rule.

## The three conditions (same look: black ink on white)
| Condition | What | How to open it |
|---|---|---|
| `pencilkit` (a) | Native PencilKit, the baseline | Swift Playgrounds on the iPad → new App → paste `research/latency/PencilBaseline.swift` into ContentView → Run |
| `raw` (b) | Safari's shortest path: pointer events straight to a canvas | `https://<computer-address>:5173/spikes/latency.html` (run `pnpm dev:pwa`; HTTPS setup in `docs/SETUP.md` §4) |
| `tldraw` (c) | TerminusNote's Draw tool | `https://<computer-address>:5173/`, switch to PAPER (status bar), choose DRAW in the command strip |

Open (b) and (c) from the Home Screen app if you've installed it, otherwise in Safari. Note which in the CSV `notes` column.

## Filming
1. iPad flat on a table, brightness at maximum, Low Power Mode off. Note the model (ProMotion 120 Hz or 60 Hz) in the CSV.
2. Phone above the iPad (a stack of books works), camera in **Slow-mo at 240 fps**, framing a 10 cm area of the screen.
3. Per condition, draw **10 straight strokes** across the framed area at a steady, brisk speed. A ruler edge keeps them straight.
4. One video per condition.

## Reading the video
For each stroke, at a frame mid-stroke where the Pencil tip is clearly visible:
1. Note the tip's position on that frame.
2. Step forward frame by frame until the ink's leading end reaches that position.
3. Frames counted = latency in frames. At 240 fps each frame is 4.17 ms.

Write one row per stroke into `docs/research/data/pencil-latency.csv`:
```
condition,stroke,frames,fps,device,ipados,notes
pencilkit,1,5,240,iPad Pro 11 M4,26.1,
raw,1,8,240,iPad Pro 11 M4,26.1,home screen app
tldraw,1,10,240,iPad Pro 11 M4,26.1,home screen app
```

## Verdict
```
node research/latency/analyze.mjs
```
It prints medians and 90th percentiles per condition, the gaps (tldraw vs native, tldraw vs raw) and the verdict:
- **keep:** within your threshold.
- **change:** within the threshold vs native, but tldraw adds more than `changeMs` over the raw canvas, so the fix is inside the app.
- **kill:** further behind native than your threshold, so the iPad side needs a native app; the SPEC changes.

Commit the CSV and `research/latency/results/latency.json`. Keep the videos out of the repo unless you want them public; they show only the screen and the Pencil.

The raw page also shows the Pencil's event rate (events and coalesced samples per second) and whether Safari offers predicted events. Note both in the CSV `notes` column once per device.
