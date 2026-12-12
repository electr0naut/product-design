# FIX Lens: hostile inputs and renderer review (Sonnet)

Scope: src/render.js, present.js, pieces.js, main.js, worker.js, filework.js, i18n/*, readers/*, index.html, _headers, built release folder. Tried with Chromium via Playwright, served with the _headers CSP/COOP/COEP (serve.py, port 8791), and also with a plain `http.server` (no _headers; only the meta CSP) to check the code on its own. Scratch scripts: /tmp/claude-0/-home-user/d6d423f6-9234-5d1f-a6b3-753ec87bbba1/scratchpad/sonnet-review/ (t1.cjs, t2.cjs, t3.cjs, dosf.cjs, gen.py, fuzz.cjs; screenshots s1.png, s2.png).

No finding of type (a) XSS/markup/CSS/link injection, (c)-network or (d) storage. Findings are one real spoofing issue (F1) and two availability issues (F2, F3).

## F1. Bidi override and other control characters in file names and log values are displayed raw; file name and size line can be spoofed (medium)

Files: src/main.js:442 (`fileLabel.textContent = t('main.fileLabel', {name, ...})`, also 385 `readyLabel`, 331, 306 `fileRow`, 253-254 `note(...)` which receives `error.message`/`answer.reason` built from `file.name` in filework.js:26, 175, 270-272, 289, 335), src/render.js:5-11 (`add()`), :190 (timeline `detail`, `ids`), :207-250 (card values). Nothing in src/** strips or escapes U+202A-202E, U+2066-2069, U+200E/F, U+061C, U+2028/9, U+0085, C0/C1 controls. (grep for any sanitising: none.)

Reproduce (reproduced): serve the release folder, then in Playwright
`page.setInputFiles('#file-input', {name:'ok‮gnp.log', mimeType:'text/plain', buffer: <any FIX log>})`
(script t2.cjs, screenshot s1.png). The file line shows `ok [Close file] segassem 2 ,setyb 622 ,gol.png`: the visible file name reads as `...png` (real name ends `.log`) and the size/message text is reversed gibberish. The RLO is never closed, so it reorders the rest of the line, including the text the page adds itself (byte count, message count). The same in the multi-file list (`a‮b<i>.log, 684 bytes...` reordered) and in the refusal note (`‮gnp.txt‬ evil is damaged...`). Spanish identical.
Log values: a FIX log with `49=BUYER‮` renders in the timeline (s2.png, text `BUYER‮ → SELL`) as `BUYERLLES →`; `11=ORD‮123‭ABC` renders `ORDABC321`. The override leaks across sibling spans in the same timeline row (`.event` li is a single bidi paragraph), so a hostile sender/target/ID scrambles the direction arrow, session names and neighbouring cells. Table cells in the card are separate paragraphs, so there the damage stays in the cell.

Harm: a log or file the victim opens can present a different file name/extension (e.g. appears as `.png`/`.pdf`), reorder the sender/receiver arrow, and make order IDs read differently than the real value (the IDs are what the user then compares with other systems). Also hides the "N messages / N bytes" the page itself writes. No code execution.
Severity: medium. Cheap and reliable; plausible in the stated threat model (hostile file name, any bytes), but impact is deception of a human, not compromise.
Fix: pass every value that comes from input (file names, field values, session/ID text, error text that embeds a name) through one function used at the display boundary (the `add()` helper plus the few direct `textContent` assignments in main.js) that replaces bidi controls, C0/C1 controls (except tab if wanted), U+2028/2029, U+FEFF and lone surrogates with a visible escape such as `‮` or U+FFFD. Also wrap names in `<bdi>`/`unicode-bidi: isolate` as a second layer (isolation alone does not fix the name looking like `.png`, because the override still reverses inside the isolate; the escape is the real fix). Test with the file name above and the `49=BUYER‮` log.

## F2. One huge message (many fields) freezes the tab; a ~5 MB file crashes it (medium)

Files: src/render.js:207-250 (`drawCard` builds one table row and four cells per field, unpaged); src/pieces.js / framing.js accept any number of fields per message (limit is per bytes 1 GiB and messages 500,000, not fields). Paging (paging.js PAGE_SIZE 200) applies to messages only.

Reproduce (reproduced), `python3 gen.py fields N d/f.log` (one valid FIX message `35=D` with N extra `5xxx=v` fields), open with `#file-input` (dosf.cjs measures main-thread blocking):
- N=150,000 (about 1 MB): main thread blocked 8.2 s.
- N=300,000 (about 2 MB): blocked 19.4 s.
- N=700,000 (4.9 MB): Chromium `PAGE CRASH` ("Target crashed"; also an out-of-memory kill in this 16 GB sandbox).
Pasting is the same on the main thread (100,000 fields: about 6 s decode; 10 MB paste limit allows far more). The decoding itself happens in the worker for files; the freeze is the render of the one card and the transfer/structured clone of the presented object (main thread).
Harm: a small hostile file makes the tab unresponsive or crashes it. No data loss (nothing stored).
Severity: medium (availability only, victim must open the file, tab reload recovers; but a few MB is enough and the page promises to read untrusted logs).
Fix: cap fields per message (say 2,000, refuse the message with a "too many fields" error in framing.js, as is done for bytes/messages) and/or page the field table in drawCard with a "show more" control; apply the same cap to groups/repeat entries (the group case 20,000 entries took 2.6 s, nested 20,000 took 10 s; linear but heavy).

## F3. Gzip expansion to the limit ends in a raw engine error after ~50 s (low)

Files: src/pieces.js:18-43 (`framingTexts` / `chunks.join`), src/filework.js:378-384 (every decompressed piece also kept in a `Blob`), limit in pieces.js:5 (1 GiB).

Reproduce (reproduced): gzip 1000 MiB of `A` with no line break (4.5 MB .gz), open it. After 48.6 s the page shows the untranslated engine text `Invalid string length` in `#file-note` (via `emptyPage(); note(error.message)`); page stayed responsive (max main-thread block 66 ms). 200 MB of `A` (0.9 MB .gz, plain or gz) completes in 12.6 s with "0 messages". The 1 GiB limit is the intended guard, but a file that stays below it can still reach a single JS string/array limit first, and memory use (pending buffer plus retained Blobs) is a large fraction of the budget.
Harm: long wait, confusing error text, high memory for a 4 MB file. No freeze.
Severity: low.
Fix: lower the decompressed byte limit (e.g. 256 MiB) or cap the length of a single line/pending window (a "line too long" refusal at e.g. 16 MiB with no LF), and map unexpected errors to a catalog message.

## Notes (no action required)

- N1. `src/main.js:421-424` the worker `error` handler and `send()` catch show `event.message`/`error.message` unlocalised. Only reachable through F3-type engine errors; no attacker-controlled markup (textContent).
- N2. `index.html` meta CSP (`default-src 'self'; connect-src 'none'; form-action 'none'`) is weaker than the header CSP (no `object-src`, `base-uri`, `frame-ancestors`), but it is only a fallback; the header covers all of that. With the meta CSP alone and no header, my injection and request tests still passed (see below).
- N3. `isCatalogText` / `titleOf` (present.js:285-300) replace a user value equal to the catalog "unknown value" text by the localised string; harmless equivalence, not a spoof of any finding/state.

## Areas checked and found sound

- DOM sinks: no `innerHTML`, `outerHTML`, `insertAdjacent*`, `document.write`, `eval`/`Function`, `setAttribute`, `href`/`src` assignment, `createObjectURL`, `fetch`/XHR/WebSocket/`postMessage` to a window, anywhere in src/** (grep). All input text goes through `textContent`/`createTextNode` in render.js `add()` and main.js; class names come from fixed whitelists (render.js `drawStats`, `pagerNav`, `eventClass`, `GROUP_DEPTH_CLASSES`); no `style` attribute or CSS from data; static CSS only. Tried `<img src=x onerror=...>`, `<script>`, quotes, `{count}`, `$&` in every field value, file name (single and multi file, gzip refusal, capture refusal), delimited column headers: no new element/attribute/handler (DOM count of img/script/iframe/on* = 0), no dialog, zero requests beyond `/`, `/src/*`, `/styles.css`, English and Spanish (t1.cjs). Same result served without `_headers` (meta CSP only), so the code is safe without the header CSP.
- i18n `t()`: single-pass replace with callback (no `$` patterns, no re-expansion of inserted values); keys never come from input; en/es placeholder sets identical; `#lang=` accepts only the exact two values, no other fragment is read.
- Prototype-key inputs: SenderCompID/TargetCompID/ClOrdID/Symbol/Account set to `__proto__`, `constructor`, `toString`, `hasOwnProperty`, `valueOf`, and the same as CSV column names; all lookups use `Object.hasOwn`/Map; clicked every session/order/pair button; no error (t3.cjs).
- Network and storage: no request except the page's own files, `connect-src 'none'`; `localStorage`, `sessionStorage`, cookies all empty after decode, file open, language switch, search.
- Links: only the two static `#lang=` anchors exist; log data cannot create an anchor or form.
- Drop handler: only acts when the drag carries Files, no navigation to dropped files.
- Worker: module worker from same origin; messages only structured data; gzip handled with `DecompressionStream` with bounded feed; corrupt gzip gives the "damaged" refusal; capture/binary files refused by sniffing; 200 MB no-newline input handled without blocking the UI.
- Robustness fuzz: 150 mutated FIX inputs (paste, one file, two files; control chars, NULs, `^A`, `<SOH>`, `{x}` placeholders, lone surrogates, odd group counts) with all buttons, search and a language switch exercised: 0 page errors, 0 console errors (fuzz.cjs).
- 100,000 small messages (10 MB, files): about 5-8 s, main thread blocked at most 0.4 s; paste limits (10 MB / 10,000 messages) enforced.
- Release folder: SHA256SUMS and integrity attributes present; 404.html static with no scripts.

## Questions

- None with open reproduction. (Whether Cloudflare Pages applies `_headers` to the custom `404.html` response was not testable here.)
