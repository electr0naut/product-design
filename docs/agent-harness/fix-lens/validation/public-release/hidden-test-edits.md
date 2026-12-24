
### FXL-81

- `acc-i18n.test.js:174` — the count of entries: 263 becomes 264
  ```
  - expect(Object.keys(en).length).toBe(263);
  + expect(Object.keys(en).length).toBe(264);
  ```
- `acc-i18n.test.js:223` — hash of the English entries after the new ones
  ```
  - .toBe("670a2be5321009f8ffed4af160bbac8a9365402aeb18144c7591e2f66adfd380");
  + .toBe("cbdbc5b52457808735c849abf7e62b8225c036429bbc1644b58069f5f5d1ab8d");
  ```
- `acc-i18n.test.js:229` — hash of the Spanish entries after the new ones
  ```
  - .toBe("8e46ccda46b48ec18c61fc2b9612952a113099fc7086d107d0f2563413e8a525");
  + .toBe("2f6d5a6c60d273abb76adea8ef7a116b388960fb5c6c592229a43d12a9f1edf5");
  ```

### FXL-82

- `acc-list-pages.test.js:241` — the notes and rules drawn are those of the sessions of the shown page (O1.3); the pair that has a rule is on the last page
  ```
  - test("FXL-73 the session notes and rules under the table stay whole on every page of sessions", async () => {
  + test("FXL-73 the session notes and rules under the table are those of the shown page of sessions", async () => {
  ```
- `acc-list-pages.test.js:251` — the notes and rules drawn are those of the sessions of the shown page (O1.3); the pair that has a rule is on the last page
  ```
  - expect(rules.length).toBeGreaterThan(0);
  + expect(rules).toEqual([]);
  ```
- `acc-list-pages.test.js:255` — the notes and rules drawn are those of the sessions of the shown page (O1.3); the pair that has a rule is on the last page
  ```
  - expect(texts("#summary .pair-rule")).toEqual(rules);
  + expect(texts("#summary .pair-rule").length).toBeGreaterThan(0);
  ```
- `acc-list-pages.test.js:256` — the notes and rules drawn are those of the sessions of the shown page (O1.3); the pair that has a rule is on the last page
  ```
  - expect(texts("#summary .session-note")).toEqual(notes);
  + expect(notes).toHaveLength(200);
  + expect(texts("#summary .session-note")).toHaveLength(total - 400);
  ```

### FXL-83

- `acc-order-checks.test.js:178` — `from` holds the ten numbers the sentence names, not every fill (O3.1); the sentence is unchanged
  ```
  - 14: [["cum_qty", "CumQty is 13; the fills give 12 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 2 more).", [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]]],
  + 14: [["cum_qty", "CumQty is 13; the fills give 12 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 2 more).", [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]],
  ```
- `acc-resend.test.js:80-82` — a GapFill that starts before the range now counts for the part inside it (O3.5); the old line had `gapFill(1, 9)` counting for nothing, which is the wrong answer the review found. With `gapFill(1, 3)` the test still shows the cut at the start of the range and keeps its expected value
  ```
  - // a GapFill counts with or without PossDupFlag; one whose own number is outside the range does not
  - const plain = only(run(b(1), b(9), ask(1, 2, 5), gapFill(2, 4, []), gapFill(1, 9), gapFill(6, 9)));
  - expect(plain.resend).toMatchObject({ resent: [], gapFilled: [[2, 3]], unanswered: [[4, 5]] });
  + // a GapFill counts with or without PossDupFlag; one that starts before the range counts for its part inside it
  + const plain = only(run(b(1), b(9), ask(1, 2, 5), gapFill(2, 4, []), gapFill(1, 3), gapFill(6, 9)));
  + expect(plain.resend).toMatchObject({ resent: [], gapFilled: [[2, 3]], unanswered: [[4, 5]] });
  ```

### FXL-84

