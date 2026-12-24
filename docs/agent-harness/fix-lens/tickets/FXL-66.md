+++
key = "FXL-66"
title = "A file's later pages in good time; the worker kept until Cancel"
rank = 66
blocked_by = ["FXL-65"]
labels = []
+++
Technical design sections 56 and 57 (AC-109, AC-123). Step 1 was measured in a real browser after FXL-65
landed (500,000 messages, 83 MB, headless Chromium, 4 cores): the first page is on screen in 25 seconds,
but each later page, filter or picked order takes 1.9 to 2.1 seconds, of which the worker takes 1.3 to 1.8.
AC-123 allows 2. The time goes on parts of the view that do not depend on the view: `prepareView` works out
the order groups, a map of every message by number, the set of every message number, the list of every
message entry, the summary figures and the trading summary from the whole log again for every question.
Separately, FXL-65 ends the worker on Close file, on `failed`, and when a file is opened while a page is
still asked. Section 57 keeps it "until the page is closed or Cancel is pressed".

This ticket changes `src/present.js` and `src/main.js` only (and their tests, below).

**Kept parts (`src/present.js`).** What `prepareView(result, view)` works out from the whole result and
that does not depend on `view` is worked out once for a result and kept for the next question about the
same result: the order groups, the messages by number, and, when the view has no filter and no picked
order, the message numbers shown, the message entries that are paged, the summary figures and the trading
summary. Kept data belongs to the result object it was worked out from: a new result (another file, a
session rule, a paste) gets its own, and nothing kept for one result is ever used for another. Nothing is
kept on the result object itself, and nothing kept may keep a result alive that nothing else holds (a
`WeakMap` keyed by the result does both). What a view gives does not change in any way: every view of a
file and of a paste is the same data as today.

**The worker's life (`src/main.js`).** The worker is ended (`terminate()`) only:
1. by Cancel;
2. when a file is opened while another is being read or a session rule is worked;
3. after an `error` event of the worker.

It is not ended by Close file, by a `failed` answer, or by opening a file while another is shown, whether
or not a page of it is still asked. In those cases the page does what it does today (empty state, the note,
the new file's waiting state), the next `open` goes to the same worker, and an answer to a question asked
before is not drawn, as today.

Acceptance criteria
- AC1: For a file of 60,000 messages, the best of three later pages (after the first) is answered in under
  a sixtieth of the time the file took to open, measured on the file work of FXL-64. Today it is about a
  twenty-third.
- AC2: Every view of a file and of a paste is the page it is today, for every control, with session rules
  there and back, and for a second file after a first.
- AC3: Close file: the empty state; the worker is kept; the next file is posted to it.
- AC4: A file opened while another is shown and a page of it is still asked: the worker is kept and gets
  the `open`; the late page is not drawn.
- AC5: `failed` while a page is asked: the empty state and the note; the worker is kept.
- AC6: Cancel, a file opened during reading, and a worker `error` still end the worker; the next file gets a
  new one.
- AC7: Every existing test passes without being changed, except tests of `test/filepage.test.js` that
  expect the worker to be ended by Close file, by `failed` or by a file opened while another is shown; those
  change only as far as needed to expect it kept. No other test is changed or removed.
