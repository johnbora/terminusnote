import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { ManifestOptions } from 'vite-plugin-pwa'

const certDir = fileURLToPath(new URL('../certs/', import.meta.url))

/**
 * HTTPS for the dev and preview servers when `pnpm certs` has created mkcert
 * certificates in certs/. The iPad needs a secure context for the microphone,
 * service worker and OPFS (SPEC §8 P0). TN_HTTP=1 forces plain http (tests).
 */
export function devHttps(): { key: Buffer; cert: Buffer } | undefined {
  if (process.env.TN_HTTP === '1') return undefined
  const key = `${certDir}dev-key.pem`
  const cert = `${certDir}dev.pem`
  if (!existsSync(key) || !existsSync(cert)) return undefined
  return { key: readFileSync(key), cert: readFileSync(cert) }
}

export const manifest: Partial<ManifestOptions> = {
  name: 'TerminusNote',
  short_name: 'TerminusNote',
  description: 'Infinite-canvas notebook: ink, nested tables, idea trees.',
  display: 'standalone',
  orientation: 'any',
  background_color: '#121A2A',
  theme_color: '#171F30',
  start_url: '.',
  icons: [
    { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}
