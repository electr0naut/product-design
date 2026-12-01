+++
key = "FXL-58"
title = "The order checks: each report against the order's fills"
rank = 58
blocked_by = ["FXL-57"]
labels = []
+++
Each ExecutionReport of an order is checked against the fills before it, and a check that fails is a finding
on that report (PRD v2.0 AC-093, AC-094, and the FOK part of AC-090; technical design v2.0 section 47, step 4
and "Findings"). FXL-57 built the walk; this ticket adds the checks, their findings and the notes to it.
`also` and `answers` stay empty (FXL-59), and `src/render.js` does not change: the page already lists a
record's `findings`; the notes are shown by FXL-60.

In `src/orderbook.js`, `orderBook` now fills `findings` and `notes`:
- `findings`: a `Map` from a message number to a list of `{ rule, tag: null, index: null, text, from }`;
  `from` is a list of message numbers.
- `notes`: a `Map` from a message number to a list of texts.
- Each order's `findings` count now includes the order findings of its messages.

**Notes of the walk.** When the walk starts again at a report (FXL-57), the report gets the note
`Not checked: <reason>.` with the reason:
- `this fill has no usable quantity or price` (a fill, or a correction, without usable figures);
- `it cancels or corrects an execution that is not in the log before it` (also for one that was set aside);
- `the order's first messages are not in the log` (step 2 of the walk).
When both a reason of step 1 and step 2 apply, the reason of step 1 is given. Once the fills of an order are
not read any more (a base without a decimal `cumQty`), no further note of this kind is given.

**The checks**, for each walked report, after steps 1 to 3 of the walk, in this order. A check is made only
when every field it reads is present and a decimal. `expected` is the base's `cumQty` (zero without a base)
plus the quantities of the executions that count; `numerator` is base `cumQty` x base `avgPx` plus the sum of
quantity x price of those executions. The first two are not made at a report where the walk started again,
nor once the fills are not read any more; the other three always are.

1. `cum_qty`: `cumQty` equals `expected`. Text: `CumQty is <cumQty>; the fills give <expected> (<from>).`
2. `avg_px`: with `expected` zero, `avgPx` is zero; otherwise `agrees(avgPx, numerator, expected)` of
   `src/decimal.js`. Not made with a base that has no decimal `avgPx`. Text:
   `AvgPx is <avgPx>; the fills give <average> (<from>).`, the average being `quotient(numerator, expected)`
   with `≈` before it when it is rounded, or `0` when `expected` is zero.
3. `cum_down`: `cumQty` is not below the `cumQty` of the walked report just before it, unless this report is
   of kind `tradeCancel` or `tradeCorrect`. Not made when that report has no decimal `cumQty`. Text:
   `CumQty went down from <before> (#<its message>) to <cumQty> without a trade cancel or correction.`
4. `leaves_qty`, when the report has a `leavesQty` and a `state`: with `state` `cancelled`, `rejected`,
   `expired` or `doneForDay`, `leavesQty` is zero; text
   `LeavesQty is <leavesQty>; it is 0 for an order that is <shown.status>.` Otherwise `leavesQty` equals the
   order quantity minus `cumQty`; text
   `LeavesQty is <leavesQty>; OrderQty <orderQty> minus CumQty <cumQty> gives <difference>.`
5. `status_qty`, one finding at most, the first that applies: with `state` `filled` and `cumQty` not equal
   to the order quantity, `OrdStatus is Filled, but CumQty <cumQty> is not OrderQty <orderQty>.`; with
   `state` `filled` and a `leavesQty` that is not zero, `OrdStatus is Filled, but LeavesQty is <leavesQty>.`;
   with `state` `partiallyFilled` and `cumQty` not above zero,
   `OrdStatus is PartiallyFilled, but CumQty is <cumQty>.`

A report without a `state` (the delimited reader gives none) gets neither `leaves_qty` nor `status_qty`.

