# Task-time baseline: OneNote vs TerminusNote

Two tasks from SPEC §10, timed in OneNote now (the bar to beat) and estimated for TerminusNote's planned interaction with the Keystroke-Level Model. The estimates become targets that P2 and P3 measure against.

## Method
**Keystroke-Level Model** (Card, Moran & Newell, *The Psychology of Human-Computer Interaction*, 1983). Standard operator times:

| Operator | Meaning | Seconds |
|---|---|---|
| K | One keystroke (average 40 wpm typist) | 0.28 |
| P | Point the mouse at a target | 1.10 |
| B | Mouse button press or release (a click is BB) | 0.10 |
| H | Move a hand between keyboard and mouse | 0.40 |
| M | Mental preparation before an action | 1.35 |

KLM predicts expert, error-free time on desktop. It does not model the Pencil, so iPad flows are timed by stopwatch only. Flick gestures on the tri-menu are counted as one P (conservative; trained marking-menu selections are faster).

## Task A — build the nested table
One header cell spanning 3 columns over 3 cells; a table inside the middle cell; another table inside that table's first cell (SPEC §10 item 2, minus the font change).

TerminusNote, planned keyboard-first flow (P2 design, F3 + F14.3):

| Step | Operators | Seconds |
|---|---|---|
| Place a note block on the canvas | M P BB | 2.65 |
| Command line: `T 2x3` + Enter | H M K×6 | 3.43 |
| Select the first row's 3 cells | H P B P B | 2.80 |
| Merge from the tri-menu (flick) | M B P B | 2.65 |
| Click the middle cell of row 2 | P BB | 1.30 |
| `T 2x2` + Enter (lands in the new table's first cell) | H M K×6 | 3.43 |
| `T 2x2` + Enter again (nests in that first cell) | M K×6 | 3.03 |
| **Estimate** | | **19.3 s** |

## Task B — annotate page 3 of a 10-page PDF
Insert the PDF as a printout and start writing on page 3 (SPEC §10 item 1; writing time excluded, it's the same in both apps).

TerminusNote, desktop, planned flow (F4):

| Step | Operators | Seconds |
|---|---|---|
| Drag the PDF from Explorer onto the canvas | M P B P B | 3.75 |
| First page appears (budget, F14.6) | system | 0.50 |
| Scroll to page 3 (two wheel flicks) | P + 2 × 0.5 s | 2.10 |
| Switch to Draw (`D`) | M K | 1.63 |
| **Estimate** | | **8.0 s** |

On the iPad the Pencil draws without a tool switch, so the last row drops out.

## OneNote baseline: owner's stopwatch
Do each task 3 times in OneNote, the way you normally would, after one practice run. Write the steps you actually used once, then the three times.

| Task | Device | Steps you used | Run 1 (s) | Run 2 (s) | Run 3 (s) | Median |
|---|---|---|---|---|---|---|
| A nested table | desktop | | | | | |
| A nested table | iPad | | | | | |
| B annotate PDF | desktop | | | | | |
| B annotate PDF | iPad | | | | | |

## Targets
- TerminusNote's measured median must beat OneNote's on both tasks, on both devices.
- The measured time must land within 25 % of the KLM estimate; a bigger gap points at a design problem to look into, not at the user.
- P2 times Task A, P3 times Task B, with the same table.
