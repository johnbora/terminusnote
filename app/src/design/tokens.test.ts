import { describe, expect, test } from 'vitest'
import { contrastRatio } from './contrast'
import { CONTRAST_PAIRS, THEMES, cssVariables, type Space } from './tokens'

const SPACES: Space[] = ['MODEL', 'PAPER']

describe('contrast math', () => {
  test('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
    expect(contrastRatio('#FFFFFF', '#777777')).toBeCloseTo(4.48, 2)
  })
})

describe('design tokens (SPEC F14.2)', () => {
  test('MODEL and PAPER define the same tokens', () => {
    expect(Object.keys(THEMES.PAPER).sort()).toEqual(Object.keys(THEMES.MODEL).sort())
  })

  test.each(SPACES)('%s meets WCAG AA for every declared pair', (space) => {
    const failures = CONTRAST_PAIRS.flatMap(({ fg, bg, use }) => {
      const ratio = contrastRatio(THEMES[space][fg], THEMES[space][bg])
      const min = use === 'text' ? 4.5 : 3
      return ratio >= min ? [] : [`${fg} on ${bg} (${use}): ${ratio.toFixed(2)} < ${min}`]
    })
    expect(failures).toEqual([])
  })

  test('every text colour is checked against every chrome surface', () => {
    const textTokens = ['text', 'muted', 'ink', 'title'] as const
    const surfaces = ['canvas', 'chrome', 'chromeRaised'] as const
    for (const fg of textTokens) {
      for (const bg of surfaces) {
        expect(CONTRAST_PAIRS).toContainEqual({ fg, bg, use: 'text' })
      }
    }
  })

  test('CSS variables are kebab-case and cover every colour token', () => {
    const vars = cssVariables('MODEL')
    expect(vars['--tn-canvas']).toBe('#121A2A')
    expect(vars['--tn-chrome-raised']).toBe(THEMES.MODEL.chromeRaised)
    expect(vars['--tn-trace-magenta']).toBe('#D66BA6')
    expect(Object.keys(vars).every((k) => /^--tn-[a-z-]+$/.test(k))).toBe(true)
  })
})
