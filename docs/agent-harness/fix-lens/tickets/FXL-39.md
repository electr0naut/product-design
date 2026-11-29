+++
key = "FXL-39"
title = "Sequence numbers are followed per session and direction; SequenceTooLow, Resent and the NewSeqNo rule"
rank = 39
blocked_by = ["FXL-38"]
labels = []
+++
The timeline follows MsgSeqNum per session and direction instead of per (49, 56), and names what it finds
(PRD v2.0 US-015, AC-077 to AC-080; technical design v2.0 section 26, which changes section 7, and case 2
of section 27). Identical copies and `repeats` on decoded messages come with FXL-40; resend requests are
matched with FXL-41.

`timeline(messages, found)` in `src/timeline.js` takes the result of `sessions()` (FXL-38) as an optional
second argument; without it, it calls `sessions(messages)` itself. `analyse` and `reanalyse` pass the
sessions they found, so a chosen rule changes how the numbers are read.

Per session and direction it keeps `expected`, whether the direction has been seen, and the **numbers
carried**: a map from a MsgSeqNum to the first message that carried it. A message whose 34 is not all digits
is not checked and adds no sequence event, as today.

Step 1 of section 7 stays: a Logon without 43=Y that has 141=Y or the number 1 sets `expected` to 1. It now
also empties the numbers carried of that direction. Then, for a message with a numeric 34 (`seq`):

| Case | Event added before the message's own | What changes |
|---|---|---|
| The direction has not been seen | none | the message takes the number |
| A SequenceReset in Reset mode (35=4 without 123=Y) | none; its `seq` is ignored | NewSeqNo rule |
| 43=Y and `seq < expected` | `Resent` | nothing |
| No 43=Y and `seq < expected` | `SequenceTooLow`, detail `expected N, received M` | nothing |
| `seq == expected` | none | the message takes the number, with or without 43=Y |
| `seq > expected` | `SequenceGap`, detail `expected N, received M`, also for a GapFill and with 43=Y | the message takes the number |

- **Takes the number:** `expected = seq + 1`; for a SequenceReset, the NewSeqNo rule instead.
- **NewSeqNo rule:** when 36 is a positive integer above `expected` (or the direction has not been seen),
  `expected = 36`. When it is a positive integer not above `expected`, `expected` does not move and the
  SequenceReset's own event has the detail `NewSeqNo N is not above the expected M; the expected number
  does not move`. When 36 is missing or not a positive integer, `expected = seq + 1` as today.
- A SequenceReset that is Resent or SequenceTooLow changes nothing, whatever its 36.
- After the case is settled, a message with a numeric 34 is entered in the numbers carried unless its
  number is already there.
- **Resent:** when the number is among the numbers carried and the message that carried it has the same
  MsgType, the message **repeats** that message: the Resent event's detail is `repeats #N` (N is that
  message's number in the log) and the message's own event has `repeats: N`. Otherwise the detail is
  `number M is not in this log before it` and the message repeats nothing.
- The three sequence events have kind `session`.
- Every event gains two keys: `session` (the id of the message's session) and `repeats` (a message number
  on the own event of a message that repeats one, otherwise `null`; always `null` on the three sequence
  events).

`analyse` and `reanalyse` fill four counts of each session from the events whose `repeats` is `null`:
`gaps` (SequenceGap), `tooLow` (SequenceTooLow), `resends` (ResendRequest) and `rejects` (SessionReject and
BusinessReject). The summary strip still counts SequenceGap only.

What this changes for a log that was read correctly before: a PossDup message whose number is the expected
one, or above it, now takes the number (it was skipped); a lower number without 43=Y now gets
SequenceTooLow; and two sessions between the same CompIDs are no longer read as one.

Acceptance criteria
- AC0: Numbers `1 2 3 2 4` in one direction: the fourth message gets `SequenceTooLow` with
  `expected 4, received 2`, and the fifth gets no sequence event.
- AC1: A message with 43=Y and a lower number that an earlier message of the same MsgType carried gets
  `Resent` with `repeats #N`, its own event has `repeats: N`, and the next message is still checked
  against the old expected number.
- AC2: A message with 43=Y and a lower number that the log has not shown, or that a message of another
  MsgType carried, gets `Resent` with `number M is not in this log before it` and `repeats: null`.
- AC3: A message with 43=Y and the expected number takes it with no sequence event; one above it gets
  `SequenceGap` and takes the number.
- AC4: A SequenceReset in Reset mode with a NewSeqNo not above the expected number leaves it and has the
  detail above; with a higher NewSeqNo it sets it.
- AC5: A GapFill above the expected number gets `SequenceGap` and then applies its NewSeqNo; a GapFill
  below it gets `SequenceTooLow` (or `Resent` with 43=Y) and changes nothing whatever its 36.
- AC6: Two desks of one pair that each log on (rule `sub`) are followed apart: `1 1 2 2 3 3` gives no
  sequence event. The same CompIDs on two versions are followed apart too.
- AC7: With the rule of that pair chosen as `comp`, `analyse(text, chosen)` reads the same log as one
  session and reports the low numbers.
- AC8: A Logon numbered 1 empties the numbers carried: a later 43=Y message with a number carried only
  before that Logon repeats nothing.
- AC9: Every event has exactly the keys `clOrdId`, `detail`, `execRefId`, `kind`, `name`, `number`,
  `orderId`, `origClOrdId`, `repeats`, `sender`, `sendingTime`, `seqNum`, `session` and `target`.
- AC10: Each session's `gaps`, `tooLow`, `resends` and `rejects` count its own events as described; the
  other sessions' counts are not touched.
- AC11: `timeline(messages)` equals `analyse(text).timeline`; `timeline(messages, sessions(messages,
  chosen))` equals `analyse(text, chosen).timeline`; `timeline([])` is `[]`.

Files expected to change: `src/timeline.js`, `src/analyse.js`, `test/timeline.test.js` and
`test/analyse.test.js`. Existing tests expected to change, because every event gains two keys and the
PossDup and low-number rules change on purpose: in `test/timeline.test.js`,
`test_timeline_split_candidates_have_exact_event_keys`,
`test_timeline_new_order_events_keep_the_exact_public_shape`,
`test_timeline_cancel_replace_events_preserve_sequence_rules`,
`test_timeline_execution_reports_use_execution_kind_names`,
`test_timeline_order_reference_ids_respect_event_kind`,
`test_timeline_lower_sequence_does_not_reduce_expected`,
`test_timeline_possdup_ignores_gap_and_sequence_reset_state`,
`test_timeline_fix44_logon_one_restart_reports_later_gap` and
`test_timeline_fix42_logon_one_restart_reports_later_gap`; in `test/analyse.test.js`,
`test_analyse_mixed_log_findings_do_not_change_other_results`. Change in them only what this ticket changes.
