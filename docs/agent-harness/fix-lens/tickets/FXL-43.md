+++
key = "FXL-43"
title = "Every record says its head, its order facts and its filter values; the result names its reader"
rank = 43
blocked_by = ["FXL-42"]
labels = []
+++
First ticket of theme F, readers (PRD v2.0 US-019, AC-100; technical design v2.0 sections 34, 36 and 41).
The page is being made to read its input through a reader, FIX being one. This ticket only adds: the FIX
side says, for each decoded message, what the rest of the page needs to know, in words that are not FIX
tags. Nothing reads the new keys yet, and nothing the user sees changes.

**New module `src/facts.js`.** `facts(message)` takes one decoded message as `analyse` holds it (with
`supported` and `repeats`) and returns `{ head, order, filterValues, fields }`. "The value of tag N" below
is the value of the first field with that tag, as a string, or `null` when the message has none.

- `head`: `{ time, from, to, seq }`. `time` is tag 52 without its date (the text after the first `-`),
  `from` is 49, `to` is 56, `seq` is 34. Strings or `null`.
- `filterValues`: `{ account, senderCompId, senderSubId, targetCompId, targetSubId }`: tags 1, 49, 50, 56, 57.
- `fields`: the message's fields, each unchanged, except that a field with tag 11, 37 or 41 whose value
  is an order identifier gains `link: true`. A value is an order identifier when it is not empty and, for
  tag 37, is not `NONE`.
- `order`: `null` unless MsgType (35) is `D` or `8`, or the message has a field 11, 37 or 41. Otherwise:

| Key | Value |
|---|---|
| `kind` | 35=`D`: `new`; `F`: `cancelRequest`; `G`: `replaceRequest`; `9`: `cancelReject`; `8`: from `executionKind(message)`: `Fill` is `fill`, `TradeCancel` `tradeCancel`, `TradeCorrect` `tradeCorrect`, `OrderStatus` `status`, `Acknowledgement` `acknowledgement`, `Cancelled` `cancelled`, `Replaced` `replaced`, anything else `other`; any other MsgType: `other` |
| `report` | `true` when 35 is `8`, otherwise `false` |
| `client`, `executor` | when 35 is `8` or `9`: 56 and 49; otherwise 49 and 56 |
| `clOrdId`, `origClOrdId`, `orderId` | 11, 41, 37; `orderId` is `null` when 37 is `NONE` |
| `execId`, `execRefId` | 17, 19 |
| `symbol` | 55 |
| `side` | 54: `1` and `3` are `buy`; `2`, `4`, `5` and `6` are `sell`; anything else `null` |
| `orderQty`, `price` | 38, 44 |
| `lastQty`, `lastPx`, `cumQty`, `leavesQty`, `avgPx` | 32, 31, 14, 151, 6 |
| `account` | 1 |
| `shown` | `{ side, type, status }`: what the order banner shows for 54, 40 and 39: the field's `enumName`, or its value when it has no `enumName` or the `enumName` is `unknown value`; `null` without the field |
| `counts` | `true` when `message.supported` is `true` and `message.repeats` is `null` or absent |

Every value is the string of the log, never a number.

**`src/analyse.js`.**
- Every item of `decoded` gains `head`, `order` and `filterValues`, and its `fields` are those of
  `facts`. They are computed after `repeats` is known, and again by `reanalyse`, so that `counts` follows
  the chosen session rules.
- The result gains three keys, also when the log is over the limit (`ok: false`) and after `reanalyse`:
  - `reader`: `{ id: 'fix', name: 'FIX log', noun: ['message', 'messages'], empty: 'No FIX messages found in the pasted text.' }`
  - `has`: `{ sequence: true, sessions: true, findings: true, groups: true }`
  - `filters`: `[{ key: 'account', label: 'Account' }, { key: 'senderCompId', label: 'SenderCompID' },
    { key: 'senderSubId', label: 'SenderSubID' }, { key: 'targetCompId', label: 'TargetCompID' },
    { key: 'targetSubId', label: 'TargetSubID' }]`

No other key of the result or of a record changes, and no other module changes.

Acceptance criteria
- AC0: `analyse` of a FIX log has `reader`, `has` and `filters` as above; so has a log over the limit and a
  text with no FIX in it.
- AC1: A message with 49=CLI, 56=BRK, 34=7 and 52=20261129-10:00:07 has `head`
  `{ time: '10:00:07', from: 'CLI', to: 'BRK', seq: '7' }`; a message without 56, 34 and 52 has `null` there.
- AC2: `filterValues` has the five keys, each the first value of its tag or `null`.
- AC3: A NewOrderSingle from CLI to BRK with 11=C1, 1=ACC1, 55=VOD.L, 54=1, 38=100, 44=101.50 has `order`
  with `kind: 'new'`, `client: 'CLI'`, `executor: 'BRK'`, `clOrdId: 'C1'`, `side: 'buy'`, `orderQty: '100'`,
  `price: '101.50'`, `account: 'ACC1'`, `counts: true`, and `null` for what it does not carry.
- AC4: An ExecutionReport from BRK to CLI has `client: 'CLI'` and `executor: 'BRK'`, and its figures as the
  strings of the log (`lastPx: '101.5000'` stays `'101.5000'`).
- AC5: `kind` for 35=D, F, G, 9, for the FIX 4.4 ExecTypes 0, F, 4, 5, H, G, I and another, and for FIX 4.2
  by ExecTransType first, as in the table.
- AC6: 37=NONE gives `orderId: null`; 37=None gives `'None'`.
- AC7: A Logon, a Heartbeat and a Reject have `order: null`; a message of another type that carries 11 has
  `order` with `kind: 'other'`.
- AC8: `counts` is `false` for a message of an unsupported version and for a repeat, and `true` otherwise.
- AC9: After `reanalyse` the three result keys are the same and every record has its facts.
- AC10: `facts(message)` of a record gives the `head`, `order` and `filterValues` that `analyse` put on it.
- AC11: A field 11, 41 or 37 with an identifier has `link: true`; 37=NONE and an empty value have not.

Files expected to change: `src/facts.js` (new), `src/analyse.js`, `test/facts.test.js` (new) and
`test/analyse.test.js`. An existing test that lists the exact keys of the result or of a decoded message
is changed to include the new keys; no other existing test is expected to change.
