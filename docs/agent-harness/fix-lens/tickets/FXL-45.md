+++
key = "FXL-45"
title = "The filters and the page read what the reader gives: head, filter values, reader and has"
rank = 45
blocked_by = ["FXL-44"]
labels = []
+++
Third ticket of theme F, readers (PRD v2.0 US-019, AC-101, AC-103, AC-105; technical design v2.0 sections
33, 35, 38 and 41). `src/filters.js`, `src/paging.js` and `src/render.js` stop looking for FIX tags and
read what FXL-43 put on the result and on every record. For a FIX log the page changes in one place: the
strip starts with the reader's name.

**`src/filters.js`.**
- The filters are the keys of the records' `filterValues` (those of the first record; every record of one
  reading has the same keys). `filterOptions(decoded)` returns, per key, the distinct values that are not
  `null` and not empty, sorted as today. With no record it returns `{}`.
- `applyFilters(decoded, chosen)`: a chosen key that the records carry keeps the records whose
  `filterValues[key]` equals the chosen value. The key `account` keeps, as today, every record of an order
  that has a record with that account. `findings` and `session` stay as they are.
- The export `FILTERS` is removed. It reads no `fields`.

**`src/paging.js`.** `pageLabel(info, narrowed, nouns = 'messages')`: the line starts with `nouns` with its
first letter in upper case (`Messages 1 to 200 of 450`, `Rows 1 to 200 of 450 shown`).

**`src/render.js`.** `result` is what `analyse` returns: it has `reader`, `has` and `filters`.
- **Strip:** a `span.reader` with `result.reader.name` is the first child of `div.stats`. The first figure
  uses `result.reader.noun` (`4 messages`, `1 row`, `2 of 3 rows`). The sequence-gap figure is drawn only
  when `has.sequence`, the `span.findings-stat` only when `has.findings`.
- **Filters:** one `label.filter` per item of `result.filters`, with its `label`, also when there is no
  record (then every select is disabled). The findings checkbox only when `has.findings`. "Narrowed" and
  the Clear button go by the keys of `result.filters`.
- **Sessions panel:** only when `has.sessions`.
- **Card:** the head's direction, sequence and time come from `message.head` (`from → to`, `seq N` or
  empty when `seq` is `null`, `time` as it is or empty). A value is an order button when its field has
  `link: true`, never because of its tag. The tag cell shows `field.tag`, or nothing when the field has
  none. Group indentation only when `has.groups`.
- **Timeline:** an event's ClOrdID, OrderID or OrigClOrdID is a button when it is not empty and equals
  `clOrdId`, `orderId` or `origClOrdId` of the `order` of the record with the event's number; otherwise it
  is the `span.id` of today.
- **Order banner:** from the order facts of the group's records that are not repeats. Terms: the record of
  `kind` `new`, or the first: `shown.side`, `orderQty`, `symbol`, `@ price` when there is a price,
  `shown.type`. State: the last record with `report` true: `shown.status`, then `<cumQty> filled`, with
  `@ <avgPx>` when there is one, when `cumQty` is a number above zero.
- **Empty texts:** with no record at all, `result.reader.empty`; with none left by the filters,
  `No <noun, plural> match the current filters.`
- **Pager:** `pageLabel` gets the plural noun.
- The module looks up no field by tag, and imports only `orders.js`, `summary.js`, `filters.js` and
  `paging.js`.

Acceptance criteria
- AC0: `filterOptions` of records with `filterValues` `{ venue, account }` returns those two keys;
  `applyFilters` with `{ venue: 'XPAR' }` keeps the records with that venue; with `{ account }` it keeps
  the whole order.
- AC1: For a FIX log, `filterOptions` and `applyFilters` give the same for `analyse(text).decoded` and for
  the same records with their `fields` taken away.
- AC2: For a FIX log the strip's first child is `span.reader` with `FIX log`; the `.stat` figures, the
  five filters, the findings checkbox, the sessions panel, the card heads, the id buttons and the order
  banner are as before. `OrderID NONE` on a timeline row is still not a button.
- AC3: For a reading with reader `{ name: 'Test export', noun: ['row', 'rows'] }` and `has` all false, the
  strip reads `Test export`, `3 rows`, `3 valid`, `0 malformed`, `1 order`; there is no findings figure,
  no findings checkbox and no sessions panel, even when `sessions` holds one.
- AC4: The filters drawn are those of `result.filters`; choosing a value calls `setFilter(key, value)`.
- AC5: A chosen filter gives `2 of 3 rows`; with nothing left the text is `No rows match the current
  filters.`; with no record it is the reader's `empty`.
- AC6: The card head is drawn from `head`; a `null` leaves its part empty.
- AC7: A field without `tag` has an empty tag cell; a field with `link: true` is an order button; a field
  with tag 11 and no `link` is not.
- AC8: The order banner and the trading summary of such a reading come from its order facts.
- AC9: An event's identifier is a button only when it is one of its record's order facts.
- AC10: `has.groups` false draws no indentation even when a record has `groups`.
- AC11: The pager line of 450 such records on page 2 reads `Rows 201 to 400 of 450`.
- AC12: `orders.js`, `summary.js`, `filters.js`, `paging.js`, `render.js` and `main.js` contain no lookup
  of a field by tag, and import only each other, `limits.js` and `analyse.js`.

Files expected to change: `src/filters.js`, `src/paging.js`, `src/render.js`, `test/filters.test.js`,
`test/paging.test.js`, `test/render.test.js`, `test/static-checks.test.js`, `styles.css` (a rule for
`span.reader`, in the style of the strip). A test that hands `render`, `filterOptions` or `applyFilters` a
record or a result built by hand is changed to build it through `analyse`, or to add the keys of FXL-43;
a test of the `FILTERS` export is changed to read `analyse('').filters`. Say in the handoff how many tests
were changed this way.
