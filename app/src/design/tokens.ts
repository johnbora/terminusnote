/**
 * Design tokens, SPEC F14.2. MODEL is the dark blueprint space, PAPER the white sheet.
 * Every text/background pair is checked against WCAG AA in tokens.test.ts.
 */

export type Space = 'MODEL' | 'PAPER'

export interface ThemeTokens {
  canvas: string
  gridMinor: string
  gridMajor: string
  chrome: string
  chromeRaised: string
  border: string
  /** UI text. */
  text: string
  /** Secondary UI text: labels, coordinates, hints. */
  muted: string
  /** Default ink and command text. */
  ink: string
  /** Annotation colour: brand mark, titles. */
  title: string
  /** Selection, active state, cursor. Never used for body text. */
  accent: string
  traceBlue: string
  traceRed: string
  traceAmber: string
  traceMagenta: string
}

export const THEMES: Record<Space, ThemeTokens> = {
  MODEL: {
    canvas: '#121A2A',
    gridMinor: '#1C2538',
    gridMajor: '#27324A',
    chrome: '#171F30',
    chromeRaised: '#1E2739',
    border: '#2A3449',
    text: '#C8D0DF',
    // The SPEC draft's #6B7793 measured 3.7:1 on chrome; lifted to pass AA (ADR 0005).
    muted: '#8A95AE',
    ink: '#E9EDF4',
    title: '#F2E14C',
    accent: '#E2382F',
    traceBlue: '#4F82DB',
    traceRed: '#E0574F',
    traceAmber: '#E3B341',
    traceMagenta: '#D66BA6',
  },
  PAPER: {
    canvas: '#FFFFFF',
    gridMinor: '#F2F2F2',
    gridMajor: '#E2E2E2',
    chrome: '#F4F4F4',
    chromeRaised: '#EAEAEA',
    border: '#C8C8C8',
    text: '#2B2B2B',
    muted: '#5E5E5E',
    ink: '#111111',
    title: '#111111',
    accent: '#D3241C',
    // PAPER traces are black; edge kinds differ by dash pattern (SPEC F14.2).
    traceBlue: '#111111',
    traceRed: '#111111',
    traceAmber: '#111111',
    traceMagenta: '#111111',
  },
}

/** tldraw's own colour scheme for each space. */
export const TLDRAW_SCHEME: Record<Space, 'dark' | 'light'> = { MODEL: 'dark', PAPER: 'light' }

type ColorToken = keyof ThemeTokens

export interface ContrastPair {
  fg: ColorToken
  bg: ColorToken
  /** text: 4.5:1 (WCAG 1.4.3). ui: 3:1 for graphics and component states (WCAG 1.4.11). */
  use: 'text' | 'ui'
}

const SURFACES: ColorToken[] = ['canvas', 'chrome', 'chromeRaised']
const TEXT: ColorToken[] = ['text', 'muted', 'ink', 'title']
const GRAPHICS: ColorToken[] = ['accent', 'traceBlue', 'traceRed', 'traceAmber', 'traceMagenta']

export const CONTRAST_PAIRS: ContrastPair[] = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => ({ fg, bg, use: 'text' as const }))),
  ...GRAPHICS.flatMap((fg) => SURFACES.map((bg) => ({ fg, bg, use: 'ui' as const }))),
]

export const FONTS = {
  display: '"Barlow Condensed", "Arial Narrow", sans-serif',
  ui: '"IBM Plex Sans Condensed", "Arial Narrow", sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, "Cascadia Mono", Menlo, monospace',
} as const

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
}

export function cssVariables(space: Space): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [name, value] of Object.entries(THEMES[space])) vars[`--tn-${kebab(name)}`] = value
  return vars
}
