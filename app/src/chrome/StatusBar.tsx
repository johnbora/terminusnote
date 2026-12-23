import { SCHEMA_VERSION } from '@terminusnote/core'
import { useValue, type Editor } from 'tldraw'
import type { Space } from '../design/tokens'
import { formatCoord, formatZoom } from './format'

interface Props {
  editor: Editor | null
  space: Space
  onToggleSpace: () => void
}

const PLACEHOLDER_TOGGLES = [
  { label: 'SNAP', phase: 'P1' },
  { label: 'ORTHO', phase: 'P1' },
  { label: 'PORTS', phase: 'P6' },
  { label: 'LAYERS', phase: 'P6' },
]

/** Bottom status bar, SPEC F14.3: world X/Y, zoom, toggles, sync and job state. */
export function StatusBar({ editor, space, onToggleSpace }: Props) {
  const point = useValue(
    'pointer',
    () => {
      if (!editor) return ['0.0', '0.0'] as const
      const p = editor.inputs.getCurrentPagePoint()
      return [formatCoord(p.x), formatCoord(p.y)] as const
    },
    [editor],
  )
  const zoom = useValue('zoom', () => formatZoom(editor?.getZoomLevel() ?? 1), [editor])
  const grid = useValue('grid', () => editor?.getInstanceState().isGridMode ?? false, [editor])

  return (
    <footer className="tn-status" data-testid="status-bar">
      <span className="tn-readout">
        <span className="tn-label">X</span> <span data-testid="coord-x">{point[0]}</span>
      </span>
      <span className="tn-readout">
        <span className="tn-label">Y</span> <span data-testid="coord-y">{point[1]}</span>
      </span>
      <span className="tn-readout">
        <span className="tn-label">ZOOM</span> {zoom}
      </span>
      <span className="tn-sep" aria-hidden="true" />
      <button
        className="tn-toggle"
        aria-pressed={grid}
        title="Grid"
        onClick={() => editor?.updateInstanceState({ isGridMode: !grid })}
      >
        GRID
      </button>
      {PLACEHOLDER_TOGGLES.map((t) => (
        <button
          key={t.label}
          className="tn-toggle"
          disabled
          title={`${t.label} arrives in ${t.phase}`}
        >
          {t.label}
        </button>
      ))}
      <span className="tn-sep" aria-hidden="true" />
      <button className="tn-toggle tn-space" title="Switch MODEL / PAPER" onClick={onToggleSpace}>
        {space}
      </button>
      <span className="tn-spacer" />
      <span className="tn-readout" title="Sync arrives in P5">
        <span className="tn-label">SYNC</span> LOCAL
      </span>
      <span className="tn-readout" title="Agent jobs arrive in P8">
        <span className="tn-label">JOBS</span> —
      </span>
      <span className="tn-readout">
        <span className="tn-label">SCHEMA</span> {SCHEMA_VERSION}
      </span>
    </footer>
  )
}
