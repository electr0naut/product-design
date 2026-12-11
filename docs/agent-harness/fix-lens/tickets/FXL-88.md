+++
key = "FXL-88"
title = "Close file and Cancel ask the worker to close; it is ended only if it does not answer"
rank = 88
blocked_by = ["FXL-87"]
labels = []
+++
PRD v3.3, AC-207. Technical design section 88.2. Approved by the owner on 2026-12-11.

Finding G23 (O1.6), the part the fix round left open. Technical design section 84 ("What is not
contained") and section 57; decision 21 of section 87. PRD AC-197 and AC-198; this ticket changes AC-198
(see "What this changes in the documents"). The design is the owner's decision of 2026-12-10, as revised
the same day: ask the worker first, end it only if it does not answer, and never let a file wait for the
answer.

A module worker is fetched by the browser when it is started: its file and the 29 modules it imports,
30 requests. Since FXL-85 the page starts its worker when it loads and keeps it over a change of
language, so opening a file asks the server for nothing. But `Close file`, `Cancel`, a second file
chosen during a read and a change of language during a read still end the worker and start a new one at
once, and each new worker is fetched at that moment. Every one of these requests is a conditional
request for a file under `src/` answered `304`; nothing of a log is in them, but the server learns when
a file was closed or a read was given up. (With a server that sends no `Cache-Control` at all the same
fetches are answered from the browser's cache; that depends on the server and is no guarantee.)

The policy of the release allows a worker from the page's own address only (`worker-src 'self'`; a
`blob:` address is not `'self'`), and the audit of the source allows exactly one
`new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })` in `src/main.js` and no
`createObjectURL`. Neither is changed by this ticket. A worker that is started is therefore always
fetched, and the only way to ask for nothing is to start no worker.

**The rule.** `Close file` and `Cancel` send the worker `{ type: 'close' }` and give it 1,000 ms to
answer `{ type: 'closed' }`. A worker that answers is kept, and nothing is asked of the server. A worker
that has not answered after 1,000 ms is ended and a new one is started at once, as today. A file never
waits for any of this: a file that is opened while the worker is busy, or while its `close` is not yet
answered, ends that worker at once and goes to a new one, exactly as today. So no file is shown later
than today, and the requests are saved where nobody is waiting.

**Measured** in headless Chromium on the built release of the reference change (with FXL-89 and FXL-90
on top, which touch none of this), served with `Cache-Control: public, max-age=0, must-revalidate` (what
GitHub Pages and Cloudflare Pages send), counted in the server's own log; the large file has 450,000
messages (60 MB). FXL-86 and the reference build were measured in the same session.

| What the visitor does, after the page has loaded | Requests at the server, FXL-86 | Reference build of this ticket |
|---|---|---|
| (the load itself: the page, the style sheet, the 29 modules of the page and the 30 of the worker) | 61 | 61 |
| Paste and Decode; `#lang=es`, `#lang=en` | 0 | 0 |
| Open a file; search; `#lang=es` with the file shown | 0 | 0 |
| `Close file` | 30 | 0 |
| Open the file again | 0 | 0 |
| `Close file` again | 30 | 0 |
| Open the large file, `Cancel` while it says `Reading` | 30 | 0 |
| Open it, choose a second file while it says `Reading` | 30 | 30 |
| Open it, `#lang=en` while it says `Reading`; read to the end | 30 | 30 |
| `Close file` of the large file | 30 | 0 |
| The large file, `Cancel`, the large file again at once, `Cancel` (each while it says `Reading`) | 60 | 30 |
| All of it | 240 | 90 |

What happens after `Cancel` of the large file, three times each; times from the click:

| `Cancel` while it says | then | FXL-86 | Reference build of this ticket |
|---|---|---|---|
| `Reading` | nothing | worker ended after 29 to 63 ms; 30 requests | `closed` heard after 73 ms, 312 ms and 502 ms; worker kept; 0 requests |
| `Sessions` | nothing | worker ended after 18 to 36 ms; 30 requests | no answer; worker ended after 1,043 to 1,071 ms; 30 requests |
| `Orders` | nothing | worker ended after 12 to 63 ms; 30 requests | no answer; worker ended after 1,022 to 1,035 ms; 30 requests |
| `Reading` | a file of 6 KB at once | shown after 319 to 386 ms; 30 requests | shown after 342 to 421 ms; worker ended after 58 to 75 ms; 30 requests |
| `Sessions` | a file of 6 KB at once | shown after 348 to 460 ms; 30 requests | shown after 362 to 412 ms; worker ended after 49 to 73 ms; 30 requests |
| `Orders` | a file of 6 KB at once | shown after 321 to 664 ms; 30 requests | shown after 350 to 463 ms; worker ended after 50 to 146 ms; 30 requests |

A second script for the same three cases, run twice on each build, gave 217 to 379 ms for FXL-86 and 274
to 341 ms for the reference build. The page itself was empty 24 to 129 ms after the click in every case
and both builds. The whole read of the large file to its cards took 16.0 s and 16.5 s with the reference
build and 18.1 s and 18.6 s with FXL-86 in that session: the turns within a piece cost nothing that
can be measured.

**Where the 30 requests are still made**, said plainly:

1. `Cancel` (or `Close file`) while the worker is in a step it cannot leave within a second: `Sessions`,
   `Orders`, `Preparing the page` of a large file, the same steps for a session rule, and the read of a
   new order of the files once it is past the reading. The worker is ended 1,000 ms after the click.
2. `Cancel` while it says `Reading` on a machine, or with a file, where framing one piece takes more than
   about a second (here 0.4 s to 0.55 s): the `close` is then heard too late.
3. A second file chosen, or the language changed, while a file is being read or a session rule or a new
   order is being worked out: always, at once, as today.
4. A file opened after `Cancel` or `Close file` before the worker has answered: at once. After `Cancel`
   during `Reading` that is the first 0.1 s to 0.5 s; during the later steps the whole second. (In one
   of nine such runs of an earlier measurement the worker had answered 43 ms after the click, before
   the file was chosen: that file went to the same worker, with no request.)
5. A worker that fails while it is asked to close, or cannot be sent the `close`.

Not any more: `Close file` of a shown file; `Cancel` during `Reading` when no file is opened before the
worker answers; and a file opened after either, once the worker has answered.

**The message `close`** (`src/filework.js`). `createFileWork(post, options).handle` takes one more
message, `{ type: 'close' }`:

- It is answered with `{ type: 'closed' }`, posted before `handle` returns, whatever the work is doing:
  one `closed` for each `close`, also when no file is open and when two come in a row.
- The file that was read is dropped: a `view`, `rules` or `order` after the `close` is answered
  `{ type: 'failed', text: t('filework.notReady') }` (`No file is ready.`), as before any file is opened.
- Whatever the work was doing for a message that came before the `close` (an `open` that is being read,
  a `rules` or `order` that is being worked out, a `view` or a search) posts nothing after the `closed`:
  no `progress`, `ready`, `refused`, `presented` or `failed`. A message that came before the `close` and
  had not been begun is not begun.
- A read that is under way stops: the piece it is waiting for when the `close` comes is the last it
  asks for, whether or not a report of progress is due, and that piece is not worked on. Open gzip
  streams are closed, as on a refusal.
- *Turns within a piece.* A read hears a message only between two turns of the worker. After a piece is
  framed, the work on its messages (one after the other, in order) is interrupted whenever 50 ms have
  passed since the read last gave the worker a turn: the read then waits for one `setTimeout` of 0 ms
  and goes on, or ends there if it was closed meanwhile. The time is looked at after every 256th message
  of a file, so a file that is read in a few milliseconds is read without a turn, and a turn changes no
  answer: the same `progress`, `ready` and pages as without. The 50 ms are an option of
  `createFileWork(post, { turn })` for tests (`0`: a turn after every 256 messages; `Infinity`: none).
  The framing of a piece (`reader.push`) is not divided: its numbers are in the refusal texts.
- Messages after the `close` are worked as by a new file work, in the order they came, and not before
  the closed work has come to its end: an `open` posted right after the `close` is read and answered
  `ready`, the language of that `open` holds, and no piece of its files is asked for while the closed
  read is still asking for pieces of its own.
- `handle` returns, for a `close`, a promise that is settled when the closed work has come to its end
  (tests wait for it). The object returned by `createFileWork` still has `handle` and nothing else.
- Any other unknown type is still answered `Unknown message type: <type>`.

`src/worker.js` is not changed. As everywhere in the file work, the names of the browser's network and
storage interfaces (`fetch`, `XMLHttpRequest`, `caches`, `localStorage` and the like) do not appear in
`src/filework.js` or `src/main.js`, in a comment either, and `src/filework.js` names neither
`postMessage` nor `onmessage` (an existing test reads the source for them), which is why a turn is a
`setTimeout` and not a message channel. In the reference build the work of one file is an inner object
with its own queue; `close` marks it stopped and makes a new one whose queue begins where the old one
ends, and the one function through which the stopped work posts throws, which is what ends it; a read
also looks, when a piece arrives and after each turn, whether its work was stopped. Another build that
keeps the rules above is as good.

What a `close` cannot do: a worker hears nothing while it computes. The steps after the read
(`Sessions`, `Orders`, `Preparing the page`, and the same steps for a session rule) each run to their
end before the worker hears the `close`. During the read it hears it within about 50 ms while the
messages of a piece are worked on, and not while a piece is framed, which took 0.4 s to 0.55 s for a
piece of 4,194,304 bytes of small messages here (about 31,000 messages). That is what the second below
is for. Giving the steps after the read turns of their own would mean making `analyseRecords` and
`reanalyse` (`src/analyse.js`) and the loops under them asynchronous; dividing the framing would mean
that the reader counts bytes apart from the pieces it is given. Neither is in this ticket.

**The page** (`src/main.js`).

- *Where.* `Close file` and `Cancel` (during a read, a session rule or a new order of the files) send
  the worker `{ type: 'close' }`, end no worker and start none; the page is empty in the same turn, as
  today. With the `close` the page starts one wait of 1,000 ms (`setTimeout`), before it posts the
  message, so that an answer given at once finds it.
- *Answered.* `{ type: 'closed' }` from the worker while the wait runs ends the wait (`clearTimeout`)
  and nothing else. The worker is kept; the next file is sent to it with `{ type: 'open', files }`
  alone, as after FXL-85 for a shown file.
- *Not answered.* When the wait reaches 1,000 ms the page ends that worker (`terminate()`) and starts a
  new one at once, with nothing sent to it, as `Close file` and `Cancel` do today. If the new worker
  cannot be started nothing is shown; it is tried again when a file is opened (FXL-85).
- *A file never waits.* When a file is opened (chosen, dropped, opened again with the button for the files left after a damaged one, or opened again by a
  change of language) while the worker is busy (a read, a session rule, a new order) or while its
  `close` is not answered, the page ends that worker at once, with its wait, starts a new one and sends
  the `open` to the new one: the same `open` as today, with `language: 'es'` when the page is in
  Spanish. The ended worker was sent nothing more. If no worker can be started the page is emptied and
  shows `main.unexpected`, as today. So a second file during a read and a change of language during a
  read do exactly what they do today, and send no `close`.
- *Not drawn.* While the `close` is not answered, every other message of that worker is about work the
  page has closed and is ignored, whatever its type: nothing is drawn, no `view` is sent, and it does
  not count as an answer to anything. What was waiting for an answer when the `close` is sent (the
  page's list of requests) is forgotten at that moment, as it was when the worker was ended. A `closed`
  while the page waits for none changes nothing.
- *A worker that fails while it is asked to close* (its `error` event while the close is unanswered)
  will not answer: the page does at once what it does when the wait ends, and shows no note. With no
  close unanswered the `error` event is handled as today (the worker is ended, `main.unexpected` is
  shown, a new worker is started when the next file is opened).
- *A `close` that cannot be posted* (`postMessage` throws, or there is no worker): the worker is ended
  and a new one is started at once, with no wait left.
- *No wait is left behind.* After a `closed` the wait is ended; after a worker is ended, for whatever
  reason, no wait is running. There is never more than one wait: a second `close` can only follow a
  file, and a file ends an unanswered wait with its worker.
- What an ended worker may still send is not drawn, as today. At any moment the page has at most one
  worker that is not ended.
- Unchanged: a second file chosen while a file is shown, and a change of language with a file shown,
  send `open` alone to the same worker (FXL-85); the worker is started with the page, and tried again
  when a file is opened if that failed (FXL-85).

Acceptance criteria
- AC1: `createFileWork`: after an `open` is answered `ready`, `handle({ type: 'close' })` has posted
  exactly `{ type: 'closed' }` when it returns; a `view` after it is answered
  `{ type: 'failed', text: 'No file is ready.' }`.
- AC2: Two `close` messages before any file give two `closed`; an `open` after them is answered `ready`.
- AC3: With a clock that moves 100 ms at every look, no turns (`turn: Infinity`) and a file of three
  pieces of 4,194,304 bytes and a little more, a `close` handled while the second piece is being read:
  the answers are `progress` answers and one `closed`, and `closed` is the last; no `ready`, `refused`
  or `failed`; the file was asked for three ranges in all (the start to tell its kind, the first piece,
  the second piece) and never for the third piece. An `open` of a small file after that is answered
  `ready` with that file's name, the only `ready` of all.
- AC4: With a clock that stands still, no turns and a file of one piece and a little more, a `close`
  during the read: nothing is posted after `closed`; there is no `ready` and no `failed`; every
  `progress` has the step `Reading`.
- AC5: `open` of a first file, `close`, `open` of a second file, handed over one after the other without
  waiting: the first answer is `closed`; the only `ready` names the second file; every `progress` has
  the second file's size as `bytesTotal`; the first file was not read at all.
- AC6: With a clock that stands still and no turns, a `close` and the `open` of a second file handed
  over while the first piece of a first file is being read, a piece that arrives 20 ms later: the second
  file is answered `ready`, and it was not asked for any bytes before that piece had arrived. With a
  file of three pieces and a little more, a `close` handled while the first piece is being read: the
  file was asked for two ranges in all (the start to tell its kind, the first piece), and the answers
  are one `progress` and `closed`.
- AC7: A `close` handled while a search of an open file is reading the file: no `presented` and no
  `failed` is posted, and nothing after `closed`. `handle({ type: 'cancel' })` is answered
  `{ type: 'failed', text: 'Unknown message type: cancel' }`. After `open` with `language: 'es'` of no
  files (answered `Abra al menos un archivo.`) and a `close`, a `view` is answered `No file is ready.`
- AC8 (turns): with `turn: 0` and one piece of 1,024 messages, a `setTimeout` of 0 ms set right after
  the `open` is handed over runs before the read is over (the last answer it sees is a `progress`), and
  the file is answered `ready` with 1,024 messages. With 4,096 messages and a `close` handled in that
  `setTimeout`: the answers are `progress` and `closed`, and the read sets no timer after the `close`.
  An `open` of 600 messages handed over after such a `close` is answered `ready` with 600 messages, the
  only `ready`. With `turn: Infinity` and 1,024 messages, and with the default and 300 messages, the
  read sets no timer at all. For 2,000 messages the answers with `turn: 0` and with `turn: Infinity` are
  equal, and so is the first page.
- AC9: The page with a stand-in for `Worker` that is answered by hand, and a clock the test moves. A
  file and `Cancel`: the worker was sent `{ type: 'open', files: [file] }` and `{ type: 'close' }`, it
  is not ended, no second worker exists, the file line and the progress line are hidden, the paste box
  is usable, and exactly one wait runs. `Close file` of a shown file sends `close` as the worker's last
  message and ends no worker.
- AC10: A second file during a read: the first worker was sent only its `open`, is ended once, a second
  worker exists and was sent exactly `{ type: 'open', files: [second] }`, and no wait runs. `#lang=es`
  during a read: the same, with `{ type: 'open', files: [file], language: 'es' }`. A second file, and
  `#lang=es`, while a file is shown: the `open` goes to the same worker, no `close` was sent, no worker
  is ended and no wait runs.
- AC11: After `Cancel`, `closed` from the worker 999 ms later: no wait is left, and after 60 more seconds
  the worker is not ended and no second worker exists. A file opened after that `closed` is sent to the
  same worker (its last two messages are `close` and the `open`), and its `progress` and `ready` are
  shown.
- AC12: After `Cancel` and no answer: at 999 ms nothing has changed; at 1,000 ms the worker is ended
  once, a second worker exists (its address ends in `/src/worker.js`, its options are
  `{ type: 'module' }`) with nothing sent to it, no wait is left, no note is shown, and 60 seconds later
  there are still two workers. A file opened then goes to the second worker, which is not ended.
- AC13: After `Cancel`, a `progress`, a `ready`, a `failed`, a `refused` and a `presented` from the
  worker change nothing on the page (the progress text, the file label, `Close file` hidden, the note
  hidden), no message is sent, and the wait still runs.
- AC14: A file, `Cancel`, a second file (at once, and 400 ms later): the first worker is ended once at
  that moment and its last message is the `close`; a second worker exists and was sent exactly
  `{ type: 'open', files: [second] }` with the same `File`; the progress line is shown; no wait is left,
  and 60 seconds later there are two workers and the second is not ended. Then a `closed`, a `ready` and
  an `error` event of the first worker change nothing, and a `progress` and a `ready` of the second are
  shown and it is sent a `view`. On a page opened with `#lang=es` the `open` is
  `{ type: 'open', files: [file], language: 'es' }`.
- AC15: `Cancel` at 0 ms, a second file at 600 ms and `Cancel` again: the second worker's last message
  is `close` and one wait runs; at 1,599 ms the second worker is not ended; at 1,600 ms it is, three
  workers were made in all and no wait is left.
- AC16: A `closed` from the worker while the page waits for none changes nothing: the read that is
  under way is still shown, and its `ready` is taken.
- AC17: An `error` event of the worker while the close is unanswered: the worker is ended, a second one
  exists with nothing sent to it, no note is shown, no wait is left. An `error` event with no close
  unanswered ends the worker, starts none and shows
  `FIX Lens could not read the log because of an unexpected error.`
- AC18: When `postMessage` of the `close` throws, the worker is ended and a second one exists at once,
  with nothing sent to it and no wait left. When the constructor of `Worker` throws at the moment the
  wait ends, the worker is ended, no note is shown, and a file opened later (the constructor works
  again) goes to a new worker. When it throws for a file opened while the close is unanswered, the
  first worker is ended, the page shows that error text, the file line is hidden and no wait is left.
- AC19: The page with a stand-in that runs the real file work: a file, shown; `Close file` (no wait is
  left: the answer came at once); a second file, shown; a third file and `Cancel` (no card); a fourth
  file, shown. The worker was sent two `close` messages, no wait is left, and 60 seconds later `Worker`
  was constructed once and never ended.
- AC20: `src/main.js` has one `new Worker(`, written
  `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`, and neither `Blob` nor
  `createObjectURL`; `src/worker.js`, `index.html`, `tools/audit-source.mjs` and
  `tools/build-release.mjs` are byte for byte as before; `node tools/audit-source.mjs` exits 0; the
  release holds the same 39 files and the same nine headers.
- AC21 (the reviewer's check, in a browser; not a test of the repository): on the built release, served
  with `Cache-Control: public, max-age=0, must-revalidate`, `Close file` of a shown file, and `Cancel`
  while the progress line says `Reading` with nothing opened in the next second, cause no request; a
  file of 6 KB opened right after `Cancel` in any step of a large file is shown as fast as with FXL-86.
- AC22: Every existing test passes; the only changes to existing tests are the lines named below.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer).

- PRD AC-198 (lines 798 to 799) says: "`Close file` ends the worker, so that the content of the closed
  file is released; a new worker is started at once." From this ticket on `Close file` asks the worker
  to release the content; the worker is ended, and a new one started, only if it has not answered
  within a second or a file is opened before it has.
- PRD AC-197 (lines 795 to 797): "The page starts its worker when it is loaded and keeps it over a
  change of language, so that a page whose files must be asked for again each time (`must-revalidate`)
  asks the server for nothing when a file is opened or the language changes." It needs one case
  written in: a file opened while the worker has a `close` to answer starts a new worker (30 requests),
  where today the requests were made by the `Cancel` or `Close file` before it. And it can say more:
  nothing is asked for on `Close file`, nor on `Cancel` during the reading when the worker answers.
- PRD AC-109 (lines 477 to 478, "Cancel returns the page to its empty state within 1 second") and
  AC-110 (lines 479 to 480, "Cancel respond within 200 milliseconds") hold unchanged: the page is
  emptied in the same turn, and a file opened after `Cancel` waits for nothing.
- Ticket FXL-85 said: "`Close file` ends the worker (`terminate()`), so that the file's content is
  released, and starts a new one at once", and "`Cancel`, a second file chosen during a read, and a
  change of language during a read end the worker as today, and the new worker is started at once", and
  its AC7 and AC8. For `Close file` and `Cancel` this ticket replaces them (asked first; ended a second
  later or at the next file); for a second file and a change of language during a read they hold. Its
  "At any moment the page has at most one worker that is not ended" holds.
- Technical design section 57 (lines 1812 to 1813): "**Cancel (AC-109)** ends the worker with
  `terminate()` and starts a fresh one at the next file. That frees everything at once and cannot hang;
  the page is back in its empty state in the same turn." The page is still back in the same turn and
  still cannot hang (the wait, or the next file, ends the worker); the worker is ended only after a
  second without an answer or by the next file. The table of messages of section 57 (line 1800) lists
  "`cancel` | stop", which was never built; `close` takes its place, and `closed` is missing from the
  table of the worker's messages (lines 1804 to 1810).
- Technical design section 84 (lines 2500 to 2503): "`Close file` ... now ends the worker and starts a
  new one at once. Cancel, a second file during a read and a change of language during a read ended the
  worker already; they too start the new one at once, not at the next open." The first sentence and
  `Cancel` change as above; the rest holds. And (lines 2505 to 2509) "What is not contained: after
  `Close file` or `Cancel` the new worker is fetched at that moment (30 requests with
  `must-revalidate`, none with a cache that may be used) ... Avoiding that would need a worker that can
  drop its file on request (`Close`) and stop a read without being ended (`Cancel`), which is a larger
  change to `src/filework.js`." That worker is this ticket (about 60 lines there). What is still not
  contained are the five cases listed under "Where the 30 requests are still made".
- Decision 21 of section 87 (line 2576: "With the page; kept over a change of language; ended and
  started again on Close and Cancel") is replaced: asked to close on Close and Cancel; ended and
  started again after 1,000 ms without an answer, or at once by a file that would have to wait.
- Technical design section 75 (lines 2143 to 2144), "opened files are opened again in a new worker", is
  not touched by this ticket: it has been true only for a file that is being read since FXL-85, and
  stays so.

**Existing tests.** Six existing tests in three files expect that the worker is ended, and a new one
exists, at the moment of `Close file` or `Cancel`. They now see the `close` at that moment, and the new
worker when the next file is opened. The tests of a second file and of a change of language during a
read pass unchanged. So that no test leaves a real wait of a second running after it, the three files
get a clock the test moves (`setTimeout` and `clearTimeout` only; in `test/filepage.test.js` only for
the stand-in that is answered by hand, because the real file work may take a turn). This ticket changes
exactly the lines below (12 lines changed, 7 lines added), and no other line of an existing test. Two
tests are renamed, because their names said `immediately`. The owner permitted these lines on 2026-12-11.

`test/filepage.test.js`, after line 23 (one line more, in `afterEach`: the real clock is put back):

```
   vi.unstubAllGlobals();
+  vi.useRealTimers();
 });
```

`test/filepage.test.js`, after line 26 (one line more, the first line of `start`: a clock the test moves when the worker is answered by hand, the real clock when the real file work runs; one test calls `start` twice):

```
 async function start(real = false) {
+  if (real) vi.useRealTimers(); else vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
   workers.length = 0;
```

`test/filepage.test.js`, lines 357, 487 and 655 (the same change three times: after `Cancel` during a read or a session rule, after `Close file` with a page still asked for, and after `Cancel` during a new order of the files, the worker was asked to close and is not ended; each test goes on to choose a file and expects a new worker, as before):

```
-    expect(worker.terminate).toHaveBeenCalledOnce();
+    expect(worker.posts.at(-1)).toEqual({ type: 'close' });
```

(lines 487 and 655 are indented by two spaces, line 357 by four.)

`test/fxl85-worker-lifecycle.test.js`, after line 18 (one line more, in `boot`: a clock the test moves):

```
   vi.resetModules();
+  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
   workers.length = events.length = 0;
```

`test/fxl85-worker-lifecycle.test.js`, after line 60 (one line more, in `afterEach`):

```
   vi.unstubAllGlobals();
+  vi.useRealTimers();
 });
```

`test/fxl85-worker-lifecycle.test.js`, line 150 (the name):

```
-test('test_worker_close_file_replaces_worker_immediately', async () => {
+test('test_worker_close_file_asks_worker_to_close_and_next_file_replaces_it', async () => {
```

`test/fxl85-worker-lifecycle.test.js`, lines 156 to 157 (after `Close file` the worker was asked to close and no worker was ended or made):

```
-  const next = expectReplacement(old);
-  expect(next.posts).toEqual([]);
+  expect(old.posts.at(-1)).toEqual({ type: 'close' });
+  expect(events).toEqual(['construct']);
```

`test/fxl85-worker-lifecycle.test.js`, line 161 (the next file ends the worker and goes to the new one; one line becomes two):

```
-  expect(select(selected)).toBe(next);
+  const next = select(selected);
+  expect(expectReplacement(old)).toBe(next);
```

`test/fxl85-worker-lifecycle.test.js`, line 169 (the name):

```
-test('test_worker_cancel_during_read_replaces_worker_immediately', async () => {
+test('test_worker_cancel_during_read_asks_worker_to_close_and_next_file_replaces_it', async () => {
```

`test/fxl85-worker-lifecycle.test.js`, lines 174 to 175 (the same as lines 156 to 157, after `Cancel`):

```
-  const next = expectReplacement(old);
-  expect(next.posts).toEqual([]);
+  expect(old.posts.at(-1)).toEqual({ type: 'close' });
+  expect(events).toEqual(['construct']);
```

`test/fxl85-worker-lifecycle.test.js`, line 181 (the last line of that test: the next file is what replaces the worker):

```
-  expect(next.posts).toEqual([]);
+  expect(select(file('next.log'))).toBe(expectReplacement(old));
```

`test/page-i18n.test.js`, after line 46 (one line more, in `cleanup`):

```
   vi.unstubAllGlobals();
+  vi.useRealTimers();
 }
```

`test/page-i18n.test.js`, after line 51 (one line more, in `boot`, after `cleanup();`):

```
   cleanup();
+  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
   workers.length = 0;
```

`test/page-i18n.test.js`, line 271 (after `Close file` and a change of language with no file open there is no third worker; `posts` already counts the `close`):

```
-  expect(workers.map(worker => worker.posts.length)).toEqual([1, posts, 0]);
+  expect(workers.map(worker => worker.posts.length)).toEqual([1, posts]);
```

The line numbers are those of the files after FXL-86 (FXL-87 changes none of these three files).

Any other existing test file whose stand-in for `Worker` leaves a `close` unanswered when a test ends
keeps a real wait of one second running; none of them fails for it today, and none may be changed.
A new test should not leave one behind either: answer the `close`, or use a clock the test moves. A
test that runs the real file work under a clock the test moves must keep its files small (under 256
messages, or read within 50 ms), or a turn of the read would wait for that clock.

Out of scope: a second worker kept ready beside the first (30 more requests at load); stopping the
steps after the read from inside, and dividing the framing of a piece (both named above); `index.html`,
the policy, the builder and the audit.

Files expected to change: `src/filework.js`, `src/main.js`; `test/filepage.test.js`,
`test/fxl85-worker-lifecycle.test.js`, `test/page-i18n.test.js` (the lines above); new tests.
