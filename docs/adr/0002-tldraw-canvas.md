# 0002 — tldraw SDK for the canvas

Status: Proposed
Date: 2026-11-28

## Context
The canvas needs pressure-sensitive pen input with palm rejection, selection, snapping, undo, custom shapes with HTML content (note blocks, F3), shape bindings for ports and wires (F7), and SVG export (F5), all inside the F14.6 responsiveness budgets.

## Options considered
### Option A — tldraw SDK
Chosen.

### Option B — Custom DOM/SVG canvas
Why not: months of work to reach parity on pen handling, hit testing, snapping and undo before any TerminusNote feature exists, with the F14.6 budgets at risk throughout.

### Option C — Excalidraw
Why not: custom shapes hosting rich HTML editors (TipTap note blocks) and port-based bindings are poorly supported, and both are core to F3 and F7.

## Decision
tldraw 5.6.2 with its default UI hidden (`hideUi`). The TerminusNote chrome (F14.3) is built on the editor API. tldraw's fonts, icons and translations are self-hosted through `@tldraw/assets` (`imports.vite`), so the PWA works offline and Electron makes no CDN requests.

## Consequences
- **License:** tldraw requires a license key for production use on a non-localhost HTTPS domain; without one the editor stops rendering after 5 seconds. Development and `localhost` need no key. The owner applies for the free hobby license (non-commercial, discretionary approval, watermark stays). The key is read from `VITE_TLDRAW_LICENSE_KEY`.
- **Upgrades:** tldraw's API changes across majors; SPEC §2 requires reading the installed version's docs (`node_modules/tldraw/DOCS.md`).
- `@tldraw/assets` is added: tldraw's own asset package, same version as `tldraw`.
- Vite's dependency pre-bundler cannot resolve `@tldraw/assets`' `?url` imports, so both Vite configs exclude it from `optimizeDeps`.

## Evidence
- `app/e2e/boot.spec.ts`: boot, tool switching and a pen stroke on the canvas.
- tldraw `DOCS.md` (5.6.2): "License key", "Static assets".
