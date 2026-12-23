import { expect, test, type Page } from '@playwright/test'

// P0.5 spike 2: the seven pre-registered checks (docs/research/P0.5-preregistration.md).
// Structure is built with TipTap commands (F3 adds the toolbar later); navigation and
// typing use real key presses.

const SHAPE_TYPE = 'tn-note-block'

async function setup(page: Page): Promise<string> {
  await page.goto('/spikes/tables.html')
  await page.waitForFunction(() => window.tnEditor !== undefined && window.tnSpike !== undefined)
  const id = await page.evaluate((type) => {
    const ed = window.tnEditor!
    ed.createShape({
      type: type as never,
      x: 80,
      y: 60,
      props: {
        w: 900,
        h: 80,
        doc: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Root' }] }],
        },
      } as never,
    })
    const shapeId = [...ed.getCurrentPageShapeIds()].pop()!
    ed.select(shapeId)
    ed.setEditingShape(shapeId)
    return shapeId as string
  }, SHAPE_TYPE)
  await page.waitForFunction((sid) => window.tnSpike!.tiptap(sid)?.isEditable === true, id)
  return id
}

/** Builds depth-6 nesting: each insertTable lands in the first cell of the previous table. */
async function nestSix(page: Page, id: string) {
  await page.evaluate((sid) => {
    const tip = window.tnSpike!.tiptap(sid)!
    tip.commands.focus('end')
    for (let i = 0; i < 6; i++) tip.commands.insertTable({ rows: 2, cols: 3, withHeaderRow: false })
  }, id)
}

type Json = { type?: string; attrs?: Record<string, unknown>; content?: Json[]; text?: string }

function tableDepth(node: Json, depth = 0): number {
  const here = node.type === 'table' ? depth + 1 : depth
  return Math.max(here, ...(node.content ?? []).map((c) => tableDepth(c, here)))
}

function outerTable(doc: Json): Json {
  return doc.content!.find((n) => n.type === 'table')!
}

function textOf(node: Json): string {
  return (node.text ?? '') + (node.content ?? []).map(textOf).join('')
}

async function json(page: Page, id: string): Promise<Json> {
  return page.evaluate((sid) => window.tnSpike!.tiptap(sid)!.getJSON(), id) as Promise<Json>
}

/** Positions of the cells of the table that is `depth` levels deep (1 = outermost). */
async function cellPositions(page: Page, id: string, depth: number) {
  return page.evaluate(
    ({ sid, depth }) => {
      const tip = window.tnSpike!.tiptap(sid)!
      let found: number[][] | null = null
      tip.state.doc.descendants((node, pos) => {
        if (found || node.type.name !== 'table') return
        // Count the tables that enclose this one.
        const $pos = tip.state.doc.resolve(pos)
        let d = 0
        for (let level = 0; level <= $pos.depth; level++) {
          if ($pos.node(level).type.name === 'table') d++
        }
        if (d + 1 !== depth) return
        const rows: number[][] = []
        node.forEach((row, rowOffset) => {
          const cells: number[] = []
          row.forEach((_cell, cellOffset) => cells.push(pos + 1 + rowOffset + 1 + cellOffset))
          rows.push(cells)
        })
        found = rows
      })
      return found as number[][] | null
    },
    { sid: id, depth },
  )
}

/** Depth, row and column of the cell holding the selection. */
async function selectionCell(page: Page, id: string) {
  return page.evaluate((sid) => {
    const { $from } = window.tnSpike!.tiptap(sid)!.state.selection
    let depth = 0
    let row = -1
    let col = -1
    for (let d = $from.depth; d > 0; d--) {
      const name = $from.node(d).type.name
      if ((name === 'tableCell' || name === 'tableHeader') && col === -1) {
        col = $from.index(d - 1)
        row = $from.index(d - 2)
      }
      if (name === 'table') depth++
    }
    return { depth, row, col }
  }, id)
}

async function cursorInto(page: Page, id: string, cellPos: number) {
  await page.evaluate(
    ({ sid, pos }) => {
      window
        .tnSpike!.tiptap(sid)!
        .chain()
        .focus()
        .setTextSelection(pos + 2)
        .run()
    },
    { sid: id, pos: cellPos },
  )
}

test('1. a table inside a cell, repeated to depth 6', async ({ page }) => {
  const id = await setup(page)
  await nestSix(page, id)
  expect(tableDepth(await json(page, id))).toBe(6)
  await expect(page.locator('.tn-note-block table table table table table table')).toHaveCount(1)
})

