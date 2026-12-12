+++
key = "FXL-85"
title = "The page's own policy, the life of the worker, the list of published files"
rank = 85
blocked_by = ["FXL-84"]
labels = []
+++
Technical design section 84. PRD AC-187, AC-197, AC-198, AC-199, AC-200.

Four things the security review and the outside review left: two lines of the page's head, when the page
starts and ends its worker, and which files the builder publishes.

**The policy in the page.** `index.html` carries a policy of its own for the case that the page is served
without the headers of the release. It gets the two directives the header policy already has. Line 4 of
`index.html` becomes:

```
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
```

It stays the first element of the head, once. `cspValue` in `tools/audit-source.mjs` becomes the same value,
so that the audit accepts this policy and no other:

```
default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'
```

**No referrer.** The release sends `Referrer-Policy: no-referrer` as a header; a copy of the page served
without the headers sends the page's address to wherever a link leads. `index.html` gets one line, right
after the line `<meta charset="utf-8">`:

```
  <meta name="referrer" content="no-referrer">
```

The policy `meta` stays the first element of the head. Nothing else in `index.html` changes. The release's
page carries both because it is made from `index.html`, and the nine headers are as they are.

**The life of the worker** (`src/main.js`). A worker is fetched by the browser when it is started (its
module and the modules it imports, 30 files). Today the page starts its worker when the first file is opened, ends
it and starts another when the language changes while a file is shown, and keeps it, with the whole file in
its memory, after `Close file`. A copy of the page that is served with `cache-control: public, max-age=0,
must-revalidate` (GitHub Pages does) therefore asks the server for 30 files at each of those moments, long
after the page was loaded, which shows when a file was opened. And a closed file of 300 MB stays in memory.
From this ticket on:

- The page starts one worker when it is loaded (`new Worker(new URL('./worker.js', import.meta.url),
  { type: 'module' })`, as today), before any file is opened, and sends it nothing until a file is opened.
  The first file goes to that worker.
- When the language changes while a file is shown (not being read), the same worker is sent
  `{ type: 'open', files, language }` again (`language` only when it is not English, as today); no worker
  is ended and none is started. Until its `ready` comes the page shows the progress line and no cards, as
  it does for a first read. An answer to a view asked before the change that arrives after it is not drawn.
- `Close file` ends the worker (`terminate()`), so that the file's content is released, and starts a new
  one at once, to which the next file goes. What the ended worker may still send is not drawn.
- `Cancel`, a second file chosen during a read, and a change of language during a read end the worker as
  today, and the new worker is started at once (today it is started when the next file is opened): after
  `Cancel` the page has one new worker with nothing sent to it; a file chosen during a read goes to the
  new worker; a change of language during a read sends the `open` with the language to the new worker.
- At any moment the page has at most one worker that is not ended.
- If the worker cannot be started when the page is loaded (the constructor throws), the page starts all
  the same: no note is shown, a pasted log is decoded, and the page tries to start the worker again when a
  file is opened (and shows `main.unexpected` then if it still cannot, as since FXL-84).
- A pasted log and a change of language with no file open start no worker and send nothing to it.

What this costs, so that nobody is surprised: a page that is only pasted into still starts a worker and
fetches its files with the page; and after `Close file` or `Cancel` a new worker is fetched at once, at the
moment of the click (from the cache when the server allows it), not later when a file is opened.

**The files the builder publishes** (`tools/build-release.mjs`). Today the builder copies every file it
finds under `src`, so a file left there by accident is published and gets a hash. From this ticket on the
builder has a written list and publishes exactly that:

- `tools/build-release.mjs` exports `SOURCE_FILES`, an array of the 34 paths below, as strings with
  forward slashes.
- A build with a file under `src` (at any depth, hidden files too) that is not in the list fails: the
  command exits with a status other than 0, its error output names the path of that file (`src/stray.js`,
  `src/extra/deep/more.js`), and the destination folder is not created.
- A build with a file of the list missing fails in the same way and names it.
- Otherwise the release is as today: the 34 files, `styles.css`, `index.html`, `404.html`, `_headers` and
  `SHA256SUMS` (39 files).

```
src/analyse.js           src/filework.js      src/orderbook.js          src/sessions.js
src/core.js              src/filters.js       src/orders.js             src/summary.js
src/decimal.js           src/framing.js       src/paging.js             src/timeline.js
src/decode.js            src/groups.js        src/pieces.js             src/validate.js
src/dictionary.js        src/i18n/en.js       src/present.js            src/worker.js
src/dictionary/LICENSE   src/i18n/es.js       src/readers/delimited.js
src/dictionary/SOURCE.md src/i18n/index.js    src/readers/fix.js
src/dictionary/fix42.js  src/limits.js        src/readers/index.js
src/dictionary/fix44.js  src/main.js          src/render.js
src/execution.js         src/facts.js
```

**Existing tests.** Two existing tests hold the old value of the policy, and five hold the old life of the
worker (no worker before a file is opened, a new worker for a change of language, the same worker after
`Close file`). This ticket changes exactly the lines below (16 lines of today become 17), and no other
line of an existing test. This is the owner's written permission for them.

`test/filepage.test.js`, line 170 (the worker is started with the page (O1.6): one worker, nothing sent to it):

```
-  expect(workers).toHaveLength(0);
+  expect(workers.map(worker => worker.posts)).toEqual([[]]);
```

`test/filepage.test.js`, line 469 (the worker is started with the page (O1.6): one worker, nothing sent to it):

