---
name: adr
description: Write an Architecture Decision Record in docs/adr/ and index it in docs/DECISIONS.md. Use when a significant technical decision or a deviation from SPEC.md is made, or when the user types /adr.
---

# Write an ADR

1. Next number = highest number in `docs/adr/` + 1, four digits. File: `docs/adr/NNNN-kebab-title.md`, from `docs/adr/0000-template.md`.
2. Options considered: at least two real alternatives, each with the concrete reason it lost.
3. Evidence: links to tests, bench results, spike code, and docs consulted (URL + date read).
4. Status starts as Proposed. The owner's PR approval makes it Accepted. A replacement decision gets a new ADR; the old one is marked "Superseded by NNNN".
5. Add a row to `docs/DECISIONS.md`: number, title, status, date.
