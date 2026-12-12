+++
key = "FXL-56"
title = "More order facts, and the OrderStatusRequest event"
rank = 56
blocked_by = ["FXL-55"]
labels = []
+++
The order book of theme D needs more from each order message than the facts say today (PRD v2.0 AC-089,
AC-090, AC-092; technical design v2.0 section 46, which changes section 34). This ticket adds the facts and
one timeline event. Nothing reads the new facts yet: the order book comes with FXL-57.

In `src/facts.js`, the order facts gain:

| Key | Value | FIX source |
|---|---|---|
| `state` | `new`, `partiallyFilled`, `filled`, `doneForDay`, `cancelled`, `replaced`, `pendingCancel`, `stopped`, `rejected`, `suspended`, `pendingNew`, `calculated`, `expired`, `acceptedForBidding`, `pendingReplace`, or `null` | OrdStatus 39: `0` to `9`, then `A` to `E`, in that order; any other value, or no 39, gives `null` |
| `tif` | `ioc`, `fok` or `null` | TimeInForce 59: `3`, `4`; anything else `null` |
| `statusReqId` | the string, or `null` | OrdStatusReqID 790 |
| `text` | the string, unchanged, or `null` | Text 58 |
| `shown.rejReason` | the meaning of the value in the dictionary of the message's version, or the value itself when the dictionary has no meaning for it, or `null` | OrdRejReason 103 |

The words of `state` are fixed here and are the same in FIX 4.2 and FIX 4.4; they are not the dictionary's
names (`cancelled`, not `Canceled`). As for the other facts, the first field with the tag counts.
`shown.rejReason` is found the way `shown.side`, `shown.type` and `shown.status` are.

`kind` gains `statusRequest` for an OrderStatusRequest (35=H). It is the client's message, like a
NewOrderSingle: `report` is `false`, the client is its sender and the executing party its target. Like a
NewOrderSingle it has order facts whether or not it carries a ClOrdID or an OrderID, so that a request that
carries only an OrdStatusReqID can be matched later. Session messages (Logon, Heartbeat, Reject) still have
no order facts, whatever they carry.

The delimited reader (`src/readers/delimited.js`) gives `null` for `state`, `tif`, `statusReqId`, `text`
and `shown.rejReason`, and never the kind `statusRequest`.

`src/timeline.js` gives a 35=H an event of kind `order` named `OrderStatusRequest`, with its ClOrdID,
OrderID and OrigClOrdID as for the other order messages.

Acceptance criteria
- AC0: An ExecutionReport with 39 set to each of `0` to `9` and `A` to `E` has the `state` of the table, in
  FIX 4.4 and in FIX 4.2; without 39, or with `Z`, `10`, `a` or an empty value, `state` is `null`.
- AC1: `tif` is `ioc` for 59=`3` and `fok` for 59=`4`, on a NewOrderSingle and on an ExecutionReport, and
  `null` for `0`, `1`, `6`, `34` and when 59 is absent.
- AC2: `statusReqId` and `text` are the strings of 790 and 58, spaces kept, and `null` when absent.
- AC3: In FIX 4.4 `shown.rejReason` is `UnknownSymbol` for 103=`1`, `Other` for `99`, `77` for `77` and
  `null` without 103; in FIX 4.2 it is `99` for `99` and `OrderExceedsLimit` for `3`.
- AC4: A 35=H has the kind `statusRequest`, with client and executing party as for a NewOrderSingle, also
  when it carries only 790, and in FIX 4.2. An ExecutionReport with ExecType `I` (4.4) or ExecTransType `3`
  (4.2) keeps the kind `status` and has its `state`.
- AC5: The timeline has an event `{ kind: 'order', name: 'OrderStatusRequest' }` for each 35=H, with its
  `clOrdId` and `orderId`.
- AC6: Every row of the delimited reader with order facts has `state`, `tif`, `statusReqId` and `text`
  `null` and `shown.rejReason` `null`.

Files expected to change: `src/facts.js`, `src/timeline.js`, `src/readers/delimited.js`, and their tests
`test/facts.test.js`, `test/timeline.test.js`, `test/delimited.test.js`. Existing tests that compare the
whole of the order facts gain the new keys: `test_facts_new_order_projects_full_order_shape` and
`test_facts_order_side_and_banner_labels_use_decoded_values` (`test/facts.test.js`) and
`test_delimited_read_fact_columns_preserves_strings_and_nulls` (`test/delimited.test.js`). No other
existing test is expected to change.
