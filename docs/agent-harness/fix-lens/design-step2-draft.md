# FIX Lens technical design: step 2 of phase 3 (draft for approval)

Draft, 2026-12-03. Once approved these sections join `technical-design.md` as sections 62 to 67. They build
on sections 52 to 61 (step 1), which are approved.

## 62. Several files as one log (AC-113, AC-115, AC-116, AC-119)

Step 1 reads one file. Step 2 reads a set of files as one log.

- **The set.** Every file chosen or dropped together is one set. Opening files again replaces the set; there
  is no adding to it. The one-file notice of step 1 goes.
- **The same file twice (AC-119).** Two entries with the same name, size and `lastModified` are one file. It
  is read once, and `#file-note` says `<name> was chosen twice; it is read once`. A browser gives no other
  identity for a file, and reading every file twice to compare its bytes is not worth it.
- **The order (AC-113).** Before reading, the worker reads the first piece of each file (decompressed for a
  gzip file, section 64). It frames that piece and takes the first `SendingTime` (52) of a valid message
  that has one. Files are ordered by that time. A file with no time in its first piece comes after the
  files that have one. Ties, and files without a time, are ordered by name, with runs of digits compared as
  numbers (`app.log.2` before `app.log.10`). The worker posts the order it chose with `ready`.
- **Read as one (AC-115).** The files are joined byte for byte, in that order, with nothing added between
  them. The piece reader of section 53 is given the pieces of the first file, then those of the next, and
  so on, without being ended between files. A message cut at the end of one file and finished at the start
  of the next is therefore one message. A line cut at the end of the last file is malformed, as today.
  The step 1 equivalence becomes: for any split of a log into files, the candidates are those of the whole
  log, apart from their places. This is the hidden test of AC-116.
- **The limit** (section 53) counts the whole set: 500,000 messages and 1,073,741,824 bytes, read bytes
  after decompression. The refusal names the figures so far, as today.
- **Places (AC-117).** A message belongs to the file its first byte is in. Its line is counted in that file.
  When the file before did not end with a line break, a message on the file's first line still has line 1
  of its own file. A malformed message of a file is placed as `<file>, line L, column C`. With one file the
  place stays `line L, column C`, so a single file reads exactly as in step 1.
- **Reading a message again.** The core record keeps its file and its offset in that file. A message that
  runs over a file boundary is read again from both files, in two slices.

## 63. The files on the page (AC-113, AC-114, AC-117)

- **The list.** `#file-line` becomes `#files`: one row per file in the order read, with its name, its size,
  its messages and the first and last `SendingTime` found in it (`-` when there is none). With one file the
  row reads as the file line of step 1 does today.
- **Changing the order (AC-114).** Each row has `Earlier` and `Later` buttons (the first row has no
  `Earlier`, the last no `Later`). Pressing one posts `{ type: 'order', order }`, the file indexes in their
  new order. The worker reads the set again in that order, with progress and Cancel as for an open. The
  view starts over, as for a new file. Session rules are dropped, and `#file-note` says
  `Session rules were cleared because the order of the files changed`.
- **Which file a message came from (AC-117).** With more than one file, each card names its file and line
  under its title (`session.2.log, line 18,204`). With one file nothing is added, so step 1 pages and
  pastes do not change.
- **The file filter (AC-117).** With more than one file there is a filter `File` with one choice per file,
  in the order read. It narrows like the other filters (US-009) and combines with them.

## 64. Gzip (AC-118)

- **Recognised** by its first two bytes (1F 8B), whatever the file is called. A capture is still refused
  with the words of step 1.
- **Decompressed in the worker** with the browser's own `DecompressionStream('gzip')`; no library is added.
  The decompressed bytes go into the piece reader as any file's bytes do, and count towards the limit as they
  arrive, so a small file that expands past 1 GiB is refused while it expands.
- **Reading a message again.** A gzip stream cannot be read from the middle. While a gzip file is read, its
  decompressed bytes are also collected, piece by piece, into a `Blob`, and messages of that file are read
  again from the Blob by offset. A browser may keep a large Blob on disk, not in memory. This is measured
  at acceptance with a gzip file of 500,000 messages.
- **A damaged gzip file** (a decompression error, at any point of the file) stops the reading. The page
  shows `<name> is damaged and cannot be read` and a button `Read the other files`, when there are any.
  Pressing it opens the set again without that file. Nothing of the set is shown before that.

## 65. Messages between page and worker (changes)

| Message | Change |
|---|---|
| `open { files }` | takes several files |
| `order { order }` | new: read the set again in this order |
| `ready` | gains `files: [{ name, bytes, messages, first, last }]` in the order read, and `duplicates: [name]` |
| `refused` | gains `damaged: true` and `others: n` for a damaged gzip file |
| `progress` | `bytesRead` and `bytesTotal` cover the set; the step says which file: `Reading session.2.log` |

## 66. Tickets for step 2

| Ticket | What | Depends on |
|---|---|---|
| FXL-67 | The worker reads a set of files as one log: order, joining, duplicates, limit, places, reading again over a boundary (section 62); `ready` with the file list | |
| FXL-68 | Gzip: recognised, decompressed, kept in a Blob for reading again, damaged files refused (section 64) | FXL-67 |
| FXL-69 | The page: several files, the file list with its order buttons, the file filter, the file on each card, the damaged-file button (sections 63 and 65) | FXL-68 |

Hidden tests: generated logs split at generated byte cuts into two to five files, in every order, must give
the results of the whole log (AC-116); gzip files made with Node's `zlib` from the same logs, including
damaged ones; the page parts with the stand-in worker of FXL-65.

## 67. Decisions the PRD left open in step 2

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | What makes two files "the same" (AC-119) | Name, size and `lastModified` | All a browser gives; reading both to compare bytes doubles the work for a rare case |
| 2 | Where the "first time" of a file comes from (AC-113) | The first `SendingTime` in its first piece | Cheap, and a rotated log's first piece always has messages; the technician can reorder |
| 3 | Is anything put between two files | No: they are joined byte for byte | That is what makes a message cut by a rotation one message (AC-115) |
| 4 | Session rules when the order changes | Dropped, with a note | A rule names a pair of sessions found in one order; keeping it across a new order needs a matching rule nobody asked for |
| 5 | Show the file on every card | Only with more than one file | One file then reads exactly as in step 1, and its tests stay |
| 6 | How a gzip file is read again | Its decompressed bytes kept in a `Blob` | A gzip stream has no random access; decompressing from the start for every page would take seconds at the limit |
| 7 | A damaged gzip file | Stop, name it, offer to read the others | AC-118 says the others are read "when the technician confirms" |
