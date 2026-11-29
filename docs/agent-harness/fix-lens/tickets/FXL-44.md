+++
key = "FXL-44"
title = "The order groups and the trading summary read order facts only"
rank = 44
blocked_by = ["FXL-43"]
labels = []
+++
Second ticket of theme F, readers (PRD v2.0 US-019, AC-101; technical design v2.0 sections 33 and 35).
`src/orders.js` and `src/summary.js` stop looking for FIX tags. They read `record.order`, the order facts
that FXL-43 put on every record, so that they work for records that are not FIX. For a FIX log their
results do not change.

**`src/orders.js`: `orderGroups(decoded)`.**
- A record whose `order` is `null` or absent is in no group.
- The identifiers of a record are `order.clOrdId`, `order.origClOrdId` and `order.orderId`, in that order;
  one that is `null` or empty is skipped. `clOrdId` and `origClOrdId` belong to `order.client`, `orderId`
  to `order.executor` (a party that is `null` is read as the empty string). Everything else is as today:
  the joining, the keys of a group, the order of the groups and of their identifiers, `findOrder`.
- It reads no `fields`.

**`src/summary.js`: `tradeSummary(decoded, shown)` and `leftOutFills(decoded, shown)`.**
- Only records with `order.counts` true are replayed and summed by `tradeSummary`. (`counts` already
  says "supported version and not a repeat"; the module no longer reads `supported` or `repeats` for it.)
- An order is a record with `order.kind` `new`; its symbol, side and quantity are `order.symbol`,
  `order.side` (`buy` or `sell`; `null` adds nothing) and `order.orderQty`.
- A fill is `kind` `fill`, a trade cancel `tradeCancel`, a trade correct `tradeCorrect`. Their executing
  party is `order.executor`, their order `order.orderId` (`null` read as the empty string), their own
  identifier `order.execId`, the one they refer to `order.execRefId`, their figures `order.lastQty` and
  `order.lastPx`. Every rule of sections 13, 21 and 27 stays as it is.
- `leftOutFills` counts the records shown with `kind` `fill` or `tradeCorrect` whose `lastQty` or `lastPx`
  is present, not empty and not a decimal. As today it leaves out a record whose `supported` is `false` and
  counts a repeat.
- Neither function reads `fields`, and the module no longer imports `execution.js` or `validate.js`; it
  keeps its own test for a decimal, the same pattern as `isDecimal` of `validate.js`.

One thing changes for a FIX log, on purpose: an ExecutionReport with 37=NONE is now keyed like one without
OrderID (`orderId` is `null` for both). Two reports of one executor with the same ExecID, one with 37=NONE
and one without 37, were two executions and are now one.

Acceptance criteria
- AC0: `orderGroups` of records that have `number` and `order` and no `fields` groups them by their
  identifiers: a new order C1, an acknowledgement C1/O1, a replace request C2 with `origClOrdId` C1 and a
  fill O1 are one group `{ clOrdIds: ['C1', 'C2'], orderIds: ['O1'], numbers: [1, 2, 3, 4] }`.
- AC1: A record with `order: null`, and one whose identifiers are all `null` or empty, is in no group.
- AC2: The same `clOrdId` from two clients is two orders; the same `orderId` from two executors is two
  orders.
- AC3: When a record has `fields` that say something else than its `order`, the groups follow `order`.
- AC4: `tradeSummary` of such records sums orders and fills per symbol and side, for the records shown.
- AC5: A record whose `order.counts` is `false` adds nothing, order or fill.
- AC6: The same `execId` again from the same executor and order is counted once; from another executor it
  is another fill.
- AC7: A `tradeCancel` takes out the fill its `execRefId` names and a `tradeCorrect` replaces its figures,
  wherever they stand; one that names no fill of the log is counted in `unmatched`.
- AC8: `leftOutFills` counts a fill or a correction with a `lastQty` or `lastPx` that is not a decimal, and
  the summary leaves it out.
- AC9: For a FIX log, `orderGroups`, `tradeSummary` and `leftOutFills` give the same result for
  `analyse(text).decoded` and for the same records with their `fields` taken away.

Files expected to change: `src/orders.js`, `src/summary.js`, `test/orders.test.js`, `test/summary.test.js`.
A test of these two files that hands the function a decoded message built by hand, without `order`, is
changed to build it through `analyse` or to pass it through `facts` of `src/facts.js` first; its
expectations stay. A test that takes the `repeats` key off a record and expects the repeat to be summed is
changed to set `order.counts`. Say in the handoff how many tests were changed this way.
