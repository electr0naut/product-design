+++
key = "FXL-37"
title = "On the page: the fields of a repeating group are indented and each entry is numbered"
rank = 37
blocked_by = ["FXL-36"]
labels = ["security"]
+++
The message card shows the repeating groups that FXL-36 puts on each decoded message (PRD v2.0 AC-070;
technical design v2.0 section 19, "On the card", which changes section 8.2).

`message.groups` has one `{ depth, entry, starts }` per field. In the card's `table.fields`, the rows stay in
message order and keep their four cells. The `tr` of a field at depth `d` above 0 has the class `depth-<d>`,
taken from a fixed list `depth-1` to `depth-4`; a deeper row uses `depth-4`. The `tr` of the first field of
each entry (`starts` is `true`) also has the class `entry-start`, and its first cell begins with a
`span.entry-num` whose text is the entry's number, followed by the tag number as text. A row at depth 0 has
neither class and no span. A row can be `flagged` (FXL-32) and in a group at once. A message with no
`groups` key draws as today.

`styles.css` indents the first cell of the rows of `depth-1` to `depth-4` with `padding-left`, more for each
depth, and gives `.entry-num` a look that holds in both themes, using the colour tokens the page already has.

The rules of design sections 8.2 and 8.4 still hold: nodes are built with `document.createElement`, text is
set with `textContent`, no attribute or class name comes from pasted text, and every class name is a literal.

Acceptance criteria
- AC0: `render(result, view, handlers)` reads `message.groups`.
- AC1: For a FIX.4.4 NewOrderSingle with `453=2 448=P1 447=D 448=P2 447=D`, the rows of the four group
  fields have the classes `depth-1 entry-start`, `depth-1`, `depth-1 entry-start`, `depth-1`, and the rows
  of 453 and of every field outside the group have no `depth-` class and no `entry-start`.
- AC2: The first cell of each `entry-start` row has exactly one child element, a `span.entry-num` with the
  entry's number (`1`, then `2`), and the tag number as text after it; the other rows' first cells hold the
  tag number alone.
- AC3: With `802=2 523=S1 803=1 523=S2` inside the first entry, the 802 row is `depth-1` and the four rows
  after it are `depth-2`, with `entry-start` and the numbers `1` and `2` on the two 523 rows.
- AC4: A message whose `groups` gives depths 5 and 6 draws those rows with `depth-4`; no other `depth-` class
  is ever used.
- AC5: A row that a finding points to inside a group has both `flagged` and its depth class.
- AC6: A message with no `groups` key, a message without groups, and a FIX.4.1 message have no row with a
  `depth-` class or `entry-start`, and no `.entry-num`.
- AC7: `styles.css` has a rule with `padding-left` for each of `.depth-1` to `.depth-4`, and a rule for
  `.entry-num`.

Files expected to change: `src/render.js`, `styles.css`, `test/render.test.js` and `test/styles.test.js`.
No existing test is expected to change; the new cases are added.
