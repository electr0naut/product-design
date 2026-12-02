# FIX Lens technical design, phase 3 step 1 (opening files): DRAFT, not approved

**Status:** draft by the reviewing session, 2026-12-02, for Ubay Gonzalez. Sections 52 to 61 below are for
PRD v3.0 step 1 (US-020: AC-106 to AC-112). When approved they are appended to `technical-design.md`. Nothing
here is ticketed. Steps 2 to 8 get their own sections later, each before its tickets.

## 52. What changes inside the page (v3.0, step 1)

Today the page turns one pasted string into one result object that holds every field of every message, and
draws from it. That stops at about 500,000 messages for memory alone (PRD v3.0, the first measurement). For
files the page works in four parts:

| Part | Where it runs | What it holds |
|---|---|---|
| **Pieces** (section 53) | worker | nothing: it reads the file a piece at a time and hands on framed messages |
| **Core records** (section 55) | worker | for each message, the fields the analysis reads, its findings, where it is in the file |
| **The analysis** | worker | sessions, timeline, orders, summary: the modules of v2.0, unchanged in what they compute |
| **The view** (section 56) | worker computes, page draws | only what is on screen: one page of messages, one page of each list |

A message that is shown is read again from the file and decoded in full, so nothing the technician sees is
less than today. A paste keeps the present path, on the page, untouched (section 61, decision 6).

## 53. Reading in pieces (AC-108, AC-109, AC-115 prepared)

New module `src/pieces.js`, no DOM, no file access: it is given bytes and gives candidates.

- **A piece** is up to 4,194,304 bytes. The reader keeps a **window**: the bytes left over from the piece
  before, followed by the new piece.
- **The cut.** Framing in v2.0 never carries a message over a line break (`scanCandidate` stops at one). So
  the window is cut after its last line feed (0x0A); when it has none, after its last carriage return (0x0D)
  that is not its last byte. Everything before the cut is framed now with `splitMessages`; everything after
  it stays in the window. A window with no line break at all grows by the next piece. At the end of the
  input the whole window is framed.
- **Equivalence.** For any input and any piece size from 1 byte up, the candidates (fields, order and
  validity) are the same as `splitMessages` and `checkMessage` give on the whole input. This is the hidden
  test of this module (generated inputs, generated cuts) and the base of AC-116 and AC-154 later.
- **Numbers.** Message numbers run over the whole input, from 1.
- **Places.** Each candidate carries the byte offset of its first byte, its length in bytes, and its line
  (lines counted by LF, CR LF or CR, from 1).
- **The limit.** The count of candidates and of bytes is kept as pieces arrive. Passing 500,000 candidates
  or 1,073,741,824 bytes stops the reading at once, with the measured figures so far and the words of
  AC-016 and AC-017; nothing is shown (AC-018, AC-108).
- **Data fields with line breaks inside them** are not read correctly by this rule. They are not today
  either; step 4 (US-023) changes the cut rule together with the framing.

## 54. Bytes and characters (AC-111)

- A file is read as bytes. Each window is turned into a string with one character per byte (ISO-8859-1), so
  an offset in the string is an offset in bytes, and BodyLength and CheckSum are checked on the bytes
  themselves. `checkMessage` gets an option `bytes: true`: it counts one per character and does not try the
  UTF-8 count first.
- **What is shown.** A value is shown as UTF-8 when its bytes are valid UTF-8, and otherwise as ISO-8859-1.
  The choice is made per value, when the message is decoded for the screen.
- A paste is unchanged: it is text, counted as UTF-8 first and as single bytes second (TR-002, v1.4).
- **Positions in error messages (AC-012) for a file** are given as `line L, column C` (column in bytes, from
  1), not as a character position: a position of 734,201,113 helps nobody. The message keeps its form
  otherwise: `Message 5: missing CheckSum (tag 10) at line 5, column 148`.

## 55. Core records

New module `src/core.js`. For each valid message the worker keeps one record:

- its number, byte offset, byte length, line, and (from step 2) its file;
- `beginString`, `supported`, and the label of the card (`Message N: <type>`);
- the first value of each tag in the **kept set**: 1, 6, 7, 8, 11, 14, 16, 17, 19, 20, 31, 32, 34, 35, 36,
  37, 38, 39, 40, 41, 43, 44, 45, 49, 50, 52, 54, 55, 56, 57, 58, 59, 60, 103, 108, 112, 122, 123, 141, 142,
  143, 150, 151, 371, 372, 373, 380, 790. These are the tags `sessions.js`, `timeline.js`, `facts.js`,
  `execution.js` and the order modules read today, with 60 and 122 for step 6. A module that comes to need
  another tag adds it here; a test fails when a module reads a tag outside the set;
