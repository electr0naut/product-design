+++
key = "FXL-75"
title = "Move the worker source checks into the static checks"
rank = 75
blocked_by = ["FXL-74"]
labels = []
+++
**Withdrawn on 2026-12-06 (Ubay Gonzalez).** A change to tests alone has no test that fails on the old code, so the
fail-to-pass gate cannot accept it. Its cards were archived and nothing of it landed. Kept for the record.

No change of behaviour. The mutation gate mutates `src/` and must not run a test that reads the text of `src/`
(the mutation tool writes its own code into the files it changes, so such a test fails on every mutant). Today
two tests in `test/filework.test.js` end with a loop that reads source files and checks their text:
`test_worker_offline_wrapper_forwards_and_posts` (`src/worker.js`, `src/filework.js`, `src/pieces.js`,
`src/core.js`) and `test_view_search_gzip_file_matches_paste` (`src/worker.js`, `src/filework.js`,
`src/present.js`). Move those checks, unchanged, into `test/static-checks.test.js`, which the mutation gate
already leaves out.

In `test/static-checks.test.js`, add a test named `test_static_checks_worker_modules_stay_contained` that, for
each of `worker`, `filework`, `pieces`, `core` and `present`, reads `src/<module>.js` and checks what the two
loops check today: `auditSource` finds nothing; none of `importScripts`, `localStorage`, `sessionStorage`,
`indexedDB`, `cookieStore`, `caches`, `openDatabase` appears as a word; `src/worker.js` has at most 12 lines
(trailing blank lines not counted); `src/filework.js` has none of `self`, `document`, `window`, `postMessage`,
`onmessage` as a word. Then remove both loops from `test/filework.test.js`, and its `readFileSync` and
`auditSource` imports if nothing else there uses them. The rest of both tests stays as it is: the wrapper
forwarding `open` and `view` and posting the answers, and the gzip search checked against the paste with
`file.reads` empty.

Acceptance criteria
- AC1: `test/filework.test.js` does not read any file under `src/` and does not import `auditSource`.
- AC2: `test/static-checks.test.js` has `test_static_checks_worker_modules_stay_contained` with the four checks
  above, for the five modules, and it passes.
- AC3: `test_worker_offline_wrapper_forwards_and_posts` still drives the wrapper through `open` and `view` and
  checks both answers, and `test_view_search_gzip_file_matches_paste` still calls `checkSearchParity` and checks
  `file.reads`, as today.
- AC4: No file under `src/`, `index.html` or `tools/` changes. Apart from `test/filework.test.js` and
  `test/static-checks.test.js`, every existing test passes unchanged. This ticket is the owner's written
  permission to change those two test files in the way described, and in no other way.

Files expected to change: `test/filework.test.js` and `test/static-checks.test.js` only.
