+++
key = "FXL-92"
title = "Limits for fields, cells, gzip members and the length of a number"
rank = 92
blocked_by = ["FXL-91"]
labels = []
+++
PRD v3.3, AC-212 to AC-216. Technical design section 88.6. Approved by the owner on 2026-12-11.

Findings D1, D2, D3 and DQ2 of `validation/public-release/reviews/deepseek.md`. Technical design section 3
(framing), section 4 (limits), section 18 and section 43 (decimals), section 83 (reading files). PRD
AC-016 to AC-018, AC-066, AC-068, AC-108, AC-185, which this ticket changes or adds a case to (listed at
the end). The six numbers were agreed with the owner on 2026-12-10.

The page limits the bytes and the messages of a log, but not what the bytes are cut into. Text of a few
megabytes can be cut into millions of small pieces, each of which costs an object. Measured on the build
before this ticket (Node 22, one machine; the numbers are for comparison, not limits to test):

| Input | Before |
|---|---|
| One pasted message of 2,500,000 fields (10 MB) | 10.5 s, 1,539 MB |
| The same message as a file | ready after 7.4 s, shown after 13.7 s, 2,726 MB |
| Delimited text of 9,000 rows of 1,000 cells (9 MB) | read, 1.4 s, 642 MB |
| Delimited text whose header has 10,000,003 cells | read, 1.8 s, 440 MB |
| A gzip file of 20,000 members of one message, in Chromium | read, 2.0 s (100,000 members: 14 s) |
| A file with one price `0.` and 5,000,000 digits | ready after 3.4 s, 3.6 s more to show |

**Words.** A *field* is one piece of a message candidate that begins with `8=FIX`, as section 3 cuts it:
the text between two separators of that message, from `8=FIX...` up to and including the checksum piece
(or the line end, or the next `8=FIX` on the line). Every piece counts, also one without `=`, with a tag
that is not a number, or empty. The separators are the ones framing uses today, so in a message
separated by `|`, `^A` or `<SOH>` a separator only cuts where a tag and `=` follow it (or the line ends):
`58=a|b|c|10=000` has two fields. A line that is a candidate without `8=FIX` has no fields, and text
outside candidates has none. A *cell* is one value the delimited reader cuts out of the header line or
out of a row, exactly as its `split` cuts it (a quoted cell is one cell whatever it holds; a row of
several lines joined by a quoted cell, FXL-86, is one row); a line with `k` separators outside quotes
has `k + 1` cells, and empty lines have none. A *member* is one gzip stream inside a `.gz` file, as
FXL-84 reads them one after another.

**1. At most 100,000 fields in one message** (`src/framing.js`). Export `MESSAGE_FIELDS = 100_000` next
to the other constants of the module. A candidate with more fields is not decoded. It stays a candidate
with the same `number`, `start` and `end` as today (the scan must still find where it ends, so the
messages after it are numbered and read as today), but with `fields: []` and a mark `tooManyFields`
holding the limit. While scanning past the limit no object and no string may be made per field (only a
piece of exactly six characters needs to be looked at, because only that can be the checksum), and
the pieces collected so far are dropped. `checkMessage` answers for such a candidate, before any other
rule, with the rule `too_many_fields`, the position of the start of the message and the problem
`t('framing.tooManyFields', { limit })` with the limit written `100,000`. So the message is shown as a
malformed message, as any other:

- pasted: `Message 2: more than 100,000 fields at position 61`
- in a file: `Message 2: more than 100,000 fields at line 2, column 1`
- Spanish: `más de 100,000 campos` in the same place of the sentence.

`checkMessage` must not scan the fields of such a candidate again. This holds for a paste and for a
file. Add a function `frameLog(text, { messages, fields, messageFields = MESSAGE_FIELDS })` that returns
`{ candidates, fields, over }`: the candidates as `splitMessages` gives them, the number of fields
counted, and `over: true` when field `fields + 1` of the text was reached, in which case the scan stops
at that field and the candidate it was in is not added. `splitMessages(text, most)` stays and returns
`frameLog(text, { messages: most }).candidates`.

