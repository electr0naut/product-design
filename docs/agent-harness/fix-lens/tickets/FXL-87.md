+++
key = "FXL-87"
title = "A paste with too many bytes is refused for its bytes"
rank = 87
blocked_by = ["FXL-86"]
labels = []
+++
PRD v3.3, AC-206. Technical design section 88.1. Approved by the owner on 2026-12-11.

Finding G19 (O2.1), left open by the fix round. Technical design section 83, last paragraph of "Counting
that stops", and decision 26 of section 87 ("A refusal on bytes alone needs a new text; proposed").
PRD AC-016, which this ticket changes for one case (see "What this changes in the documents").

A pasted text is refused when it has more than 10,485,760 bytes (UTF-8) or more than 10,000 message
candidates. Since FXL-84 the bytes are counted without a copy and the splitting stops at 10,001
candidates, but a text that is over the limit in bytes is still looked at to find its reader and still
split before it is refused, because the one text of the refusal names both numbers. When the bytes alone
are over, the number it names is not a count of anything. Measured in Node on the code after FXL-86,
`analyse(text)` of a text of 50 MiB:

| The pasted text | The refusal today | Time today | From this ticket on |
|---|---|---|---|
| no FIX message in it, one line | `Log has 52428800 bytes and 0 message candidates; split the log into smaller chunks.` | 0.9 s (most of it spent looking for the header of a delimited text in a line of 50 MiB) | 0.15 s |
| small FIX messages, one a line | `Log has 52428816 bytes and 10001 message candidates; ...` (10,001 is where the counting stopped) | 0.2 s | 0.13 s |
| delimited rows | `Text has 52428835 bytes and 3744915 rows; split it into smaller parts.` (every row is made to count the rows) | 0.75 s | 0.16 s |

From this ticket on the bytes are looked at first, and a text with too many is refused for its bytes
alone, with a text of its own, before anything else is done with it. All three texts of the table then
get `Pasted text has <bytes> bytes; the limit is 10485760 bytes. Split it into smaller parts.`

**The texts** (`src/i18n/en.js`, `src/i18n/es.js`). One new entry in each file, right after the line of
`'limits.tooLarge'`:

```
  'limits.tooManyBytes': 'Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts.',
```
```
  'limits.tooManyBytes': 'El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas.',
```

`{bytes}` is the UTF-8 length of the text and `{limit}` is 10485760, both written as the other refusals
write their numbers (digits only). No other entry changes. The catalogue files have one line more each;
their pinned hashes and the pinned number of entries change (below).

**A pasted log** (`src/limits.js`).

- `checkLimits(text)` counts the bytes first (without a UTF-8 copy, as since FXL-84). With more than
  10,485,760 bytes the answer is `{ ok: false, bytes, messages: null, warning }` with
  `warning` = `t('limits.tooManyBytes', { bytes, limit: 10485760 })`. `messages` is `null`, not `0`:
  nothing was counted. `splitMessages` is not called for such a text, whatever it holds: 20,000
  candidates in a text of 10,485,761 bytes give the same answer.
- With at most 10,485,760 bytes nothing changes: the candidates are counted up to 10,001, and more than
  10,000 give `{ ok: false, bytes, messages: 10001, warning: t('limits.tooLarge', ...) }` as today. A text
  of exactly 10,485,760 bytes with 10,001 candidates is refused with `limits.tooLarge`.
- The result still has exactly the keys `ok`, `bytes`, `messages`, `warning`.
- `framePaste(text)`, which the FIX reader uses so that an accepted text is split once, gives
  `{ limit, candidates: [] }` for such a text, with that `limit`. `src/readers/fix.js` needs no change:
  `analyse(text)` of such a text is `{ ok: false, limit: checkLimits(text), messages: [], errors: [],
  decoded: [], timeline: [], pairs: [], sessions: [], orders: [], ... }` with the metadata of the FIX
  reader, as for the refusal of today. An accepted text is still split once.

**Which reader** (`src/readers/index.js`). To choose between the FIX reader and the delimited reader,
`readerFor(text)` asks each reader to look at the start of the text (`detect`); the delimited reader
reads the first line to its end for that, however long it is. From this ticket on a text of more than
10,485,760 characters (`text.length`; a character is at least one byte, so such a text is over the byte
limit whatever it holds) is not looked at: `readerFor` returns the FIX reader, which refuses it for its
bytes, and no `detect` is called. A pasted delimited text of that length therefore gets the same
refusal, `limits.tooManyBytes`, with `messages: null`; no row of it is made. A text of exactly
10,485,760 characters is looked at as today.

`src/readers/index.js` still imports `./fix.js` and `./delimited.js` and nothing else (an existing test
pins that): write the number 10,485,760 there as a constant of its own, as `src/readers/delimited.js`
does. `src/readers/delimited.js` is not changed and still imports only the catalogue.

