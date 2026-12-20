+++
key = "FXL-96"
title = "Sessions: with equal CompIDs the automatic rule counts breaks by direction"
rank = 96
blocked_by = ["FXL-95"]
labels = []
+++
Approved by the owner on 2026-12-20. Technical design sections 25 and 85. PRD AC-075, AC-203.

**Fault.** When SenderCompID and TargetCompID are equal and there is no Logon, a pair whose two directions are
numbered without a gap is split into one session per SubID.

**Cause.** AC-203 made the CompID rule tell the direction by the whole sender end when the CompIDs are equal.
The count that chooses the rule (`sequenceBreaks`, `src/sessions.js`) still puts both directions into one
stream, so it sees breaks that the composed session would not have.

**The change.** For such a pair, count the CompID reading in the two directions that `composeSessions` uses:
the sender end of the pair's first message, and every other. Unequal CompIDs: unchanged. Tried on a copy:
`FXL-95-96-prototype.patch`, the lines in `src/sessions.js`.

Acceptance criteria (both CompIDs `X`, no Logon, no choice by the user; written as SenderSubID>TargetSubID
and MsgSeqNum)
- AC1: A>B 1, B>A 1, A>C 2, B>A 2: rule `comp`, breaks `{ comp: 0, sub: 0 }`, one session. Today: `sub`, 2
  sessions.
- AC2: A>C 1, B>C 1, D>C 1, A>C 2, B>C 2, D>C 2: rule `sub`, breaks `{ comp: 2, sub: 0 }`, 3 sessions.
- AC3: Every existing test passes; no existing test changes.

Files expected to change: `src/sessions.js`; a new test file.
