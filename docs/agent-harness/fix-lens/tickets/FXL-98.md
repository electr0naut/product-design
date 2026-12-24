+++
key = "FXL-98"
title = "Release: rename src/analyse.js so ad blockers do not stop the page"
rank = 98
blocked_by = ["FXL-96"]
labels = []
+++
Requested by the owner on 2026-12-24. Found while running the e100ffa release locally.

**Fault.** With uBlock Origin on its default lists, the page shows "FIX Lens did not start". The browser
console shows `Loading failed for the module with source ".../src/analyse.js"`. Turning the blocker off fixes it.

**Cause.** EasyPrivacy, on by default in uBlock Origin, has the generic rule `/analyse.js`, which blocks any
script of that name on any site. `src/analyse.js` is the only release file that matches a generic rule in
EasyList or EasyPrivacy (checked 2026-12-24).

**The change.** Rename `src/analyse.js` to `src/interpret.js` and `test/analyse.test.js` to
`test/interpret.test.js`. Update the imports in `src/main.js` and `src/filework.js` and the entry in
`SOURCE_FILES` (`tools/build-release.mjs`). No behaviour changes. Tried on a copy of e100ffa: the rebuilt
release starts and decodes a log; 1212 of 1216 tests pass, and the 4 failures are expectations that name
the file (import lists in `test/i18n.test.js` and `test/static-checks.test.js`, now in a different sorted
order) and the stored test-file hash in `test/shown-text-contract.test.js`.

Acceptance criteria
- AC1: No file in the release folder is named `analyse.js`, and no source or test file imports `analyse.js`.
- AC2: A new test checks every release file path against these generic script rules and finds no match:
  `/analyse.js`, `/analytics.js`, `/tracking.js`, `/tracker.js`, `/stats.js`.
- AC3: Every other existing test passes. Existing tests change only to name the new file or to update the
  stored hash of a test file that changed.

Files expected to change: `src/interpret.js` (renamed from `src/analyse.js`), `src/main.js`,
`src/filework.js`, `tools/build-release.mjs`, `test/interpret.test.js` (renamed), the test files that name
the module, and a new test file.
