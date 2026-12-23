import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

// core/ is shared by the renderer, Electron main, the MCP server and the Lambdas,
// so it must stay platform-neutral (SPEC §4, §9).

const coreDir = fileURLToPath(new URL('..', import.meta.url))
const srcDir = join(coreDir, 'src')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx|mts)$/.test(name) ? [path] : []
  })
}

const IMPORT_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)['"]([^'"]+)['"]/gm

const NODE_BUILTINS = new Set([
  'assert',
  'buffer',
  'child_process',
  'crypto',
  'events',
  'fs',
  'http',
  'https',
  'net',
  'os',
  'path',
  'process',
  'stream',
  'timers',
  'url',
  'util',
  'worker_threads',
  'zlib',
])

function forbidden(specifier: string): string | null {
  if (/^react(-dom)?(\/|$)/.test(specifier)) return 'React'
  if (/^electron(\/|$)/.test(specifier)) return 'Electron'
  if (/^(tldraw|@tldraw\/)/.test(specifier)) return 'tldraw'
  if (specifier.startsWith('node:') || NODE_BUILTINS.has(specifier.split('/')[0] ?? '')) {
    return 'Node built-in'
  }
  return null
}

describe('core boundaries', () => {
  test('core/src imports no React, Electron, tldraw or Node built-ins', () => {
    const violations: string[] = []
    for (const file of sourceFiles(srcDir)) {
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(IMPORT_SPECIFIER)) {
        const specifier = match[1] ?? ''
        const kind = forbidden(specifier)
        if (kind) violations.push(`${relative(coreDir, file)}: ${kind} import "${specifier}"`)
      }
    }
    expect(violations).toEqual([])
  })

  test('core compiles without DOM or Node types', () => {
    const tsconfig = JSON.parse(readFileSync(join(coreDir, 'tsconfig.json'), 'utf8')) as {
      compilerOptions: { lib: string[]; types: string[] }
    }
    expect(tsconfig.compilerOptions.lib).toEqual(['ES2023'])
    expect(tsconfig.compilerOptions.types).toEqual([])
  })

  test('the boundary check catches a forbidden import', () => {
    expect(forbidden('react')).toBe('React')
    expect(forbidden('electron/main')).toBe('Electron')
    expect(forbidden('@tldraw/editor')).toBe('tldraw')
    expect(forbidden('node:fs')).toBe('Node built-in')
    expect(forbidden('fs/promises')).toBe('Node built-in')
    expect(forbidden('yjs')).toBeNull()
  })
})
