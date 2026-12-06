+++
key = "FXL-64"
title = "The file work: open, progress, refusals, views, session rules"
rank = 64
blocked_by = ["FXL-62", "FXL-63"]
labels = []
+++
Technical design sections 54, 55 and 57. A file is read and analysed away from the page, in a worker. This
ticket builds everything the worker does, as a module that can be tested without a worker, and the worker
itself as a few lines around it. **The page does not change in this ticket** (`src/main.js`, `index.html`
and `styles.css` are FXL-65), and nothing changes for a pasted log.

**`src/filework.js`** (new; no DOM, no worker globals, no network, no storage)

`createFileWork(post, { now })` gives `{ handle(message) }`.

- `post(message)` is called with each answer. Every answer is plain data that `structuredClone` copies.
- `now` is the clock used for the pace of progress, in milliseconds; it defaults to `performance.now()`.
- `handle(message)` takes one message of the page and returns a promise that ends when that message has
  been answered. It never rejects. Messages are worked one after another in the order they came: a `view`
  handed in while a file is still being read is answered after its `ready`.
- Of a file it uses only `name`, `size` and `slice(start, end).arrayBuffer()`.

Messages of the page:

| Message | Meaning |
|---|---|
| `{ type: "open", files }` | read and analyse the file (exactly one in this step); it replaces any file before it |
| `{ type: "view", view, id }` | answer with what `present` gives for this view |
| `{ type: "rules", sessionRules }` | analyse again with these session rules (as `reanalyse` takes them) |

Answers:

| Answer | When |
|---|---|
| `{ type: "progress", step, bytesRead, bytesTotal, messages }` | see below |
| `{ type: "refused", reason, file, bytes, messages }` | the file is over the limit or is not text; nothing else follows |
| `{ type: "ready", file, bytes, messages }` | the analysis is done; `file` is the name, `bytes` its size, `messages` its candidates |
| `{ type: "presented", id, presented }` | the answer to `view`, with the `id` it was asked with |
| `{ type: "failed", text }` | anything that went wrong: `text` is the message of the error |

There is no `cancel` message: the page cancels by ending the worker (design section 57, FXL-65).

**Opening**

1. The first 65,536 bytes are looked at (one read, `slice(0, 65536)`, or the whole file when it is
   smaller). The file is refused, with `bytes` its size and `messages` 0, and nothing more of it is read:
   - it starts with 1F 8B: reason `<name> is a gzip file. FIX Lens cannot read it yet.`
   - it starts with A1 B2 C3 D4, D4 C3 B2 A1, A1 B2 3C 4D, 4D 3C B2 A1 or 0A 0D 0D 0A:
     reason `<name> is a network capture. FIX Lens cannot read it yet.`
   - otherwise, one of those bytes is zero: reason `<name> is not a text file.`

   The name goes into the reason as it is. A zero byte later in the file does not make it binary.
2. The file is read from its start in pieces of `PIECE_BYTES` (`slice(0, PIECE_BYTES)`, then the next, the
   last one shorter), each pushed into one `createPieceReader()`. Never the whole file at once. Each valid
   candidate becomes a core record (`coreRecord`) and is then let go; each malformed one keeps its error.
3. When the reader refuses (FXL-61), `refused` is posted with the reader's `warning` as `reason` and its
   `bytes` and `messages`, and no further piece is read.
4. `progress` with step `Reading`: once before the first piece (`bytesRead` 0, `messages` 0); after a piece
   that is not the last when at least 100 ms have passed (by `now`) since the last one; once when all is
   read (`bytesRead` equal to `bytesTotal`, `messages` the number of candidates). Then one `progress` each
   for `Sessions` (before the sessions and the timeline are worked out), `Orders` (before the orders are)
   and `Preparing the page`, with the final figures; then `ready`.
5. The analysis is `analyseRecords` of FXL-63. The result keeps core records only.
6. A file without any message is not an error: `ready` with `messages` 0, and its page says
   `No FIX messages found in the file.` where a paste says `No FIX messages found in the pasted text.`

**The place of a malformed message.** For a file the text of the error ends in `at line L, column C`
instead of `at position N`: `Message 5: missing CheckSum (tag 10) at line 5, column 148`. `L` is the line
the message is on, `C` the column of the place in that line, in bytes, from 1. For this `src/pieces.js`
gives each candidate one more value, `column`: the column of its first byte in its line, in bytes, from 1
(lines as `line` counts them). The error keeps `number`, `position` and `rule` as they are.