What stays as it is, so that nobody is surprised: a delimited text of at most 10,485,760 characters that
has more bytes than that (letters outside ASCII) still goes to the delimited reader and is refused there
with `Text has <bytes> bytes and <rows> rows; split it into smaller parts.`, with the rows counted. The
cost of that is bounded by the 10,485,760 characters. A reader named to `analyse(text, options,
readerId)` is used as named, whatever the length of the text. The refusals of files (`pieces.tooLarge`,
which also says `0 message candidates` when gzip starts pass the limit) are not part of this ticket.

**The page** (`src/main.js` is not changed). The refusal is drawn where the other one is: one paragraph
of class `warning` in `#decode`, no card, no timeline, the search box disabled. After `#lang=es` the
pasted text is decoded again, as today, and the paragraph is the Spanish sentence.

- `Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.`
- `El texto pegado tiene 10485761 bytes; el límite es de 10485760 bytes. Divídalo en partes más pequeñas.`

Acceptance criteria
- AC1: `en['limits.tooManyBytes']` and `es['limits.tooManyBytes']` are the two texts above, each the
  entry after `limits.tooLarge`; both catalogues still have the same keys in the same order and the same
  placeholders in every entry.
- AC2: `checkLimits('x'.repeat(10_485_761))` is `{ ok: false, bytes: 10485761, messages: null, warning:
  'Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.' }`;
  `checkLimits('x'.repeat(10_485_760))` is `{ ok: true, bytes: 10485760, messages: 0, warning: null }`.
- AC3: Bytes, not characters: `'é'.repeat(5_242_881)` (5,242,881 characters) is refused with
  `bytes: 10485762` and the new text; `'é'.repeat(5_242_880)` is accepted. 2,621,440 times `😀` and one
  `x` have 10,485,761 bytes; 2,621,440 lone high surrogates (`\ud83d`, three bytes each) and 2,621,441
  times `x` have 10,485,761 bytes.
- AC4: A text of 10,485,761 bytes that begins with 20,000 times `8=FIX.4.2|10=000|` gives the answer of
  AC2 from `checkLimits(text)` and as `analyse(text).limit`; `analyse(text)` has `ok: false`, the reader
  `fix` and empty `messages`, `errors`, `decoded` and `orders`. With `splitMessages` of `src/framing.js`
  replaced by a counting stand-in, it is not called once for this text, by `checkLimits` or by
  `analyse`; and neither reader's `detect` is called by `analyse`.
- AC5: A text of exactly 10,485,760 bytes that begins with 10,001 candidates is refused with
  `Log has 10485760 bytes and 10001 message candidates; split the log into smaller chunks.` and
  `messages: 10001`. One candidate alone is accepted, with `messages: 1`.
- AC6: `Symbol,Side,ClOrdID,Note` and rows `ACME,Buy,A1,x` up to more than 10,485,760 characters:
  `analyse(text).limit` is `{ ok: false, bytes: text.length, messages: null, warning: <the new text with
  that number> }`, `decoded` is empty, and neither `detect` nor `splitMessages` is called.
- AC7: The same header and rows, filled with `x` to exactly 10,485,760 characters: the reader is
  `delimited` and each reader's `detect` was called once.
- AC8: `Symbol,Side,ClOrdID,Note`, a line end, `ACME,Buy,A1,` and `é` repeated until the text has at
  most 10,485,760 characters and more than 10,485,760 bytes: the reader is `delimited` and the limit is
  `{ ok: false, bytes, messages: 1, warning: 'Text has <bytes> bytes and 1 rows; split it into smaller
  parts.' }`, as today. `analyse(text, {}, 'delimited')` of the header, a line end and 10,485,760 times
  `x` gives the reader `delimited` and `Text has <bytes> bytes and 1 rows; split it into smaller parts.`
- AC9: With the language `es`, `checkLimits('x'.repeat(10_485_761)).warning` is
  `El texto pegado tiene 10485761 bytes; el límite es de 10485760 bytes. Divídalo en partes más pequeñas.`
- AC10: On the page: three candidates and 10,485,760 times `x` pasted, Decode: `#decode` has exactly one
  `.warning`, with the English text and the number 10485811; the text of `#decode` does not contain
  `message candidates`; there is no card; `#search` is disabled; `splitMessages` was not called. A log
  that fits, pasted afterwards, shows no warning.
- AC11: On the page opened with `#lang=es`, 10,485,761 times `x` gives the Spanish text; after
  `#lang=en` the same paragraph is the English text.
- AC12: `src/readers/index.js` imports exactly `./fix.js` and `./delimited.js`; `src/readers/delimited.js`
  and `src/readers/fix.js` are byte for byte as before; `node tools/audit-source.mjs` exits 0;
  `node --test test/i18n-catalog-bytes.check.js` passes.
- AC13: Every existing test passes; the only changes to existing tests are the thirteen lines named below.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer).

