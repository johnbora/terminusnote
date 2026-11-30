// P0.5 spike 2: a tldraw shape hosting a TipTap editor with nested tables.
// Throwaway code: it answers "can TipTap tables live inside a tldraw shape?" before F3 is built.
import { TableKit } from '@tiptap/extension-table'
import {
  EditorContent,
  useEditor,
  type Editor as TipTapEditor,
  type JSONContent,
} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  BaseBoxShapeUtil,
  HTMLContainer,
  T,
  stopEventPropagation,
  useEditor as useTldrawEditor,
  useIsEditing,
  type TLShape,
} from 'tldraw'

export const NOTE_BLOCK = 'tn-note-block'

declare module 'tldraw' {
  export interface TLGlobalShapePropsMap {
    [NOTE_BLOCK]: { w: number; h: number; doc: JSONContent }
  }
}

export type NoteBlockShape = TLShape<typeof NOTE_BLOCK>

export const extensions = [StarterKit, TableKit.configure({ table: { resizable: false } })]

/** Live TipTap editors by shape id, for the spike's tests. */
export const tiptapEditors = new Map<string, TipTapEditor>()

function NoteBlock({ shape }: { shape: NoteBlockShape }) {
  const tl = useTldrawEditor()
  const isEditing = useIsEditing(shape.id)
  const box = useRef<HTMLDivElement>(null)

  const tiptap = useEditor({
    extensions,
    content: shape.props.doc,
    editable: false,
    onUpdate: ({ editor }) => {
      tl.updateShape<NoteBlockShape>({
        id: shape.id,
        type: NOTE_BLOCK,
        props: { doc: editor.getJSON() },
      })
    },
  })

  useEffect(() => {
    if (!tiptap) return
    tiptapEditors.set(shape.id, tiptap)
    return () => {
      tiptapEditors.delete(shape.id)
    }
  }, [tiptap, shape.id])

  useEffect(() => {
    if (!tiptap) return
    tiptap.setEditable(isEditing)
    if (isEditing) tiptap.commands.focus('end')
  }, [tiptap, isEditing])

  // Height follows content.
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const h = Math.ceil(el.scrollHeight)
      if (Math.abs(h - shape.props.h) > 1) {
        tl.updateShape<NoteBlockShape>({ id: shape.id, type: NOTE_BLOCK, props: { h } })
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [tl, shape.id, shape.props.h])

  return (
    <HTMLContainer
      className="tn-note-block"
      style={{ pointerEvents: isEditing ? 'all' : 'none', width: shape.props.w }}
      // While editing, the editor owns pointer input; tldraw must not start a drag.
      onPointerDown={isEditing ? stopEventPropagation : undefined}
    >
      <div ref={box} className="tn-note-block-body" data-shape-id={shape.id}>
        <EditorContent editor={tiptap} />
      </div>
    </HTMLContainer>
  )
}

export class NoteBlockShapeUtil extends BaseBoxShapeUtil<NoteBlockShape> {
  static override type = NOTE_BLOCK
  static override props = { w: T.number, h: T.number, doc: T.jsonValue as T.Validator<JSONContent> }

  getDefaultProps(): NoteBlockShape['props'] {
    return { w: 640, h: 80, doc: { type: 'doc', content: [{ type: 'paragraph' }] } }
  }

  override canEdit() {
    return true
  }

  override canResize() {
    return true
  }

  component(shape: NoteBlockShape) {
    return <NoteBlock shape={shape} />
  }

  getIndicatorPath(shape: NoteBlockShape) {
    const path = new Path2D()
    path.rect(0, 0, shape.props.w, shape.props.h)
    return path
  }
}
