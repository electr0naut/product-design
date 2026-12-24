# FIX Lens: second fix round of the security gate (draft of 2026-12-10; approved on 2026-12-11)

Approved by Ubay Gonzalez on 2026-12-11 and written into `prd.md` (v3.3) and `technical-design.md`
(sections 88 to 90); the tickets are in `tickets/`. Kept as the record of what was asked. It holds the additions to the PRD (v3.3) and to the technical
design (sections 88 to 90) for six tickets, FXL-87 to FXL-92. Nothing here is in `prd.md` or
`technical-design.md` yet, and no ticket is filed. The ticket drafts, with every measurement and every
changed test line, were in `drafts/fix-round-2/` and are now in `tickets/`.

Where it comes from: after the first fix round (FXL-81 to FXL-86) four low findings were open, and the
last two model reviews (Qwen on the build and the headers, DeepSeek on the parsers) added two medium and
four low ones. The gate passes only with no medium finding open and every low one fixed. The owner's
decisions so far: all four open low findings are fixed, not accepted (2026-12-09); the order list follows
the trade summary, and Close asks the worker first and ends it only after a second without an answer
(2026-12-10); the six limits of AC-212 to AC-216 (2026-12-10, "yes").

## 1. PRD v3.3: new acceptance criteria (US-032)

- AC-206 (G19): A pasted text of more than 10,485,760 bytes is refused for its bytes alone, before it is
  split or its kind is looked for. The warning names its size and the limit, and no message count.
- AC-207 (G23): `Close file` and `Cancel` ask the worker to let go of the file. A worker that answers
  within 1 second is kept, and nothing is asked of the server. One that does not is ended and a new one
  started. A file that is opened never waits for that answer: it ends a busy or unanswered worker at
  once, as today.
- AC-208 (G6): A resend request answered in more than 20 separate runs shows the range asked, the number
  of runs and whether any number was never answered, and not the lists of numbers. The time and memory
  for such requests grow with the size of the log, not with its square.
- AC-209 (O3.7): When a trade cancel or correction stands in the log before the fill it names, the order
  list drops or corrects that fill as the trading summary does (AC-042, AC-043), and the fill's card says
  which message did it. The trading summary does not change.
- AC-210 (Q6): The policy the page carries itself names the same sources as the policy of the response
  header. It differs from it only by `frame-ancestors`, which a page cannot set for itself, and
  `upgrade-insecure-requests`, which would stop the page on a plain-HTTP host. The release cannot be
  built from a page with any other policy.
- AC-211 (Q4): The dictionary is built only from vendor files whose SHA-256 is the one recorded next to
  the pinned commit. A file that differs, or has no record, stops the build before anything is written.
- AC-212 (D2): A message of more than 100,000 fields is not decoded. It is shown as a malformed message
  that says so, and the rest of the log is read.
- AC-213 (D2): A log of more than 10,000,000 fields in its files, or more than 500,000 fields in a paste,
  is refused, and the refusal names the limit.
- AC-214 (D1): A delimited text of more than 1,000,000 cells is refused, and the refusal names the limit.
- AC-215 (D3): A gzip file of more than 10,000 members is refused. The refusal names the file and the
  limit, and it is not reported as damage.
- AC-216 (DQ2): A value of more than 64 characters is not read as a number, wherever the page reads one
  (quantities, prices, sequence numbers, group counts, BodyLength). Sums the page makes itself may be
  longer and are still shown.

## 2. PRD v3.3: sentences of approved criteria that change

| Where | Today | Becomes |
|---|---|---|
| Line 36 and AC-108 | the limits are bytes and messages | the field, cell and member limits are added |
| AC-016 | the warning shows "the measured size and message count" | a text over the byte limit is told its size and the limit; a log over a field or cell limit is told the limit; no count is taken in either case |
| AC-018 | a log over either limit is not decoded at all | still so for every limit of a log; a single message over 100,000 fields is the exception (AC-212) |
| AC-020 and AC-187 | the page's policy is `default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` | `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` |
| AC-066 | Qty, Price and the like: digits with an optional point and minus | the same, of at most 64 characters |
| AC-081 | the event shows which numbers were resent, gap-filled and never answered | not for a request answered in more than 20 runs (AC-208) |
| AC-185 | every member of a gzip file is read | up to 10,000 members (AC-215) |
| AC-197 | nothing is asked of the server when a file is opened or the language changes | one case is added: a file opened while the worker still has a `close` to answer starts a new worker (30 requests) |
| AC-198 | `Close file` ends the worker; a new one is started at once | `Close file` asks the worker to release the file; it is ended only as AC-207 says |
| TR-002 | the rules that make a message malformed | one more, checked first: more than 100,000 fields |
| AC-089, AC-093, AC-094 | the order's state and checks follow its reports in log order | a fill settled by an earlier cancel or correction gives no state and is not checked for CumQty and AvgPx (AC-209) |

