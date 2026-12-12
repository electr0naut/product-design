+++
key = "FXL-65"
title = "Files on the page: open, drop, progress, Cancel, Close"
rank = 65
blocked_by = ["FXL-64"]
labels = []
+++
Technical design sections 57 and 58 (AC-106, AC-107, AC-109). The page takes one log file, by a file
chooser or by a drop, hands it to the worker of FXL-64 and draws what the worker presents. **Pasting works
as before**, and everything under the line that names the reader is drawn by the same `draw` as today: a
file shows the page the same log shows when pasted, for every control.

This ticket changes `index.html`, `styles.css` and `src/main.js` only (and the source check, below). The
worker, `filework.js`, `present.js` and `render.js` do not change.

**The page (`index.html`)**, inside `.input-panel`, above the label of the textarea, in this order:

| Element | What |
|---|---|
| `button#open-button` (`type="button"`) | text `Open a log file`; a click opens the file chooser (`#file-input.click()`) |
| `input#file-input` (`type="file"`, `multiple`, hidden) | the chooser itself |
| the text `or drop a file anywhere on this page` | beside the button |
| `#file-line` (hidden at first) | names the open file; holds `button#close-button`, text `Close file` |
| `#progress` (hidden at first) | holds `#progress-bar` with twenty `.segment` elements, `#progress-text` and `button#cancel-button`, text `Cancel` |
| `#file-note` (hidden at first) | one line for a refusal, a failure or the one-file notice |

No inline style or script, as today. The Content Security Policy line does not change: `default-src 'self'`
already lets the page's own worker run.

**Opening a file.** A `change` of `#file-input` or a drop with exactly one file:

1. If a worker is still reading or working a session rule, it is ended (`terminate()`).
2. The textarea is emptied and disabled, `Decode` is disabled, the results of an earlier log (pasted or a
   file) are cleared at once, `#file-note` is hidden, and the view starts over (no order picked, no
   filters, page 1, no session rules).
3. `#file-line` shows `<name>, <size>`, with `Close file` hidden while the file is read. `#progress` is
   shown with `Cancel`.
4. The worker is made, if there is none, exactly as
   `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`, and is posted
   `{ type: 'open', files: [file] }` with the `File` as it came. The page reads nothing of a file but its
   `name` and `size`.

No file (the chooser closed without a choice) does nothing. More than one file, chosen or dropped: nothing
is read, nothing else on the page changes, and `#file-note` says `FIX Lens reads one file at a time for now`.

**Sizes and counts.** A size is `0 bytes`, `1 byte`, `1023 bytes` under 1,024 bytes; then `2.1 KB`
(bytes / 1,024, one decimal) under 1,048,576; then `95.9 MB` (bytes / 1,048,576, one decimal). A count has
thousands separators and its noun: `0 messages`, `1 message`, `224,000 messages`.

**Answers of the worker**

- `progress`: `#progress` is shown; `#progress-text` is `<step>: <bytesRead> of <bytesTotal>, <messages>`,
  for example `Reading: 41.2 MB of 95.9 MB, 224,000 messages`; of the twenty segments of the bar the
  first `floor(20 * bytesRead / bytesTotal)` have the class `done` and no other has (all twenty when the
  total is 0). The source check bans `.style` and `.value =`, and that stays: the bar is drawn by class.