- its findings from `validate` (most messages have none and share one empty list);
- its **identity**, used to recognise a repeat (section 27): today the JSON text of all its fields. The
  record keeps a 128-bit digest of the same text instead (two independent 64-bit FNV-1a sums, as a
  32-character string). `fieldIdentity` returns the digest when a record has one. Two different messages
  with the same digest would be taken for repeats; at 500,000 messages the chance is below 1 in 10^27.

What is **not** kept: the other fields, the names and meanings of fields, the groups. `decode`, `readGroups`
and `validate` still run on every message while it is read, because findings and the summary's counts need
them; their output for a message is dropped once its record is made.

Malformed candidates keep their error (number, place, rule, text) as today.

**The analysis on core records.** `sessions`, `buildTimeline`, `describeSessions`, `facts`, `orderGroups`,
`orderBook` and the summary read a message through one small function, `valueOf(message, tag)`, which
answers from the record's kept values or, for a message of the paste path, from its fields as today. What
they compute does not change, and the hidden tests of v2.0 keep passing unchanged. A new hidden test runs
every log of the ground truth through both paths and compares sessions, timeline, orders, summary, findings
and filters value for value.

**Reading a message again.** To show a message the worker reads its bytes from the file by offset and
length, frames and decodes them (`decode`, `readGroups`, `validate`), and adds what the analysis attached to
its number (session, direction, repeats, order notes, links, order findings). The card is the same as the
paste path gives for the same message.

## 56. The view

Today `render(result, view, handlers)` filters, pages and draws from the whole result. It is split:

- `present(result, view)` in a new module `src/present.js`, no DOM: returns exactly what is to be drawn: the
  summary strip, the sessions panel, the page line, the timeline rows and the cards of the current page, the
  current page of the order list, the selected order's story, the trading summary, the filter choices, the
  warnings. It is plain data that can be copied to another thread.
- `render(presented, handlers)` draws that and nothing else. It makes the same elements, classes and text as
  today; the hidden page tests do not change.
- On the paste path `present` runs on the page. On the file path it runs in the worker, which reads the
  page's messages again (section 55) before answering.

This split is a ticket of its own, with no change in behaviour, before anything of the worker is built.

## 57. The worker (AC-107, AC-109, AC-110, AC-112)

One module worker, `src/worker.js`, started by the page when the first file is opened and kept until the page
is closed or Cancel is pressed. The Content Security Policy stays `default-src 'self'`, which already allows
a worker of the page's own origin; the build check of AC-023 is extended to fail on a worker from any other
address, on `importScripts`, and on `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` and `sendBeacon`
anywhere in `src/`.

Messages, page to worker:

| Message | Meaning |
|---|---|
| `open { files }` | read and analyse these `File` objects (step 1: exactly one) |
| `view { view, id }` | answer with `present` for this view |
| `rules { sessionRules }` | apply a session rule (AC-075) and analyse again from the core records |
| `cancel` | stop |

Worker to page:

| Message | Meaning |
|---|---|
| `progress { step, bytesRead, bytesTotal, messages }` | at most every 100 ms; `step` is one of `Reading`, `Sessions`, `Orders`, `Preparing the page` |
| `refused { reason, file, bytes, messages }` | over the limit (section 53), or not text (below) |
| `ready` | analysis done; the page asks for the first view |
| `presented { id, presented }` | the answer to `view`; an answer whose `id` is not the latest asked is dropped |
| `failed { text }` | an error the worker did not expect, shown as it is; the page returns to its empty state |

- **Cancel (AC-109)** ends the worker with `terminate()` and starts a fresh one at the next file. That frees
  everything at once and cannot hang; the page is back in its empty state in the same turn.
- **Staying responsive (AC-110).** All reading and analysis are in the worker. The page only draws one
  presented view at a time. Measured: the longest gap between two frames of the page while 500,000 messages
  were analysed was 38 ms (section 59).
- **Not text (AC-112).** Before reading, the first 65,536 bytes are looked at. A file that starts with the
  gzip mark (1F 8B) or a capture mark (pcap, pcapng) is refused with `<name> is a gzip file` or `<name> is a
  network capture`, and `FIX Lens cannot read it yet` until steps 2 and 8 are built. Any other file with a
  zero byte in those bytes is refused with `<name> is not a text file`. Nothing of the file is shown.
- **Nothing leaves (AC-107).** The worker has no network call and writes to no storage. The privacy check of
  AC-098 is run again with a file opened, in a real browser, with the worker's requests recorded too.
