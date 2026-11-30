// Aggregate statistics from a OneNote export made by Export-OneNote.ps1.
// Output holds numbers only (counts, distributions): no titles, text, names or ids.
// Usage: node research/onenote/stats.mjs [exportDir] [--out docs/research/data/onenote-stats.json]
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Splits a saved page file into its HTML and InkML parts. */
export function splitPage(raw) {
  const [headerBlock, ...rest] = raw.split(/\r?\n\r?\n/)
  const body = rest.join('\n\n')
  const contentType = /Content-Type:\s*(.+)/i.exec(headerBlock)?.[1] ?? 'text/html'
  const boundary = /boundary="?([^";\s]+)"?/i.exec(contentType)?.[1]
  if (!boundary) return { html: body, inkml: '' }
  let html = ''
  let inkml = ''
  for (const part of body.split(`--${boundary}`)) {
    const [headers, ...content] = part.split(/\r?\n\r?\n/)
    const text = content.join('\n\n')
    if (/text\/html/i.test(headers)) html += text
    else if (/inkml/i.test(headers)) inkml += text
  }
  return { html, inkml }
}

const attr = (attrs, name) => new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i').exec(attrs)?.[1]
const px = (style, prop) => {
  const m = new RegExp(`${prop}\\s*:\\s*(-?[\\d.]+)px`, 'i').exec(style ?? '')
  return m ? Number(m[1]) : null
}

/** Numbers for one page. */
export function pageStats({ html, inkml }) {
  const tables = [] // { depth, rows, maxCells, colspan, rowspan }
  const stack = []
  let outlines = 0
  let images = 0
  let pdfObjects = 0
  let otherObjects = 0
  let textChars = 0
  let width = 0
  let height = 0
  const tag = /<(\/?)([a-zA-Z][\w:.-]*)([^>]*)>|([^<]+)/g
  let m
  while ((m = tag.exec(html))) {
    const [, close, rawName, attrs, text] = m
    if (text !== undefined) {
      textChars += text
        .replace(/&[a-z#0-9]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim().length
      continue
    }
    const name = rawName.toLowerCase()
    if (name === 'table') {
      if (close) {
        const t = stack.pop()
        if (t) tables.push(t)
      } else
        stack.push({
          depth: stack.length + 1,
          rows: 0,
          maxCells: 0,
          cellsInRow: 0,
          colspan: 0,
          rowspan: 0,
        })
    } else if (!close && name === 'tr' && stack.length) {
      const t = stack[stack.length - 1]
      t.rows += 1
      t.cellsInRow = 0
    } else if (!close && (name === 'td' || name === 'th') && stack.length) {
      const t = stack[stack.length - 1]
      t.cellsInRow += 1
      t.maxCells = Math.max(t.maxCells, t.cellsInRow)
      if (Number(attr(attrs, 'colspan') ?? 1) > 1) t.colspan += 1
      if (Number(attr(attrs, 'rowspan') ?? 1) > 1) t.rowspan += 1
    } else if (!close && name === 'div') {
      const style = attr(attrs, 'style')
      if (/position\s*:\s*absolute/i.test(style ?? '')) {
        outlines += 1
        const left = px(style, 'left') ?? 0
        const top = px(style, 'top') ?? 0
        width = Math.max(width, left + (px(style, 'width') ?? 0))
        height = Math.max(height, top)
      }
    } else if (!close && name === 'img') {
      images += 1
      const style = attr(attrs, 'style')
      const left = px(style, 'left')
      const top = px(style, 'top')
      const w = Number(attr(attrs, 'width') ?? 0)
      const h = Number(attr(attrs, 'height') ?? 0)
      if (left !== null) width = Math.max(width, left + w)
      if (top !== null) height = Math.max(height, top + h)
    } else if (!close && name === 'object') {
      if (/pdf/i.test(attr(attrs, 'type') ?? '')) pdfObjects += 1
      else otherObjects += 1
    }
  }
  const traces = inkml.match(/<(?:inkml:)?trace\b[^>]*>[\s\S]*?<\/(?:inkml:)?trace>/gi) ?? []
  const pointsPerStroke = traces.map((t) => {
    const inner = t.replace(/<[^>]+>/g, '').trim()
    return inner ? inner.split(',').length : 0
  })
  return {
    tables,
    outlines,
    images,
    pdfObjects,
    otherObjects,
    textChars,
    width,
    height,
    inkStrokes: traces.length,
    pointsPerStroke,
  }
}

function dist(xs) {
  if (xs.length === 0) return { n: 0 }
  const s = [...xs].sort((a, b) => a - b)
  const q = (p) => s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]
  return {
    n: s.length,
    p50: q(0.5),
    p90: q(0.9),
    p99: q(0.99),
    max: s[s.length - 1],
    mean: Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10,
  }
}

/** Aggregates over every page. The returned object contains numbers only. */
export function aggregate(pages) {
  const allTables = pages.flatMap((p) => p.tables)
  const depthHistogram = {}
  for (const t of allTables) depthHistogram[t.depth] = (depthHistogram[t.depth] ?? 0) + 1
  const maxDepthPerPage = pages.map((p) => Math.max(0, ...p.tables.map((t) => t.depth)))
  return {
    pages: pages.length,
    pagesWith: {
      tables: pages.filter((p) => p.tables.length).length,
      nestedTables: maxDepthPerPage.filter((d) => d >= 2).length,
      ink: pages.filter((p) => p.inkStrokes).length,
      pdfPrintouts: pages.filter((p) => p.pdfObjects).length,
      images: pages.filter((p) => p.images).length,
    },
    perPage: {
      tables: dist(pages.map((p) => p.tables.length)),
      maxTableDepth: dist(maxDepthPerPage),
      outlines: dist(pages.map((p) => p.outlines)),
      images: dist(pages.map((p) => p.images)),
      pdfObjects: dist(pages.map((p) => p.pdfObjects)),
      inkStrokes: dist(pages.map((p) => p.inkStrokes)),
      textChars: dist(pages.map((p) => p.textChars)),
      extentWidthPx: dist(pages.map((p) => p.width).filter((w) => w > 0)),
      extentHeightPx: dist(pages.map((p) => p.height).filter((h) => h > 0)),
    },
    tables: {
      count: allTables.length,
      depthHistogram,
      rows: dist(allTables.map((t) => t.rows)),
      maxCellsPerRow: dist(allTables.map((t) => t.maxCells)),
      withColspan: allTables.filter((t) => t.colspan).length,
      withRowspan: allTables.filter((t) => t.rowspan).length,
    },
    ink: { pointsPerStroke: dist(pages.flatMap((p) => p.pointsPerStroke)) },
  }
}

function pageFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return pageFiles(path)
    return name.endsWith('.page') ? [path] : []
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const outIdx = args.indexOf('--out')
  const out =
    outIdx >= 0
      ? args[outIdx + 1]
      : fileURLToPath(new URL('../../docs/research/data/onenote-stats.json', import.meta.url))
  const dir =
    args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out') ??
    join(homedir(), 'TerminusNote-research', 'onenote-export')
  if (!existsSync(dir)) {
    console.error(`No export found at ${dir}. Run research/onenote/Export-OneNote.ps1 first.`)
    process.exit(1)
  }
  const files = pageFiles(dir)
  const stats = aggregate(files.map((f) => pageStats(splitPage(readFileSync(f, 'utf8')))))
  const result = {
    generatedAt: new Date().toISOString().slice(0, 10),
    source: 'owner OneNote export via Microsoft Graph (aggregates only)',
    ...stats,
  }
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`)
  console.log(`${files.length} pages → ${out}`)
}