- `acc-filepage.test.js:641` — an unexpected error is told in the page's words (G9)
  ```
  - expect(q("#file-note").textContent).toContain("worker.js could not be loaded");
  + expect(q("#file-note").textContent).toBe("FIX Lens could not read the log because of an unexpected error.");
  ```
- `acc-filework.test.js:450` — an unexpected error is told in the page's words (G9)
  ```
  - expect(w.posts.at(-1)).toEqual({ type: "failed", text: "The file could not be read: gone.log" });
  + expect(w.posts.at(-1)).toEqual({ type: "failed", text: "FIX Lens could not read the log because of an unexpected error." });
  ```
- `acc-filework.test.js:474` — an unexpected error is told in the page's words (G9)
  ```
  - expect(w.posts.at(-1)).toEqual({ type: "failed", text: "moved.log has changed" });
  + expect(w.posts.at(-1)).toEqual({ type: "failed", text: "FIX Lens could not read the log because of an unexpected error." });
  ```
- `acc-pieces.test.js:296-297` — the reader stops counting one past the limit (O1.2): limit 5, so 6, not all 8 of the piece
  ```
  - messages: 8,
  - warning: `Log has ${line.length * 8} bytes and 8 message candidates; split the log into smaller chunks.`,
  + messages: 6,
  + warning: `Log has ${line.length * 8} bytes and 6 message candidates; split the log into smaller chunks.`,
  ```

### FXL-85

- `acc-filepage.test.js:276` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toEqual([]);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-filepage.test.js:286` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toEqual([]);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-filepage.test.js:407` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toEqual([]);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-filepage.test.js:663` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toEqual([]);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-filepage.test.js:693` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toEqual([]);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-filepage.test.js:739` — the policy of the page has two more directives (G13)
  ```
  - expect(html).toContain(`content="default-src 'self'; connect-src 'none'; form-action 'none'"`);
  + expect(html).toContain(`content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"`);
  ```
- `acc-i18n-page.test.js:390` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers.length).toBe(0);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-i18n-page.test.js:459` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers.length).toBe(0);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-i18n-page.test.js:470` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers.length).toBe(0);
  + expect(workers.map((w) => w.posted)).toEqual([[]]);
  ```
- `acc-i18n-page.test.js:633-635` — a shown file is read again in the new language by the same worker (O1.6): no worker is ended and none is started
  ```
  - expect(first.terminated).toBe(true);
  - expect(last()).not.toBe(first);
  - expect(last().posted[0]).toEqual({ type: "open", files: [file], language: "es" });
  + expect(first.terminated).toBe(false);
  + expect(last()).toBe(first);
  + expect(first.posted.filter((m) => m.type === "open").at(-1)).toEqual({ type: "open", files: [file], language: "es" });
  ```
- `acc-i18n-page.test.js:643` — a shown file is read again in the new language by the same worker (O1.6): no worker is ended and none is started
  ```
  - expect(last().posted[0]).toEqual({ type: "open", files: [file] });
  + expect(first.posted.filter((m) => m.type === "open")).toEqual([{ type: "open", files: [file] }, { type: "open", files: [file], language: "es" }, { type: "open", files: [file] }]);
  ```
