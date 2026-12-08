+++
key = "FXL-81"
title = "Text of the log made fit to show"
rank = 81
blocked_by = ["FXL-80"]
labels = []
+++
Technical design section 80. PRD AC-171, AC-172, AC-173, AC-174, AC-175.

A log can carry characters that change how a line reads without being seen (a right-to-left override in a
file name makes `ok<U+202E>gnp.log` read as ending in `.png`), and values so long that the browser takes
seconds to lay one out. From this ticket on, every text that comes from the input passes one function before
it is put on the page. The function shows the characters below as visible codes and shows only the first
1,000 characters of a longer text, followed by its length.

This ticket also adds every catalogue entry the tickets FXL-82 to FXL-86 need, so that the two catalogue
files change once (as FXL-76 did). Those tickets change neither file. One of the entries,
`main.repeatsLeftOut`, is used only from FXL-86 on.

**The function.** `src/i18n/index.js` gets one more export:

- `shownText(value)`: returns a string made from `String(value)` in two steps, in this order.
  1. **Cut.** When the text is longer than 1,000 characters (its `length`, UTF-16 code units), keep the first
     1,000 (`slice(0, 1000)`). The length that is reported is the `length` of the text as given, written with
     `toLocaleString('en-US')`.
  2. **Codes.** In what is kept, replace each of the characters below by `U+` and its code in four upper-case
     hexadecimal digits (`U+202E`, `U+001B`, `U+0085`, `U+FEFF`, `U+D83D`):
     - U+0000 to U+0008, U+000B, U+000C, U+000E to U+001F (the C0 controls except tab, line feed and
       carriage return, which stay as they are), U+007F, and U+0080 to U+009F (the C1 controls);
     - U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069 (the direction controls);
     - U+2028, U+2029, U+FEFF;
     - a surrogate (U+D800 to U+DFFF) that is not part of a pair. A whole pair stays as it is.
  A text of 1,000 characters or fewer is returned after step 2 alone. A longer one is returned as
  `t('shown.cut', { start, count })`, where `start` is the result of step 2 and `count` the length of step 1:
  `shownText('x'.repeat(1001))` is `'x'.repeat(1000)` followed by `… (1,001 characters in all)`, and in
  Spanish by `… (1,001 caracteres en total)`. Because the cut comes first, a text of 1,000 override
  characters is returned as `U+202E` a thousand times with no note, and a pair that the cut splits shows as
  the code of its first half. Every other character is returned unchanged (letters of any script, spaces,
  the no-break space, `→`, `…`, `<`, `&`).

**Where it is applied.**

- `src/render.js`: every text the drawing puts in an element goes through `shownText` at the one place
  where an element gets its text (the helper that sets `textContent`), and so does the tag text that is
  appended to a field's first cell as a text node. This is one call for the whole text of an element, so a
  text made of two values (the direction `sender → target`, a line of the timeline) is cut as one text: no
  element of `#summary`, `#timeline` or `#decode` gets a text longer than 1,000 characters and the note.
  The entries of the filter lists get it too. What `present` gives is unchanged: values stay as the log has
  them, and a filter still filters by the value itself (the entry `CLIU+202EA` chooses the sender whose
  value holds the character).
- `src/main.js`: a file's name goes through `shownText` before it is placed in a text of the catalogue:
  in `#file-label` (also the `ready` line), in each row of `#files` (the first and last time of a row too),
  and in the progress text of a file being read. A step text that is not the reading of a file, and the
  text of a `failed` answer, go through it whole.
- `src/filework.js`: the file name inside a refusal's `reason` goes through `shownText` before it is placed
  in the catalogue text (`bin<U+202E>gnp.log is not a text file.` becomes `binU+202Egnp.log is not a text
  file.`; a damaged gzip file likewise). The `file` property of the answer stays the name as given: the page
  compares it with the files it holds.
- `styles.css`: a second layer. One rule with `unicode-bidi: isolate;` for exactly these selectors:
  `#file-label`, `#files span`, `#progress-text`, `.event span`, `.card-head span`, `.order-story strong`,
  `.order-story span`, `.session-version`, `.pair-text`.

`src/render.js` keeps to the rules the existing source checks set for it: no new property is written on an
element, and the import of `./i18n/index.js` is already allowed there.

**The catalogue.** Add these entries to `src/i18n/en.js` and `src/i18n/es.js`, each exactly as given and at
the place named (the same place in both files). Nothing else in either file changes.

After the line of `'main.rulesCleared'`:

```
  'main.unexpected': 'FIX Lens could not read the log because of an unexpected error.',
  'main.repeatsLeftOut': 'Left out because the same file was chosen more than once: {names}',
```
```
  'main.unexpected': 'FIX Lens no ha podido leer el log por un error inesperado.',
  'main.repeatsLeftOut': 'No se han leído por haberse elegido el mismo archivo más de una vez: {names}',
```

After the line of `'filework.badOrder'`:

