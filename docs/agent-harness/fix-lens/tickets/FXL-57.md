+++
key = "FXL-57"
title = "The order book: state, fills and how an order ended"
rank = 57
blocked_by = ["FXL-56"]
labels = []
+++
Each order gets its state, its filled quantity and average price, and, for an IOC or FOK order, how it ended
(PRD v2.0 AC-089, AC-090, AC-095, AC-096, AC-097; technical design v2.0 section 47). This ticket is section 47
without its checks: the checks of AC-093, their findings and notes come with FXL-58, `also` and `answers` with
FXL-59, and the page with FXL-60. Nothing on the page changes here.

New `src/orderbook.js`, pure, reading the order facts only (`record.order`, `record.number`,
`record.repeats`, `record.findings`). It imports `src/decimal.js` and nothing else. It exports
`orderBook(decoded, groups)`, where `groups` is what `orderGroups(decoded)` gives, and returns
`{ orders, findings, notes, also, answers }`. The last four are empty `Map`s in this ticket.

Words, within one group:
- A record is a **repeat** when its `repeats` is a number. A record **counts** when `order.counts` is true.
- The **reports** are the records with `order.report` true. The **key** of a report is (executor, orderId,
  execId), a missing executor or orderId being the empty string; a report without an `execId` has no key.

`orders` has one item per group, in the groups' order:
`{ ids, sessions, numbers, terms, state, tif, ended, filled, avgPx, base, findings }`.

- `ids`: the group's `clOrdIds` then its `orderIds`. `sessions` and `numbers`: the group's.
- `terms`: the message number of the terms record: the group's first record of kind `new` that is not a
  repeat, or, without one, its first record that is not a repeat, or, without one, its first record.
- `tif`: the terms record's `tif`.
- `state`: read from the group's last report that is not a repeat and whose kind is not `status`:
  `{ word, shown, rejReason, text, asOf }` = its `state`, `shown.status`, `shown.rejReason`, `text` and message
  number; `rejReason` and `text` are null unless `state` is `rejected`. Without such a report `state` is null.
- `filled`, `avgPx`, `base`: from the walk below.
- `ended`: with a `tif` (`ioc` or `fok`) and a state: `filled in full` when the state's word is `filled`;
  `filled in part, the rest cancelled` when it is `cancelled` or `expired` and `filled` is above zero;
  `cancelled without a fill` when it is `cancelled` or `expired` and `filled` is zero; otherwise null.
- `findings`: how many findings the group's records have (the sum of the lengths of their `findings`; a
  record without the key has none).

The walk. The reports of the group that count are taken in log order. A report whose key was already taken in
this walk is the same execution on another feed and is not walked. For each walked report, in this order:

1. The walk keeps the order's executions by key (an execution without a key is kept too, on its own).
   - kind `fill`: when `lastQty` is a decimal above zero and `lastPx` is a decimal, add an execution with
     that quantity and price under the report's key. Otherwise start again at this report.
   - kind `tradeCancel`: look up (executor, orderId, execRefId). An execution: remove it. One already
     removed: nothing. Not there, or set aside: start again at this report.
   - kind `tradeCorrect`: the same look-up. An execution: set its quantity and price from this report,
     which must be usable as for a fill, otherwise start again. One already removed: nothing. Not there, or
     set aside: start again. The report's own key then names the same execution.
2. Only at the first walked report: when no record of kind `new` that is not a repeat stands before it in the
   group, and its `cumQty` is a decimal above the sum of the executions so far (this report's own fill
   included), start again at this report.
3. Starting again at a report: its `cumQty` and `avgPx` become the base and the executions so far are set
   aside. When its `cumQty` is not a decimal, the fills of this order are not read any more.

At the end, with `expected` = the base's `cumQty` (zero without a base) plus the quantities of the
executions that are neither removed nor set aside, and `numerator` = base `cumQty` x base `avgPx` (zero
without a base) plus the sum of quantity x price of those executions:
- `filled` is `text(expected)`; `avgPx` is `quotient(numerator, expected)`, which is null when `expected` is
  zero; `avgPx` is also null when the base has no decimal `avgPx`.
- When the fills are not read any more, `filled` and `avgPx` are null.
- `base` is the message number of the last report at which the walk started again, or null.
All sums are made with `src/decimal.js`, never with numbers.

In `src/analyse.js`, `analyse` and `reanalyse` call `orderGroups` and `orderBook` on the reader's Reading,
whatever the reader, and the Reading gains `orders` (the list above). A Reading over the limit or without
messages has `orders` `[]`. When a reader's `reread` gives the same Reading back, and when the reader cannot
read again, `reanalyse` still returns that same object.

Acceptance criteria
- AC0: A NewOrderSingle for 100, an acknowledgement, a fill of 40 at 10 and a fill of 60 at 10.5 with
  OrdStatus 2 give one order with `terms` 1, state word `filled` as of message 4, `filled` `100`, `avgPx`
  `{ text: '10.3', rounded: false }`, `base` null, `tif` null and `ended` null.
- AC1: Fills of 1 at 10 and 2 at 11 give `avgPx` `{ text: '10.66666667', rounded: true }`; fills of 0.1 at
  0.1 and 0.2 at 0.4 give `filled` `0.3` and `avgPx` `0.3` exactly.
- AC2: A trade cancel removes its execution; a second cancel of it changes nothing. A trade correction sets
  the quantity and price, and a later cancel or correction that names the correction's ExecID reaches the
  same execution.
- AC3: A fill reported again on a drop-copy session with the same OrderID and ExecID is counted once.
- AC4: A fill without a usable quantity or price, and a cancel or correction of an execution that is not in
  the log, make the report's CumQty and AvgPx the base; `base` is its message number and later fills are
  added to it.
- AC5: With no NewOrderSingle before the first report, whose CumQty 50 is above its own fill of 10, the
  order starts at that report: `filled` `50`, `base` 1 (AC-095). With the NewOrderSingle before it, `filled`
  is `10` and `base` null.
- AC6: An IOC or FOK order gets `ended` as written above; any other order gets null.
- AC7: Reports that do not count (a repeat, an unsupported version) are not walked, and a repeat is never
  the state record.
- AC8: The delimited reader's Reading has `orders` too. `orderBook` does not change its input, and one order
  of 9,000 reports is read in under 1 second.

Files expected to change: `src/orderbook.js` and `test/orderbook.test.js` (new), `src/analyse.js`. Existing
tests that compare a whole Reading or its keys gain `orders`, and the import-boundary test gains the two new
imports of `src/analyse.js`: `test_analyse_fix_dispatch_matches_direct_reader`,
`test_analyse_no_accepted_messages_has_empty_sessions`, `test_analyse_over_candidate_limit_returns_empty_results`,
`test_analyse_over_limit_returns_warning_without_decoding`, `test_analyse_result_has_exact_public_keys` and
`test_analyse_unrecognised_text_returns_empty_fix_reading` (`test/analyse.test.js`);
`test_analyse_explicit_reader_name_overrides_detection` (`test/delimited.test.js`);
`test_analyse_single_byte_reference_preserves_text_and_contract` (`test/framing.test.js`);
`test_analyse_explicit_reader_overrides_detection_and_receives_options` and
`test_analyse_registered_reader_handles_its_text_until_removed` (`test/readers.test.js`);
`test_static_checks_delimited_reader_and_registry_respect_import_boundaries` (`test/static-checks.test.js`).
No other existing test is expected to change, and none is removed.
