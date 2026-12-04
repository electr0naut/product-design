+++
key = "FXL-67"
title = "The file worker reads several files as one log"
rank = 67
blocked_by = ["FXL-66"]
labels = []
+++
Technical design sections 62, 63 (the `order` message) and 65 (AC-113, AC-114, AC-115, AC-116, AC-119),
worker side only. Today `open { files }` reads `files[0]`. After this ticket it reads every file it is
given as one log. The page (the file list, its order buttons, the file filter, the file on each card) is
FXL-69; gzip is FXL-68 and stays refused here with the words of step 1.

This ticket changes `src/filework.js` (and `src/core.js` or `src/analyse.js` only if a record must carry
its file), and their tests, below.

**The set.** Every `open` is a new set that replaces the one before. Two entries with the same `name`,
`size` and `lastModified` are one file: it is read once, and its name is listed once in `duplicates`, in
the order first found. Each file of the set is looked at as today (its first 65,536 bytes); a file that is
not text refuses the whole set with the `refused` message of step 1, naming that file and its size.

**The order.** With more than one file, before reading, the worker reads the first piece (`PIECE_BYTES`)
of each file, frames it, and takes the `SendingTime` (52) of the first valid message that has one, as an
instant (`YYYYMMDD-HH:MM:SS` with optional `.sss`, UTC, the rule of the timeline). A value that is not
such an instant is passed over. Files are ordered by that instant; files without one come after those with
one. Ties, and files without one, are ordered by name with runs of digits compared as numbers
(`app.log.2` before `app.log.10`). The order does not depend on the order the files were given in.

**Read as one.** The files are joined byte for byte in that order, with nothing between them. One piece
reader is given the pieces of each file in turn and is not ended between files, so a message cut by the
end of one file and finished in the next is one message. Everything shown (every view, with and without
session rules) is exactly what the one file made by joining the files in that order shows, apart from the
places of malformed messages below. The limit counts the whole set: more than 500,000 messages or
1,073,741,824 bytes refuses the set as soon as it is passed, as today, with the figures so far and `file`
set to the set's name.

**Places.** A message belongs to the file its first byte is in, and its line and column are counted in
that file: a message on a file's first line is on line 1 of that file, even when the file before did not
end with a line break. With more than one file a malformed message is placed as
`<file name>, line L, column C` (for example `CheckSum mismatch at b.log, line 3, column 61`). With one
file the text is exactly as in step 1.

**Reading again.** A message that runs over the end of a file is read again from both files, one slice
of each.

**Messages (section 65).**
- `ready` is `{ type, file, bytes, messages, files, duplicates }`. `file` is the file's name with one file
  and `<n> files` with more (n counts files read, not duplicates). `bytes` and `messages` cover the set.
  `files` is `[{ name, bytes, messages, first, last }]` in the order read: `messages` counts the message
  candidates whose first byte is in that file (they add up to `messages`), and `first` and `last` are the
  first and the last `SendingTime` value, as written, of the file's valid messages in reading order, or
  `null` when it has none. `duplicates` is `[]` when there are none. With one file `files` has one entry.
- `progress`: `bytesRead` and `bytesTotal` cover the set. With one file the steps are those of step 1.
  With more than one, each reading step is `Reading <name>` of the file being read: the first is
  `Reading <first file>` with `bytesRead` 0, the first step of each later file is posted with the bytes of
  the files before it, and the last reading step has every byte and every message; then `Sessions`,
  `Orders` and `Preparing the page` as today.
- `rules` works on the set as it does on one file, and the `ready` it posts has the same `files`.
- `order { order }` (new): `order` lists the indexes of the files of the last `ready.files` in a new
  order. The worker reads the same files again in exactly that order (the time rule is not applied), with
  progress as for an open, and posts `ready` with `files` in that order. Session rules are dropped: the
  set is analysed with none. Anything that is not such a list (wrong length, an index repeated, missing or
  not an integer), or an `order` before any set is ready, is answered with `failed`.

Acceptance criteria
- AC1: A log cut at any bytes into two to five files, given in any order, shows in every view what the
  one file joined in the order announced in `ready.files` shows, apart from the places of malformed
  messages; with session rules too.
- AC2: The order is the rule above, whatever order the files were given in.
- AC2b: `order` reads the set again in the order given, drops session rules, and refuses what is not an
  order of the files.
- AC3: A message cut by the end of a file is one message, and its card is read again from both files.
- AC4: Malformed messages are placed in their own file, with its name when there is more than one file.
- AC5: The same file chosen twice is read once and named in `duplicates`.
- AC6: `ready` and `progress` are as above; with one file they are as in step 1, with `files` and
  `duplicates` added.
- AC7: The limits count the whole set; a file of the set that is not text refuses the set by its name.
- AC8: Every existing test passes without being changed, except tests that compare a whole `ready`
  message exactly, which change only as far as needed to accept the new `files` and `duplicates` keys, and
  tests that expect `open` with more than one file to be answered with `failed`, which change only as far
  as needed to expect the set read. No other test is changed or removed.
