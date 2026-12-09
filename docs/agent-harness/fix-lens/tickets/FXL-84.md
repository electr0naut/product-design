+++
key = "FXL-84"
title = "Reading files: long lines, counting that stops, unexpected errors, gzip members and gzip starts, the note of an earlier file"
rank = 84
blocked_by = ["FXL-83"]
labels = []
+++
Technical design section 83. PRD AC-183, AC-184, AC-185, AC-186, AC-195, AC-196.

Six faults in how files and pasted logs are read. A gzip file of 1 MB that expands to one line of 1 GiB is read for about
50 seconds and then fails with the engine's `Invalid string length`, in English on the Spanish page too. A
valid gzip file of two members (`cat a.gz b.gz`) is refused as damaged. The note about a refused file
stays on the page while a log pasted afterwards is shown. A log with far too many messages is split into
all of them before it is refused (a gzip file of 1.3 MB that expands to 500 MiB of tiny messages in one
line crashes the tab; 50 MiB of tiny messages pasted take 18 seconds and 6.5 GB to be refused). And when
many gzip files are opened together, 4 MiB of each is expanded and kept before any limit is looked at
(1,000 files: 4.4 GB). The texts are in the catalogue since FXL-81; this
ticket changes neither catalogue file.

**A line longer than 256 MiB** (`src/pieces.js`). A line is a run of bytes with no line feed (0x0A) and no
carriage return (0x0D). The piece reader counts the bytes since the last of either, across the pieces it is
given (for a gzip file these are the bytes after decompression). A line of 268,435,456 bytes is read. When a
line reaches 268,435,457 bytes the reader refuses, in the same way it refuses a log that is too large (the
same shape, and every later `push` and `end` gives the refusal again), with the warning
`t('pieces.lineTooLong', { limit: '268,435,456' })`:

- `A line of the log is longer than 268,435,456 bytes; FIX Lens does not read lines that long.`
- `Una línea del log tiene más de 268,435,456 bytes; FIX Lens no lee líneas tan largas.`

The file work passes that warning on as it passes the other one: the answer to `open` is
`{ type: 'refused', reason: <the warning>, file: <the name>, ... }`, without `damaged`, and the page shows
it in the note as any refusal. The file is not read further: once a line is too long, no read of the file
goes beyond its first 335,544,320 bytes (the limit and 64 MiB), however large the file is. The count must
not slow down the reading of ordinary logs (look at each byte only in a piece that can take the line past
the limit).

Why 256 MiB and not less: a log whose messages follow each other with no line end at all is one line to
the reader, and such logs must keep working (a file of 200,000 messages and 26.7 MB with no line end is
read, as before). Why not more: a line is joined into one string, and the shortest limit an engine has for
one string is about 512 MiB. Pasted text is not affected.

For your own tests: reading a line of the limit to its end takes about ten seconds and 1 GB of memory (the
default time of a test is 5 seconds), so read one such line once; a line that is too long is refused in
under a second, and the piece reader can be given 64 pieces of 4 MiB with no line end after them without
turning any of it into text.

**Counting stops one past the limit** (`src/framing.js`, `src/pieces.js`, `src/limits.js`,
`src/readers/fix.js`). A log is refused when it has more message candidates than the limit (500,000 for
files, 10,000 for a pasted log). Today every candidate of the text in hand is made before the count is
looked at. From this ticket on the splitting stops as soon as there is one candidate more than may still
be taken, and the refusal says that number:

- `splitMessages(text, most)` in `src/framing.js` gets a second parameter: it returns at most `most`
  candidates, the first ones, and stops reading the text there. Without it, it returns all, as today.
- The piece reader (`createPieceReader(limits)`) asks for at most the candidates the limit still allows,
  and one. Its refusal then has `messages` equal to the limit plus one, whatever follows in the piece:
  with `{ bytes: 1_000_000, messages: 5 }`, after a push of three lines and a push of ten more, the refusal
  is `{ bytes: <the bytes of the thirteen lines>, messages: 6, warning: t('pieces.tooLarge', ...) }` with
  the 6 in the text. `bytes` is, as today, the bytes pushed so far. Five lines and `end()` are accepted.
