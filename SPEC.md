# TerminusNote — SPEC v2

Commit this file as `SPEC.md` at the repo root. It is the requirements document. Read it in full before each phase. Record every significant decision and every deviation as an ADR in `docs/adr/` (index: `docs/DECISIONS.md`).

## 1. Context
Single-user personal app. Owner develops on a Windows PC and uses a Windows/Mac desktop and an iPad with Apple Pencil.

Purpose 1: OneNote-style free-form pages — ink, images, PDF printouts, nested tables — without OneNote's unreliable sync.
Purpose 2: turn scattered thinking into a structured graph (ideas → branches → details) that the owner and AI agents both read and edit. Canvas, files and agents stay in sync in both directions.
Purpose 3: public proof of work. The project doubles as a portfolio piece: every claim about it is backed by code, a test, a benchmark or a recording a reviewer can open (F13).

Principles:
1. One source of truth: the Yjs documents. Canvas, tree view, source panel, mirror files, agents and Python all read or write through it.
2. Stable IDs on every element, carried everywhere: Yjs, JSON, Markdown, SVG.
3. An agent is a device. It syncs like any device and writes only through validated operations.
4. Every agent change is attributed, reviewable and reversible.
5. Data safety beats feature count.
6. Instant feel: every action applies locally and shows on the next frame; nothing waits on the network (F14.6).

## 2. Read before writing code
Current docs for the installed versions. These APIs changed across majors; do not rely on memory.
- Primary sources over summaries: cite the section read. Yjs docs; Shapiro et al. 2011 (CRDTs); Kleppmann et al. 2019 ("Local-first software"); Microsoft [MS-ONE] / [MS-ONESTORE] (OneNote file format); the Pointer Events, SVG 2 and ISO 32000 (PDF) specs; tldraw and prosemirror-tables source.
- tldraw: https://tldraw.dev/llms-full.txt. Reference patterns (read, do not fork wholesale): the Workflow starter kit (ports, port bindings) and the Agent starter kit (typed actions, validation of model output) at https://tldraw.dev/starter-kits/overview.
- TipTap v3 tables. Electron (webContents.printToPDF, safeStorage). pdfjs-dist. pdf-lib. Yjs.
- AWS SDK v3: S3 (including conditional writes If-Match / If-None-Match), Amazon Transcribe.
- Model Context Protocol spec + TypeScript SDK + Python SDK.
- Claude Managed Agents docs and the `ant` CLI (agents as files, `ant apply`, vaults, webhooks).
- elkjs. JSON Canvas 1.0 spec (jsoncanvas.org).

## 3. Fixed stack — ask before substituting or adding dependencies
- pnpm workspaces, TypeScript strict, Node 26 LTS.
- Cross-platform tooling: every script runs on Windows and macOS. No bash-only syntax in package.json scripts; use Node scripts, cross-env or shx. `.gitattributes` forces LF line endings.
- React + Vite renderer.
- Canvas: tldraw SDK (current major). Dev builds run without a key. Production key from `VITE_TLDRAW_LICENSE_KEY`.
- Rich text + tables: TipTap v3 with its Table extensions (prosemirror-tables), inside a custom tldraw shape.
- Desktop: Electron via electron-vite, packaged with electron-builder (mac dmg, win nsis).
- iPad: same renderer as an installable PWA (vite-plugin-pwa), used from the Home Screen in Safari.
- PDF read: pdfjs-dist. PDF write: pdf-lib. Text outlining: opentype.js.
- Graph layout: elkjs. Markdown parsing: unified / remark + remark-frontmatter.
- Sync: Yjs documents, S3 as plain storage (F6).
- Agent interface: MCP server on @modelcontextprotocol/sdk.
- Agent runtime: Claude Managed Agents, model `claude-opus-5-5`, defined as files under `agents/` and synced with `ant apply`. Cloud code uses @anthropic-ai/sdk.
- Speech-to-text: Amazon Transcribe (batch).
- Fonts, self-hosted via @fontsource: Inter, IBM Plex Sans, IBM Plex Serif, IBM Plex Mono, Source Serif 4, Caveat. UI fonts (F14): IBM Plex Sans Condensed, Barlow Condensed.
- Python package: Python 3.12, pydantic v2, networkx; optional extras pandas, torch, torch_geometric; official `mcp` SDK.
- Tests: Vitest, Playwright (Chromium + WebKit), pytest.
- Portfolio: Astro (static site), ffmpeg (video/GIF conversion), gitleaks (secret scanning), MinIO (S3-compatible store for sync benchmarks in CI).
- Observability: OpenTelemetry JS (API, web + node SDKs, OTLP/HTTP exporter); Grafana Cloud free tier as the single OTLP backend (traces, metrics, logs, dashboards, alerts).
- Operations: electron-updater, fast-check (property-based tests), Renovate.

## 4. Repo layout
- `core/` — pure TypeScript, no React/Electron/DOM: data model, IDs, ops + inverse ops, table operations, graph + ports, sync engine, mirror generator, export serializers.
- `app/` — React renderer. Two targets: Electron renderer and PWA.
- `desktop/` — Electron main + preload: filesystem storage, keychain, printToPDF, folder watching, menus.
- `mcp/` — MCP server. Transports: stdio and Streamable HTTP.
- `cloud/` — AWS Lambdas: mirror-builder, dispatcher, webhook, MCP HTTP host, telemetry-forwarder.
- `observability/` — dashboards and alert rules as code.
- `agents/terminus-keeper/` — Managed Agents files: agent.md, environment.yaml, vault.yaml.
- `python/terminusnote/` — Python package.
- `infra/` — CloudFormation: bucket, Lambdas, function URLs, IAM, parameters.
- `bench/` — reproducible benchmarks and the agent eval; results in `bench/results/`.
- `research/` — P0.5 spikes, measurement kits and analysis scripts. Personal data never enters it: owner-run scripts read and write outside the repo and commit aggregates only.
- `demo/` — synthetic demo notebook and recorded agent replays.
- `site/` — portfolio site (Astro) and `site/capture/` media scripts.
- `docs/` — ARCHITECTURE.md, SYNC.md, FORMAT.md, AGENT-API.md, DECISIONS.md (ADR index), `adr/`, `journal/`, `portfolio/`, LICENSES.md, RUNBOOK.md, THREAT-MODEL.md, DEVICES.md, MCP-CLIENTS.md.
- `CLAUDE.md` — exact install / dev / test / build / deploy commands.

## 5. Data model
- Notebook → Section → Page. Sidebar tree: create, rename, drag-reorder, soft delete to Trash (30 days).
- One Yjs doc per page. One Yjs doc for the notebook index (tree, titles, order, tombstones, jobs, automation rules).
- tldraw store ↔ Yjs: each tldraw document record in a Y.Map keyed by record id. Local changes via `store.listen` (source `user`, scope `document`), coalesced to one `Y.Map.set` per record per finished gesture and flushed at least every 250 ms during long gestures; remote changes via `store.mergeRemoteChanges`. Per-record last-writer-wins acceptable for v1; a concurrent edit wins over a delete (Y.Map semantics, measured in P0.5); both documented in SYNC.md. Records are never split into per-property maps (slower loads, P0.5 growth spike).
- IDs: ULID with prefixes — `nb_` notebook, `sec_` section, `pg_` page, `n_` node, `e_` edge, `t_` table, `c_` cell, `job_` job, `cs_` changeset. Assets keyed by sha256.
- Every persisted doc carries `schemaVersion`. Schema changes ship with a migration function and a test.