- `acc-keep.test.js:172` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - test("Close file keeps the worker: the next file goes to the same one", async () => {
  + test("Close file ends the worker: the next file goes to a new one", async () => {
  ```
- `acc-keep.test.js:182` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - expect(w.terminated).toBe(false);
  + expect(w.terminated).toBe(true);
  ```
- `acc-keep.test.js:184-186` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - expect(workers.length).toBe(1);
  - expect(w.posted.at(-1).type).toBe("open");
  - expect(w.posted.at(-1).files[0].name).toBe("next.log");
  + expect(workers.length).toBe(2);
  + expect(last().posted.at(-1).type).toBe("open");
  + expect(last().posted.at(-1).files[0].name).toBe("next.log");
  ```
- `acc-page.test.js:5` — the policy of the page has two more directives (G13)
  ```
  - const CSP = "default-src 'self'; connect-src 'none'; form-action 'none'";
  + const CSP = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  ```
- `acc-release.test.js:50` — the files of `src` are a written list (O3.4): with the list read from the folder, a stray file under `src` was published and the test agreed
  ```
  - const source = ['styles.css', ...listed('.', 'src')];
  + const source = ["styles.css", ...[
  + "src/analyse.js",
  + "src/core.js",
  + "src/decimal.js",
  + "src/decode.js",
  + "src/dictionary.js",
  + "src/dictionary/LICENSE",
  + "src/dictionary/SOURCE.md",
  + "src/dictionary/fix42.js",
  + "src/dictionary/fix44.js",
  + "src/execution.js",
  + "src/facts.js",
  + "src/filework.js",
  + "src/filters.js",
  + "src/framing.js",
  + "src/groups.js",
  + "src/i18n/en.js",
  + "src/i18n/es.js",
  + "src/i18n/index.js",
  + "src/limits.js",
  + "src/main.js",
  + "src/orderbook.js",
  + "src/orders.js",
  + "src/paging.js",
  + "src/pieces.js",
  + "src/present.js",
  + "src/readers/delimited.js",
  + "src/readers/fix.js",
  + "src/readers/index.js",
  + "src/render.js",
  + "src/sessions.js",
  + "src/summary.js",
  + "src/timeline.js",
  + "src/validate.js",
  + "src/worker.js",
  + ]];
  ```

## Second fix round (staged 2026-12-10, not in `acceptance/` yet)

Each folder `staged-tests/at-FXL-NN/` holds the hidden files to put into `acceptance/` when FXL-NN is
loaded: edited copies of existing files (each built on the copy the ticket before left) and new files.
No test is renamed or removed, so nothing is retired.

| Ticket | Existing hidden tests whose expectation changes | New hidden files (tests) |
|---|---|---|
| FXL-87 | `acc-i18n` (3: entry count and two hashes), `acc-i18n-logic` (1), `acc-i18n-page` (1), `acc-i18n-present` (1): the refusal of a paste over the byte limit | `acc-paste-bytes` (11) |
| FXL-88 | `acc-filepage` (2), `acc-filespage` (1), `acc-keep` (2), `acc-worker-life` (2): Close file and Cancel ask the worker to close; a test that would leave a close unanswered answers it | `acc-close-work` (16), `acc-close-page` (30) |
| FXL-89 | `acc-i18n` (3) | `acc-resend-runs` (32) |
| FXL-90 | `acc-i18n` (3) | `acc-cancel-ahead` (50) |
| FXL-91 | `acc-headers-meta` (3), `acc-page` (1), `acc-filepage` (1): the page's policy | `acc-policy-meta` (12), `acc-vendor-hashes` (13) |
| FXL-92 | `acc-i18n` (3), `acc-caps` (1: the widest decoded message has 100,000 fields) | `acc-limit-fields` (18), `acc-limit-cells` (11), `acc-limit-members` (8), `acc-limit-numbers` (15) |

Checked on the reference changes, one on top of the other, on the landed code of FXL-86:

- The present hidden suite (1,184 tests) at each step: 6, 13, 13, 13, 18 and 19 tests fail, and they are
  exactly the tests edited above; no other hidden test changes.
- With the staged files of each step and the steps before it in place, the staged files pass at every
  step (114, 205, 237, 287, 325 and 397 tests).
- The whole hidden suite with every staged file, on the last step: 1,400 of 1,400 in 95 files.
- The eleven new files on the landed code: 157 of 216 tests fail, in every one of the eleven files. The
  59 that pass there hold behaviour that must stay.

The new files were made from the reference tests of each ticket, with the two shared helpers written
into them so that they lean on no helper of the repository. `acc-vendor-hashes` reads
`vendor/orchestra/`, which exists in the product repository.
