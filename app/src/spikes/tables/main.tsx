import { getAssetUrlsByImport } from '@tldraw/assets/imports.vite'
import { Editor as TipTapEditor } from '@tiptap/core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Tldraw, getSnapshot, loadSnapshot, type Editor } from 'tldraw'
import 'tldraw/tldraw.css'
import '../../design/fonts'
import { applyTheme } from '../../design/theme'
import { NoteBlockShapeUtil, extensions, tiptapEditors } from './NoteBlockShape'
import './spike.css'

applyTheme('MODEL')
const assetUrls = getAssetUrlsByImport()

function onMount(editor: Editor) {
  window.tnEditor = editor
  window.tnSpike = {
    tiptap: (id) => tiptapEditors.get(id),
    roundTrip: () => {
      const snap = getSnapshot(editor.store)
      editor.deleteShapes([...editor.getCurrentPageShapeIds()])
      loadSnapshot(editor.store, snap)
    },
    fromProps: (id) => {
      const shape = editor.getShape(id as never) as { props: { doc: object } } | undefined
      if (!shape) return null
      const headless = new TipTapEditor({ extensions, content: shape.props.doc })
      const json = headless.getJSON()
      headless.destroy()
      return json
    },
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('missing #root')
createRoot(root).render(
  <StrictMode>
    <div style={{ position: 'fixed', inset: 0 }}>
      <Tldraw hideUi assetUrls={assetUrls} shapeUtils={[NoteBlockShapeUtil]} onMount={onMount} />
    </div>
  </StrictMode>,
)
