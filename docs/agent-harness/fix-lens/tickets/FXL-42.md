+++
key = "FXL-42"
title = "On the page: the sessions panel, the session filter, the rule switch, and repeats on cards and events"
rank = 42
blocked_by = ["FXL-41"]
labels = ["security"]
+++
The page shows what FXL-38 to FXL-41 found (PRD v2.0 AC-075, AC-076, AC-082, FL-11; technical design v2.0
section 30, which changes sections 8.2 and 14). `index.html` does not change. The columns `Restarts` and
`Late` show the zeros of FXL-38; session notes, the clean end and the `warn` class come with a later ticket.

**The sessions panel** (`src/render.js`). When `result.sessions` has at least one session, `#summary` gets a
`div.sessions` as its last element, after the filters and, when there is one, after the pager. A result
without `sessions`, an empty log and a log over the limit get none. Its figures are those of the whole log,
whatever the filters, the selected order and the page.

- `table.session-table`: a `thead` with the cells `Session`, `Messages`, `First`, `Last`, `Gaps`, `Too low`,
  `Resends`, `Rejects`, `Restarts`, `Late`, and a `tbody` with one row of ten cells per session, in order.
- The first cell holds a `button.session-pick` (`type="button"`) and then a `span.session-version` with the
  session's BeginString. The button's text is `<a> ↔ <b>`; an end is written as its CompID, then `/<subId>`
  when not empty, then `@<locationId>` when not empty.
- `Messages` is `<count.ab> → · <count.ba> ←`. `First` and `Last` are written as a SendingTime is written
  elsewhere on the page, or `–` when `null`. The other six cells are the session's counts.
- After the table, for each pair of `result.pairs` whose basis is not `single`, in order: a `p.pair-rule`
  holding a `span.pair-text` and then a `button.pair-switch` (`type="button"`). The span's text is the
  pair's two `compIds` joined by ` ↔ `, then `: `, then the pair's `text`. The button's text is
  `Separate by SubID and LocationID` when the rule is `comp` and `Read as one session` when it is `sub`;
  pressing it calls `handlers.setSessionRule(key, rule)` with the pair's key and the other rule.

**The session filter.** `view.filters` gains `session`, a session id or `null`. `applyFilters(decoded,
chosen)` in `src/filters.js` keeps only the messages whose `session` is `chosen.session`, together with the
other filters. Pressing a `button.session-pick` calls `handlers.setFilter("session", id)`, or
`handlers.setFilter("session", null)` on the session already chosen; the row of the chosen session has the
class `selected`. While it is set the log is narrowed (cards, timeline, strip, `Clear filters` shown) as
with any other filter.

**Repeats.**
- Timeline: an event whose `repeats` is a number has a `span.repeat` with the text `repeats #N`, placed
  right before its `span.detail`. The `li.event` of a SequenceTooLow has the class `gap`, like a
  SequenceGap; a Resent is drawn as any session event. The strip still counts SequenceGap only.
- Card: a message whose `repeats` is a number has a `p.repeats` right after `header.card-head`, with the
  text `Repeats message #N.`
- The order banner reads its terms and state from the messages of the group that are not repeats (FL-11).

**`src/main.js`** keeps the chosen rules in memory. `setSessionRule(key, rule)` stores the rule, calls
`reanalyse(result, rules)`, clears the session filter, the selected order and the page number, and draws
again. Decode forgets the chosen rules. `Clear filters` clears the session filter too.

**`styles.css`** styles `.session-table`, the chosen row (`.selected`), `.session-version`, `.pair-rule`,
`.repeat` and `.repeats` with the colour tokens the page already has, in both themes.

The rules of design sections 8.2 and 8.4 still hold: nodes are built with `document.createElement`, text is
set with `textContent`, no attribute or class name comes from the log, and every class name is a literal.

Acceptance criteria
- AC0: For a log with three sessions, `#summary`'s children are `div.stats`, `div.trades`, `div.filters`,
  `div.sessions`; the table has the ten header cells and three rows of ten cells with the figures of each
  session.
- AC1: The first cell of each row is a `button.session-pick` with the two ends (for example
  `CLI/D2@LON ↔ BRK`) followed by a `span.session-version`.
- AC2: A session without any SendingTime shows `–` in `First` and `Last`.
- AC3: Pressing a session calls `setFilter("session", id)`; with that session chosen its row has the class
  `selected` and pressing it calls `setFilter("session", null)`.
- AC4: With a session chosen only its cards and events are drawn, the strip says `2 of 12 messages`,
  `Clear filters` is shown, and the panel's rows are unchanged.
- AC5: `applyFilters` with `session` keeps that session's messages, combines with the other filters, and
  returns the same list when `session` is `null`.
- AC6: A pair with basis `logons` and rule `sub` has a `p.pair-rule` with its text and a button
  `Read as one session` that calls `setSessionRule(key, "comp")`; drawn from `analyse(text, { [key]:
  "comp" })` the text is the `chosen` one and the button says `Separate by SubID and LocationID`. A pair
  with basis `single` has no `p.pair-rule`.
- AC7: A SequenceTooLow event has the classes `event gap`; the own event of a repeat has a `span.repeat`
  right before its `span.detail`; a Resent event has none.
- AC8: The card of a repeat has `p.repeats` right after its head and before the findings; other cards
  have none.
- AC9: For an order whose partial fill is in the log again after the final fill, the banner shows the
  state of the final fill.
- AC10: With more than one page, `#summary`'s children are `div.stats`, `div.trades`, `div.filters`,
  `nav.pager`, `div.sessions`; with an order selected `div.order-story` is first and `div.sessions` last.
- AC11: A CompID, SubID or LocationID that holds markup or the word `selected` is shown as text and
  changes no class.
- AC12: Through the page: pressing the switch redraws the log under the other rule and back, pressing
  Decode again forgets the choice; choosing a session narrows the log, and `Clear filters`, the switch and
  Decode each clear it.
- AC13: `styles.css` has rules for `.session-table` and for the chosen row.

Files expected to change: `src/render.js`, `src/filters.js`, `src/main.js`, `styles.css`,
`test/render.test.js`, `test/filters.test.js`, `test/page.test.js`, `test/styles.test.js` and
`test/static-checks.test.js`. Existing tests expected to change, because the panel is now the last element
of `#summary`: in `test/render.test.js`, `test_render_summary_section_order_after_stats` and
`test_render_multipage_pagers_follow_filters_and_cards_with_exact_controls`; in
`test/static-checks.test.js`, the count in `test_static_checks_render_uses_only_safe_element_writes`, which
may only change by the safe writes this ticket adds. No other existing test is expected to change.
