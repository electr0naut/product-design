+++
key = "FXL-82"
title = "What one card and one filter list draw at most"
rank = 82
blocked_by = ["FXL-81"]
labels = []
+++
Technical design section 81. PRD AC-176, AC-177, AC-178, AC-179.

One message with 200,000 fields makes a card of 200,000 rows and blocks the page for seconds; a log with
200,000 different senders makes filter lists of 200,000 entries each, built again on every draw. This ticket
sets how much of one message and of one list is drawn, says on the page what is left out, and keeps a filter
list on the page while its entries stay the same. The texts are in the catalogue since FXL-81; this ticket
changes neither catalogue file.

The message is still read, checked and counted in full by `analyse`: every finding counts in the summary,
and an order whose ClOrdID comes after the 2,000th field is still an order. Only what `present` gives for
drawing, and what is drawn, is limited.

**A card.** In what `present` gives for a message (`cards[i]`):

- `fields` holds the first 2,000 fields of the message, in the order of the message (BeginString, BodyLength
  and CheckSum are fields like the others). A message with 2,000 fields or fewer is given whole.
- `moreFields` is new: `null` when no field is left out, otherwise
  `tn('present.moreFields', n, { count })`, with `n` the number of fields left out and `count` that number
  written with `toLocaleString('en-US')`: `1 more field is not shown.`, `500 more fields are not shown.`,
  `198,014 more fields are not shown.`; in Spanish `No se muestra 1 campo más.`, `No se muestran 500 campos
  más.`.
- `findings` holds the first 2,000 findings of the message, and `moreFindings` is new: `null`, or
  `tn('present.moreFindings', n, { count })` in the same way (`99 more findings are not shown.`,
  `No se muestran 99 incidencias más.`). A message of N fields can have about 2 N findings, so a card is not
  small without this.

`src/render.js` draws, in a card: after the `ul.findings`, a `p` with class `more-findings` holding
`moreFindings` when it is not `null`; after the `table.fields` (as its next sibling), a `p` with class
`more-fields` holding `moreFields` when it is not `null`. Neither element exists otherwise.

**A filter list.** In what `present` gives for each filter list (`filters.selects[i]`, and `filters.file`
when several files are open):

- `values` holds the first 500 values of the list, in the order the list has today.
- `more` is new: `null` when the list has 500 values or fewer, otherwise
  `t('present.filterMore', { shown, count })` with both numbers written with `toLocaleString('en-US')`:
  `The first 500 of 1,204 values are listed.`, in Spanish `Se listan los primeros 500 de 1,204 valores.`.
- `selectedIndex` is, as before, the place of the chosen value among `values` plus one, and 0 when it is not
  among them.

`src/render.js` draws the note as a `span` with class `filter-more`, inside the list's `label.filter`, after
the `select`, when `more` is not `null`. The `select` then has 501 entries: `All` and the 500 values.

**Lists that are kept.** `src/render.js` keeps each filter list it has made (the `label.filter` with its
`select` and its entries), by the list's key. On a draw, when the list of that key has the same label, the
same text for `All`, the same `more` and the same values in the same order as the kept one, the kept
`label.filter` is put into the new filters panel again: the page then holds the same `select` element and
the same `option` elements as before, no `option` element is made, and only what is chosen
(`selectedIndex`) and whether it is disabled are set. When anything of that differs, the list is made anew
(new values after another log is pasted; `Todos` after the language changes). The comparison is by content:
on the file path every answer of the worker is a new copy with equal values, and that must not make the
lists again. A kept list reports a change to the handlers of the latest draw, not to those of the draw that
made it.

`src/render.js` keeps to the rules of the existing source checks: element properties other than
`textContent`, `className`, `type`, `disabled`, `selectedIndex` and `checked` are not written, the file has
two `.className =` writes, and every call of the helper that makes an element has a literal class.

`styles.css`: one rule for `.more-fields, .more-findings, .filter-more` with the muted colour of the page
(`color: var(--muted); font-size: .875rem;`).

Acceptance criteria
- AC1: `present` gives 2,000 fields and `moreFields` `null` for a message of exactly 2,000 fields; for 2,001
  `1 more field is not shown.`; for 2,500 `500 more fields are not shown.` with the first 2,000 fields in
  the order of the message; in Spanish the two texts above. A message of 24 fields is given whole.
- AC2: For one message of 200,014 fields `present` gives 2,000 fields, `198,014 more fields are not shown.`,
  and data whose JSON text is shorter than 2,000,000 characters, that `structuredClone` copies.
- AC3: The page draws 2,000 rows (`#decode .card table.fields tbody tr`) for such a card and the
  `p.more-fields` as the table's next sibling with the text; no such element for a message of 2,000 fields
  or fewer. The same on the file path, from what the worker gives, and in Spanish on the Spanish page.
- AC4: A pasted order whose ClOrdID and Symbol come after 2,500 other fields is still listed as an order
  (its id in a `button.order-pick`, its symbol in the order table), while the card shows 2,000 rows, none of
  them the ClOrdID, and `514 more fields are not shown.`.
- AC5: A card whose message has more than 2,000 findings lists 2,000 (`ul.findings` has 2,000 children) and
  has the `p.more-findings` as the list's next sibling with the text `present` gives in `moreFindings`; a
  message with 50 findings has `moreFindings` `null`.
- AC6: With 1,204 different accounts the list of accounts has the first 500 values, in order, and `more` is
  `The first 500 of 1,204 values are listed.`; with 501, `The first 500 of 501 values are listed.`; with 500
  or 3, `null`. A chosen value that is listed keeps its `selectedIndex` (500 for the last one). In Spanish
  the text above.
- AC7: The page draws 501 entries and the `span.filter-more` inside the `label.filter` for such a list, one
  such note on the page when one list is long, none when no list is; choosing the last listed entry filters.
  With 501 files open the list of files has 501 entries and the note
  `The first 500 of 501 values are listed.`.
- AC8: After a log is pasted, choosing an entry of a list, and then `Clear filters`, draws the page again
  each time without making one `option` element: every `select` under `#summary label.filter` is the same
  element as before with the same `option` elements, shows what is chosen (0 after the clearing), and still
  filters when used again. The same on the file path, where each draw comes from a new answer of the worker.
- AC9: A list whose values change is made anew with the new values.
- AC10: Every existing test passes unchanged.

Files expected to change: `src/present.js`, `src/render.js`, `styles.css`; new tests.