**2. At most 10,000,000 fields in the files of one log** (`src/pieces.js`). The fields of every message
are counted over all the pieces and all the files opened together, also those of malformed messages and
of messages over limit 1. When the count passes the limit the reader refuses at that `push` (or
`finish`), as it does for messages: `refused` is `{ bytes, messages, warning }` with the bytes read and
the messages counted so far and the warning `t('pieces.tooManyFields', { limit })`, limit written
`10,000,000`. When one push passes both this limit and the message limit, this refusal wins. The
defaults live in a new frozen export next to `FILE_LIMITS`:
`FILE_COUNT_LIMITS = { fields: 10_000_000, messageFields: MESSAGE_FIELDS, members: 10_000 }`.
`FILE_LIMITS` itself keeps exactly its two entries (tests compare it whole). `createPieceReader(limits)`
and `createFileWork(post, { limits })` take the three new numbers from the same `limits` object when it
has them and from `FILE_COUNT_LIMITS` otherwise; there is no other way to set them, and nothing in the
page sets them.

**3. At most 500,000 fields in a pasted log** (`src/limits.js`). `framePaste` frames with
`frameLog(text, { messages: 10_001, fields: 500_000 })`. When `over` is true the answer is `limit: { ok: false, bytes, messages: null, warning }` with
`t('limits.tooManyFields', { limit: '500,000' })` and no candidates: nothing is analysed and the page
shows only the warning, as for the other limits. `messages` is `null` because the messages were not
counted to the end. A text over the byte limit is refused for its bytes before it is framed at all, as
since FXL-87. A single
message of 500,001 fields is refused this way (it is not shown as a malformed message), and a log that
passes 10,001 candidates before 500,001 fields is refused for its messages as today.

**4. At most 1,000,000 cells in a delimited text** (`src/readers/delimited.js`). Export
`MAX_CELLS = 1_000_000`. Before any record is built, `read` counts the cells of the header and of each
row it would read, without making the cells (a scan for separators and closing quotes that gives the
same count as `split`). When the count passes the limit it stops counting, and the answer is
`limit: { ok: false, bytes, messages: null, warning: t('delimited.tooManyCells', { limit: '1,000,000' }) }`
with no records. The byte limit and the row limit come first: a text that passes the row limit before
the cell limit is refused with `delimited.tooLarge` and its 10,001 rows, as today, and the rows after
the 10,001st are not counted for cells. `detect` must not cut a header of millions of cells either: it
decides by the header cells within the limit (a header whose known columns come after cell 1,000,000
is not a delimited text for it). Delimited text only reaches the page by pasting, so there is no file
path for this limit.

**5. At most 10,000 members in one gzip file** (`src/filework.js`). The members of each `.gz` file are
counted where FXL-84 starts the decompressor of the next member. When member 10,001 would start, no
decompressor is made for it and the open is refused: the worker posts
`{ type: 'refused', reason, file: <name>, bytes: <size of the file>, messages: 0 }` with
`reason = t('filework.tooManyMembers', { name: shownText(file.name), limit: '10,000' })`, in the language
of the open. It is not a damaged file: the answer has no `damaged`, and the page offers no "read the
others". The count is per file, and an empty member counts. After the refusal another file can be opened. The limit is
`limits.members`, default `FILE_COUNT_LIMITS.members`. (An engine whose decompressor reads all members
of a file in one stream, as Node's does, never starts a second one, so nothing is counted there; the
tests use the single-member decompressor of `test/fxl84-gzip.test.js`.)

**6. A value of more than 64 characters is not a number** (`src/decimal.js` and four callers). Export
`NUMBER_CHARS = 64`. The length is that of the whole value, sign, point and leading zeros included. A
longer value is treated at each of these places exactly as a value that is not a number is treated
there today:

- `isDecimal(value)` is false and `parse(value)` is null. Through them: a quantity or price is left
  out of the trading summary and the order state and counted in the fills left out (AC-068); the format
  check of the decimal types (Qty, Price, PriceOffset, Amt, float, Percentage) reports `bad_format`;
  the quantity cross-checks skip it.
- the whole numbers of the timeline (`integer()` in `src/timeline.js`: MsgSeqNum 34, NewSeqNo 36,
  RefSeqNum 45, BeginSeqNo 7, EndSeqNo 16, HeartBtInt 108, RefTagID 371): read as absent.
