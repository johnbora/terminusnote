/** Status bar number formatting, SPEC F14.3. */

export function formatCoord(value: number): string {
  const text = value.toFixed(1)
  return text === '-0.0' ? '0.0' : text
}

export function formatZoom(zoom: number): string {
  return `${Math.round(zoom * 100)}%`
}
