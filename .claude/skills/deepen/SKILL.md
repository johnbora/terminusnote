---
name: deepen
description: Make a task, prompt or phase deeper, not bigger. Use when the user types /deepen with a task, prompt or phase id, or asks for a deeper version of something.
---

# Deepen a task

Input: `$ARGUMENTS` — a task, a prompt, or a phase id such as `P3`. Empty → use the most recent request in the conversation.

Read `SPEC.md` and `CLAUDE.md` first. Then, before rewriting anything, answer four questions in order. Answers are specific to this project: name practices, sources and tools, never virtues.

1. **What would a top professional in this field do here that the request doesn't ask for?**
2. **What is the rawest material they would start from**, instead of what has already been digested? Primary sources, real usage data, source code, specs, device measurements. Mark anything personal: it stays on the owner's machine and only aggregates get committed (the repo is public).
3. **Which specific methods and tools would they use**, and what does each one measure?
4. **What, other than Claude or the owner, would show the result is right?** Devices, independent tools, external validators, real-world logs, other people.

Then rewrite the request to ask for exactly that:
- Same scope, more depth. No new features.
- Every risky assumption becomes a spike with a kill criterion written down before the spike runs.
- Evidence lands in the repo (`docs/research/`, `bench/results/`) without personal content.
- The rewritten prompt ends with "stop and report the measured numbers before continuing".

Output: the four answers as short lists, then the rewritten prompt in one code block, ready to paste. Don't run the rewritten prompt unless the owner asks.
