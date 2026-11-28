---
name: phase
description: Run one build phase of TerminusNote as defined in SPEC.md section 8. Use when the user types /phase with a phase id such as P3, or asks to start, continue or close a phase.
---

# Run a phase

Phase id: `$ARGUMENTS`. Empty → ask which phase.

1. Read `SPEC.md` in full, then `CLAUDE.md`, the latest entry in `docs/journal/`, and `docs/DECISIONS.md`.
2. Confirm the previous phase is merged to `main`. Create branch `phase/<id>-<slug>` from an up-to-date `main`.
3. List every item SPEC §8 assigns to this phase, with the F-sections it references, plus the per-phase close-out items (journal, ADRs, bench scripts, captures).
4. Write the plan: files to create or change, tests to write first, risks, open questions. Stop and wait for approval.
5. After approval: build test-first, commit in small steps, run typecheck, lint and tests before each commit.
6. Close-out:
   - Bench scripts for the features shipped in this phase; run them; write results to `bench/results/`.
   - ADRs for decisions made (`/adr`).
   - Journal draft (`/journal`).
   - Refresh captures for the features shipped (from P1 on).
   - Update `CLAUDE.md`: Commands, Repo map, Status.
7. Report: what works, what does not, exact commands for desktop and iPad, open decisions, metrics before → after. Open a PR with `.github/pull_request_template.md`. Do not merge.
