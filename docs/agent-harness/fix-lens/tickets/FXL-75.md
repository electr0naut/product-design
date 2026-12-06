+++
key = "FXL-75"
title = "Move the worker source checks into the static checks"
rank = 75
blocked_by = ["FXL-74"]
labels = []
+++
No change of behaviour. The mutation gate mutates `src/` and must not run a test that reads the text of `src/`
(the mutation tool writes its own code into the files it changes, so such a test fails on every mutant). Today
the end of `test_worker_offline_wrapper_forwards_and_posts` in `test/filework.test.js` reads
`src/worker.js`, `src/filework.js`, `src/pieces.js` and `src/core.js` and checks their text. Move those checks,
unchanged, into `test/static-checks.test.js`, which the mutation gate already leaves out.

In `test/static-checks.test.js`, add a test named `test_static_checks_worker_modules_stay_contained` that, for
each of `worker`, `filework`, `pieces` and `core`, reads `src/<module>.js` and checks exactly what the loop
checks today: `auditSource` finds nothing; none of `importScripts`, `localStorage`, `sessionStorage`,
`indexedDB`, `cookieStore`, `caches`, `openDatabase` appears as a word; `src/worker.js` has at most 12 lines
(trailing blank lines not counted); `src/filework.js` has none of `self`, `document`, `window`, `postMessage`,
`onmessage` as a word. Then remove the loop from `test_worker_offline_wrapper_forwards_and_posts`, and the
`readFileSync` and `auditSource` imports from `test/filework.test.js` if nothing else there uses them. The rest of
that test (the wrapper forwarding `open` and `view` and posting the answers) stays as it is.

Acceptance criteria
- AC1: `test/filework.test.js` does not read any file under `src/` and does not import `auditSource`.
- AC2: `test/static-checks.test.js` has `test_static_checks_worker_modules_stay_contained` with the four checks
  above, for the four modules, and it passes.
- AC3: `test_worker_offline_wrapper_forwards_and_posts` still drives the wrapper through `open` and `view` and
  checks both answers, as today.
- AC4: No file under `src/`, `index.html` or `tools/` changes. Apart from `test/filework.test.js` and
  `test/static-checks.test.js`, every existing test passes unchanged. This ticket is the owner's written
  permission to change those two test files in the way described, and in no other way.

Files expected to change: `test/filework.test.js` and `test/static-checks.test.js` only.
