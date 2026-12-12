+++
key = "FXL-47"
title = "Readers: the delimited reader for an order-history export"
rank = 47
blocked_by = ["FXL-46"]
labels = []
+++
Fifth ticket of theme F, readers (PRD v2.0 US-019, AC-104; technical design v2.0 sections 34, 37 and 42).
A second reader proves the layers: an order-history export with a header line is read into the same
records as a FIX log, and the core and the page show it without a change. Nothing changes for a FIX log.
Section 37 calls its column table a guess and asks for the owner's word before this ticket: Ubay Gonzalez
said on 2026-11-29 that the guess will do for now ("2 yes for now").

**New `src/readers/delimited.js`.** It exports `delimitedReader`, a reader as FXL-46 defines it:
- `id` `delimited`, `name` `Order history (delimited)`, `noun` `['row', 'rows']`, `empty`
  `No rows found in the pasted text.` It has no `reread`.
- `detect(text)`: reads the header line, which must start within the first 4,096 characters; 0.9 when it has a symbol column, a
  side column and one of the three identifier columns, otherwise 0.
- `read(text)` returns the reading: `{ ok, limit, reader, has, filters, messages, errors, decoded,
  timeline, pairs, sessions }`. `has` is all false. `messages`, `timeline`, `pairs` and `sessions` are
  empty lists.
- It imports nothing: no FIX module, nothing of the core or the page.

**Lines.** A byte order mark at the start is dropped. Lines end with LF, CRLF or CR. A line that is empty
or only spaces is skipped and has no number. The header is the first line left; the others are rows,
numbered from 1.

**Delimiter.** Comma, semicolon or tab: the one that splits the header into the most values; on a tie
comma, then semicolon, then tab. A value may start with a double quote; it then runs to the closing
quote, may hold the delimiter, and `""` in it is one quote.

**Columns** are found by their header without regard to case, spaces, `_` and `-`. When two columns give
the same fact, the first does.

| Fact | Headers |
|---|---|
| time | `time`, `timestamp`, `datetime`, `transacttime` |
| kind | `event`, `type`, `exectype`, `status` |
| `clOrdId` | `clordid`, `clientorderid` |
| `origClOrdId` | `origclordid`, `originalclientorderid` |
| `orderId` | `orderid` |
| `execId`; `execRefId` | `execid`, `executionid`; `execrefid` |
| `symbol`; `side` | `symbol`, `instrument`; `side` |
| `orderQty`; `price` | `orderqty`, `quantity`, `qty`; `price`, `limitprice` |
| `lastQty`; `lastPx` | `lastqty`, `fillqty`, `filledqty`; `lastpx`, `fillprice` |
| `cumQty`; `leavesQty`; `avgPx` | `cumqty`; `leavesqty`; `avgpx`, `averageprice` |
| `account` | `account` |
| `client`; `executor` | `client`, `sender`; `broker`, `venue`, `executor`, `target` |

**A record** (one per row with as many values as the header): `{ number, label, head, order,
filterValues, fields }`.
- `fields`: one per column, in order: `{ name, value, enumName: null, known: true }`, `name` the header
  as written. No `tag`. The cells of the three identifier columns get `link: true` when not empty.
- A fact is the cell's string as written, or null when the cell is empty or the file has no such column.
- The kind word is the kind cell, trimmed, without regard to case: `new` is `new`; `fill`, `trade`,
  `partial fill` are `fill`; `cancel request` is `cancelRequest`; `replace request` is `replaceRequest`;
  `cancelled`, `canceled` are `cancelled`; `replaced` is `replaced`; `acknowledged`, `ack` are
  `acknowledgement`; `trade cancel`, `bust` are `tradeCancel`; `trade correct` is `tradeCorrect`;
  `rejected` and anything else are `other`.
- `report` is true for `fill`, `trade`, `partial fill`, `cancelled`, `canceled`, `replaced`, `rejected`,
  `acknowledged`, `ack`, `trade cancel`, `bust`, `trade correct`.
- `side`: `buy`, `b`, `1` are `buy`; `sell`, `s`, `2` are `sell`, trimmed and without regard to case;
  anything else is null.