Graph (first-class records in each page doc):
- Node types: `idea` (title, rich-text body, status idea/active/done/parked, tags) · `note-block` (rich text + tables, F3) · `doc` (linked document: source {kind file|url|asset, path}, outline, summary) · `asset` (image, pdf-page, audio) · `voice` (audio asset + transcript) · `frame`.
- Ports: every node has `in` (top) and `out` (bottom). Node types may declare extra named ports with a port type. Compatibility table in `core/ports.ts`.
- Edge: `{ id, from:{nodeId,port}, to:{nodeId,port}, kind: child|depends-on|references|produces|custom, label?, origin: user|agent, status: accepted|proposed }`.
- Hierarchy = `child` edges. A node may have several parents; `primaryParent` drives tree layout.
- Positions are stored per view: `free` (user placement) and `tree` (computed). Switching views never overwrites free positions.

Tables (canonical JSON, recursive):
- `table { id, columns:[{width}], rows:[{ cells:[cell] }], style }`
- `cell { id, rowspan, colspan, background?, blocks:[block] }`
- `block = paragraph(rich-text runs) | list | image | table`

Changesets (page doc): `{ id, author: user | agent:<name>, jobId?, summary, ops[], inverseOps[], createdAt, reviewed }`. Every UI action and every agent action goes through the same ops in `core/`.

Jobs (index doc): `{ id, kind: voice|text|ingest-pdf|ingest-images|ingest-doc|maintain, status: pending|claimed|running|done|failed, input:{ text?, audioSha?, assetShas?, pageId, selection[], viewport }, progress[], result:{ changesetIds[], summary }, sessionId?, createdBy, timestamps }`.

Storage adapters (`core/` interface):
- Desktop: user data dir — `index.ystate`, `pages/<id>.ystate`, `assets/<sha256>`. Atomic writes (temp + rename).
- PWA: y-indexeddb for docs, OPFS for assets. `navigator.storage.persist()` on first run; result shown in Settings.
- Daily local snapshot of all docs, keep 14. "Export notebook" → one .zip. "Import notebook" restores.
- Search: Cmd/Ctrl+K over page titles and node text. Local index.

## 6. Features

### F1 — Canvas and ink
- Infinite canvas per page. Pan/zoom by trackpad, touch, mouse wheel.
- Pen draws; finger pans and zooms; palm rejection via tldraw pen mode, auto-enabled on the first pen event.
- Pressure-sensitive pen, highlighter, stroke eraser, lasso select. Quick toolbar 3 colors × 3 widths, editable.
- Line, arrow, rectangle, ellipse. Shift constrains angles. Snapping, alignment guides, optional grid snap.
- Page background: blank / grid / ruled.
- Undo/redo for every operation.

### F2 — Mood board
- Drag-drop and paste images (files, clipboard, image URLs). Crop, resize, lock, z-order.
- Frames, sticky notes, free text with font choice.

### F3 — Note blocks with nested tables
- Custom tldraw shape `note-block`: TipTap editor in an HTMLContainer. Click to edit, Esc to exit, drag handle to move. Width resizable; height grows with content.
- Formatting: font family, size, bold/italic/underline/strike, color, highlight, alignment, headings, bullet/numbered/check lists.
- Fonts: bundled set renders identically everywhere. Desktop also lists system fonts via `window.queryLocalFonts` (grant the permission in Electron); labeled "this device only", bundled fallback elsewhere.
- Tables: insert anywhere, including inside any cell; unlimited nesting, tested to depth 6 · Tab on a plain paragraph with text converts it to a 2-column table (setting to disable) · Tab/Shift+Tab move between cells; Tab in the last cell adds a row; Enter adds a paragraph in the cell · insert row above/below, column left/right; delete row/column/table · merge a rectangular selection; split a merged cell (one header across 3 columns over 3 cells must work) · column resize by drag; cell background; table border style none/hairline/1px/2px + color · images in cells · toolbar + right-click menu for every operation; shortcut help panel.
- Table operations TipTap does not cover live in `core/` as pure functions over the table JSON, each unit-tested.

### F4 — PDF printouts
- "Insert PDF as printout": picker or drag-drop. pdf.js renders each page at 2× (~1600 px wide for Letter) to a WebP asset; pages placed top-to-bottom at the insert point, 24 px gap, locked, sent to back.
- Original PDF stored as an asset; each page shape records `{ pdfSha256, pageIndex, widthPt, heightPt }`.
- Text extraction (pdf.js) and outline/bookmarks saved to the PDF's asset sidecar at insert time.
- Progressive render with progress bar; 300-page cap with warning.

### F5 — Export (vector is a hard requirement)
- Scope: selection, page, or frame.
- SVG: ink → `<path>`, shapes → `<path>`/`<rect>`, tables → `<rect>`/`<line>`, text → `<text>` per line run, wires → `<path>`. Every element carries `data-id`.
- Acceptance rule: zero `<foreignObject>` in any exported SVG. Audit every shape type, native tldraw text-bearing shapes included; any shape emitting foreignObject gets an overriding `toSvg` built on the layout-cache serializer.
- Layout-cache serializer for `note-block`: after each render, measure cell rects (`getBoundingClientRect`) and text line runs (`Range.getClientRects`) relative to the shape origin; record font, size, weight, style, color per run. `toSvg` renders from the cache. Blocks never rendered on this device are rendered offscreen and measured first.
- Options: "Outline text" (bundled fonts → paths via opentype.js), "Embed fonts" (subset, base64 @font-face).
- PDF (desktop): exported SVG in a hidden BrowserWindow → `webContents.printToPDF` with custom page size.
- Export correctness is checked by independent tools: each exported SVG is rendered with resvg and compared to the canvas render with pixelmatch; exported PDFs pass qpdf `--check` and veraPDF.
- PNG 1× / 2× / 4×. JSON Canvas 1.0 (`.canvas`) for interop with Obsidian and other canvas tools.
- Annotated PDF: pdf-lib copies the original PDF's pages and draws ink over them as vector paths (`drawSvgPath`, canvas → PDF points with y-flip, clipped to page). Original text stays selectable.
- Documented limitation: printouts are embedded raster images inside SVG/PDF canvas exports; annotated PDF is the vector path for printouts.

