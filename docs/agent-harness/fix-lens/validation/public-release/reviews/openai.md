# FIX Lens: review by OpenAI (gpt-6.2-sol, Hermes planner profile), whole scope in three parts

Run by Ubay Gonzalez on the VM on 2026-12-07/08 from `requests/openai-1-page.md`, `openai-2-input.md`,
`openai-3-analysis.md`; static review, nothing run. Condensed by the reviewing session from the answers he
pasted (titles, places, reproductions, severities and fixes kept; the full answers are in `/tmp/gate/*.out`
on the VM). 

It found no markup sink, no storage call and no write of log data to the address in the parts it was given.

## Part 1: the page (11 files, 8 findings)
- **O1.1 (medium) Pasted logs are parsed and drawn on the UI thread.** `src/main.js:164-173, 202-218, 467-478`.
  Decode calls `analyse` and the drawing in the click handler, with no size check in the page before; a
  language switch does it again for the last paste. Fix: limit before parsing, analysis off the UI thread,
  cancel; relabel on a language change without parsing again.
- **O1.2 (medium) The file reader can allocate heavily before applying its limits.** `src/pieces.js:4-5, 13-43,
  68-89, 124-159`. A piece without a line end grows in `retain` and is joined in `framingTexts` beyond
  PIECE_BYTES; `frame` calls `splitMessages` before checking the number of candidates. Fix: cap the pending
  line and frame before growing; apply the candidate budget while framing.
- **O1.3 (medium) Paging does not bound the number of DOM nodes.** `src/paging.js:3-22; src/present.js:67-75,
  87-110, 305-327, 494-515; src/filters.js:30-39; src/render.js:63-75, 107-112, 221-243`. `sessionsOf` pages
  rows but builds notes and rules from the whole collections; every distinct value becomes an option; every
  field of a card becomes a row. Fix: bound nodes and text per view; page or fold session notes and rules.
- **O1.4 (low) Closing a file clears the display but leaves its worker running.** `src/main.js:265-297,
  336-341, 418-429, 457-465`. The close handler calls `emptyPage`, not `endWorker`; Cancel ends the worker.
  Fix: end the worker on close and after a final failure.
- **O1.5 (low) Files with the same name cannot be chosen separately in the file filter.** `src/present.js:
  433-435, 496; src/render.js:65-74`. The control passes the name and `indexOf` finds the first file.
  Fix: pass a per-file id; tell equal names apart.