- On the file path the refusal of a file of 900,000 messages therefore says `messages: 500001`, with
  `bytes` the bytes read until then (less than the size of the file), and
  `Log has <bytes> bytes and 500001 message candidates; split the log into smaller chunks.`. A file that
  is one line of 600,000 messages with no line end is refused in the same way when the line ends, with
  `bytes` the size of the file.
- A pasted log (`checkLimits(text)` of `src/limits.js`, and `analyse(text).limit`): with more than 10,000
  candidates the answer is `{ ok: false, bytes, messages: 10001, warning }`, whether the text has 10,001 or
  25,000 candidates; with 10,000 it is `{ ok: true, bytes, messages: 10000, warning: null }` and all are
  read. `bytes` is the UTF-8 length of the text as today; work it out without making a UTF-8 copy of the
  text, and split an accepted text once, not once for the limit and again for reading. (No test can see
  these last two; the reviewer measures the paste after the ticket lands.)

The text of the refusal (`pieces.tooLarge`, `limits.tooLarge`) is not changed, only the number in it.

**The starts of many gzip files** (`src/filework.js`). When several files are opened, the start of each is
read before the reading begins, to put the files in order of their first time. For a gzip file that start
is the first 4,194,304 bytes of its expanded content (less when the file expands to less), and it is kept
until the file is read. From this ticket on those kept bytes count towards the byte limit of the log
(1 GiB): the files are taken in the order given; after the start of each gzip file is expanded its length
is added to a total, and when the total is larger than the limit the work stops, no further file is
looked at, and the answer is

`{ type: 'refused', reason: t('pieces.tooLarge', { bytes: total, messages: 0 }), file: t('filework.files', { count }), bytes: total, messages: 0 }`

with `count` the number of files opened (`8 files`, `8 archivos`). Expand the start of a gzip file to
its 4 MiB when the file is first looked at, one file after the other, and close the streams that were
opened when the work stops: an engine's stream expands all of a small file as soon as it is fed, so a
build that first opens every file and counts afterwards holds 4 MiB for each of 1,000 files inside the
streams before it counts anything. The starts of files that are not gzip
are not kept and do not count. One file alone is not affected.

So that this can be tested without a gigabyte, `createFileWork` gets an option: `createFileWork(post,
{ limits })`, where `limits` is `{ bytes, messages }` and takes the place of the limits of files
(`FILE_LIMITS` of `src/pieces.js`, the default) for this check and for the piece reader of the read.
With `{ bytes: 20 * 1_048_576, messages: 500_000 }` and eight gzip files that each expand to 4,500,000
bytes, the sixth start takes the total to 25,165,824, and the answer is the refusal above with that
number; with the default limits the same eight files are read.

**An error nobody expected.** Two kinds of error reach the visitor: the four things the file work refuses
in its own words (`filework.openOne`, `filework.unknownType`, `filework.notReady`, `filework.badOrder`),
whose texts stay as they are, and everything else (a read of the file that fails, an engine error). For
everything else:

- `src/filework.js` posts `{ type: 'failed', text: t('filework.unexpected') }` (with the `id` when it posts
  one today), in the language of the last `open`. The error's own message is not posted.
- `src/main.js` shows `t('main.unexpected')` in the note in the three places where it shows an error's own
  message today: the worker's `error` event, a `postMessage` that throws, and a worker that cannot be
  started.

Both texts are `FIX Lens could not read the log because of an unexpected error.` and
`FIX Lens no ha podido leer el log por un error inesperado.`.

