# TerminusNote page format — v0 (draft)

Status: draft from P0.5. The Mirror generator implements it in P1 (SPEC F9.1). Sample files get reshaped to the owner's real OneNote statistics once `docs/research/data/onenote-stats.json` exists.

This document is the contract for anything that reads or writes a TerminusNote page without the app: agents, scripts, the Python package, a future reimplementation. It must stay readable without TerminusNote's source code.

## 1. Principles
1. **Library-neutral.** No third-party internal encoding appears in a file. tldraw stores ink as a base64 delta encoding inside its records; the format stores plain point arrays. TipTap stores rich text as ProseMirror JSON; the format stores its own block model (§5). Mapping to and from those libraries lives in `core/` and is tested both ways.
2. **Stable identity.** Every element has a permanent prefixed ID (§3) carried into Yjs, JSON, Markdown and SVG.
3. **Diff-friendly.** Object keys sorted, arrays in a defined order, numbers rounded (§7), so a one-node edit is a small git diff.
4. **Round-trip exact.** Yjs → `page.json` → Yjs reproduces the same content. A golden-file test per sample enforces it (P1).
5. **Forward-safe.** Readers ignore unknown fields. A file whose `schemaVersion` is newer than the reader understands is opened read-only (SPEC F16.1).

## 2. File
`pages/<section-slug>/<page-slug>/page.json`, UTF-8, LF, 2-space indent, trailing newline.

```json
{
  "schemaVersion": 1,
  "id": "pg_01JDX…",
  "title": "App idea",
  "section": "sec_01JDX…",
  "notebook": "nb_01JDX…",
  "createdAt": "2026-11-30T04:00:00Z",
  "updatedAt": "2026-11-30T05:12:09Z",
  "background": "grid",
  "elements": [],
  "edges": [],
  "assets": []
}
```

| Field | Type | Notes |
|---|---|---|
| `schemaVersion` | integer | 1 for this draft. Breaking changes increment it and ship a migration. |
| `background` | `"blank" \| "grid" \| "ruled"` | F1 |
| `elements` | array of §4 | Sorted by `z` (paint order), ties by `id`. |
| `edges` | array of §6 | Sorted by `id`. |
| `assets` | array of `{ "sha256", "mime", "bytes" }` | Every asset any element references. Files live at `assets/<sha256>.<ext>`. |

## 3. IDs
ULIDs with a type prefix: `nb_` notebook, `sec_` section, `pg_` page, `n_` node, `e_` edge, `t_` table, `c_` cell, `s_` stroke or shape, `job_` job, `cs_` changeset. Assets use their SHA-256 hex digest. IDs never change and are never reused.

## 4. Elements
Every element has `id`, `kind`, `z` (a fractional index string), `x`, `y` (page coordinates, CSS pixels at zoom 1), and optional `locked`, `layer`, `parent` (a frame's id).

### 4.1 Ink — `"kind": "ink"`
```json
{ "id": "s_…", "kind": "ink", "z": "a1", "x": 80, "y": 200,
  "tool": "pen", "color": "#111111", "width": 2.5,
  "points": [[0, 0, 0.42], [3.1, 1.25, 0.47], [6.4, 2.9, 0.51]] }
```
`points` are `[x, y, pressure]` relative to the element's `x`, `y`. Pressure is 0–1, or `null` for devices without pressure. `tool` is `pen` or `highlighter`.

### 4.2 Shapes — `"kind": "line" | "arrow" | "rect" | "ellipse"`
`w`, `h`, `stroke`, `fill`, `dash`. Lines and arrows carry `points` like ink, without pressure.

### 4.3 Images and printouts — `"kind": "image" | "printout"`
`w`, `h`, `asset` (sha256). A printout page adds `"pdf": { "asset": "<sha256 of the PDF>", "pageIndex": 2, "widthPt": 612, "heightPt": 792 }` (SPEC F4).

### 4.4 Nodes — `"kind": "node"`
```json
{ "id": "n_…", "kind": "node", "z": "a5", "x": 400, "y": 120, "w": 320, "h": 180,
  "type": "idea", "title": "Canvas", "status": "active", "tags": ["core"],
  "body": [],
  "ports": [{ "name": "in", "type": "any" }, { "name": "out", "type": "any" }],
  "views": { "free": { "x": 400, "y": 120 }, "tree": { "x": 600, "y": 300 } },
  "primaryParent": "n_…" }
```
`type`: `idea | note-block | doc | asset | voice | frame` (SPEC §5). `body` is a block list (§5). `doc` nodes add `source: { "kind": "file" | "url" | "asset" | "mcp", "ref": "…" }`.

## 5. Blocks and rich text
```json
{ "type": "paragraph", "runs": [{ "text": "Merged ", "marks": {} }, { "text": "header", "marks": { "bold": true } }] }
{ "type": "list", "style": "bullet" | "number" | "check", "items": [{ "checked": false, "blocks": [] }] }
{ "type": "image", "asset": "<sha256>", "w": 200, "h": 120 }
{ "type": "table", "id": "t_…", "columns": [{ "width": 160 }], "rows": [{ "cells": [] }],
  "style": { "border": "hairline", "color": "#2A3449" } }
```
A cell: `{ "id": "c_…", "colspan": 1, "rowspan": 1, "background": null, "blocks": [] }`. A cell's `blocks` may contain tables, to any depth. Merged cells: the covering cell carries `colspan`/`rowspan`; covered positions are absent from their rows, as in HTML.

Marks: `bold`, `italic`, `underline`, `strike`, `code`, `color` (hex), `highlight` (hex), `font` (family name), `size` (pt). A font outside the bundled set is recorded with `"fontLocal": true` (SPEC F3).

## 6. Edges
`{ "id": "e_…", "from": { "node": "n_…", "port": "out" }, "to": { "node": "n_…", "port": "in" }, "kind": "child" | "depends-on" | "references" | "produces" | "custom", "label": null, "origin": "user" | "agent", "status": "accepted" | "proposed" }` (SPEC §5, F7).

## 7. Numbers
Coordinates and sizes are rounded to 2 decimals, pressure to 3. `-0` is written as `0`. Timestamps are UTC ISO 8601 with seconds.

## 8. Not in v0
Changesets, history and jobs (they live in the Yjs docs and the index, SPEC §5). Telemetry. A JSON Schema file per type is generated from `core/` types in P1 (`schema/*.schema.json`, SPEC F9.1).
