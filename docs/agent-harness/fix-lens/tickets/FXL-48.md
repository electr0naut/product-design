+++
key = "FXL-48"
title = "Late heartbeats and test requests: a silence longer than the interval, and which Heartbeat answers which TestRequest"
rank = 48
blocked_by = ["FXL-47"]
labels = []
+++
The timeline says when one side was silent for longer than the heartbeat interval allows, and whether each
TestRequest was answered (PRD v2.0 AC-083, AC-084; technical design v2.0 section 29). The logic stays inside
the FIX reader (section 39); the page already shows an event's detail and the `Late` column.

A message that is a repeat (FXL-40: its `repeats` is not null) takes no part in anything below: it is not a
Logon, not one of two consecutive messages, not a TestRequest to answer and not a Heartbeat that answers, and
its own event keeps `detail: null`. "Message" below means a message that is not a repeat.

**Readable time.** A SendingTime (52) is readable when it is exactly `YYYYMMDD-HH:MM:SS` or
`YYYYMMDD-HH:MM:SS.sss` (three digits), the month is 01 to 12, the day exists in that month of that year
(leap years counted), the hour is 00 to 23 and the minute and the second are 00 to 59. It is read as UTC. A
missing 52 is not readable.

**The interval.** A HeartBtInt (108) is usable when it is digits only and above 0. The interval that applies
to a message is the 108 of the last Logon of its session, in either direction, at or before it in the log,
when that 108 is usable. When that Logon has no usable 108, no interval applies; an earlier Logon is not
looked at.

**HeartbeatLate.** Take the messages of one direction of one session in log order, and each two that stand
next to each other in that list. When both have a readable SendingTime, an interval applies to the second,
the second is not a Logon, and the second's time is more than `interval * 1.2` seconds after the first's
(to the millisecond: exactly `interval * 1.2` is not late), a `HeartbeatLate` event is added:

- it carries the second message's `number`, `sendingTime`, `sender`, `target`, `seqNum` and `session`, with
  `kind: "session"`, `repeats: null`, the four identifier keys null, and the detail
  `nothing from <sender> between <t1> and <t2>; the interval is <N> s`, where `<sender>` is the second
  message's SenderCompID (49), `<t1>` and `<t2>` are the text after the `-` of the first's and the second's
  SendingTime as written (with the milliseconds when they are written), and `<N>` is the interval as a
  number (108=`030` is 30);
- it stands directly before the second message's own event, and after that message's sequence event
  (SequenceGap, SequenceTooLow or Resent) when it has one. It is added also when the second message has no
  event of its own.

A pair where either time is not readable is not checked, and nothing is carried across it. A second message
earlier than the first is not late.

**`session.heartbeat`** is `{ interval, note }` for every session (it was null). `interval` is the 108, as a
number, of the session's first Logon that has a usable 108, or null. `note` is the first of these that holds,
or null:

1. the session has no Logon: `No Logon in the log, so late heartbeats are not checked.`
2. no Logon of the session has a usable 108:
   `The Logon has no usable HeartBtInt (108), so late heartbeats are not checked.`
3. N of the session's messages, N above 0, have no readable SendingTime:
   `N messages have no readable SendingTime (52) and are not checked for late heartbeats.`, and for N of 1
   `1 message has no readable SendingTime (52) and is not checked for late heartbeats.`

**`session.late`** counts the session's HeartbeatLate events.

**Test requests.** A TestRequest (35=1) with a TestReqID (112) that is present and not empty is answered by
the first Heartbeat (35=0) that stands after it in the log, in the other direction of its session, with the
same 112. Its event's detail is `answered by #N` (N the Heartbeat's message number) or
`not answered in this log`. A TestRequest whose 112 is missing or empty has the detail `no TestReqID (112)`.
The answering Heartbeat's event has the detail `answers #N`; when one Heartbeat is the answer of several
TestRequests it names the first of them. Any other Heartbeat keeps `detail: null`.

No other event changes, and no event gains a key.

Acceptance criteria
- AC0: With a Logon carrying 108=30, two messages of one direction 36.000 seconds apart give no
  HeartbeatLate; 36.001 seconds apart give one, with the detail
  `nothing from BRK between 10:00:00.000 and 10:00:36.001; the interval is 30 s`, placed directly before
  the second message's own event.
- AC1: The interval is that of the last Logon at or before the message, of either direction; a later Logon
  with 108=10 makes a 13 second silence late, and a later Logon whose 108 is `0`, `abc`, `1.5` or missing
  stops the check until the next Logon with a usable 108.
- AC2: A silence that ends with a Logon gives no HeartbeatLate; a silence in one direction is not hidden
  by messages of the other direction or of another session.
- AC3: A pair with an unreadable time (`20261130-10:00`, `20260230-10:00:00`, `20261130-24:00:00`,
  `20261130-10:00:00.1234`, missing) is not checked; `20240229-23:59:50` to `20240301-00:00:30` is 40
  seconds and is late at 108=30.
- AC4: A HeartbeatLate stands after the SequenceGap of the same message and before its own event; it is
  added for a message that has no event of its own; it has the keys and values listed above.
- AC5: A repeat is skipped: with messages of one direction at 10:00:30 and 10:00:50, an identical copy of
  the first after them and a message at 10:01:20, there is no HeartbeatLate at 108=30; a resent copy
  (43=Y, FXL-40) between two messages 37 seconds apart does not hide that silence.
- AC6: `session.heartbeat` is `{ interval: 30, note: null }` for a session with a Logon 108=30 and readable
  times; each of the three notes is given in its case, in that order of precedence, with the singular for
  one message; `interval` comes from the first Logon with a usable 108.
- AC7: `session.late` counts HeartbeatLate events per session; another session's stays 0.
- AC8: A TestRequest 112=`T1` answered by a Heartbeat 112=`T1` of the other direction has
  `answered by #N` and the Heartbeat has `answers #N`; a Heartbeat with another 112, of the same direction,
  of another session or before the request does not answer.
- AC9: A TestRequest nobody answers has `not answered in this log`; one without 112 or with an empty 112
  has `no TestReqID (112)`; a Heartbeat without 112 or matching no request keeps `detail: null`.
- AC10: Two TestRequests with the same 112 followed by one matching Heartbeat both have `answered by #N`,
  and the Heartbeat names the first.
- AC11: A TestRequest or Heartbeat that is a repeat keeps `detail: null`, and a repeated Heartbeat answers
  nothing.

Files expected to change: `src/timeline.js`, `src/sessions.js`, `src/readers/fix.js`,
`test/timeline.test.js`, `test/sessions.test.js` and `test/readers.test.js`. Existing tests that compare a
whole session object are expected to change only by `heartbeat` no longer being null; no other existing test
is expected to change.
