import { getAssetUrlsByImport } from '@tldraw/assets/imports.vite'
import { useCallback, useEffect, useState } from 'react'
import { Tldraw, type Editor, type TLComponents } from 'tldraw'
import { TNGrid } from './canvas/TNGrid'
import { CommandLine } from './chrome/CommandLine'
import { CommandStrip } from './chrome/CommandStrip'
import { StatusBar } from './chrome/StatusBar'
import { applyTheme } from './design/theme'
import { TLDRAW_SCHEME, type Space } from './design/tokens'

// Self-hosted tldraw fonts, icons and translations: works offline and inside Electron.
const assetUrls = getAssetUrlsByImport()
const components: TLComponents = { Grid: TNGrid }
const licenseKey = import.meta.env.VITE_TLDRAW_LICENSE_KEY || undefined

export function App() {
  const [editor, setEditor] = useState<Editor | null>(null)
  const [space, setSpace] = useState<Space>('MODEL')

  useEffect(() => {
    applyTheme(space)
    editor?.user.updateUserPreferences({ colorScheme: TLDRAW_SCHEME[space] })
  }, [space, editor])

  const onMount = useCallback((ed: Editor) => {
    ed.updateInstanceState({ isGridMode: true })
    ed.user.updateUserPreferences({ colorScheme: TLDRAW_SCHEME.MODEL })
    if (import.meta.env.DEV) window.tnEditor = ed
    setEditor(ed)
    performance.mark('tn:canvas-ready')
  }, [])

  return (
    <div className="tn-shell">
      <CommandStrip editor={editor} />
      <main className="tn-canvas" aria-label="Canvas">
        <Tldraw
          hideUi
          licenseKey={licenseKey}
          assetUrls={assetUrls}
          components={components}
          onMount={onMount}
        />
      </main>
      <CommandLine />
      <StatusBar
        editor={editor}
        space={space}
        onToggleSpace={() => setSpace((s) => (s === 'MODEL' ? 'PAPER' : 'MODEL'))}
      />
    </div>
  )
}
