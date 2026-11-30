/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

import type { Editor as TipTapEditor } from '@tiptap/core'
// Brings TipTap's table commands (setCellSelection, splitCell, …) into the command types.
import type {} from '@tiptap/extension-table'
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
    /** P0.5 table spike page only (spikes/tables.html). */
    tnSpike?: {
      tiptap: (shapeId: string) => TipTapEditor | undefined
      /** Round trip through the tldraw store: snapshot, clear, load. */
      roundTrip: () => void
      /** A fresh headless TipTap editor built from the stored props, for comparison. */
      fromProps: (shapeId: string) => unknown
    }
  }
}
