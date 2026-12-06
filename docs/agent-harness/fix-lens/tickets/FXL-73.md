+++
key = "FXL-73"
title = "Sessions and trading summary a page at a time"
rank = 73
blocked_by = ["FXL-72"]
labels = []
+++
Technical design section 70. PRD AC-121 and AC-058.

The sessions table and the trading summary each show 200 rows at a time once they have more than 200 rows.
Each has a page line above its table in the form of AC-058, with four buttons: First, Previous, Next and Last.
The forms are `Sessions 1 to 200 of 1,250` and `Symbols 201 to 400 of 640`, with ` shown` when filters
narrow the summary. A pager is an element `nav` with the classes `pager session-pager` or
`pager trade-pager`. The view gains `sessionPage` and `tradePage`, each absent until set. The
pagers sit inside `div.sessions` and `div.trades`, above their tables; `#summary` keeps its children. A change of the filters, the search or the
selected order goes back to the first page of the trading summary. Changing either of these pages does not
change the page of the messages, and changing the page of the messages does not change these. With 200 rows
or fewer, no line is shown and the panels are as today. The session notes and rules under the table stay
whole.

Acceptance criteria
- AC1: A log with 450 sessions shows sessions 1 to 200 with `Sessions 1 to 200 of 450`, First and Previous
  disabled; Next shows 201 to 400; Last shows 401 to 450 with Next and Last disabled.
- AC2: A log with 250 symbols shows the summary 200 rows at a time with `Symbols 1 to 200 of 250`; a filter
  that leaves 3 symbols shows no page line.
- AC3: On page 2 of the summary, setting a filter, setting a search or selecting an order each go back to
  page 1 of the summary.
- AC4: Changing the page of sessions or symbols keeps the page of messages, and the other way round.
- AC5: 200 rows or fewer: no session or trade pager, and the panels as before.
- AC6: Every existing test passes unchanged.

Files expected to change: `src/present.js`, `src/render.js`, `src/main.js`, and tests.
