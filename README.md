# TerminusNote

An infinite-canvas notebook for desktop and iPad: pen ink over PDF printouts, tables nested inside tables, mood boards, idea trees with node-editor wiring, and true-vector export. Notes sync through AWS without conflicts, and a Claude agent turns voice notes and dropped files into structured trees. An MCP server lets any MCP-capable agent read and edit the notebook.

**Status:** in development, phase P0. Built phase by phase with Claude Code against [`SPEC.md`](SPEC.md).

## After cloning
Turn on the commit checks once per clone. They block any commit that contains a secret, and run the typecheck once code exists. They need [gitleaks](https://github.com/gitleaks/gitleaks) installed.

```
git config core.hooksPath .githooks
```

Full setup for Windows, macOS and iPad testing: [`docs/SETUP.md`](docs/SETUP.md).

## Read more
- [`SPEC.md`](SPEC.md) — full requirements, phases and acceptance tests
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — architecture decision records
- [`docs/journal/`](docs/journal/) — engineering journal, one entry per phase
- [`docs/SETUP.md`](docs/SETUP.md) — how to set up and build this repo

## License
MIT for this repository's code. Third-party licenses are listed in `docs/LICENSES.md`.