- `ready`: `#file-line` becomes `<file>, <size of bytes>, <messages>` (`session.log, 95.9 MB, 500,000
  messages`) from the values of the answer, `Close file` is shown, `#progress` is hidden, and the page asks
  for its view: `{ type: 'view', view, id }`. The view is the one `render` takes today (a copy, so that a
  later change of the page's state does not change what was asked) and `id` is different for every
  question.
- `presented`: drawn with `draw(presented, handlers)` when its `id` is the id of the latest question and
  a file is open; any other is dropped without a trace.
- `refused`: the page returns to its empty state and `#file-note` shows `reason`. The worker is kept.
- `failed`, and an `error` event of the worker: the page returns to its empty state and `#file-note` shows
  the text (`text`, or the message of the event). After an `error` event the worker is ended and the next
  file gets a new one.

**The empty state** is the page as it is before any log: `#file-line` and `#progress` hidden, the textarea
empty and enabled, `Decode` enabled, no results, the file chooser reset so that the same file can be chosen
again.

**Controls on a file.** Every control that today calls `render` (pages of messages and of orders, filters,
the findings box, picking an order or a session, clearing) changes the view as today and, when a file is
open, asks the worker for it instead; the page keeps showing what it shows until the answer is drawn. Where
a paste brings the results into view after a change of page, a file does so after the answer is drawn.
Switching a session rule posts `{ type: 'rules', sessionRules }`, shows `#progress` with `Cancel` again,
and on the `ready` that follows asks for the first page with no order picked, as a paste does after
`reanalyse`. The session rules of one file are not carried to the next.

**Cancel** (while reading or while a session rule is worked) ends the worker with `terminate()` and puts
the page in its empty state in the same turn; the next file gets a new worker. **Close file** puts the page
in its empty state; whatever the worker still answers for the closed file is not shown, and the next file
is read as usual.

**Dropping.** While something that carries files is dragged over the page (`dataTransfer.types` includes
`Files`), `dragover` is cancelled (`preventDefault`) and `body` has the class `dragging`, which
`styles.css` draws as a dashed frame round the whole page. The class goes when the drag leaves the page
(`dragleave` with no `relatedTarget`) and on `drop`. A `drop` that carries files is cancelled and its files
are opened as above. A drag of anything else (text, a link) is left to the browser: no class, nothing
cancelled, nothing opened.

**Names.** A file name, a reason and an error text are shown as text only (`textContent`), never as markup,
a class, an id or a URL.

**The source check (AC-023, AC-107).** `tools/audit-source.mjs` bans `Worker(` today. It now allows exactly
one thing: the construction above, once, in `src/main.js`. Any other worker (another address, a second
one, `SharedWorker`, a service worker) and `importScripts` still fail it, in every file of `src/`, and so
do `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `FileReader`, `createObjectURL` and
every storage, as today where they are already banned. Add tests of the check for each.

Acceptance criteria
- AC0: The elements above exist with their ids, texts and order; before any file there is no worker.
- AC1: Choosing a file makes one worker with the address `./worker.js` beside `main.js` and
  `{ type: 'module' }`, posts `open` with the same file object, and puts the page in the waiting state
  described (paste emptied and disabled, earlier results gone, file named with its size, progress, Cancel).
- AC2: Progress text and bar for 0 bytes, 1 byte, KB, MB, one message, thousands, and every step.
- AC3: `ready` and `presented` as described; an answer with another id draws nothing.
- AC4: With the real file work of FXL-64 behind the worker: for a log of 750 messages and 250 orders, after each of next
  page, last page, a filter, next page again, picking an order, following an order link, leaving the order,
  clearing filters, the orders pager, picking and unpicking a session and first page, the results
  (`#summary`, `#timeline`, `#decode`, chosen options) are those of the same log pasted and taken through
  the same clicks. One worker and one `open` for all of it. The results are brought into view as often as
  for the paste.
- AC5: Two questions asked before the first is answered: only the answer to the second is drawn.
- AC6: A session rule on a file: `rules` is posted with the rule, progress and Cancel show, the first page
  is asked again, and the page is that of the paste with the same rule, there and back.
- AC7: Cancel while reading and while a rule is worked: worker ended, empty state at once, paste works,
  the next file gets a new worker.
- AC8: Close file: empty state; a late answer for the closed file draws nothing; paste works; the next file
  is read and shown.
- AC9: A file opened while another is read ends that worker; a file opened while another is shown clears
  the results at once and starts the view over.
- AC10: `refused`, `failed` and a worker `error` as described, texts shown as they are; a name or reason
  with markup in it is shown as text and makes no element.
- AC11: Two files chosen, three dropped: the one-file notice, nothing posted. No file: nothing.
- AC12: Dragging and dropping as described, for files and for text; the theme switch does not touch the
  `dragging` class.
- AC13: The source check as described; the policy line of `index.html` is unchanged.
- AC14: Every existing test passes without being changed, except the tests of the source check that say
  `Worker(` is banned outright.

Files expected to change: `index.html`, `styles.css`, `src/main.js`, `tools/audit-source.mjs`, and their
tests (`test/filepage.test.js` new). Not `src/worker.js`, `src/filework.js`, `src/present.js`,
`src/render.js` or `src/analyse.js`.