**The order quantity** of a report is its own `orderQty`. When it has none, it is the terms record's,
unless a record of kind `replaceRequest` that is not a repeat stands before the report in the group with an
`orderQty` that differs from the terms record's: then the checks that need it are not made and the report
gets the note `LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace.` The note is
given only when a check needed the order quantity (the second form of `leaves_qty`, or `status_qty` with
`state` `filled`, each with a decimal `cumQty`). With no order quantity at all they are not made, without a
note.

**`fok_partial`.** An order whose `tif` is `fok`, whose `filled` is above zero and below the terms record's
`orderQty`, has the finding `A FOK order was filled in part: <filled> of <orderQty>.` on its last walked
report of kind `fill`.

**`<from>` and `from`.** For `cum_qty`, `avg_px` and `fok_partial`, `from` is the base's message number
(when there is a base) and then the message numbers of the executions that count (a corrected execution
keeps the number of its fill). In the text they are written `#3, #5`; after ten executions ` and N more`;
with a base, `#<base> for <its cumQty>` comes first; with nothing, `no fills`. For `cum_down`, `from` is the
number of the report before. For `leaves_qty` and `status_qty`, `from` is the terms record's number when the
order quantity was taken from it, otherwise empty. Values a report gave are written as it gave them;
`expected` and the difference with `text`.

The findings of one report stand in the order of the checks above; `fok_partial` comes last.

In `src/analyse.js`: each record with order findings has them added after its own in `findings` (a record
without the key gets one), and gains `notes` (its list) when it has any; records without either are left as
they are. A Reading over the limit or without messages is left as it is.

In `src/readers/delimited.js`, `has.findings` becomes true, so the delimited reader's page shows
`N with findings` and the findings filter. `analyse` does not change the `has` of a Reading. Like all of the order book, the checks must read one order of 9,000 reports in
under 1 second.

Acceptance criteria
- AC0: A NewOrderSingle for 100, fills of 40 at 10 (CumQty 40) and 60 at 10.5 whose report says CumQty 90:
  message 3 has the finding `cum_qty`, `CumQty is 90; the fills give 100 (#2, #3).`, with `from` `[2, 3]`,
  after its other findings, and the order's `findings` counts it.
- AC1: After fills of 1 at 10 and 2 at 11, a report with AvgPx `10.67`, `10.66`, `10.7` or `11` has no
  finding; with `10.68` it has `AvgPx is 10.68; the fills give ≈10.66666667 (#2, #3).`
- AC2: A report whose CumQty 30 follows a report with CumQty 40 has `cum_down`, unless it is a trade cancel
  or correction.
- AC3: `leaves_qty` and `status_qty` as written above, with the order quantity from the report or from the
  order; after a replace that changes the quantity, a report without its own OrderQty gets the note instead.
- AC4: A report at which the walk starts again has its note and no `cum_qty` or `avg_px`; a later report is
  checked from the base: `CumQty is 70; the fills give 60 (#3 for 50, #4).`
- AC5: With the NewOrderSingle in the log, a first report with CumQty 50 and a fill of 10 has the finding
  `CumQty is 50; the fills give 10 (#2).`; without it, it has the note and no finding (AC-095).
- AC6: A FOK order for 100 with fills of 30 and 10 that is then cancelled has `fok_partial` on its last
  fill: `A FOK order was filled in part: 40 of 100.`
- AC7: A report that is not walked (the same execution on another feed, a repeat, an unsupported version)
  gets no order finding.
- AC8: A delimited file whose row says CumQty 95 after fills of 40 and 50 has the finding on that row,
  `has.findings` is true, and the summary strip says `1 with findings`.
- AC9: `orderBook` does not change its input, and 9,000 reports of one order are checked in under 1 second.

Files expected to change: `src/orderbook.js`, `src/analyse.js`, `src/readers/delimited.js`,
`test/orderbook.test.js` and the tests of `analyse`. Of the existing tests only
`test_delimited_read_valid_row_returns_reader_neutral_reading` (`test/delimited.test.js`) is expected to
change, for `has.findings`. No other existing test is expected to change, and none is removed.
