# FIX Lens: draft of theme F, readers (not approved)

**Status: draft of 2026-11-29, not approved.** Asked for by Ubay Gonzalez on 2026-11-29: "lets decouple the
frontend from the backend from the best of our ability to plug other protocols formats of input and even
stuff that isnt FIX so that we can reuse pieces for decoding and summarising orders history files". Timing
chosen by him the same day: after FXL-42 and before step 4. On approval, part 1 goes into the PRD and part 2
into the technical design as sections 33 to 39; until then neither document changes and no ticket is written.

## Part 1. For the PRD

### US-019: Other inputs than FIX

**As a** support technician
**I want to** paste an order-history file that is not FIX and get the same order story and trading summary
**So that** I can use one tool for every record of what happened to an order

- AC-100: The page reads its input through a **reader**. A reader turns the pasted text into records, order
  facts and, when its format has them, sessions and sequence events. FIX is one reader.
- AC-101: The order story, the trading summary, the filters, the paging and the page use only what a reader
  gives them. They read no FIX tag and work the same for every reader.
- AC-102: The page chooses the reader from the pasted text and says which one it used. Text that no reader
  recognises is read as FIX, as today.
- AC-103: A part of the page that needs something the reader does not give (the sessions panel, sequence
  events, the specification findings) is left out, without an error.
- AC-104: A second reader, for a delimited order-history file with a header row, proves it: its rows are
  shown as cards, grouped into orders, summed in the trading summary and can be filtered.
- AC-105: For a FIX log nothing the user sees changes, except the line that names the reader.

Delivery plan: a step between step 3 and step 4, "3b. Readers", 5 tickets. Steps 4 to 6 keep their content
and are numbered after it.

## Part 2. For the technical design

### 33. Three layers (theme F)

| Layer | Modules | May import | Knows FIX |
|---|---|---|---|
| Reader, FIX | `framing`, `dictionary`, `dictionary/*`, `decode`, `validate`, `groups`, `execution`, `sessions`, `timeline`, new `facts`, new `readers/fix` | each other, `limits` | yes |
| Reader, delimited | new `readers/delimited` | `limits` | no |
| Core | `limits`, `orders`, `summary`, `filters`, `paging`, `analyse`, new `readers/index` | core modules; `analyse` and `readers/index` also import the readers' entry modules | no |
| Page | `render`, `main` | core modules | no |

- **Files do not move.** The 40 hidden test files and the product's tests import the modules by path. The
  layers are held by a static check instead (section 38): a core or page module has no numeric tag in its
  source and imports nothing from a FIX reader module other than through `readers/index`.
- A later theme can move the files into folders once nothing else is in flight; it would change no behaviour.

### 34. What a reader gives (theme F)

A **reader** is `{ id, name, noun, detect(text), read(text, options) }`.

- `id` is a fixed word (`fix`, `delimited`). `name` is shown on the page (`FIX log`, `Order history
  (delimited)`). `noun` is the word for one record, singular and plural (`message`, `messages`; `row`,
  `rows`).
- `detect(text)` returns a number from 0 to 1: how sure the reader is that the text is its format. It looks
  at the first 4,096 characters only.
- `read(text, options)` returns a **Reading**. `options` is the reader's own (for FIX: the chosen session
  rules of section 25).

**Reading** is today's Analysis with three more keys. The names `decoded` and `timeline` stay, because the
page and 543 tests use them.

`{ ok, limit, reader, has, filters, messages, errors, decoded, timeline, pairs, sessions }`

- `reader`: `{ id, name, noun }`.
- `has`: `{ sequence, sessions, findings, groups }`, each true or false: what the page may draw.
- `filters`: the list of filters this reader offers, in order: `{ key, label }`.
- `messages`, `pairs`, `sessions`: as today for FIX; empty lists for a reader that has none.

**Record** (an item of `decoded`) is today's DecodedMessage with three more keys:

- `head`: `{ time, from, to, seq }`, strings or null: what the card's head and a timeline row show.
- `order`: the **order facts** of the record, or null when it is not about an order.
- `filterValues`: an object with one string or null per key of `Reading.filters`.

For FIX a field keeps `tag`; every reader gives each field `name`, `value`, `enumName` and `known`.

**Order facts.** All values are the strings of the source, never numbers (AC-097), or null.

| Key | Meaning | FIX source |
|---|---|---|
| `kind` | `new`, `cancelRequest`, `replaceRequest`, `acknowledgement`, `fill`, `cancelled`, `replaced`, `cancelReject`, `tradeCancel`, `tradeCorrect`, `status`, `other` | 35 and `executionKind` |
| `client`, `executor` | the two parties that scope the identifiers (section 12) | 49 and 56, by direction |
| `clOrdId`, `origClOrdId`, `orderId` | identifiers; `orderId` is null for FIX `NONE` | 11, 41, 37 |
| `execId`, `execRefId` | the report's own id and the one it cancels or corrects | 17, 19 |
| `symbol`, `side` | `side` is `buy`, `sell` or null | 55, 54 |
| `orderQty`, `price` | the order's terms | 38, 44 |
| `lastQty`, `lastPx`, `cumQty`, `leavesQty`, `avgPx` | what a report says | 32, 31, 14, 151, 6 |
| `account` | | 1 |
| `counts` | false when the record must stay out of the trading summary (an unsupported version, a repeat) | `supported`, `repeats` |

### 35. The core reads facts only (theme F)

- `orderGroups(decoded)` builds its keys from `record.order` (`client`, `executor`, `clOrdId`,
  `origClOrdId`, `orderId`) with the rules of section 12 unchanged. A record whose `order` is null is in no
  group.
