# FIX Lens - Technical Design

**Sections 68 to 73 (phase 3 step 3, search and paged lists: US-022) were written on 2026-12-05 and
approved in advance by Ubay Gonzalez on 2026-12-05 ("preapproved, I dont want it stopped"), with the seven
decisions of section 73.**

**Sections 62 to 67 (phase 3 step 2, several files, rotation and gzip: US-021) were written on 2026-12-03 and
approved by Ubay Gonzalez on 2026-12-04 ("approved", to the draft and the seven decisions of section 67, each
with a recommendation).**

**Sections 52 to 61 (phase 3 step 1, opening files: US-020) were written on 2026-12-02 and approved by Ubay
Gonzalez the same day ("approved", to the draft and the seven decisions of section 61, each with a
recommendation). They are for PRD v3.0; its file limit of 500,000 messages he set the same day ("go with the
recommendation").**

**Sections 33 to 40 (theme F, readers: US-019) were written on 2026-11-29 and approved by Ubay Gonzalez the
same day ("approved fhe readers draft").** They are built after FXL-42 and before step 4.
**Section 41 (the points sections 33 to 40 left open) was written the same day and approved by Ubay Gonzalez
on 2026-11-29 ("1 agree").**
**Section 42 (the delimited reader: what section 37 left open) was written on 2026-11-29 and approved by Ubay
Gonzalez on 2026-11-30 ("approved").**
**The detection window (sections 34 and 42) was reworded on 2026-11-30: the 4,096 characters limit where a
format starts, not where its first line ends. Approved by Ubay Gonzalez the same day ("A", the first of two
options put to him after FXL-47).**

**Section 29 was reworded on 2026-11-30 in three places: the note for one message without a readable time is
written in the singular; a Logon is a reply only to a Logon that is not itself a reply; and a reject writes
the tag number alone, and the reason as it came, when the dictionary does not know them. Approved by Ubay
Gonzalez the same day ("approved", to the three readings put to him before FXL-48 to FXL-51).**
**Two more corrections were approved by Ubay Gonzalez on 2026-11-30 ("approved on all suggestions"): in
section 29, a restarting Logon marked 43=Y does not take the numbers back to 1, as in section 7; in section
28, EndSeqNo 999999 means "to the latest" on FIX.4.2 and on the versions before it (built by FXL-52).**

**Sections 43 to 51 (theme D, orders: US-017 and US-018) were written on 2026-11-30 and approved by Ubay
Gonzalez the same day ("the recommmended is fine", to the decisions of section 51 as put to him).**

**Sections 25 to 32 (theme C, sessions: US-014 to US-016) were written on 2026-11-29 and approved by Ubay
Gonzalez the same day ("approved").**

**Version:** 2.0-E, for PRD v2.0. **Sections 17 to 24 were approved by Ubay Gonzalez on 2026-11-28
("design E approved").** They cover the first theme of phase 2, field-level validation (US-011, US-012,
US-013), and were written on 2026-11-28 after he approved PRD v2.0 ("v2.0 approved, start phase 2"). Sessions
(US-014 to US-016) and orders (US-017, US-018) get their sections later, each before its tickets, and each
needs its own approval. Sections 1 to 16 are version 1.4 and describe the page as built;
where a section from 17 on says it changes one of them, the new section applies once its ticket is built.

**Version 1.4**, for PRD v1.4. **The v1.4 changes (in sections 2, 3, 7, 8.2, 10, 11, 12, 13 and 15,
each marked "v1.4") were approved by Ubay Gonzalez on 2026-11-27 ("v1.4 approved").** Their scope, seven
findings of the validation of 2026-11-27, he had approved the same day ("as recommended").
**The v1.3 changes (sections 4, 9, 10, 15 and the new section 16, each marked
"v1.3") were approved by Ubay Gonzalez on 2026-11-27 ("approved").** Everything else is v1.2.2, unchanged.
**Status of v1.2.2:** v1.2 approved by Ubay Gonzalez (2026-11-26); it replaces v1.1, which was approved under delegation on
2026-11-25. The v1.2.1 clarifications (four corrections and seven additions, none changing the PRD) were approved
by Ubay Gonzalez on 2026-11-27. The v1.2.2 clarification (one addition in section 13, on a report that names an
unmatched report; it changes neither the PRD nor the code as built) was approved by Ubay Gonzalez on 2026-11-27.
**Built by:** the agent delivery harness. Tickets FXL-1 to FXL-18 are built. v1.3 adds FXL-19 to FXL-21. v1.4
adds FXL-22 to FXL-26.

Sections marked **(changed)** differ from v1.1. Sections marked **(new)** are additions. Everything else is
unchanged from v1.1.

## 1. Shape (changed)

FIX Lens is one static page plus plain ES modules. There's no build step for the page itself: the browser loads
`index.html`, which loads `src/main.js` as a module. All logic modules are pure functions with no DOM access
(TR-004), so they're tested with Vitest in Node. Only `src/render.js` and `src/main.js` touch the DOM.

```
index.html              CSP meta tag, header, not-started message, textarea, Decode button, three sections
styles.css              layout and the two themes
src/framing.js          split a paste into messages, parse fields, check framing (TR-002)
src/limits.js           byte and message-count limits (US-004)
src/dictionary/fix42.js, fix44.js   generated, committed: `export default <JSON>;` and nothing else (TR-001)
src/dictionary.js       lookup by BeginString, tag and enum value
src/decode.js           field-by-field decode (US-001)
src/execution.js        what kind of ExecutionReport a message is (TR-003)                      new
src/timeline.js         session and order events, sequence gaps (US-002, TR-003)
src/orders.js           group messages into orders (US-007)                                    new
src/summary.js          executions, trade cancels and corrections, buys and sells (US-008)     new
src/filters.js          the five filters (US-009)                                              new
src/paging.js           which messages are on a page, and the page line (US-010)               v1.3
src/analyse.js          one entry point: limits, then framing, then decode and timeline
src/render.js           DOM output with text nodes and textContent only (TR-006)
src/main.js             wires the page to analyse() and render(); holds the view state
tools/build-dictionary.mjs   Orchestra XML to the two dictionary modules
vendor/orchestra/       OrchestraFIX42.xml, OrchestraFIX44.xml, LICENSE, NOTICE, SOURCE.md (pinned commit)
test/                   Vitest tests, one file per module, plus test/helpers/fix.js
```

The dictionaries are JavaScript modules, not JSON files: a JSON module import is a fetch, and the page's
`connect-src 'none'` blocks it.

## 2. Data model (changed)

All positions are **0-based character offsets into the pasted text** (JavaScript string indices), shown to the
user as 1-based. A ParseError's `position` is the exception: it is already 1-based.

- **Field:** `{ tag: number, value: string, position: number }`. `position` is where the tag starts.
- **Message:** `{ number, start, end, fields }`. `number` is 1-based, in order of appearance among all message
  candidates (valid or malformed). `start` and `end` are offsets in the paste. There is no `beginString` or
  `msgType` property: the version and the type are the first values of tags 8 and 35 in `fields`.
- **ParseError:** `{ number, position, rule, text }`. `rule` is one of `field_without_equals`, `bad_tag`,
  `header_order`, `missing_checksum`, `checksum_format`, `body_length`, `checksum`. `text` is the plain-words
  message (AC-015).
- **DecodedField:** `{ tag, name, value, enumName, known }`. `name` is `"Unknown tag X"` when the tag isn't in
  the dictionary. `enumName` is null for non-enum fields, and `"unknown value"` for an enum value the dictionary
  doesn't list.
- **DecodedMessage:** `{ number, label, supported, fields }`, with `fields` the DecodedFields in message order.
- **TimelineEvent:** `{ number, kind, name, sendingTime, sender, target, seqNum, clOrdId, orderId, origClOrdId,
  execRefId, detail }`. `kind` is `session` or `order`. `origClOrdId` is tag 41 on order events only, and
  `execRefId` is tag 19 on TradeCancel and TradeCorrect events only; both are null everywhere else.
- **Analysis:** `{ ok, limit, messages, errors, decoded, timeline }`. When a limit is exceeded, `ok` is false,
  `limit` holds the measured size and count, and every other list is empty (AC-018).
- **OrderGroup:** `{ clOrdIds: string[], orderIds: string[], numbers: number[] }` (section 12).
- **Execution:** `{ number, symbol, side, qty, px }`, with `side` `"buy"` or `"sell"` (section 13).
- **TradeSummary:** `{ rows, unmatched }`. A row is `{ symbol, buy, sell }`, and each side is
  `{ orders, orderedQty, fills, filledQty, notional, pricedQty }`.
- **View:** `{ orderId: string | null, orderMessage: number | null, filters: { account, senderCompId,
  senderSubId, targetCompId, targetSubId } }`, each filter a string or null. `orderMessage` is the number of the
  message whose id button was pressed (v1.4). It lives in `main.js`, in memory only.

## 3. Framing (TR-002) (changed)

Positions are offsets into the string given to `analyse()`, counted in JavaScript string units (UTF-16). The
textarea already turns CRLF into LF; `\r\n`, `\n` and `\r` all end a line. A message never crosses a line end.

1. **The four delimiter forms:** the SOH character (0x01), `|`, the two characters `^A`, and the five characters
   `<SOH>` (upper case only).
2. **Message start:** outside a message, `8=FIX` starts a candidate at the start of a line, after any delimiter
   form, or after a character that isn't a digit (so `448=FIXCLIENT` never starts one). Text before it on the
   line is ignored. Inside a candidate that hasn't reached its CheckSum, `8=FIX` starts a new candidate only
   right after a separator of that candidate (step 4).
3. **Delimiter per message:** scan from the candidate's start to the end of its line. The candidate's delimiter
   is the form whose first occurrence comes earliest. If none occurs, the candidate is the rest of the line and
   fails `header_order`.
4. **Separators:**
   - When the delimiter is the SOH character, every occurrence is a separator.
   - When it is a text form (`|`, `^A` or `<SOH>`), an occurrence is a separator only in one of these cases:
     it is followed by one or more digits and `=`; it is followed by a line end or by the end of the text; or it
     comes right after a CheckSum field, meaning `10=` and exactly 3 digits where the `10=` itself starts right
     after a separator. Any other occurrence is ordinary text in the value of the field it is in.
   - The other three forms are always ordinary text in that message.
5. **Message end:** a candidate ends after its CheckSum field: a field that starts right after a separator with
   `10=`, followed by 3 digits, then the delimiter, a line end or the end of the text. Failing that, it ends
   where the next candidate starts, or at the line end.
6. **Fields:** split the candidate at its separators. A trailing empty piece after the final separator is
   dropped. With the SOH character, an empty piece in the middle is a field without `=`. With a text form, an
   empty piece cannot occur.
7. **Byte counts.** Nothing is normalised in place, so offsets never move. For a field, its bytes are the UTF-8
   bytes of its text in the paste (`tag=value`, the value including any delimiter text that is not a separator),
   plus one byte, 0x01, for the separator that ends it.

   **Single-byte text (v1.4).** A paste holds characters, not the bytes that were on the wire, and many FIX
   links send accented names in ISO-8859-1, one byte per character. So when rule 5 or rule 6 of step 8 fails
   with the UTF-8 count, and the candidate (from its `start` to its `end`) holds at least one character from
   U+0080 to U+00FF and no character above U+00FF, both rules are checked once more with every character
   counted as one byte, whose value is its code point. When both hold that way, the message is valid.
   Otherwise the error of the UTF-8 count is reported, unchanged. Nothing on the page says which count held.
   Windows-1252 text (a euro sign, curly quotes) is not covered.
8. **Rules, checked in this order; only the first failure is reported:**
   1. a field without `=`: `field_without_equals`;
   2. a tag that isn't a positive integer (digits only, no leading zero, at most 9 digits): `bad_tag`;
   3. fewer than three fields, or the first three tags aren't 8, 9, 35: `header_order`;
   4. the last field isn't tag 10: `missing_checksum`; tag 10 last but its value isn't exactly 3 digits:
      `checksum_format`;
   5. BodyLength 9 isn't a non-negative integer, or doesn't equal the sum of the bytes (step 7) of every field
      after field 9 and before field 10: `body_length`;
   6. the sum of the byte values (step 7) of every field before field 10, modulo 256 and written as 3 digits,
      isn't the value of tag 10: `checksum`.
9. **Error position:** the 1-based position of the failing field's first character; for `missing_checksum`, the
   candidate's end.
10. **Error text:** always `Message N: <problem> at position P`, for example `Message 5: missing CheckSum (tag
    10) at position 234` and `Message 2: BodyLength (9) says 112, actual 108 at position 12`.

A malformed candidate is kept as an error only. It isn't decoded and adds no timeline events (AC-013). Every
other candidate goes on normally (AC-014).

**What text cannot settle.** With a text delimiter, a value that contains the delimiter followed by digits and
`=` is read as a new field. BodyLength still matches, because both readings have the same number of bytes. The
CheckSum does not, so the message is reported with `checksum`. No other reading is tried.

## 4. Limits (US-004)

They're checked **before** framing.
- **Size:** `new TextEncoder().encode(paste).length > 10_485_760`. (v1.3; it was 1,048,576)
- **Count:** the number of message candidates (section 3) `> 10_000`. (v1.3; it was 1,000)

Over either limit, `analyse()` returns `ok: false` with both measured numbers and nothing else. The warning names
both numbers and suggests splitting the log (AC-016, AC-017).

## 5. Dictionary (TR-001) (changed)

- **Source:** `OrchestraFIX42.xml` and `OrchestraFIX44.xml` from github.com/FIXTradingCommunity/orchestrations,
  folder `FIX Standard`.
  - They're **vendored** into `vendor/orchestra/` at one pinned commit, recorded in `SOURCE.md` and as a constant
    in the build script.
  - The repository's `LICENSE` (Apache-2.0) and any `NOTICE` file are copied alongside, **and also into
    `src/dictionary/`** next to the generated files, with a `SOURCE.md` naming the pinned commit (TR-001).
  - Tests and builds never use the network.
- **`tools/build-dictionary.mjs`** reads the XML with a small streaming parser in the script itself, with no
  dependency. It writes `src/dictionary/fix42.js` and `fix44.js`. Each file is exactly `export default `, one
  JSON object, and `;`. The object has the form
  `{ "fields": { "<tag>": { "name", "type", "enumValues": { "<value>": "<symbolicName>" } } }, "commit": "<pinned commit>" }`.
  - `type` is the Orchestra datatype name. `enumValues` is present only for fields with a code set. Description
    text is never copied.
  - Keys are sorted, so the output is byte-for-byte reproducible.
- **Generated files are committed.** A test runs the build into a temp folder and checks the output is identical
  to the committed files, and that the licence files are present.
- **Lookup:** `lookup(beginString, tag)` and `enumName(beginString, tag, value)`. `FIX.4.2` and `FIX.4.4` are
  supported. Any other BeginString makes the message "unsupported version": its label is
  `Message N: unsupported version <value of 8>`, its fields are shown raw, and it still takes part in the
  timeline (section 7).

## 6. Decode (US-001)

`decode(message)` returns the DecodedFields in message order (AC-003, AC-004). Repeated tags stay in order and
aren't errors; an empty value such as `58=` is shown as empty. The message label is
`Message <number>: <MsgType name>`, where the name comes from the dictionary's enum for tag 35 (AC-005). If 35
repeats, the first value counts, here and in the timeline.

## 7. Timeline (US-002, TR-003) (changed)

The analysis walks the valid messages in log order (AC-007), keeping `expected` per **direction**, keyed by the
pair (SenderCompID 49, TargetCompID 56); a missing 49 or 56 is the empty string in the key. A direction counts as
**seen** only after its first message has been processed.

For each message (`seq` is 34 as a number; if 34 is missing or not a number, skip steps 1 to 3):
1. **Logon (35=A) with 141=Y, or with `seq` 1 (v1.4), when 43 isn't `Y`:** set `expected[dir] = 1`. A PossDup
   message never advances or resets (PRD TR-003). A session that starts again at 1 without the flag (a daily
   reset, or an engine set to reset on logout or on disconnect) is so followed from 1, in that direction only;
   the other direction restarts with its own Logon. No timeline event is added for the restart.
2. **SequenceGap check:** only if the direction has been seen, 43 isn't `Y`, the message isn't a SequenceReset
   in Reset mode (35=4 without 123=Y; FIX ignores its MsgSeqNum), and `seq > expected[dir]`. The gap event comes
   **before** the message's own event, with `detail: "expected N, received M"`. The first message of a direction
   never makes a gap, even with 141=Y.
3. **Update `expected[dir]`:**
   - 43=Y: no change. This wins over NewSeqNo, so a resent GapFill changes nothing.
   - SequenceReset (35=4): `expected = 36` when 36 is a positive integer, otherwise `seq + 1`.
   - Otherwise, if `seq >= expected` or the direction hasn't been seen: `expected = seq + 1`. A lower number
     changes nothing and adds no event.
4. **The message's own event**, named from this fixed table (the PRD's names, not the dictionary's):

   | MsgType | Event | kind |
   |---|---|---|
   | A | Logon | session |
   | 5 | Logout | session |
   | 0 | Heartbeat | session |
   | 1 | TestRequest | session |
   | 2 | ResendRequest | session |
   | 4 | GapFill when 123=Y, otherwise Reset | session |
   | 3 | SessionReject | session |
   | j | BusinessReject | session |
   | D | NewOrder | order |
   | F | CancelRequest | order |
   | G | ReplaceRequest | order |
   | 9 | CancelReject | order |
   | 8 | `executionKind(message)`, below | order |

   Other MsgTypes add no event.
5. **`executionKind(message)`** in `src/execution.js` takes a Message or a DecodedMessage with MsgType 8 and
   returns the event name. It checks, in this order:
   1. on `FIX.4.2`, ExecTransType 20: `1` is `TradeCancel`, `2` is `TradeCorrect`, `3` is `OrderStatus`;
   2. on `FIX.4.4`, ExecType 150: `H` is `TradeCancel`, `G` is `TradeCorrect`, `I` is `OrderStatus`;
   3. ExecType 150: `0` is `Acknowledgement`; `1` or `2` on FIX.4.2, or `F` on FIX.4.4, is `Fill`; `4` is
      `Cancelled`; `5` is `Replaced`;
   4. anything else: `ExecutionReport (ExecType X)`; no 150: `ExecutionReport (no ExecType)`.

   For an unsupported version only step 3's `0`, `4` and `5` are mapped. The timeline and the trading summary
   both call this one function, so a Fill in the timeline is always an execution in the summary.
6. **Event fields:** each event carries the message number, the name, SendingTime 52 when present, 49, 56 and 34
   (blank when missing) (AC-010). Order events also carry ClOrdID 11, OrderID 37 and OrigClOrdID 41 when
   present. TradeCancel and TradeCorrect events also carry ExecRefID 19.

## 8. Page and security (TR-004, TR-006, US-005) (changed)

### 8.1 `index.html`

- has, as the **first element in `<head>`**, `<meta http-equiv="Content-Security-Policy" content="default-src
  'self'; connect-src 'none'; form-action 'none'">` (AC-020). It's the only CSP meta tag;
- has a `<header>` with the product name, the line of AC-025, and `<button id="theme-button" type="button">`;
- has `<p id="not-started">FIX Lens did not start. Open it through a web server, not as a file from
  disk.</p>` (AC-024), **outside** `<main>`. `main.js` removes this element as its first statement;
- has `<main hidden>` around the textarea, the Decode button, `#summary` and `.results`, so that the message
  stands in place of the tool until the script runs. Right after removing the message, `main.js` sets
  `hidden = false` on `<main>`;
- has `<textarea id="paste" autocomplete="off" spellcheck="false" autocapitalize="off" autocorrect="off"
  translate="no">`. Turning spellcheck off matters: enhanced browser spellcheck can send the text to a service
  (AC-019, AC-020, AC-022);
- has `<button id="decode-button" type="button">Decode</button>`;
- has three sections: `<section id="summary">`, and `<section id="timeline">` and `<section id="decode">` inside
  an element with class `results` (AC-011). `#timeline` and `#decode` each start with an `h2` (`Timeline`,
  `Decode`) that `render` keeps;
- loads `src/main.js` as a module and `styles.css` as a stylesheet. There's **no inline script or style and no
  `style=` attribute**, because the CSP blocks them.

**The page must be served over HTTP.** Browsers block module scripts from `file://`; AC-024 is what the user
sees then.

### 8.2 What `render(result, view, handlers)` builds

`handlers` is `{ pick(id, number), clear(), setFilter(key, value) }`. `render.js` builds every node with
`document.createElement`, sets text with `textContent` only, and never calls `setAttribute`. The only element
properties it sets are `textContent`, `className` (from fixed strings, never from pasted text), `type`,
`disabled` and `selectedIndex`. It creates no links.

What is shown: `passing = applyFilters(decoded, view.filters)`; with `view.orderId`, `shown` is the messages of
`passing` that are in that order's group, which is `findOrder(groups, view.orderId, view.orderMessage)`
(section 12; v1.4); otherwise `shown = passing`. The timeline shows the events whose
message number is in `shown`. `narrowed` is true when a filter is set or an order is selected.

**Over a size limit** (`result.ok` is false), `#summary` and `#timeline` are empty apart from the heading, and
`#decode` shows one `p.warning` with the warning text and nothing else.

Inside `#summary`, in this order:

1. **The order banner**, only when an order is selected: `div.order-story` with the order's ClOrdIDs and
   OrderIDs joined by ` · ` in a `strong`, `span.order-terms`, `span.order-state`, and
   `button.show-all` with the text `Show all messages`, which calls `handlers.clear()`.
   - **Terms:** from the group's first NewOrder (35=D), or its first message when it has none: the meaning of
     54, the value of 38, the value of 55, `@ <44>` when 44 is present, the meaning of 40, joined by spaces.
   - **State:** from the group's last ExecutionReport (35=8): the meaning of 39 and, when 14 is a number above
     zero, `<14> filled @ <6>` (or `<14> filled` when 6 is missing), joined by ` · `. No ExecutionReport: no
     state.
   - A part whose tag is missing is left out, with no stray separator. A span that would be empty
     (`span.order-terms`, `span.order-state`) is not created. Terms and state come from the whole order,
     whatever the filters are.
   - "The meaning of" a tag is its `enumName`, or its value when it has none or the name is `unknown value`.
2. **The summary strip** `div.stats` of `span.stat` elements (AC-026, AC-053):
   - not narrowed: `N messages` (valid plus malformed), `N valid`, `N malformed`, `N sequence gaps`, `N orders`;
   - narrowed: `N of M messages`, where M counts valid and malformed messages, then the sequence gaps and the
     orders among the messages shown: the orders of the full log that have at least one message shown.
   - A count of one uses the singular: `1 message`, `1 sequence gap`, `1 order`.
3. **The trading summary** `div.trades` (section 13): a `table.trade-table` whose header cells are `Symbol`,
   `Buy orders`, `Bought`, `Avg buy`, `Sell orders`, `Sold`, `Avg sell`, `Net`; then `p.note` with the text of
   AC-048; then, when `unmatched` is above zero, `p.note.unmatched`: `N trade cancels or corrections refer to an
   execution that is not in this log.` (singular: `1 trade cancel or correction refers to ...`). With no rows:
   `p.empty` `No orders or fills in the messages shown.` and no table.
4. **The filters** `div.filters`: five `label.filter`, each with a `span` (the labels of AC-050) and a
   `select`. The first option is `All`; then one option per value, its text set with `textContent`. The chosen
   value is read from `selectedIndex`, never from an option's `value`. A filter with no values has
   `select.disabled = true`. When a filter is set, `button.clear-filters` with the text `Clear filters` calls
   `handlers.setFilter(null, null)`.

Inside `#timeline`: `ol.events` of `li.event`, each with `span.num` (`#N`), `span.time`, `span.badge` (the event
name), `span.dir` (`<sender> → <target>`), `span.seq` (`seq N`, empty when missing), one `button.order-link`
per id present, with the texts `ClOrdID <11>`, `OrderID <37>` and `OrigClOrdID <41>`, `span.ref`
(`ExecRefID <19>`) when present, and `span.detail`. The `li` also has one of the classes `gap` (SequenceGap),
`reject` (SessionReject, BusinessReject, CancelReject), `order` or `session`. With no events: `p.empty`.

Inside `#decode`, in log order: one `article.card` per shown message, and, when not narrowed, one
`article.card.malformed` per error (AC-029, AC-054).
- **A message card:** `header.card-head` with `span.num` (`#N`), `h3` (the label without its `Message N: `
  prefix), `span.dir`, `span.seq`, `span.time`; then `table.fields` with header cells `Tag`, `Field`, `Value`,
  `Meaning` and one row per field. The value of tag 11, 37 or 41 is a `button.order-link` whose text is the
  value alone.
- **A malformed card:** `span.num`, `h3` `Malformed message`, and `p.error-text` with the ParseError text.
- With nothing to show: `p.empty`, `No messages match the current filters.` when narrowed, otherwise
  `No FIX messages found in the pasted text.`

Every `button.order-link` calls `handlers.pick(id, number)`: the id, and the number of the message the button
is on, which is the event's message in the timeline and the card's message in a card (v1.4; it was the id
alone, so a value that is the ClOrdID of one order and the OrderID of another opened the first of the two). In
`main.js`, `pick` sets `view.orderId` and `view.orderMessage`; `clear` and pressing Decode set both to null. An
OrderID that is not an identifier (section 12) is plain text, not a button. `SendingTime` is shown as its time part: the text after the first `-`.

### 8.3 Themes (AC-031, AC-032)

- `styles.css` declares the colours as custom properties on `:root` (the light theme), again inside
  `@media (prefers-color-scheme: dark) { :root:not(.theme-light) { ... } }`, and again on `:root.theme-dark`.
  The two dark blocks hold the same values.
- The properties are `--bg`, `--panel`, `--ink`, `--muted`, `--line`, `--soft`, `--accent`, `--accent-ink`,
  `--ok`, `--warn`, `--warn-bg`, `--bad`, `--bad-bg`, `--order`, `--order-bg`, `--session-bg`. Each value is a
  six-digit hex colour (`#rrggbb`). Every colour in the stylesheet is one of them: outside the three blocks
  there is no hex colour and no `rgb(`, `rgba(`, `hsl(` or `hsla(`.
- `#theme-button` sets `document.documentElement.className` to `theme-dark` or `theme-light`, and its own text to
  the theme it would switch to: `Light theme` or `Dark theme`. Its first state comes from
  `matchMedia('(prefers-color-scheme: dark)')`. Nothing is stored.
- **Contrast pairs, at least 4.5 to 1 in both themes:** `--ink` on `--bg`, `--ink` on `--panel`, `--muted` on
  `--panel`, `--muted` on `--bg`, `--accent-ink` on `--accent`, `--ok` on `--panel`, `--warn` on `--warn-bg`,
  `--bad` on `--bad-bg`, `--order` on `--order-bg`, `--ink` on `--session-bg`. A test reads the three blocks
  from `styles.css` and computes each ratio with the WCAG 2.1 formula.
- **Layout (AC-027):** `.results` is a two-column grid at `min-width: 900px`, with `#timeline` sticky; one column
  below that.

### 8.4 The source check (`test/static-checks.test.js`, AC-023, AC-033)

- **What it scans:** `index.html` and `src/**/*.js`, with comments stripped first, matching whole words or
  calls (for example `\bfetch\b`, `\bconsole\s*\.`). The two dictionary modules are checked separately: each
  must be exactly `export default `, one JSON value, and `;`.
- **What fails it:**
  - **network or leaving the page:** `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`,
    `window.open`, assignments to `location` or `.href`, `setAttribute(`, any `import(` call, and any import of
    a path ending `.json`;
  - **storage:** `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `cookieStore`, `caches`,
    `openDatabase`, `navigator.storage`, `serviceWorker`, `Worker(`, `SharedWorker`;
  - **logging and markup:** `console`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`,
    `DOMParser`, `createContextualFragment`, `setHTMLUnsafe`, `srcdoc`, `eval`, `new Function`;
  - **attributes from data:** assignments to `.id`, `.name`, `.title`, `.src`, `.value`, `.style` or
    `.cssText` in `src/**/*.js`;
  - **in `index.html`:** a `<script>` without `src`, a `<style>` element, a `style=` attribute, or an `on...=`
    attribute.
- **The CSP check** parses `index.html` and fails unless there is exactly one CSP meta tag, it's first in
  `<head>`, and its content is the exact string above.
- **What it can't do:** it catches accidental use. It can't stop deliberate evasion such as
  `window['local'+'Storage']`. That's what the review is for.

## 9. Tests and tooling (changed)

- **Vitest**, with every test a top-level `test()` call (mutation testing reads them most reliably). Pure modules
  run in Node; `render.js` tests use Vitest's `jsdom` environment for that file only.
- **`test/helpers/fix.js`** builds valid messages from a field list, computing BodyLength and CheckSum, so tests
  never hard-code checksums by hand. It takes the delimiter form as an option. Malformed cases are made by
  changing one thing in a valid message.
- **Fixed reference messages.** Every ticket that touches framing or the trading summary carries messages and
  expected results written out in the ticket, computed independently of the code and of the helper. The helper
  alone is never the oracle.
- **Performance (AC-006, TR-005):** a test builds 100 valid mixed messages and checks that `analyse()` finishes
  in under 5 seconds. A second test builds 10,000 valid mixed messages (orders, fills, heartbeats, several
  sessions) and checks that `analyse()` finishes in under 5 seconds and that `orderGroups`, `tradeSummary` and
  `applyFilters` each finish in under 1 second. A third builds 10,000 messages padded to just under 10,485,760
  bytes and checks `analyse()` again. (v1.3; the second test used 1,000 messages)
- **Dev dependencies, all pinned in `package.json`:** `vitest`, `jsdom`, `@stryker-mutator/core`,
  `@stryker-mutator/vitest-runner` (10.x). No runtime dependencies.
- **Harness settings:** `[repos.fix-lens]` overlay with the Vitest commands, with `test_dir = "test/"`. The JS
  dependencies are installed once into the root-owned dependencies folder.

## 10. Ticket order (changed)

FXL-1 to FXL-18 are built. FXL-19 to FXL-21 follow the PRD v1.3 delivery plan, tickets 19 to 21 (v1.3):
FXL-19 the limits, FXL-20 `src/paging.js`, FXL-21 the pager on the page. FXL-22 to FXL-26 follow the PRD v1.4
delivery plan, tickets 22 to 26 (v1.4): FXL-22 `src/orders.js`, FXL-23 `src/summary.js`, FXL-24
`src/timeline.js`, FXL-25 `src/framing.js`, FXL-26 the page (`src/render.js`, `src/main.js`), after FXL-21 and
FXL-22. FXL-9 to FXL-16 followed the PRD v1.2
delivery plan, tickets 9 to 16, in that order.
The harness runs them one at a time, each after its blockers. Each ticket lists its acceptance criteria as
testable statements taken from the PRD, starts with its interface criterion, and names the test files it is
expected to change.

## 11. Decisions the PRD left open (changed)

| Topic | Decision |
|---|---|
| Error position | 1-based position (UTF-16 units) in the string given to `analyse()`, of the failing field |
| Several failing rules | Only the first, in the order of section 3 |
| Unsupported BeginString | Labelled `unsupported version <8>`, fields shown raw, in the timeline with only ExecType 0/4/5 mapped. Its ExecutionReports are never executions in the trading summary |
| No delimiter form after BeginString | The candidate is the rest of the line and fails `header_order` |
| Another delimiter form inside a message | Ordinary text |
| `<soh>` in lower case, `\x01` or `\u0001` written as text | Not delimiters |
| Leading-zero or very long tags | `bad_tag` (stricter than "positive integer") |
| CheckSum present but not 3 digits | `checksum_format` |
| MsgSeqNum lower than expected | Ignored: no event, expected number unchanged. The one exception is a Logon numbered 1 (section 7, step 1; v1.4) |
| PossDupFlag on a SequenceReset | PossDupFlag wins: nothing changes |
| Missing 34, 49 or 56 | No sequence check; empty string in the direction key and as a party (sections 12 and 13); shown blank |
| Whose id it is (v1.4) | A ClOrdID belongs to the client and an OrderID or ExecID to the executing party, told apart by SenderCompID and TargetCompID alone (section 12). SubIDs, OnBehalfOfCompID and DeliverToCompID are not read |
| Repeated 35 | The first value counts |
| Repeated 11, 37, 41, 17, 19, 32, 31, 54, 55, 1, 49, 56 | The first value counts, in grouping, the summary and the filters |
| Dictionary source at build time | Vendored XML at a pinned commit; no network |
| CSP delivery | Meta tag, because a static server may not set headers |
| OrderID `NONE` | Not an identifier (section 12) |
| Numbers in the trading summary | Section 13, "Figures" |
| A filter and a selected order together | Both apply: the order's messages that pass the filters |
| Decode pressed again | The selected order and the filters are cleared |

## 12. Orders (US-007) (new)

`orderGroups(decoded)` in `src/orders.js` returns the OrderGroups in order of first appearance. It is pure.

- **The parties of a message (v1.4).** For an ExecutionReport (35=8) or an OrderCancelReject (35=9), the
  **executing party** is its SenderCompID 49 and the **client** is its TargetCompID 56. For every other
  message the client is its 49 and the executing party is its 56. A missing 49 or 56 is the empty string.
- **Keys of a message:** the pair (client, value) for its ClOrdID 11 and for its OrigClOrdID 41, and the pair
  (executing party, value) for its OrderID 37. An empty value gives no key. (v1.4; a key was the value alone,
  so two clients that both used ClOrdID `1` were one order.) Two keys are the same only when both parts are
  equal, exactly and case-sensitively; a ClOrdID key is never the same as an OrderID key.
- **What that gives.** An order sent by `CLI` to `BRK` and the reports `BRK` sends to `CLI` share the client
  `CLI` and the executing party `BRK`, so they join as before. A copy of a report that `BRK` sends to a third
  CompID (a drop copy) joins through the OrderID, which is `BRK`'s on both.
- **Known limits.** A drop-copy session that carries reports for two clients who reuse a ClOrdID joins them,
  because on it both have the same TargetCompID. Message types other than 8 and 9 that a broker sends (a
  ListStatus, a mass cancel report) are read as sent by the client. Both are phase 2.
- **OrderID `NONE` is not an identifier.** FIX uses `37=NONE` when there is no order to name, for example in a
  CancelReject for an unknown order. It gives no key and is never a button. The comparison is exact and
  case-sensitive.
- **Grouping:** all keys of one message are joined. Groups are the connected sets (union-find). A message with
  no key is in no group.
- **A group** lists its ClOrdIDs (from 11 and 41) and OrderIDs in order of first appearance, without repeats,
  and its message numbers in log order.
- `findOrder(groups, id, number)` returns the group whose `numbers` include `number`. When `number` is null or
  left out, or no group holds that message, it returns the first group whose `clOrdIds` or `orderIds` contains
  `id`, or null. (v1.4; it took the id alone.)

Grouping always runs on the whole `decoded` list (AC-038, AC-056).

## 13. Trading summary (US-008) (new)

`tradeSummary(decoded, shown)` in `src/summary.js` is pure. `decoded` is the whole list. `shown` is a `Set` of
message numbers, or `undefined` for all. It returns `{ rows, unmatched }`.

**Step 1: executions, over the whole `decoded` list, in log order.** Only supported versions take part. The
state is a list of executions and a map from a report key to an execution or to `cancelled`. A report's key is
the triple (its SenderCompID 49, its OrderID 37, its ExecID 17); a missing 49 or 37 is the empty string; a
report with no 17 has no key and is never matched or deduplicated. (v1.4; the key was `<37>|<17>`, so two
venues that both used OrderID `1` and ExecID `1` were one execution.) A lookup by ExecRefID uses the looking
report's own 49 and 37 with its 19. A copy of a report that the same sender sends to another CompID has the
same key and is still counted once.

**Two passes (v1.4).** The reports are taken in two passes over the whole list, each in log order: first every
Fill, then every TradeCorrect and TradeCancel. So a cancel or a correction finds its execution whether that
execution stands before or after it in the log (logs merged from two sources, or sorted by another clock, hold
them in either order). The list of executions is kept in log order of `number`. One limit stays: a TradeCancel
or TradeCorrect that names a TradeCorrect standing after it in the log does not find it, and is unmatched.

For each ExecutionReport, by `executionKind`:

- **Fill** with LastQty 32 a finite number above zero: if its key is already in the map, skip it (a resend).
  Otherwise add an Execution `{ number, symbol: 55, side, qty: 32, px: 31 }` and map its key to it.
- **TradeCorrect:** if its own key is already in the map, skip it. Otherwise look up the key of its own 49, its own 37 and its 19:
  - **found, an execution:** set that execution's `qty` and `px` to this report's 32 and 31. Its `number`,
    `symbol` and `side` stay. Map this report's own key to the same execution.
  - **found, `cancelled`:** nothing changes. Map its own key to `cancelled`.
  - **not found:** it is **unmatched**. When its 32 is a finite number above zero, add an Execution from its own
    fields, as for a Fill. Map its own key to it.
- **TradeCancel:** if its own key is already in the map, skip it. Otherwise look up the key of its own 49, its own 37 and its 19:
  - **found, an execution:** remove it from the list. Map every key that pointed to it, and this report's own
    key, to `cancelled`.
  - **found, `cancelled`:** nothing changes.
  - **not found:** it is **unmatched**. Nothing else changes.
- Any other kind: nothing.

Five rules complete the above:
- An empty value counts as a missing tag for Symbol 55, ExecID 17 and ExecRefID 19.
- A Fill that makes no execution (no Symbol, another side) is not remembered, so a later TradeCancel that names
  it is unmatched.
- A TradeCorrect that names an execution in the log, but whose own LastQty is not a finite number above zero,
  changes nothing and is not unmatched.
- An unmatched TradeCancel or TradeCorrect is remembered by its key (SenderCompID, OrderID, ExecID; v1.4), so a resend of it is not
  counted again. That memory is only for spotting the resend. When the unmatched report made no execution (a
  TradeCancel, or a TradeCorrect with no usable quantity, Symbol or side), a later report whose ExecRefID names
  it has named no execution in the log: it is treated as **not found**, so it is unmatched too, and a
  TradeCorrect then makes an execution from its own fields as above. (v1.2.2)
- Messages of an unsupported version count for nothing in the summary, their NewOrderSingles included.

`side` is `"buy"` for Side 54 `1` or `3`, `"sell"` for `2`, `4`, `5` or `6` (AC-047). A report with another
side, or with no Symbol 55, makes no execution. `px` is 31 as a number, or null when it isn't a finite number.

**Step 2: rows.** With `shown`, keep the executions whose `number` is in it, and count as `unmatched` only the
unmatched reports whose number is in it.
- For each kept execution, in its symbol's row and side: `fills += 1`, `filledQty += qty`, and, when `px` is
  not null, `notional += qty * px` and `pricedQty += qty`.
- For each NewOrderSingle (35=D) among the shown messages, with a Symbol and a buy or sell side:
  `orders += 1` and `orderedQty += 38` when 38 is a finite number.
- Rows are sorted by symbol with plain string comparison (`<`), not locale order.

**Figures** (in `render.js`):
- `format(n)`: `n` rounded to 4 decimal places, written without trailing zeros and without a thousands
  separator. `1500` is `1500`; `71.25` is `71.25`; `0.1 + 0.2` is `0.3`.
- **Rounding (v1.4).** A half is rounded away from zero, in decimal: `1.00255` is `1.0026`, `-1.00255` is
  `-1.0026`, and `34.17865 / 11` is `3.1072`. A quotient such as 1.00255 is stored a hair below the half, so
  `toFixed(4)` alone gives `1.0025`. The method: write the absolute value with 15 significant digits
  (`toPrecision(15)`), which removes that noise; take its digits up to the fourth decimal place and add one in
  the last place when the fifth decimal digit is 5 or more; put the sign back. A value that `toPrecision(15)`
  writes with an exponent (below 0.000001, or 1e15 and above) or with fewer than five decimals (eleven or more
  digits before the point) is rounded with `toFixed(4)` as before.
- Bought and Sold: `format(filledQty)`. Average: `format(notional / pricedQty)`, or `–` (an en dash) when
  `pricedQty` is zero. Net: `format(buy.filledQty - sell.filledQty)`, with a leading `+` when the rounded value is above
  zero. A value that rounds to zero is written `0`, never `-0` or `+0`.

## 14. Filters (US-009) (new)

`src/filters.js` is pure.

- `FILTERS`: `account` (tag 1, `Account`), `senderCompId` (49, `SenderCompID`), `senderSubId` (50,
  `SenderSubID`), `targetCompId` (56, `TargetCompID`), `targetSubId` (57, `TargetSubID`), in that order.
- `filterOptions(decoded)` returns, per key, the distinct non-empty values in the whole log, sorted with plain
  string comparison.
- `applyFilters(decoded, chosen)` returns the messages that pass every key whose chosen value is not null
  (AC-052):
  - `account`: the messages of every OrderGroup (section 12) that has at least one message with that Account,
    plus any message outside all groups that carries that Account itself (AC-051);
  - the other four: the messages whose own field has that value.
- With every chosen value null it returns `decoded` unchanged.

## 15. What changes in v1.1 behaviour (new)

These are deliberate, and the tests that describe the old behaviour change with them:

| v1.1 | v1.2 |
|---|---|
| The delimiter is chosen per line | It is chosen per message (section 3, step 3) |
| With `\|`, an empty piece (`\|\|`) is a field without `=` | The first `\|` is part of the value |
| With `\|`, a piece without `=` is `field_without_equals` | It is part of the previous value; the rule then usually fails on `body_length` or `checksum` |
| A FIX 4.2 report with ExecType 1 or 2 is always a Fill | Not when ExecTransType 20 is 1, 2 or 3 |
| A FIX 4.4 report with ExecType G, H or I is `ExecutionReport (ExecType X)` | TradeCorrect, TradeCancel, OrderStatus |
| 35=F, G and 9 add no event | CancelRequest, ReplaceRequest, CancelReject |
| The page has two sections, with paragraphs for the timeline | Section 8.2 |
| Errors are listed apart from the messages | Error cards in log order |

**v1.3 changes these:**

| v1.2 | v1.3 |
|---|---|
| A log over 1,048,576 bytes or 1,000 messages is refused | The limits are 10,485,760 bytes and 10,000 messages (section 4) |
| Every shown message has its card and its timeline rows on the page at once | 200 messages at a time (section 16) |

**v1.4 changes these:**

| v1.3 | v1.4 |
|---|---|
| Messages with the same ClOrdID or the same OrderID are one order, whoever sent them | The ids are read within their parties (section 12) |
| An execution is identified by OrderID and ExecID | By the report's SenderCompID, OrderID and ExecID (section 13) |
| A trade cancel or correction that stands before its execution is unmatched | It is applied (section 13, two passes) |
| An id button opens the first order that holds that value | It opens the order of its message (sections 8.2 and 12) |
| A Logon numbered 1 without 141=Y is a lower number, and ignored | It restarts the direction at 1 (section 7) |
| A message with accented text counted one byte per character is malformed | It is valid (section 3, step 7) |
| An average exactly on a half is rounded down | It is rounded away from zero (section 13, "Figures") |

## 16. Paging (US-010) (new in v1.3)

**Why:** with the limit at 10,000 messages, drawing every card at once took 11 seconds and over a million
elements (measured on v1.2 with the limit lifted). The analysis itself took under a second. So only the drawing
changes: `analyse()` and every result stay as they are.

**`src/paging.js`**, a pure module with no DOM access:
- `PAGE_SIZE` is `200`.
- `pageOf(entries, page)` returns `{ page, pages, from, to, total, items }`.
  - `total` is `entries.length`; `pages` is `Math.max(1, Math.ceil(total / PAGE_SIZE))`.
  - `page` is the requested page made valid: anything that is not an integer becomes 1, a number below 1
    becomes 1, a number above `pages` becomes `pages`.
  - `items` is the slice of `entries` for that page, in order. `from` and `to` are the positions of its first
    and last item, counted from 1; both are 0 when `total` is 0.
  - It never changes `entries`.
- `pageLabel(info, narrowed)` returns `Messages <from> to <to> of <total>`, with ` shown` added when `narrowed`
  is true. The three numbers are written with a comma between thousands: `Messages 201 to 400 of 10,000`,
  `Messages 1 to 200 of 1,240 shown`.

**The entries that are paged** are what section 8.2 shows today, in log order: not narrowed, every decoded
message and every error, merged by message number; narrowed, the shown decoded messages only (AC-054).

**View and handlers.** `view.page` is an integer, 1 when missing. `handlers` gains `setPage(n)`. In `main.js`:
`setPage(n)` sets `view.page` and renders, then calls `scrollIntoView()` on the element with the class
`results`, where the browser has that method. Pressing Decode, `setFilter`, `pick` and `clear` all set
`view.page` to 1 before rendering (AC-061).

**What `render` does differently** (everything else in section 8.2 stands):
- It computes the entries, then `info = pageOf(entries, view.page)`.
- `#decode` holds one card per item of `info.items`, and no others.
- The timeline holds the events whose message number is the number of a decoded message in `info.items`, and
  no others (AC-059).
- **The pager**, only when `info.pages` is above 1: a `nav.pager` as the last element inside `#summary`, after
  `div.filters`, and a second `nav.pager` as the last element inside `#decode`. Each holds `span.page-info`
  with `pageLabel(info, narrowed)` and four `button`s of type `button`, in this order, with the classes and
  texts `page-first` `First`, `page-prev` `Previous`, `page-next` `Next`, `page-last` `Last`. `First` and
  `Previous` have `disabled` true on page 1; `Next` and `Last` on the last page. They call
  `handlers.setPage` with `1`, `info.page - 1`, `info.page + 1` and `info.pages`.
- **Nothing else follows the page** (AC-062): the summary strip, the trading summary, the filter lists and the
  order banner are built from the whole log or the whole filtered log, exactly as in v1.2. `render` passes the
  same `shown` numbers to `tradeSummary` as before, not the page's.
- The empty texts of section 8.2 are unchanged; with no entries there is no pager.

**Styles:** `.pager` is a wrapping flex row with the page line first; its buttons look like `.show-all`. The
colour rules of section 8.3 hold. A disabled button is shown in `var(--muted)`.

**Security:** the page line is set with `textContent`, and holds only numbers the code computed. No element
property is set from pasted text (section 8.2).

## 17. Message structure in the dictionary (TR-001) (v2.0)

The dictionary of each version gains what a message may carry. It changes section 5 in three ways.

**The generated object** is now

```
{ "fields":   { "<tag>": { "name", "type", "base"?, "enumValues"? } },
  "header":   { "fields": [tag, ...], "required": [tag, ...], "groups": { "<count tag>": "<group id>" } },
  "trailer":  { the same three keys },
  "messages": { "<MsgType>": { "name", "fields", "required", "groups" } },
  "groups":   { "<group id>": { "count", "first", "fields", "required", "groups" } },
  "commit":   "<pinned commit>" }
```

- **`base`** is present only on a field whose `type` is a code set, and is the `type` attribute of that
  `codeSet` element (for ExecInst 18: `"type": "ExecInstCodeSet", "base": "MultipleValueString"`).
- **`header` and `trailer`** come from the components named `StandardHeader` and `StandardTrailer`. A
  message's own entry leaves those two components out; every other component is flattened into the place
  where it is referenced, at any depth. The dictionary has no component entries.
- **`fields`** lists, in document order, the tags that may stand at that level: every `fieldRef`, and for
  every `groupRef` the group's count tag (the `id` of its `numInGroup` element). The members of a group are
  listed in the group, not in the message.
- **`required`** lists the tags of `fields` that are required: a `fieldRef` or `groupRef` with
  `presence="required"`, and, for one that stands inside a component, only when every `componentRef` on the
  way to it is required as well. So Symbol 55 is required in a FIX 4.2 NewOrderSingle and is **not** required
  in a FIX 4.4 one: the Orchestra file marks the Instrument component as required but not the Symbol inside
  it. The page follows the file (AC-064: "required as marked in the dictionary").
- **`groups`** maps each count tag of that level to a group id, the `id` attribute of the Orchestra `group`
  element, as text. The same count tag opens different groups in
  different messages (NoAllocs 78 has five definitions in FIX 4.4), which is why a message names its own.
- **A group entry:** `count` is its count tag, `first` is the first tag of its definition after the count
  (through a component when the definition starts with one), `fields`, `required` and `groups` are as for a
  message and describe one entry. Only groups that a message, the header or another listed group refers to
  are written.
- Measured from the pinned files: FIX 4.2 has 46 messages and 29 groups, FIX 4.4 has 93 messages and 91
  groups. In neither version does a tag belong to two groups of one message, or to a group and to the top
  level of the same message. Sections 18 and 19 rely on that, and a build test checks it.

**The file format.** Each file is still `export default `, one JSON object and `;`, then a line end. The
object is now written without indentation (`JSON.stringify(object)`), with the keys in the order above,
`fields` and `messages` and `groups` sorted as today (numerically by tag or id, MsgTypes by plain string
comparison), and the tag lists in document order. Measured: `fix42.js` goes from 54,701 to about 48,600
bytes and `fix44.js` from 157,597 to about 156,300, so the page does not grow (TR-001, TR-005).

**Lookups** in `src/dictionary.js`. `lookup` and `enumName` do not change. Three are new; each returns `null`
for an unsupported BeginString, and none is fooled by a name of `Object.prototype`:

- `baseType(beginString, tag)`: the field's `base` when it has one, otherwise its `type`; `null` for a tag
  the dictionary does not have.
- `messageDef(beginString, msgType)`: `{ name, fields, required, groups }` for the whole message: the
  header's lists, then the message's own, then the trailer's, and the three `groups` maps merged. `null` for
  a MsgType the version does not define.
- `groupDef(beginString, id)`: the group's entry, or `null`.

Callers do not change what these return.

## 18. Validation findings (US-011) (v2.0)

`src/validate.js` is pure. `validate(message)` takes a Message of section 2 (as `timeline` does) and returns
its findings. `analyse()` puts them on each DecodedMessage as `findings`; `decode()` itself returns what it
returns today. A message of an unsupported version has no findings. Findings never change `errors`,
`timeline`, the order groups or any count of valid and malformed messages (AC-063).

**Finding:** `{ rule, tag, index, text }`. `index` is the position in the message's `fields` of the field
the finding is about, or `null` when the finding is about a field that is not there.

**The checks on a value** (`checkValue(beginString, tag, value)`, exported, returns a rule or `null`):

1. An empty value is `empty_value`, for every tag, known or not. Nothing else is checked on it.
2. A tag the dictionary does not have: nothing more.
3. With `kind = baseType(beginString, tag)`:
   - `MultipleValueString`: the value is split at every single space. An empty part (a leading, trailing or
     double space) is `bad_format`. Otherwise, when the field has a code set, a part that is not in it is
     `not_in_code_set`.
   - any other field with a code set: a value that is not in it is `not_in_code_set`. Its form is not
     checked as well.
   - no code set: the form of `kind`, and `bad_format` when it fails:

| `kind` | Form |
|---|---|
| `int` | `-?[0-9]+` |
| `Length`, `SeqNum`, `NumInGroup` | `[0-9]+` |
| `Qty`, `Price`, `PriceOffset`, `Amt`, `float` | `-?([0-9]+(\.[0-9]*)?|\.[0-9]+)`: at least one digit; no exponent, `0x`, space, separator or `+` |
| `char` | exactly one character (one code point) |
| `Boolean` | `Y` or `N` |
| `UTCTimestamp` | `YYYYMMDD-HH:MM:SS` or `YYYYMMDD-HH:MM:SS.sss`, a real date and time |
| `UTCTimeOnly` | `HH:MM:SS` or `HH:MM:SS.sss`, a real time |
| `UTCDateOnly`, `UTCDate`, `LocalMktDate` | `YYYYMMDD`, a real date |
| anything else (`String`, `data`, `Currency`, `Exchange`, `Country`, `MonthYear`, `DayOfMonth`, `Percentage`) | anything |

   A real date: month 01 to 12 and a day that month has in that year, with leap years by the Gregorian rule
   (2024 and 2000 have a 29 February; 2100 does not). A real time: hour 00 to 23, minute 00 to 59, second 00
   to 60. `UTCDate` is the name FIX 4.2 uses for `UTCDateOnly`.

`isDecimal(value)` is exported too: true when the value has the form of the `Qty` row. Section 21 uses it.

**The checks on a message**, with `def = messageDef(beginString, first value of 35)`:

- **`required_missing`**, one per tag of `def.required` that does not appear in the message. `index` is
  `null`. A tag that is there with an empty value is not missing.
- **`duplicate_tag`**, on the second and each later appearance of a tag of `def.fields`.
- **`not_in_message`**, on a tag that is not in `def.fields`.
- **Never findings of the last two kinds:** a user-defined tag (5000 to 9999, and above 20000), and, until
  section 19 is built, a tag that is a member of a group of the message at any depth. Such tags repeat by
  design.
- When `def` is `null` (a MsgType the version does not define) the three checks use the header and the
  trailer alone: their required tags are checked, and no tag is `duplicate_tag` or `not_in_message`.
- Every field gets `checkValue`.

**Order.** Findings with `index` `null` come first, in the order of `def.required`. The others follow by
`index`; on one field, `duplicate_tag` or `not_in_message` comes before the finding of its value.

**Texts.** `label(tag)` is `<name> (<tag>)`, or `Unknown tag <tag>` for a tag the dictionary does not have.
`<message>` is `def.name`.

| Rule | Text |
|---|---|
| `required_missing` | `<label> is required in <message> and is missing` |
| `duplicate_tag` | `<label> appears more than once` |
| `not_in_message` | `<label> is not defined for <message> in <BeginString>` |
| `empty_value` | `<label> has no value` |
| `not_in_code_set` | `<label> has a value that is not in its code set` |
| `bad_format` | `<label> does not have the form of <kind>` |

When `def` is `null`, `<message>` is `MsgType <value of 35>`. The texts never quote the value: it is in the
row, which is marked (section 22).

**Multiple values in the decode (AC-067).** In `decode()`, the `enumName` of a field whose `baseType` is
`MultipleValueString` and that has a code set is the meaning of each part, joined by `, ` (a comma and a
space); a part that is not in the code set reads `unknown value`. `18=1 6` reads
`NotHeld, ParticipateDoNotInitiate`.

**Speed (TR-005).** `validate` over the 10,000 messages of the performance test finishes in under 0.5
seconds, and a test checks it.

## 19. Repeating groups (US-012) (v2.0)

`src/groups.js` is pure. `readGroups(message)` returns one entry per field of the message, in the same
order: `{ depth, entry, starts }`. `depth` is 0 outside every group, 1 in an entry of a group, 2 in an entry
of a group inside it, and so on. `entry` is the number of the entry the field is in, from 1, or `null` at
depth 0. `starts` is true on the first field of each entry. It also returns the group findings. A message of
an unsupported version, or whose MsgType the version does not define, is all depth 0.

**Reading.** The fields are taken in order, with a stack of what is open: the message at the bottom, then
an entry of a group for each level. A level **accepts** a tag when the tag is in its `fields`. For each
field, find the innermost open level that accepts its tag.

- **Found:** close every level above it. Then:
  - in the message: the field is at depth 0. A count tag (a key of `groups` at that level) opens its group,
    with no entry yet.
  - in a group, and the tag is the group's `first`: a new entry starts here.
  - in a group, any other member: when the group has no entry yet, or the current entry already holds this
    tag, a new entry starts here with the finding `group_first`. Otherwise the field joins the current
    entry. A count tag opens its group inside the entry.
- **Not found:** nothing is closed and the field joins the innermost open level. (A venue's own tag inside
  an entry must not end the group.) Its finding is `group_outside` when the tag is a member of a group of
  this message at any depth; nothing when it is user-defined; `not_in_message` otherwise.

A group closes when a level under it accepts a field, and at the end of the message. On closing, when the
count field's value is digits and is not the number of entries found, the count field gets `group_count`.

**What this changes in section 18:** the exemption for group members ends. `duplicate_tag` applies to the
tags at depth 0; a member that repeats inside one entry starts a new entry instead (above).
`required_missing` is also checked in every entry against the group's `required`; its `index` is that of the
entry's first field.

| Rule | Text |
|---|---|
| `group_count` | `<label of the count tag> says <value>, <n> entries found` (`1 entry found`) |
| `group_first` | `A <name of the count tag> entry must start with <label of first>` |
| `group_outside` | `<label> belongs to the <name of the count tag> group and appears outside it` |
| `required_missing` in an entry | `<label> is required in each <name of the count tag> entry and is missing from entry <n>` |

On one field the order of rules is `duplicate_tag`, `not_in_message`, `group_outside`, `group_first`,
`group_count`, then the finding of its value.

**A group the dictionary does not define for the message (AC-072)** is never opened: its fields are at
depth 0, as today. User-defined tags get no finding; other tags get the findings of section 18.

**On the card (AC-070).** The rows stay in message order, which already puts each entry under its count
field. A row at depth `d` above 0 has the class `depth-<d>` (from a fixed list up to `depth-4`; deeper rows
use `depth-4`), and the first row of each entry has `entry-start` and a `span.entry-num` with the text
`<n>` before the tag number. `styles.css` indents by depth.

## 20. A line with no BeginString (US-013) (v2.0)

It changes section 3. After the candidates of a line are found as today, a line in which **no** candidate
starts is one candidate, the whole line, when both hold:

- `35=` stands at the start of the line or right after one of the four delimiter forms;
- the line, without trailing spaces and tabs and without one delimiter form at its very end, ends in `10=`
  and exactly three digits, and that `10=` comes right after a delimiter form.

Its Message is `{ number, start, end, fields: [] }`, numbered in its place among the candidates of the log,
and it counts towards the limit of section 4. `checkMessage` gives it, before every other rule, the
ParseError rule `no_begin_string`, with `position` the 1-based position of the line's first character and
the text `Message <N>: no BeginString at position <P>`. A candidate with no fields can come from nowhere
else. A line that holds a candidate and also a headless message is read as today.

## 21. Numbers in the trading summary (AC-068) (v2.0)

It changes section 13. Where section 13 reads LastQty 32, LastPx 31 or OrderQty 38 "as a number", the value
is a number only when `isDecimal` (section 18) holds; then it is converted as today.

- A Fill or a TradeCorrect whose 32 or 31 is present, not empty and not a number in that sense is treated
  as section 13 treats one whose LastQty is not a finite number above zero, and is **left out**.
  So a left-out Fill makes no execution and is not remembered (a cancel that names it is unmatched); a
  left-out TradeCorrect changes nothing, and is unmatched as well when the execution it names is not in the
  log. A TradeCancel is never left out, whatever its 32 and 31.
- `tradeSummary` returns `{ rows, unmatched }` as today. A new export of `src/summary.js`,
  `leftOutFills(decoded, shown)`, returns the number of left-out reports: the messages of a supported
  version with 35=8 that `executionKind` calls `Fill` or `TradeCorrect` and whose 32 or 31 is present, not
  empty and not a number. `shown` is as for `tradeSummary`: with a set, only the messages whose number is in
  it count. Every such message counts, a report sent again included.
- An OrderQty that is not a number adds nothing to `orderedQty`, as today, and is not counted in `leftOut`.
- An empty or missing value, a zero and a negative quantity are handled as today and are not left out in
  this sense.
- On the page, after the note of AC-048 and the unmatched note: `p.note.left-out` with
  `N fills were left out because their quantity or price is not a number.` (singular: `1 fill was left out
  because its quantity or price is not a number.`), when the count is above zero. It is shown with or
  without rows; without rows it follows the `p.empty`.

Exact decimal sums (AC-097) come with the order theme.

## 22. Findings on the page (AC-065) (v2.0)

It changes section 8.2 and section 14.

- **Card.** A message with findings has, between `header.card-head` and `table.fields`, a `ul.findings` of
  one `li.finding` per finding, its text set with `textContent`. The `tr` of each field that a finding
  points to (`index`) has the class `flagged`. A message without a `findings` key is drawn as one with
  none.
- **Summary strip.** `div.stats` ends with one `span.findings-stat`: `N with findings` (singular and plural
  alike), the number of messages shown that have at least one finding. It is not a `span.stat`.
- **Filter.** `view.filters` gains `findings`, `true` or `null`. `applyFilters` keeps, after the five
  filters, only the messages that have a finding when it is `true`; it does not add the rest of their
  orders. `div.filters` gains, after the five `label.filter`, a `label.findings-filter` holding an `input`
  of `type` `checkbox` and a `span` with the text `Only messages with findings`. Changing it calls
  `handlers.setFilter("findings", true)` or `handlers.setFilter("findings", null)`. The log is narrowed
  while it is set, `Clear filters` clears it with the others, and so does Decode.
- `render.js` may set one more property: `checked`.

## 23. Tickets for step 1 (v2.0)

| Ticket | What | After |
|---|---|---|
| FXL-27 | The dictionary carries the message structure; `baseType`, `messageDef`, `groupDef` (section 17) |  |
| FXL-28 | `checkValue` and `isDecimal` in `src/validate.js` (section 18, values) | 27 |
| FXL-29 | `validate`, findings on each decoded message, multiple values in the decode (section 18) | 28 |
| FXL-30 | A line with no BeginString (section 20) |  |
| FXL-31 | Numbers in the trading summary, `leftOutFills` (section 21) | 28 |
| FXL-32 | Findings on the page: cards, strip, filter, the left-out note (section 22) | 29, 31 |

Section 19 (groups) is step 2 and gets its tickets after step 1 has landed.

## 24. Decisions the PRD left open in theme E (v2.0)

| Topic | Decision |
|---|---|
| Symbol in FIX 4.4 | Not required: the Orchestra file does not mark it (section 17) |
| Percentage, MonthYear, DayOfMonth, Currency, Exchange, Country | Any value that is not empty (AC-066, "every other type") |
| A decimal with no digit before the point (`.5`) or none after (`5.`) | Has the form of a number |
| Fractions of a second | Exactly three digits, or none |
| A field with a code set | Checked against the code set only, not against the form of its base type as well |
| A multiple-value field with one bad value | One finding for the field; the decode shows which value |
| User-defined tags | 5000 to 9999 and above 20000: never `not_in_message` or `duplicate_tag`; an empty value is still a finding |
| A MsgType the version does not define | Header and trailer checks and value checks only |
| Whether a finding quotes the value | No. The row is marked |
| A venue's own tag inside a group entry | Stays in the entry and does not end the group |
| A fill with a price that is not a number | Left out whole, and counted in the left-out note |
| Where the count of findings stands | In the summary strip, as its own element, so the five existing figures keep their places |

## 25. Sessions (US-014) (v2.0, theme C)

`src/sessions.js` is pure. It runs on every valid message, whatever its version. A missing or empty 49, 50,
56, 57, 142 or 143 is the empty string.

**Words.**
- The **pair** of a message is its BeginString and its two CompIDs (49 and 56) without regard to direction:
  `A` to `B` and `B` to `A` are one pair; `FIX.4.2` and `FIX.4.4` between the same CompIDs are two.
- An **end** is `{ compId, subId, locationId }`. The sender's end of a message is (49, 50, 142); the target's
  end is (56, 57, 143).
- The **full ends** of a message are its two ends without regard to direction.

**The rule of a pair (AC-075)** is `comp` (one session for the pair) or `sub` (one session for each different
full ends). It is settled per pair, in this order:

1. **Chosen:** the technician chose a rule for this pair (section 30). Basis `chosen`.
2. **One shape:** every message of the pair has the same full ends. Rule `comp`, basis `single`. There is
   nothing to decide and the page shows no control.
3. **Logons:** the pair has at least one Logon (35=A). Rule `sub` when two of its Logons have different full
   ends, otherwise `comp`. Basis `logons`.
4. **Sequence numbers:** the pair has no Logon. Count the **breaks** under each reading. A break is, within
   one direction of one session, a message with a numeric 34 and without 43=Y whose number is not the number
   of the one before it (of the same kind) plus one. Rule `sub` when reading by full ends gives fewer breaks
   than reading by CompID alone, otherwise `comp`. Basis `sequence`, and the two counts are kept.

**The text the page shows for a pair** (`text`):
- `logons`, `sub`: `Logons of this pair carry different SubIDs or LocationIDs, so each is its own session.`
- `logons`, `comp`: `The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session.`
- `sequence`: `No Logon for this pair. Read as one session its sequence numbers break N times; read by SubID
  and LocationID, M times.` then ` So each is its own session.` or ` So it is one session.`
- `chosen`: `You chose to separate this pair by SubID and LocationID.` or `You chose to read this pair as one
  session.`

**Sessions.** A session is a pair under rule `comp`, or one full ends of a pair under rule `sub`. Sessions are
numbered from 1 in order of first appearance. Each has two ends, `a` and `b`: `a` is the sender's end of its
first message. Under `comp` the `subId` and `locationId` of both ends are empty strings. A message's
**direction** is `ab` when its sender is `a`, otherwise `ba`. When both CompIDs are equal and the rule is
`comp`, every message is `ab`.

**Data.**
- **PairRule:** `{ key, beginString, compIds: [x, y], rule, basis, breaks: { comp, sub } | null, text }`.
  `compIds` is in order of first appearance. `key` is `JSON.stringify([beginString, ...the two CompIDs
  sorted])`.
- **Session:** `{ id, pair, beginString, a, b, count: { ab, ba }, first, last, gaps, tooLow, resends, rejects,
  restarts, late, cleanEnd, heartbeat }`. `pair` is the PairRule's key. `first` and `last` are the first and
  the last SendingTime (52) in log order, or null. The counts from `gaps` on are filled by sections 26 to 29
  and are 0, false or null until their tickets are built.
- **Analysis** gains `pairs` and `sessions`. Each **DecodedMessage** gains `session` (the id) and `direction`.
- `sessions(messages, chosen)` returns `{ pairs, sessions, of }`, where `chosen` maps a pair key to `comp` or
  `sub`, and `of` maps a message number to `{ session, direction }`.
- `analyse(text, chosen)` takes the chosen rules as a second, optional argument. `reanalyse(result, chosen)`
  in `src/analyse.js` gives the Analysis for other chosen rules from `result.messages`, without reading the
  text again; everything from sections 25 to 30 is computed again, the rest is kept.

## 26. Sequence numbers per session (US-015) (v2.0, theme C)

It changes section 7. `timeline(messages, sessions)` keeps `expected`, and whether a direction has been
**seen**, per session and direction (AC-077) instead of per (49, 56). It also keeps, per session and
direction, the **numbers carried**: a map from a MsgSeqNum to the first message that carried it. Step 1
(a Logon with 141=Y or with number 1 and without 43=Y sets `expected` to 1) stays, and now also empties the
numbers carried for that direction.

Steps 2 and 3 of section 7 become, for a message with a numeric 34 (`seq`), after step 1:

| Case | Event added before the message's own | What changes |
|---|---|---|
| The direction has not been seen | none | `expected = seq + 1`, or section 7's SequenceReset rule |
| A SequenceReset in Reset mode (35=4 without 123=Y) | none; its `seq` is ignored | NewSeqNo rule below |
| 43=Y and `seq < expected` | **Resent** (AC-079) | nothing |
| No 43=Y and `seq < expected` | **SequenceTooLow**, `expected N, received M` (AC-078) | nothing |
| `seq == expected` | none | the message takes the number, with or without 43=Y (AC-079) |
| `seq > expected` | **SequenceGap**, `expected N, received M`, also for a GapFill (AC-080) and with 43=Y | the message takes the number |

- **Takes the number:** `expected = seq + 1`; for a SequenceReset, the NewSeqNo rule.
- **NewSeqNo rule (AC-080):** when 36 is a positive integer above `expected`, `expected = 36`. When it is a
  positive integer not above it, `expected` does not move and the SequenceReset's own event has the detail
  `NewSeqNo N is not above the expected M; the expected number does not move`. When 36 is missing or not a
  positive integer, section 7 applies as before.
- A SequenceReset that is Resent or SequenceTooLow changes nothing, whatever its 36.
- **Resent detail:** `repeats #N` when the message is a repeat (section 27), otherwise `number M is not in
  this log before it`.
- Every message with a numeric 34 that is not an identical copy (section 27) is entered in the numbers
  carried, unless its number is already there.
- All three sequence events have kind `session`. The summary strip's `N sequence gaps` still counts
  SequenceGap only.
- **TimelineEvent** gains `session` (the id) and `repeats` (a message number or null, on the message's own
  event only).

What changes for a log that was read correctly before: nothing, except that a PossDup message whose number
is the expected one, or above it, now takes the number (it was skipped), and that two sessions between the
same CompIDs with different SubIDs are no longer read as one.

## 27. Repeats (AC-082) (v2.0, theme C)

A message **repeats** an earlier message of its own session and direction in two cases, tried in this order:

1. **Identical copy.** Its fields are the same as the earlier message's: the same tags and values in the same
   order, 10 included. It repeats the first such message. An identical copy takes no part in section 26: it
   adds no sequence event and changes no number. (A log merged from both sides of a connection holds every
   message twice; without this rule every second copy would be a SequenceTooLow.)
2. **Resent.** It has 43=Y, its number is among the numbers carried, and the message that carried it has the
   same MsgType. It repeats that message.

A PossDup message whose original is not in the log is not a repeat: it is the only copy the log has, so it
counts as any other message.

Each DecodedMessage gains `repeats`: the number of the message it repeats, or null. What a repeat changes:

- **Orders (section 12):** a repeat stays in its order's group, so it is still shown with its order.
- **Trading summary (section 13):** a repeat is left out of both steps. It is no order, no fill, no
  correction and no cancel (FL-08).
- **The order banner (section 8.2):** terms and state are read from the messages of the group that are not
  repeats (FL-11).
- **Timeline:** its own event is kept and carries `repeats`.

## 28. Resend requests (AC-081) (v2.0, theme C)

For each ResendRequest (35=2) that is not a repeat, on session S in direction d:

- **The range.** `begin` is BeginSeqNo 7 and `end` is EndSeqNo 16. When 7 is not a positive integer, or 16 is
  not an integer of 0 or more, or 16 is above 0 and below 7, the event's detail is `the range asked cannot be
  read` and nothing is matched.
- **To the latest.** `end` 0, and `end` 999999 when BeginString is `FIX.4.0`, `FIX.4.1` or `FIX.4.2`, mean "to the
  latest" (corrected on 2026-11-30 from `FIX.4.2` alone: engines read 999999 as infinity on FIX.4.2 and
  every version before it; FXL-52 builds it). Then `to`
  is the highest number the other direction carried before the request on a message without 43=Y, since its
  last return to 1 before the request; or `begin` when that is lower. Otherwise `to = end`. (Corrected on
  2026-11-29 from "anywhere in the log", which called the normal traffic after a request "not answered". A
  FIX engine answers such a request up to the last number it had sent when the request arrived. Ubay
  Gonzalez, 2026-11-29: "the pending questions, research the answer to the best of your ability".)
- **Answers:** the messages of the other direction of S that stand after the request in the log, up to that
  direction's next return to 1:
  - one with 43=Y, not a SequenceReset, whose number is in `begin..to`: that number was **resent**;
  - a GapFill (35=4, 123=Y) whose number `s` is in `begin..to`, with a positive integer 36 above `s`: the
    numbers `s` to `min(36 - 1, to)` were **gap-filled**.
  A number that is both counts as resent. Each ResendRequest is matched on its own, so one answer can count
  for two requests that ask for the same number.
- **Not answered:** the numbers of `begin..to` that are neither.
- The event gains `resend: { begin, end, to, resent, gapFilled, unanswered }`. The last three are lists of
  runs `[from, to]`, ascending and never per number, so a request for a million numbers costs nothing.
- **Detail:** `asked 5 to 12` (or `asked 5 to the latest (12)`), then, each only when it has numbers,
  `resent 5-7, 10`, `gap-filled 8-9`, `not answered 11-12`, joined by `; `. A run of one number is written as
  that number.

Known limit: "the latest" is the latest the log shows. What the other side had really sent by then cannot be
known from one log.

## 29. Heartbeats, test requests, logouts, restarts and rejects (US-016) (v2.0, theme C)

Repeats (section 27) take no part in anything in this section.

**Times.** A SendingTime (52) is readable when it is `YYYYMMDD-HH:MM:SS` or `YYYYMMDD-HH:MM:SS.sss` and names
a real date and time. It is read as UTC.

**Late heartbeats (AC-083).** The interval that applies to a message is HeartBtInt (108) of the last Logon of
its session, in either direction, at or before it in the log, when that is a positive integer. For two
consecutive messages of one direction of a session, both with a readable SendingTime and with an interval that
applies to the second: when the second is not a Logon and its time is more than `interval * 1.2` seconds
after the first's, a **HeartbeatLate** event is added before the second's own event (after a sequence event,
when there is one), with the detail `nothing from <sender> between HH:MM:SS and HH:MM:SS; the interval is N s`
(the times as the page shows them elsewhere). A silence that ends with a Logon is a disconnect, not a late
heartbeat.

`session.heartbeat` is `{ interval, note }`. `interval` is that of the session's first Logon with a usable 108,
or null. `note` is null, or the first of these that holds:
- `No Logon in the log, so late heartbeats are not checked.`
- `The Logon has no usable HeartBtInt (108), so late heartbeats are not checked.`
- `N messages have no readable SendingTime (52) and are not checked for late heartbeats.`, and for one
  message `1 message has no readable SendingTime (52) and is not checked for late heartbeats.`

**Test requests (AC-084).** A TestRequest (35=1) with a TestReqID 112 that is not empty is answered by the
first Heartbeat (35=0) after it in the log, in the other direction of its session, with the same 112. The
TestRequest's event has the detail `answered by #N`, or `not answered in this log`; the Heartbeat's has
`answers #N`. A TestRequest without 112 has `no TestReqID (112)`.

**Logouts (AC-085).** A Logout's event has its Text 58 as detail when 58 is present. `session.cleanEnd` is
true when both directions have messages and the last message of each is a Logout.

**Restarts (AC-086).** A Logon is a **reply** when the message before it on its session is a Logon of the
other direction that is not itself a reply. A **restart** is a Logon that is not the first message of its session and not a reply. Its
event has the detail `restart`, then:
- `; numbers back to 1` when it has no 43=Y and its number is 1 or it has 141=Y (the Logons at which
  section 7 returns the direction to 1); `; numbers continued` when its number is the
  expected one; otherwise `; numbers went to M, expected N`;
- `; ResetSeqNumFlag set` when it has 141=Y;
- `; daily reset` when the numbers went back to 1 and the date of its SendingTime is later than the date of
  the SendingTime of the message before it on its session (both readable).

When the message before a restart on its session is not a Logout, a **RestartWithoutLogout** event is added
before the Logon's own event (AC-085), with the detail `the session's last message, #N, was not a Logout`.
`session.restarts` counts restarts.

**Rejects (AC-087).** A SessionReject (35=3) or BusinessReject (35=j) with a numeric RefSeqNum 45 names the
message that carries that number in the other direction of its session (the numbers carried, as they stand
when the reject is read). Its event gains `refNumber` (that message's number, or null) and the detail, joined
by `; `, each part only when its tag is present:
- `rejects #N (<the name of that message's own event, or its MsgType>)`, or `rejects number M, which is not
  in this log`;
- SessionReject: `tag <371> <the field's name>`, and `reason: <the meaning of 373>`;
- BusinessReject: `message type <372>`, and `reason: <the meaning of 380>`;
- the Text 58.

Names and meanings come from the dictionary of the reject's own version. When it does not know the tag, or
the version has no dictionary, the part is `tag <371>` alone; when it gives the reason no meaning, the value
is written as it came. The link is the
message number in the text; it is not a button (section 32).

**Session counts.** `gaps` counts SequenceGap events, `tooLow` SequenceTooLow, `resends` ResendRequests,
`rejects` SessionRejects and BusinessRejects, `late` HeartbeatLate events, all over the whole log.

## 30. Sessions on the page (AC-075, AC-076, AC-082) (v2.0, theme C)

It changes sections 8.2 and 14. `index.html` does not change.

- **The sessions panel** is `div.sessions`, the last element of `#summary`, drawn when the log has at least
  one session. It does not depend on the filters or on the selected order: its figures are always those of
  the whole log.
  - `table.session-table` with the header cells `Session`, `Messages`, `First`, `Last`, `Gaps`, `Too low`,
    `Resends`, `Rejects`, `Restarts`, `Late` and one row per session.
  - The first cell holds a `button.session-pick` and a `span.session-version` with the BeginString. The
    button's text is `<a> ↔ <b>`, an end written as its CompID, then `/<subId>` when not empty, then
    `@<locationId>` when not empty.
  - `Messages` is `<count.ab> → · <count.ba> ←`. `First` and `Last` are written as SendingTime is elsewhere,
    or `–`.
  - A session with a `heartbeat.note` has, after the table, a `p.note.session-note`: the button's text, `: `
    and the note. A session whose `cleanEnd` is false gets no note; a clean end is shown by the word `clean`
    in a `span.session-end` after the button.
- **The session filter.** `view.filters` gains `session`, a session id or null. `applyFilters` keeps only the
  messages of that session. Pressing a `button.session-pick` calls `handlers.setFilter("session", id)`, or
  `handlers.setFilter("session", null)` on the session already chosen; its row has the class `selected`.
  `Clear filters` and Decode clear it. The log is narrowed while it is set.
- **The rule of each pair.** For each PairRule whose basis is not `single`: a `p.pair-rule` with the pair's
  two CompIDs joined by ` ↔ `, `: `, the PairRule's text, and a `button.pair-switch` with the text `Separate
  by SubID and LocationID` (rule `comp`) or `Read as one session` (rule `sub`). It calls
  `handlers.setSessionRule(key, rule)` with the other rule. `main.js` keeps the chosen rules in memory, calls
  `reanalyse`, clears the session filter, the selected order and the page number, and draws again. Decode
  forgets the chosen rules.
- **Timeline.** `li.event` gains the class `gap` for SequenceTooLow too, and `warn` for HeartbeatLate and
  RestartWithoutLogout. An event with `repeats` has a `span.repeat` with the text `repeats #N` before
  `span.detail`. A TestRequest that was not answered has the class `warn`.
- **Card.** A message with `repeats` has, right after `header.card-head`, a `p.repeats`: `Repeats message
  #N.`
- `render.js` sets no new kind of property and still takes nothing from the log into a class.

## 31. Tickets for theme C (v2.0)

| Ticket | What | After |
|---|---|---|
| FXL-38 | `src/sessions.js`: pairs, rules, sessions; `analyse` gains `pairs`, `sessions`, `session`, `direction`, the chosen rules and `reanalyse` (section 25) |  |
| FXL-39 | Sequence numbers per session and direction; SequenceTooLow, Resent, the NewSeqNo rule (section 26) | 38 |
| FXL-40 | Repeats: identical copies and resent messages; the summary and the banner leave them out (section 27) | 39 |
| FXL-41 | ResendRequests matched to their answers (section 28) | 40 |
| FXL-42 | The page: sessions panel, session filter, rule switch, repeats on cards and events (section 30) | 41 |
| FXL-43 | Late heartbeats and test requests (section 29) | 40 |
| FXL-44 | Logouts, clean end, restarts, RestartWithoutLogout (section 29) | 40 |
| FXL-45 | Rejects linked to their message (section 29) | 40 |
| FXL-46 | The page for step 4: `Late`, `Restarts`, notes, clean end, the `warn` class (section 30) | 42 to 45 |

**Renumbered on 2026-11-29 (section 39):** the four tickets of step 4 above are FXL-48 to FXL-51, because
theme F takes FXL-43 to FXL-47 and is built first.

FXL-38 to FXL-42 are step 3 of the PRD; the last four rows are step 4. FXL-42 draws the columns of step 4 with
the zeros section 25 gives them; FXL-46 adds the notes, the clean end and the `warn` class.

## 32. Decisions the PRD left open in theme C (v2.0)

| Topic | Decision |
|---|---|
| The exact test of AC-075 with Logons | Two Logons of the pair with different SubIDs or LocationIDs (either end) separate; one Logon, or Logons that agree, do not |
| A Logon reply that does not echo the SubIDs of the Logon | Reads as different, so the pair separates; the switch puts it back |
| The exact test of AC-075 without Logons | Count the breaks in the numbering both ways; separate only when that gives strictly fewer |
| A PossDup message with a number above the expected one | A SequenceGap, and it takes the number |
| Is Resent, SequenceTooLow in place of the message's event | No. Like SequenceGap, it is added before the message's own event, which stays |
| A resent message whose original has another MsgType | Resent, but not a repeat: it counts |
| A PossDup message whose original is not in the log | Resent, not a repeat: it is the only copy, so it counts |
| Identical copies in a merged log | The second is a repeat and is not checked for sequence at all |
| "To the latest" in a ResendRequest | The highest number the log shows from the other side before the request (corrected 2026-11-29, section 28) |
| Two ResendRequests for the same numbers | Each is matched on its own |
| The silence before a Logon | A disconnect, not a late heartbeat |
| A Logon answered by a Logon | The reply is not a restart |
| What the panel's `Resends` counts | ResendRequests, not resent messages |
| What the panel's `Rejects` counts | SessionRejects and BusinessRejects; a CancelReject is an order event |
| How a reject is "linked" | By the number of the message in the event's text; no jump, because the card may be on another page |
| Where the sessions panel stands | At the end of `#summary`, so `index.html` keeps its three sections |
| Sessions and unsupported versions | Every valid message has a session; only supported versions are in the trading summary, as before |

## 33. Three layers (theme F)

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

## 34. What a reader gives (theme F)

A **reader** is `{ id, name, noun, detect(text), read(text, options) }`.

- `id` is a fixed word (`fix`, `delimited`). `name` is shown on the page (`FIX log`, `Order history
  (delimited)`). `noun` is the word for one record, singular and plural (`message`, `messages`; `row`,
  `rows`).
- `detect(text)` returns a number from 0 to 1: how sure the reader is that the text is its format. Its
  format must start within the first 4,096 characters; the line it starts on is read to its end.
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

## 35. The core reads facts only (theme F)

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

## 36. The FIX reader (theme F)

- New `src/facts.js`: `facts(message)` returns `{ head, order, filterValues }` for one decoded FIX message.
  It is the only place outside the FIX reader's own modules that maps tags to meanings.
- New `src/readers/fix.js`: the reader object. Its `read` is today's `analyse` body: limits, framing,
  decode, validation, groups, sessions, timeline, then `facts` on every record. Its `detect` returns 1 when
  the text holds `8=FIX` followed by a delimiter and `9=`, otherwise 0.
- `analyse(text, options, readerId)` in `src/analyse.js` becomes the core's entry: it asks
  `readers/index` for the reader with the highest `detect`, or the one named, and returns its Reading. With
  no reader above 0 it uses FIX, so a text without any FIX gives the same empty result as today.
  `reanalyse(result, options)` calls the same reader again.

## 37. The delimited reader (theme F)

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
one; FXL-47 is not written before that or before he says the guess will do.

## 38. Holding the layers (theme F)

A static test reads the sources: no core or page module contains a numeric FIX tag used as a tag (`tag ===
<number>`, a tag passed to a lookup), and its imports are those of the table in section 33. The page's rules
of sections 8.2 and 8.4 do not change.

## 39. Tickets for theme F

| Ticket | What | After |
|---|---|---|
| FXL-43 | `src/facts.js`; `analyse` puts `head`, `order` and `filterValues` on every record (section 36) | 42 |
| FXL-44 | `orderGroups` and `tradeSummary` read order facts only (section 35) | 43 |
| FXL-45 | `filters` and `render` read `head`, `filterValues`, `reader` and `has`; the static check (sections 35, 38) | 44 |
| FXL-46 | The reader interface, `readers/index`, `readers/fix`; `analyse` chooses the reader (sections 34, 36) | 45 |
| FXL-47 | The delimited reader (section 37) | 46 |

Step 4 (section 31's FXL-43 to FXL-46) is numbered FXL-48 to FXL-51 and its sequence logic stays inside the
FIX reader.

## 40. What theme F costs and what it risks

- For a FIX log nothing changes except the reader's name on the strip. The hidden suite is the proof: it
  must stay green ticket by ticket. Tests that hand a core function a bare FIX message are changed, not
  dropped; the tickets list them.
- The timeline's events stay the reader's own. A neutral event model for other protocols with sessions is
  not designed here, because the first other reader has none.
- Not in this theme: moving files into folders, a reader for another session protocol, a format picker on
  the page.

## 41. Decisions the design left open in theme F

| Topic | Decision |
|---|---|
| What the order banner needs that the facts of section 34 lack | Order facts gain `report` (true for the executor's report on the order) and `shown { side, type, status }`, the words the banner shows |
| How the page knows a value is an order identifier | The reader marks the field: `link: true`. The page never goes by a tag or a name |
| The text when no record is found | A reader has `empty`, and `Reading.reader` carries it. For FIX it is today's text |
| Session rules switched without reading the text again | A reader may have `reread(reading, options)`. `reanalyse` uses it, and gives the reading back when the reader has none |
| How the core knows the filters | From the keys of the records' `filterValues`. The export `FILTERS` of `filters.js` is removed; `Reading.filters` gives the labels |
| The page line (`Messages 1 to 200 of 450`) | `pageLabel` takes the reader's noun |
| When the result gains `reader`, `has` and `filters` | With FXL-43, not FXL-46, so that FXL-45 can read them. FXL-46 moves them into the reader |
| The names in `readers/index` | `READERS`, an array, and `readerFor(text, id)`. On a tie the earlier reader wins |
| The order of a group's identifiers | ClOrdID, OrigClOrdID, OrderID within one message, whatever the order of its fields. Before, a message with 41 before 11 listed them in that order |
| An ExecutionReport with 37=NONE | Keyed like one without OrderID. Two reports of one executor with the same ExecID, one with 37=NONE and one without 37, become one execution |
| Timeline events | Stay the reader's own, as section 40 says. An identifier on a row is a button when it is one of its record's order facts |
| Texts of the page that name FIX things | The trading summary's note (`ExecID`, `execution reports`) and the sessions panel stay as they are; a reader without sessions never shows the panel |
| The delimited reader's page details | The tag column, the timeline and the note text for rows are decided with FXL-47 |

## 42. The delimited reader: what section 37 left open

| Topic | Decision |
|---|---|
| Lines | A byte order mark at the start is dropped. Lines end with LF, CRLF or CR. A line that is empty or only spaces is not a row and has no number |
| The header | The first line that is not blank. On a tie between delimiters: comma, then semicolon, then tab. When two columns give the same fact, the first one does; the other is only a field |
| Row numbers | Rows are numbered from 1 in the order of the file, the header not counted. A row with another number of values than the header keeps its number and becomes an error: `Row 3: 2 values where the header has 5`, with `rule` `columns` and `position` null |
| An empty cell | The fact is null. The field keeps the empty string |
| Which rows are executor reports (`report`) | `fill`, `trade`, `partial fill`, `cancelled`, `canceled`, `replaced`, `rejected`, `acknowledged`, `ack`, `trade cancel`, `bust`, `trade correct`. Everything else is the client's |
| `rejected` | Kind `other`, as the FIX reader gives for a rejected order |
| Which rows are about an order | A row with one of the three identifiers, or with a kind word of section 37. Any other row has `order` null (a note, a heartbeat of the exporting system) |
| The card's head | `label` is the text of the kind column as written, or `Row` when there is none. `time` is the time column as written. `from` and `to` are client and executor, turned round for a report. `seq` is null |
| What the banner shows | `shown.side` is the side as written; `shown.status` is the kind text of a report; `shown.type` is null (the guess has no order-type column) |
| Order buttons | The cells of the three identifier columns, when not empty |
| The tag column | Stays, empty for every row of the card. Hiding it for readers without tags is left for later |
| Timeline | None: `timeline` is empty and `has` is all false, so the page draws no sequence count, sessions panel, findings or group indentation |
| Filters | `Account`, `Client`, `Executor`, in that order, only for the columns the file has |
| Limits | 10,485,760 bytes and 10,000 rows, as for FIX. Over a limit nothing is read; the warning is `Text has <bytes> bytes and <rows> rows; split it into smaller parts.` |
| Empty text | `No rows found in the pasted text.` |
| `reread` | None; the reader has no options |
| Place in the list | After the FIX reader. `detect` reads the header line, which must start within the first 4,096 characters |
| The trading summary's note | Unchanged (section 41): it still says `ExecID` and `execution reports` |

Not decided here, because the guess cannot tell: number formats with a decimal comma or thousands separators
(they are shown as written and left out of the sums like any value that is not a number, AC-097), time zones,
and exports with one line per order instead of one per event. They wait for a real file.

## 43. Exact decimals (AC-097) (v2.0, theme D)

New `src/decimal.js`, a pure module. No quantity, price or sum of theirs is held as a JavaScript number
any more.

- `isDecimal` (section 18) lives here from FXL-54 on, and `src/validate.js` takes it from here: the module
  imports nothing, so the core can use it without reaching a FIX module (section 38).
- `parse(text)` returns a **Decimal** for exactly the strings `isDecimal` accepts, otherwise null. A Decimal is a whole number of units (a `BigInt`) and a scale: the number of digits after the point
  **as written**, so `100.50` has scale 2 and `100` has scale 0. The rest of the code treats it as opaque.
- `add(a, b)`, `subtract(a, b)`, `multiply(a, b)`: exact. `compare(a, b)`: -1, 0 or 1 by value (`1.50` and
  `1.5` compare 0). `ZERO` is the Decimal of `0`.
- `text(d)`: the exact value, without an exponent, without trailing zeros after the point and without a
  point when none is left; a `-` for a value below zero; zero is `0`, never `-0`.
- `shown(d)` returns `{ text, rounded }`: the value with at most 8 decimals. With 8 or fewer it is
  `text(d)` and `rounded` is false. With more, it is rounded to 8, a half away from zero, trailing zeros
  removed, and `rounded` is true when a digit other than zero was lost.
- `quotient(a, b)` returns `{ text, rounded }` for `a / b` to 8 decimals, a half away from zero; `rounded`
  is true when the division is not exact at 8 decimals. It returns null when `b` is zero.
- `agrees(reported, numerator, denominator)` is true when `reported` differs from `numerator / denominator`
  by less than one unit of the last decimal place `reported` was written with (scale 2: less than 0.01). It
  is false when `denominator` is zero.

**On the page** a figure whose `rounded` is true is written with `≈` before it (before its sign): `≈3.10715091`.

## 44. The trading summary on exact decimals (AC-097) (v2.0, theme D)

It changes sections 13 and 21. The rules of which report counts do not change; only the arithmetic does.

- Where sections 13 and 21 say "a finite number above zero", read "a decimal (section 43) above zero". An
  Execution's `qty` and `px` are Decimals; `px` is null when 31 is missing or empty.
- A row's `orderedQty`, `filledQty`, `notional` and `pricedQty` are the `text` of exact sums: strings such
  as `'1500'` and `'106875.5'`. `orders` and `fills` stay numbers.
- `format` and the rounding to 4 decimals of section 13 are removed. Bought and Sold are `shown(filledQty)`.
  Average is `quotient(notional, pricedQty)`, or `–` when `pricedQty` is zero. Net is
  `shown(buy.filledQty - sell.filledQty)` with a `+` when it is above zero; zero is `0`. A rounded figure
  has the `≈` of section 43; the `+` comes after it.
- Nothing overflows any more, so the guards against `NaN` and infinite totals go.

## 45. An order belongs to its session (AC-088) (v2.0, theme D)

It changes section 12.

- The key of a ClOrdID 11 or an OrigClOrdID 41 is the triple (session, client, value). `session` is the
  record's `session` (section 25), or the empty string for a reader that has no sessions.
- The key of an OrderID 37 stays the pair (executing party, value), in every session. So a copy of a report
  on a drop-copy session still joins its order through the OrderID.
- What that gives: under the rule `comp` nothing changes. Under the rule `sub`, two desks of one client
  (`CLI/DESK1` and `CLI/DESK2`) that both use ClOrdID `1` have two orders.
- A group gains `sessions`: the session ids of its messages, in order of first appearance, without repeats.
- Changing the rule of a pair (section 30) changes the sessions, so the groups are computed again.
- **Known limits.** Reports that do not carry the SubIDs of their order are in another session than the
  order when the pair is separated; they join only through an OrderID that some report of the order's own
  session carries too, otherwise the technician puts the pair back with the switch. The limit of section 12
  for a drop-copy session with two clients that reuse a ClOrdID stays.

## 46. More order facts (US-017) (v2.0, theme D)

It changes section 34. The order facts gain:

| Key | Meaning | FIX source |
|---|---|---|
| `state` | `new`, `partiallyFilled`, `filled`, `doneForDay`, `cancelled`, `replaced`, `pendingCancel`, `stopped`, `rejected`, `suspended`, `pendingNew`, `calculated`, `expired`, `acceptedForBidding`, `pendingReplace`, or null | 39: `0` to `9`, `A` to `E`, in that order; any other value null |
| `tif` | `ioc`, `fok` or null | 59: `3`, `4` |
| `statusReqId` | the id of a status request | 790 |
| `text` | free text of the report | 58 |
| `shown.rejReason` | the reason of a rejection, in words | 103: its meaning, or its value |

`kind` gains `statusRequest` for an OrderStatusRequest (35=H), which is the client's message. The delimited
reader gives null for all five and never the kind `statusRequest`.

`src/timeline.js` gives a 35=H an event of kind `order` named `OrderStatusRequest`, as for the other order
messages (AC-092).

## 47. The order book: state, fills and checks (US-017, US-018) (v2.0, theme D)

New `src/orderbook.js`, pure, reading order facts only. `orderBook(decoded, groups)` returns
`{ orders, findings, notes, also, answers }`.

**Words.** Within one group: its **reports** are its records with `report` true; a record **counts** when
`counts` is true (a supported version and not a repeat, section 27). The **key** of a report is (executor,
orderId, execId), a missing executor or orderId being the empty string; a report without an execId has no
key.

**Terms.** The terms record of a group is its first record of kind `new` that is not a repeat, or, without
one, its first record that is not a repeat, or, without one, its first record. `tif` is the terms record's
`tif`. (The banner's terms are read from it, as today.)

**State (AC-089).** The state record is the group's last report that is not a repeat and whose kind is not
`status`. The order's state is `{ word, shown, rejReason, text, asOf }`: the record's `state`,
`shown.status`, `shown.rejReason` and `text` (the last two only when `state` is `rejected`, otherwise null)
and its message number. A group without such a report has no state.

**The walk.** The reports of the group that count are taken in log order. A report whose key was already
taken in this walk is **the same execution on another feed** (AC-096): it is not walked, and section 48
names where else it is. For each walked report, in this order:

1. **Fills.** The walk keeps the order's executions by key.
   - kind `fill`: when `lastQty` is a decimal above zero and `lastPx` is a decimal, add an execution
     `{ number, qty, px }` under the report's key. Otherwise **start again** (below) with the reason `this
     fill has no usable quantity or price`.
   - kind `tradeCancel`: look up (executor, orderId, execRefId). An execution: remove it. One already
     removed: nothing. Not there: start again, `it cancels or corrects an execution that is not in the log
     before it`.
   - kind `tradeCorrect`: the same look-up. An execution: set its `qty` and `px` from this report, which
     must be usable as for a fill, otherwise start again as for a fill. One already removed: nothing. Not
     there: start again as for a cancel. The report's own key then names the same execution.
2. **Does the log have the start of the order (AC-095)?** Only at the first walked report: when no record
   of kind `new` that is not a repeat stands before it in the group, and its `cumQty` is a decimal above
   the sum of the executions so far, start again with the reason `the order's first messages are not in the
   log`.
3. **Starting again** at a report: its `cumQty` and `avgPx` become the **base** and the executions so far
   are set aside (a later cancel or correction of one of them starts again once more). The report gets the
   note `Not checked: <reason>.` and none of the checks of step 4 that use the fills. When its `cumQty` is
   not a decimal, the fills of this order are not checked any more, and the order has no filled quantity.
4. **Checks (AC-093).** `expected` is the base's `cumQty` (zero without a base) plus the `qty` of the
   executions. Each check is made only when the fields it reads are present and decimals; a value that is
   not a decimal already has its finding from section 18.
   - `cum_qty`: `cumQty` equals `expected`.
   - `avg_px`: with `expected` zero, `avgPx` is zero. Otherwise `agrees(avgPx, base cumQty × base avgPx +
     the sum of qty × px, expected)`. With a base that has no `avgPx` it is not made.
   - `cum_down`: `cumQty` is not below the `cumQty` of the walked report before it, unless this report is
     of kind `tradeCancel` or `tradeCorrect`.
   - `leaves_qty`, when the report has a `leavesQty`: it is zero when `state` is `cancelled`, `rejected`,
     `expired` or `doneForDay`; otherwise it equals the **order quantity** minus `cumQty`.
   - `status_qty`: with `state` `filled`, `leavesQty` (when present) is zero and `cumQty` equals the order
     quantity; with `state` `partiallyFilled`, `cumQty` is above zero.
   - **The order quantity** of a report is its own `orderQty`. When it has none, it is the terms record's,
     unless a record of kind `replaceRequest` that is not a repeat stands before the report in the group
     with another `orderQty`: then the two checks that need it are not made and the report gets the note
     `LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace.` With no order quantity
     at all they are not made, without a note.

**What an order has at the end.** `filled` is the `text` of the last `expected`, and `avgPx` is the
`quotient` of the last numerator and `expected` (null when `expected` is zero), or both null when the
fills are not checked any more. `base` is the number of the last report at which the walk started again, or
null.

**How an IOC or FOK order ended (AC-090).** With `tif` `ioc` or `fok` and a state:
- `filled in full` when the state is `filled`;
- `filled in part, the rest cancelled` when the state is `cancelled` or `expired` and `filled` is above
  zero;
- `cancelled without a fill` when the state is `cancelled` or `expired` and `filled` is zero;
- otherwise nothing.
A `fok` order whose `filled` is above zero and below the terms record's `orderQty` has the finding
`fok_partial` on its last walked report of kind `fill`.

**Findings (AC-094).** `findings` maps a message number to a list of `{ rule, tag: null, index: null, text,
from }`, where `from` is the list of message numbers the figure was computed from. The texts:

| Rule | Text |
|---|---|
| `cum_qty` | `CumQty is <cumQty>; the fills give <expected> (<from>).` |
| `avg_px` | `AvgPx is <avgPx>; the fills give <average> (<from>).` |
| `cum_down` | `CumQty went down from <before> (#<its message>) to <cumQty> without a trade cancel or correction.` |
| `leaves_qty` | `LeavesQty is <leavesQty>; OrderQty <orderQty> minus CumQty <cumQty> gives <difference>.` or `LeavesQty is <leavesQty>; it is 0 for an order that is <shown.status>.` |
| `status_qty` | `OrdStatus is Filled, but CumQty <cumQty> is not OrderQty <orderQty>.`, `OrdStatus is Filled, but LeavesQty is <leavesQty>.` or `OrdStatus is PartiallyFilled, but CumQty is <cumQty>.` |
| `fok_partial` | `A FOK order was filled in part: <filled> of <orderQty>.` |

`<from>` is the numbers of the executions that count, as `#3, #5`; after ten of them ` and N more`; with a
base, `#<base> for <its cumQty>` comes first; with nothing, `no fills`. Values a report gave are written as
it gave them; computed values with `shown` and the `≈` of section 43.

**The result.**
- `orders`: one item per group, in the groups' order: `{ ids, sessions, numbers, terms, state, tif, ended,
  filled, avgPx, base, findings }`. `ids` is the group's ClOrdIDs then OrderIDs; `terms` is the number of
  the terms record; `findings` is the number of findings on the order's messages, those of section 18
  included.
- `notes` maps a message number to its notes; `also` and `answers` are section 48's.

**Where it is called.** `analyse` and `reanalyse` in `src/analyse.js` call `orderGroups` and `orderBook` on
the reader's Reading, whatever the reader. The Reading gains `orders`; each record with order findings has
them added after its own in `findings` (a record without the key gets one), and gains `notes` when it has
any. `has.findings` becomes true for the delimited reader.

**It is not the trading summary.** The summary (section 13) reads the whole log in two passes and counts
an execution once whatever its order; the walk reads one order in log order, because AC-093 checks each
report against the fills before it. A cancel that stands before its fill is found by the summary and
starts the walk again.

## 48. The same execution on two feeds, and status requests (AC-096, AC-092) (v2.0, theme D)

Both are computed by `orderBook`.

- **`also`** maps a message number to the numbers of the other reports with the same key, in log order.
  Only reports that count and have a key take part. The first of them in the log is the one the walk and
  the trading summary count.
- **`answers`** matches status requests. Taken in log order, each record of kind `statusRequest` that is
  not a repeat is answered by the first record after it, in its own group, of kind `status`, not a repeat
  and not yet an answer, whose `statusReqId` equals the request's. A request without a `statusReqId` is
  answered by the first such report that has none either. `answers` holds `{ request: answer }` for every
  request, the answer null when there is none, and the page reads it both ways.

## 49. Orders on the page (AC-089 to AC-092, AC-094, AC-096) (v2.0, theme D)

It changes section 8.2. `index.html` does not change.

- **The banner.** `span.order-state` is built from the order of `result.orders`: the state's `shown`; for a
  rejected order `reason: <rejReason>` and the `text` in double quotes, each when present; `<filled> filled
  @ <avgPx>` when `filled` is above zero (`<filled> filled` without an average); how an IOC or FOK order
  ended; and `as of message <asOf>`. They are joined by ` · `. Without a state there is no span, as today.
  When the order's `base` is not null, a `span.order-base` follows: `fills counted from message <base>`.
- **The order list.** `div.order-list` in `#summary`, after `div.trades` and before `div.filters`, when the
  log has at least one order. It lists the orders that have a message in `passing` (the filters; not the
  selected order).
  - `table.order-table` with the header cells `Order`, `Session`, `Terms`, `State`, `Filled`, `Avg px`,
    `Findings`, one row per order of the page.
  - `Order` holds a `button.order-pick` with the order's `ids` joined by ` · `; it calls
    `handlers.pick(<its first id>, <its first message number>)`. The row of the selected order has the
    class `selected`.
  - `Session` is the session ids joined by `, `, or empty for a reader without sessions. `Terms` is the
    banner's terms. `State` is the state's `shown` and how the order ended, joined by ` · `. `Filled` and
    `Avg px` are the order's, or `–`. `Findings` is the number, and the cell has the class `flagged` when
    it is above zero.
  - It is paged on its own: `view.orderPage`, `PAGE_SIZE` orders a page, and, when there is more than one
    page, a `nav.pager.order-pager` after the table with the page line `Orders <from> to <to> of <total>`
    (` shown` when a filter is set) and the four buttons of section 16, which call
    `handlers.setOrderPage`. `setFilter` and Decode set it to 1; `pick` and `clear` leave it.
- **Card.** After `ul.findings`: one `p.check-note` per note of the record; then, for a record in `also`,
  a `p.also`: `The same execution is in message #4 (to DROP).`, or `... in messages #4 (to DROP) and #9 (to
  AUDIT).`, the name being the other record's `head.to`.
- **Timeline.** The row of a status request has a `span.answer` with `answered by #N`, or `not answered`
  and the class `warn` on the row. The row of the answering report has a `span.answer` with `answers #N`.
- **Summary strip.** `N with findings` counts the order findings too, since they are in `findings`.
- `render.js` sets no new kind of property and takes nothing from the log into a class.

## 50. Tickets for theme D (v2.0)

| Ticket | What | After |
|---|---|---|
| FXL-53 | `src/decimal.js` (section 43) | |
| FXL-54 | The trading summary and its figures on exact decimals (section 44) | 53 |
| FXL-55 | Order keys scoped to the session; `sessions` on a group (section 45) | |
| FXL-56 | The new order facts and the `OrderStatusRequest` event (section 46) | |
| FXL-57 | `src/orderbook.js`: terms, state, the walk, filled quantity and average, how an IOC or FOK order ended; `orders` on the Reading (section 47 without the checks) | 53, 55, 56 |
| FXL-58 | The checks of AC-093, their findings and notes, and `fok_partial` (section 47) | 57 |
| FXL-59 | `also` and `answers` (section 48) | 57 |
| FXL-60 | The page: banner, order list and its pager, notes, `also`, answers (section 49) | 54, 58, 59 |

FXL-54 changes existing tests of `summary` and `render` (numbers become decimal strings, four decimals
become eight); its ticket names them. The hidden tests that hold the old figures are retired with it.

## 51. Decisions the PRD left open in theme D (v2.0)

| Topic | Decision |
|---|---|
| What "scoped to its session" means for an OrderID | Nothing: an OrderID is the executing party's in every session, so a drop copy still joins its order |
| A report without the SubIDs of its order, on a separated pair | It is in another session; it joins by OrderID or by the switch (a known limit) |
| "Not an OrderStatus answer to a request" (AC-089) | Every report of kind `status` is left out of the state, asked for or not |
| Which fills a check sees (AC-093 "so far") | Those before the report in the log, within its order. The trading summary keeps its two passes |
| A trade cancel or correction that stands before its fill, or whose fill is not in the log | The checks start again from that report's CumQty and AvgPx, with a note |
| When an order "began before the log" (AC-095) | Its first report has CumQty above its own fill and no NewOrderSingle of the order stands before it. With the NewOrderSingle in the log the same figures are a finding |
| "Within the last decimal place the report shows" (AC-093) | A difference below one unit of that place, so a rounded and a cut-off average both pass |
| LeavesQty and OrdStatus after a replace | Checked against the report's own OrderQty; without one, not checked, with the note AC-094 asks for |
| How an IOC order whose rest `expired` is read | As cancelled: venues report the unfilled rest of an IOC either way |
| Where a FOK finding stands | On the order's last fill |
| The same execution on two feeds | The first in the log counts; the others say where it is too, and are not checked again |
| How a rounded figure is marked (AC-097) | `≈` before it; exact figures up to 8 decimals are written in full |
| The figures of the trading summary | Exact too: four decimals become up to eight, and only a value with more than eight is rounded and marked. PRD AC-045 was reworded to say so on 2026-12-01, on Ubay Gonzalez's answer "ok on recommended" |
| Where the order list stands, and its paging | In `#summary` after the trading summary, with its own pager of 200 orders |
| The order checks and the delimited reader | They run for every reader; a reader that gives no `state` gets the checks that need none |
| A check that cannot be made | A note on the card, not a finding: it is not counted in `N with findings` |

## 52. What changes inside the page (v3.0, step 1)

Today the page turns one pasted string into one result object that holds every field of every message, and
draws from it. That stops at about 500,000 messages for memory alone (PRD v3.0, the first measurement). For
files the page works in four parts:

| Part | Where it runs | What it holds |
|---|---|---|
| **Pieces** (section 53) | worker | nothing: it reads the file a piece at a time and hands on framed messages |
| **Core records** (section 55) | worker | for each message, the fields the analysis reads, its findings, where it is in the file |
| **The analysis** | worker | sessions, timeline, orders, summary: the modules of v2.0, unchanged in what they compute |
| **The view** (section 56) | worker computes, page draws | only what is on screen: one page of messages, one page of each list |

A message that is shown is read again from the file and decoded in full, so nothing the technician sees is
less than today. A paste keeps the present path, on the page, untouched (section 61, decision 6).

## 53. Reading in pieces (AC-108, AC-109, AC-115 prepared)

New module `src/pieces.js`, no DOM, no file access: it is given bytes and gives candidates.

- **A piece** is up to 4,194,304 bytes. The reader keeps a **window**: the bytes left over from the piece
  before, followed by the new piece.
- **The cut.** Framing in v2.0 never carries a message over a line break (`scanCandidate` stops at one). So
  the window is cut after its last line feed (0x0A); when it has none, after its last carriage return (0x0D)
  that is not its last byte. Everything before the cut is framed now with `splitMessages`; everything after
  it stays in the window. A window with no line break at all grows by the next piece. At the end of the
  input the whole window is framed.
- **Equivalence.** For any input and any piece size from 1 byte up, the candidates (fields, order and
  validity) are the same as `splitMessages` and `checkMessage` give on the whole input. This is the hidden
  test of this module (generated inputs, generated cuts) and the base of AC-116 and AC-154 later.
- **Numbers.** Message numbers run over the whole input, from 1.
- **Places.** Each candidate carries the byte offset of its first byte, its length in bytes, and its line
  (lines counted by LF, CR LF or CR, from 1).
- **The limit.** The count of candidates and of bytes is kept as pieces arrive. Passing 500,000 candidates
  or 1,073,741,824 bytes stops the reading at once, with the measured figures so far and the words of
  AC-016 and AC-017; nothing is shown (AC-018, AC-108).
- **Data fields with line breaks inside them** are not read correctly by this rule. They are not today
  either; step 4 (US-023) changes the cut rule together with the framing.

## 54. Bytes and characters (AC-111)

- A file is read as bytes. Each window is turned into a string with one character per byte (ISO-8859-1), so
  an offset in the string is an offset in bytes, and BodyLength and CheckSum are checked on the bytes
  themselves. `checkMessage` gets an option `bytes: true`: it counts one per character and does not try the
  UTF-8 count first.
- **What is shown.** A value is shown as UTF-8 when its bytes are valid UTF-8, and otherwise as ISO-8859-1.
  The choice is made per value, when the message is decoded for the screen.
- A paste is unchanged: it is text, counted as UTF-8 first and as single bytes second (TR-002, v1.4).
- **Positions in error messages (AC-012) for a file** are given as `line L, column C` (column in bytes, from
  1), not as a character position: a position of 734,201,113 helps nobody. The message keeps its form
  otherwise: `Message 5: missing CheckSum (tag 10) at line 5, column 148`.

## 55. Core records

New module `src/core.js`. For each valid message the worker keeps one record:

- its number, byte offset, byte length, line, and (from step 2) its file;
- `beginString`, `supported`, and the label of the card (`Message N: <type>`);
- the first value of each tag in the **kept set**: 1, 6, 7, 8, 11, 14, 16, 17, 19, 20, 31, 32, 34, 35, 36,
  37, 38, 39, 40, 41, 43, 44, 45, 49, 50, 52, 54, 55, 56, 57, 58, 59, 60, 103, 108, 112, 122, 123, 141, 142,
  143, 150, 151, 371, 372, 373, 380, 790. These are the tags `sessions.js`, `timeline.js`, `facts.js`,
  `execution.js` and the order modules read today, with 60 and 122 for step 6. A module that comes to need
  another tag adds it here; a test fails when a module reads a tag outside the set;
- its findings from `validate` (most messages have none and share one empty list);
- its **identity**, used to recognise a repeat (section 27): today the JSON text of all its fields. The
  record keeps a 128-bit digest of the same text instead (two independent 64-bit FNV-1a sums, as a
  32-character string). `fieldIdentity` returns the digest when a record has one. Two different messages
  with the same digest would be taken for repeats; at 500,000 messages the chance is below 1 in 10^27.

What is **not** kept: the other fields, the names and meanings of fields, the groups. `decode`, `readGroups`
and `validate` still run on every message while it is read, because findings and the summary's counts need
them; their output for a message is dropped once its record is made.

Malformed candidates keep their error (number, place, rule, text) as today.

**The analysis on core records.** `sessions`, `buildTimeline`, `describeSessions`, `facts`, `orderGroups`,
`orderBook` and the summary read a message through one small function, `valueOf(message, tag)`, which
answers from the record's kept values or, for a message of the paste path, from its fields as today. What
they compute does not change, and the hidden tests of v2.0 keep passing unchanged. A new hidden test runs
every log of the ground truth through both paths and compares sessions, timeline, orders, summary, findings
and filters value for value.

**Reading a message again.** To show a message the worker reads its bytes from the file by offset and
length, frames and decodes them (`decode`, `readGroups`, `validate`), and adds what the analysis attached to
its number (session, direction, repeats, order notes, links, order findings). The card is the same as the
paste path gives for the same message.

## 56. The view

Today `render(result, view, handlers)` filters, pages and draws from the whole result. It is split:

- `present(result, view)` in a new module `src/present.js`, no DOM: returns exactly what is to be drawn: the
  summary strip, the sessions panel, the page line, the timeline rows and the cards of the current page, the
  current page of the order list, the selected order's story, the trading summary, the filter choices, the
  warnings. It is plain data that can be copied to another thread.
- `render(presented, handlers)` draws that and nothing else. It makes the same elements, classes and text as
  today; the hidden page tests do not change.
- On the paste path `present` runs on the page. On the file path it runs in the worker, which reads the
  page's messages again (section 55) before answering.

This split is a ticket of its own, with no change in behaviour, before anything of the worker is built.

## 57. The worker (AC-107, AC-109, AC-110, AC-112)

One module worker, `src/worker.js`, started by the page when the first file is opened and kept until the page
is closed or Cancel is pressed. The Content Security Policy stays `default-src 'self'`, which already allows
a worker of the page's own origin; the build check of AC-023 is extended to fail on a worker from any other
address, on `importScripts`, and on `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` and `sendBeacon`
anywhere in `src/`.

Messages, page to worker:

| Message | Meaning |
|---|---|
| `open { files }` | read and analyse these `File` objects (step 1: exactly one) |
| `view { view, id }` | answer with `present` for this view |
| `rules { sessionRules }` | apply a session rule (AC-075) and analyse again from the core records |
| `cancel` | stop |

Worker to page:

| Message | Meaning |
|---|---|
| `progress { step, bytesRead, bytesTotal, messages }` | at most every 100 ms; `step` is one of `Reading`, `Sessions`, `Orders`, `Preparing the page` |
| `refused { reason, file, bytes, messages }` | over the limit (section 53), or not text (below) |
| `ready` | analysis done; the page asks for the first view |
| `presented { id, presented }` | the answer to `view`; an answer whose `id` is not the latest asked is dropped |
| `failed { text }` | an error the worker did not expect, shown as it is; the page returns to its empty state |

- **Cancel (AC-109)** ends the worker with `terminate()` and starts a fresh one at the next file. That frees
  everything at once and cannot hang; the page is back in its empty state in the same turn.
- **Staying responsive (AC-110).** All reading and analysis are in the worker. The page only draws one
  presented view at a time. Measured: the longest gap between two frames of the page while 500,000 messages
  were analysed was 38 ms (section 59).
- **Not text (AC-112).** Before reading, the first 65,536 bytes are looked at. A file that starts with the
  gzip mark (1F 8B) or a capture mark (pcap, pcapng) is refused with `<name> is a gzip file` or `<name> is a
  network capture`, and `FIX Lens cannot read it yet` until steps 2 and 8 are built. Any other file with a
  zero byte in those bytes is refused with `<name> is not a text file`. Nothing of the file is shown.
- **Nothing leaves (AC-107).** The worker has no network call and writes to no storage. The privacy check of
  AC-098 is run again with a file opened, in a real browser, with the worker's requests recorded too.
- **A session rule** runs the sessions and orders passes again from the core records (about 15 s at the
  limit), with progress, and can be cancelled like the first analysis.

## 58. The page (AC-106, AC-109)

- Above the textarea: a button `Open a log file` (a file input) and the line `or drop a file anywhere on
  this page`. While a file is dragged over the page the whole page shows a dashed frame.
- When a file is opened the textarea is emptied and disabled, and a line under the button names the file,
  its size and, once known, its messages: `session.log, 95.9 MB, 500,000 messages`. A button `Close file`
  returns the page to its empty state and enables the textarea.
- While the worker reads: a progress bar with the step and the figures (`Reading: 41.2 MB of 95.9 MB,
  224,000 messages`) and a `Cancel` button. The results of an earlier log are cleared when reading starts.
- More than one file chosen or dropped in step 1: `FIX Lens reads one file at a time for now`, and nothing
  is read. Step 2 replaces this with the file list.
- The line that names the reader (AC-102) and everything under it are as today.
- File names are shown as text nodes only (TR-006). A file name is never used as a class, an id or a URL.

## 59. Measurement (PRD v3.0, delivery step 0)

A scratch prototype of sections 53 and 55 (kept fields only, the v2.0 modules otherwise unchanged), a
generated log of 500,000 messages (95.9 MB: orders, each with its acknowledgement and fill), headless Chromium,
4 cores, 2026-12-02:

| | in a worker | on the page itself |
|---|---:|---:|
| reading, framing, validating | 37.9 s | 39.5 s |
| sessions and timeline | 10.3 s | 9.6 s |
| orders | 4.9 s | 4.7 s |
| **total** | **53.1 s** | 53.8 s |
| longest gap between two frames of the page | 38 ms | (blocked) |
| memory in use at the end | not readable in a worker | 1,844 MB of a limit of 4,192 MB |

- AC-123's 60 seconds holds, narrowly, and AC-110's 200 ms holds with room.
- The prototype also kept a second copy of the kept fields that the design does not, so memory in the build
  should be lower. Other browsers are not measured.
- Not measured: `present` for one page at this size (AC-123's 2 seconds), a log with many findings, and logs
  with long messages. They are measured at acceptance of step 1 and of step 3.
- If acceptance shows more than 60 seconds on the reference machine, the first remedy is to frame and
  validate the pieces on several workers (that part is 70 % of the time and each piece is independent). It
  is not built in step 1.

## 60. Tickets for step 1

| Ticket | What | Depends on |
|---|---|---|
| FXL-61 | `src/pieces.js`: reading in pieces with the cut rule, numbers, places and the limit (section 53); `checkMessage` with `bytes: true` (section 54) | |
| FXL-62 | `src/present.js`: the view split from the drawing, no change in behaviour (section 56) | |
| FXL-63 | `src/core.js`: core records, the digest identity, `valueOf` in the analysis modules; both paths give the same results (section 55) | FXL-61 |
| FXL-64 | `src/worker.js`: open, progress, refusals, view, rules, cancel; a shown message read again from the file; values shown as UTF-8 or ISO-8859-1; error places as line and column (sections 54, 55, 57) | FXL-62, FXL-63 |
| FXL-65 | The page: open and drop, the file line, progress and Cancel, one file at a time; the privacy and build checks extended (sections 57, 58) | FXL-64 |

Hidden acceptance tests are written for each before it is loaded. FXL-61 and FXL-62 can be reviewed
independently, but the queue runs them one at a time as always.

## 61. Decisions the PRD left open in step 1

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | The place of an error in a file | Line and column, in bytes (section 54) | AC-012 says "character position in the pasted log"; in a file of hundreds of megabytes a line is what a technician can go to |
| 2 | Which characters a value is shown in | UTF-8 when its bytes are valid UTF-8, otherwise ISO-8859-1 (section 54) | The file does not say, and both occur. Lengths and checksums are on bytes either way |
| 3 | What counts as "not text" | A zero byte in the first 65,536 bytes; gzip and captures named as such (section 57) | Cheap, and wrong only for files nobody would call a log |
| 4 | More than one file in step 1 | Refused with a message until step 2 | Several files bring ordering and joins (US-021); half of it now would be thrown away |
| 5 | Repeats recognised by a digest, not by the full text | Yes (section 55) | The full text of every message is the memory the redesign exists to save |
| 6 | Does a paste go through the worker too? | No | A paste is at most 10,000 messages and takes a second. Its path and its 60 tickets of tests stay untouched (PRD risk 12) |
| 7 | Several workers for reading | Not in step 1; only if acceptance misses 60 seconds (section 59) | One worker measured 53 s. More workers add a merge step that has to be exact |

## 62. Several files as one log (AC-113, AC-115, AC-116, AC-119)

Step 1 reads one file. Step 2 reads a set of files as one log.

- **The set.** Every file chosen or dropped together is one set. Opening files again replaces the set; there
  is no adding to it. The one-file notice of step 1 goes.
- **The same file twice (AC-119).** Two entries with the same name, size and `lastModified` are one file. It
  is read once, and `#file-note` says `<name> was chosen twice; it is read once`. A browser gives no other
  identity for a file, and reading every file twice to compare its bytes is not worth it.
- **The order (AC-113).** Before reading, the worker reads the first piece of each file (decompressed for a
  gzip file, section 64). It frames that piece and takes the first `SendingTime` (52) of a valid message
  that has one. Files are ordered by that time. A file with no time in its first piece comes after the
  files that have one. Ties, and files without a time, are ordered by name, with runs of digits compared as
  numbers (`app.log.2` before `app.log.10`). The worker posts the order it chose with `ready`.
- **Read as one (AC-115).** The files are joined byte for byte, in that order, with nothing added between
  them. The piece reader of section 53 is given the pieces of the first file, then those of the next, and
  so on, without being ended between files. A message cut at the end of one file and finished at the start
  of the next is therefore one message. A line cut at the end of the last file is malformed, as today.
  The step 1 equivalence becomes: for any split of a log into files, the candidates are those of the whole
  log, apart from their places. This is the hidden test of AC-116.
- **The limit** (section 53) counts the whole set: 500,000 messages and 1,073,741,824 bytes, read bytes
  after decompression. The refusal names the figures so far, as today.
- **Places (AC-117).** A message belongs to the file its first byte is in. Its line is counted in that file.
  When the file before did not end with a line break, a message on the file's first line still has line 1
  of its own file. A malformed message of a file is placed as `<file>, line L, column C`. With one file the
  place stays `line L, column C`, so a single file reads exactly as in step 1.
- **Reading a message again.** The core record keeps its file and its offset in that file. A message that
  runs over a file boundary is read again from both files, in two slices.

## 63. The files on the page (AC-113, AC-114, AC-117)

- **The list.** `#file-line` becomes `#files`: one row per file in the order read, with its name, its size,
  its messages and the first and last `SendingTime` found in it (`-` when there is none). With one file the
  row reads as the file line of step 1 does today.
- **Changing the order (AC-114).** Each row has `Earlier` and `Later` buttons (the first row has no
  `Earlier`, the last no `Later`). Pressing one posts `{ type: 'order', order }`, the file indexes in their
  new order. The worker reads the set again in that order, with progress and Cancel as for an open. The
  view starts over, as for a new file. Session rules are dropped, and `#file-note` says
  `Session rules were cleared because the order of the files changed`.
- **Which file a message came from (AC-117).** With more than one file, each card names its file and line
  under its title (`session.2.log, line 18,204`). With one file nothing is added, so step 1 pages and
  pastes do not change.
- **The file filter (AC-117).** With more than one file there is a filter `File` with one choice per file,
  in the order read. It narrows like the other filters (US-009) and combines with them.

## 64. Gzip (AC-118)

- **Recognised** by its first two bytes (1F 8B), whatever the file is called. A capture is still refused
  with the words of step 1.
- **Decompressed in the worker** with the browser's own `DecompressionStream('gzip')`; no library is added.
  The decompressed bytes go into the piece reader as any file's bytes do, and count towards the limit as they
  arrive, so a small file that expands past 1 GiB is refused while it expands.
- **Reading a message again.** A gzip stream cannot be read from the middle. While a gzip file is read, its
  decompressed bytes are also collected, piece by piece, into a `Blob`, and messages of that file are read
  again from the Blob by offset. A browser may keep a large Blob on disk, not in memory. This is measured
  at acceptance with a gzip file of 500,000 messages.
- **A damaged gzip file** (a decompression error, at any point of the file) stops the reading. The page
  shows `<name> is damaged and cannot be read` and a button `Read the other files`, when there are any.
  Pressing it opens the set again without that file. Nothing of the set is shown before that.

## 65. Messages between page and worker (changes)

| Message | Change |
|---|---|
| `open { files }` | takes several files |
| `order { order }` | new: read the set again in this order |
| `ready` | gains `files: [{ name, bytes, messages, first, last }]` in the order read, and `duplicates: [name]` |
| `refused` | gains `damaged: true` and `others: n` for a damaged gzip file |
| `progress` | `bytesRead` and `bytesTotal` cover the set; the step says which file: `Reading session.2.log` |

## 66. Tickets for step 2

| Ticket | What | Depends on |
|---|---|---|
| FXL-67 | The worker reads a set of files as one log: order, joining, duplicates, limit, places, reading again over a boundary (section 62); `ready` with the file list | |
| FXL-68 | Gzip: recognised, decompressed, kept in a Blob for reading again, damaged files refused (section 64) | FXL-67 |
| FXL-69 | The page: several files, the file list with its order buttons, the file filter, the file on each card, the damaged-file button (sections 63 and 65) | FXL-68 |

Hidden tests: generated logs split at generated byte cuts into two to five files, in every order, must give
the results of the whole log (AC-116); gzip files made with Node's `zlib` from the same logs, including
damaged ones; the page parts with the stand-in worker of FXL-65.

## 67. Decisions the PRD left open in step 2

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | What makes two files "the same" (AC-119) | Name, size and `lastModified` | All a browser gives; reading both to compare bytes doubles the work for a rare case |
| 2 | Where the "first time" of a file comes from (AC-113) | The first `SendingTime` in its first piece | Cheap, and a rotated log's first piece always has messages; the technician can reorder |
| 3 | Is anything put between two files | No: they are joined byte for byte | That is what makes a message cut by a rotation one message (AC-115) |
| 4 | Session rules when the order changes | Dropped, with a note | A rule names a pair of sessions found in one order; keeping it across a new order needs a matching rule nobody asked for |
| 5 | Show the file on every card | Only with more than one file | One file then reads exactly as in step 1, and its tests stay |
| 6 | How a gzip file is read again | Its decompressed bytes kept in a `Blob` | A gzip stream has no random access; decompressing from the start for every page would take seconds at the limit |
| 7 | A damaged gzip file | Stop, name it, offer to read the others | AC-118 says the others are read "when the technician confirms" |

## 68. Search (AC-120)

Sections 68 to 72 (step 3, US-022) were written on 2026-12-05 and approved in advance by Ubay Gonzalez on
2026-12-05 ("preapproved, I dont want it stopped").

The search lives in `src/filters.js` (a search is a filter), which `present.js` already imports;
`filework.js` reaches it through `present.js`, the one module it may import for the view. It adds two exports, with no DOM and no file access:

- **`parseQuery(text)`** trims the text and returns null for an empty one. Otherwise, the first form that
  fits:
  - `#` followed by digits only: `{ kind: 'number', number }`, the message with that number.
  - digits, `=`, then at least one character: `{ kind: 'field', tag, value }`, a message with a field of that
    tag whose value is exactly that text, case included, wherever the field is (groups included).
  - anything else: `{ kind: 'text', text }`, a message whose text holds it, with ASCII letters compared
    without case.
  The box takes at most 200 characters (`maxlength`).
- **The text of a message** is the message as written in the log, from its first byte to its last, with
  every SOH byte, every `^A` and every `<SOH>` read as `|`. So `35=D|55=VOD` finds a message whatever its
  delimiter, and a `field` query is a text match of `|tag=value|` against `|` + that text + `|`; a value that holds `|`
  therefore matches adjacent fields, exactly.
- **`matches(query, text, number)`** answers for one message. Only valid messages are searched: while a search
  is set, malformed messages are not shown, as for every filter (AC-054, FXL-70).
- **A filter like the others.** The view gains `search` (the text as typed). Like every key added in step 3
  (`search`, `sessionPage`, `tradePage`, `orderSort`, `orderFind`), it is absent from the view until set, so
  the first view stays as it is. `prepareView` keeps only
  the messages that match, after the other filters, and the result narrows the timeline, the cards, the order
  list, the trading summary and the counts exactly as a filter does (AC-053, AC-060, AC-061: a new search goes
  back to page 1). `Clear filters` clears the search too.
- **The paste path** searches the text of each candidate (`start` to `end` of the pasted text). The pasted text reaches the view as an argument: `render(result, view, handlers, pasteText)`
  passes it to `present(result, view, pasteText)`, and `main.js` keeps the text of the log shown (as FXL-71 built
  it).
- **The file path.** The worker keeps no message text (section 55), so a search reads the log again, a piece
  at a time, from the files or the gzip Blobs (section 64), and tests each valid message in its own bytes,
  with `bytes: true` (section 54) and the query encoded as UTF-8. A `number` query reads nothing. The numbers
  that match are kept for the latest query only, so paging or another filter with the same search reads
  nothing again. While it reads, the worker posts `progress { step: 'Searching', ... }` and the page shows it
  in the progress line without a Cancel button. A newer `view` with another search ends the older search
  between two pieces; only the latest is answered (section 57).

## 69. The search box on the page (AC-120)

The search box is part of the page itself, not drawn by `render`: in `index.html`, just before `#summary`, a
`form#search-form` holds a label `Search`, an input `#search` (type `search`, `maxlength` 200, placeholder
`text, tag=value or #number`) and a button `#find` with the text `Find`. Submitting the form (Enter or `Find`)
sets the search; an empty box removes it. `Clear filters` and a new log remove the search and empty the box.
The box is disabled while no log is shown. With a search set, the summary strip says `N of M messages` as
for any filter, and `No messages match the current filters.` when none does.

## 70. Lists a page at a time (AC-121)

- **Sessions.** The sessions panel shows 200 rows at a time, with a page line above its table in the form of
  AC-058 (`Sessions 1 to 200 of 1,250`) and the four buttons. The view gains `sessionPage`. The session
  notes and rules under the table stay whole.
- **Trading summary.** The same for its rows: `Symbols 1 to 200 of 640`, view `tradePage`. A change of the
  filters, the search or the selected order goes back to the first page of the summary (AC-061).
- **Orders** are already shown 200 at a time (step 1); nothing changes but section 71.
- **Findings.** The page has no list of findings: findings are on the cards, which are paged, and the filter
  `Only messages with findings` (US-013) narrows the pages to them. Nothing is added (decision 1 of
  section 73).
- With 200 rows or fewer, no page line is shown and the panel is as today. Each pager is the element of
  AC-058 with the class `pager` plus `session-pager` or `trade-pager`; changing its page does not change the
  page of the messages.

## 71. Sorting and finding orders (AC-122)

In `index.html`, after the search form and before `#summary`, a `div#order-tools` (not drawn by `render`; disabled
while no log is shown, and hidden when the log has no orders) holds:

- a select `Sort orders by` (`#order-sort`) with `First message` (today's order, the default), `Last message`
  (by the number of the order's last message, the highest first), and `State` (by the state text shown in the
  list, A to Z, then by first message);
- an input `#order-find` (`maxlength` 100, placeholder `ClOrdID, OrderID or ExecID`) that keeps the orders
  with an id that contains its text, case included, among the ids shown in the order's caption.

The view gains `orderSort` (`first`, `last` or `state`) and `orderFind`; `#order-find` applies as it is
typed. Under `State` an empty state text comes first. Both go back to the first page of the order list and do not change
the messages shown or the selected order. The list's page line counts the orders listed
(`Orders 1 to 200 of 1,204 shown` when `orderFind` or a filter narrows them).

## 72. Tickets for step 3

| Ticket | What | Depends on |
|---|---|---|
| FXL-71 | `parseQuery` and `matches` in `src/filters.js` and the search as a filter in `present` on the paste path; the box on the page (sections 68 and 69, paste) | |
| FXL-72 | The search on the file path: reading again, the cached numbers, progress, a newer search ending an older one (section 68, file) | FXL-71 |
| FXL-73 | Sessions and trading summary a page at a time (section 70) | FXL-72 |
| FXL-74 | Sorting and finding orders (section 71) | FXL-73 |

AC-123 (60 seconds to the first page, 2 seconds to redraw) is measured by the reviewer at acceptance of
step 3 with the 500,000-message log of section 59, in headless Chromium: a page change, a filter, a search of
each kind, an order picked.

## 73. Decisions the PRD left open in step 3

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | What "the findings" of AC-121 is | The paged cards with the findings filter; no new list | There is no list of findings on the page; adding one is a feature AC-121 does not ask for |
| 2 | How a message number is written in the box | `#` and the number | A plain number is also text (a price, a quantity); the `#` keeps both |
| 3 | Case | Text without case for ASCII letters; `tag=value` exact | Values are case-sensitive in FIX; a technician typing text usually is not |
| 4 | Delimiters in a query | `|` stands for the message's delimiter, whatever it is | One query works on every log the page reads |
| 5 | Malformed messages and search | Not shown while a search is set | A search is a filter, and every filter hides them (AC-054) |
| 6 | Search on the file path | Read the log again for each new search; keep the latest result | Keeping the text of 500,000 messages is the memory step 1 removed; at 95.9 MB a read is well under 2 s |
| 7 | Sort by last message | Highest last message first | The orders active most recently are the ones asked about |

## 74. Texts in two languages (AC-157, AC-158, AC-160 to AC-162)

Every text a person reads comes from one of two sets of texts with the same entries.

- `src/i18n/en.js` and `src/i18n/es.js` each export one frozen object: an entry name such as
  `validate.required` and its text, `{label} is required in {name} and is missing`. Plain strings only.
  Names are `<module>.<what>`. A text with a singular and a plural has two entries, `.one` and `.other`,
  each a whole phrase.
- `src/i18n/index.js` holds the language of the page as module state and exports:
  `LANGUAGES` (`['en', 'es']`); `setLanguage(code)` (a code not in `LANGUAGES` means English);
  `language()`; `t(name, values)`; `tn(name, count, values)`, which is `t` of `name.one` when the count is
  1 and of `name.other` otherwise, with `count` among the values; and `chooseLanguage(hash, preferred)`.
- `t` finds the entry with `Object.hasOwn` and fills `{word}` places in one pass, so a value that itself
  holds `{x}` is never filled again. An entry that does not exist, or a place with no value, throws: a
  missing text is a failed test and never a blank (AC-162).
- `chooseLanguage`: a hash that is exactly `#lang=en` or `#lang=es` decides. Otherwise the first entry of
  the browser's preferred languages does: `es` or `es-…` gives Spanish, anything else English (AC-157).
- A module asks for a text when it makes it, never when it is loaded, because the language is set after
  loading. English is the language until one is set, so everything that runs without a page (the logic
  modules under test) gives the English of before (AC-160).

What is not in the sets: FIX field, message type and value names and everything under `src/dictionary/`;
the name FIX Lens; the names of timeline events (`SequenceGap`, `HeartbeatLate`, `Fill`, …), which the code
compares and which are written like FIX names; ids, classes, rule ids and the `type` and `step` values of the
messages between page and worker; the words the order-history reader recognises in its input; `KB` and `MB`.
Counts and sizes are written with `en-US` grouping in both languages (AC-161): FIX prices use the decimal
point, and one way of writing figures on a page that shows both avoids misreading `1.204`.

Where the code compared or rewrote a finished text, it now keeps the parts: a framing error keeps its problem
and position and its text is made once (no ` at position N` rewritten afterwards); `unknown value` and
`not answered` are told by the record, not by the words; a progress `step` stays the value it was and the
page turns it into text. A text made in one language is never compared in the other: changing the language
makes the results again (section 75).

The Spanish is written by the reviewer and checked against the English by a model from another laboratory
(AC-163); the check and what it changed are filed in `validation/`.

The import rules of the product's tests name which modules a module may import. `./i18n/index.js` is added
to them, and `src/readers/delimited.js`, which imported nothing, may import it too (permission of
Ubay Gonzalez, 2026-12-07, "yes", in answer to the request for these two edits of
`test/static-checks.test.js`).

## 75. The language on the page (AC-157, AC-159, AC-169)

- `index.html` keeps its English text. An element whose text, placeholder or `aria-label` is read by a person
  names its entry in `data-i18n`, `data-i18n-placeholder` or `data-i18n-aria-label`. The two `h2` headings
  are set by `main.js`. The title and the `h1` are the product name.
- The masthead gains `nav#language` with two links, `English` (`#lang=en`) and `Español` (`#lang=es`),
  each in its own language whatever the page's. The current one has `aria-current="true"`.
- After `main`, `footer#about` holds three sentences: nothing leaves the browser; the FIX dictionary is from
  the FIX Trading Community's Orchestra files under the Apache License 2.0; FIX Lens is not affiliated with
  the FIX Trading Community.
- At the start `main.js` sets the language from `chooseLanguage(location.hash, navigator.languages)`, sets
  `<html lang>` and fills every named element. Attributes are set through properties (`ariaLabel`,
  `ariaCurrent`), since `setAttribute` stays forbidden (section 9).
- On `hashchange`, when the language differs: it is set, the page is labelled again, and what showed the
  log is done again with a new view: a pasted log is decoded again from the text that was decoded; opened
  files are opened again in a new worker. With no log shown nothing else happens.
- The worker learns the language from the `open` message, which carries `language` when it is not English;
  the worker's address and constructor stay as section 57 fixes them.
- Nothing is stored: the language lives in the address and in memory only.

## 76. The release folder (AC-164, AC-165, AC-169)

`node tools/build-release.mjs <new folder>` makes the folder that is uploaded. It uses Node's standard library
only and reads nothing but the repository, so the same commit gives the same bytes. It refuses a folder that
exists. It exports `buildRelease(out)` and `HEADERS`, and writes:

| File | What |
|---|---|
| `styles.css`, every file under `src/` | copied byte for byte (the modules, the worker, the two sets of texts, the dictionary with its `LICENSE` and `SOURCE.md`) |
| `index.html` | the repository's page with `integrity="sha384-..."` added to the stylesheet link and to the module script tag, and nothing else changed |
| `404.html` | a fixed page that says `Not found.`, so that an address that is not a file answers 404 and not the page |
| `_headers` | one rule, `/*`, with the headers below, in the form Cloudflare Pages reads |
| `SHA256SUMS` | one line `<sha256>  <path>` for every other file, sorted by path, in the form `sha256sum -c` reads |

Nothing else is in it: no test, no tool, no `node_modules`, no package file.

The headers, on every answer:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | every feature the browsers name, each with `()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Embedder-Policy` | `require-corp` |
| `Cross-Origin-Resource-Policy` | `same-origin` |

The page keeps its own `<meta>` policy (section 8); a browser applies both, so the header can only tighten it.
The header is what stops framing: `frame-ancestors` has no effect in a `<meta>`.

What the hashes do and do not do. The `integrity` values make the browser refuse a stylesheet or an entry
module that differs from the one the page names. They do not cover the modules the entry imports or the
worker, and they cannot protect against someone who can change `index.html` itself. The protection against a
changed upload is `SHA256SUMS`: it is published with the release tag, and anyone can fetch the files of the
site and compare. The owner compares staging and production with it (AC-168).

The footer of AC-169 is page text (section 75). The licence it names is in the release at
`src/dictionary/LICENSE`.

## 77. The security gate and the upload (AC-166 to AC-168, AC-170)

No code. The gate is run by the reviewer on a release folder made from a tagged commit, as section 4 of
`drafts/public-page-draft.md` sets out: five model reviews from four laboratories, each blind to the others,
and the scanners. What is added here is what each one is given and how the results are joined.

- **Given to every reviewer:** the tagged source, the release folder, this section and section 76, the threat
  list of the plan (section 3), and nothing about the other reviewers. Read-only.
- **Asked of every reviewer:** findings in one form: a title, the file and line, the way to reproduce it, the
  harm, a severity (critical, high, medium, low, note) with its reason, and a fix. A finding with no way to
  reproduce it is a question, not a finding.
- **Joined by the reviewer:** every finding is reproduced or refuted with evidence before it counts. Findings
  from two sources about one fault are one finding with two sources. Nothing is dropped without a written
  reason.
- **The run of hostile logs:** 10,000 generated logs in each language against the served release in headless
  Chromium: markup and script in every field, file name and JSON value, oversized and nested input, damaged
  gzip, text built to make a pattern slow. It watches for a script that runs, an element the page did not
  make, a request beyond the page's own files, storage, and a tab that stops answering.
- **Staging:** the owner uploads the folder to a Cloudflare Pages address that only his login opens. The
  scans that send requests (ZAP, testssl.sh, the header check, the hostile logs, AC-166) run there.
- **The report:** `validation/public-release-<tag>.md`, with every finding, its sources, verdict, fix and the
  two re-checks of each fix, and the `SHA256SUMS` of the release it is about.
- **Production:** after the owner approves the report in writing he uploads the same folder a second time.
  The reviewer then fetches every file of the public address and compares it with `SHA256SUMS`.
- **Afterwards:** a weekly job runs `npm audit` and osv-scanner on the repository and reports the result.
  The page itself has no third-party code at run time; the scan is about the tools that test and build it.

## 78. Tickets for the public page

| Ticket | What | Depends on |
|---|---|---|
| FXL-76 | `src/i18n`: the two sets of texts and `t`, `tn`, `setLanguage`, `chooseLanguage` (section 74); the two permitted test edits | FXL-74 |
| FXL-77 | The logic modules take their texts from the sets: framing, decoding, validation, groups, sessions, timeline, order checks, the two readers (section 74) | FXL-76 |
| FXL-78 | The presentation, paging, drawing and file work take their texts from the sets; the worker sets the language from `open` (sections 74 and 75) | FXL-77 |
| FXL-79 | The page: named elements, the switch, the footer, the language from the address, changing it with a log shown (section 75) | FXL-78 |
| FXL-80 | `tools/build-release.mjs` (section 76) | FXL-79 |

The gate of section 77 follows FXL-80 and has no ticket.

## 79. Decisions the PRD left open for the public page

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | How figures are written in Spanish | As in English | One page shows counts and FIX prices; two conventions invite misreading |
| 2 | Timeline event names | Not translated | They are identifiers the code compares, written like FIX names |
| 3 | Changing language with a log shown | The log is read again, the view starts new | Texts are made with the results; keeping filters across two languages would compare texts of different languages |
| 4 | How the worker learns the language | In the `open` message | The worker's constructor is fixed by the page's source checks |
| 5 | Subresource Integrity | On the stylesheet and the entry module; `SHA256SUMS` for the rest | Browsers do not check imported modules or workers against a hash |
| 6 | An address that is not a file | 404 | Without `404.html` Cloudflare Pages answers every address with the page |

## 80. Text of the log made fit to show (AC-171 to AC-175)

Everything the page shows that came from the input (a field's value or tag, a party, an id, a time, a file
name, a text built from them) passes one function before it reaches the page: `shownText(value)`, exported
by `src/i18n/index.js`. It lives there because every module may already import that file (section 74) and
because its one text, `shown.cut`, is in the catalogue.

`shownText` does two things, in this order:

1. **Cut.** A text longer than 1,000 characters (UTF-16 code units, the text's `length`) is cut to its first
   1,000. The length reported is that of the text as given, written as in AC-161.
2. **Codes.** In what is kept, each character of the list below becomes `U+` and four upper-case
   hexadecimal digits.

| Characters | Why |
|---|---|
| U+202A to U+202E, U+2066 to U+2069, U+200E, U+200F, U+061C | They change the direction of the text around them: `ok<U+202E>gnp.log` reads as `okgol.png` |
| U+0000 to U+0008, U+000B, U+000C, U+000E to U+001F, U+007F, U+0080 to U+009F | Controls: not visible, some change the line. Tab, line feed and carriage return are kept, the page handles them |
| U+2028, U+2029 | Line and paragraph separators that do not look like a line end in the log |
| U+FEFF | Not visible |
| U+D800 to U+DFFF without its pair | Not a character; shown as a box or nothing |

The result of a cut text is `t('shown.cut', { start, count })`: `<first 1,000 characters>… (30,000
characters in all)`.

The order matters. Cutting first means the 1,000 are counted in the log's own characters, so the length
shown is the length a technician would find in the file, and a text of 1,000 control characters is not cut
because its codes are long. A pair that the cut splits shows as the code of its first half.

**Where it is called.**

- **At the sink, in `src/render.js`.** The one helper that puts a text into an element, and the one text
  node the drawing makes (a field's tag), call `shownText`. So nothing that `present` gives can reach the
  page without it, including what later tickets add, and `present` itself stays as it is: its values are
  the log's, filters and picks compare the values themselves, and the worker's answers are not changed.
  The cut is therefore applied to the whole text of an element. A line made of two values (`sender →
  target`) is cut as one text, which is what bounds the layout: no element gets more than 1,000 characters
  and the note.
- **By value, for file names**, in `src/main.js` and `src/filework.js`: the name goes through `shownText`
  before it is placed in a text of the catalogue (`{name}, {size}, {messages}`, `{name} is not a text
  file.`), so that a long name cannot push the rest of that text out of the cut. The `file` property of the
  worker's answers keeps the name as given, because the page compares it with the files it holds.

Texts of the catalogue pass through `shownText` unchanged: none holds a character of the list and none is
1,000 characters long.

**Second layer.** `styles.css` gives `unicode-bidi: isolate` to the places that hold text of the log
(`#file-label`, `#files span`, `#progress-text`, `.event span`, `.card-head span`, `.order-story strong`,
`.order-story span`, `.session-version`, `.pair-text`). The codes are the protection; the isolation is for
a direction character a later Unicode version adds, which then cannot reorder the page's own words next to
it. Table cells and list items are isolated by the browser already.

**What is not covered.** Invisible characters outside the list (U+200B zero-width space, U+00AD soft
hyphen, U+2060 word joiner, the tag characters) are shown as they are: they do not change direction and the
decision's list does not name them. Look-alike letters of other scripts are text.

## 81. What a card, a page of cards, a filter list and the sessions panel draw at most (AC-176 to AC-179, AC-188 to AC-191)

The limits are in `src/present.js`, because what `present` gives is what crosses from the worker to the
page: a message of 600,000 fields gave 108 MB of data for one card.

| What | Limit | What is said |
|---|---|---|
| Fields of one card | 2,000 | `moreFields`: `514 more fields are not shown.` in `p.more-fields` after the table |
| Findings of one card | 2,000 | `moreFindings`: `99 more findings are not shown.` in `p.more-findings` after the list |
| Field rows of all the cards of one page | 10,000 | the same line on the cards that are cut or left without rows |
| Findings of all the cards of one page | 10,000 | the same line for findings |
| Values of one filter list (and of the list of files) | 500 | `more`: `The first 500 of 1,204 values are listed.` in `span.filter-more` in the list's label |

`analyse` is not changed: the message is read, checked and counted whole, its findings count in the summary,
and an order whose terms come after the 2,000th field is still an order.

**A page of cards.** The limit of one card did not bound a page: 200 messages of 2,000 fields are 400,000
rows (Chromium: drawn after 18.7 s, 6.3 GB, the next click fails). `present` now carries one budget
through the cards of a call, `{ fields: 10_000, findings: 10_000 }`: each card takes the smallest of its
own limit, its message's count and what is left. Cards are filled in order, so the first cards of a page
are whole and the later ones show their head and the line with the count; nothing is spread evenly,
because a reader starts at the top and the count on each card says what is missing. Every call starts
with a new budget, so each page of cards has its own. The rows of a delimited text go through the same
`cardOf` and share it (2,000 columns by 5,000 rows drew 400,000 rows before).

**The sessions panel.** `sessionsOf` gave the notes of every session and the rules of every pair with each
page of 200 rows: 500,000 notes and 250,000 rules for a log of 500,000 sessions, posted by the worker and
drawn on every page change (the page stopped for 29 s). Now the notes are those of the sessions of the
shown page and the rules those of the pairs these sessions belong to. This changes a statement of
section 70, which said the notes and rules stay whole under the paged table: they are now paged with it.
A note or rule of another page is seen on that page.

A value that is not among the first 500 cannot be chosen from the list. The search box (section 68) finds
it.

**Lists that are kept.** `src/render.js` keeps each filter list it made, by key: the `label.filter`, its
`select` and its entries, with the label, the text of `All`, the note and the values it was made from. A
draw compares what `present` gives now with the kept one, by content, and when they are equal puts the kept
element into the new panel and sets only `selectedIndex` and `disabled`. The comparison costs at most 500
string comparisons a list. It has to be by content: on the file path every answer of the worker is a copy.
A kept list holds a reference to the handlers of the latest draw. When the values, the note or the language
change the list is made anew.

## 82. Lists that grew with the square (AC-180 to AC-182, AC-192 to AC-194)

**Reports of one execution.** `duplicates` in `src/orderbook.js` gave each report the list of the others:
n lists of n-1 numbers. Now, when an execution is in more than 20 other messages, all its reports get one
list, the numbers of every report of it in log order, their own included. `present` leaves the report's own
number out when it names the first 20 and counts `length - 1` others. With 20 others or fewer nothing
changes, so every existing test of the lists holds. The threshold is the number the card names: below it
the whole list is shown and the copies are small. The ticket does not fix this shape: a build may keep the
first 21 numbers and a count instead. What it fixes is the sentence, and that what `analyse` returns for
8,000 reports is at most 2.5 times what it returns for 4,000 (everything reachable counted; before 3.6
times, now 2.0).

| Reports of one ExecID | Before | After |
|---|---|---|
| 10,000 (paste, Node) | analyse 3.7 s, present 1.5 s, 924 MB | analyse 1.1 s, present 0.07 s, 108 MB |
| numbers kept for 6,000 | 35,994,000 | 6,000 |

**Resend requests.** `src/timeline.js` compared each message that can answer (PossDup, GapFill) with every
open request of its stream. The first fix matched through a tree over the requests and gave each request
the list of its answers; requests with different ranges that all hold the same answers still cost one
step for each request and answer (40,000 messages of that shape crashed the tab after 157 s). Now an
answer is only recorded while the log is read, and the answers of a stream are kept once, as two sets of
merged runs of numbers (resent, gap-filled). When the timeline is finished each stream is walked
backwards: an answer is added to the runs when it is passed, and a request, when it is reached, reads the
part of the runs inside its range (a binary search for where its range begins, then the runs up to its
end). So a request sees exactly the answers that came after it, and the cost is the answers once plus,
for each request, the runs its reading holds. Each event gets its own `resend` object.

The meaning is unchanged but for the GapFill rule below. It was checked by running the old and the new
matching on 12,000 generated scenarios with the GapFill rule made equal: no difference.

What is left: a request whose reading itself has many runs (thousands of separate numbers answered inside
its range) keeps that many runs, because the reading names them. A log made of many such requests is
bounded by the limits of the file (500,000 messages).

**A GapFill that starts before the range (AC-192).** A GapFill `34=s|36=n` fills `s` to `n - 1`. It
counted for a request only when `s` was in the range, so `34=3|36=8` after a request for 5 to 7 counted
for nothing and the request read as not answered, which is wrong: 5 to 7 were filled. It now counts for
the intersection of `s` to `n - 1` with the range. Two tests pinned the old answer (one in the
repository, one hidden) and are corrected.

**Fills of one order (AC-193, AC-194).** `src/orderbook.js` built, for every report, the list of the
reports its totals come from, and a finding kept all of them in `from`: n reports made n lists of up to n
numbers, and the sentence was made from the whole list although it names ten. 40,000 fills with a wrong
AvgPx crashed the tab; 160,000 with the right one took 118 s. Now the walk of an order keeps running
totals, the first ten numbers and a count; the list and the sentence are made only when a finding is
written, and `from` holds the numbers the sentence names (ten at most). The sentence is the same in every
case. Four repository tests and one hidden test that expected every number in `from` are changed to the
ten.

**How growth is tested.** No test measures time. Two counts are compared for a log of N and of 2 N
messages, each with the bound 2.5: everything reachable from the result of `analyse` (`held`), and steps
of array work while `analyse` runs (`steps`: values pushed, steps of array iterators, and the length of
the array for each call of a walking method, counted by replacing the methods of `Array.prototype` for
the time of the call). `held` sees lists that are kept; `steps` sees lists that are built and thrown
away, which is what the requests for different ranges did (kept 2.00 times before and after; steps 3.79
times before, 2.00 after). `steps` does not see work done in indexed loops, so a pass is not proof; the
ticket says so.

| Shape, N and 2 N | Before: steps, held | After: steps, held |
|---|---|---|
| requests for different ranges, 4,000 and 8,000 | 3.79, 2.00 | 2.00, 2.00 |
| fills with a wrong AvgPx, 2,000 and 4,000 | 3.13, 3.05 | 2.00, 2.01 |
| fills with the right AvgPx, 4,000 and 8,000 | 3.44, 2.00 | 2.00, 2.00 |

## 83. Reading files (AC-183 to AC-186, AC-195, AC-196)

**The longest line.** `createPieceReader` (`src/pieces.js`) keeps the bytes since the last line end until
the next one, and joins them into one string. Without a line end it keeps the whole file, and at about
512 MiB the engine refuses the string. The reader now counts the bytes since the last LF or CR across the
pieces and refuses at 268,435,457 (256 MiB and one byte) with `pieces.lineTooLong`, through the same path as the refusal of a log
that is too large; the file work stops reading. Only a piece that can take the line past the limit is
looked at byte by byte.

Why 256 MiB. A log whose messages follow each other with no line end at all is one line to the reader. A
first limit of 16 MiB refused such logs (200,000 messages, 26.7 MB, read before). With 256 MiB that file is
read (Chromium: 5.5 s), and so is one of 450,000 messages and 255 MB (27 s). The longest string the reader
then makes is the line and at most 4 MiB and 16 KB of the lines before it, about 260 MiB, under the
shortest engine limit for one string (V8: 536,870,888 characters). A line at the limit costs memory: the
bytes kept, the pieces of text and the joined string, about 0.9 GB at the peak for a line of 256 MiB, and
about 2 GB for 255 MB of messages with no line end (their fields are made before the count of messages is
checked). Before this section the same files were read with the same cost, up to the string limit.

**Unexpected errors.** The file work throws four errors of its own, with texts of the catalogue; they are
now of a class of their own, and only their text is posted. Any other error is posted as
`filework.unexpected`. The page shows `main.unexpected` where it showed an error's message (the worker's
error event, a post that throws, a worker that cannot start). The engine's message is not shown anywhere;
it is still in the browser's console, where the browser puts it.

**gzip members.** The browser's `DecompressionStream` reads one member, fails on a byte after it, gives no
position, and on failure drops output not yet read. The file work therefore feeds it so that no write
crosses a place where a member can begin (`1F 8B`). If the stream fails on a write that begins at such a
place, is not the first of its member, and is preceded by four bytes that equal the number of bytes the
member gave (a member ends with its size), the member ended there with all its output read, and a new
stream reads on from that write. Every other failure is damage. The size check is what tells a member that
ended from a member that was cut: without it a truncated member followed by a whole one was accepted with
part of its content missing.

Checked in Chromium on the built pages: one to 400 members, an empty member, a message across two members,
two members of 460 KB each, and nine kinds of damage.

In Node, whose stream reads members itself, the same code gives the same results except one: a first member
with a wrong check followed by a whole member is read (Node reports the error late). Browsers refuse it.
The tests use a stand-in that behaves as the browsers do.

**The note.** `decodePaste` in `src/main.js` always clears the note and the offer to read the other files.

**Counting that stops (AC-195).** The limit on messages was checked after `splitMessages` had made every
candidate of the text in hand: a piece of 4 MiB of tiny messages on one line, or a paste of 50 MiB, was
split whole (millions of small strings) and then refused. `splitMessages(text, most)` now stops at `most`
candidates; the piece reader asks for what the limit still allows and one, the paste for 10,001. The
refusal therefore says the limit and one, not the number in the log: the number is how far the count
went, and the text (`{messages} message candidates`) stays true as "at least". Seven pinned counts in
tests change for it (four in the repository, one hidden pin of two lines). The alternative, counting to
the end without keeping the candidates, keeps the numbers but costs the time (16.2 s against 9.6 s for
the reviewer's file) and cannot be told from outside. A gzip file of 500 MiB of tiny messages in one line
crashed the tab; it is now refused.

For a paste, `checkLimits` no longer makes a UTF-8 copy of the text to count its bytes, and the FIX
reader splits an accepted text once. A paste above the byte limit is still split up to 10,001 candidates
before it is refused, because the one text of the refusal (`limits.tooLarge`) names both numbers. A
refusal on bytes before any splitting needs a text that names only the bytes; that is proposed to the
owner, not done.

**The starts of many gzip files (AC-196).** To order several files the file work reads the start of each;
for a gzip file it expands the first 4 MiB and keeps them until the file is read. 1,000 small gzip files
kept 4 GiB before any limit was looked at. The kept bytes now count towards the byte limit of the log as
they are made, and the work stops with the refusal of a log that is too large when they pass it (at the
257th file with the limit of 1 GiB). The count has to sit where a file is first looked at: the engine's
stream expands all of a small file as soon as it is fed, so opening every file first (to see that none
is a picture) already held the 4 GiB inside the streams. Each gzip file is therefore expanded to its
4 MiB and counted before the next file is opened, and the open streams are closed on the refusal. `createFileWork` takes the limits as an option so that a test can
show this with 20 MiB.

## 84. The page's own policy, the worker, the list of files (AC-187, AC-197 to AC-200)

The `<meta>` policy of `index.html` becomes `default-src 'self'; connect-src 'none'; object-src 'none';
base-uri 'none'; form-action 'none'`. `default-src 'self'` already limited plugins to the page's own files;
`base-uri` has no fallback to `default-src`, so it was not limited at all when the page is served without
the headers. `cspValue` of `tools/audit-source.mjs` is the same text.

The header tests (G10) are not changed. `test/build-release.test.js` compares the whole table with a
written copy, and a changed value fails it. The mutation tool reported 28 of 28 changes to the table as not
caught because, with coverage per test, it runs a change only against the tests that executed its line, and
the table is executed once, by the first test that loads the builder. That is how the tool chooses tests,
not a gap in them.

**No referrer (AC-199).** `index.html` gets `<meta name="referrer" content="no-referrer">` after the
charset line, for a copy of the page served without the release's headers.

**The life of the worker (AC-197, AC-198).** A module worker is fetched when it is constructed: its file
and the 29 modules it imports. The page constructed it when the first file was opened and again at every
change of language with a file shown. With `cache-control: public, max-age=0, must-revalidate`, which is
what a static host such as GitHub Pages sends, each of those moments is 30 conditional requests to the
server: the server learns when a file was opened, though nothing of the file. Now the worker is
constructed when the page is loaded, so its requests are part of the page load; a change of language
with a file shown sends the same worker a new `open` with the language (the file work already takes the
language with `open`); and the lazy start stays only as the retry for a worker that could not be started
at load.

`Close file` kept the worker, and with it the whole file in memory (a closed file of 308 MB stayed
there). It now ends the worker and starts a new one at once. Cancel, a second file during a read and a
change of language during a read ended the worker already; they too start the new one at once, not at
the next open. This changes a statement of section 57 (the worker is kept until Cancel).

What is not contained: after `Close file` or `Cancel` the new worker is fetched at that moment (30
requests with `must-revalidate`, none with a cache that may be used), so a server can still see that a
file was closed or a read was cancelled; a second language change during a read likewise. Avoiding that
would need a worker that can drop its file on request (`Close`) and stop a read without being ended
(`Cancel`), which is a larger change to `src/filework.js`.

**The list of files (AC-200).** `tools/build-release.mjs` copied every file found under `src`. It now
exports `SOURCE_FILES`, the 34 paths, publishes exactly those, and throws before writing anything when a
file under `src` is not on the list (`Not in the list of source files: ...`) or a listed file is missing
(`Listed source file is missing: ...`). A new source file therefore needs a line in the list; the build
says so. The hidden `acc-release` compared the release with what it found under `src` and so agreed with
a stray file; its list is now written too.

## 85. Five small wrong answers (AC-201 to AC-205)

| | What was wrong | Now |
|---|---|---|
| AC-201 | Any message with ClOrdID and OrigClOrdID linked them: a BusinessMessageReject or News naming two orders made them one order | `src/facts.js`: only order messages (35=8, D, F, G, 9, H) link; another message keeps the first identifier it has (ClOrdID, then OrigClOrdID, then OrderID) and is shown with that order |
| AC-202 | A report left out of the totals as a repeat of an ExecID still gave the order its state: `Filled` with 1 of 10 done | `src/orderbook.js`: the state comes from the last report that the walk did not leave out |
| AC-203 | With equal CompIDs both ways of a session were counted as one, and its clean end was not seen | `src/sessions.js`: when sender and target CompID are equal the direction is told by the whole sender end, also under the rule that reads the pair by CompID |
| AC-204 | A line end inside a quoted cell of a delimited text ended the row | `src/readers/delimited.js`: lines are joined while a quoted cell is open; a quote never closed joins nothing |
| AC-205 | A file chosen twice was read once and nothing said so | `src/main.js`: the note names the files left out (`main.repeatsLeftOut`), when no other note is showing |

For AC-204 the delimiter is still taken from the first line, and whether a cell is open is worked out
with the same reading of quotes as the splitting of a row (a quote opens a cell only at its start, a
doubled quote is a quote). Joined lines get one line feed between them; empty lines inside a quoted cell
are dropped, because lines are still found by the existing rule that skips empty ones. If the text ends
with a cell open, the held lines are read one by one as before, so a stray quote costs one row, not the
rest of the file.

Not done here: a fill reported after its own cancellation (O3.7). Reading the reports in one pass would
undo AC-042 and AC-043 ("whether that execution stands before or after it in the log") and section 13
("Two passes"), and reopen FL-04. It waits for the owner.

## 86. Tickets for the fix round

| Ticket | What | Depends on |
|---|---|---|
| FXL-81 | `shownText`: codes for hidden characters, the first 1,000 characters; the second layer; every new text of the round (section 80) | FXL-80 |
| FXL-82 | 2,000 fields and findings a card, 10,000 a page of cards, 500 values a filter list, lists kept between draws, notes and rules of the shown sessions (section 81) | FXL-81 |
| FXL-83 | Many reports of one execution kept in linear space, the short sentence; resend requests read from one set of runs; the GapFill rule; fills of one order (section 82) | FXL-82 |
| FXL-84 | The 256 MiB line, counting that stops, catalogue text for unexpected errors, every gzip member, the starts of many gzip files, the note of an earlier file (section 83) | FXL-83 |
| FXL-85 | The page's own policy and referrer, the life of the worker, the list of published files (section 84) | FXL-84 |
| FXL-86 | Five small wrong answers (section 85) | FXL-85 |

The gate of section 77 is run again on the release made after FXL-86.

## 87. Decisions of the fix round

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Where the text is made fit | At the one place where the drawing sets an element's text, and by value for file names | A place nobody can forget; `present` and the filters keep the log's own values |
| 2 | Cut first or codes first | Cut first | The length shown is the length in the file; codes do not use up the 1,000 |
| 3 | A line of two values | Cut as one text | What has to be bounded is the text of one element; the note says the length of the whole |
| 4 | Which module holds `shownText` | `src/i18n/index.js` | Every module may import it already; its text is in the catalogue |
| 5 | All new texts in the first ticket, also the one FXL-86 uses | Yes | The catalogue files and their pinned hashes change once (as in FXL-76) |
| 6 | Where the limits of a card and a list are applied | In `present` | It is what the worker posts; 108 MB for one card before |
| 7 | A limit on the findings of a card | 2,000, with a line | Not in the owner's decisions; without it a card of 600,000 fields still lists 1,199,999 findings. Waits for his word |
| 8 | How lists are compared between draws | By content | The worker's answers are copies; identity would never match |
| 9 | Shape of `also` for many reports | The reference: one shared list of all, own number included, above 20 others. The ticket leaves the shape free and bounds the growth | No copy per report; existing tests of small groups unchanged; a build with the first ones and a count is as good |
| 10 | When requests are matched | After the log is read, walking each stream backwards over one set of merged runs | The answers are kept once; a request reads its part; same results (12,000 scenarios compared) |
| 11 | What a line is | Bytes between LF or CR | It is what the reader keeps in memory; simple to state |
| 12 | Pasted text and the line limit | Not limited | It is already one string; the paste limit of 10 MB is far below 256 MiB |
| 13 | How the next gzip member is found | Writes cut at `1F 8B`, restart on a failure there if the size before it matches | The stream gives no position; the size check keeps a cut member from passing |
| 14 | What an unexpected error says | One sentence of the catalogue | The decision; the engine's text stays in the console |
| 15 | The header tests and the mutation tool (G10) | Nothing changed | The existing test fails on any changed value; the tool's report came from per-test coverage of a table that is executed once |
| 16 | The size of the line limit | 256 MiB | 16 MiB refused logs with no line ends; 256 MiB keeps the longest string at about half of the shortest engine limit |
| 17 | A test of the time of resend matching | None on time; steps of array work are counted for N and 2 N | Time depends on the machine; the count separates the old build (3.79) from the new (2.00) |
| 18 | How a page of cards is bounded | One budget, spent in order | The first cards are whole; each cut card says its count; no card is hidden |
| 19 | Notes and rules of sessions | Those of the shown page | They are about the rows shown; the whole list was 750,000 lines for 500,000 sessions |
| 20 | Count to the end or stop | Stop one past the limit | Counting on costs the time and is not visible; the number in the refusal becomes the limit and one |
| 21 | When the worker is started | With the page; kept over a change of language; ended and started again on Close and Cancel | The worker's requests fall into the page load; a closed file is released |
| 22 | Which files are published | A written list in the builder | A stray file under `src` stops the build |
| 23 | Which messages link identifiers | 35=8, D, F, G, 9, H | The messages whose identifiers describe one order; others only refer to one |
| 24 | A quote never closed in a delimited text | Joins nothing | A stray quote must not swallow the rest of the file |
| 25 | A fill after its own cancellation (O3.7) | Not changed | AC-042, AC-043 and FL-04 say the opposite; the owner decides |
| 26 | A paste above the byte limit | Refused after at most 10,001 candidates, with the existing text | A refusal on bytes alone needs a new text; proposed |

## 88. The second fix round (AC-206 to AC-216)

Approved by Ubay Gonzalez on 2026-12-11 ("Yes, approve", in answer to the question whether he approves the PRD v3.3 additions and design sections 88 to 90 as drafted for tickets FXL-87 to FXL-92).

Each ticket draft is the full specification; this is what each one builds.

**88.1 A paste with too many bytes (FXL-87, AC-206).** `checkLimits` and `framePaste` count the bytes
first and return `{ ok: false, bytes, messages: null, warning }` with the new text
`limits.tooManyBytes`; nothing is split. `readerFor` does not ask any reader to look at a text of more
than 10,485,760 characters. Replaces the last paragraph of "Counting that stops" in section 83 and
decision 26 of section 87.

**88.2 Close and Cancel (FXL-88, AC-207).** The file work takes a message `close`: it answers `closed`
at once, drops the file, and whatever it was doing posts nothing more. A read stops at the next piece,
and gives the worker a turn (`setTimeout` of 0) after 50 ms of work on the messages of a piece so that
it can hear the `close`. The page starts one wait of 1,000 ms with the `close`; `closed` ends the wait
and the worker is kept; at 1,000 ms the worker is ended and a new one started. A file opened while the
worker is busy or its `close` is unanswered ends it at once. Measured on the built release with
`must-revalidate`: requests after the page load for one scripted visit go from 240 to 90. The 30
requests are still made when the worker cannot hear the `close` within a second (the steps after the
read of a large file), and when a second file or a change of language comes during a read. Replaces
decision 21 of section 87 and the sentences of sections 57 and 84 about `Close file` and `Cancel`.

**88.3 Many runs for one resend request (FXL-89, AC-208).** A request whose answers fall into more than
20 separate runs keeps `resend: { begin, end, to, resent: null, gapFilled: null, unanswered: null, runs,
allAnswered }` and the detail `timeline.tooManyRuns` or `timeline.tooManyRunsGaps`. The runs are counted
without being kept. Measured: 10,000 messages of the worst case go from 14 to 20 s and 3.9 GB to 0.4 s
and 140 MB. Replaces the paragraph "What is left" of section 82.

**88.4 A cancel or correction before its fill (FXL-90, AC-209).** The summary's replay (section 13)
answers two more questions: which trade cancels and corrections reach a fill that stands after them,
and how each such fill stands after them. The order book asks the replay and holds no matching rule of
its own. An early report starts no new count; its fill is dropped, or counted with the corrected
quantity and price, and carries the note `orderbook.cancelledAhead` or `orderbook.correctedAhead` with
the number of the report. A log without trade cancels or corrections is not replayed for the order
book. Replaces decision 25 of section 87.

**88.5 One policy, checked vendor files (FXL-91, AC-210, AC-211).** `tools/build-release.mjs` makes
`META_POLICY` from its header table (every directive but `frame-ancestors`, `report-uri`, `sandbox` and
`upgrade-insecure-requests`) and refuses a page that does not carry it exactly once. The audit pins the
same text and a test compares the two. `tools/build-dictionary.mjs` reads, for each of the three vendor
files, a line `SHA-256 <name>: <hash>` from `vendor/orchestra/SOURCE.md`, hashes the file, stops when
they differ, and builds from the bytes it hashed. The three hashes are those of the files at commit
`ed111f1bd84bb4e7209e52f939aefe83b86cbc7f` of the upstream repository, taken by the reviewer on
2026-12-10; the dictionary built from those files is byte for byte the committed one. Replaces the
policy text of sections 8.1 and 84.

**88.6 Fields, cells, members, numbers (FXL-92, AC-212 to AC-216).** Framing counts every piece of a
message. Past 100,000 it keeps no piece, only looks for the end, and marks the candidate
`tooManyFields`; `checkMessage` answers `too_many_fields` first. `frameLog` returns the candidates, the
number of fields and `over`; the piece reader refuses past 10,000,000 fields and the paste past 500,000.
The delimited reader counts cells without making them and refuses past 1,000,000. The gzip input counts
the members it starts and refuses the 10,001st before a decompressor is made. `isDecimal`, the timeline's
whole numbers, the sequence rule, a group count and BodyLength treat a value of more than 64 characters
as not a number; `exact` reads the page's own sums. Measured before: one pasted message of 2,500,000
fields 10.5 s and 1.5 GB; 9,000 rows of 1,000 cells 642 MB; 100,000 gzip members 14 s in Chromium; a
price of 5,000,000 digits 3.4 s and 3.6 s more per view.

## 89. Tickets for the second fix round

| Ticket | What | Depends on | Existing test lines it changes |
|---|---|---|---|
| FXL-87 | A paste over the byte limit is refused for its bytes (88.1) | FXL-86 | 13 |
| FXL-88 | Close and Cancel ask the worker first (88.2) | FXL-87 | 12 changed, 7 added |
| FXL-89 | More than 20 runs for a resend request show a count (88.3) | FXL-88 | 9 |
| FXL-90 | The order list follows the summary (88.4) | FXL-89 | 9 |
| FXL-91 | One policy; vendor files checked by hash (88.5) | FXL-90 | 4 |
| FXL-92 | The six limits (88.6) | FXL-91 | 22 |

Of the 76 lines, 36 are the pinned hashes of the two catalogue files and their number of entries, which
move with every ticket that adds a text. The other 40 are named, with the reason, in each ticket.

The gate of section 77 is run again on the release made after FXL-92.

## 90. Decisions of the second fix round

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Texts in the first ticket only (decision 5 of section 87) | No: FXL-87, 89, 90 and 92 each add theirs | Each ticket stands alone and is checked alone; the pins move four times |
| 2 | How long the page waits for `closed` | 1,000 ms | The owner's decision; AC-109 gives Cancel one second |
| 3 | A file opened while the `close` is unanswered | Ends the worker at once | The first version waited and made such a file up to 1.4 s slower; no file may be shown later than today |
| 4 | How a read hears the `close` | A turn after 50 ms of work, looked at every 256 messages | A small file is read without a turn; a turn changes no answer |
| 5 | The steps after the read (`Sessions`, `Orders`) | Not divided | It would make the analysis asynchronous; the second's wait covers it |
| 6 | Above how many runs a request shows a count | 20 | The number the page already uses for lists of reports (AC-180) |
| 7 | Who decides which fill a cancel reaches | The summary's replay, asked by the order book | One rule; two copies had already disagreed |
| 8 | `upgrade-insecure-requests` in the page's own policy | Left out | It stops the page on a plain-HTTP host (PRD line 39) and adds nothing when every source is the page's own origin; the header keeps it |
| 9 | Where the audit's policy text comes from | Written out in the audit, compared with the builder's by a test | The audit and the builder stay files that run alone |
| 10 | Who writes the three hashes | The reviewer, from the upstream commit | The implementer must not make them from the files being checked |
| 11 | A message over 100,000 fields | Malformed, the rest read | One bad message must not hide a log |
| 12 | A log over the field or cell limit | Refused, the limit named, no count | Counting on is the cost the limit is there to stop (decision 20 of section 87) |
| 13 | The field limit of files | 10,000,000 | Measured in Chromium: 26.6 s and 1.7 GB at the limit, in messages of 30 fields |
| 14 | A number of more than 64 characters | Not a number | No quantity, price or sequence number is that long; a value of 5,000,000 digits cost seconds per view |

The ten new texts, in both languages:

| Key | English | Spanish |
|---|---|---|
| `limits.tooManyBytes` | Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts. | El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas. |
| `timeline.tooManyRuns` | answered in {count} separate runs, too many to list; every number was answered | respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta |
| `timeline.tooManyRunsGaps` | answered in {count} separate runs, too many to list; some numbers were not answered | respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta |
| `orderbook.cancelledAhead` | Not counted: the trade cancel in message #{number}, which stands before it in the log, removes this execution. | No se cuenta: la cancelación de ejecución del mensaje #{number}, que aparece antes en el log, anula esta ejecución. |
| `orderbook.correctedAhead` | Counted with the quantity and price of the trade correction in message #{number}, which stands before it in the log; its CumQty and AvgPx are not checked. | Se cuenta con la cantidad y el precio de la corrección de ejecución del mensaje #{number}, que aparece antes en el log; su CumQty y su AvgPx no se comprueban. |
| `filework.tooManyMembers` | {name} has more than {limit} gzip members; FIX Lens does not read gzip files with that many. | {name} tiene más de {limit} miembros gzip; FIX Lens no lee archivos gzip con tantos miembros. |
| `pieces.tooManyFields` | Log has more than {limit} fields; split the log into smaller chunks. | El log tiene más de {limit} campos; divídalo en partes más pequeñas. |
| `limits.tooManyFields` | Pasted log has more than {limit} fields; split the log into smaller chunks. | El log pegado tiene más de {limit} campos; divídalo en partes más pequeñas. |
| `framing.tooManyFields` | more than {limit} fields | más de {limit} campos |
| `delimited.tooManyCells` | Text has more than {limit} cells; split it into smaller parts. | El texto tiene más de {limit} celdas; divídalo en partes más pequeñas. |
