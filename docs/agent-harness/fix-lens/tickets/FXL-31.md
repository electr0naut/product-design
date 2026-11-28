+++
key = "FXL-31"
title = "Trading summary: only plain decimal numbers count, and fills left out for that are counted"
rank = 31
blocked_by = ["FXL-28"]
labels = []
+++
The trading summary reads quantities and prices with `Number()`, so `0x10` counts as 16, `1e3` as 1000 and
` 100 ` as 100 (validation finding FL-10). From v2.0 a quantity or a price is a number only when it is a
plain decimal, and the fills left out for that reason are counted so that the page can say so (PRD v2.0
AC-068; technical design v2.0 section 21, which changes section 13).

The rule. Wherever `src/summary.js` reads LastQty 32, LastPx 31 or OrderQty 38 as a number, the value is a
number only when `isDecimal(value)` (FXL-28) is true; then it is converted as today.

- A Fill or a TradeCorrect whose 32 or 31 is present, not empty and not a number in that sense is **left
  out**: it is treated as section 13 treats one whose LastQty is not a finite number above zero. So a
  left-out Fill makes no execution and is not remembered (a cancel that names it is unmatched); a left-out
  TradeCorrect changes nothing, and is unmatched as well when the execution it names is not in the log. A
  fill with a good quantity and a bad price is left out whole; it is not a fill without a price.
- A TradeCancel is never left out, whatever its 32 and 31.
- An OrderQty that is not a number adds nothing to `orderedQty`; the order is still counted.
- An empty or missing value, a zero and a negative quantity are handled as today and are not left out in
  this sense.

`tradeSummary(decoded, shown)` returns `{ rows, unmatched }`, as today. A new export,
`leftOutFills(decoded, shown)`, returns the number of left-out reports: the messages of a supported version
with 35=8 that `executionKind` calls `Fill` or `TradeCorrect` and whose 32 or 31 is present, not empty and
not a number. `shown` is as for `tradeSummary`: with a set, only the messages whose number is in it count;
without one, all do. Every such message counts, a report sent again included.

`src/summary.js` and `test/summary.test.js` are expected to change. Three existing tests feed values that
are no longer numbers and move to the new rule:
`test_tradeSummary_nonfinite_numeric_inputs_do_not_poison_totals` (`31=Infinity`),
`test_tradeSummary_opposing_overflowing_notionals_do_not_produce_nan` (`32=1e308`) and
`test_tradeSummary_unmatched_correction_between_fills_preserves_accumulation_order` (`31=1e16`); keep what
each one protects by writing its large values as plain decimals. No other existing test changes, and the
page shows nothing new until FXL-32.

Acceptance criteria
- AC0: `src/summary.js` exports `leftOutFills(decoded, shown)`, and `tradeSummary` returns exactly the keys
  `rows` and `unmatched`.
- AC1: With an order of 100, a fill `32=<v> 31=10` and a fill `32=50 31=10`, for `<v>` any of `0x10`, `1e3`,
  `0b11`, `+100`, `Infinity`, `1,000`, `abc`, ` 100 `: the row shows one fill, 50 filled, notional 500, and
  `leftOutFills` is 1.
- AC2: The same with the bad value in LastPx 31 and a good quantity: the fill is left out whole (one fill,
  50 filled), not counted as a fill without a price, and `leftOutFills` is 1.
- AC3: `100.`, `.5`, `007` and `1.50` are numbers; a negative price is a number.
- AC4: An empty or missing LastQty, `0`, `-5` and `0.0` make no execution and are not left out; an empty or
  missing LastPx gives a fill without a price, as today, and is not left out.
- AC5: `38=1e3` on an order adds nothing to the ordered quantity; the order is counted and `leftOutFills`
  is 0.
- AC6: A trade cancel with `32=abc` cancels its fill as today and is not left out.
- AC7: A correction with `32=80 31=abc` that names a fill in the log changes nothing, is not unmatched and
  is counted as left out; one that names no execution in the log is unmatched and left out, and makes no
  execution.
- AC8: A cancel that names a left-out fill is unmatched.
- AC9: A left-out report sent three times counts 3. Reports that are not fills or corrections, other
  message types and messages of an unsupported version never count.
- AC10: With `shown`, only the left-out reports whose number is in the set count; an empty set gives 0.
- AC11: FIX 4.2 follows the same rule, with fills and corrections told apart by ExecTransType 20 as today.
- AC12: `tradeSummary` and `leftOutFills` over 10,000 reports finish in under 1 second.
