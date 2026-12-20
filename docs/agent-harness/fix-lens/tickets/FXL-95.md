+++
key = "FXL-95"
title = "Order list: an early cancel or correction reaches a fill that has no Symbol"
rank = 95
blocked_by = ["FXL-94"]
labels = []
+++
Approved by the owner on 2026-12-20. Technical design sections 13 and 88.4. PRD AC-209.

**Fault.** A trade cancel or correction that stands before its fill is applied by the order list only when the
fill has a Symbol 55 and a known Side. Without one, the order list counts the fill as if it had never been
cancelled or corrected. With the fill after the report it is applied, Symbol or not.

**Cause.** The order book asks the summary's replay (`replayExecutions`, `src/summary.js`) which early reports
reach a later fill. The replay makes no execution from a fill without Symbol or Side, which is right for the
totals and wrong for this question.

**The change.** When the replay runs for the order book (`ahead`), a fill needs only a usable LastQty. The
totals keep the rule of section 13: such a fill makes no execution there. Tried on a copy:
`FXL-95-96-prototype.patch`, the line in `src/summary.js`.

Acceptance criteria (one new order of 10, then the report, then the fill of 2 at 10 which it names; same
OrderID and parties; FIX 4.4)
- AC1: Early TradeCancel, fill without Symbol: the order is filled 0 with no average price; the fill carries
  the note `orderbook.cancelledAhead`; the summary has 0 fills and 1 unmatched, as today.
- AC2: Early TradeCorrect to 3 at 11, neither report with a Symbol: the order is filled 3 at 11; the fill
  carries `orderbook.correctedAhead`; the summary has 0 fills and 1 unmatched.
- AC3: The same with a Symbol on the correction only: the order is filled 3 at 11; the summary has 1 fill of 3
  and 1 unmatched, as today.
- AC4: With a Symbol on the fill, order list and summary are as today.
- AC5: Every existing test passes; no existing test changes.

Files expected to change: `src/summary.js`; a new test file.
