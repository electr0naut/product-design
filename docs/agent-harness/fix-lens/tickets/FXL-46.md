+++
key = "FXL-46"
title = "Readers: the reader interface, the list of readers, the FIX reader; analyse chooses the reader"
rank = 46
blocked_by = ["FXL-45"]
labels = []
+++
Fourth ticket of theme F, readers (PRD v2.0 US-019, AC-100, AC-102, AC-105; technical design v2.0 sections
33, 34, 36 and 41). What `analyse` does for FIX moves into a reader, and `analyse` becomes the place that
chooses the reader. A second reader can then be added without touching the core or the page. For a FIX log
nothing changes.

**A reader** is an object `{ id, name, noun, empty, detect(text), read(text, options) }`, and may have
`reread(reading, options)`.
- `detect(text)` returns a number from 0 to 1: how sure the reader is that the text is its format. It
  looks at the first 4,096 characters only.
- `read(text, options)` returns the reading: what `analyse` returns today.
- `reread(reading, options)` returns the reading for other options without reading the text again.

**New `src/readers/fix.js`.** It exports the FIX reader, `fixReader`:
- `id`, `name`, `noun`, `empty`: the values FXL-43 put in `result.reader`.
- `read(text, chosen)`: today's body of `analyse`: limits, framing, decode, validation, groups, sessions,
  timeline, facts. `reread(reading, chosen)`: today's body of `reanalyse`.
- `detect(text)`: 1 when the first 4,096 characters hold `8=FIX`, then on the same line one of the
  delimiters the framing accepts (SOH, `|`, `^A`, `<SOH>`) directly followed by `9=`; otherwise 0.
- It imports the FIX modules and `limits.js`, and nothing of the core or the page.

**New `src/readers/index.js`.**
- `READERS`: the list of readers, an array. It holds `fixReader`.
- `readerFor(text, id)`: the reader of `READERS` with that `id`; without one, the reader with the highest
  `detect(text)` above 0, the earlier in the list on a tie; with none above 0, the FIX reader.

**`src/analyse.js`** imports `./readers/index.js` and nothing else.
- `analyse(text, options = {}, readerId)` returns `readerFor(text, readerId).read(text, options)`.
- `reanalyse(result, options = {})` finds the reader whose `id` is `result.reader.id` and returns its
  `reread(result, options)`; when the reader has no `reread`, it returns `result` itself.

The constants of the FIX reader (`reader`, `has`, `filters`) move with the body; `src/facts.js` keeps
`facts`. `src/main.js` and `src/render.js` do not change.

Acceptance criteria
- AC0: `READERS` holds a reader with `id` `fix`, `name` `FIX log`, `noun` `['message', 'messages']` and
  the functions `detect` and `read`.
- AC1: Its `detect` gives 1 for a FIX message with each of the four delimiters and for a log line with
  text before the message, and 0 for an empty text, for a delimited file and for `8=FIX is how a message
  starts`.
- AC2: FIX that starts within the first 4,096 characters is detected; FIX that starts after them is not.
- AC3: `fixReader.read(text, {})`, `analyse(text)` and `analyse(text, {}, 'fix')` are equal for a FIX log.
- AC4: A text no reader recognises is read by the FIX reader and gives the empty result of today; so is
  FIX that starts after the first 4,096 characters, which is then decoded as today.
- AC5: With a second reader added to `READERS` whose `detect` gives 0.5 for its own text, `analyse` uses it
  for that text and the FIX reader for a FIX log; taken out of the list again, the text is read as FIX.
- AC6: A reader that is named is used whatever the text looks like, and gets the options; a name that no
  reader has is ignored.
- AC7: `reanalyse` of a reading whose reader has no `reread` returns that reading; for a FIX log it gives
  what `analyse(text, options)` gives.
- AC8: The page draws the second reader's reading, through `render` and from paste to cards through
  `main.js`: its name on the strip, its records as cards, its orders, its filter, the trading summary; and
  a FIX log pasted after it is read as FIX.
- AC9: `analyse.js` imports only `./readers/index.js`; `readers/index.js` imports only `./fix.js`; the FIX
  modules import nothing of the core, the page or the readers folder.

Files expected to change: `src/readers/fix.js` (new), `src/readers/index.js` (new), `src/analyse.js`,
`test/readers.test.js` (new), `test/analyse.test.js`, `test/static-checks.test.js`. If a tool or a check
lists the source files by name or folder (`tools/audit-source.mjs`, the static checks), it must cover
`src/readers/` too. No existing test is expected to change.