- **O1.6 (low) Opening a file can fetch the page's code after the page has loaded.** `src/main.js:418-422,
  431-447, 467-475; src/worker.js:1-4`. Starting the worker asks for `src/worker.js` and its modules; a
  language change with a file open makes a new worker. Same-origin files, no log data; it can show when a
  file is opened. Fix: start the worker at load and reuse it, or promise only that no log data is sent.
- **O1.7 (medium) The integrity values of the two entry files do not pin the whole release.** `index.html:8, 74;
  src/main.js:1-3, 418-419; src/worker.js:1`. Imports and the worker are not covered; a `SHA256SUMS` beside
  the files does not prove the folder is the reviewed one. Fix: keep or sign the manifest apart; compare the
  served bytes and headers with it; protect the account.
- **O1.8 (low) The page file alone does not give the framing and transport protections.** `index.html:4;
  _headers:1-10`. On a host that does not read `_headers` the meta policy has no framing or base-URL rule and
  cannot give HSTS or a referrer policy. Fix: serve only the release; check headers on the real address,
  previews and errors included; add what a meta can carry.
- Questions: the limits of `analyse`, `framing`, `filework`; whether bidi and invisible characters are shown
  apart; whether the builder refuses unexpected files and symlinks; who can change the Pages project.

## Part 2: input (13 files, 5 findings)
- **O2.1 (medium) The limits of a pasted FIX log are applied after parsing.** `src/analyse.js:58-60;
  src/readers/index.js:11-18; src/readers/fix.js:26-38; src/limits.js:4-12`. `checkLimits` makes a UTF-8 copy
  and calls `splitMessages` before refusing; an accepted paste is split a second time; reader detection runs
  before either check. Fix: a cheap length guard first; bounded detection; one scan that stops at the budget.
- **O2.2 (medium) Gzip backpressure does not bound the total memory kept.** `src/filework.js:31-89, 94-110,
  252-285, 374-387`. Streams of all chosen files are opened and probed before scanning; probe views are
  kept; accepted expanded content stays in Blob parts for searches. No budget across the files at this
  layer. Fix: cap files, total expanded bytes and kept bytes across the import; fewer open streams at once.
- **O2.3 (medium) Delimited captures cap rows and bytes, not cells.** `src/readers/delimited.js:52-69, 93-101,
  113-137, 141-176`. A field object per cell of every accepted row. Fix: column and cell budgets while
  scanning.
- **O2.4 (low) Quoted line ends cut a delimited record short.** `src/readers/delimited.js:39-69, 145-176`.
  `Symbol,Side,ClOrdID,Note` / `ACME,Buy,A1,"first line` / `second line"`: the first physical line is taken
  as a record with Note `first line`, the rest is a column-count error. Fix: read logical records, or refuse
  them without a partial row.
- **O2.5 (low) File deduplication can drop a distinct log.** `src/filework.js:113-125, 252-258`. Two files
  with the same name, size and time but other contents: the later one is called a duplicate unread. Fix:
  keep both, or compare contents.
- Questions: the limits of `src/pieces.js`; whether delimited files are read anywhere (the worker always
  takes the FIX reader); whether digit length is capped before BigInt work.

## Part 3: analysis, texts, build tool (12 files, 9 findings)
- **O3.1 (medium) Order analysis keeps quadratic amounts of data.** `src/orderbook.js:21-38, 87-95, 161-185`.
  Reports sharing executor, OrderID and ExecID each get an array of the others; and three fills in one order
  with LastQty=1, LastPx=1, AvgPx=2 give average-price findings whose source lists grow: one, two, three.
  Reports with a right AvgPx still scan the fills so far. Fix: one shared index; sources only for findings
  that need them, capped or resolved late.
- **O3.2 (medium) Resend analysis compares every answer with every pending request.** `src/timeline.js:86-121,
  249-252, 337`. Fix: index pending requests by interval; cap the work; mark cut results as incomplete.
- **O3.3 (medium) Entry-point integrity does not verify the deployed release.** `tools/build-release.mjs:7-10,
  41-48, 56-72`. As O1.7.
- **O3.4 (medium) The builder publishes every regular file under `src`.** `tools/build-release.mjs:25-38, 56-65,
  69-72`. A stray `src/review-marker.txt` is copied and listed. Fix: build from a stated list or the import
  graph; fail on unexpected files.
- **O3.5 (low) A GapFill that starts before a request gets no credit for the overlap.** `src/timeline.js:
  116-121, 249-252`. Request 5 to 7, then a GapFill with 34=3, 123=Y, 36=8: reported as unanswered. Fix:
  intersect the intervals.
- **O3.6 (medium) A message that is not an order message can join two orders.** `src/facts.js:38-54;
  src/orders.js:31-50, 53-67`. Two NewOrderSingle 11=A and 11=B from C to E, then a BusinessMessageReject
  (35=j) the same way with 11=A and 41=B: the two orders become one. Fix: only order messages make links.
- **O3.7 (medium) The trade summary applies a cancellation to a fill that comes later.** `src/summary.js:
  21-32, 54-67, 85-91; src/orderbook.js:111-125, 245-252`. A trade cancel naming ExecID F1, then fill F1:
  the summary counts no fill and no unmatched cancel; the order book cannot resolve the same reference at
  that point. Fix: one replay rule for both.
- **O3.8 (medium) A duplicate execution can change the shown state of an order without changing its
  totals.** `src/orderbook.js:238-244, 280-287, 315-339`. Two reports sharing executor, OrderID and ExecID,
  the first a one-unit fill with state partiallyFilled, the second with state filled: the second is left
  out of the execution walk but still gives the shown state. Fix: settle duplicate ExecIDs before choosing
  the source of the state; flag duplicates that disagree.
- **O3.9 (low) Shared CompIDs can fold both directions into one.** `src/sessions.js:71-76, 101-118, 132-134;
  src/timeline.js:208-228`. Two Logout messages with 49=X and 56=X, one with 50=A, 57=B and the other with
  50=B, 57=A, under the CompID-only rule: both are given direction `ab` and `cleanEnd` stays false. Fix:
  keep the direction where the other fields tell it; otherwise say it is ambiguous.
- Questions: whether every renderer uses text sinks in both languages; the bounds on decompressed bytes,
  counts, digit length and analysis work; whether the headers are on the served page, worker files and
  error responses; who controls the Pages account and project name.
- Its closing note: the language selector accepts only `#lang=en` and `#lang=es`; both catalogues are plain
  text; the headers give framing, referrer and connection restrictions if served as written.
  "Reviewed 12 files, 9 findings."
