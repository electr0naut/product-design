+++
key = "FXL-55"
title = "An order belongs to its session"
rank = 55
blocked_by = ["FXL-53"]
labels = []
+++
Two desks of one client that reuse a ClOrdID must have separate orders (PRD v2.0 AC-088; technical design
v2.0 section 45). Today a ClOrdID is read within its client alone, so under the session rule `sub` the
orders of `CLI/DESK1` and `CLI/DESK2` run together.

Change `orderGroups` in `src/orders.js`:

- The key of a ClOrdID (11) or an OrigClOrdID (41) becomes the triple (session, client, value). The
  session is the record's own `session` property, next to `number` and `order`, or the empty string when
  the record has none (the delimited reader has no sessions). The three parts must not run together: session
  `a` with client `b,c` is not session `a,b` with client `c`.
- The key of an OrderID (37) stays the pair (executing party, value), in every session. A copy of a report
  on a drop-copy session still joins its order through the OrderID.
- Each group gains `sessions`: the sessions of its messages, in order of first appearance, without
  repeats. A group is now `{ clOrdIds, orderIds, sessions, numbers }`.

Nothing else changes: `findOrder`, the filters, the order story and the trading summary keep reading the
groups as they do. The page computes the groups again on every render, so the switch of a pair (design
section 30) already regroups the orders; no change to `src/render.js` or `src/main.js` is needed.

Acceptance criteria
- AC0: A log where `CLI/DESK1` and `CLI/DESK2` each log on to `BRK` and each send a NewOrderSingle with
  ClOrdID `1`, answered by reports that carry the desk's SubID, has two orders, with `sessions` `[1]` and
  `[2]`.
- AC1: The same log read again with the pair's rule set to `comp` has one order holding all four order
  messages, with `sessions` `[1]`; set back to `sub` it has two.
- AC2: An OrigClOrdID is read in its session: a cancel request of desk 2 for its order `1` joins desk 2's
  order and not desk 1's.
- AC3: A report sent to a third CompID with the OrderID of an order joins that order, and the group's
  `sessions` lists both sessions, the one that appears first in the log first.
- AC4: Records without a `session` property are grouped as before, and their groups have `sessions`
  `['']`.
- AC5: `orderGroups` still does not change its input, and 10,000 messages still group in under 1 second.

Files expected to change: `src/orders.js` and `test/orders.test.js`. Existing tests that compare whole
groups gain the `sessions` key: those of `test/orders.test.js`, and
`test_analyse_order_groups_keep_repeat_in_group` (`test/analyse.test.js`),
`test_order_groups_delimited_replace_chain_forms_one_order` (`test/delimited.test.js`) and
`test_order_readers_removing_fix_fields_preserves_results` (`test/summary.test.js`). No other existing test
is expected to change.
