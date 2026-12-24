+++
key = "FXL-41"
title = "Resend requests are matched to their answers: resent, gap-filled, not answered"
rank = 41
blocked_by = ["FXL-40"]
labels = []
+++
For each ResendRequest the timeline says what came back (PRD v2.0 AC-081; technical design v2.0 section 28).
Only `src/timeline.js` changes; the page already shows an event's detail.

For each ResendRequest (35=2) that is not a repeat, on session S in direction d:

- **The range.** `begin` is BeginSeqNo (7) and `end` is EndSeqNo (16). When 7 is not a positive integer, or
  16 is not an integer of 0 or more, or 16 is above 0 and below 7, the event's detail is
  `the range asked cannot be read`, the event has no `resend` key and nothing is matched.
- **To the latest.** `end` 0, and `end` 999999 when BeginString is `FIX.4.2`, mean "to the latest". Then
  `to` is the highest number that the other direction of S carried before the request, on a message without
  43=Y, since that direction's last return to 1 before the request; or `begin` when that is lower or there
  is none. Otherwise `to = end`.
- **Answers:** the messages of the other direction of S that stand after the request in the log, up to
  that direction's next return to 1 (a Logon that restarts it, FXL-39), identical copies left out:
  - one with 43=Y, not a SequenceReset, whose number is in `begin..to`: that number was **resent**;
  - a GapFill (35=4, 123=Y), with or without 43=Y, whose number `s` is in `begin..to`, with a positive
    integer 36 above `s`: the numbers `s` to `min(36 - 1, to)` were **gap-filled**.
  A number that is both counts as resent. Each ResendRequest is matched on its own, so one answer can count
  for two requests that ask for the same number.
- **Not answered:** the numbers of `begin..to` that are neither.
- The event gains `resend: { begin, end, to, resent, gapFilled, unanswered }`. The last three are lists of
  runs `[from, to]`, ascending, merged when they touch, and never one item per number: a request for a
  million numbers must cost no more than a request for ten.
- **Detail:** `asked 5 to 12`, or `asked 5 to the latest (12)`; then, each only when it has numbers,
  `resent 5-7, 10`, `gap-filled 8-9`, `not answered 11-12`; the parts are joined by `; `. A run of one
  number is written as that number.

No other event gains `resend`, and no other key of any event changes. A ResendRequest that is a repeat
keeps `detail: null`.

Acceptance criteria
- AC0: A request for 2 to 4 answered by three 43=Y messages numbered 2, 3 and 4 has `resend`
  `{ begin: 2, end: 4, to: 4, resent: [[2, 4]], gapFilled: [], unanswered: [] }` and the detail
  `asked 2 to 4; resent 2-4`.
- AC1: A request for 5 to 12 answered by 43=Y messages 5, 6, 7 and 10 and a GapFill numbered 8 with
  NewSeqNo 10 has the detail `asked 5 to 12; resent 5-7, 10; gap-filled 8-9; not answered 11-12`.
- AC2: A request nobody answers has every number in `unanswered`; a request for one number writes it as
  `asked 3 to 3`.
- AC3: A GapFill fills from its own number to one below its NewSeqNo and never past `to`; one without a
  positive integer NewSeqNo above its number fills nothing.
- AC4: A number that is both resent and gap-filled is in `resent` only.
- AC5: With EndSeqNo 0, when the other direction carried 1, 2 and 7 before the request and 8 and 9 after
  it, `to` is 7 and the detail starts `asked 3 to the latest (7)`; when it carried nothing above
  BeginSeqNo before the request, `to` is BeginSeqNo.
- AC6: 999999 means "to the latest" on FIX.4.2 and is a plain number on FIX.4.4.
- AC7: Each unreadable range above gives `the range asked cannot be read` and no `resend` key.
- AC8: Messages before the request, messages of the request's own direction, and messages of another
  session are not answers.
- AC9: Two requests are each matched on their own, also when they ask for the same numbers, and requests
  of both directions are told apart.
- AC10: Answers stop at the other direction's next Logon that returns its numbers to 1.
- AC11: A ResendRequest that is an identical copy is not matched; a request for 1 to 1000000 with one
  answer returns at once with at most three runs.

Files expected to change: `src/timeline.js` and `test/timeline.test.js`. No existing test is expected to
change; the new cases are added.
