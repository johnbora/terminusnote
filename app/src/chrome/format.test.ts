import { describe, expect, test } from 'vitest'
import { formatCoord, formatZoom } from './format'

describe('status bar formatting', () => {
  test('coordinates show one decimal', () => {
    expect(formatCoord(1234.567)).toBe('1234.6')
    expect(formatCoord(-88)).toBe('-88.0')
    expect(formatCoord(0)).toBe('0.0')
  })

  test('negative zero shows as zero', () => {
    expect(formatCoord(-0.01)).toBe('0.0')
  })

  test('zoom shows a whole percentage', () => {
    expect(formatZoom(1)).toBe('100%')
    expect(formatZoom(0.333)).toBe('33%')
    expect(formatZoom(2.5)).toBe('250%')
  })
})
