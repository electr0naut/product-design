+++
key = "FXL-52"
title = "EndSeqNo 999999 means to the latest on FIX.4.0 and FIX.4.1 too"
rank = 52
blocked_by = ["FXL-51"]
labels = []
+++
A ResendRequest whose EndSeqNo (16) is 999999 asks for everything up to the latest message on FIX.4.2 and
on the versions before it (PRD v2.0 AC-081 as corrected on 2026-11-30; technical design v2.0 section 28).
FXL-41 built it for FIX.4.2 alone. Only `src/timeline.js` changes.

In the "to the latest" rule of FXL-41, `end` 999999 means "to the latest" when the request's BeginString (8)
is exactly `FIX.4.0`, `FIX.4.1` or `FIX.4.2`. On every other BeginString 999999 stays a plain number.
`end` 0 means "to the latest" on every version, as before. Nothing else of FXL-41 changes.

Acceptance criteria
- AC0: On FIX.4.0 and on FIX.4.1, a request for 2 to 999999 when the other direction had carried up to 6,
  answered by resent 2 and 3, has `to: 6`, `unanswered: [[4, 6]]` and the detail
  `asked 2 to the latest (6); resent 2-3; not answered 4-6`, as it has on FIX.4.2.
- AC1: On FIX.4.3, FIX.4.4, FIX.5.0 and FIXT.1.1 the same request has `to: 999999` and the detail
  `asked 2 to 999999; resent 2-3; not answered 4-999999`.
- AC2: The BeginString is compared whole: `FIX.4.20` and `FIX.4.1 ` (with a space) are not earlier versions.
- AC3: `end` 0 still means "to the latest" on every version.

Files expected to change: `src/timeline.js` and `test/timeline.test.js`. No existing test is expected to
change.
