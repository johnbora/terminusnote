# Third-party licenses

TerminusNote's own code is MIT licensed (`LICENSE`). It depends on the packages below. Versions are the ones in `pnpm-lock.yaml` at the time of writing.

## Shipped in the app
| Package | Version | License | Notes |
|---|---|---|---|
| tldraw | 5.6.2 | tldraw license | Production use on a non-localhost domain needs a license key. A free hobby license is available for non-commercial projects (watermark stays). See ADR 0002. |
| @tldraw/assets | 5.6.2 | tldraw license | tldraw's fonts, icons and translations, self-hosted. |
| react, react-dom | 19.3.1 | MIT | |
| workbox-window | 7.4.1 | MIT | Service worker registration (PWA). |
| electron | 45.5.0 | MIT | Desktop runtime; bundles Chromium (BSD-style and others, listed in Electron's `LICENSES.chromium.html`). |
| @fontsource/ibm-plex-sans-condensed | 5.3.0 | OFL-1.1 | UI font. |
| @fontsource/ibm-plex-mono | 5.3.0 | OFL-1.1 | Numeric and command-line font. |
| @fontsource/barlow-condensed | 5.3.0 | OFL-1.1 | Display font. |

## Build and test tools
| Package | Version | License |
|---|---|---|
| vite | 8.4.0 | MIT |
| @vitejs/plugin-react | 6.3.0 | MIT |
| vite-plugin-pwa | 2.0.0 | MIT |
| workbox-build | 7.4.1 | MIT |
| electron-vite | 6.0.0 | MIT |
| astro | 7.4.13 | MIT |
| typescript | 6.0.3 | Apache-2.0 |
| eslint | 10.16.0 | MIT |
| typescript-eslint | 8.74.0 | MIT |
| prettier | 3.10.1 | MIT |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.65.1 | Apache-2.0 |
