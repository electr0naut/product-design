# FIX Lens: security review before publishing (Claude Opus, whole scope, threat model first)

Copied by the reviewing session from the reviewer's answer of 2026-12-07 (the reviewer could not write the
file itself). Target: the landed tree at FXL-80 and the release folder built from it. Method: the
`spec-security-review` frontend XSS and supply-chain tracks; every path from input to the DOM read; tested in
Chromium (Playwright) against the release served with its `_headers`; benchmarks in Node against `src/`.
Scripts and inputs: `opus-review/` in the session scratchpad (`gen.mjs`, `bench.mjs`, `filebench.mjs`,
`mkfiles.mjs`, `dos.mjs`, `uniq2.mjs`, `xss.mjs`).

**Result: no XSS, no code execution, no leak path.** Three denial-of-service faults reproduced, each within
the stated limits (10 MB / 10,000 messages pasted, 1 GB / 500,000 messages in a file).

## Findings

### F1 (medium): every filter list is drawn with one `<option>` per distinct value, with no cap
- Where: `src/present.js:494` (`shared.options ??= filterOptions(result.decoded)`), `:67-71` (`filtersOf`);
  `src/render.js:65-75` (`drawSelect`), run on every `draw()`.
- Reproduce: 200,000 Heartbeats with distinct values in tags 1, 49, 50, 56 and 57 (20 MB), opened as a file,
  then "Next page".
- Reproduced: first render 32.6 s, 1,000,008 options in the DOM, next page 26.7 s; main thread unresponsive
  over 5 s three times in a row; Chromium about 6.0 GB.
- Harm: the tab is unusable; every click costs 20 to 30 s; Cancel and Close cannot answer. Availability only.
- Fix: cap the options per select (for example 500) with a note, or a text box matched in the worker; draw the
  filter panel only when the options change.

### F2 (medium): repeated execution ids make the duplicate lists grow quadratically
- Where: `src/orderbook.js:21-39` (`duplicates`), line 36:
  `for (const number of numbers) also.set(number, numbers.filter(other => other !== number));`
  then text per card at `src/present.js:326` (`alsoSentence`).
- Reproduce: 60,000 ExecutionReports with the same 37=O1 / 17=E1 and different 34 (8.4 MB), opened as a file.
- Reproduced: page crashed at 16.1 s (V8 out of memory in the worker took the renderer down). Pasted, 10,000
  such messages (1.4 MB, within limits): analyse 3.5 s, present 1.7 s, heap 938 MB, on the main thread.
- Harm: tab crash from an 8 MB file. Nothing leaks.
- Fix: one shared list per key, leaving out the card's own number when presenting; cap the displayed list
  ("and N more").

### F3 (medium): a message card draws every field, with no cap
- Where: `src/present.js:309` (`cardOf`), `src/render.js:228-243` (`drawCard`); `src/limits.js` bounds bytes
  and message count, not fields per message.
- Reproduce: one valid NewOrderSingle with N empty `58=` fields, pasted.
- Reproduced: 50,000 fields (200 KB) blocked 0.9 s; 200,000 (800 KB) 2.9 s; 600,000 (2.4 MB) 9.8 s then the
  page was killed for memory (5.3 GB); 1,200,000 (4.8 MB) crashed at 36 s.
- Fix: draw at most a set number of fields per card plus "N more fields not shown"; optionally refuse a
  message with more than a set number of fields.

### F4 (low): resend-request matching is O(requests x messages) in the worker
- Where: `src/timeline.js:116-122` (`recordAnswer` loops over every pending request for each PossDup or
  GapFill message; requests stay pending until a reset).
- Reproduced in Node on the real `createFileWork`: N/2 ResendRequests (7=1, 16=0) then N/2 PossDup
  heartbeats: 2.0 s at 20,000, 6.1 s at 40,000, 20.8 s at 80,000. About 13 minutes at 500,000 by extrapolation.
- Harm: the worker is busy for long; the page answers and Cancel ends the worker.
- Fix: index pending requests by range, or cap pending requests per stream.

### N1 (note): text too long after decompression shows the raw engine error
- 1 MB of gzip expanding to 1023 MiB of one line ends after about 50 s with `Invalid string length`, in
  English on the Spanish page too; about 2.4 GB; the page recovers. Cause: `framingTexts` in `src/pieces.js`
  joins a line that never ends. Fix: refuse a line longer than a set length with a catalogue message.
- The same size in short lines finished with "0 messages": the 1 GB limit holds.

## Questions (not reproducible from here)
1. Cloudflare account: second factor on, no extra members, no API tokens beyond what is needed?
2. Project name reuse: if the Pages project is deleted, someone else can claim the name; keep the project.
3. Every direct upload stays live at `<hash>.<name>.pages.dev`; a faulty version stays reachable until that
   deployment is deleted.
4. Web Analytics must stay off.
5. Upload integrity: rebuilt from `git archive HEAD`, byte-identical to the release folder, `sha256sum -c`
   passes. After deploying, fetch every path and compare with `SHA256SUMS`, and check the live headers.

## Checked and sound
- All DOM sinks: no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `setAttribute`,
  `href`/`src` assignment, `eval`, `Function` or dynamic `import()`; values reach the DOM as text only.
- XSS reproduced-negative in both languages: payloads in every header and body field, MsgType, groups, reject
  texts, CSV header and cells, two file names, the search box and `#lang=`: 0 injected nodes, no dialogs.
- Translations: single-pass substitution with a callback; 253 keys with matching placeholders; no markup.
- `#lang`: only `#lang=en` and `#lang=es`; the hash is never written to the DOM.
- No `message` listener on `window`; the worker talks only to its own module.
- Privacy: no request beyond the page's files; no storage; nothing of the log in the address.
- Headers and policy as designed; no mixed content.
- Regular expressions anchored or linear; adversarial 10 MB inputs each under about 2.5 s; limits before analysis.
- Gzip streamed with backpressure; 1 GB limit applies; captures, NUL and binary refused at sniffing.
- Build tool: Node built-ins only, refuses symlinks, writes only to a new folder; integrity values recomputed
  and right; `node_modules` not shipped.

Not covered: the real Cloudflare account and project settings, and the live response headers. Crash
thresholds for F1 and F3 are lower in this sandbox (memory capped near 5.3 to 6 GB) than on a desktop.
