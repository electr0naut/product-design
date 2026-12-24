+++
key = "FXL-54"
title = "The trading summary and its figures on exact decimals"
rank = 54
blocked_by = ["FXL-53"]
labels = []
+++
The trading summary adds quantities and prices as binary numbers and shows four decimals. It moves to the
exact decimals of FXL-53 (PRD v2.0 AC-097 and AC-045 as reworded; technical design v2.0 sections 43 and
44). Which report counts does not change: only the arithmetic and the figures do.

`src/decimal.js`
- `isDecimal` moves here, with its test unchanged, and is exported. `src/validate.js` imports it from
  `./decimal.js` and exports it as before. `src/decimal.js` imports nothing.

`src/summary.js`
- It imports `./decimal.js` and no other module. Its own copy of the decimal test goes.
- Where it read LastQty, LastPx or OrderQty as a number, it reads a Decimal with `parse`. "A finite number
  above zero" becomes "a decimal above zero". An execution's `qty` and `px` are Decimals; `px` is `null`
  when LastPx is missing or empty.
- The sums are exact: `orderedQty` and `filledQty` with `add`, `notional` with `add` and `multiply`,
  `pricedQty` with `add`. The guard against a `NaN` total goes.
- In the rows `tradeSummary` returns, `orderedQty`, `filledQty`, `notional` and `pricedQty` are strings,
  the `text` of the sums: `'1500'`, `'106875.5'`, `'0'`. `orders` and `fills` stay numbers. `unmatched` and
  `leftOutFills` do not change.

`src/render.js`
- `round4`, `format` and the rounding to four decimals go. It imports `./decimal.js`.
- Bought and Sold are `shown` of `filledQty`. An average is `quotient(notional, pricedQty)`, or `–` when
  `pricedQty` is zero. Net is `shown` of bought minus sold, with a `+` before it when the net is above zero
  and its text is not `0`.
- A figure whose `rounded` is true has `≈` before it, before the `+` or the `-`: `≈1.66666667`,
  `≈+0.00000002`, `≈-100000.00000001`, `≈0`.

Acceptance criteria
- AC0: Fills of 0.1 at 0.1 and 0.2 at 0.2 on one side give `filledQty` `'0.3'` and `notional` `'0.05'`; the
  page shows Bought `0.3` and the average `≈0.16666667`.
- AC1: Fills of 9007199254740993 and 2 give Sold `9007199254740995`; a fill of
  123456789012345678.12345678 is shown in full.
- AC2: Averages that are exact within 8 decimals are shown in full and unmarked: 1.00255 and 3.10715.
  (1.00000001 + 1.00000002) / 2 is shown as `≈1.00000002`, and the same below zero as `≈-1.00000002`.
- AC3: A quantity of 0.000000015 is shown as `≈0.00000002` and its net as `≈+0.00000002`; 0.000000004 is
  shown as `≈0` and its net as `≈0`; 5.1000000000 is shown as `5.1`.
- AC4: A side with no priced execution shows `–`; a net of zero is `0`.
- AC5: `src/orders.js`, `src/summary.js`, `src/filters.js`, `src/paging.js`, `src/render.js` and
  `src/main.js` import no module other than each other, `./limits.js`, `./analyse.js` and `./decimal.js`,
  and `src/decimal.js` imports nothing.

Files expected to change: `src/decimal.js`, `src/validate.js`, `src/summary.js`, `src/render.js`, and the
tests named below.

Existing tests that are expected to change, and only in this way:
- in `test/summary.test.js` and any other test that reads the rows of `tradeSummary`: the four sums become
  the strings above (`100` becomes `'100'`, `0` becomes `'0'`); a sum that was compared with a tolerance is
  compared exactly;
- in `test/render.test.js` and the other tests of the page: figures that were rounded to four decimals
  become the figures above (`1234.5679` becomes `1234.56789`, `1.6667` becomes `≈1.66666667`, `1.0026`
  becomes `1.00255`); tests that exist only to prove the rounding to four decimals are rewritten for the
  rounding to eight;
- `test/decimal.test.js` gains tests for `isDecimal`, moved from where they are today.
No test is deleted without a replacement, and no other test changes.
