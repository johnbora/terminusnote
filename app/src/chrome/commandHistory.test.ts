import { describe, expect, test } from 'vitest'
import { MAX_HISTORY, emptyHistory, next, previous, pushEntry } from './commandHistory'

describe('command line history', () => {
  test('ignores blank input and trims entries', () => {
    let h = pushEntry(emptyHistory(), '   ')
    expect(h.entries).toEqual([])
    h = pushEntry(h, '  tr  ')
    expect(h.entries).toEqual(['tr'])
  })

  test('skips an entry equal to the previous one', () => {
    let h = pushEntry(emptyHistory(), 'ze')
    h = pushEntry(h, 'ze')
    expect(h.entries).toEqual(['ze'])
  })

  test(`keeps at most ${MAX_HISTORY} entries, dropping the oldest`, () => {
    let h = emptyHistory()
    for (let i = 0; i < MAX_HISTORY + 5; i++) h = pushEntry(h, `cmd ${i}`)
    expect(h.entries).toHaveLength(MAX_HISTORY)
    expect(h.entries[0]).toBe('cmd 5')
  })

  test('Up walks back to the oldest entry and stops there', () => {
    let h = pushEntry(pushEntry(emptyHistory(), 'one'), 'two')
    let r = previous(h)
    expect(r.value).toBe('two')
    r = previous(r.history)
    expect(r.value).toBe('one')
    r = previous(r.history)
    expect(r.value).toBe('one')
    h = r.history
    expect(h.cursor).toBe(0)
  })

  test('Down walks forward and past the newest returns an empty line', () => {
    const h = pushEntry(pushEntry(emptyHistory(), 'one'), 'two')
    let r = previous(previous(h).history)
    expect(r.value).toBe('one')
    r = next(r.history)
    expect(r.value).toBe('two')
    r = next(r.history)
    expect(r.value).toBe('')
    expect(r.history.cursor).toBeNull()
  })

  test('Up and Down on an empty history return an empty line', () => {
    expect(previous(emptyHistory()).value).toBe('')
    expect(next(emptyHistory()).value).toBe('')
  })

  test('a new entry resets the cursor', () => {
    const h = previous(pushEntry(emptyHistory(), 'one')).history
    expect(pushEntry(h, 'two').cursor).toBeNull()
  })
})
