/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

import type { Editor } from 'tldraw'

declare global {
  interface ImportMetaEnv {
    /** Set to 'electron' by the desktop renderer build. */
    readonly VITE_TARGET?: 'electron'
    readonly VITE_TLDRAW_LICENSE_KEY?: string
  }

  interface Window {
    /** Dev builds only: the editor, for end-to-end tests and debugging. */
    tnEditor?: Editor
  }
}