**A view.** `presented` is what `present(result, view)` gives, and the page drawn from it is the page the
same log gives when pasted, for every view: the same cards with every field, name, meaning, group, link,
finding and note. A core record has no fields, so **the messages of the page shown are read again from the
file**: for each, `slice(offset, offset + length)`, the bytes as text with one character per byte, framed,
each value turned to text with `textOf` (so a value is shown as UTF-8 when its bytes are UTF-8 and as
ISO-8859-1 otherwise, value by value), decoded with its groups as for a paste, and joined with what the
analysis attached to its record. Only the messages on the page are read, not the file and not the messages
of other pages. How `present` is given these messages is yours to choose (for example a third argument,
and a function that names the messages of the page); `present(result, view)` with two arguments stays as
it is. What knows FIX stays in the FIX reader, as today: `filework.js` imports only `./pieces.js`,
`./core.js`, `./analyse.js` and `./present.js`.

**Session rules.** `rules` analyses again from the records the work holds (`reanalyse`), posting `progress`
for `Sessions`, `Orders` and `Preparing the page`, then `ready` as after opening. Views asked after it show
the new sessions; `{}` brings the first analysis back.

**What goes wrong.** An error while a message is worked (the file cannot be read, a `view` or `rules`
before any file is ready or after a refusal, a message of an unknown `type`, more or fewer than one file)
is posted as `failed` with the error's message, and the work takes the next message as usual. An unknown
`type` is named in the text. No error is swallowed in any other way.

**`src/worker.js`** (new): the module worker. It makes one file work that posts with `self.postMessage`,
and sets `self.onmessage` to hand `event.data` to it. Nothing else: at most a dozen lines, importing only
`./filework.js`.

Speed: a file of 20,000 messages is opened in well under 30 seconds and a page of it answered in under 2.

Acceptance criteria
- AC0: Opening a small file posts, in this order, `Reading` (0 bytes), `Reading` (all bytes), `Sessions`,
  `Orders`, `Preparing the page`, `ready`, each with exactly the values named above.
- AC1: For generated logs (orders, fills, replaces, cancels, rejects, repeats, gaps, two sessions,
  malformed lines, noise, findings, groups, custom fields, unsupported versions) and for each of: no view,
  pages of messages and of orders, each filter, the findings filter, orders picked with and without
  `orderMessage`, an order that is not there: the page drawn with `draw` from the `presented` of the file
  is the page `render` draws for the same text pasted (markup, chosen options, checked boxes, disabled
  buttons), apart from the place in the text of a malformed message.
- AC2: The same for UTF-8 text outside ASCII; and a message with one UTF-8 value and one single-byte value
  shows both as text, with BodyLength and CheckSum checked on the bytes.
- AC3: The place of a malformed message as line and column in bytes, with CR LF, CR and LF line ends and
  with text before the message on its line; no `at position` for a file. `column` of every candidate of
  `createPieceReader` is right at any piece size.
- AC4: The reads of a file of two pieces and a bit are exactly: the first look, then each piece once in
  order. A view reads the bytes of the messages on its page and no more than 4,096 bytes beyond them.
- AC5: Progress while reading is paced by `now` as described; `bytesRead` only grows.
- AC6: Each kind of file that is not text is refused with its exact reason after one read; a zero byte
  after the first 65,536 bytes is read as text.
- AC7: A file of 900,000 messages is refused with the reader's words and figures, and the piece after the
  one that passed 500,000 is never read. A file of 1,073,741,834 bytes is refused when its last piece is
  read.
- AC8: `rules` posts its three steps and `ready`; the views after it are those of `reanalyse` on the pasted
  log; `{}` brings the first page back.
- AC9: Failures as described: each is one `failed`, `handle` still resolves, and a file opened after it is
  read and shown. A file that fails while a page is read again gives `failed`, not `presented`. After a
  refused file a `view` gives `failed`.
- AC10: Messages handed in without waiting are answered in order. A second file replaces the first.
- AC11: Every answer survives `structuredClone` unchanged, and `presented` for page 1 of 8,000 messages is
  no more than a tenth larger than for 400.
- AC12: `src/worker.js` as described; neither it nor `filework.js`, `pieces.js` or `core.js` contains
  `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `importScripts` or any storage.
- AC13: The speeds above. Every existing test passes without being changed, except the import checks of `test/static-checks.test.js`, which
  change only as far as needed to name `filework.js` and `worker.js` and what this ticket lets them and
  `present.js`, `analyse.js` and `readers/fix.js` import; no check is removed, and none is loosened for
  any other module.

Files expected to change: `src/filework.js` (new), `src/worker.js` (new), `src/pieces.js` (`column`),
`src/present.js`, `src/analyse.js`, `src/readers/fix.js`, and their tests (`test/filework.test.js` new).
Not `src/main.js`, `src/render.js`, `index.html` or `styles.css`.
