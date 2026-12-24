+++
key = "FXL-40"
title = "Repeats: identical copies and resent messages are marked, and the trading summary leaves them out"
rank = 40
blocked_by = ["FXL-39"]
labels = []
+++
A message that is in the log twice must not count twice (PRD v2.0 AC-082, FL-08; technical design v2.0
section 27). FXL-39 already marks a resent message on its events; this ticket adds identical copies, puts
`repeats` on every decoded message and takes repeats out of the trading summary. The page (the card, the
timeline and the order banner) follows with FXL-42.

A message **repeats** an earlier message of its own session and direction in two cases, tried in this order:

1. **Identical copy.** Its fields are the same as the earlier message's: the same tags and values in the
   same order, 10 included. It repeats the first such message. An identical copy takes no part in the
   sequence numbers of FXL-39: it adds no sequence event, changes no expected number, does not restart
   anything when it is a Logon, and is not entered in the numbers carried. This holds also for a message
   whose 34 is not numeric and for a message that has no event of its own.
2. **Resent,** as FXL-39 has it: 43=Y, a number below the expected one that is among the numbers carried,
   and the message that carried it has the same MsgType.

A PossDup message whose original is not in the log is not a repeat.

- The own event of an identical copy is kept and has `repeats: N`, like that of a resent message.
- `analyse` and `reanalyse` give each decoded message `repeats`: the number of the message it repeats, or
  `null`.
- The session counts of FXL-39 already leave out events with `repeats`; so a ResendRequest or a reject
  that is a copy is counted once.
- `tradeSummary(decoded, shown)` in `src/summary.js` leaves out every message whose `repeats` is a number,
  in both of its steps: a repeat is no order, no fill, no correction and no cancel. A list whose messages
  have no `repeats` key is summed as today.
- `groupOrders` does not change: a repeat stays in its order's group.

How `src/timeline.js` hands the repeats to `src/analyse.js` is free, as long as the log is walked once and
`timeline(messages, found)` still returns the list of events.

Acceptance criteria
- AC0: Heartbeats `1 2 2 3` where the third is byte for byte the second: no sequence event, the third
  message's event has `repeats: 2`, and `decoded` has `repeats` `[null, null, 2, null]`.
- AC1: A log that holds every message twice, each copy right after or all copies at the end, gives the
  same sequence events, session counts and trading summary as the log once.
- AC2: A message that differs from an earlier one in its SendingTime, its checksum, any other field or its
  direction is not an identical copy.
- AC3: A News message (35=B), which has no event of its own, that is in the log twice has `repeats` on the
  second decoded message.
- AC4: After `1 2 2` (the third a copy of the second), a 43=Y message numbered 2 of the same MsgType
  repeats message 2, not message 3.
- AC5: Two Logons numbered 1 that differ in SendingTime still restart the numbering at the second; a
  second Logon that is an identical copy does not.
- AC6: Every decoded message has the key `repeats`.
- AC7: A NewOrderSingle that is in the log twice is one order in the trading summary; a fill that is in the
  log twice, with or without ExecID, is one fill; a resent fill (43=Y) whose original is not in the log
  counts.
- AC8: A trade cancel or correction that is in the log twice is applied and counted once.
- AC9: `groupOrders` keeps a repeat in its order's group, and `tradeSummary` of messages without a
  `repeats` key gives what it gives today.

Files expected to change: `src/timeline.js`, `src/analyse.js`, `src/summary.js`, `test/timeline.test.js`,
`test/analyse.test.js` and `test/summary.test.js`. Existing tests expected to change: in
`test/timeline.test.js`, the restart tests whose log holds the same line twice
(`test_timeline_logon_one_restarts_only_its_direction`, `test_timeline_sequence_one_restarts_only_on_logon`,
`test_timeline_unflagged_logon_restarts_only_at_one`, `test_timeline_two_logon_one_restarts_each_expect_two`,
and any other whose log repeats a line): the second line is now an identical copy, so give the messages
different SendingTimes and keep what the test checks. No other existing test is expected to change.
