+++
key = "FXL-59"
title = "The same execution on two feeds, and status requests with their answers"
rank = 59
blocked_by = ["FXL-58"]
labels = []
+++
A fill that reaches the log twice, once to the client and once on a drop copy, is one execution, and each
copy should say where the others are. An OrderStatusRequest should say which report answered it (PRD v2.0
AC-096, AC-092; technical design v2.0 section 48). This ticket computes both; the page shows them with
FXL-60, and `src/render.js` does not change here.

In `src/orderbook.js`, `orderBook` now fills `also` and `answers`, both read within one group:

- **`also`**: a `Map` from a message number to the numbers of the other reports with the same key, in log
  order. The key of a report is (executor, orderId, execId), as in the walk. Only reports that count
  (`order.counts`) and have an `execId` take part. A report whose key no other report has is not in the map.
  The walk is unchanged: the first of them in the log is the one it counts.
- **`answers`**: a `Map` with one entry per status request, `request number -> answer number or null`.
  Taken in log order, each record of kind `statusRequest` that is not a repeat is answered by the first
  record after it, in its own group, of kind `status`, that is not a repeat, is not yet an answer, and whose
  `statusReqId` equals the request's. A request without a `statusReqId` is answered by the first such report
  that has none either. A request without an answer has null.

In `src/analyse.js`, next to the findings and notes of FXL-58:
- a record in `also` gains `also`, its list;
- a status request gains `answer`: the number of its answer, or null;
- the answering report gains `answers`: the number of the request.
A record with none of these is left as it is, without the keys.

Acceptance criteria
- AC0: A fill sent to `CLI` (message 2), to `DROP` (message 3) and to `AUDIT` (message 5) with the same
  OrderID and ExecID: the three records have `also` `[3, 5]`, `[2, 5]` and `[2, 3]`; another fill of the
  order has no `also`; the order's filled quantity counts the execution once.
- AC1: Reports without an ExecID, a copy in an unsupported version, and the same ExecID on another order do
  not take part.
- AC2: A request with OrdStatusReqID `R1` is answered by the first status report after it with `R1`: the
  request has `answer` with that number and the report has `answers` with the request's. A status report
  that stands before the request, or carries another id, is not its answer.
- AC3: A request with no answer has `answer` null. Two requests with the same id take the first two matching
  reports, one each. A request without an id takes the first status report without one.
- AC4: Requests and reports are matched within their own order only.
- AC5: `orderBook` does not change its input, and an order of 9,000 such messages is read in under 1 second.

Files expected to change: `src/orderbook.js`, `src/analyse.js`, `test/orderbook.test.js` and the tests of
`analyse`. No existing test is expected to change, and none is removed.