- MsgSeqNum in the sequence rule of `src/sessions.js`: skipped, as a word is.
- a group count in `src/groups.js`: not compared with the entries found, so no `group_count`.
- BodyLength 9 in `checkMessage`: `body_length` with `framing.bodyLengthNotNumber`.

The format checks of the whole-number types (int, Length, SeqNum, NumInGroup) are a pattern over the
value and stay as they are. The sums and products the page makes itself can be longer than 64
characters (10,000 fills of 64 digits each) and must still be shown: add `exact(value)` to
`src/decimal.js`, which reads any string of the decimal form whatever its length, and use it in
`src/present.js` wherever a text written by `text()` is read back (the filled quantity, the notional
and the priced quantity of a side, and the filled quantity of an order). `parse` is `exact` behind
`isDecimal`.

**Texts.** Five entries are added to both catalogues, each directly after the entry named:

| Key | After | English | Spanish |
|---|---|---|---|
| `filework.tooManyMembers` | `filework.damaged` | `{name} has more than {limit} gzip members; FIX Lens does not read gzip files with that many.` | `{name} tiene más de {limit} miembros gzip; FIX Lens no lee archivos gzip con tantos miembros.` |
| `pieces.tooManyFields` | `pieces.lineTooLong` | `Log has more than {limit} fields; split the log into smaller chunks.` | `El log tiene más de {limit} campos; divídalo en partes más pequeñas.` |
| `limits.tooManyFields` | `limits.tooManyBytes` | `Pasted log has more than {limit} fields; split the log into smaller chunks.` | `El log pegado tiene más de {limit} campos; divídalo en partes más pequeñas.` |
| `framing.tooManyFields` | `framing.checksumMismatch` | `more than {limit} fields` | `más de {limit} campos` |
| `delimited.tooManyCells` | `delimited.tooLarge` | `Text has more than {limit} cells; split it into smaller parts.` | `El texto tiene más de {limit} celdas; divídalo en partes más pequeñas.` |

The limit is always passed in, never written in the text, and is written with commas in both languages
(`toLocaleString('en-US')`), as `pieces.lineTooLong` writes its limit. The Spanish texts are new and
have not been read by anybody else: they need the same check by another laboratory as the earlier ones
had.

Acceptance criteria
- AC1: The constants are `MESSAGE_FIELDS` 100,000, `FILE_COUNT_LIMITS` `{ fields: 10000000,
  messageFields: 100000, members: 10000 }` (frozen), `MAX_CELLS` 1,000,000, `NUMBER_CHARS` 64, and
  `FILE_LIMITS` is still `{ bytes: 1073741824, messages: 500000 }`.
- AC2: A pasted message of exactly 100,000 fields is decoded with 100,000 fields and no error. A pasted
  log of an ordinary message, a message of 100,001 fields and an ordinary message: `ok` is true, the one
  error is `{ number: 2, position: <start of message 2>, rule: 'too_many_fields', text: 'Message 2: more
  than 100,000 fields at position <start>' }` (Spanish: `Mensaje 2: más de 100,000 campos en la posición
  <start>`), messages 1 and 3 are decoded, and the candidate of message 2 has `fields` `[]`, the `start`
  and `end` it had before this ticket and `tooManyFields` 100,000.
- AC3: The same through `createPieceReader` and through the file work with `limits.messageFields` 50: a
  message of 50 fields is read; one of 51 is the framing error `too_many_fields` with line and column,
  and the message after it is read.
- AC4: `createPieceReader({ ...FILE_LIMITS, fields: 40 })`: a log of exactly 40 fields is read; a log of
  41 is refused with `Log has more than 40 fields; split the log into smaller chunks.`, the bytes read
  and the messages counted; fed in two pushes, the first push is answered and the second is the one
  refused; the fields of a malformed message and of a message over `messageFields` count. With the
  defaults the text names `10,000,000`. The file work posts `refused` with that text, in Spanish after
  an open in Spanish.
- AC5: `frameLog(text, { fields: n })` on a text of more fields gives `over: true`, `fields` n + 1, and
  only the candidates that ended before; with exactly n fields `over` is false.
