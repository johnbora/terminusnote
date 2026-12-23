import { cssVariables, type Space } from './tokens'

/** Writes the space's tokens as CSS variables on <html> and records the space. */
export function applyTheme(space: Space): void {
  const root = document.documentElement
  for (const [name, value] of Object.entries(cssVariables(space))) {
    root.style.setProperty(name, value)
  }
  root.dataset.space = space
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', cssVariables(space)['--tn-chrome'] ?? '')
}
