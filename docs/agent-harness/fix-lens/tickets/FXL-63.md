+++
key = "FXL-63"
title = "Core records, and the analysis on them"
rank = 63
blocked_by = ["FXL-61"]
labels = []
+++
A file of 500,000 messages cannot be kept as decoded messages with all their fields. Technical design
section 55: for each valid message the file path keeps one small **core record**, and the analysis
(sessions, timeline, order book, order groups, summary, filters) runs on those records and gives exactly
what it gives for the same log when pasted. **Nothing changes for a pasted log**: `analyse(text)` and
`reanalyse` give what they give today, and the existing tests pass unchanged (AC9 names the one exception).

**New module `src/core.js`**

- `KEPT_TAGS`: the frozen list of the tags whose first value a record keeps, exactly these, in this order:
  1, 6, 7, 8, 11, 14, 16, 17, 19, 20, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 49, 50, 52, 54,
  55, 56, 57, 58, 59, 60, 103, 108, 112, 122, 123, 141, 142, 143, 150, 151, 371, 372, 373, 380, 790.
- `textOf(value)`: a value from `createPieceReader` has one character per byte. `textOf` gives its text:
  when the value is all ASCII, the value; when its bytes are valid UTF-8, the decoded text; otherwise the
  value as it is. Never an error, never a replacement character.
- `coreRecord(candidate)`: takes a valid candidate of `createPieceReader`
  (`{ number, offset, length, line, fields }`, `error` null) and gives its record. The values of the fields
  are turned to text with `textOf` first; `decode` and `validate` run on that message as they do for a
  pasted one; then only this is kept:
  - `number`, `offset`, `length`, `line`, as the candidate has them;
  - `label`, `beginString`, `supported`, as `decode` gives them;
  - the first value of each kept tag the message has, and, where the dictionary gives that value a meaning,
    the meaning (the analysis shows some values by their meaning). How these are held is yours to choose;
    they are read only through `valueOf` and the functions of this module;
  - `findings`: what `validate` gives. Messages without findings **share one empty list**, they do not
    each carry their own;
  - `identity`: a string of 32 lower-case hex characters, a 128-bit digest of the text that identifies a
    message today (the JSON text of all its fields, tag and value, in order). Two 64-bit sums worked out
    differently from each other (the design names FNV-1a), 16 characters each. The same fields give the
    same identity whatever the delimiter, line or place in the file; any difference in any field, kept or
    not, in the order of the fields or in the begin string gives another.
  - A record has **no `fields` and no `groups`**, and its size does not depend on the fields that are not
    kept: a message with 300 more custom fields gives a record of the same size.
- `valueOf(message, tag)`: the first value of the tag, or `null` when the message does not have it. For a
  record it answers from the kept values, and for a tag outside `KEPT_TAGS` it **throws** an error that
  names the tag (so a module that comes to need another tag fails loudly and adds it to the list). For a
  message of the paste path it answers from its fields, for any tag, as the code does today.
- `identityOf(message)`: the record's `identity`; for a message of the paste path the JSON text of its
  fields, as today.

The design calls the identity function `fieldIdentity`; it is `identityOf` in `src/core.js` here, because
`sessions.js` reads its values through `core.js` and must not be imported back by it. Remove
`fieldIdentity` from `sessions.js`.

**The analysis reads through `valueOf`.** `sessions.js`, `timeline.js`, `facts.js`, `execution.js` and
whatever else looks up a field of a message read it through `valueOf` (and `identityOf` for repeats), so
that the same code serves both kinds of message. No second copy of any rule, no branch on the kind of
message outside `src/core.js`.

**`analyseRecords(records, errors, options)` in `src/analyse.js`**

- `records`: the core records of the valid candidates, in order. `errors`: the `error` of each candidate
  that has one, in order. `options`: as `analyse` takes (the session rules).
- It gives a result as `analyse` gives for the same log pasted: `ok`, `sessions`, `pairs`, `timeline`,
  `orders`, `errors`, `reader`, `has`, `filters`, and `decoded` with one entry per valid message carrying
  everything the analysis attaches (`number`, `label`, `beginString`, `supported`, `findings`, `session`,
  `direction`, `repeats`, `head`, `order`, `filterValues`, `notes`, `also`, `answer`, `answers` where
  they apply), equal value for value. `tradeSummary`, `leftOutFills`, `orderGroups`, `filterOptions` and
  `applyFilters` give the same on it.
- The entries of `decoded` also carry `offset`, `length` and `line`, and have no `fields` and no `groups`.
- `reanalyse(result, rules)` works on this result as on a pasted one, and `analyseRecords` does not change
  the records it was given (the same records can be analysed again).
- It goes through the reader registry like `analyse` does: `analyse.js` still imports only `./orderbook.js`,
  `./orders.js` and `./readers/index.js`.
- It does not check the limits of the paste path; the file limits were applied when the pieces were read.

Text outside ASCII: a UTF-8 file gives what the same text gives pasted. A file in a single-byte encoding
(its counts made for one byte per character) gives what the paste path gives for the same characters.

Speed: 60,000 records are made in a few seconds; 20,000 messages (5,000 orders) are analysed from their
records in no more than five times what the paste path takes for 10,000.

Acceptance criteria
- AC0: For generated logs with orders, fills, replaces, cancels, rejects, repeats, sequence gaps, two
  sessions, malformed lines, noise, findings of every rule and unsupported versions: reading the bytes with
  `createPieceReader` (at several piece sizes), making records with `coreRecord` and analysing with
  `analyseRecords` gives the same sessions, pairs, timeline, orders, errors, reader, filters, summary,
  order groups, filter choices and filtered lists as `analyse` of the same text.
- AC1: The same with a session rule given to `analyseRecords`, and with `reanalyse` on its result, there
  and back; the records are unchanged after.
- AC2: The same for logs with text outside ASCII, as a UTF-8 file and as a single-byte file.
- AC3: `KEPT_TAGS` is the list above. A record and an entry of `decoded` have no `fields` and no `groups`;
  a record keeps its number, offset, length and line; a record of a message with 300 more custom fields of
  60 characters is no more than 64 bytes larger (`v8.serialize`) than without them.
- AC4: `valueOf` gives the first value of a kept tag (an empty value as `""`), `null` when absent, throws
  naming the tag for 5001, 9, 10, 453 and 0 on a record, and answers for any tag on a pasted message.
- AC5: The identity is 32 hex characters, the same for the same fields in another delimiter form, and
  different after swapping two fields, changing or renaming or repeating or dropping a field that is not
  kept, changing a kept value by a trailing space, or changing the begin string. 60,000 different messages
  give 60,000 identities, 60,000 different first halves and 60,000 different second halves, and no identity
  has two equal halves.
- AC6: Records of messages without findings share the same empty list.
- AC7: A message repeated with others between it is marked as a repeat from the records as when pasted.
- AC8: `textOf` as described: ASCII, valid UTF-8, a single-byte value, a lone lead byte, and a value that
  is UTF-8 at the start and not at the end.
- AC9: The speeds above. Every existing test passes without being changed, except the import checks of `test/static-checks.test.js`, which
  change only as far as needed to name `core.js` (a module the FIX modules and the FIX reader may import, and
  held to their rules); no check is removed, and none is loosened for
  any other module.

Files expected to change: `src/core.js` (new), `src/analyse.js`, `src/readers/fix.js`, `src/sessions.js`,
`src/timeline.js`, `src/facts.js`, `src/execution.js`, and their tests (`test/core.test.js` new). Not
`src/pieces.js`, `src/render.js`, `src/present.js`, `src/main.js`, `index.html` or `styles.css`.
