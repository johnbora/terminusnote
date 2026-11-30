/** Command line history, SPEC F14.3. Pure functions; the component holds the state. */

export const MAX_HISTORY = 100

export interface History {
  readonly entries: readonly string[]
  /** Index into entries while browsing with Up/Down; null when editing a new line. */
  readonly cursor: number | null
}

export interface Step {
  history: History
  value: string
}

export function emptyHistory(): History {
  return { entries: [], cursor: null }
}

export function pushEntry(history: History, input: string): History {
  const entry = input.trim()
  if (!entry) return { ...history, cursor: null }
  if (history.entries[history.entries.length - 1] === entry) return { ...history, cursor: null }
  const entries = [...history.entries, entry].slice(-MAX_HISTORY)
  return { entries, cursor: null }
}

export function previous(history: History): Step {
  if (history.entries.length === 0) return { history, value: '' }
  const cursor =
    history.cursor === null ? history.entries.length - 1 : Math.max(0, history.cursor - 1)
  return { history: { ...history, cursor }, value: history.entries[cursor] ?? '' }
}

export function next(history: History): Step {
  if (history.cursor === null) return { history, value: '' }
  const cursor = history.cursor + 1
  if (cursor >= history.entries.length) return { history: { ...history, cursor: null }, value: '' }
  return { history: { ...history, cursor }, value: history.entries[cursor] ?? '' }
}
