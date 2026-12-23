# 0001 — Electron for the desktop app

Status: Proposed
Date: 2026-11-28

## Context
The desktop app runs on Windows and macOS and shares its renderer with the iPad PWA. Vector PDF export (SPEC F5) and the layout-cache SVG serializer depend on text and table layout being identical wherever the app runs. The desktop app also needs filesystem access for linked folders and the local Mirror (F8, F9.1) and the OS keychain for sync credentials (F6).

## Options considered
### Option A — Electron
Chosen.

### Option B — Tauri 2
Why not: Tauri renders with the system web view (WebView2 on Windows, WKWebView on macOS), so layout and font metrics differ between the two desktops. The layout-cache serializer would need per-engine handling on desktop as well as on the iPad. Tauri also has no cross-platform print-to-PDF equivalent of `webContents.printToPDF`.

### Option C — PWA only, no desktop shell
Why not: no filesystem access for linked folders and the Mirror, no keychain (Electron `safeStorage`), no vector PDF export through `printToPDF`.

## Decision
Electron 45 built with electron-vite 6. The main process and preload live in `desktop/src`. The window content is the same React renderer as the PWA (`app/`), built without a service worker.

## Consequences
- Large installers (Chromium is bundled).
- Two engines to support: Chromium on desktop, WebKit on the iPad. Playwright runs both in CI.
- Security posture is ours to maintain. P0 sets context isolation, a sandboxed preload, no Node in the renderer, https-only external links and no in-app navigation. A content security policy and the full threat model land in P10 (F16.6).

## Evidence
- `desktop/e2e/electron.spec.ts`: the window opens with the canvas and no service worker (passes locally under xvfb and in CI).
- `desktop/src/main/index.ts`: `webPreferences`.
