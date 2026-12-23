import { useEditor, type TLGridProps } from 'tldraw'

/**
 * Blueprint grid (SPEC F14.5): hairlines instead of tldraw's dots. Each grid step
 * fades in as you zoom, so the on-screen density stays roughly constant.
 */
export function TNGrid({ x, y, z, size }: TLGridProps) {
  const editor = useEditor()
  const steps = editor.options.gridSteps
  return (
    <svg
      className="tl-grid tn-grid"
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {steps.map(({ min, mid, step }, i) => {
          const s = step * size * z
          const xo = 0.5 + x * z
          const yo = 0.5 + y * z
          const gx = xo > 0 ? xo % s : s + (xo % s)
          const gy = yo > 0 ? yo % s : s + (yo % s)
          const opacity = z < mid ? Math.min(1, Math.max(0, (z - min) / (mid - min))) : 1
          const major = i < 2
          return (
            <pattern
              key={step}
              id={`tn-grid-${step}`}
              width={s}
              height={s}
              x={gx}
              y={gy}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${s} 0 L 0 0 L 0 ${s}`}
                fill="none"
                stroke={major ? 'var(--tn-grid-major)' : 'var(--tn-grid-minor)'}
                strokeWidth={1}
                opacity={opacity}
              />
            </pattern>
          )
        })}
      </defs>
      {[...steps].reverse().map(({ step }) => (
        <rect key={step} width="100%" height="100%" fill={`url(#tn-grid-${step})`} />
      ))}
    </svg>
  )
}