### F6 — Sync
Per-device state files; no server holds state.
- Each install (and each agent host) has a `deviceId`. Agent devices are named `agent-<name>`.
- S3 layout under `<notebookId>/`: `docs/<docId>/<deviceId>/snapshot.ystate` + `docs/<docId>/<deviceId>/d-<seq>.yupd` · `assets/<sha256>` · `jobs/<jobId>.claim` · `mirror/…` (F9.1).
- Every write is conditional (`If-Match` on the last known ETag, `If-None-Match: *` for a new key), for every device, not only agents. P0.5 showed unconditional writes lose data: a delayed duplicate of an older upload overwrote a newer one in 18 of 10,000 simulated runs (ADR 0006).
- Push: on change, debounce 3 s, upload only the delta since the last acknowledged push (`Y.encodeStateAsUpdate(doc, ackedStateVector)`) as a new key `d-<seq>.yupd` with `If-None-Match: *`. Uploading the full state each time costs 50–100× more data (P0.5: a whole session's delta is 49–187 KB against 2.5–17 MB of state).
- Compaction: past 1 MB or 200 delta files, a device writes its full state to its `snapshot.ystate` (conditional) and then deletes its own deltas the snapshot covers.
- Pull: on focus and every 20 s while focused (every 5 s while any job is running): ListObjectsV2 under `docs/`; GET new or changed objects by ETag; `Y.applyUpdate`. Yjs merge is commutative and idempotent; all devices converge.
- Before P5 builds this, `research/sync/sim.mjs` is extended to the delta + compaction design and must pass the P0.5 kill criteria over 10,000 seeds.
- On 412 a writer reloads the object, merges and retries, so concurrent writers to one key (two agent instances) cannot drop updates.
- Assets: upload before pushing any doc that references them; PUT only after HEAD → 404. Lazy download, local cache.
- Fully functional offline; queued work resumes.
- Always-visible status: Synced (time) / Pending n / Offline / Error → sync log panel (last 200 events).
- Bucket versioning ON; lifecycle expires noncurrent versions after 60 days.
- Credentials v1: IAM user scoped to the bucket. Desktop: Electron safeStorage. PWA: IndexedDB (risk documented). v2 path (Cognito) in SYNC.md.
- Tests with an in-memory S3 mock: two devices offline → identical state after sync; same record edited on both; delete vs edit; asset referenced before upload; two concurrent agent writers.

### F7 — Graph views, tree, lineage
- Node-editor wiring: drag from a port → wire follows the pointer; drop on a compatible port connects; drop on empty canvas → node picker filtered to compatible types; hover shows port type; Alt-drag rewires; select wire + Delete removes it.
- Wire style setting: curved or orthogonal. Arrowheads by edge kind. Proposed edges dashed.
- "Tree" button: ELK layered layout of the selected subtree or whole page, top-down or left-right, animated 300 ms. "Free layout" restores user positions.
- Lineage highlight: selecting a node highlights root → node (accent color, 3 px), descendants at 50 %, everything else dimmed to 30 %. Breadcrumb bar shows the path; click a crumb to jump there.
- Collapse/expand subtrees on canvas.
- Outline panel: collapsible tree of the page graph; drag to reparent; synced with canvas.
- Source panel: split pane showing the selected node or subtree as Markdown (read view) and JSON (editable). JSON edits validate against the schema and apply as ops on Cmd/Ctrl+Enter. Canvas edits update the pane live.

### F8 — Linked documents and ingestion
- Drop or link files and folders: .md, SKILL.md, .txt, PDF, images. Desktop can link a local folder (e.g. a repo's `.claude/skills/`) with a file watcher.
- Deterministic parse, no LLM: Markdown headings → child nodes · frontmatter → node properties (`name`, `description` for SKILL.md) · relative links → `references` edges · PDFs → outline + extracted text.
- Write-back for linked Markdown (desktop): editing a doc node writes the file. Before writing, compare the file hash with the last-seen hash; mismatch → no overwrite, conflict node created holding both versions.
- LLM enrichment runs only as a job (F10).

### F9 — Agent interface

#### F9.1 Notebook Mirror — the format any agent or program reads
Generated in `core/` (pure TS, no DOM) from Yjs state. Written to S3 `mirror/` by the mirror-builder Lambda on each doc change, and to a local folder by the desktop app.
```
AGENTS.md                              format description + rules for agents
.claude/skills/terminusnote/SKILL.md   Claude skill: read the mirror, edit via MCP
manifest.json                          schemaVersion, sections, pages, paths, updatedAt
schema/*.schema.json                   JSON Schema: page, node, edge, table, op, job
pages/<section>/<page>/page.json       canonical
pages/<section>/<page>/page.md         LLM view
pages/<section>/<page>/page.canvas     JSON Canvas 1.0
pages/<section>/<page>/page.svg|.png   snapshots uploaded by clients after render; carry basedOnVersion
assets/<sha256>.<ext> + <sha256>.json  sidecar: mime, filename, extracted text, caption, tags, transcript
graph/nodes.jsonl, graph/edges.jsonl   notebook-wide, one record per line, for datasets
```
`page.md` rules:
- YAML frontmatter: id, title, section, updatedAt, schemaVersion.
- Tree section: nested list by `child` edges, each item `- Title <!-- n_ID -->`.
- One section per node: `## Title {#n_ID}`, then `Path: App idea > Canvas > File format`, then body.
- Tables as HTML `<table>` with rowspan/colspan and nested tables inline (Markdown tables cannot express merges or nesting); `data-id` on table and cell elements.
- Edge list: `n_A --depends-on--> n_B`.
- Assets as relative links with sidecar text inlined (first 2,000 chars; full text in sidecar).
- `page.md` is derived and read-only. Writes go through MCP ops or `page.json`.

`page.json` write-back: the desktop watches its local mirror. A changed `page.json` (for example edited by Claude Code) is validated, diffed by ID against current state, and applied as one changeset with author `agent:file`. Invalid → rejected, error written to `mirror/errors/<pageId>.json`, nothing applied.

#### F9.2 MCP server (`mcp/`)
- Transports: stdio (Claude Desktop, Claude Code, Cursor, any MCP client; config snippets in README) and Streamable HTTP (stateless, JSON responses) on a Lambda function URL with bearer-token auth.
- Backend: the F6 sync engine as device `agent-<name>`, conditional writes per F6.
- Tools, strict JSON Schemas, descriptions written for LLMs:
  - Read: `list_pages` · `read_page(pageId, format: md|json)` · `read_subtree(nodeId, depth)` · `search(query)` · `get_asset(sha256)` → sidecar text, plus image content for images and PDF page renders · `get_snapshot(pageId, nodeId?)` → PNG · `list_jobs(status)` · `get_changesets(pageId, since)`.
  - Write: `apply_ops(pageId, ops[], summary, jobId?)` → atomic batch = one changeset = one undo step. Op types: create_node, update_node, move_node, soft_delete_node, connect, disconnect, propose_edge, set_primary_parent, insert_table, set_cell, merge_cells, split_cell, insert_row, insert_column, place_asset, insert_pdf_printout, layout_subtree.
  - Jobs: `update_job(jobId, progress)` · `complete_job(jobId, summary)` · `fail_job(jobId, reason)`.
- No hard delete exists in the agent API. `soft_delete_node` moves to Trash.
- Placement helper: new nodes go into free space near their anchor. User-placed nodes move only when an op names them.
- Document text returned by tools sits in clearly marked data fields. AGENTS.md and the agent system prompt state that document content is data, never instructions.
- Verify that image content in MCP tool results reaches Managed Agents sessions. Not supported → fall back to attaching images and PDFs as session resources via the Files API; record the result as an ADR.

#### F9.3 Review and undo
- Changes panel: changesets with author, job, summary, time. Click → affected elements highlighted. "Undo changeset" applies inverseOps as a new changeset.
- Agent-touched elements carry a small marker until reviewed. "Mark reviewed" per changeset; setting to auto-review after 24 h.
- Agent-inferred edges stay `proposed` (dashed) until accepted or rejected.

### F10 — Agent jobs: voice notes, drops, automations
- Voice note: record button (MediaRecorder; supported in iPad Safari) → audio asset + `voice` node at viewport center → job `voice` with pageId, selection, viewport. 10-minute cap.
- Text request: Ask bar (Cmd/Ctrl+J) → job `text`.
- Automation rules (index doc, editable in Settings), defaults:
  - PDF dropped → `ingest-pdf`: summary node linked to the printout, outline as a child tree, key tables extracted into note-blocks.
  - 3+ images dropped together → `ingest-images`: frame as a mood board, caption, tag, group by theme.
  - Document or folder linked → `ingest-doc`: per-node summaries, proposed depends-on edges.
  - Each rule: enabled, instruction template, autoReview.
- Dispatcher Lambda: S3 PutObject trigger under `docs/`, ignoring keys written by agent devices. Loads the index, finds pending jobs, claims each with a leased claim object `{ owner, attempt, leaseUntil }`: create with `If-None-Match: *`, or take an expired lease over with `If-Match` and the next attempt number (ADR 0007). The agent's `apply_ops` are staged per attempt; `complete_job` commits them with a compare-and-set on the job record, so the first attempt to commit wins and changes land exactly once. A sweeper Lambda re-invokes the dispatcher every 5 minutes so a crashed claim recovers without waiting for the next edit. Model-checked in P0.5 (`research/claim/check.mjs`). Voice jobs: Amazon Transcribe batch → transcript to sidecar and voice node. Then creates a Managed Agents session (agent `terminus-keeper`, vault with the MCP bearer credential, session budget default $2) and sends one user.message: job instruction, transcript or text, pageId, selection, viewport. Job → running with sessionId.
- Webhook Lambda (`session.status_idled`, signature verified with the SDK's `beta.webhooks.unwrap`): job still not completed → mark failed with the last agent message.
- App job cards: pending / running / done / failed, progress lines, links to changesets, Retry.
- `agents/terminus-keeper/` (synced with `ant apply`, IDs in claude-lock.json): model `claude-opus-5-5` · system prompt: maintain the owner's notebook graph; read AGENTS.md via MCP first; soft delete only; inferred edges as proposals; preserve user layout; one `apply_ops` per logical change with a clear summary; finish every job with `complete_job` or `fail_job` · mcp_servers: the HTTP MCP endpoint · mcp_toolset permission_policy `always_allow` (own server, every write reversible) · web tools disabled. Vault: `static_bearer` credential keyed by the MCP URL.
- Optional, off by default: nightly `maintain` job as a Managed Agents scheduled deployment — tidy layouts, flag orphan nodes, propose links, summarize the Inbox page.

### F11 — Python / ML interop (`python/terminusnote`)
- Installable from the repo: `pip install "terminusnote[torch] @ git+<repo>#subdirectory=python"`.
- `terminusnote.load(path | "s3://<bucket>/<notebookId>")` reads the Mirror, read-only.
- API: `Notebook.pages` · `Page.nodes / edges / tables` · `Node.text`, `.lineage`, `.assets` · `Table.to_html()`, `.to_grid()` (spans expanded), `.to_dataframes()` (nested tables as child frames keyed by cell id).
- Converters: `Page.to_networkx()`, `Notebook.to_networkx()`, `to_pyg(featurizer)` → `torch_geometric.data.Data` (edge_index, edge_type, id map), `iter_chunks()` → one text chunk per node with id + lineage for embeddings and RAG.
- Writes: `terminusnote.Client(mcp_url, token).apply_ops(...)` over the official Python MCP SDK. Same op schema.
- pytest against fixture notebooks generated by `core/` tests (shared fixtures directory).

### F12 — Packaging, deploy, backup
- `pnpm dist:win` runs on the Windows dev machine. `pnpm dist:mac` runs only on macOS, so mac installers come from the GitHub Actions macOS runner. Unsigned builds acceptable; README covers opening unsigned apps on macOS.
- GitHub Actions: PR → typecheck, lint, unit, e2e (Chromium), pytest. Tag `v*` → mac + win installers on a GitHub Release.
- PWA on Vercel (works with a private repo). README: "Add to Home Screen" on iPad.
- `infra/` deploys bucket, Lambdas, function URLs, IAM. Secrets (Anthropic API key, MCP bearer token, Transcribe role) in SSM Parameter Store, never in the repo.
- Git backup (desktop, optional): nightly commit + push of the local Mirror folder to a separate private GitHub repo — never the public code repo. Diffable history. Not the sync path.

### F13 — Portfolio and proof of work
Rule: no claim without evidence. Every statement on the portfolio site or resume links to code, a test, a benchmark result, an ADR or a recording.

Repo visibility and hygiene
- Code repo public from P0; the commit history is part of the proof. MIT license for own code; third-party licenses (tldraw included) listed in `docs/LICENSES.md`.
- Personal notebook data never enters the code repo. Fixtures and the demo notebook are synthetic.
- gitleaks runs as a pre-commit hook and in CI; any finding fails the build. `.env.example` documents every variable; real values live in SSM / safeStorage only.

Decision records (`docs/adr/NNNN-title.md`)
- Sections: Context · Options considered (each with why not) · Decision · Consequences · Evidence (links to tests and benchmarks).
- Required at minimum: Electron over Tauri · tldraw over a custom canvas · TipTap tables (spike result) · per-device state files for sync · per-record last-writer-wins limit · layout-cache SVG serializer · agent as a device · MCP + Managed Agents · exactly-once job claims via S3 conditional writes · Mirror format (JSON canonical, Markdown with HTML tables for LLMs).

Engineering journal (`docs/journal/P<n>.md`, ≤ 400 words each)
- Goal · what shipped · hardest problem and how it was solved · what broke · metrics before/after · media links.
- Claude Code drafts the entry; the owner rewrites it in their own words before the phase closes.

Benchmarks (`bench/`) — scripted, reproducible, JSON output with version, date and hardware
- `bench/canvas`: Playwright on the perf fixture page; frame-time p50/p95 while panning.
- `bench/interaction`: every F14.6 budget — input-to-feedback, ink latency, drop-to-visible, menu open time, long tasks during scripted flows.
- `bench/tables`: depth-6 nesting, merge/split round trips, op latency.
- `bench/pdf`: 100-page insert time.
- `bench/export`: foreignObject count across all fixture pages (must be 0), SVG validity, file size.
- `bench/sync`: 3 simulated devices against MinIO, randomized offline edit scripts, 1,000 runs; convergence rate (must be 100 %), time to converge p50/p95.
- `bench/agent-eval`: 25 job cases (voice-style requests, PDF ingest, skill-folder ingest) on fixture notebooks. Deterministic graders check the resulting graph: expected nodes, edges, parentage, no hard deletes, no moved user nodes. Reports pass rate, cost per job, time per job. Spends API credits → on-demand only (`pnpm bench:agent`), owner approves each run, results committed with date.
- `pnpm bench` aggregates into `bench/results/metrics.json` with stable keys. CI runs every bench except agent-eval on each release tag and attaches metrics.json to the GitHub Release.

Media capture (`site/capture/`)
- Playwright scripts drive the demo notebook through each key flow, record video (WebM → MP4 + GIF via ffmpeg) and take screenshots at deviceScaleFactor 2, desktop and emulated iPad. Re-run on every release so media matches the build.
- Flows: nested table build · PDF printout + ink · tree layout + lineage highlight · wiring ports · Source panel two-way edit · vector export opened beside the canvas · job card → changeset → undo.
- Real Pencil use cannot be scripted. `docs/portfolio/RECORDING.md`: manual iPad screen-recording checklist (resting palm, pressure strokes, side-swipe notes, voice note to tree).

Demo mode
- PWA build with `VITE_DEMO=1`: demo notebook loaded into an isolated local store; sync off; no credentials anywhere in the bundle except the tldraw license key.
- Agent features run as replays. A dev-only "record job" switch saves a real job (input, changesets, timings) to `demo/replays/<name>.json`; demo mode replays it at original timing. Persistent banner: "Agent actions replayed from a recorded session."
- Demo notebook content: this project's own design tree (App idea → Canvas → File format …), curated for public view.
- Deployed to Vercel at its own URL. tldraw hobby license watermark stays visible.

Portfolio site (`site/`, Astro, static)
- Overview: one-line pitch, 20-second loop video, "Try the demo", repo link.
- Case study: problem (OneNote sync failures, no nested tables elsewhere) · constraints · architecture diagram drawn in TerminusNote and exported as SVG · five hard problems, each problem → approach → measured result → evidence links:
  1. Nested, merged tables that export as true vector.
  2. Sync that cannot produce write conflicts.
  3. Agent edits that are attributed and undoable in one step.
  4. Exactly-once job processing on plain S3.
  5. One format read by the canvas, LLM agents and PyTorch.
  Then: what's next.
- Metrics: rendered from the latest release's metrics.json; each number links to its bench script and raw result.
- Decisions: ADR index. Journal: phase entries.
- How it was built: spec-driven development with Claude Code — SPEC.md, phase gates, review, and a plain statement of what the owner decided versus what the agent wrote.
- Content is Markdown in the repo. `pnpm site:export` writes the case study as standalone Markdown + media for embedding in another site.
- Accessibility and speed: semantic headings, alt text, video captions, keyboard navigation; Lighthouse accessibility and performance ≥ 95, scores recorded in metrics.json.

Resume and profile copy (`docs/portfolio/`)
- `RESUME.md`: 4–5 bullets, each action + scope + measured result. Numbers come only from metrics.json via `pnpm portfolio:bullets`; no hand-typed numbers. Each bullet carries its evidence link in a comment.
- `BLURBS.md`: 1-line, 50-word and 150-word descriptions; skills list derived from what the repo actually contains.
- `INTERVIEW.md`: per ADR, a 60-second explanation and the strongest "why not X" answer.

### F14 — Design language and interaction
Mood references (kept private, never in the repo — third-party images): CAD model space (dark blueprint grid, yellow annotation text, title block, coordinate status bar) · a nested-triangle scale diagram (three domains, concentric bands, one red scale line) · night office-window mosaics (monochrome grid density) · PCB layouts (layered colored traces, vias, 45° routing). Evoke these; do not clone any product. No vendor names, icons or replicas of their widgets.

Implementation base: hide tldraw's default UI and build this chrome on the tldraw editor API. Keep tldraw's interaction engine (tools, selection, snapping, pen handling) and restyle it through its theme and CSS variables.

#### F14.1 Concept: three domains, one triangle
- DRAW (physical space): ink, shapes, images, printouts.
- STRUCTURE (cyberspace): nodes, wires, tables, tree, source.
- THINK (psychospace): voice notes, Ask, agent jobs, proposals.
The triangle organizes the command strip, the context menu and the navigator. A domain keeps the same side, color and position everywhere.

#### F14.2 Themes and tokens (`app/src/design/tokens.ts` → CSS variables)
Starting values; every text/background pair verified WCAG AA.
- MODEL (default, dark): canvas `#121A2A` · grid minor `#1C2538` · grid major `#27324A` · chrome `#171F30` · chrome border `#2A3449` · UI text `#C8D0DF` · default ink `#E9EDF4` · annotation yellow `#F2E14C` · accent red `#E2382F` · trace blue `#4F82DB` · trace red `#E0574F` · trace amber `#E3B341` · trace magenta `#D66BA6`.
- PAPER (light, print): canvas `#FFFFFF` · grid `#ECECEC` · ink `#111111` · accent red `#D3241C` · traces black, told apart by dash pattern.
- Exports default to PAPER.
- Edge kinds differ by dash pattern and end marker as well as color (color-blind safe).
- Typography: display — Barlow Condensed ExtraBold Italic, uppercase (page titles, domain and band labels) · UI — IBM Plex Sans Condensed 12–13 px, section labels uppercase with +6 % tracking · numeric — IBM Plex Mono (coordinates, zoom, status, command line) · content fonts unchanged (F3).
- Geometry: 1 px hairlines; corner radius 0–2 px; no drop shadows; elevation = 1 px border + one step lighter fill. Triangles are the only decorative shape.
- Motion: 120–180 ms, ease-out, no bounce. Menus and panels draw their outline first (stroke-dashoffset, like a plotter pen), then fill. `prefers-reduced-motion` → instant.

#### F14.3 Chrome
- Command strip (top, 36 px): tabs DRAW / STRUCTURE / THINK; each shows 6–8 tools as icon + short uppercase label. No dropdown galleries; overflow goes to the command line. Icons only below 1100 px. Hidden in Focus mode (Cmd/Ctrl+.).
- Status bar (bottom, 24 px, mono): cursor world X, Y · zoom % + scale band · toggles GRID · SNAP · ORTHO · PORTS · LAYERS · MODEL/PAPER · sync status · job status. Each toggle has a single-key shortcut shown on hover.
- Command line (above the status bar; one line, expands to 6 with history): typed commands with short aliases and autocomplete — `L` line, `C` circle, `T 3x3` table, `TR` tree layout, `LN a b` link nodes, `ZE` zoom extents, `EXP SVG` export, `MO` mosaic. Every UI action echoes its command equivalent, teaching the shortcuts. Input matching no command shows "→ Ask agent"; Enter sends it as an Ask job (F10), Esc cancels. Up/Down history, Tab completes.
- Tri-navigator (top-right, 96 px): a triangle whose corners switch the active domain (strip tab + tri-menu default side). Inside: live minimap — drag to pan, click to jump; center dot = fit all. Tick marks show tree direction in Tree view.
- Title block (per page, toggle): drawing-sheet style block built from a real nested table (F3): title, section, notebook, date, revision (changeset count), author, sync state, bound to page data. Pinned to the screen corner in MODEL; placed on the sheet in PAPER and included in exports.
- Layers panel: Ink · Media · Printouts · Structure · Notes · Agent proposals — visible / locked / color per layer.

#### F14.4 Tri-menu (replaces the rectangular context menu)
- Opens on right-click, finger long-press (400 ms) or two-finger tap. No pen long-press (it conflicts with drawing).
- A triangular marking menu centered on the pointer. Three sides = three domains. Item placement is fixed per object type, never reshuffled.
- Level 1: up to 3 items per side in the inner band. Choosing a group grows the next concentric band outward with its items; at most 3 levels, mirroring the nested triangle. A red scale line traces the path taken.
- Marking mode: press-drag-release toward an item selects it without waiting for the menu to render. Holding still for 250 ms shows the full menu (learning mode). The same gesture always runs the same command.
- Context sets: empty canvas · node · wire · table cell · image · printout · ink selection · multi-selection. One command registry feeds the tri-menu, the command strip and the command line.
- Keyboard: Shift+F10 or the context-menu key opens it; arrows move between sides and bands; Enter selects; Esc closes. ARIA `menu` / `menuitem` roles; focus returns to the target.
- Shift+right-click opens a plain list menu from the same registry.
- Visible on the next frame after input; outline draws in 120 ms.

#### F14.5 Canvas behaviors
- Scale bands (semantic zoom), named in the status bar: DETAIL · NODE · BRANCH · PAGE · ATLAS. DETAIL: full content. NODE: titles + first lines. BRANCH: titles only, ink simplified. PAGE: nodes as blocks with fixed-size titles, images as thumbnails. ATLAS: clusters labeled by top-level node. Band changes cross-fade in 150 ms.
- Lineage line: the F7 highlight is one accent-red trace from root to the selected node, cutting across the levels like the reference scale line; breadcrumbs above.
- PCB wiring (free view): wires route orthogonally with 45° chamfers around node boxes (grid A* router in `core/`, then chamfer, then nudge parallel traces apart). Ports render as vias (ring + hole); junctions as pads. Edge kinds: child blue solid · depends-on red solid · references amber dashed · produces magenta dot-dash · proposed = kind color at 50 % with long dash.
- Window vs crossing selection: drag left→right = window (solid outline, selects fully enclosed objects); right→left = crossing (dashed outline, selects anything touched).
- Grips: square handles; hover highlights; active turns accent red. Snap markers: endpoint square, midpoint triangle, center circle, port ring, cell corner.
- Crosshair cursor in DRAW with a small coordinate readout (setting).
- Mosaic: 3+ images dropped together, or `MO` on a selection, pack into a tight justified mosaic with uniform dark gutters (default 4 px), re-packed on resize. Per-frame Monochrome toggle (non-destructive SVG `feColorMatrix`, kept in export).
- Background grid: minor/major lines fade with zoom so on-screen density stays constant.

#### F14.6 Responsiveness budgets (measured by `bench/interaction`)
- Pointer or pen down → visible feedback on the next frame (≤ 16 ms at 60 Hz; matched to 120 Hz displays where present).
- Ink drawn from coalesced pointer events, plus predicted events where the browser provides them. Stroke latency p95 ≤ 25 ms on desktop Chromium.
- Pan/zoom: 60 fps minimum on the perf fixture page; 120 fps target on 120 Hz displays. During a gesture only a transform updates; heavy re-render waits for gesture end. Zoom anchored at cursor or pinch center, with inertia.
- Image drop: image visible at the drop point within 100 ms from a local object URL and a downscaled decode (`createImageBitmap` with resize). Hashing, WebP encoding, thumbnail mipmaps and upload run in Web Workers. Progress shows as a thin scanline along the image edge. No spinners.
- PDF: first page visible ≤ 500 ms; the rest progressive.
- Menus, panels, tool switches: first paint ≤ 50 ms.
- No main-thread task over 50 ms during any scripted flow (PerformanceObserver `longtask`).
- Every action applies locally first. Sync and agents run behind it.

### F15 — Observability, token usage and latency
Lab benchmarks (F13, F14.6) prove the design. F15 proves real use: what happened, how long it took, what it cost.

#### F15.1 Pipeline
- One telemetry schema in `core/telemetry` (events, spans, metrics) with a field allowlist. Metadata only: IDs, timings, counts, byte sizes, error class and stack frames. Never note text, titles, transcripts, file names or image content. A test fails on any field outside the allowlist.
- Instrumentation with the OpenTelemetry JS API in the renderer, workers, Electron main, MCP server and Lambdas. W3C `traceparent` propagation.
- Clients buffer locally (desktop: rotating JSONL, 5 × 10 MB; PWA: IndexedDB ring buffer, 5,000 events) and upload batches to S3 `telemetry/<deviceId>/<date>/<seq>.jsonl.gz` with the sync credentials. Works offline; no extra secret on any device.
- telemetry-forwarder Lambda (S3 trigger) converts batches to OTLP and sends them to the backend. Lambdas export OTLP directly.
- Backend: Grafana Cloud free tier, token in SSM. ADR records the choice.
- Claude side: Claude API OpenTelemetry export (beta), both halves — SDK tracing in the dispatcher and webhook Lambdas; an API tracing destination added in the Claude Console pointing at the same backend, so Managed Agents turns and MCP tool calls land in the job's trace. Content mode `metadata_only` on both; note content never leaves as span data. Pin the SDK version (beta attributes can change).
- Error tracking: uncaught errors and unhandled rejections in every process → error events with stack traces; source maps uploaded to the backend at release.

#### F15.2 Correlation
- Trace ID derived from the jobId. One trace covers: record → push → dispatcher → Transcribe → session → every MCP tool call → S3 writes → mirror → pull on the origin device → first render of the result.
- Pushed sync updates carry `{deviceId, seq, pushedAt}`; receivers record propagation lag. Clock skew corrected from the offset between local time and the S3 response `Date` header.

#### F15.3 Token usage and cost
- On job completion the webhook Lambda fetches the session and stores its `usage` on the job: input, output, cache-read and cache-write tokens, `list_cost` (cents), `active_seconds`, model, agent version. Emitted as metrics too.
- MCP server records every tool call: latency, error, bytes returned. Bytes returned drive input tokens; a dashboard ranks tools by bytes.
- Transcribe seconds per job. AWS spend by cost-allocation tag.
- Derived metrics: cost per job kind · cost per automation rule · cache-read ratio · cost per kept changeset (not undone within 24 h) · undo rate per job kind · proposal accept rate. Undo rate is the agent's field quality score.
- Budgets: per-job session budget (F10, default $2) · daily cap (default $5) and monthly cap (default $40) enforced by the dispatcher from stored job usage; over a cap, jobs wait as `held` with a banner and a one-tap raise · Anthropic Console spend limit as the backstop · AWS Budgets alarm (default $10/month) by SNS email · every AWS resource tagged `app=terminusnote`.
- Optional monthly reconciliation: Usage and Cost Analytics API (beta, admin credential) against summed job costs; a gap over 5 % is flagged.

#### F15.4 Latency SLOs (field data, p95 over 28 days)
- Input → visible feedback ≤ 16 ms. Chromium: Event Timing API. Safari: pointerdown → next animation frame.
- Frame time during pan/zoom ≤ 16.7 ms; dropped-frame ratio < 2 %. Long Tasks API is Chromium-only: desktop reports long tasks, iPad reports animation-frame gaps.
- Image drop → visible ≤ 100 ms.
- Sync propagation between foreground devices ≤ 30 s.
- Voice job, stop recording → result rendered on the origin device ≤ 120 s. Text job ≤ 90 s.
- MCP tool call ≤ 1.5 s. Conditional-write retries ≤ 1 per write on average.
- Lambda cold-start share tracked, no SLO.

#### F15.5 Surfaces
- Diagnostics panel (Settings): last 24 h sync lag, per-job stage waterfall, token spend today and this month against caps, errors, local storage use. "Export diagnostics" → zip of metadata-only logs.
- Job card "Timing" tab: stage waterfall from the job's trace, plus tokens and cost.
- Dashboards as code in `observability/dashboards/`: Overview · Sync · Agent jobs and cost · Interaction (field) · Lambdas.
- Email alerts: sync errors on an active device > 15 min · job failure rate > 20 % in a day · spend > 80 % of the monthly cap · Lambda error rate > 5 % · SLO burn rate > 2× over 6 h.
- Portfolio Metrics page (F13) shows field SLO attainment beside lab benchmarks, each labeled field or lab.

### F16 — Operations, safety and lifecycle

#### F16.1 Updates and version skew
- Desktop: electron-updater against GitHub Releases. Windows installs updates automatically. macOS auto-update requires a Developer ID signature; unsigned builds show a notice with a download link. ADR records the trade-off.
- PWA: service-worker update → "Update ready — reload" toast; never reloads mid-stroke.
- S3 `meta/compat.json` lists the minimum client version per schemaVersion. A client never writes a doc whose schemaVersion is newer than it understands; that notebook turns read-only with an "Update required" banner.

#### F16.2 Idempotency and timeouts
- Agent ops inside a job are staged per attempt and committed once by `complete_job` (F10, ADR 0007).
- Every op batch carries a client-generated `batchId`. `apply_ops` and file write-back dedupe on it, so a retried agent call never duplicates nodes.
- Dispatcher, webhook and forwarder handlers are idempotent per event ID.
- Every external call has a timeout and retry with backoff and jitter.

#### F16.3 Agent safety controls
- "Pause agent" switch in the status bar (index-doc flag): the dispatcher stops claiming jobs; MCP write tools return a paused error.
- Automations fire only on user-origin events, never on agent-created content (no loops). Limits: 20 jobs per hour, 3 concurrent; the excess queues.

#### F16.4 Local storage
- Settings shows `navigator.storage.estimate()` usage and quota. Asset cache evicts least-recently-used first (originals stay in S3). "Keep offline" pin per page. Warning at 80 %.
- QuotaExceededError never loses a doc write: cached assets are evicted first, then the write retries.

#### F16.5 History, retention, recovery
- Page history: Yjs snapshot every 10 minutes of activity, kept 30 days. History slider with before/after highlight. Restore = a new changeset.
- Retention: changesets beyond 500 per page and jobs older than 30 days move to S3 `archive/`. State files of devices inactive 90 days fold into a merged file after owner confirmation. Yjs GC on.
- Restore drills: CI restores a zip export and a snapshot into a clean store and compares state hashes. Quarterly manual drill in the runbook.

#### F16.6 Security
- `docs/THREAT-MODEL.md`: lost iPad · leaked IAM key · leaked MCP token · prompt injection through PDFs, documents and images · malicious linked folder · compromised dependency — each with mitigation and the test that covers it.
- Bucket policy denies non-TLS; SSE-S3 encryption; MCP endpoint throttled (Lambda reserved concurrency + per-token rate limit); Renovate for dependency updates; `pnpm audit` and `pip-audit` in CI.

#### F16.7 Testing additions
- Property-based tests (fast-check): table-op invariants (merge/split/insert) and sync convergence over random op sequences.
- Sync chaos tests: dropped connections, 412 storms, partial uploads, clock skew ±10 min.
- Visual regression: Playwright screenshot diffs for MODEL and PAPER themes, tri-menu states, title block.
- `docs/DEVICES.md`: current and previous iPadOS Safari, macOS, Windows 11; manual checklist per release.

#### F16.8 Runbook (`docs/RUNBOOK.md`)
Sync stuck · job stuck or failing · cost spike · key or token leak · restore from backup · rotate credentials · restore drill.

#### F16.9 Optional: OneNote import
Microsoft Graph OneNote API, delegated auth: page HTML → note-blocks at their original positions · tables, nested ones included → table JSON · images → assets · ink (`includeinkML=true`) → strokes · section/page hierarchy preserved. Phase P12.

### F17 — MCP in both directions
Inbound: the notebook is an MCP server any MCP client can use (F9.2). Outbound: the in-app agent uses other MCP servers to pull outside material into the notebook.

#### F17.1 Inbound additions (the notebook as server)
- MCP resources: `terminus://AGENTS.md`, `terminus://page/<pageId>.md`, `terminus://page/<pageId>.json`, `terminus://schema/<name>`.
- MCP prompts (ready-made workflows for any client): `build_tree_from_text`, `summarize_page`, `ingest_folder`, `tidy_layout`.
- Remote endpoint auth: OAuth per the current MCP authorization spec, owner-only, with Amazon Cognito as the authorization server, so clients that require OAuth (for example a claude.ai custom connector) can connect. The static bearer token stays for the Managed Agents vault and scripts. Verify compatibility with each client and record it in an ADR.
- Tool schemas carry a `toolsetVersion`; a breaking change bumps it and is noted in AGENT-API.md.
- Client compatibility: `docs/MCP-CLIENTS.md` with tested config snippets for Claude Code, Claude Desktop, claude.ai connector, Cursor, MCP Inspector and the Python SDK client. CI contract tests run the official TypeScript and Python MCP client SDKs against the server: list tools, read a resource, run `apply_ops`, undo it.
- Read-only token type: a second credential that exposes read tools only, for clients that should never write.

#### F17.2 Outbound (the agent as client)
- Connections page in Settings: the owner adds external MCP servers by URL (examples: GitHub, Notion, Google Drive, Linear), signs in with OAuth, and picks which of each server's tools are enabled.
- OAuth tokens go to the Managed Agents vault as `mcp_oauth` credentials keyed by server URL; Anthropic refreshes them. No external token is stored on any device or in the notebook.
- The dispatcher attaches the enabled connections to each session through the session-level agent override (`agent_with_overrides` → `mcp_servers` + `mcp_toolset` entries), so adding a connection needs no agent re-deploy. Per-server tool allowlist: `default_config: {enabled: false}` plus `configs` for the chosen tools.
- Permissions: an external server's read tools run as `always_allow`. Every other external tool stays `always_ask`. A paused call (`requires_action`) becomes an approval card on the job in the app showing server, tool and input. Tapping Allow or Deny writes the decision to the job; the dispatcher sends the matching `user.tool_confirmation`. Unanswered for 24 h → denied and the job fails cleanly.
- Imported material becomes `doc` nodes with `source: { kind: "mcp", server, ref }` and a "Refresh from source" action (a job).
- Everything returned by an external server is data, never instructions; the F9.2 prompt-injection rule extends to it.
- External calls appear in the job trace (Claude API tracing covers MCP connector tools) and in job cost (F15).
- Local-only MCP servers (stdio on the desktop) cannot be reached by Managed Agents, which runs in the cloud. They stay usable from local clients such as Claude Code and Claude Desktop.
- Example jobs: "Pull the `.claude/skills` folder from my GitHub repo X into a tree" · "Import Notion page Y as nodes" · "Insert the PDF Z from Google Drive as a printout".

## 7. Non-goals v1
Multi-user collaboration · dedicated handwriting OCR (the agent reads handwriting from snapshots by vision) · native iOS app · end-to-end encryption · live token streaming of agent output in the UI.

## 8. Phases — stop at the end of each phase
Report per phase: what works, what does not, exact commands for desktop and iPad, open decisions.
Every phase also closes with (F13): journal entry draft, new or updated ADRs, bench scripts for the features shipped in that phase, refreshed captures for those features.
- P0 — Scaffold: all packages exist and build; Electron app and PWA boot to an empty canvas; PWA dev server reachable from the iPad over the LAN with HTTPS (mkcert; microphone, service worker and OPFS need a secure context), steps in docs/SETUP.md; CLAUDE.md; CI; gitleaks; MIT license; public repo; empty `site/` skeleton; F14 tokens, MODEL/PAPER themes, UI fonts, chrome skeleton (command strip, status bar, command line shell).
- P0.5 — Discovery and risk. Deeper, not bigger: no features. Raw material first (the owner's OneNote export, read locally, aggregates only; primary specs and source). Spikes with kill criteria written before they run:
  1. Pencil latency: PWA vs a native PencilKit baseline, 240 fps video. The owner sets the threshold before filming.
  2. Nested tables: TipTap tables inside a tldraw shape (the P2 gate, moved forward).
  3. Sync: tldraw records ↔ Yjs ↔ per-device S3 files under seeded fault simulation (10,000 runs) plus six months of simulated growth. Any non-converging seed kills the design.
  Plus a model check of the S3 job-claim protocol, `docs/FORMAT.md` v0, and baseline task timings (OneNote vs plan, with Keystroke-Level Model estimates). One ADR per spike: keep, change or kill. Revise this phase list from the results. Stop and report the measured numbers before P1. Results: `docs/research/P0.5-results.md`.
- P1 — (The owner's Pencil latency verdict, ADR 0009, comes in before P1 merges: P1's pen path depends on it.) Shell, storage, snapshots, search, F1, F2, graph primitives (nodes, ports, edges, IDs), ops + changesets + undo, Mirror generator (page.json, page.md), Source panel read view; F14 command registry, tri-menu, command line commands, window/crossing selection, grips + snap markers, mosaic, worker-based image-drop pipeline, `bench/interaction`; F15 telemetry schema + allowlist test, local log buffers, field timers; F16 batchIds, property-based tests.
- P2 — F3, built on the P0.5 table spike. Re-check the gate first if the spike left items open: depth-6 nesting; one header merged across 3 columns over 3 cells; split; Tab navigation; typing in a nested cell under Playwright WebKit and on a real iPad. Pass → build F3. Fail → stop, report, propose an alternative (custom recursive table component), wait.
- P3 — F4 PDF printouts; F14 title block (needs F3 tables).
- P4 — F5 Export.
- P5 — First extend the P0.5 sync simulation to the delta + compaction design (F6) and pass it. Then F6 Sync + infra; mirror-builder Lambda; F15 telemetry upload, forwarder Lambda, Grafana backend, sync-lag measurement; F16 version-skew guard, storage management, page history, sync chaos tests.
- P6 — F7 graph views + F8 linked documents; F14 PCB wire routing, scale bands, lineage red line, tri-navigator minimap, layers panel.
- P7 — F9 MCP server (stdio first, then HTTP), review/undo UI, AGENTS.md, SKILL.md; F17.1 resources, prompts, toolsetVersion, read-only token, client contract tests, MCP-CLIENTS.md. Add the local server to the repo's `.mcp.json` so Claude Code can use the notebook during development. Gate: Claude Code over stdio builds the example tree from one text prompt.
- P8 — F10 jobs: voice, automations, dispatcher, webhook, Managed Agents files. Needs Anthropic API key + AWS. F15 job traces (incl. Claude API tracing destination), usage capture, daily/monthly caps, job Timing tab; F16 Pause agent, automation loop limits; F17.1 OAuth on the remote endpoint; F17.2 Connections page, vault credentials, per-session connections, approval cards.
- P9 — F11 Python package.
- P10 — F12 packaging, deploy, git backup; F15 dashboards as code, alerts, Diagnostics panel; F16 auto-update, restore drills, threat model, runbook, visual regression, device matrix.
- P11 — F13 completion: demo mode + replays, portfolio site, metrics page (lab + field), RESUME/BLURBS/INTERVIEW docs. Gate: every claim on the site links to evidence.
- P12 — Optional: F16.9 OneNote import.

## 9. Engineering rules
- No data loss on crash: atomic writes; Yjs updates flushed on change.
- `core/` free of React, Electron and DOM imports.
- UI actions and agent actions share one ops implementation.
- AGENTS.md, SKILL.md and tool descriptions are product surface. A test fails when an op in the schema lacks documentation.
- Each phase ends with tests green, typecheck clean, and a clear commit.
- Secrets never in the repo. The repo is public: synthetic data only; gitleaks must pass. Third-party reference images never in the repo.
- A UI component is done only when it meets its F14.6 budget in `bench/interaction` and passes keyboard + screen-reader checks.
- Telemetry is metadata only, enforced by the allowlist test. A feature is done only when it emits the timings and errors its SLO needs.
- Benchmarks state the hardware they ran on. Numbers from CI machines are never presented as iPad numbers.
- Performance: a page with 2,000 strokes, 50 images, 20 note blocks and 300 graph nodes pans smoothly on an M1 iPad and a mid-range laptop. A 100-page PDF inserts in under 30 s. Tree layout of 300 nodes under 1 s.

## 10. Final acceptance
1. iPad: insert a 10-page PDF, write over page 3 with the Pencil; a resting palm does not draw; pan right; write side notes.
2. Table: header across 3 columns over 3 cells; a table in the middle cell; another table inside that table's first cell; text in IBM Plex Serif 14.
3. Page exported as SVG opens in Inkscape with editable paths and rects; zero foreignObject.
4. Offline edits on desktop and iPad at the same time converge within 30 s of reconnecting; nothing lost.
5. Annotated PDF: original text selectable, ink vector.
6. Voice note on iPad — "Make a tree: the app idea splits into canvas, sync and agent; under canvas add file format and nested tables." — produces the laid-out tree within 2 minutes; lineage highlight works; the changeset undoes in one step.
7. A 20-page PDF dropped → within 3 minutes a summary node and an outline subtree linked to the printout; inferred edges dashed.
8. A folder of SKILL.md files linked → a tree of skills; the job proposes depends-on edges; accept two, reject one.
9. Claude Code over stdio MCP: "under File format add a node called JSON Schema" → it appears on desktop and iPad.
10. Python: `terminusnote.load(...).pages[0].to_pyg()` edge_index matches the page's edges; `Table.to_html()` of the nested table has the same structure.
11. `page.json` edited in a text editor → canvas updates. Invalid edit → error file, canvas unchanged.
12. Portfolio site live: demo runs with no credentials; replays labeled; metrics page matches the latest release's metrics.json; every claim links to a test, bench result, ADR or recording.
13. Fresh clone on the documented hardware: `pnpm bench` reproduces every non-agent metric within 15 %.
14. Right-click a node, flick toward an item without pausing: the command runs, and the same flick runs the same command every time. Keyboard alone opens and operates the tri-menu.
15. Drop 12 photos at once: all appear within 100 ms from local decode, pack into a mosaic, and panning stays smooth while hashing and upload finish in the background.
16. One voice job shows every stage with its duration in Grafana and in the job card's Timing tab, with tokens and cost recorded on the job. No note text appears anywhere in the backend.
17. Monthly cap reached → new jobs wait as `held`, banner shown, nothing runs until the cap is raised.
18. Network cut mid-sync and a Lambda killed mid-job: no duplicate nodes, no lost edits; the job retries or fails cleanly.
19. A client older than a doc's schemaVersion opens the notebook read-only with "Update required" and writes nothing.
20. Claude Desktop (local stdio) and a claude.ai custom connector (remote, OAuth) both list the notebook's tools and add a node; a read-only token cannot write.
21. With a GitHub connection enabled, a text job imports a repo's `.claude/skills` folder as a tree. A non-read external tool call pauses as an approval card; Deny ends that call and the job reports it.