test('2-3. merge a row into one header cell (colspan 3), then split it back', async ({ page }) => {
  const id = await setup(page)
  await nestSix(page, id)
  const cells = (await cellPositions(page, id, 1))!
  await page.evaluate(
    ({ sid, a, b }) => {
      const tip = window.tnSpike!.tiptap(sid)!
      tip.commands.setCellSelection({ anchorCell: a, headCell: b })
      tip.commands.mergeCells()
    },
    { sid: id, a: cells[0]![0]!, b: cells[0]![2]! },
  )
  let outer = outerTable(await json(page, id))
  expect(outer.content![0]!.content).toHaveLength(1)
  expect(outer.content![0]!.content![0]!.attrs?.colspan).toBe(3)
  expect(outer.content![1]!.content).toHaveLength(3)
  expect(tableDepth(await json(page, id))).toBe(6) // merging kept the nested tables

  const merged = (await cellPositions(page, id, 1))![0]![0]!
  await page.evaluate(
    ({ sid, p }) => {
      const tip = window.tnSpike!.tiptap(sid)!
      tip.commands.setCellSelection({ anchorCell: p, headCell: p })
      tip.commands.splitCell()
    },
    { sid: id, p: merged },
  )
  outer = outerTable(await json(page, id))
  expect(outer.content![0]!.content).toHaveLength(3)
  expect(outer.content![0]!.content!.every((c) => (c.attrs?.colspan ?? 1) === 1)).toBe(true)
})

test('4. Tab and Shift+Tab move between cells inside a nested table', async ({ page }) => {
  const id = await setup(page)
  await nestSix(page, id)
  const inner = (await cellPositions(page, id, 6))!
  await cursorInto(page, id, inner[0]![0]!)
  expect(await selectionCell(page, id)).toEqual({ depth: 6, row: 0, col: 0 })
  await page.keyboard.press('Tab')
  expect(await selectionCell(page, id)).toEqual({ depth: 6, row: 0, col: 1 })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  expect(await selectionCell(page, id)).toEqual({ depth: 6, row: 1, col: 0 })
  await page.keyboard.press('Shift+Tab')
  expect(await selectionCell(page, id)).toEqual({ depth: 6, row: 0, col: 2 })
})

test('5. text typed in the depth-6 cell lands in that cell', async ({ page }) => {
  const id = await setup(page)
  await nestSix(page, id)
  const inner = (await cellPositions(page, id, 6))!
  await cursorInto(page, id, inner[1]![2]!)
  await page.keyboard.type('deep cell')
  let doc: Json = await json(page, id)
  for (let i = 0; i < 6; i++) {
    const table: Json = (doc.type === 'table' ? doc : null) ?? findFirstTable(doc)!
    doc = i < 5 ? table.content![0]!.content![0]! : table
  }
  expect(textOf(doc.content![1]!.content![2]!)).toBe('deep cell')
})

function findFirstTable(node: Json): Json | null {
  for (const c of node.content ?? []) {
    if (c.type === 'table') return c
    const inner = findFirstTable(c)
    if (inner) return inner
  }
  return null
}

test('6. while editing, tldraw does not take the keys', async ({ page }) => {
  const id = await setup(page)
  await page.keyboard.type(' dvh')
  expect(textOf(await json(page, id))).toBe('Root dvh')
  await page.keyboard.press('Delete')
  await page.keyboard.press('Backspace')
  expect(textOf(await json(page, id))).toBe('Root dv')
  const state = await page.evaluate((sid) => {
    const ed = window.tnEditor!
    return {
      exists: !!ed.getShape(sid as never),
      editing: ed.getEditingShapeId(),
      tool: ed.getCurrentToolId(),
    }
  }, id)
  expect(state).toEqual({ exists: true, editing: id, tool: 'select' })
})

test('7. the table survives a round trip through the stored shape props', async ({ page }) => {
  const id = await setup(page)
  await nestSix(page, id)
  const inner = (await cellPositions(page, id, 6))!
  await cursorInto(page, id, inner[0]![1]!)
  await page.keyboard.type('kept')
  const before = await json(page, id)
  expect(await page.evaluate((sid) => window.tnSpike!.fromProps(sid), id)).toEqual(before)
  await page.evaluate(() => window.tnSpike!.roundTrip())
  await page.waitForFunction((sid) => window.tnSpike!.tiptap(sid) !== undefined, id)
  expect(await json(page, id)).toEqual(before)
  await expect(page.locator('.tn-note-block table table table table table table')).toHaveCount(1)
})
