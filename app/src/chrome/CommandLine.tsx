import { useState, type KeyboardEvent } from 'react'
import { emptyHistory, next, previous, pushEntry } from './commandHistory'

const IDLE = 'Commands arrive in P1. Free text goes to the agent from P8.'

/** Command line shell, SPEC F14.3: history and echo now; the command registry lands in P1. */
export function CommandLine() {
  const [history, setHistory] = useState(emptyHistory)
  const [value, setValue] = useState('')
  const [echo, setEcho] = useState(IDLE)

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      const entry = value.trim()
      if (entry) setEcho(`${entry}: unknown command. → Ask agent arrives in P8.`)
      setHistory(pushEntry(history, value))
      setValue('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const step = previous(history)
      setHistory(step.history)
      setValue(step.value)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const step = next(history)
      setHistory(step.history)
      setValue(step.value)
    } else if (e.key === 'Escape') {
      setValue('')
      setHistory({ ...history, cursor: null })
    }
  }

  return (
    <div className="tn-cmd">
      <label className="tn-cmd-label" htmlFor="tn-cmd-input">
        COMMAND{' '}
        <span className="tn-cmd-mark" aria-hidden="true">
          ▸
        </span>
      </label>
      <input
        id="tn-cmd-input"
        className="tn-cmd-input"
        aria-label="Command line"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <output className="tn-cmd-echo" data-testid="command-echo" aria-live="polite">
        {echo}
      </output>
    </div>
  )
}
