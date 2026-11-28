---
name: agent-prompt-change
description: Change the in-app agent's instructions, configuration or tool descriptions with an eval before and after. Use for any edit under agents/terminus-keeper/, to the Mirror's AGENTS.md or SKILL.md, or to MCP tool descriptions and schemas.
---

# Change the agent safely

1. Branch `agent/<slug>` from `main`.
2. Baseline: ask the owner to approve an eval run (`pnpm bench:agent` spends API credits). Record pass rate, cost per job, time per job.
3. Make the change. Keep the diff minimal; explain every changed line in the PR.
4. Re-run the eval after owner approval.
5. PR body: before/after table for pass rate, cost per job, time per job. Pass rate lower than baseline → do not merge; report the failing cases.
6. After merge: run `ant apply` in `agents/terminus-keeper/` (owner approves), commit the updated `claude-lock.json`, and record the new agent version in the PR.
