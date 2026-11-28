import { useState } from 'react'
import { useValue, type Editor } from 'tldraw'
import { DOMAINS, TOOLS, type Domain } from './tools'

interface Props {
  editor: Editor | null
}

/** Top strip, SPEC F14.3: three domain tabs, 6–8 tools each, no dropdown galleries. */
export function CommandStrip({ editor }: Props) {
  const [domain, setDomain] = useState<Domain>('DRAW')
  const toolId = useValue('current tool', () => editor?.getCurrentToolId() ?? 'select', [editor])

  return (
    <header className="tn-strip">
      <div className="tn-brand" aria-label="TerminusNote">
        <span className="tn-brand-mark" aria-hidden="true">
          ▲
        </span>
        TERMINUSNOTE
      </div>
      <div className="tn-tabs" role="tablist" aria-label="Domains">
        {DOMAINS.map((d) => (
          <button
            key={d}
            role="tab"
            id={`tn-tab-${d}`}
            aria-selected={d === domain}
            aria-controls="tn-tools"
            className="tn-tab"
            onClick={() => setDomain(d)}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="tn-tools" id="tn-tools" role="tabpanel" aria-labelledby={`tn-tab-${domain}`}>
        {TOOLS[domain].map((tool) =>
          tool.toolId ? (
            <button
              key={tool.label}
              className="tn-tool"
              aria-pressed={toolId === tool.toolId}
              aria-label={tool.label}
              aria-keyshortcuts={tool.key}
              title={`${tool.label} (${tool.key})`}
              onClick={() => editor?.setCurrentTool(tool.toolId as string)}
            >
              {tool.label}
              <kbd className="tn-key">{tool.key}</kbd>
            </button>
          ) : (
            <button
              key={tool.label}
              className="tn-tool"
              disabled
              title={`${tool.label} arrives in ${tool.phase}`}
            >
              {tool.label}
            </button>
          ),
        )}
      </div>
    </header>
  )
}