- `order` is null when the row has none of the three identifiers and its kind word is none of the words
  above. Otherwise it is the order facts of FXL-43 with `shown: { side: <the side cell as written or
  null>, type: null, status: <the kind cell as written when report, else null> }` and `counts: true`.
- `label`: the kind cell as written, or `Row` when it is empty or there is no such column.
- `head`: `{ time, from, to, seq: null }`; `from` and `to` are client and executor, and executor and
  client for a report.
- `filterValues`: `account`, `client`, `executor`, only the keys whose column the file has.

**The reading.**
- `filters`: `{ key: 'account', label: 'Account' }`, `{ key: 'client', label: 'Client' }`,
  `{ key: 'executor', label: 'Executor' }`, in that order, only those whose column the file has.
- A row with another number of values than the header is no record but an entry of `errors`:
  `{ number, position: null, rule: 'columns', text: 'Row 3: 2 values where the header has 5' }`.
- `limit`: `{ ok, bytes, messages, warning }`, `messages` the number of rows. Not ok above 10,485,760
  bytes (UTF-8) or 10,000 rows; then nothing is read (`decoded` and `errors` empty, `ok` false) and
  `warning` is `Text has <bytes> bytes and <rows> rows; split it into smaller parts.`; otherwise null.

**`src/readers/index.js`**: `READERS` is `[fixReader, delimitedReader]`.

`src/analyse.js`, the core (`orders.js`, `summary.js`, `filters.js`, `paging.js`) and the page
(`render.js`, `main.js`) do not change. If one of them must change for the page to show a row, stop and
say so in the handoff instead of changing it: that would be a flaw in the layers.

Acceptance criteria
- AC0: `READERS` is the FIX reader, then the delimited reader with the `id`, `name`, `noun` and `empty`
  above and no `reread`.
- AC1: `detect` gives 0.9 for a header with symbol, side and an identifier, with each delimiter and with
  blank lines before it; 0 without one of the three, for an empty text, for a FIX message and when the
  header starts after the first 4,096 characters.
- AC2: `analyse` reads an export with this reader and a FIX log with the FIX reader; named, each reads
  whatever the text.
- AC3: The reading has the eleven keys, `has` all false, the empty lists, and `reanalyse` returns it.
- AC4: Filters are offered, and `filterValues` has keys, only for the columns the file has.
- AC5: A record has its row number, `label`, `head` (turned round for a report), and one field per
  column without `tag`; identifier cells are links when not empty.
- AC6: Every order fact is the string of its column or null; every header of the table is accepted in
  any case and with spaces, `_` or `-`; of two columns for one fact the first wins.
- AC7: Every kind word gives its kind and `report`; every side word its side; `shown` as above.
- AC8: `order` is null for a row with no identifier and no kind word of the list.
- AC9: The delimiter is chosen as above, on a tie too; quoted values keep delimiters and `""` is a quote.
- AC10: CRLF, a byte order mark and blank lines are handled; a row with too few or too many values is an
  error with its row number and the text above, and the rows after it keep their numbers.
- AC11: A header alone gives no rows and the page shows `No rows found in the pasted text.`
- AC12: 10,000 rows are read; 10,001 rows, or more than 10,485,760 bytes, are refused with the warning.
- AC13: `orderGroups`, `tradeSummary`, `filterOptions` and `applyFilters` work on the rows unchanged: a
  replace chain is one order, fills are summed, a bust takes its fill out.
- AC14: The page shows the reader's name, `12 rows`, one card per row with one line per column and an
  empty tag cell, order buttons, no sessions panel; a filter narrows it; a malformed row is shown in its
  place.
- AC15: `readers/delimited.js` imports nothing; `readers/index.js` imports only `./fix.js` and
  `./delimited.js`.

Files expected to change: `src/readers/delimited.js` (new), `src/readers/index.js`,
`test/delimited.test.js` (new), `test/readers.test.js` and `test/static-checks.test.js` where they pin
the list of readers or the imports of `readers/index.js`. No other existing test is expected to change.
