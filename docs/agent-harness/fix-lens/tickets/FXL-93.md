+++
key = "FXL-93"
title = "gzip: a member whose output is still queued is not lost at the member boundary"
rank = 93
blocked_by = ["FXL-92"]
labels = []
+++
Approved by the owner on 2026-12-20. Technical design section 83. PRD AC-184 (G8).

**Fault.** A valid gzip file of two members is refused as damaged when the first member expands a lot from few
stored bytes. Seen in Chromium on the release after FXL-92: 3,000 identical heartbeats in each member
(compressed at level 6) is refused; 9,000 short lines followed by one is refused. Varied FIX logs (5:1, up to
20,000 messages in each member) are read.

**Cause (inferred from the behaviour, matches the reviewer's reading of `src/filework.js`, `inflate`).** The
write of the next member's first bytes fails while output of the member before is still queued. The queued
output is dropped, so the count of bytes given does not equal the member's size and the file is called
damaged. The stand-in stream of the tests does not queue output this way, so no test showed it.

**What must hold.** Every member of a valid file is read whole whatever its compression ratio. Damage is still
refused as in AC-184. The 10,000 member limit counts members as today.

**One way that works** (tried on a copy, `FXL-93-prototype.patch`): where the boundary check of today passes,
go on as today. Where it fails on a write that begins `1F 8B`, decompress the member again with a new stream,
from its first stored byte up to that write, and close the writer. A clean close means the member ends there
(the engine has checked CRC and size); pass on only the bytes not passed on before, then start the next
member. A failed close is damage.

**Tests.** Use a stand-in `DecompressionStream` that keeps output queued across writes and drops it when a
write fails, as Chromium does. No existing test changes.

Acceptance criteria
- AC1: With that stand-in, two members of 3,000 identical Heartbeats each are `ready` with 6,000 messages.
- AC2: With that stand-in, a member of 9,000 such messages followed by a member of one is `ready`, 9,001.
- AC3: With that stand-in, a large member cut short, or with a wrong check, followed by a good member is
  refused as damaged, `damaged: true`.
- AC4: Every existing test passes.

Files expected to change: `src/filework.js`; a new test file.

Check by hand before release: AC1 and AC2 with real Chromium, since the stand-in is only a model of it.

Not in this ticket: a truncated EMPTY member followed by a good one is still accepted (no data is lost).