**Every member of a gzip file** (`src/filework.js`). A gzip file may hold several members one after the
other; its content is the content of all of them joined. The browsers' `DecompressionStream('gzip')` reads
one member, fails when any byte follows it, does not say where the member ended, and when it fails drops the
output not yet read. Node's own reads all members, so the fault does not show there: the tests replace
`globalThis.DecompressionStream` with one that behaves as the browsers' does before the file work is
loaded. Make the stream with `new DecompressionStream('gzip')` at the time a file is read.

One way that works with such a stream, and that the reference build uses:

- A member begins with the bytes `1F 8B`. Feed the stream so that no write crosses a place where a member
  could begin: cut each write before any `1F` that is followed by `8B` (or that is the last byte in hand).
  Such bytes also occur inside compressed data; that only makes a write shorter.
- Count the bytes the stream has given for the current member. Remember the last four bytes fed before each
  write.
- When the stream fails on a write that is not the first of its member and that begins where a member could
  begin, and the four bytes before that write, read as a little-endian number, equal the count of bytes
  given modulo 2^32 (the last four bytes of a member are its size), then the member ended exactly there and
  all of its output was read: start a new stream and feed it from that write on. The bytes read, the
  progress and the limits go on as for one stream.
- Any other failure is damage, as today: a failure in the first write of a member, in a write that does not
  begin with `1F 8B`, or where the four bytes do not match.

What must hold, however it is built: a file of one, two, three or 400 members is read whole, with the
messages of all members in order; an empty member anywhere changes nothing; a message may begin in one
member and end in the next; members larger than one write (several hundred kilobytes) work; members written
by other tools work (a file name in the header, stored blocks, data that holds `1F 8B`). The answer is
`ready` with `bytes` the size of the file as stored. And damage is still refused as damaged
(`<name> is damaged and cannot be read`, `damaged: true`): text or a lone `1F` after the last member, the
first bytes of a member and nothing else, a member cut short, a member whose check does not match, in the
first place or in a later one, and a first member cut short (in its last bytes, or in its data) followed by
a whole member.

**The note of an earlier file** (`src/main.js`). When a pasted log is decoded, the note (`#file-note`) is
emptied and hidden and the offer to read the other files is withdrawn, always, not only when that offer is
showing. So the note about a file that was refused, that failed, or whose worker broke does not stay over a
pasted log.

**Existing tests.** Three existing tests expect an error's own message where the page's text is now shown,
and five expect the count of every candidate of the last piece where the count now stops. This ticket
changes exactly these nine lines, and no other line of an existing test. This is the owner's written
permission for them.