- `tradeSummary(decoded, shown)` reads `record.order` with the rules of sections 13, 21 and 27 unchanged.
- `filterOptions` and `applyFilters` read `record.filterValues` for the keys of `Reading.filters`; `session`
  and `findings` stay as they are and are offered only when `has.sessions` or `has.findings` is true.
- `render` draws the card head from `record.head`, the first figure of the strip with `reader.noun`, and a
  `span.reader` with `reader.name` at the start of the strip. It draws the sessions panel, the sequence
  figure of the strip, the findings filter and the group indentation only when `has` allows.
- A record without `order`, `head` or `filterValues` (a hand-built one in an old test) is read as before by
  the FIX reader's `facts(record)`, called once by `analyse`. The core itself has no such fallback: the
  tests that hand a core function a bare FIX message are changed to pass it through `facts` first, and the
  tickets list them.

### 36. The FIX reader (theme F)

- New `src/facts.js`: `facts(message)` returns `{ head, order, filterValues }` for one decoded FIX message.
  It is the only place outside the FIX reader's own modules that maps tags to meanings.
- New `src/readers/fix.js`: the reader object. Its `read` is today's `analyse` body: limits, framing,
  decode, validation, groups, sessions, timeline, then `facts` on every record. Its `detect` returns 1 when
  the text holds `8=FIX` followed by a delimiter and `9=`, otherwise 0.
- `analyse(text, options, readerId)` in `src/analyse.js` becomes the core's entry: it asks
  `readers/index` for the reader with the highest `detect`, or the one named, and returns its Reading. With
  no reader above 0 it uses FIX, so a text without any FIX gives the same empty result as today.
  `reanalyse(result, options)` calls the same reader again.

### 37. The delimited reader (theme F)

`src/readers/delimited.js` reads an order-history export: one header line, one line per event.

- **Delimiter:** comma, semicolon or tab, whichever splits the header line into the most columns. A value
  may stand in double quotes, with `""` for a quote. No line breaks inside a value.
- **Columns** are found by their header, without regard to case, spaces, `_` or `-`:

| Fact | Headers accepted |
|---|---|
| `head.time` | `time`, `timestamp`, `datetime`, `transacttime` |
| `kind` | `event`, `type`, `exectype`, `status` |
| `clOrdId` | `clordid`, `clientorderid` |
| `origClOrdId` | `origclordid`, `originalclientorderid` |
| `orderId` | `orderid` |
| `execId`, `execRefId` | `execid`, `executionid`; `execrefid` |
| `symbol`, `side` | `symbol`, `instrument`; `side` |
| `orderQty`, `price` | `orderqty`, `quantity`, `qty`; `price`, `limitprice` |
| `lastQty`, `lastPx` | `lastqty`, `fillqty`, `filledqty`; `lastpx`, `fillprice` |
| `cumQty`, `leavesQty`, `avgPx` | `cumqty`; `leavesqty`; `avgpx`, `averageprice` |
| `account` | `account` |
| `client`, `executor` | `client`, `sender`; `broker`, `venue`, `executor`, `target` |

- **Kind** from the value, without regard to case: `new`, `fill` or `trade` or `partial fill`, `cancel
  request`, `replace request`, `cancelled` or `canceled`, `replaced`, `rejected`, `acknowledged` or `ack`,
  `trade cancel` or `bust`, `trade correct`; anything else is `other`. **Side:** `buy`, `b`, `1` are `buy`;
  `sell`, `s`, `2` are `sell`.
- `detect` returns 0.9 when the header has `symbol`, `side` and one of the order identifiers, otherwise 0.
- Every column is a field of the record's card, with its header as `name`. A row with another number of
  values than the header is an entry of `errors` and no record.
- `has` is all false. `filters` are `account`, `client` and `executor` when their columns exist.
- The limits of section 4 apply to bytes and rows.

**This table is a guess at a generic export.** It is replaced by the columns of a real file when Ubay names
one; the ticket is not written before that or before he says the guess will do.

### 38. Holding the layers (theme F)

A static test reads the sources: no core or page module contains a numeric FIX tag used as a tag (`tag ===
<number>`, a tag passed to a lookup), and its imports are those of the table in section 33. The page's rules
of sections 8.2 and 8.4 do not change.

### 39. Tickets for theme F

| Ticket | What | After |
|---|---|---|
| FXL-43 | `src/facts.js`; `analyse` puts `head`, `order` and `filterValues` on every record (section 36) | 42 |
| FXL-44 | `orderGroups` and `tradeSummary` read order facts only (section 35) | 43 |
| FXL-45 | `filters` and `render` read `head`, `filterValues`, `reader` and `has`; the static check (sections 35, 38) | 44 |
| FXL-46 | The reader interface, `readers/index`, `readers/fix`; `analyse` chooses the reader (sections 34, 36) | 45 |
| FXL-47 | The delimited reader (section 37) | 46 |

Step 4 (section 31's FXL-43 to FXL-46) is numbered FXL-48 to FXL-51 and its sequence logic stays inside the
FIX reader.

### What it costs and what it risks

- For a FIX log nothing changes except the reader's name on the strip. The hidden suite is the proof: it
  must stay green ticket by ticket. Tests that hand a core function a bare FIX message are changed, not
  dropped; I count them when I write the tickets.
- The timeline's events stay the reader's own. A neutral event model for other protocols with sessions is
  not designed here, because the first other reader has none.
- Not in this theme: moving files into folders, a reader for another session protocol, a format picker on
  the page.
