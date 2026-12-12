+++
key = "FXL-89"
title = "A resend request answered in very many separate runs is counted, not listed"
rank = 89
blocked_by = ["FXL-88"]
labels = []
+++
PRD v3.3, AC-208. Technical design section 88.3. Approved by the owner on 2026-12-11.

Finding G6, left open by the fix round. Technical design section 28 and section 82 ("What is left: a
request whose reading itself has many runs ..."). PRD AC-081, which this ticket changes for one case, and
AC-182 and AC-193, which it makes true for one more kind of log (see "What this changes in the
documents").

Every ResendRequest event names every separate run of numbers that answered it: in its `detail` text
(`asked 1 to 50; resent 2, 4, 6, ...; not answered 1, 3, 5, ...`) and in its `resend` object. Since FXL-83
the matching itself no longer compares every answer with every request, but the answer that is written
down still has one entry for each request and each run. A log of R requests that are each answered in K
separate runs therefore holds R times K runs, as text and as numbers, whatever the matching costs.

The log that shows it: N / 2 ResendRequests of one side, each for 1 to N + 10, then N / 2 Heartbeats of
the other side with `43=Y`, numbered 2, 4, 6, ... (every second number, so no two of them join into one
run). Measured in Node on the code after FXL-86, read as a file (from the `open` to the `ready`):

| N | Size | Before this ticket | Reference build of this ticket |
|---|---|---|---|
| 10,000 (inside the paste limit of 10,000 messages) | 868 KB | 14.0 s, 3.9 GB | 0.4 s to 0.5 s, 142 MB |
| 500,000 (the file limit) | 44.6 MB | not measured (20,000 already ran out of memory in the finding) | 17.8 s to 18.0 s, 2.3 GB |

(Memory is the highest resident size of the Node process. In the last row almost all of the time and
memory is what any log of that many messages costs: an earlier measurement of 500,000 Heartbeats with no
ResendRequest among them took 15.6 s and 2.1 GB on the same machine.)

From this ticket on a request that was answered in **more than 20 separate runs** is told how many runs
there were and whether any number of its range was left without an answer, and the runs are not listed.
A request answered in 20 runs or fewer is written exactly as today.

**What counts as a run.** The runs are the ones the `resend` object of today would list as `resent` and
as `gapFilled` for the request, counted together: the separate runs of resent numbers in `begin` to `to`,
plus the separate runs of gap-filled numbers in `begin` to `to`. So:

- consecutive resent numbers are one run, however many they are;
- a gap-filled run right next to a resent run is a run of its own (they are listed apart today);
- a GapFill with resent numbers inside it is cut into the gap-filled runs between them, as today;
- numbers outside `begin` to `to` do not count, and a run that the range cuts counts once;
- the runs that were not answered are not counted (there is at most one more of them than of the
  others);
- as today, only answers that come after the request count for it, so two requests for the same range
  can have different counts.

**Whether every number was answered.** A request has every number answered when each number of `begin`
to `to` was resent or gap-filled by an answer that counts for it; that is, when the `resend` object of
today would have an empty `unanswered` list. Numbers outside `begin` to `to` do not matter. One number
without an answer, at either end of the range or inside it, is enough for "some".

**The texts** (`src/i18n/en.js`, `src/i18n/es.js`). Two new entries in each file, in this order, right
after the line of `'timeline.notAnswered'`:

```
  'timeline.tooManyRuns': 'answered in {count} separate runs, too many to list; every number was answered',
  'timeline.tooManyRunsGaps': 'answered in {count} separate runs, too many to list; some numbers were not answered',
```
```
  'timeline.tooManyRuns': 'respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta',
  'timeline.tooManyRunsGaps': 'respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta',
```

`{count}` is the number of runs, written with digits only, as the other numbers of a `detail` are. No
other entry changes. The catalogue files have two lines more each; their pinned hashes and the pinned
number of entries change (below).

**The event** (`src/timeline.js`). For a request answered in more than 20 runs:

- `detail` is the part that says what was asked, as today (`timeline.asked` or `timeline.askedLatest`),
  then `; `, then one of the two new texts, `timeline.tooManyRuns` when every number was answered and
  `timeline.tooManyRunsGaps` when not:
  `asked 1 to 22; answered in 22 separate runs, too many to list; every number was answered`,
  `asked 1 to 50; answered in 21 separate runs, too many to list; some numbers were not answered`,
  `asked 1 to the latest (60); answered in 21 separate runs, too many to list; some numbers were not answered`,
  `pidió de 1 a 50; respondida en 21 tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta`.
- `resend` is `{ begin, end, to, resent: null, gapFilled: null, unanswered: null, runs, allAnswered }`,
  with the keys in that order; `begin`, `end` and `to` are as today, `runs` is the count and
  `allAnswered` is `true` or `false`. The three lists are `null`, not empty: an empty list says "none",
  and that is not what is known here.

For a request answered in 20 runs or fewer `detail` and `resend` are byte for byte what they are today;
`resend` has no `runs` key and no `allAnswered` key.

**The work.** The count must not be taken by making the list. `resendCoverage` in `src/timeline.js`
already keeps, for the answers that come after a request, a tree over the ends of all ranges; the
reference build of this ticket keeps in each node of that tree the number of resent runs and of
gap-filled runs below it and what stands at its two edges, so the runs of a range are counted on the way
down, in a number of steps that grows with the logarithm of the answers. Only a request with at most 20
runs is then listed. Whether every number was answered comes from the same tree in the same number of
steps: each node already keeps the lowest level below it (not answered, gap-filled, resent), and the
lowest level over the range of the request says it. It must not be taken by making the list of the
numbers without an answer either. Another way is yours to choose if it holds the criteria below. With R requests and A
answers, all of `finishRequests` must cost in the order of (R + A) log A, plus at most 41 listed runs
for each request; it must not grow with R times the number of runs.

**Who reads it.** Nothing in `src/` reads the `resend` object; it is part of what `analyse` returns.
What is shown comes from `detail`:

- the timeline row of the request (`present`, then `span.detail` in `src/render.js`) shows the text
  above; the row has no `span.answer` and no `warn`, `gap` or `reject` class, as the row of any
  ResendRequest today;
- the sessions panel still counts the request as one of the session's `Resends`;
- a log opened as a file shows the same row as the same log pasted.

Nothing else on the page says "answered" or "not answered" about a ResendRequest as a whole, so no
count on the page changes its meaning.

**How growth is measured.** No test measures time. As in FXL-83, two counts are taken while `analyse`
reads the log above with N = 1,000 and with N = 2,000, and each count for 2,000 must be at most 2.5
times the count for 1,000:

- *what is kept*: everything that can be reached from what `analyse` returns (the entries of every
  array, map and set, the properties of every other object, each object counted once, and the characters
  of every string);
- *the work on arrays*: the number of values given to each `push`, one for each step of an array
  iterator, and the length of the array plus one for each call of `map`, `join`, `slice`, `concat`,
  `filter` and `forEach`.

| Count | Before this ticket | Reference build |
|---|---|---|
| what is kept | 4.00 | 2.01 |
| the work on arrays | 3.88 | 2.00 |

The second count sees the work only when it is done with those methods; do not take a pass of it as
proof, and do not hide such work in indexed loops. The reviewer measures time after the ticket lands
(the table at the top).

Acceptance criteria
- AC1: `timeline.tooManyRuns` and `timeline.tooManyRunsGaps` are, in `en` and in `es`, the four texts
  above, the two entries after `timeline.notAnswered` in that order; both catalogues still have the same
  keys in the same order and the same placeholders in every entry.
- AC2: A request for 1 to 50 answered by the numbers 2, 4, ..., 40 sent again (20 runs) reads
  `asked 1 to 50; resent 2, 4, ..., 40; not answered 1, 3, ..., 39, 41-50` with every number written
  out, and its `resend` is `{ begin: 1, end: 50, to: 50, resent: [[2, 2], ..., [40, 40]], gapFilled: [],
  unanswered: [[1, 1], ..., [39, 39], [41, 50]] }` with exactly these six keys in this order.
- AC3: The same request answered by 2, 4, ..., 42 (21 runs) reads
  `asked 1 to 50; answered in 21 separate runs, too many to list; some numbers were not answered`, and
  its `resend` is `{ begin: 1, end: 50, to: 50, resent: null, gapFilled: null, unanswered: null,
  runs: 21, allAnswered: false }` with exactly these eight keys in this order.
- AC4: With the language `es` that detail is `pidió de 1 a 50; respondida en 21 tramos separados,
  demasiados para listarlos; algunos números no tuvieron respuesta`. After a Heartbeat numbered 60 of
  the other side, the request `7=1|16=0` answered the same way reads `asked 1 to the latest (60);
  answered in 21 separate runs, too many to list; some numbers were not answered`.
- AC5: Eleven resent runs and ten gap-filled runs give `runs: 21`; ten and ten are listed, ten in
  each list. Eleven resent numbers each followed by one gap-filled number (the numbers 1, 3, ..., 21
  sent again and the GapFills `34=2|36=3`, `34=4|36=5`, ..., `34=22|36=23`; nothing between them) give
  `runs: 22`. The GapFill `34=1|36=44` and the numbers 1, 5, ..., 41 sent again give `runs: 22` for a
  request for 1 to 43.
- AC5a (every number answered): the request for 1 to 22 answered by the 22 runs of AC5 reads
  `asked 1 to 22; answered in 22 separate runs, too many to list; every number was answered` and its
  `resend` is `{ begin: 1, end: 22, to: 22, resent: null, gapFilled: null, unanswered: null, runs: 22,
  allAnswered: true }`; in `es` the detail is `pidió de 1 a 22; respondida en 22 tramos separados,
  demasiados para listarlos; todos los números tuvieron respuesta`. After a Heartbeat numbered 22 of the
  other side, the request `7=1|16=0` answered the same way reads `asked 1 to the latest (22); answered
  in 22 separate runs, too many to list; every number was answered`.
- AC5b (one number is enough): a request for 1 to 23 answered by the same 22 runs has `runs: 22,
  allAnswered: false`; the request for 1 to 22 with the first answer (number 1) left out has `runs: 21,
  allAnswered: false`; with the GapFill of number 12 left out, the same.
- AC5c (only the range counts): the same pattern moved up by one (2, 4, ..., 22 sent again, GapFills of
  3, 5, ..., 23) answers a request for 2 to 23 with `runs: 22, allAnswered: true`, also when a request
  for 1 to 30 stands before it in the log (that one has `runs: 22, allAnswered: false`). The GapFill
  `34=1|36=44` with the numbers 1, 5, ..., 41 sent again gives `allAnswered: true` for a request for 1
  to 43 and `false` for a request for 1 to 44.
- AC5d (only answers after the request count): a request for 1 to 22, the number 1 sent again, a second
  request for 1 to 22, then the other 21 runs of AC5: the first has `runs: 22, allAnswered: true`, the
  second `runs: 21, allAnswered: false`.
- AC6: The numbers 1 to 40 sent again, one message each, are listed as `resent: [[1, 40]]`. Of the 30
  runs 2, 4, ..., 60 a request for 1 to 40 holds 20 and lists them. After a request for 1 to 45, the
  numbers 2, 4, ..., 40 sent again and the GapFill `34=42|36=50` give `runs: 21`.
- AC7: A request for 1 to 50, the numbers 2 to 32 (every second) sent again, a second request for 1 to
  50, then 34 to 42 (every second) sent again: the first request has `runs: 21`, the second reads
  `asked 1 to 50; resent 34, 36, 38, 40, 42; not answered 1-33, 35, 37, 39, 41, 43-50`. Two requests for
  the same range before the same 21 runs have two different `resend` objects that are equal.
- AC8: For logs made at random of requests, GapFills and resent messages (each message different from
  every other, since a byte-for-byte repeat answers nothing), every request agrees with a matching done
  number by number: with at most 20 runs its three lists, with more its `runs`, its `allAnswered` and
  the text its detail ends with. All these kinds occur among them: listed; counted with numbers left
  out; counted with every number answered; counted with only its first or its last number left out.
- AC9: For the log of AC3: the session has `resends: 1`; the row of the request that `present` gives
  has the detail of AC3, `answer: null`, `unanswered: false`, `warn: false`, `gap: false`; the page
  draws one `li.event` for it with the classes `event session`, that text in `span.detail` and no
  `span.answer`; and the same log opened as a file gives the same row.
- AC10: For the log at the top with N = 1,000 and N = 2,000, both counts described above are at most 2.5
  times; every request of both logs reads
  `asked 1 to <N + 10>; answered in <N / 2> separate runs, too many to list; some numbers were not
  answered` and has `runs` N / 2 and `allAnswered: false`.
- AC11: `node --test test/i18n-catalog-bytes.check.js` passes and `node tools/audit-source.mjs` exits 0.
- AC12: Every existing test passes; the only changes to existing tests are the twelve lines named below.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer).

- PRD AC-081 (lines 323 to 326) says: "The event shows the range asked, which numbers were resent,
  which were gap-filled, and which were never answered in the log." From this ticket on a request
  answered in more than 20 separate runs shows the range asked, the number of runs and whether any
  number was never answered, and none of the three lists. AC-081 needs that case written in.
- PRD AC-182 (lines 760 to 762): "Matching resend requests with their answers takes time that grows
  with the size of the log, not with the number of requests times the number of answers. What is matched
  does not change, but for AC-192." What is matched still does not change; what is written down about
  it does, for the requests above. Today AC-182 does not hold for the log at the top (14 s for 10,000
  messages); with this ticket it does.
- PRD AC-193 (lines 785 to 787): "The work and the memory for resend requests with different ranges,
  and for the fills of one order, grow with the size of the log, not with its square." It names requests
  with different ranges; the log at the top has requests with one range and many runs, and grows with
  the square today. The owner may want AC-193 to name this log too.
- Technical design section 28 (lines 1077 to 1081): "The event gains `resend: { begin, end, to, resent,
  gapFilled, unanswered }`. The last three are lists of runs `[from, to]`, ascending and never per
  number, so a request for a million numbers costs nothing." and "**Detail:** `asked 5 to 12` (or `asked
  5 to the latest (12)`), then, each only when it has numbers, `resent 5-7, 10`, `gap-filled 8-9`, `not
  answered 11-12`, joined by `; `." Both need the case of more than 20 runs: the three lists `null`, the
  keys `runs` and `allAnswered`, and the two new texts.
- Technical design section 82 (lines 2371 to 2373): "What is left: a request whose reading itself has
  many runs (thousands of separate numbers answered inside its range) keeps that many runs, because the
  reading names them. A log made of many such requests is bounded by the limits of the file (500,000
  messages)." This ticket replaces it: the bound of the file is not enough (10,000 pasted messages take
  14 s and 3.9 GB).
- Technical design section 82 (lines 2357 to 2366) describes the matching as "two sets of merged runs
  of numbers (resent, gap-filled)" read with "a binary search for where its range begins, then the runs
  up to its end". The code after FXL-86 does not do that: `resendCoverage` in `src/timeline.js` is one
  tree over the ends of the ranges. This ticket is written for the code; the section should say what
  the code does, with or without this ticket.
- Ticket FXL-83 (lines 48 to 50): "the `resend` object and the `detail` text of every ResendRequest
  event hold the range, the runs resent, gap-filled and not answered". Not every one from this ticket
  on.
- Decision 5 of section 87 (line 2560: "All new texts in the first ticket, also the one FXL-86 uses |
  Yes | The catalogue files and their pinned hashes change once (as in FXL-76)"): they change once more
  here.
- The two Spanish texts are new and have not been read by anybody else: they need the same check by
  another laboratory as `main.repeatsLeftOut` had.

**Existing tests.** Four tests of the repository hold the hashes of the catalogue files or the number
of their entries. This ticket changes exactly these nine lines, and no other line of an existing test.
The owner permitted these lines on 2026-12-11.

`test/i18n.test.js`, lines 98 to 99 (the hashes of the entries of each catalogue, in order, with the two new entries):

```
-    ['en', 'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
-    ['es', '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
+    ['en', '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
+    ['es', 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
```

`test/i18n-catalog-bytes.check.js`, lines 9 to 10 (the hashes of the two catalogue files, byte for byte, with the two new lines; run with `node --test`, not by Vitest):

```
-    ['en.js', 'f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a'],
-    ['es.js', '26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c'],
+    ['en.js', 'e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42'],
+    ['es.js', '71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98'],
```

`test/shown-text-contract.test.js`, lines 27 to 28 (the test puts the two hashes of `test/i18n-catalog-bytes.check.js` back to earlier ones and compares the file; the first hash of each pair is the one that file holds now):

```
-      ['f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
-      ['26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
+      ['e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
+      ['71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
```

`test/shown-text-contract.test.js`, lines 31 to 32 (the same for the two hashes now in `test/i18n.test.js`):

```
-      ['d2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
-      ['15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
+      ['8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
+      ['e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
```

`test/shown-text.test.js`, line 101 (each catalogue has two entries more):

```
-    expect(entries).toHaveLength(265);
+    expect(entries).toHaveLength(267);
```

The old hashes and the number 265 are those the files hold after FXL-87 (FXL-88 changes no catalogue
and none of these four files). The eight new hashes and the number 267 are those of the reference build
of this ticket. They hold only if the four lines are written exactly as above, at the place named, and
the files end as they do today.

Out of scope: a request answered in 20 runs or fewer; what counts as an answer; the sessions panel; any
new text on the page besides the `detail` of the event.

**Added on 2026-12-11, after FXL-87 landed.** FXL-87 added tests that pin the same values, so this
ticket also changes the three lines more below, and no other line of them. The owner permitted these lines on
2026-12-11. The old values are those the file holds before this ticket.

`test/fxl87-catalog.test.js`, lines 10, 12 and 17 (a test FXL-87 added; it holds the same two hashes as
`test/i18n.test.js` and the number of entries):

```
-      'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
-      '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
-    expect(keys).toHaveLength(265);
+      '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
+      'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
+    expect(keys).toHaveLength(267);
```

Files expected to change: `src/i18n/en.js`, `src/i18n/es.js`, `src/timeline.js`; `test/i18n.test.js`,
`test/i18n-catalog-bytes.check.js`, `test/shown-text-contract.test.js`, `test/shown-text.test.js` (the
nine lines), `test/fxl87-catalog.test.js` (three lines); new tests.
