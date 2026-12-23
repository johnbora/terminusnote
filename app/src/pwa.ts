import { registerSW } from 'virtual:pwa-register'

/** Registers the offline service worker in the PWA. The Electron build ships without one. */
export function registerServiceWorker(): void {
  if (import.meta.env.VITE_TARGET === 'electron') return
  registerSW({
    immediate: true,
    onNeedRefresh() {
      // F16.1 (P10): show "Update ready — reload"; never reload mid-stroke.
    },
  })
}