- AC6: A pasted log of exactly 500,000 fields (in messages under limit 1) is analysed. With 500,001:
  `limit` is `{ ok: false, bytes, messages: null, warning: 'Pasted log has more than 500,000 fields;
  split the log into smaller chunks.' }` and there are no cards, no errors and no sessions. One message
  of 500,001 fields gives the same refusal.
- AC7: A delimited text with a header of 1,000 cells and 999 rows of 1,000 cells (1,000,000 cells) is
  read: 999 records of 1,000 fields, no error. With one more cell in the last row (a `,` added) the
  answer has `limit` `{ ok: false, bytes, messages: null, warning: 'Text has more than 1,000,000 cells;
  split it into smaller parts.' }` (Spanish: `El texto tiene más de 1,000,000 celdas; divídalo en partes
  más pequeñas.`), no records, no errors and no orders. The header counts: a header of 1,000,000 cells
  and no row is read; with one row of one cell it is refused; a header of 1,000,001 cells alone is
  recognised as delimited text and refused. Quoted cells count as the reader cuts them: a header of 100
  cells and 9,999 rows of 100 cells, each row with a quoted cell that holds separators and a quoted cell
  over two lines, is read; with one more quoted cell at the end it is refused.
- AC8: A delimited text of 10,001 rows of 3 cells is refused with `delimited.tooLarge` and `messages`
  10,001, as today; and the refusal of a text of 10,000 rows of 3 cells followed by a row of 1,000,001
  cells and one more row is still the one for its rows (`messages` 10,002), not the one for cells. A
  text whose three known column names are the header cells 999,998 to 1,000,000 goes to the delimited
  reader; moved one cell later it does not.
- AC9: With the single-member decompressor and `limits.members` 3: a `.gz` of 3 members is read (3
  messages); one of 5 is refused when the fourth starts, with `<name> has more than 3 gzip members; FIX Lens does not read gzip
  files with that many.`, `file` the name, `bytes` the size, `messages` 0, no `damaged`, and exactly 3
  decompressors were made. With the defaults 10,000 members are read and 10,001 refused with `10,000`
  in the text. Two files of 3 members each are read with the limit 3; a third file of 4 refuses the
  open. The name is shown through `shownText`; the text is Spanish after an open in Spanish. A cut
  member is still refused as damaged. After a refusal another file opens.
- AC10: `isDecimal` and `parse` take a value of 64 characters (64 digits; `-` and 63 digits; `0.` and
  62 digits) and refuse one of 65; `exact` reads 65 and more. A fill with a quantity of 64 characters is
  summed, one of 65 is left out and counted in the fills left out. 10,000 fills of 64 digits give a sum
  of 68 digits that is shown. A price of `0.` and 5,000,000 digits is left out; no step of the reading
  may convert it to a number.
- AC11: For each of MsgSeqNum 34 (gap detection of the timeline and the sequence rule of the sessions),
  HeartBtInt 108, RefSeqNum 45, BeginSeqNo 7 with EndSeqNo 16, a group count and BodyLength 9: a value of
  64 digits is used as today and one of 65 digits is treated as a value that is not a number. The format
  check reports `bad_format` for a Qty of 65 digits and nothing new for an `int` of 65 digits.
- AC12: Both catalogues have the five entries at the places named, the same keys in the same order,
  274 entries each.
- AC13: Every existing test passes; the only changes to existing tests are the lines named below.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer).

