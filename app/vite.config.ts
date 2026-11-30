import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { devHttps, manifest } from './vite.shared.ts'

// PWA build of the renderer (iPad, browsers). The Electron build is in desktop/.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        // tldraw's bundle and fonts exceed Workbox's 2 MB default.
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
      },
    }),
  ],
  // The dep pre-bundler cannot resolve @tldraw/assets' `?url` imports; Vite serves them directly.
  optimizeDeps: { exclude: ['@tldraw/assets'] },
  server: { host: true, port: 5173, strictPort: true, https: devHttps() },
  preview: { host: true, port: 4173, strictPort: true, https: devHttps() },
  build: { chunkSizeWarningLimit: 6000 },
})
