+++
key = "FXL-34"
title = "A left-out correction of a cancelled fill is still known by its ExecID"
rank = 34
blocked_by = ["FXL-31"]
labels = []
+++
A correction to the trading summary in `src/summary.js` (PRD v2.0 AC-068; technical design v2.0 section 21,
which treats a left-out TradeCorrect as section 13 treats one whose LastQty is not a number above zero;
section 13, TradeCorrect, "found, `cancelled`: nothing changes. Map its own key to `cancelled`").

Today a TradeCorrect that is left out (its 32 or 31 is not a plain decimal number) and that names a fill
already cancelled is not remembered by its own ExecID. A later report whose ExecRefID 19 names that
correction is then counted as unmatched, and when that later report is a TradeCorrect with a good quantity
it adds a fill to the summary that was never traded. The left-out correction must be remembered as
`cancelled`, as a correction with good numbers already is. Nothing else changes.

The examples below are FIX.4.4 ExecutionReports of one sender for order `37=O1`, all with `55=ACME 54=1`,
after a NewOrderSingle for 100:
- Fill: `17=E1 150=F 32=100 31=10`
- TradeCancel: `17=E2 19=E1 150=H`
- left-out TradeCorrect: `17=E3 19=E1 150=G 32=80 31=abc`

Acceptance criteria
- AC0: Fill, TradeCancel, left-out TradeCorrect, then a TradeCancel `17=E4 19=E3 150=H`: `tradeSummary`
  returns `unmatched` 0 and no fill for ACME (fills 0, filledQty 0), and `leftOutFills` returns 1. The same
  holds when the correction is left out for its 32 (`32=1e2 31=10`) or for both.
- AC1: Fill, TradeCancel, left-out TradeCorrect, then a TradeCorrect `17=E4 19=E3 150=G 32=70 31=9`:
  `unmatched` is 0, ACME has fills 0, filledQty 0 and notional 0, and `leftOutFills` returns 1. The same holds
  in FIX.4.2 with ExecTransType 20 (`20=0` new, `20=1` cancel, `20=2` correct) and `150=2`.
- AC2: A left-out TradeCorrect of a fill that is not cancelled stays as today: Fill, left-out TradeCorrect,
  then a TradeCancel `17=E4 19=E3 150=H` gives `unmatched` 1, fills 1, filledQty 100, notional 1000 and
  `leftOutFills` 1.
- AC3: The left-out TradeCorrect sent twice after the Fill and the TradeCancel gives `unmatched` 0 and
  `leftOutFills` 2.

Files expected to change: `src/summary.js` and `test/summary.test.js`. No existing test is expected to
change; the new cases are added.
