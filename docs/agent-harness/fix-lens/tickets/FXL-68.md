+++
key = "FXL-68"
title = "The file worker reads gzip files"
rank = 68
blocked_by = ["FXL-67"]
labels = []
+++
Technical design sections 62, 64 and 65 (AC-118), worker side only. Today a file that starts with 1F 8B is
refused as `<name> is a gzip file. FIX Lens cannot read it yet.` After this ticket the worker reads it as
the log it holds, alone or in a set with other files. The page's button for a damaged file is FXL-69.

This ticket changes `src/filework.js` only (and its tests, below). No library is added.

**Recognised** by its first two bytes, 1F 8B, whatever the file is called. A file that does not start with
them is read as today, whatever it is called. A network capture is still refused in the words of step 1.

**Decompressed in the worker** with the browser's own `DecompressionStream('gzip')`, fed with the file's
pieces read through `slice` as today. What it holds is looked at as any file's first 65,536 bytes are (a
zero byte or a capture start refuses it, by the gzip file's name and size), is ordered in a set by the
first `SendingTime` of its decompressed first piece (section 62), and is given to the piece reader as any
file's bytes are. The limits count decompressed bytes as they arrive, so a small file that expands past
1,073,741,824 bytes, or past 500,000 messages, is refused while it expands, with the figures so far.

**Reading again.** While a gzip file is read, its decompressed bytes are also kept, a piece at a time, in a
`Blob`. A page's messages from that file are read again from the Blob by offset; the gzip file itself is
not read again after the set is ready. A message that runs from a gzip file into the next file is read
again from both, as in FXL-67.

**Sizes.** `bytes` in `ready`, in each entry of `ready.files`, and `bytesRead` and `bytesTotal` in
`progress`, count a gzip file by its size as stored: the bar moves with the file as read. A refusal for the
limit gives the log's bytes as today, which for a gzip file are decompressed bytes.

**A damaged gzip file.** Any error of the decompression (a bad header, damaged data, a wrong check value,
a file cut short), found at any point, stops the reading. Nothing of the set is ready, and the last message
posted is
`{ type: 'refused', reason: '<name> is damaged and cannot be read', file: '<name>', bytes: <its size>, messages: 0, damaged: true, others: <n> }`,
where `others` is the number of other files in the set (after duplicates are removed). A later `view`
fails as it does after any refusal. An error reading the file itself (`slice` failing) is still posted as
`failed` with its text, as today.

Acceptance criteria
- AC1: A gzip file, alone, shows in every view what the log it holds shows; `ready.file` is its name.
- AC2: Gzip is known by its first two bytes, not by its name.
- AC3: In a set with plain files, gzip files are ordered by their decompressed first piece, and the set
  shows what the decompressed files joined in that order show, including a message cut between a gzip file
  and the next, and malformed messages placed in their own file.
- AC4: The pages of a gzip file are read again from the kept bytes; the file is not read again.
- AC5: `ready` and `progress` count a gzip file by its size as stored.
- AC6: A damaged gzip file (damaged at its start, in its middle, in its check value, or cut short), alone or
  in a set, is refused as above, with `others` counting the other files; the others can then be opened.
- AC7: The limits count decompressed bytes and messages, and refuse while the file expands.
- AC8: Every existing test passes without being changed, except tests that expect a gzip file to be
  refused as `cannot read it yet`, which change only as far as needed for the new behaviour. No other test
  is changed or removed.