AC-042 and AC-043 stay as approved. PRD line 39 ("served over HTTP or HTTPS") stays as approved; it is
the reason `upgrade-insecure-requests` is left out of the page's own policy.

## 3. Technical design: section 88, the second fix round

Each ticket draft is the full specification; this is what each one builds.

**88.1 A paste with too many bytes (FXL-87, AC-206).** `checkLimits` and `framePaste` count the bytes
first and return `{ ok: false, bytes, messages: null, warning }` with the new text
`limits.tooManyBytes`; nothing is split. `readerFor` does not ask any reader to look at a text of more
than 10,485,760 characters. Replaces the last paragraph of "Counting that stops" in section 83 and
decision 26 of section 87.

**88.2 Close and Cancel (FXL-88, AC-207).** The file work takes a message `close`: it answers `closed`
at once, drops the file, and whatever it was doing posts nothing more. A read stops at the next piece,
and gives the worker a turn (`setTimeout` of 0) after 50 ms of work on the messages of a piece so that
it can hear the `close`. The page starts one wait of 1,000 ms with the `close`; `closed` ends the wait
and the worker is kept; at 1,000 ms the worker is ended and a new one started. A file opened while the
worker is busy or its `close` is unanswered ends it at once. Measured on the built release with
`must-revalidate`: requests after the page load for one scripted visit go from 240 to 90. The 30
requests are still made when the worker cannot hear the `close` within a second (the steps after the
read of a large file), and when a second file or a change of language comes during a read. Replaces
decision 21 of section 87 and the sentences of sections 57 and 84 about `Close file` and `Cancel`.

**88.3 Many runs for one resend request (FXL-89, AC-208).** A request whose answers fall into more than
20 separate runs keeps `resend: { begin, end, to, resent: null, gapFilled: null, unanswered: null, runs,
allAnswered }` and the detail `timeline.tooManyRuns` or `timeline.tooManyRunsGaps`. The runs are counted
without being kept. Measured: 10,000 messages of the worst case go from 14 to 20 s and 3.9 GB to 0.4 s
and 140 MB. Replaces the paragraph "What is left" of section 82.

**88.4 A cancel or correction before its fill (FXL-90, AC-209).** The summary's replay (section 13)
answers two more questions: which trade cancels and corrections reach a fill that stands after them,
and how each such fill stands after them. The order book asks the replay and holds no matching rule of
its own. An early report starts no new count; its fill is dropped, or counted with the corrected
quantity and price, and carries the note `orderbook.cancelledAhead` or `orderbook.correctedAhead` with
the number of the report. A log without trade cancels or corrections is not replayed for the order
book. Replaces decision 25 of section 87.

**88.5 One policy, checked vendor files (FXL-91, AC-210, AC-211).** `tools/build-release.mjs` makes
`META_POLICY` from its header table (every directive but `frame-ancestors`, `report-uri`, `sandbox` and
`upgrade-insecure-requests`) and refuses a page that does not carry it exactly once. The audit pins the
same text and a test compares the two. `tools/build-dictionary.mjs` reads, for each of the three vendor
files, a line `SHA-256 <name>: <hash>` from `vendor/orchestra/SOURCE.md`, hashes the file, stops when
they differ, and builds from the bytes it hashed. The three hashes are those of the files at commit
`ed111f1bd84bb4e7209e52f939aefe83b86cbc7f` of the upstream repository, taken by the reviewer on
2026-12-10; the dictionary built from those files is byte for byte the committed one. Replaces the
policy text of sections 8.1 and 84.

**88.6 Fields, cells, members, numbers (FXL-92, AC-212 to AC-216).** Framing counts every piece of a
message. Past 100,000 it keeps no piece, only looks for the end, and marks the candidate
`tooManyFields`; `checkMessage` answers `too_many_fields` first. `frameLog` returns the candidates, the
number of fields and `over`; the piece reader refuses past 10,000,000 fields and the paste past 500,000.
The delimited reader counts cells without making them and refuses past 1,000,000. The gzip input counts
the members it starts and refuses the 10,001st before a decompressor is made. `isDecimal`, the timeline's
whole numbers, the sequence rule, a group count and BodyLength treat a value of more than 64 characters
as not a number; `exact` reads the page's own sums. Measured before: one pasted message of 2,500,000
fields 10.5 s and 1.5 GB; 9,000 rows of 1,000 cells 642 MB; 100,000 gzip members 14 s in Chromium; a
price of 5,000,000 digits 3.4 s and 3.6 s more per view.

## 4. Technical design: section 89, tickets

