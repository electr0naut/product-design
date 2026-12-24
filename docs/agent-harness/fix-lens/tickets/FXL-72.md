+++
key = "FXL-72"
title = "Search a log opened from files"
rank = 72
blocked_by = ["FXL-71"]
labels = []
+++
Technical design section 68, the file path, and section 57 (messages between page and worker). PRD AC-120 and
AC-123.

The worker keeps no message text (section 55). For a `text` or `field` search it reads the log again a piece
at a time, from the files or the gzip Blobs of section 64. It tests each valid message in its own bytes, with
the query encoded as UTF-8 and ASCII letters compared without case for `text`. A `number` search reads
nothing. The numbers found are kept for the latest query only, so a page change, another filter or a picked
order with the same search reads nothing again. While it reads, the worker posts
`progress { step: 'Searching', bytesRead, bytesTotal, messages }` at most every 100 ms. The page shows that in
its progress line, with no Cancel button. A `view` with another search that arrives during a search ends the
older search between two pieces; only the latest `view` is answered.

A message that runs over the boundary of two files is tested on its whole text.

Acceptance criteria
- AC1: For a log opened as one file, two files, or a gzip file, each kind of search gives the same messages
  as the same log pasted.
- AC2: A message cut over two files is found by text that crosses the cut.
- AC3: After a search, a page change and another filter with the same search do not search the files again:
  only the bytes of the cards shown are read. Removing the search does not search either.
- AC4: Two searches sent one after the other, the second before the first ends, are answered once, for the
  second, with its results.
- AC5: `progress` with step `Searching` is posted while a search reads, and the page shows it without a
  Cancel button.
- AC6: The worker and the file work still make no request and keep nothing in storage (the existing checks).
- AC7: Every existing test passes unchanged.

Files expected to change: `src/filework.js`, `src/present.js` if the file context needs it, `src/main.js`,
`src/render.js` for the progress line, and tests.