- PRD AC-016 (line 124) says: "If the pasted text is larger than 10,485,760 bytes (UTF-8) or contains
  more than 10,000 messages, the tool shows a warning with the measured size and message count." From
  this ticket on a text over the byte limit is told its size and the limit, and no message count: none
  is taken. AC-016 needs that case written in. AC-017 (line 125, "The warning suggests splitting the log
  into smaller chunks.") holds in meaning: the new text says `Split it into smaller parts.`
- PRD AC-108 (line 476): "A log over either limit is refused with the measured size, as AC-016 to AC-018
  say for a paste". Files are not changed by this ticket; after it the refusal of a file still names
  both numbers and the refusal of a paste over the byte limit does not.
- Technical design section 83 (lines 2459 to 2462): "A paste above the byte limit is still split up to
  10,001 candidates before it is refused, because the one text of the refusal (`limits.tooLarge`) names
  both numbers. A refusal on bytes before any splitting needs a text that names only the bytes; that is
  proposed to the owner, not done." and decision 26 of section 87 (line 2581: "Refused after at most
  10,001 candidates, with the existing text"). Both are replaced by this ticket.
- Technical design, the table of the delimited reader (line 1411): "Limits | 10,485,760 bytes and 10,000
  rows, as for FIX. Over a limit nothing is read; the warning is `Text has <bytes> bytes and <rows>
  rows; split it into smaller parts.`" A delimited text of more than 10,485,760 characters now gets the
  text of the paste instead; a shorter one keeps this warning.
- Decision 5 of section 87 (line 2560: "All new texts in the first ticket ... The catalogue files and
  their pinned hashes change once (as in FXL-76)"): they change once more here.
- The Spanish text is new and has not been read by anybody else: it needs the same check by another
  laboratory as `main.repeatsLeftOut` had.

**Existing tests.** Two tests of the repository expect the old text and `messages: 0` for a text that is
over the byte limit only, and four hold the hashes of the catalogue files or the number of their
entries. This ticket changes exactly these thirteen lines, and no other line of an existing test. The owner permitted these lines on 2026-12-11.

`test/limits.test.js`, lines 30 to 31 (one byte over the limit is refused for its bytes, with the new text; nothing was counted):

```
-    ok: false, bytes: 10_485_761, messages: 0,
-    warning: "Log has 10485761 bytes and 0 message candidates; split the log into smaller chunks.",
+    ok: false, bytes: 10_485_761, messages: null,
+    warning: "Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.",
```

`test/limits.test.js`, lines 37 to 38 (the same two lines in the test of a text with a letter of two bytes):

```
-    ok: false, bytes: 10_485_761, messages: 0,
-    warning: "Log has 10485761 bytes and 0 message candidates; split the log into smaller chunks.",
+    ok: false, bytes: 10_485_761, messages: null,
+    warning: "Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.",
```

`test/i18n.test.js`, lines 98 to 99 (the hashes of the entries of each catalogue, in order, with the new entry):

```
-    ['en', 'bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79'],
-    ['es', '8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6'],
+    ['en', 'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
+    ['es', '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
```

`test/i18n-catalog-bytes.check.js`, lines 9 to 10 (the hashes of the two catalogue files, byte for byte, with the new line; run with `node --test`, not by Vitest):

```
-    ['en.js', 'fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3'],
-    ['es.js', '789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672'],
+    ['en.js', 'f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a'],
+    ['es.js', '26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c'],
```

`test/shown-text-contract.test.js`, lines 27 to 28 (the test puts the two hashes of `test/i18n-catalog-bytes.check.js` back to earlier ones and compares the file; the first hash of each pair is the one that file holds now):

```
-      ['fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
-      ['789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
+      ['f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
+      ['26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
```

`test/shown-text-contract.test.js`, lines 31 to 32 (the same for the two hashes now in `test/i18n.test.js`):

```
-      ['bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
-      ['8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
+      ['d2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
+      ['15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
```

`test/shown-text.test.js`, line 101 (each catalogue has one entry more):

```
-    expect(entries).toHaveLength(264);
+    expect(entries).toHaveLength(265);
```

The eight hashes and the number 265 are those of the reference build of this ticket, made on the code
after FXL-86. They hold only if the two lines are written exactly as above, at the place named, and the
files end as they do today.

Out of scope: the refusals of files; the text and the counting of the delimited reader for a text of at
most 10,485,760 characters; `src/main.js`, `src/readers/fix.js` and `src/readers/delimited.js`.

Files expected to change: `src/i18n/en.js`, `src/i18n/es.js`, `src/limits.js`, `src/readers/index.js`;
`test/limits.test.js`, `test/i18n.test.js`, `test/i18n-catalog-bytes.check.js`,
`test/shown-text-contract.test.js`, `test/shown-text.test.js` (the thirteen lines); new tests.
