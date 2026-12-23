import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { resolve } from 'node:path'
import { VitePWA } from 'vite-plugin-pwa'

// Main and preload build from desktop/src. The window content is the same renderer
// as the PWA (app/), built without a service worker. Paths resolve from desktop/.
const appDir = resolve('../app')

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    root: appDir,
    base: './',
    plugins: [react(), VitePWA({ disable: true, injectRegister: false })],
    define: { 'import.meta.env.VITE_TARGET': JSON.stringify('electron') },
    // Same reason as app/vite.config.ts: serve @tldraw/assets' `?url` imports directly.
    optimizeDeps: { exclude: ['@tldraw/assets'] },
    build: {
      outDir: resolve('out/renderer'),
      chunkSizeWarningLimit: 6000,
      rollupOptions: { input: resolve(appDir, 'index.html') },
    },
  },
})
