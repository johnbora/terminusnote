---
name: journal
description: Draft the engineering journal entry for the current phase in docs/journal/. Use at the end of a phase or when the user types /journal.
---

# Draft a journal entry

1. Copy `docs/journal/TEMPLATE.md` to `docs/journal/P<n>.md`.
2. Sources: `git log main..HEAD`, the PR diff, `bench/results/`, ADRs added in this phase, test output.
3. 400 words maximum. Facts only. Every number comes from a bench result or test output; cite the file path beside it.
4. Never invent difficulties, results or quotes. Unknown → write "owner to fill".
5. Leave `status: draft — owner to rewrite` in the front matter. The owner rewrites it in their own words before merge.