- PRD line 36 ("**Max log size:** for a paste, 10,485,760 bytes (UTF-8) or 10,000 messages; for files
  (v3.0), 1,073,741,824 bytes of log text or 500,000 messages over all the files opened together.") and
  AC-108 (lines 474 to 476: "The limit for files is 500,000 messages or 1,073,741,824 bytes of log
  text, counted over all the files opened together and after decompression."): the field, cell and
  member limits are added.
- PRD AC-016 (line 124: "the tool shows a warning with the measured size and message count") and
  technical design section 4 (lines 188 to 189: "Over either limit, `analyse()` returns `ok: false` with
  both measured numbers and nothing else. The warning names both numbers"): the three new refusals of a
  paste name the limit, not a measured count, and `messages` is `null`. AC-018 ("A log over either
  limit is not decoded at all") holds for the new limits of a log too; a message over the limit of one
  message is the exception: the log is decoded and that message is malformed.
- PRD TR-002 (lines 846 to 853, "**Malformed:** a message is malformed if any of these holds") and
  technical design section 3 (lines 162 to 168, the numbered rules): one more rule, checked first,
  `too_many_fields`.
- PRD AC-066 (lines 264 to 265: "Qty, Price, PriceOffset, Amt, float: digits with an optional decimal
  point and an optional leading minus") and technical design lines 761 ("`isDecimal(value)` ... true
  when the value has the form of the `Qty` row") and 1428 ("`parse(text)` returns a **Decimal** for
  exactly the strings `isDecimal` accepts"): at most 64 characters; `exact` is new. Technical design
  line 826 ("count field's value is digits and is not the number of entries found"): digits, at most
  64. Line 166 ("BodyLength 9 isn't a non-negative integer"): of at most 64 digits.
- PRD AC-185 (line 768: "Every member of a gzip file is read") and AC-118: up to 10,000 members; more
  is a refusal that names the file and is not damage.
- Decision 12 of section 87 ("Pasted text and the line limit | Not limited") stays; decision 20 ("Stop
  one past the limit") is followed by the new counts.

**Existing tests.** Three tests of the repository use a message of 200,014 fields, which is now a
malformed message, and two use decimals of 309 and 310 digits, which are no longer numbers; four hold
the hashes of the catalogue files or the number of their entries. This ticket changes exactly the lines
below, and no other line of an existing test. The owner permitted these lines on 2026-12-11. (The old hashes are those FXL-90 leaves; FXL-91 changes no catalogue.)

`test/present-display-limits.test.js`, lines 35 to 36 and line 39 (the widest message that is still decoded has 100,000 fields, so 98,000 are not shown):

```
-  const result = analyse(wide(200014));
-  expect(result.decoded[0].fields).toHaveLength(200014);
+  const result = analyse(wide(100000));
+  expect(result.decoded[0].fields).toHaveLength(100000);
```

```
-  expect(view.cards[0].moreFields).toBe('198,014 more fields are not shown.');
+  expect(view.cards[0].moreFields).toBe('98,000 more fields are not shown.');
```

`test/page-display-limits.test.js`, lines 86 to 87 and line 89 (the same message pasted into the page, English and Spanish):

```
-  paste(wide(200014));
-  assertFieldNotice(2000, '198,014 more fields are not shown.');
+  paste(wide(100000));
+  assertFieldNotice(2000, '98,000 more fields are not shown.');
-  assertFieldNotice(2000, 'No se muestran 198,014 campos más.');
+  assertFieldNotice(2000, 'No se muestran 98,000 campos más.');
```

`test/filepage-display-limits.test.js`, line 117 and line 120 (the same message opened as a file):

```
-  check(await open(file('wide.fix', wide(200014))), 2000, '198,014 more fields are not shown.');
+  check(await open(file('wide.fix', wide(100000))), 2000, '98,000 more fields are not shown.');
-  check(workers.at(-1), 2000, 'No se muestran 198,014 campos más.');
+  check(workers.at(-1), 2000, 'No se muestran 98,000 campos más.');
```

`test/summary.test.js`, lines 224, 230 and 232 (the longest decimal that is read has 64 characters; the test still shows that a number too large for a binary float is summed exactly):

```
-  const tooLarge = `1${'0'.repeat(309)}`;
+  const tooLarge = `1${'0'.repeat(63)}`;
-  // A three-hundred-digit decimal is still a decimal, so it now sums exactly instead of being dropped.
+  // A decimal of sixty-four digits (the longest read) is still a decimal, so it sums exactly instead of being dropped.
-    rows: [row('IBM', metrics(4, `1${'0'.repeat(308)}7`, 3, 12, `5${'0'.repeat(308)}6`, 8))],
+    rows: [row('IBM', metrics(4, `1${'0'.repeat(62)}7`, 3, 12, `5${'0'.repeat(62)}6`, 8))],
```

`test/summary.test.js`, lines 284 and 293 (the same for two opposing fills):

```
-  const large = `1${'0'.repeat(308)}`;
+  const large = `1${'0'.repeat(63)}`;
-  expect(rows[0].buy.filledQty).toBe(`2${'0'.repeat(308)}`);
+  expect(rows[0].buy.filledQty).toBe(`2${'0'.repeat(63)}`);
```

`test/i18n.test.js`, lines 98 to 99 (the hashes of the entries of each catalogue, in order, with the five new entries):

```
-    ['en', '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
-    ['es', 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
+    ['en', 'f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850'],
+    ['es', '199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72'],
```

`test/i18n-catalog-bytes.check.js`, lines 9 to 10 (the hashes of the two catalogue files, byte for byte; run with `node --test`, not by Vitest):

```
-    ['en.js', '798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc'],
-    ['es.js', '7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74'],
+    ['en.js', 'd81817aec4aa9f609085e6db14ab23cb36c33827f2b2a6e70709baac694669ae'],
+    ['es.js', 'f4190a220fe854129ea4e8bcc211bd3dd77e58f553189994fd9f364b27970a8b'],
```

`test/shown-text-contract.test.js`, lines 27 to 28 (the test puts the two hashes of `test/i18n-catalog-bytes.check.js` back to earlier ones and compares the file; the first hash of each pair is the one that file holds now):

```
-      ['798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
-      ['7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
+      ['d81817aec4aa9f609085e6db14ab23cb36c33827f2b2a6e70709baac694669ae', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
+      ['f4190a220fe854129ea4e8bcc211bd3dd77e58f553189994fd9f364b27970a8b', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
```

`test/shown-text-contract.test.js`, lines 31 to 32 (the same for the two hashes now in `test/i18n.test.js`):

```
-      ['3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
-      ['c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
+      ['f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
+      ['199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
```

`test/shown-text.test.js`, line 101 (each catalogue has five entries more):

```
-    expect(entries).toHaveLength(269);
+    expect(entries).toHaveLength(274);
```

**Added on 2026-12-11, after FXL-87 landed.** FXL-87 added tests that pin the same values, so this
ticket also changes the four lines more below, and no other line of them. The owner permitted these lines on
2026-12-11. The old values are those the file holds before this ticket.

`test/fxl87-catalog.test.js`, lines 10, 12 and 17 (a test FXL-87 added; it holds the same two hashes as
`test/i18n.test.js` and the number of entries):

```
-      '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
-      'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
-    expect(keys).toHaveLength(269);
+      'f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850'],
+      '199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72'],
+    expect(keys).toHaveLength(274);
```

`test/fxl87-paste-page.test.js`, line 67 is removed (a test FXL-87 added; it counts the calls of
`splitMessages`, which the paste no longer calls once `framePaste` frames through `frameLog`):

```
-  expect(splitMessages).toHaveBeenCalledTimes(1);
```

**Added on 2026-12-12, after FXL-89 landed.** FXL-89 added a test that pins the same values, so this
ticket also changes the three lines below, and no other line of it. The owner permitted these lines on
2026-12-12. The old values are those the file holds before this ticket.

`test/fxl89-catalog.test.js`, lines 18, 20 and 21 (a test FXL-89 added; it holds the number of entries
and the same two hashes as `test/i18n.test.js`):

```
-  expect(keys).toHaveLength(269);
-  expect(digest(en)).toBe('3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8');
-  expect(digest(es)).toBe('c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815');
+  expect(keys).toHaveLength(274);
+  expect(digest(en)).toBe('f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850');
+  expect(digest(es)).toBe('199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72');
```

New tests do not repeat the number of catalogue entries or the catalogue hashes; the existing tests
named in this ticket already hold them. The owner approved this sentence on 2026-12-12.

Files expected to change: `src/framing.js`, `src/pieces.js`, `src/limits.js`, `src/readers/delimited.js`,
`src/filework.js`, `src/decimal.js`, `src/present.js`, `src/timeline.js`, `src/sessions.js`,
`src/groups.js`, `src/i18n/en.js`, `src/i18n/es.js`; the eight existing test files named above (the
lines named); new tests.
