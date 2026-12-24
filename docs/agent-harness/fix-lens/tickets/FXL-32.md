+++
key = "FXL-32"
title = "On the page: findings on each card, their count, a filter for them, and the left-out note"
rank = 32
blocked_by = ["FXL-29", "FXL-31"]
labels = ["security"]
+++
The page shows what FXL-29 and FXL-31 compute (PRD v2.0 AC-065, AC-068; technical design v2.0 sections 21
and 22, which change sections 8.2 and 14).

The card. A message with findings has, between its `header.card-head` and its `table.fields`, a
`ul.findings` with one `li.finding` per finding, in order, its text set with `textContent` and nothing else
inside. The `tr` of each field that a finding points to (its `index` in the message's fields) has the class
`flagged`. A message with no findings, or with no `findings` key at all, has no list and no flagged row, as
today. A malformed message card does not change.

The summary strip. `div.stats` ends with one more element, `span.findings-stat`, with the text
`N with findings` (the same wording for 0, 1 and many): the number of messages shown that have at least one
finding. It is not a `span.stat`; the existing `span.stat` elements keep their texts and their order.

The filter. `view.filters` gains `findings`, which is `true` or `null`. `applyFilters(decoded, chosen)` in
`src/filters.js` keeps, after the five filters, only the messages that have at least one finding when
`chosen.findings` is `true`; it does not bring in the rest of their orders (the account filter still does
that first, and the findings filter then keeps only the messages with a finding). `FILTERS` does not change.
`div.filters` gains, after the five `label.filter`, a `label.findings-filter` holding an `input` of type
`checkbox` and then a `span` with the text `Only messages with findings`. The box is ticked when the filter
is set. Changing it calls `handlers.setFilter("findings", true)` when ticked and
`handlers.setFilter("findings", null)` when not. While it is set the log is narrowed exactly as by any other
filter (the count of messages shown, no malformed cards, the timeline, the trading summary and the pager
follow), `Clear filters` is offered and clears it with the others, and pressing Decode clears it. It works
together with the five filters and with a picked order.

The left-out note. In `div.trades`, after the note of AC-048 and after the unmatched note when there is one,
a `p` with the classes `note` and `left-out` says how many fills `leftOutFills(result.decoded, shown)`
counts, with the same `shown` as the trading summary: `1 fill was left out because its quantity or price is
not a number.`, or `N fills were left out because their quantity or price is not a number.` It is there only
when the count is above zero, and also when the summary has no row, after the `p.empty`.

`styles.css` gives the findings list, the flagged row, the checkbox label and the left-out note a look that
holds in both themes, using the colour tokens the page already has.

The rules of design sections 8.2 and 8.4 still hold: nodes are built with `document.createElement`, text is
set with `textContent`, no attribute or class name comes from pasted text, and every class name is a literal.
`render.js` may set one more property, `checked`.

`src/render.js`, `src/filters.js`, `styles.css`, `test/render.test.js`, `test/filters.test.js`,
`test/static-checks.test.js` and `test/page.test.js` are expected to change. `src/main.js` is expected to
need no change: its `setFilter` already stores any key and clears on `null`. Three existing tests change on
purpose: `test_static_checks_render_uses_only_safe_element_writes` in `test/static-checks.test.js` adds
`checked` to the properties `render.js` may set, and nothing else;
`test_render_valid_result_shows_cards_fields_errors_and_timeline` and
`test_render_sending_time_shows_suffix_in_headers_and_rows` in `test/render.test.js` draw messages that have
findings and expect the field table right after the card head, so they move to the new card. No other
existing test changes.

Acceptance criteria
- AC0: `render(result, view, handlers)` reads `message.findings` and `view.filters.findings`, and
  `applyFilters` reads `chosen.findings`.
- AC1: A card with findings has exactly the children `header.card-head`, `ul.findings`, `table.fields`; the
  list has one `li.finding` per finding with the finding's text, in order, and no element inside an item.
- AC2: For a Heartbeat whose eighth field is `112=` (empty), the eighth row of the card's table body is
  `tr.flagged` and no other row is. A `required_missing` finding (its `index` is `null`) flags no row.
- AC3: A card without findings has exactly `header.card-head` and `table.fields`, and nothing with the
  classes `findings`, `finding` or `flagged`.
- AC4: The last child of `div.stats` is `span.findings-stat` with `N with findings`; it reads
  `0 with findings` for a clean log and for an empty one, and `1 with findings` for one message.
- AC5: When the log is narrowed by a filter or a picked order, the number counts the messages shown.
- AC6: `applyFilters(decoded, { findings: true })` returns the messages with a finding, in log order; with
  `senderCompId` as well, those of them from that sender; `findings: null` narrows nothing.
- AC7: `div.filters` has the five `label.filter`, then `label.findings-filter` (an `input` of type
  `checkbox`, then a `span` with `Only messages with findings`), then `button.clear-filters` when a filter
  is set, the findings filter included.
- AC8: With `view.filters.findings` `true` the box is ticked, only the cards of messages with findings are
  shown, no malformed card is shown, and the first figure of the strip reads `N of M messages`.
- AC9: Changing the box calls `handlers.setFilter("findings", true)` or `handlers.setFilter("findings",
  null)`; with no handlers it does nothing and does not throw.
- AC10: On the page (through `src/main.js`): ticking the box narrows the log and the box stays ticked;
  unticking brings every message back; `Clear filters` and Decode both clear it; ticking it on page 2 of a
  long log goes back to page 1.
- AC11: The left-out note has the text above, singular and plural, stands after the other notes of the
  trading summary, follows the messages shown, is there with no row, and is absent when nothing is left out.
- AC12: A log in which no message has a finding, with the filter set, shows the no-match text and no error.
