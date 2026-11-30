+++
key = "FXL-49"
title = "Logouts, a clean end, restarts and a restart without a Logout"
rank = 49
blocked_by = ["FXL-48"]
labels = []
+++
The timeline says why a session ended and what happened to the numbers when it started again (PRD v2.0
AC-085, AC-086; technical design v2.0 section 29). The logic stays inside the FIX reader (section 39); the
page already shows an event's detail and the `Restarts` column.

A message that is a repeat (FXL-40: its `repeats` is not null) takes no part in anything below, and its own
event keeps `detail: null`. "Message" below means a message that is not a repeat. "The message before X on
its session" is the last message of X's session, of either direction, that stands before X in the log.

**Logouts.** A Logout's (35=5) event has its Text (58) as detail when 58 is present and not empty, and
`detail: null` otherwise.

**`session.cleanEnd`** is true when both directions of the session have messages and the last message of
each direction is a Logout; false otherwise.

**Replies and restarts.** A Logon (35=A) is a **reply** when the message before it on its session is a Logon
of the other direction that is not itself a reply. A **restart** is a Logon that is not the first message of
its session and not a reply. A Logon that is the first message of its session, or a reply, keeps
`detail: null`.

A restart's event has the detail `restart` followed by these parts, in this order, each only when it holds:

1. The numbers, judged against the number its direction expected just before this Logon (FXL-39):
   - `; numbers back to 1` when it has no 43=Y and its MsgSeqNum (34) is 1 or it has 141=Y (the Logons at
     which FXL-39 returns the direction to 1);
   - else `; numbers continued` when its 34 is the expected number;
   - else `; numbers went to M, expected N`, M its 34 as an integer and N the expected number;
   - no part when neither of the first two holds and its 34 is not an integer or its direction expected no
     number yet.
2. `; ResetSeqNumFlag set` when it has 141=Y.
3. `; daily reset` when part 1 is `; numbers back to 1`, its SendingTime and that of the message before it
   on its session are both readable (FXL-48), and its date is later than that message's date.

**RestartWithoutLogout.** When the message before a restart on its session is not a Logout, a
`RestartWithoutLogout` event is added:

- it carries the restart's `number`, `sendingTime`, `sender`, `target`, `seqNum` and `session`, with
  `kind: "session"`, `repeats: null`, the four identifier keys null, and the detail
  `the session's last message, #N, was not a Logout`, N the number of the message before it on its session;
- it stands directly before the Logon's own event, and after the Logon's sequence event (SequenceGap,
  SequenceTooLow or Resent) when it has one.

**`session.restarts`** counts the session's restarts.

No other event changes, and no event gains a key. What FXL-39 does with the numbers at a Logon does not
change.

Acceptance criteria
- AC0: A Logout with 58=`End of day` has that detail; one without 58 or with an empty 58 has `detail: null`.
- AC1: `cleanEnd` is true when each direction's last message is a Logout; false when one direction's last
  message is something else, when one direction has no messages, and when a message follows the Logouts.
  An identical copy of an earlier message after the Logouts does not make it false.
- AC2: The first Logon of a session and the Logon that answers it keep `detail: null` and count no restart.
- AC3: After Logon, Logon, Logout, Logout, a new Logon with 34=1 has `restart; numbers back to 1`, the
  Logon that answers it keeps `detail: null`, `session.restarts` is 1 and there is no RestartWithoutLogout.
- AC4: A restart whose 34 is the expected number has `restart; numbers continued`; one with 34=20 when 8 was
  expected has `restart; numbers went to 20, expected 8`.
- AC5: A restart with 141=Y and 34=1 has `restart; numbers back to 1; ResetSeqNumFlag set`; with 141=Y and
  34=5 the same.
- AC5b: A restart with 43=Y and 34=1 that is not a repeat, when 4 was expected, has `restart; numbers went to 1, expected 4`, and
  its events stand in the order Resent, RestartWithoutLogout, Logon.
- AC6: A restart back to 1 dated the day after the message before it has `; daily reset` last; with the
  same date, with an unreadable time on either, or with numbers that continued, it has not.
- AC7: A restart after a message that is not a Logout has a RestartWithoutLogout directly before the
  Logon's event, with the detail `the session's last message, #N, was not a Logout` and the keys listed
  above; when the Logon also has a SequenceGap, the order is SequenceGap, RestartWithoutLogout, Logon.
- AC8: Three Logons in a row that alternate direction are a first Logon, a reply and a restart; the third
  has a RestartWithoutLogout naming the second.
- AC9: A restart that is the first message of its direction and has 34=7 has the detail `restart`; with
  34=1 it has `restart; numbers back to 1`.
- AC10: Restarts are counted per session, and a Logon of another session between a Logon and its answer
  changes nothing.
- AC11: A Logon or Logout that is a repeat keeps `detail: null`, counts no restart, adds no
  RestartWithoutLogout and is not "the message before" anything.

Files expected to change: `src/timeline.js`, `src/sessions.js`, `src/readers/fix.js`,
`test/timeline.test.js`, `test/sessions.test.js` and `test/readers.test.js`. Existing tests whose log has a Logon
that is not the first message of its session and not a reply (a second Logon, or the only Logon of a log
that starts in the middle of a session) are expected to change only by the details and the
RestartWithoutLogout events this ticket adds; that includes such tests in `test/analyse.test.js` and
`test/render.test.js`. No other existing test is expected to change.