- **A session rule** runs the sessions and orders passes again from the core records (about 15 s at the
  limit), with progress, and can be cancelled like the first analysis.

## 58. The page (AC-106, AC-109)

- Above the textarea: a button `Open a log file` (a file input) and the line `or drop a file anywhere on
  this page`. While a file is dragged over the page the whole page shows a dashed frame.
- When a file is opened the textarea is emptied and disabled, and a line under the button names the file,
  its size and, once known, its messages: `session.log, 95.9 MB, 500,000 messages`. A button `Close file`
  returns the page to its empty state and enables the textarea.
- While the worker reads: a progress bar with the step and the figures (`Reading: 41.2 MB of 95.9 MB,
  224,000 messages`) and a `Cancel` button. The results of an earlier log are cleared when reading starts.
- More than one file chosen or dropped in step 1: `FIX Lens reads one file at a time for now`, and nothing
  is read. Step 2 replaces this with the file list.
- The line that names the reader (AC-102) and everything under it are as today.
- File names are shown as text nodes only (TR-006). A file name is never used as a class, an id or a URL.

## 59. Measurement (PRD v3.0, delivery step 0)

A scratch prototype of sections 53 and 55 (kept fields only, the v2.0 modules otherwise unchanged), a
generated log of 500,000 messages (95.9 MB: orders, each with its acknowledgement and fill), headless Chromium,
4 cores, 2026-12-02:

| | in a worker | on the page itself |
|---|---:|---:|
| reading, framing, validating | 37.9 s | 39.5 s |
| sessions and timeline | 10.3 s | 9.6 s |
| orders | 4.9 s | 4.7 s |
| **total** | **53.1 s** | 53.8 s |
| longest gap between two frames of the page | 38 ms | (blocked) |
| memory in use at the end | not readable in a worker | 1,844 MB of a limit of 4,192 MB |

- AC-123's 60 seconds holds, narrowly, and AC-110's 200 ms holds with room.
- The prototype also kept a second copy of the kept fields that the design does not, so memory in the build
  should be lower. Other browsers are not measured.
- Not measured: `present` for one page at this size (AC-123's 2 seconds), a log with many findings, and logs
  with long messages. They are measured at acceptance of step 1 and of step 3.
- If acceptance shows more than 60 seconds on the reference machine, the first remedy is to frame and
  validate the pieces on several workers (that part is 70 % of the time and each piece is independent). It
  is not built in step 1.

## 60. Tickets for step 1

| Ticket | What | Depends on |
|---|---|---|
| FXL-61 | `src/pieces.js`: reading in pieces with the cut rule, numbers, places and the limit (section 53); `checkMessage` with `bytes: true` (section 54) | |
| FXL-62 | `src/present.js`: the view split from the drawing, no change in behaviour (section 56) | |
| FXL-63 | `src/core.js`: core records, the digest identity, `valueOf` in the analysis modules; both paths give the same results (section 55) | FXL-61 |
| FXL-64 | `src/worker.js`: open, progress, refusals, view, rules, cancel; a shown message read again from the file; values shown as UTF-8 or ISO-8859-1; error places as line and column (sections 54, 55, 57) | FXL-62, FXL-63 |
| FXL-65 | The page: open and drop, the file line, progress and Cancel, one file at a time; the privacy and build checks extended (sections 57, 58) | FXL-64 |

Hidden acceptance tests are written for each before it is loaded. FXL-61 and FXL-62 can be reviewed
independently, but the queue runs them one at a time as always.

## 61. Decisions the PRD left open in step 1

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | The place of an error in a file | Line and column, in bytes (section 54) | AC-012 says "character position in the pasted log"; in a file of hundreds of megabytes a line is what a technician can go to |
| 2 | Which characters a value is shown in | UTF-8 when its bytes are valid UTF-8, otherwise ISO-8859-1 (section 54) | The file does not say, and both occur. Lengths and checksums are on bytes either way |
| 3 | What counts as "not text" | A zero byte in the first 65,536 bytes; gzip and captures named as such (section 57) | Cheap, and wrong only for files nobody would call a log |
| 4 | More than one file in step 1 | Refused with a message until step 2 | Several files bring ordering and joins (US-021); half of it now would be thrown away |
| 5 | Repeats recognised by a digest, not by the full text | Yes (section 55) | The full text of every message is the memory the redesign exists to save |
| 6 | Does a paste go through the worker too? | No | A paste is at most 10,000 messages and takes a second. Its path and its 60 tickets of tests stay untouched (PRD risk 12) |
| 7 | Several workers for reading | Not in step 1; only if acceptance misses 60 seconds (section 59) | One worker measured 53 s. More workers add a merge step that has to be exact |