```
  'filework.unexpected': 'FIX Lens could not read the log because of an unexpected error.',
```
```
  'filework.unexpected': 'FIX Lens no ha podido leer el log por un error inesperado.',
```

After the line of `'pieces.tooLarge'`:

```
  'pieces.lineTooLong': 'A line of the log is longer than {limit} bytes; FIX Lens does not read lines that long.',
```
```
  'pieces.lineTooLong': 'Una línea del log tiene más de {limit} bytes; FIX Lens no lee líneas tan largas.',
```

After the line of `'present.also.other'`:

```
  'present.alsoMany': 'The same execution is in {count} other messages. The first {shown} are {list}.',
```
```
  'present.alsoMany': 'La misma ejecución está en otros {count} mensajes. Los primeros {shown} son {list}.',
```

After the line of `'present.noMatch'`, these seven lines (five entries, one empty line, one entry), so that
the empty line that was after `'present.noMatch'` now follows `'shown.cut'`:

```
  'present.moreFields.one': '{count} more field is not shown.',
  'present.moreFields.other': '{count} more fields are not shown.',
  'present.moreFindings.one': '{count} more finding is not shown.',
  'present.moreFindings.other': '{count} more findings are not shown.',
  'present.filterMore': 'The first {shown} of {count} values are listed.',

  'shown.cut': '{start}… ({count} characters in all)',
```
```
  'present.moreFields.one': 'No se muestra {count} campo más.',
  'present.moreFields.other': 'No se muestran {count} campos más.',
  'present.moreFindings.one': 'No se muestra {count} incidencia más.',
  'present.moreFindings.other': 'No se muestran {count} incidencias más.',
  'present.filterMore': 'Se listan los primeros {shown} de {count} valores.',

  'shown.cut': '{start}… ({count} caracteres en total)',
```

The character after `{start}` is the ellipsis U+2026. Each file then has 264 entries.

**Existing tests.** Two tests of the repository pin the catalogue by hash. This ticket changes exactly these
four lines, and no other line of an existing test. This is the owner's written permission for them.

`test/i18n-catalog-bytes.check.js`, lines 9 to 10 (hashes of the two catalogue files with the eleven new entries):

```
-    ['en.js', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
-    ['es.js', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
+    ['en.js', 'fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3'],
+    ['es.js', '789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672'],
```

`test/i18n.test.js`, lines 98 to 99 (hashes of the two catalogues with the eleven new entries):

```
-    ['en', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
-    ['es', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
+    ['en', 'bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79'],
+    ['es', '8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6'],
```

If a hash does not match after the edit, the catalogue file is not exactly as given above: correct the file,
not the hash.

Acceptance criteria
- AC1: `shownText` returns the code for each character of the list (`shownText('ok\u202Egnp.log')` is
  `okU+202Egnp.log`), for a surrogate that is not part of a pair, and keeps a whole pair, tab, line feed,
  carriage return and every other character; `shownText(12)` is `'12'`.
- AC2: A text of 1,000 characters is returned whole; one of 1,001 as its first 1,000 characters and
  `… (1,001 characters in all)`; one of 1,234,567 says `1,234,567`; in Spanish `… (1,001 caracteres en
  total)`. The cut comes before the codes, and the length is that of the text as given.
- AC3: After a log is pasted whose sender, target, ids, text, account, message type, time and a tag carry
  characters of the list, no text node and no attribute value of the page's body holds one of them raw (the
  box the visitor types in is not a text node); the codes are there instead (`CLIU+202E` in the timeline and
  in a filter list, the whole value with its codes in the card). The same holds after choosing each order
  (`button.order-pick`) and each session (`button.session-pick`).
- AC4: A filter entry shown with a code still filters by the value itself.
- AC5: With values of 30,000, 5,000, 2,500 and 1,001 characters in a pasted log, no text node of `#summary`,
  `#timeline` or `#decode` is longer than 1,100 characters, and the cells of the cards hold each value as its
  first 1,000 characters and `… (30,000 characters in all)`, `… (5,000 characters in all)` and so on; on the
  Spanish page `… (5,000 caracteres en total)`.
- AC6: A file named `ok<U+202E>gnp.log` is named `okU+202Egnp.log` in `#file-label`, in `#files` when two
  files are open, and in the note when it is refused; the `reason` the file work gives holds the code and
  no raw character, and its `file` is the name as given. A file name of 5,004 characters is shown in
  `#file-label` as its first 1,000 characters and `… (5,004 characters in all)`.
- AC7: `styles.css` has `unicode-bidi: isolate` for the nine selectors above.
- AC8: The two catalogue files hold the eleven new entries exactly as given, with the same places in both
  languages; `t` and `tn` give the texts above.
- AC9: Every existing test passes; the only changes to existing tests are the four hash lines above.

Files expected to change: `src/i18n/index.js`, `src/i18n/en.js`, `src/i18n/es.js`, `src/render.js`,
`src/main.js`, `src/filework.js`, `styles.css`; `test/i18n.test.js` and `test/i18n-catalog-bytes.check.js`
(the four lines); new tests.
