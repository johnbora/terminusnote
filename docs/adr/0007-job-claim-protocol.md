# 0007 — Job claims: lease, takeover, staged commit, sweeper

Status: Proposed
Date: 2026-11-30

## Context
SPEC F10 claims a job with a conditional create of `jobs/<jobId>.claim` (`If-None-Match: *`); a second dispatcher gets 412 and stops. A model check (`research/claim/check.mjs`) explored every interleaving of two dispatchers, the agent session, the webhook, up to 2 crashes, 2 lease expiries and 1 session failure.

## Options considered
### Option A — SPEC v1: conditional create only
Why not: liveness fails. A dispatcher that claims and then crashes before starting the session leaves the claim behind; every later invocation gets 412 and stops, so the job stays pending forever (7-step counterexample in `research/claim/results/check.json`).

### Option B — v2: add a lease, takeover with If-Match, fencing on stale attempts
Why not: safety fails. A slow session applies its ops, its lease expires, a second dispatcher takes over and its session applies the ops again (9-step counterexample).

### Option C — v3: lease + takeover + staged ops committed by compare-and-set + sweeper
Chosen.

## Decision
- The claim object holds `{ owner, attempt, leaseUntil }`. A dispatcher takes an expired lease over with `If-Match` on the claim's ETag and increments `attempt`.
- An agent session's `apply_ops` calls are staged per attempt, not applied.
- `complete_job` commits the staged ops with a compare-and-set on the job record. The first attempt to commit wins; later ones are rejected and told the job is done.
- The webhook fails a job only for the current attempt.
- A scheduled sweeper (every 5 minutes) re-invokes the dispatcher, so a crash never depends on the next edit to recover.
- One job's changes therefore land as one changeset, which matches F9.3's one undo step per job.

## Consequences
- Agent edits appear when the job completes, not progressively. This fits SPEC §7 (no live streaming in v1).
- Two sessions can still run for one job when a lease expires on a dispatcher that is slow but alive. That costs money (bounded by the per-session budget, F10) but cannot apply changes twice. Lease length must comfortably exceed session start-up time.
- SPEC F10 and F16.2 change to this protocol.

## Evidence
- `research/claim/check.mjs` → `research/claim/results/check.json`: v1 156 states, liveness violated; v2 87,581 states, safety violated; v3 65,821 states, safety and liveness hold, duplicate sessions reachable.