`test/filepage.test.js`, line 449 (an unexpected error is told in the page's words (G9)):

```
-  expect(get('#file-note').textContent).toBe(message);
+  expect(get('#file-note').textContent).toBe('FIX Lens could not read the log because of an unexpected error.');
```

`test/filework.test.js`, line 258 (the reader stops counting one past the limit (O1.2)):

```
-  const messages = Math.floor(bytes / line.length);
+  const messages = 500_001;
```

`test/filework.test.js`, lines 320 to 321 (an unexpected error is told in the page's words (G9)):

```
-      await failed({ type: 'view', id: 21 }, 'bad read 3');
-    } else await failed({ type: 'open', files: [broken] }, `bad read ${read}`,
+      await failed({ type: 'view', id: 21 }, 'unexpected error');
+    } else await failed({ type: 'open', files: [broken] }, 'unexpected error',
```

`test/filework.test.js`, line 736 (the reader stops counting one past the limit (O1.2)):

```
-  aggregateRefusal(work, a.size + PIECE_BYTES, 400_000 + Math.floor(PIECE_BYTES / line.length));
+  aggregateRefusal(work, a.size + PIECE_BYTES, 500_001);
```

`test/filework.test.js`, line 959 (an unexpected error is told in the page's words (G9)):

```
-    { type: 'failed', text: 'camera storage disconnected' },
+    { type: 'failed', text: 'FIX Lens could not read the log because of an unexpected error.' },
```

`test/filework.test.js`, line 1008 (the reader stops counting one past the limit (O1.2): the limit of the test
is 3,000; added on 2026-12-09 with the owner's permission, after the implementer found the conflict and asked):

```
-  expect(messages).toBe(2 + Math.floor((bytes - plain.size - timed(2, t1).length - 1) / line.length));
+  expect(messages).toBe(3001);
```

`test/pieces.test.js`, line 191 (the reader stops counting one past the limit (O1.2): the limit of the test is 5):

```
-  const rejected = refusal(row.length * 8, 8);
+  const rejected = refusal(row.length * 8, 6);
```

`test/pieces.test.js`, line 206 (the reader stops counting one past the limit (O1.2): the limit of the test is 5):

```
-  const rejected = refusal(first.length + last.length, 7);
+  const rejected = refusal(first.length + last.length, 6);
```

Acceptance criteria
- AC1: A file of 1 MiB of letters, a line feed, a line of 268,435,456 letters, a carriage return and one
  Heartbeat is read (`ready`, one message): the line is counted from the last line feed or carriage
  return, wherever the reads of the file fall.
- AC2: The same file with one letter more in the long line is answered `refused` with the English text
  above, `file` the name, and no `damaged`; after `open` with `language: 'es'` the Spanish text. A long
  line after two real messages is refused in the same way.
- AC3: When the long line is followed by 128 MiB more, and when the file is one line of 1 GiB, it is
  refused with that text and no read of it goes beyond its first 335,544,320 bytes.
- AC4: A gzip file that expands to one line of 268,435,457 bytes is refused with that text (Spanish after
  `language: 'es'`). This one is read with the engine's own `DecompressionStream`.
- AC5: A file whose read throws (`RangeError: Invalid string length`, or any `Error`) is answered
  `{ type: 'failed', text: 'FIX Lens could not read the log because of an unexpected error.' }`, in Spanish
  after `language: 'es'`. The answers `No file is ready.`, `Open at least one file.` and
  `Unknown message type: bogus` are as before.
- AC6: On the page, a worker's error event, a `postMessage` that throws and a `Worker` constructor that
  throws each show that text in `#file-note`, in the page's language, and the error's own message is
  nowhere in the page.
- AC7: With a `DecompressionStream` that reads one member, the files described above are read whole
  (messages counted: 1, 2, 3, 2 with an empty member between or last, 2 when a message crosses two members,
  400, 40,000 in two large members, 4 in members of other makes), and a view of the last one has its cards.
- AC8: With that stream, each kind of damage above is refused with `x.log.gz is damaged and cannot be read`
  and `damaged: true`.
- AC9: After a file is refused, or fails, or its worker breaks, and a log is then pasted and decoded,
  `#file-note` is hidden and empty and the log's cards are shown.
- AC10: The refusals described under "Counting stops one past the limit": the file of 900,000 messages of
  20 bytes each (`messages` 500,001, `bytes` less than the size of the file, the text with both numbers),
  the file of one line of 600,000 messages (`bytes` the size of the file), the piece reader with a limit of
  5 (6, and 5 accepted), and the pasted logs of 10,001 and 25,000 candidates (10,001) and of 10,000 (read).
- AC11: The eight gzip files and the limits of 20 MiB described above: refused with `bytes` 25,165,824,
  `messages` 0, `file` `8 files`, and in Spanish after `language: 'es'` (`8 archivos`, the Spanish text);
  read with the default limits (`ready`, `bytes` the stored sizes together); eight files of 4,500,000
  bytes that are not gzip are read with limits of 40 MiB.
- AC12: Every existing test passes; the only changes to existing tests are the nine lines above.

Files expected to change: `src/framing.js`, `src/pieces.js`, `src/limits.js`, `src/readers/fix.js`,
`src/filework.js`, `src/main.js`; `test/filepage.test.js` (one line), `test/filework.test.js` (six
lines), `test/pieces.test.js` (two lines); new tests.
