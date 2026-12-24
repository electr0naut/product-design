+++
key = "FXL-94"
title = "Reading files: a very long kept value does not crash the reader"
rank = 94
blocked_by = ["FXL-93"]
labels = []
+++
Approved by the owner on 2026-12-20. Technical design section 83. Availability fault found by the DeepSeek re-check.

**Fault.** A gzip file of 150 KB holding one message whose Text (58) is 150 MB gets no answer in Chromium
(waited 55 s). 120 MB is read in 5 s. In Node the same code ends with `invalid array length`.

**Cause (confirmed by removing it).** `coreRecord` in `src/core.js` copies each kept value longer than 12
characters with `text.split('').join('')`, which builds an array of one entry per character. It fails past the
engine's array limit (about 134 million) and doubles the memory below it. With the copy removed, Chromium
reads 150 MB in 6 s and 250 MB in 10 s.

**The change.** Copy only values of at most 1,048,576 characters; keep a longer value as it is. The copy is
there so that a short kept value does not hold the reader's whole piece in memory. A value longer than 1 MiB
holds at most a few times its own size, so it needs no copy. Tried on a copy of the code:
`FXL-94-prototype.patch`, one line.

No size limit on values is added: with the copy gone, the line limit of 256 MiB bounds the work, and the read
runs in the worker, where Cancel ends it.

Acceptance criteria
- AC1: A gzip file of one valid message with a Text of 140,000,000 characters is read (`ready`, one message),
  and a view of it is `presented`. Today's code fails this in Node.
- AC2: A kept value of 1,048,576 characters and one of 1,048,577 are both read and shown as today.
- AC3: Every existing test passes; no existing test changes.

Files expected to change: `src/core.js`; a new test file. AC1 takes about 20 s and 1.3 GB, so give it a
longer timeout and run it once.

Check by hand before release: AC1 in real Chromium, with 250,000,000 characters.