```
-  expect(workers).toHaveLength(0);
+  expect(workers.map(worker => worker.posts)).toEqual([[]]);
```

`test/filepage.test.js`, line 487 (Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one):

```
-  expect(worker.terminate).not.toHaveBeenCalled();
+  expect(worker.terminate).toHaveBeenCalledOnce();
```

`test/filepage.test.js`, lines 489 to 490 (Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one):

```
-  expect(choose(next)).toBe(worker);
-  expect(worker.posts.at(-1)).toEqual({ type: 'open', files: [next] });
+  const reopened = choose(next);
+  expect(reopened).not.toBe(worker);
+  expect(reopened.posts.at(-1)).toEqual({ type: 'open', files: [next] });
```

`test/filepage.test.js`, line 495 (Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one):

```
-  answer(worker, ready(worker), heartbeat('AFTER CLOSE'));
+  answer(reopened, ready(reopened), heartbeat('AFTER CLOSE'));
```

`test/page-i18n.test.js`, lines 239 to 242 (a shown file is read again in the new language by the same worker (O1.6): no worker is ended and none is started; the page asked for before the change is answered first, as the worker does, and is not drawn):

```
-  expect(old.terminate).toHaveBeenCalledOnce();
-  expect(workers).toHaveLength(2);
-  const next = workers[1];
-  expectOpen(next, selected, 'en');
+  expect(old.terminate).not.toHaveBeenCalled();
+  expect(workers).toHaveLength(1);
+  const next = old;
+  expect(next.posts.at(-1)).toEqual({ type: 'open', files: selected });
+  await present(old, stale, heartbeat('STALE WORKER'));
+  expect(get('#decode .card')).toBeNull();
```

`test/page-i18n.test.js`, lines 249 to 250 (a shown file is read again in the new language by the same worker (O1.6): there is no retired worker whose answers could still arrive):

```
-  old.emit({ type: 'failed', text: 'retired worker failed' });
-  await present(old, stale, heartbeat('STALE WORKER'));
```

`test/page-i18n.test.js`, line 271 (a read that is under way is still stopped by ending the worker, and Close file ends one too: three workers, the last with nothing sent to it):

```
-  expect(workers).toHaveLength(2);
+  expect(workers.map(worker => worker.posts.length)).toEqual([1, posts, 0]);
```

`test/page-i18n.test.js`, line 335 (the worker is started with the page (O1.6): one worker, nothing sent to it):

```
-  expect(workers).toHaveLength(0);
+  expect(workers.map(worker => worker.posts)).toEqual([[]]);
```

`test/page.test.js`, line 14 (the policy of the page has two more directives (G13)):

```
-  expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; form-action 'none'");
+  expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
```

`test/static-checks.test.js`, line 273 (the policy of the page has two more directives (G13)):

```
-  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">`);
+  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
```

Acceptance criteria
- AC1: The policy of `index.html` is the value above, in the one `meta` that is the first element of the
  head; `auditPage` accepts the page, and refuses it with the old value, without `object-src 'none'`, or
  without `base-uri 'none'`; `node tools/audit-source.mjs` exits 0.
- AC2: The page of a built release carries the same policy, and `_headers` is, byte for byte, the block of
  the nine headers as before.
- AC3: No existing line of `test/build-release.test.js` is changed, and it still fails when any one of the
  nine header values is changed in `tools/build-release.mjs` (it does today; this is only a guard).
- AC4: `index.html` has exactly one `meta` with `name="referrer"`, written as above, after the policy
  `meta` and before the first `link`; `auditPage` accepts the page; the page of a built release has it.
- AC5: With a stand-in for `Worker` that records what is constructed, posted and ended: after the page is
  loaded there is one worker (its address ends in `/src/worker.js`, its options are `{ type: 'module' }`)
  with nothing sent to it; a chosen file is sent to it as `{ type: 'open', files: [file] }`.
- AC6: With a file shown, `#lang=es` leaves one worker, not ended, whose `open` messages are
  `{ type: 'open', files: [file] }` and `{ type: 'open', files: [file], language: 'es' }`; the page shows
  the progress line and no card until the worker answers, and then the cards in Spanish; back to English
  the third `open` has no `language`.
- AC7: `Close file` ends the worker; the page then has two workers in all, one not ended, with nothing
  sent to it, and the next file is sent to that one; a `ready` from the ended worker changes nothing on
  the page.
- AC8: `Cancel` during a read, a second file during a read, and `#lang=es` during a read behave as
  described above (one live worker after each; the file or the `open` with `language: 'es'` goes to the
  newest).
- AC9: When the constructor throws at load, `main` is shown, `#file-note` is hidden, a pasted log gives
  its cards, and a file chosen after the constructor works again is sent to a worker started then.
- AC10: A pasted log and `#lang=es`, `#lang=en` with no file leave one worker with nothing sent to it.
- AC11: A built release holds exactly the 39 files; with one more file under `src` (`src/stray.js`,
  `src/i18n/notes.txt`, `src/extra/deep/more.js`, `src/.hidden`) the build exits with an error that names
  the file and the destination does not exist; with `src/worker.js`, `src/dictionary/LICENSE` or
  `src/readers/delimited.js` taken away it does the same.
- AC12: Every existing test passes; the only changes to existing tests are the lines above.

Files expected to change: `index.html`, `src/main.js`, `tools/audit-source.mjs`,
`tools/build-release.mjs`; `test/page.test.js`, `test/static-checks.test.js`, `test/filepage.test.js`,
`test/page-i18n.test.js` (the lines above); new tests.