| Ticket | What | Depends on | Existing test lines it changes |
|---|---|---|---|
| FXL-87 | A paste over the byte limit is refused for its bytes (88.1) | FXL-86 | 13 |
| FXL-88 | Close and Cancel ask the worker first (88.2) | FXL-87 | 12 changed, 7 added |
| FXL-89 | More than 20 runs for a resend request show a count (88.3) | FXL-88 | 9 |
| FXL-90 | The order list follows the summary (88.4) | FXL-89 | 9 |
| FXL-91 | One policy; vendor files checked by hash (88.5) | FXL-90 | 4 |
| FXL-92 | The six limits (88.6) | FXL-91 | 22 |

Of the 76 lines, 36 are the pinned hashes of the two catalogue files and their number of entries, which
move with every ticket that adds a text. The other 40 are named, with the reason, in each ticket.

The gate of section 77 is run again on the release made after FXL-92.

## 5. Technical design: section 90, decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Texts in the first ticket only (decision 5 of section 87) | No: FXL-87, 89, 90 and 92 each add theirs | Each ticket stands alone and is checked alone; the pins move four times |
| 2 | How long the page waits for `closed` | 1,000 ms | The owner's decision; AC-109 gives Cancel one second |
| 3 | A file opened while the `close` is unanswered | Ends the worker at once | The first version waited and made such a file up to 1.4 s slower; no file may be shown later than today |
| 4 | How a read hears the `close` | A turn after 50 ms of work, looked at every 256 messages | A small file is read without a turn; a turn changes no answer |
| 5 | The steps after the read (`Sessions`, `Orders`) | Not divided | It would make the analysis asynchronous; the second's wait covers it |
| 6 | Above how many runs a request shows a count | 20 | The number the page already uses for lists of reports (AC-180) |
| 7 | Who decides which fill a cancel reaches | The summary's replay, asked by the order book | One rule; two copies had already disagreed |
| 8 | `upgrade-insecure-requests` in the page's own policy | Left out | It stops the page on a plain-HTTP host (PRD line 39) and adds nothing when every source is the page's own origin; the header keeps it |
| 9 | Where the audit's policy text comes from | Written out in the audit, compared with the builder's by a test | The audit and the builder stay files that run alone |
| 10 | Who writes the three hashes | The reviewer, from the upstream commit | The implementer must not make them from the files being checked |
| 11 | A message over 100,000 fields | Malformed, the rest read | One bad message must not hide a log |
| 12 | A log over the field or cell limit | Refused, the limit named, no count | Counting on is the cost the limit is there to stop (decision 20 of section 87) |
| 13 | The field limit of files | 10,000,000 | Measured in Chromium: 26.6 s and 1.7 GB at the limit, in messages of 30 fields |
| 14 | A number of more than 64 characters | Not a number | No quantity, price or sequence number is that long; a value of 5,000,000 digits cost seconds per view |

## 6. New texts

Ten entries in each catalogue. The Spanish ones were written by the reviewer and have not been read by
anybody else; they get the same outside check as the earlier ones before the release, together with
`main.repeatsLeftOut`, which is still unchecked.

| Key | English | Spanish |
|---|---|---|
| `limits.tooManyBytes` | Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts. | El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas. |
| `timeline.tooManyRuns` | answered in {count} separate runs, too many to list; every number was answered | respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta |
| `timeline.tooManyRunsGaps` | answered in {count} separate runs, too many to list; some numbers were not answered | respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta |
| `orderbook.cancelledAhead` | Not counted: the trade cancel in message #{number}, which stands before it in the log, removes this execution. | No se cuenta: la cancelación de ejecución del mensaje #{number}, que aparece antes en el log, anula esta ejecución. |
| `orderbook.correctedAhead` | Counted with the quantity and price of the trade correction in message #{number}, which stands before it in the log; its CumQty and AvgPx are not checked. | Se cuenta con la cantidad y el precio de la corrección de ejecución del mensaje #{number}, que aparece antes en el log; su CumQty y su AvgPx no se comprueban. |
| `filework.tooManyMembers` | {name} has more than {limit} gzip members; FIX Lens does not read gzip files with that many. | {name} tiene más de {limit} miembros gzip; FIX Lens no lee archivos gzip con tantos miembros. |
| `pieces.tooManyFields` | Log has more than {limit} fields; split the log into smaller chunks. | El log tiene más de {limit} campos; divídalo en partes más pequeñas. |
| `limits.tooManyFields` | Pasted log has more than {limit} fields; split the log into smaller chunks. | El log pegado tiene más de {limit} campos; divídalo en partes más pequeñas. |
| `framing.tooManyFields` | more than {limit} fields | más de {limit} campos |
| `delimited.tooManyCells` | Text has more than {limit} cells; split it into smaller parts. | El texto tiene más de {limit} celdas; divídalo en partes más pequeñas. |
