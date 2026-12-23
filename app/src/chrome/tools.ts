/** Command strip contents, SPEC F14.3. Placeholders name the phase that delivers them. */

export type Domain = 'DRAW' | 'STRUCTURE' | 'THINK'

export const DOMAINS: Domain[] = ['DRAW', 'STRUCTURE', 'THINK']

export interface ToolEntry {
  label: string
  /** tldraw tool id for working tools. */
  toolId?: string
  /** Keyboard shortcut (tldraw's own, kept with hideUi). */
  key?: string
  /** Phase that delivers a placeholder. */
  phase?: string
}

export const TOOLS: Record<Domain, ToolEntry[]> = {
  DRAW: [
    { label: 'SELECT', toolId: 'select', key: 'V' },
    { label: 'HAND', toolId: 'hand', key: 'H' },
    { label: 'DRAW', toolId: 'draw', key: 'D' },
    { label: 'ERASE', phase: 'P1' },
    { label: 'LINE', phase: 'P1' },
    { label: 'RECT', phase: 'P1' },
    { label: 'TEXT', phase: 'P1' },
    { label: 'IMAGE', phase: 'P1' },
  ],
  STRUCTURE: [
    { label: 'NODE', phase: 'P1' },
    { label: 'TABLE', phase: 'P2' },
    { label: 'WIRE', phase: 'P6' },
    { label: 'TREE', phase: 'P6' },
    { label: 'SOURCE', phase: 'P1' },
  ],
  THINK: [
    { label: 'VOICE', phase: 'P8' },
    { label: 'ASK', phase: 'P8' },
    { label: 'JOBS', phase: 'P8' },
    { label: 'CHANGES', phase: 'P7' },
  ],
}
