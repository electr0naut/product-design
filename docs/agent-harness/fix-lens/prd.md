# Product Requirements Document: FIX Lens

**Product:** FIX Lens
**Version:** 3.0 (phase 3)
**Status:** v3.0 was approved by Ubay Gonzalez on 2026-12-02 ("approved"), with the six decisions of its draft taken as recommended. v2.0 is built (tickets FXL-1 to FXL-60); v3.0 is built step by step (see the delivery plan), and until a step's tickets land the page behaves as v2.0 for it. v2.0 was approved by Ubay Gonzalez on 2026-11-28 ("v2.0 approved, start phase 2"), with the six decisions of its draft taken as recommended. v1.4 was approved by Ubay Gonzalez on 2026-11-27 ("v1.4 approved"); its scope, seven findings of the validation, he had approved the same day ("as recommended"). v1.3 was approved by Ubay Gonzalez on 2026-11-27. v1.2 was approved at Gate 3 on 2026-11-26.
**BRD Status:** Approved by Risk Committee (2026-11-24). Refreshed on 2026-11-27 for the phased plan and the limits of v1.3; that refresh was approved by Ubay Gonzalez.

> **Added on 2026-12-11 (v3.3, the second fix round of the security gate):** eleven criteria, AC-206 to AC-216, close the findings left after the first fix round and those of the last two model reviews: a paste over the byte limit refused for its bytes, Close and Cancel that ask the worker first, a count where a resend request has too many runs, an order list that follows the trading summary, one policy for the page and the header, vendor files checked by hash, and limits on fields, cells, gzip members and the length of a number. The sentences of earlier criteria that change are listed after AC-216. Approved by Ubay Gonzalez on 2026-12-11 ("Yes, approve", in answer to the question whether he approves the PRD v3.3 additions and design sections 88 to 90 as drafted for tickets FXL-87 to FXL-92).
>
> **Added on 2026-12-07 (v3.1, the public page):** the page is shown in English or Spanish (US-030) and is put on the internet as a static site, only after an independent security assessment by every model and laboratory available and Ubay Gonzalez's written approval of the release (US-031). Asked for by Ubay Gonzalez on 2026-12-05 and agreed on 2026-12-06 with the five decisions of the plan (`drafts/public-page-draft.md`). It is delivered between steps 3 and 4 of phase 3. Until then the BRD's internal deployment is unchanged. TR-004 and TR-006 change.
>
> **Changes in v3.0 (phase 3):** the page opens log files as well as a paste: one file or several, plain or gzip, up to 500,000 messages or 1,073,741,824 bytes, with rotated files read as one log, search and paged lists (US-020 to US-022). More input forms are read: data fields by their length, lines with a logging prefix, FIX messages wrapped in JSON, and network captures (US-023 to US-026). Every time says which clock it comes from, and latency figures are given only where the clocks allow (US-027 to US-029). Three checks are added to the validation (AC-154 to AC-156). TR-002, TR-004, TR-005 and TR-006 change. The page still runs entirely in the browser and sends, stores and logs nothing.
>
> **Corrected in v2.0 on 2026-11-30 (AC-081):** EndSeqNo `999999` means "to the latest" in FIX 4.2 and the versions before it, not in FIX 4.2 alone. Approved by Ubay Gonzalez on 2026-11-30 ("approved on all suggestions").
>
> **Added to v2.0 on 2026-11-29 (theme F, readers):** the page reads its input through a reader, FIX being one, so that the order story, the trading summary, the filters and the paging can be used for inputs that are not FIX (US-019). Asked for and approved by Ubay Gonzalez on 2026-11-29 ("approved fhe readers draft"). It is delivered as step 3b, between steps 3 and 4. For a FIX log nothing the user sees changes except a line that names the reader.
>
> **Changes in v2.0 (phase 2):** three themes are added inside the same frame (FIX 4.2 and 4.4, one pasted log within the present limits, a page that runs entirely in the browser). Field-level validation (US-011 to US-013): a message that frames correctly but breaks the specification says where, and repeating groups are shown as groups. Session analysis in depth (US-014 to US-016): sessions told apart correctly, sequence numbers that are too low, resends matched to what came back, heartbeats, disconnects and restarts. Order and execution reconstruction (US-017 and US-018): a state for every order, checked against the quantities of its reports. Two checks are added to the validation: privacy (AC-098) and markup (AC-099). The nine findings of the validation that v1.4 left open (FL-06 to FL-12, FL-14, FL-16) are covered. TR-001, TR-003, TR-005 and TR-006 change.
>
> **Changes in v1.4:** seven findings of the independent validation of 2026-11-27 are fixed. Order ids are read within the parties they belong to, so two clients that reuse a ClOrdID, or two venues that reuse an OrderID and ExecID, are no longer merged (AC-035, AC-041). An id button opens the order of the message it is on (AC-036). A trade cancel or correction finds its execution wherever it stands in the log (AC-042, AC-043). Averages round a half up (AC-045). A session that starts again at 1 is followed from 1 (TR-003). A message with accented single-byte text is no longer called malformed (TR-002). The other nine findings are phase 2.
>
> **Changes in v1.3:** the largest log the tool accepts goes from 1,000 messages and 1,048,576 bytes to 10,000 messages and 10,485,760 bytes. So that a log of that size stays readable and quick, the timeline and the message cards are shown 200 messages at a time (US-010). Nothing else changes: every result is still computed on the whole log.
>
> **Changes in v1.2:** logs that show the delimiter as `^A` or `<SOH>` are accepted, and a delimiter character inside a value no longer breaks the message. A page that was not opened through a web server says so. Cancel and replace requests, trade cancels, trade corrections and order status reports become timeline events, and a FIX 4.2 trade cancel or correction is no longer shown as a fill. Four stories are new: a designed presentation with light and dark themes (US-006), the story of one order (US-007), buys, sells and net per symbol (US-008), and filters (US-009). Tickets 9 to 16 are added to the delivery plan.
>
> **Changes in v1.1:** every story was pinned to the FIX 4.2/4.4 specification, so that each acceptance criterion can be tested and each story can become a delivery ticket.

## Product Overview

FIX Lens is a static web application that lets FIX support and client onboarding technicians paste raw FIX protocol logs and get a human-readable, field-by-field decode, with an explanation of session-level behaviour.

### Scope (Proof of Concept)

- **FIX versions:** 4.2 and 4.4, selected by BeginString (tag 8). Any other BeginString is reported as an unsupported version for that message.
- **Message structure:** repeating groups that the dictionary defines for the message type are read and shown as groups, nested groups included (US-012). Any other repeated tag is listed in order of appearance (AC-072).
- **Input:** raw FIX logs pasted into a textarea, or opened as files (v3.0, US-020 to US-026). Fields may be separated by SOH, by `|`, or by the text `^A` or `<SOH>`, as terminals and log viewers show the SOH byte.
- **Output:** a field-by-field decode with the findings of field-level validation, the sessions of the log, a session behaviour timeline, a summary of the log, a trading summary per symbol, filters, and a view of a single order, all viewable in the browser. The timeline and the decode are shown a page of messages at a time.
- **Max log size:** for a paste, 10,485,760 bytes (UTF-8) or 10,000 messages; for files (v3.0), 1,073,741,824 bytes of log text or 500,000 messages over all the files opened together.
- **Error handling:** malformed messages are rejected gracefully, with clear error messages.
- **Data handling:** in-memory processing only. No retention, no logging, no caching.
- **Delivery:** static web app (HTML/JS, no backend), served over HTTP or HTTPS. Opening the file from disk is not supported, and the page says so (AC-024).

### Out of Scope (Proof of Concept)

- FIX 5.0 support.
- Logs larger than the limits above, and anything that runs outside the browser. Later phases are outlined in the BRD (refresh of 2026-11-27).
- Compressed formats other than gzip, and archives holding several files.
- Encrypted captures, UDP, and captures that need a key to read.
- Reading a file that is still being written (following a live log).
- Export functionality (PDF, CSV).
- Conditional field rules of the specification ("required when OrdType is Limit"). They are prose in the specification, not data. Required fields, data types, code sets and repeating groups are in scope (US-011, US-012).
- Repair or resending of anything: the page only reads.
- Matching one execution seen on several feeds across different executing parties' ids (a drop copy that renumbers ExecIDs). v2.0 tells apart what the ids allow (AC-096) and says when it cannot.
- FIX 5.0 SP2 over FIXT 1.1, venue dictionaries, market data (phase 4).
- Network connectivity or FIX engine functionality.
- Data persistence or storage, including remembering the theme, the filters or the selected order between visits.
- Length-prefixed data fields (for example RawData 95/96 and XmlData 212/213) whose content contains a delimiter. Pasted text cannot carry binary content reliably. Such a field is read like any other value.

## User Stories

### US-001: Paste and Decode FIX Log

**As a** FIX support technician
**I want to** paste a raw FIX log into a textarea and see every message decoded field by field
**So that** I can understand what each tag, field name, and value means without manual lookup

**Acceptance Criteria:**

- AC-001: The user can paste raw FIX log text into a textarea.
- AC-002: The user can click a "Decode" button to process the log.
- AC-003: Each message is displayed with its tag/value pairs decoded, in the order they appear in the message.
- AC-004: Each field shows its tag number, field name, raw value and, for enumerated fields, the value's meaning from the dictionary (TR-001). An unknown tag is shown as "Unknown tag X" with its raw value. An enum value missing from the dictionary is shown raw, with "unknown value".
- AC-005: Messages are separated visually, for example as cards or sections, each labelled with its message number in the log and its MsgType name.
- AC-006: Processing completes in under 5 seconds for a 100-message log.
- AC-024: If the page's script has not run, the page shows a visible message in place of the tool: "FIX Lens did not start. Open it through a web server, not as a file from disk." The message is part of the static HTML and is removed by the script when it starts.

### US-002: Session Behaviour Timeline

**As a** FIX support technician
**I want to** see a timeline of session-level behaviour across all messages
**So that** I can understand the session flow: logon, heartbeats, sequence numbers, gaps, resends, rejects, and order lifecycle

**Acceptance Criteria:**

- AC-007: A timeline lists session events in the order they appear in the log. Events are not re-sorted by timestamp.
- AC-008: The session events are:
    - Logon (35=A)
    - Logout (35=5)
    - Heartbeat (35=0)
    - TestRequest (35=1)
    - ResendRequest (35=2)
    - SequenceReset (35=4), shown as GapFill when GapFillFlag (123)=Y, otherwise as Reset
    - SessionReject (35=3)
    - BusinessReject (35=j)
    - SequenceGap, as defined in TR-003
- AC-009: The order lifecycle events are:
    - NewOrder (35=D)
    - CancelRequest (35=F)
    - ReplaceRequest (35=G)
    - CancelReject (35=9)
    - ExecutionReport (35=8), mapped as in TR-003: Acknowledgement, Fill, Cancelled, Replaced, TradeCancel, TradeCorrect or OrderStatus. Any other ExecType is shown as "ExecutionReport (ExecType X)".
- AC-010: Each event shows its message number in the log, the event name, SendingTime (52) when present, the sender and target (49 and 56) and MsgSeqNum (34). Order events also show ClOrdID (11) and, when present, OrderID (37) and OrigClOrdID (41). TradeCancel and TradeCorrect events also show ExecRefID (19).
- AC-011: The timeline is in a separate section or tab from the field-by-field decode.

### US-003: Handle Malformed Messages

**As a** FIX support technician
**I want to** see clear error messages when my log contains malformed or incomplete messages
**So that** I can identify where the problem is and fix it

**Acceptance Criteria:**

- AC-012: A malformed message (as defined in TR-002) produces an error giving the message number, the character position in the pasted log, and which rule failed.
- AC-013: A malformed message is not decoded and adds no timeline events.
- AC-014: Valid messages before and after a malformed one are still decoded and still appear in the timeline.
- AC-015: Error messages name the problem in plain words, for example "Message 5: missing CheckSum (tag 10) at position 234" or "Message 2: BodyLength (9) says 112, actual 108".

### US-004: Handle Large Logs

**As a** FIX support technician
**I want to** be informed if my log exceeds the maximum size
**So that** I can split it into smaller chunks

**Acceptance Criteria:**

- AC-016: If the pasted text is larger than 10,485,760 bytes (UTF-8) or contains more than 10,000 messages, the tool shows a warning with the measured size and message count.
- AC-017: The warning suggests splitting the log into smaller chunks.
- AC-018: A log over either limit is not decoded at all, and no partial output is shown.

### US-005: No Data Retention

**As a** FIX support technician
**I want to** be confident that my pasted log is not stored or logged
**So that** I can safely paste logs that may contain client information

**Acceptance Criteria:**

- AC-019: All processing is in memory, in the page.
- AC-020: The page cannot send data anywhere. Its Content-Security-Policy is `default-src 'self'; connect-src 'none'; form-action 'none'`, and the code makes no network calls (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`).
- AC-021: Nothing is logged, cached or persisted. The code doesn't use `localStorage`, `sessionStorage`, IndexedDB, cookies or service workers, and doesn't log any input.
- AC-022: Refreshing the page clears all data, and the textarea is not restored by the browser (`autocomplete="off"`).
- AC-023: Automated checks fail the build if any API listed in AC-020 or AC-021 appears in the source, or if the CSP is missing or different.

### US-006: A Clear, Themed Presentation

**As a** FIX support technician
**I want** the page laid out and styled so that the session, the orders and the errors stand out
**So that** I can read a log quickly, in a light or a dark room

**Acceptance Criteria:**

- AC-025: The page has a header with the product name and the line "Runs entirely in this page. Nothing you paste is sent, stored or logged."
- AC-026: After a decode, a summary strip shows five counts for the log: messages, valid, malformed, sequence gaps, orders.
- AC-027: On a window 900 px wide or more, the timeline and the decoded messages are side by side, and the timeline stays in view while the messages scroll. Under 900 px they are one column.
- AC-028: Each decoded message is a card with a header (message number, MsgType name, sender to target, MsgSeqNum, SendingTime) and a table of its fields with four columns: tag, field, value, meaning.
- AC-029: A malformed message appears as an error card at its place in log order, with the text AC-012 requires.
- AC-030: Each timeline row shows the message number, the time, the event name as a badge, the direction, the sequence number and the order ids. Order events, sequence gaps and rejects are each marked differently, and never by colour alone: the badge text always names the event.
- AC-031: The page has a light and a dark theme. On load it follows the system setting (`prefers-color-scheme`). A button switches the theme. The choice is not stored, so a reload returns to the system setting.
- AC-032: In both themes, text meets WCAG 2.1 AA contrast (4.5 to 1) against its background.
- AC-033: The presentation keeps the v1.1 security rules (TR-006), and adds: no inline script or style, and no HTML attribute is ever set from pasted text.

### US-007: The Story of One Order

**As a** FIX support technician
**I want to** click any order id and see everything that happened to that order
**So that** I can follow one order through acknowledgement, fills, replaces and cancels without reading the whole log

**Acceptance Criteria:**

- AC-034: Every ClOrdID (11), OrigClOrdID (41) and OrderID (37) value shown in the timeline or in a message card is a button.
- AC-035: Messages belong to the same order when they share a ClOrdID (11) of the same client or an OrderID (37) of the same executing party, or are linked by an OrigClOrdID (41) that equals another message's ClOrdID of the same client, directly or through other messages. A cancel/replace chain is therefore one order.
    - The executing party of an ExecutionReport (35=8) or an OrderCancelReject (35=9) is its SenderCompID (49), and the client is its TargetCompID (56). For every other message the client is its SenderCompID and the executing party is its TargetCompID.
    - So two clients that use the same ClOrdID have separate orders, and so have two venues that use the same OrderID.
- AC-036: Activating an id shows only the messages and timeline events of the order that the message carrying that id belongs to, under a banner with:
    - every ClOrdID and OrderID of the order;
    - its terms, from its first message: side, quantity, symbol, price when present, order type;
    - its latest state, from its last ExecutionReport: OrdStatus (39) and, when CumQty (14) is above zero, the filled quantity and AvgPx (6).
- AC-037: The banner has a "Show all messages" button that returns to the full log. Decoding again also returns to the full log.
- AC-038: Message numbers, sequence gaps and every other result are those of the full log. Selecting an order only changes what is shown.

### US-008: Buys, Sells and Net per Symbol

**As a** FIX support technician
**I want** a table of what was bought and sold in the log, per symbol
**So that** I can check a client's activity against what they expect, at a glance

**Acceptance Criteria:**

- AC-039: After a decode, a table has one row per Symbol (55), sorted by symbol, with: buy orders, bought, average buy price, sell orders, sold, average sell price, net.
- AC-040: Buy orders and sell orders count NewOrderSingle messages (35=D) by Side (54).
- AC-041: Bought and sold are sums over executions as they stand at the end of the log. An execution is an ExecutionReport that is a Fill (TR-003) with LastQty (32) above zero. It is identified by its executing party (the SenderCompID (49) of the report), its OrderID (37) and its ExecID (17), and counted once. So a resent report is not counted twice, and two venues that use the same OrderID and ExecID each count.
- AC-042: A TradeCancel removes the execution that its ExecRefID (19) names, of the same executing party and OrderID, whether that execution stands before or after it in the log.
- AC-043: A TradeCorrect replaces the quantity and price of the execution that its ExecRefID (19) names with its own LastQty (32) and LastPx (31), whether that execution stands before or after it in the log. A later TradeCancel or TradeCorrect may name the original ExecID or the ExecID of an earlier correction of the same execution.
- AC-044: When the execution a report names is not in the log, a TradeCorrect counts as an execution with its own quantity and price, and a TradeCancel changes nothing. The table's note says how many such reports there were.
- AC-045: The average price is the sum of quantity times price over the side's executions, divided by the sum of their quantities, shown as AC-097 says: exact up to 8 decimal places, and beyond that rounded half away from zero and marked as rounded (until FXL-54 it is shown to at most 4 decimal places, 1.00255 as 1.0026). A side with no executions shows a dash. Reworded on 2026-12-01: AC-045 said 4 decimal places and AC-097 says 8; asked which holds, with 8 recommended, Ubay Gonzalez answered "ok on recommended".
- AC-046: Net is bought minus sold.
- AC-047: Side 1 (Buy) and 3 (Buy minus) are buys. Side 2 (Sell), 4 (Sell plus), 5 (Sell short) and 6 (Sell short exempt) are sells. Messages with any other side, or with no Symbol, are not counted.
- AC-048: A note under the table says: "Bought and sold are filled quantities from execution reports in this log, counted once per ExecID, after trade cancels and corrections."
- AC-049: The table follows the filters (US-009) and the selected order (US-007).

### US-009: Filter the Log

**As a** FIX support technician
**I want to** narrow the log to one account or one counterparty
**So that** I can look at one client's or one desk's flow in a shared log

**Acceptance Criteria:**

- AC-050: Five filters are offered: Account (1), SenderCompID (49), SenderSubID (50), TargetCompID (56) and TargetSubID (57). Each is a list of the distinct values present in the log, sorted, with "All" first. A filter with no values in the log is shown disabled.
- AC-051: The Account filter keeps every message of every order (AC-035) that has at least one message with that Account. The other four keep the messages whose own field has the chosen value.
- AC-052: Filters combine: a message is shown only if it passes every filter that is set.
- AC-053: The timeline, the message cards and the trading summary all show the filtered log. While a filter is set or an order is selected, the summary strip shows "N of M messages" and the sequence gaps and orders among the messages shown, and leaves out the valid and malformed counts.
- AC-054: While a filter is set or an order is selected, malformed messages are not shown.
- AC-055: A "Clear filters" button resets all five. Decoding again also resets them.
- AC-056: Filtering never changes a result. Sequence gaps, message numbers, order grouping and the effect of trade cancels and corrections are computed on the full log (AC-038).

### US-010: Read a Long Log a Page at a Time

**As a** FIX support technician
**I want** a long log shown a page at a time
**So that** a log of thousands of messages opens quickly and stays easy to move through

**Acceptance Criteria:**

- AC-057: The timeline and the message cards show 200 messages at a time (a page). A log of 200 messages or fewer is shown whole, with no page controls.
- AC-058: When there is more than one page, a line above the timeline and the cards says which messages are on screen and how many there are, for example "Messages 201 to 400 of 10,000", with four buttons: First, Previous, Next and Last. First and Previous are disabled on the first page, Next and Last on the last. The line and its buttons are shown above the timeline and the cards, and again under the cards. Changing the page brings the top of the timeline and the cards back into view.
- AC-059: The timeline and the cards always show the same page: the timeline lists the events of the messages on that page, and no others.
- AC-060: Pages count the messages shown. Malformed messages count, at their place in the log. While a filter is set or an order is selected, the pages run over the messages that are shown (AC-053, AC-054), and the line says so, for example "Messages 1 to 200 of 1,240 shown".
- AC-061: Decoding again, changing or clearing a filter, selecting an order and returning to all messages each go back to the first page.
- AC-062: Paging never changes a result. The summary strip, the trading summary, the filter lists, the order banner, message numbers, sequence gaps and order grouping are those of the whole log, or of the whole filtered log where AC-053 says so. They are never those of the page.

## Phase 2 (v2.0)

Decisions taken with the approval of v2.0 (Ubay Gonzalez, 2026-11-28, as recommended in the draft):

1. SubID and LocationID separate sessions when the log shows that they do, per CompID pair, with a control to override (AC-075).
2. Heartbeat timeouts are measured on SendingTime (52) only, within one sender. Several clocks, time zones and latency stay in phase 3.
3. Field validation covers required fields, data types, code sets and repeating groups, from the Orchestra files. No conditional rules.
4. A validation finding does not make a message malformed. Malformed stays what TR-002 says; a message with findings is valid and takes part in every other result.
5. Quantities and prices are exact decimals (AC-097).
6. Delivery order: field-level validation first, then sessions, then orders.

### US-011: Tell me where a message breaks the specification

**As a** client onboarding technician
**I want to** see which fields of a message break the FIX specification of its version
**So that** I can tell a counterparty exactly what to correct during certification

- AC-063: Each valid message (TR-002) is checked against the message definition of its BeginString and
  MsgType in the Orchestra dictionary. The checks produce findings; a message with findings is still valid
  and still takes part in every other result.
- AC-064: A finding is one of:
    - a required field of the message type is absent (required as marked in the dictionary, header and
      trailer included);
    - a field has no value;
    - a value does not have the form of its data type (AC-066);
    - a value of a field with a code set is not in it (a multiple-value field is checked value by value,
      AC-067);
    - a tag appears twice outside a repeating group;
    - a tag is not defined for this message type in this version. Tags 5000 to 9999 and above 20000 are
      user-defined and are never findings.
- AC-065: A message card lists its findings at the top, each with the tag, the field name and the rule, and
  the field row is marked. The summary strip shows the number of messages with findings, and the log can be
  filtered to them.
- AC-066: The forms of the data types:
    - int, Length, SeqNum, NumInGroup: digits, with an optional leading minus for int only;
    - Qty, Price, PriceOffset, Amt, float: digits with an optional decimal point and an optional leading
      minus; no exponent, no `0x`, no spaces, no thousands separator, no leading `+` (FL-10);
    - char: one character; Boolean: `Y` or `N`;
    - UTCTimestamp: `YYYYMMDD-HH:MM:SS` or with `.sss`; UTCDateOnly and LocalMktDate: `YYYYMMDD`;
      UTCTimeOnly: `HH:MM:SS` or with `.sss`; each a real date or time (a leap second `60` is allowed);
    - String, data and every other type: any value that is not empty.
- AC-067: A field of type MultipleValueString (for example ExecInst 18) is read as values separated by one
  space. Each value is decoded with its own meaning and checked on its own (FL-14).
- AC-068: A quantity or price that fails AC-066 is not counted in the trading summary or the order state, and
  the trading summary says how many fills were left out for that reason (FL-10).

### US-012: Show repeating groups as groups

**As a** FIX support technician
**I want to** see the entries of a repeating group one under another
**So that** I can read parties, legs and allocations without counting tags

- AC-069: A field whose data type is NumInGroup opens a repeating group, as defined in the dictionary for
  that message type. A new entry starts at each appearance of the group's first field. A group inside an
  entry is read the same way.
- AC-070: In the message card the group is shown under its count field, entry by entry, numbered, with nested
  groups indented. Fields outside groups keep the order they have in the message.
- AC-071: Findings for groups: the count is not the number of entries found; an entry does not start with the
  group's first field; a group field appears outside its group.
- AC-072: A group that the dictionary does not define for the message (an unknown or user-defined count
  field) is shown flat, as today, without a finding.

### US-013: Do not lose a line that looks like FIX

- AC-073: A line that has a `35=` field and ends in a `10=nnn` field, but has no place where a message can
  start (TR-002), is reported as a malformed message "no BeginString" and counted (FL-12).

### US-014: The sessions in the log

**As a** FIX support technician
**I want to** see which sessions the log contains and follow each on its own
**So that** numbers of one session are never read as another's

- AC-074: A session is identified by BeginString, SenderCompID (49) and TargetCompID (56) taken as a pair in
  either direction, and, when the log uses them to separate sessions, SenderSubID (50), TargetSubID (57),
  SenderLocationID (142) and TargetLocationID (143).
- AC-075: Whether SubID and LocationID separate sessions is decided per CompID pair: they do when two Logons
  (35=A) of that pair carry different values of them. The page says which rule it used for each pair, and a
  control lets the technician choose the other. In a log without Logons for a pair, they separate sessions when the sequence numbers
  only make sense separately, and the page shows that reasoning. The technical design settles the exact test.
- AC-076: A sessions panel lists each session with its ids, the number of messages each way, the first and
  last SendingTime, and its counts of gaps, resends, rejects and restarts. Selecting a session filters the
  log to it, like the present filters.
- AC-077: Every sequence result is computed per session and direction.

### US-015: Sequence numbers, completely

- AC-078: A message whose MsgSeqNum (34) is lower than the expected number and that has no PossDupFlag (43)=Y
  is a **SequenceTooLow** event, "expected N, received M". The expected number does not change (FL-07).
- AC-079: A message with PossDupFlag=Y whose number is the expected one is processed and takes the number. A
  PossDup message with a lower number is a **Resent** event and changes nothing (FL-09).
- AC-080: A SequenceReset (35=4) whose NewSeqNo (36) is not above the expected number does not move it, and
  its event says so (FL-09). A GapFill whose own MsgSeqNum is above the expected number is itself a gap.
- AC-081: A ResendRequest (35=2) is matched to its answer: the messages with PossDupFlag=Y and the GapFills
  that follow from the other side, by number, over BeginSeqNo (7) to EndSeqNo (16), where EndSeqNo `0` (and
  `999999` in FIX 4.2 and the versions before it) means "to the latest". The event shows the range asked, which numbers were resent,
  which were gap-filled, and which were never answered in the log.
- AC-082: A resent message (PossDupFlag=Y, with a number already seen on its session) is not a new business
  event: it is not counted as an order (FL-08), not counted as a fill, and does not change an order's state
  (FL-11). The same holds for the second copy of a message in a log merged from both sides of a connection,
  when the two copies are identical. The card of such a message says which message it
  repeats.

### US-016: Heartbeats, disconnects and restarts

- AC-083: The heartbeat interval of a session is HeartBtInt (108) of its Logon. For each sender, a silence
  between two consecutive messages longer than the interval plus 20 percent, measured on SendingTime (52), is
  a **HeartbeatLate** event with both times. Without a Logon in the log, or without SendingTime, no such
  event is produced and the sessions panel says why.
- AC-084: A TestRequest (35=1) is matched to the Heartbeat (35=0) that carries its TestReqID (112). A
  TestRequest never answered in the log is marked.
- AC-085: A session ends cleanly when both sides send Logout (35=5). A Logon on a session whose last message
  was not a Logout is a **RestartWithoutLogout** event. A Logout with Text (58) shows the text in the event.
- AC-086: A restart is a Logon after the first on a session. The event says whether the numbers continued or
  went back to 1, and whether ResetSeqNumFlag (141)=Y was set. A restart at 1 on a later date than the last
  message before it (by SendingTime) is labelled a daily reset.
- AC-087: A SessionReject (35=3) is linked to the message it rejects, by RefSeqNum (45), with RefTagID (371)
  and SessionRejectReason (373) decoded. A BusinessReject (35=j) is linked the same way.

### US-017: The state of every order

**As a** FIX support technician
**I want to** see the state the reports give an order and the state the fills add up to
**So that** I can see at once when a counterparty's numbers do not agree with themselves

- AC-088: An order's identity is scoped to its session (US-014) as well as to its parties (AC-035), so two
  desks of one client that reuse a ClOrdID have separate orders.
- AC-089: Each order has a state from its latest ExecutionReport that is not a repeat (AC-082) and not an
  OrderStatus answer to a request: OrdStatus (39) decoded, including PendingNew, PendingCancel,
  PendingReplace, Rejected (with OrdRejReason 103 and Text), Expired, DoneForDay, Stopped and Suspended. The
  banner says "as of message N".
- AC-090: An order with TimeInForce (59) `3` (IOC) or `4` (FOK) says how it ended: filled in full, filled in
  part and the rest cancelled, or cancelled without a fill. A FOK order with a partial fill is a finding.
- AC-091: An order list shows every order of the log with its ids, session, terms, state, filled quantity
  and average price, and its number of findings. It is paged like the rest (US-010) and follows the filters.
- AC-092: An OrderStatusRequest (35=H) is a timeline event and is matched to the ExecutionReport that answers
  it (ExecType `I` in 4.4, ExecTransType `3` in 4.2, by OrdStatusReqID 790 when present, otherwise by the
  order's ids).

### US-018: Cross-check the quantities

- AC-093: For each ExecutionReport of an order, in order, after trade cancels and corrections:
    - CumQty (14) equals the sum of LastShares/LastQty (32) of the order's fills so far;
    - LeavesQty (151), when present, equals OrderQty (38) minus CumQty, or `0` when OrdStatus is Cancelled,
      Rejected, Expired or DoneForDay;
    - AvgPx (6) equals the quantity-weighted average of LastPx (31) of the fills so far, within the last
      decimal place the report shows;
    - CumQty never goes down except by a trade cancel or correction;
    - OrdStatus agrees with the quantities: Filled only when LeavesQty is `0` and CumQty equals OrderQty,
      PartiallyFilled only when CumQty is above zero.
- AC-094: A check that fails is a finding on that report: what the report says, what the fills give, and the
  messages the figure was computed from. Checks that cannot be made say why: the order's first messages are
  not in the log (the first report already has CumQty above zero), or OrderQty changed by a replace.
- AC-095: An order whose fills begin before the log does is treated as starting from its first report's
  CumQty and AvgPx; the differences from there on are checked.
- AC-096: The same execution on two feeds: reports with the same ExecID (17) from the same executing party to
  different targets (for example the client session and a drop copy) are one execution, counted once, and the
  card says where else it appears. Reports with the same ExecID from different executing parties are
  different executions (as in v1.4).
- AC-097: Quantities, prices and their sums are exact decimals, not binary floating point. Figures are shown
  with the decimals they have, up to 8, and a value beyond that is rounded half away from zero and marked as
  rounded (FL-16).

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

### Checks added to the validation in phase 2

- AC-098 (privacy): with the browser's network recording on, pasting and decoding any log makes no request
  after the page and its own files have loaded, and writes nothing to cookies, localStorage, sessionStorage,
  IndexedDB or the cache. Checked in a real browser as part of the acceptance suite.
- AC-099 (markup): no pasted text can become markup, an attribute, a class name, a URL or script. Checked with
  a corpus of hostile values in every field that is displayed, in a real browser, under a Content Security
  Policy that forbids inline script and style.

## Phase 3 (v3.0)

Decisions taken with the approval of v3.0 (Ubay Gonzalez, 2026-12-02, as recommended in the draft):

1. The tool stays a page that runs entirely in the browser.
2. The limit for files is 500,000 messages or 1,073,741,824 bytes of log text, over all the files opened together. A paste stays at 10,000 messages. The draft said 1,000,000 messages; the measurements below showed that it does not hold without rewriting the session and order analysis, and Ubay Gonzalez set 500,000 on 2026-12-02 ("go with the recommendation"). If a real browser disagrees with the measurements, the limit falls to 250,000 and comes back to Ubay first.
3. Compressed files: gzip only.
4. Network captures are in phase 3, as the last step, for unencrypted TCP only.
5. A log time that names no time zone is shown as written and is not compared with FIX times until the technician names its zone.
6. Delivery order: files and size, then input forms, then time and latency, captures last.

### The measurement behind decision 2

The logic of v2.0 as landed (FXL-60), with the limit lifted in a scratch copy, under Node 22 on a 4-core
machine. A generated log of orders, each with its acknowledgement and its fill, SOH-delimited:

| messages | bytes | analysis | memory held by the result |
|---:|---:|---:|---:|
| 10,000 | 1,860,385 | 1.1 s | 56 MB |
| 100,000 | 18,938,219 | 9.2 s | 557 MB |
| 1,000,000 | 192,716,553 | 153 s | 5,572 MB |

- **About 5.6 KB of memory per message,** thirty times the size of the log itself. A browser tab stops at
  about 4,000 MB, so today's analysis reaches roughly 500,000 messages and no further.
- **Time is close to linear** up to 100,000 messages (about 0.1 ms per message) and slower at a million,
  where memory pressure adds to it.

A second measurement the same day, with only the fields the analysis needs kept for each message and the rest
read again from the file when a message is shown (a scratch prototype, same machine, one thread):

| messages | analysis | peak memory |
|---:|---:|---:|
| 250,000 | 26 s | about 900 MB |
| 500,000 | 57 s | about 1,700 MB |
| 1,000,000 | 131 s | about 3,500 MB |

- A million messages sits at the ceiling of a browser tab and takes more than twice the 60 seconds of
  AC-123. Holding it would mean rewriting the session and order analysis of v2.0.
- 500,000 messages needs no such rewrite. Reading the files on several threads should shorten it further;
  that is not measured.
- The page figures (AC-110, AC-123) are still to be measured in a real browser once step 1 has a design.

**Theme A: large logs and files**

### US-020: Open log files

**As a** support technician
**I want to** open a log file from my machine instead of pasting it
**So that** I can read the logs I actually have, which are files too large to paste

- AC-106: The page takes files by a file chooser and by dropping them on the page. Pasting works as before,
  with the limits of v2.0.
- AC-107: A file is read inside the page. No part of it is sent anywhere or written to any browser storage;
  the privacy check of AC-098 covers files.
- AC-108: The limit for files is 500,000 messages or 1,073,741,824 bytes of log text, counted over all the
  files opened together and after decompression. A log over either limit is refused with the measured size,
  as AC-016 to AC-018 say for a paste, and the refusal comes as soon as the limit is passed, not at the end.
- AC-109: While a log is read and analysed the page shows how far it is (bytes read of the total, and the
  step it is on) and offers Cancel. Cancel returns the page to its empty state within 1 second.
- AC-110: The page answers to input throughout: scrolling, the theme switch and Cancel respond within 200
  milliseconds while a log of the limit size is being read.
- AC-111: A file is read as bytes. Lengths in bytes (BodyLength, the length fields of AC-124) are checked
  against the bytes of the file, not against decoded text.
- AC-112: A file that is not text (a binary file that is neither gzip nor a capture) is refused with a
  message that names the file. Nothing of it is shown.

### US-021: Several files as one log

**As a** support technician
**I want to** open a day's rotated log files together
**So that** an order or a session that crosses a rotation is read as one

- AC-113: Several files opened together are read as one log, in an order the page works out: by the first
  time found in each file, and by the file names where the times do not decide. The page lists the files in
  the order used, with the messages and the time range of each.
- AC-114: The technician can change the order of the files; the log is read again in the new order.
- AC-115: A message that starts at the end of one file and ends at the start of the next is read as one
  message. A line cut at the end of the last file is malformed, as today.
- AC-116: Every result is the same as for the same messages in a single file: sessions, sequence events,
  orders, the trading summary and the findings do not depend on where the files were cut.
- AC-117: Each message says which file it came from and its line there. The filters can be narrowed to one
  file.
- AC-118: A gzip file is decompressed inside the page and then read as any other file. A gzip file that is
  damaged is refused with a message that names it; the other files are still read when the technician
  confirms.
- AC-119: The same file opened twice in one set is named and read once.

### US-022: Find my way in a large log

**As a** support technician
**I want to** search a log of half a million messages and move through its results a page at a time
**So that** the answer I am after is not buried

- AC-120: A search box finds messages by text in the raw message, by `tag=value`, and by message number. The
  result is a filter like the others (US-009): it narrows the timeline and the cards and combines with them.
- AC-121: The list of orders, the list of sessions, the findings and the trading summary are each shown a
  page at a time when they are longer than 200 rows, with the page line of AC-058.
- AC-122: The list of orders can be sorted by first message, by last message and by state, and searched by
  any of its ids.
- AC-123: TR-005 holds at the limit size, with these figures: the first page is on screen within 60 seconds
  of opening a log of 500,000 messages; changing the page, a filter, the search or the selected order
  redraws within 2 seconds. Both are confirmed or corrected by the measurement of decision 2 before approval
  of the technical design.

**Theme B: more input forms**

### US-023: Data fields read by their length

**As a** client onboarding technician
**I want** a field that carries raw data to be read by its length
**So that** a delimiter byte inside the data does not break the message

- AC-124: A data field that the dictionary pairs with a length field (RawData 96 with 95, XmlData 213 with
  212, EncodedText 355 with 354 and the others of its kind) is read for exactly the number of bytes its
  length field gives, whatever bytes it holds.
- AC-125: When the length field is absent, not a number, or the field does not end at a delimiter after that
  many bytes, the message is read as today and gets a finding that says which.
- AC-126: The card shows such data as text when it is printable and as a byte count with its first bytes in
  hexadecimal when it is not.

### US-024: Lines with a logging prefix

**As a** support technician
**I want** a log whose lines start with a timestamp, a level or a direction marker to be read
**So that** I do not have to strip an application's log format by hand

- AC-127: Text before the `8=FIX` of a message on its line, and after its checksum field, is kept as the
  line's prefix and suffix and shown on the card. It never changes how the message is read.
- AC-128: A timestamp in the prefix is recognised in the common forms (ISO 8601, `YYYYMMDD-HH:MM:SS` with or
  without fractions, time only, epoch seconds and milliseconds) and becomes the message's log time (US-026).
  A prefix with no recognisable time gives no log time, without an error.
- AC-129: A direction marker in the prefix (in, out, sent, received, arrows) is shown as written. It is not
  used to decide anything.

### US-025: FIX messages wrapped in JSON

**As a** support technician
**I want** a log of JSON records that each hold a FIX message to be read
**So that** logs exported from a log platform can be analysed without conversion

- AC-130: The JSON reader takes one JSON object per line, or one JSON array of objects. It finds the member
  that holds the FIX message (the string that starts with `8=FIX`, at any depth), and says which member it
  used.
- AC-131: Escapes are undone before the message is read: `\u0001` and the JSON escapes become the bytes they
  stand for.
- AC-132: The other members of a record are shown on the card as its context. A member that holds a time in
  the forms of AC-128 becomes the log time; with several, the page says which it took and lets the
  technician choose another.
- AC-133: A line that is not valid JSON, or a record with no FIX message, is a malformed entry that says why,
  and the rest of the log is read.

### US-026: Network captures

**As a** network or connectivity engineer
**I want to** open a packet capture of a FIX connection
**So that** I can see what was on the wire, with the times of the capture

- AC-134: The capture reader takes pcap and pcapng files with Ethernet, IPv4 or IPv6, and TCP. Each TCP
  connection is rebuilt in sequence order in each direction: retransmitted bytes are used once, segments out
  of order are put in order, and a FIX message that spans segments is read as one.
- AC-135: Each message gets the capture time of the packet that carried its last byte as its log time, and
  the address and port pair of its connection. The direction of a message is the direction it travelled in.
- AC-136: Bytes missing from a connection (a segment not in the capture) are reported as a gap in that
  connection, with the number of bytes; reading resumes at the next `8=FIX`.
- AC-137: A connection whose bytes are not FIX is listed with its addresses and its byte count and is not
  read. When it starts with a TLS handshake the page says that it is encrypted.
- AC-138: Other link types, UDP and fragmented IP packets are counted and named, not read.

**Theme G: time and latency**

### US-027: Say which clock a time comes from

**As a** support technician
**I want** every time on the page to say which clock it was read from
**So that** I do not compare two clocks without knowing it

- AC-139: The page keeps four kinds of time apart and names each wherever it is shown: SendingTime (52) and
  OrigSendingTime (122), each the clock of its sender; TransactTime (60), the clock of whoever set it; and
  the log time, the clock of whatever wrote the log or took the capture.
- AC-140: A time is shown with the precision it was written in (seconds, milliseconds, microseconds,
  nanoseconds). Nothing is rounded or padded.
- AC-141: FIX times are UTC. A log time that names its zone or offset is converted to UTC and shown with what
  was written. A log time with no zone is shown as written and takes part in no comparison with FIX times
  until the technician names its zone; the page says so once, where the times are shown.
- AC-142: A log time that has no date takes its date from the first SendingTime of the log, and moves to the
  next day each time the time of day goes back by more than 12 hours. The page says where it did this.
- AC-143: A time that cannot be read (wrong form, impossible date) is a finding on its message and takes part
  in no figure.
- AC-144: Messages whose log times go backwards, and messages of one sender whose SendingTime goes backwards,
  are pointed out, with by how much. The order of the log is never changed.

### US-028: Latency figures that can be trusted

**As a** network or connectivity engineer
**I want** latency figures that only compare times a comparison is sound for
**So that** a difference between two machines' clocks is not reported as a delay

- AC-145: For each order the page gives, where the log has log times, the time from the order to its first
  acknowledgement or rejection, and from each request to cancel or replace to its answer, measured on the
  log time alone.
- AC-146: For each session and for the log the page gives the count, the smallest, the median, the 99th
  percentile and the largest of those figures.
- AC-147: A figure between two different clocks (a SendingTime against the other party's SendingTime, a
  SendingTime against the log time) is given only under the heading "across two clocks", with a line that
  names the two clocks and says the figure includes their difference. It is never mixed into AC-146.
- AC-148: With no log time the page gives no single-clock latency and says why. It does not fall back on
  SendingTime.
- AC-149: For each sender the page gives the difference between its SendingTime and the log time (smallest,
  median, largest), as an indication of clock offset and logging delay, under the same heading as AC-147.
- AC-150: A negative figure is shown as negative and pointed out. It is not set to zero or left out.

### US-029: Midnight and the trading day

**As a** support technician
**I want** a log that runs over midnight or over several days to keep its results right
**So that** a nightly restart is not read as a fault, nor a fault as a nightly restart

- AC-151: The heartbeat and timeout results of US-016 hold over midnight UTC: an interval is the true
  difference of two times, whatever their dates.
- AC-152: The page lists the days the log covers, by SendingTime, and the filters can be narrowed to one day
  or to a range of time on a named clock.
- AC-153: The trading summary can be shown per day as well as for the whole log. The day of an execution is
  the date of its TransactTime, or of its SendingTime where it has none; the page says which it used.

### Checks added to the validation in phase 3

- AC-154 (partition): for every log of the ground truth, cutting it into files at any message boundary, and
  at any byte, gives the same results as the single file (AC-115, AC-116). Checked with generated cuts.
- AC-155 (forms): the same messages as a plain log, with a prefix, wrapped in JSON, gzip-compressed and as a
  capture give the same FIX results; only the log times and the context differ.
- AC-156 (size): the figures of AC-110 and AC-123 are measured in a real browser at the limit size as part of
  the acceptance suite.

## The public page (v3.1)

Asked for by Ubay Gonzalez on 2026-12-05: "serve the page publicly, offer english and spanish options, but with
the focus of SAFETY. I do NOT want to be hacked so the page can only go online after a THOROUGH security
assessment from all models and labs we have available, independently, from every angle". The plan and its five
decisions are in `drafts/public-page-draft.md`; he answered them on 2026-12-06.

### US-030: Read the page in English or Spanish

**As a** support technician who works in Spanish
**I want to** read the page in my language
**So that** I do not have to translate a finding before I act on it

- AC-157: A switch `English | Español` is at the top of the page. The choice is kept in the address
  (`#lang=es`, `#lang=en`) and nowhere else: the page still stores nothing (AC-021). Without a choice in the
  address the browser's first preferred language decides: Spanish when it is Spanish, English otherwise.
- AC-158: Every text of the page is in the chosen language: labels, buttons, notices, progress, errors,
  findings, the summary and the sentences of the order story. FIX field names, message type names and value
  names stay as the specification writes them, and so does the name FIX Lens.
- AC-159: Changing the language while a log is shown shows the same log in the other language without the
  technician opening it again. The view starts as for a newly opened log: filters, search, page and chosen
  order are cleared.
- AC-160: In English every text is what it was before this story; every earlier test passes unchanged.
- AC-161: Counts and sizes are written the same way in both languages (`1,204`, `95.9 MB`), and prices and
  quantities as the log writes them, so that a figure never reads differently on the two pages.
- AC-162: The two sets of texts hold the same entries. A text missing from one is a failed test, never a blank
  or an English text on the Spanish page. A translated text is put on the page as text and is never read as
  markup (TR-006).
- AC-163: The Spanish text is checked against the English by a model from another laboratory than the one
  that wrote it, for meaning, register and missing text; every difference is settled before the release.

### US-031: A public page that is safe to open

**As** the owner of the page
**I want** it on the internet only when independent reviewers have looked for every way to break it
**So that** neither a visitor nor I am harmed by it

- AC-164: A release is a folder made from a tagged commit by a script that needs no network. It holds only what
  the page needs to run, the licence and source note of the FIX dictionary, the response headers of AC-165 and a
  list of the SHA-256 of every file. Making it twice from the same commit gives the same bytes.
- AC-165: The site answers every request with a Content Security Policy that allows only the page's own files
  and no connection (no `unsafe-inline`, no `unsafe-eval`, no framing by another site), and with
  `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, a
  `Permissions-Policy` that denies every feature, and same-origin opener and resource policies.
- AC-166: On the served release, in a real browser and in both languages, opening the page and decoding a log
  by paste and by file makes no request except for the page's own files, sets no cookie and writes no storage
  (AC-098 on the public address).
- AC-167: Before the first release, and before every later one, the release passes the security gate of the
  plan: Claude, OpenAI, Qwen and DeepSeek models each assess it without seeing another's findings, together
  with the scanners and the run of hostile logs it lists. No critical, high or medium finding is left open;
  each low finding is fixed or accepted in writing by Ubay Gonzalez; each fix is checked again by two reviewers
  from different laboratories. One report holds every finding, its source, its verdict and its fix.
- AC-168: The release is first uploaded to a staging address that only Ubay Gonzalez can open, where the scans
  that send requests are run. The public upload is a second upload of the same bytes, made by him after his
  written approval of the report; the list of AC-164 shows they are the same.
- AC-169: The page says, in both languages, that nothing leaves the browser, where the FIX dictionary comes
  from and under which licence, and that the page is not affiliated with the FIX Trading Community.
- AC-170: After launch a scan of the page's dependencies runs every week and its result is reported.

## The page with a hostile log (v3.2)

The security gate of AC-167 was run on the release made from FXL-80. Nothing was found that runs a script,
sends data or stores anything. What was found is that a log built for the purpose can make the page say
something other than what the log holds (a file name that reads as another name), can make the tab stop
answering for seconds or run out of memory, and that some failures are told in the engine's English words.
The findings are G1 to G14 of `validation/public-release/findings.md`. The gate's rule (no medium finding
left open) is not met until G1 to G5 are closed. Ubay Gonzalez decided the six limits below; the numbers are
his.

An outside review of the fix round (2026-12-08, `validation/public-release/reviews/openai-verified.md`)
then found that four of the fixes were half done (a page of 200 large cards, requests for different
ranges, the fills of one order, counting that goes on after the limit), that a GapFill was read wrongly,
and nine smaller things. AC-188 to AC-205 are for them. One more limit was decided: 10,000 field rows for
one page of cards.

### US-032: The page stays readable and honest with a hostile log

**As a** support technician who opens a log somebody else sent
**I want** the page to show what the log holds, in the time and memory a normal log takes, whatever was put
in it
**So that** a crafted log can neither mislead me nor take my browser down

- AC-171: A character that changes the direction of text or cannot be seen is never shown raw: the direction
  controls (U+202A to U+202E, U+2066 to U+2069, U+200E, U+200F, U+061C), the C0 and C1 controls other than
  the separators the page handles (tab, line feed, carriage return), U+2028, U+2029, U+FEFF and a surrogate
  without its pair are shown as their code, `U+202E`. This holds for every text that comes from the input,
  wherever the page shows it: values, ids, parties, times, tags, file names, the texts of refusals.
- AC-172: A text from the input longer than 1,000 characters is shown as its first 1,000 characters and its
  whole length (`… (30,000 characters in all)`). The log is still read with the whole value; filters and
  search use the value itself.
- AC-173: No place on the page gets a text longer than 1,000 characters and that note, also where two
  values are shown together (sender and target).
- AC-174: As a second layer the places that show text of the log are set apart for direction in the style
  sheet (`unicode-bidi: isolate`), so that a character the list does not know cannot reorder the page's own
  words around it.
- AC-175: The texts added by this story are in both sets of texts; figures in them are written as in AC-161.
- AC-176: A card shows the first 2,000 fields of its message and then one line that says how many more are
  not shown. The message is still read, checked and counted in full.
- AC-177: A card lists the first 2,000 findings of its message and then says how many more there are.
  (Added by the reviewer: a message of N fields can have about 2 N findings. Agreed by Ubay Gonzalez on
  2026-12-08.)
- AC-178: A filter list shows the first 500 values and then says how many values there are.
- AC-179: The filter lists are not made again on a draw that does not change them.
- AC-180: When the same execution is in more than 20 other messages, a card names the first 20 and says how
  many there are.
- AC-181: The memory and time taken by reports of one execution grow with their number, not with its
  square.
- AC-182: Matching resend requests with their answers takes time that grows with the size of the log, not
  with the number of requests times the number of answers. What is matched does not change, but for
  AC-192. No test measures time; AC-193 says what is counted.
- AC-183: The longest line the page reads from a file is 256 MiB (268,435,456 bytes). A file with a longer
  line is refused with a text of the page, in the page's language, soon after the limit is passed. A log
  whose messages follow each other with no line end is one line; up to that size it is read as before.
- AC-184: An error the page did not expect is told with a text of the page, in the page's language. The
  engine's own message is never shown.
- AC-185: Every member of a gzip file is read (`cat a.gz b.gz` is a valid file). A damaged file is still
  refused as damaged.
- AC-186: The note about an earlier file does not stay on the page while a log opened or pasted later is
  shown.
- AC-187: The policy the page carries itself names `object-src 'none'` and `base-uri 'none'`, as the
  response header does.

- AC-188: The cards of one page together show at most 10,000 field rows. The cards are filled in order;
  a card that comes after the rows are used up shows its head and the line that says how many fields are
  not shown. Every page of cards has the whole 10,000.
- AC-189: The same for findings: at most 10,000 on one page of cards. (Added by the reviewer, as AC-177.)
- AC-190: Under the sessions table the page shows the notes of the sessions of the shown page, and the
  rules of the pairs those sessions belong to, not those of every session of the log.
- AC-191: The rows of a delimited text are cards like the others: AC-176, AC-177, AC-188 and AC-189 hold
  for them.
- AC-192: A GapFill counts for a resend request for the part of the numbers it fills that lies in the
  range asked, also when the GapFill's own number is before the range.
- AC-193: The work and the memory for resend requests with different ranges, and for the fills of one
  order, grow with the size of the log, not with its square. Tests count it (what the result holds, and
  steps of work on lists), for a log and for one twice as long; they do not measure time.
- AC-194: A finding about the totals of an order names at most ten of the messages it was worked out
  from and counts the rest; no more than those ten numbers are kept with it.
- AC-195: A log with too many messages is refused as soon as one message more than the limit has been
  counted; the refusal says the limit and one (500,001 for a file, 10,001 for a pasted log), not the
  number of messages in the whole log.
- AC-196: When several gzip files are opened, what is expanded of each before the reading begins counts
  towards the limit of 1 GiB, and the files are refused when it passes the limit.
- AC-197: The page starts its worker when it is loaded and keeps it over a change of language, so that a
  page whose files must be asked for again each time (`must-revalidate`) asks the server for nothing when
  a file is opened or the language changes.
- AC-198: `Close file` ends the worker, so that the content of the closed file is released; a new worker
  is started at once.
- AC-199: The page says `no-referrer` itself (`<meta name="referrer">`), as the response header does.
- AC-200: The release holds a written list of files. A file under `src` that is not on the list, or a
  listed file that is missing, stops the build with an error that names it.
- AC-201: A message that is not an order message (not 35=8, D, F, G, 9, H) never joins two orders into
  one; it is shown with the order its first identifier names.
- AC-202: A report left out as a repeat of an execution does not change the state shown for the order.
- AC-203: When both CompIDs of a session are equal, the direction of a message is told by the whole
  sender end (CompID, SubID, LocationID).
- AC-204: In a delimited text a line end inside a quoted cell does not end the row.
- AC-205: When a file is left out because it was chosen more than once, the page says so and names it.

**v3.3, the second fix round (2026-12-11).** After the first fix round four low findings were open, and
the reviews of Qwen and DeepSeek added two medium and four low ones (`validation/public-release/findings.md`,
`reviews/qwen.md`, `reviews/deepseek.md`). AC-206 to AC-216 are for them. The six limits of AC-212 to
AC-216 are the owner's of 2026-12-10.

- AC-206 (G19): A pasted text of more than 10,485,760 bytes is refused for its bytes alone, before it is
  split or its kind is looked for. The warning names its size and the limit, and no message count.
- AC-207 (G23): `Close file` and `Cancel` ask the worker to let go of the file. A worker that answers
  within 1 second is kept, and nothing is asked of the server. One that does not is ended and a new one
  started. A file that is opened never waits for that answer: it ends a busy or unanswered worker at
  once, as today.
- AC-208 (G6): A resend request answered in more than 20 separate runs shows the range asked, the number
  of runs and whether any number was never answered, and not the lists of numbers. The time and memory
  for such requests grow with the size of the log, not with its square.
- AC-209 (O3.7): When a trade cancel or correction stands in the log before the fill it names, the order
  list drops or corrects that fill as the trading summary does (AC-042, AC-043), and the fill's card says
  which message did it. The trading summary does not change.
- AC-210 (Q6): The policy the page carries itself names the same sources as the policy of the response
  header. It differs from it only by `frame-ancestors`, which a page cannot set for itself, and
  `upgrade-insecure-requests`, which would stop the page on a plain-HTTP host. The release cannot be
  built from a page with any other policy.
- AC-211 (Q4): The dictionary is built only from vendor files whose SHA-256 is the one recorded next to
  the pinned commit. A file that differs, or has no record, stops the build before anything is written.
- AC-212 (D2): A message of more than 100,000 fields is not decoded. It is shown as a malformed message
  that says so, and the rest of the log is read.
- AC-213 (D2): A log of more than 10,000,000 fields in its files, or more than 500,000 fields in a paste,
  is refused, and the refusal names the limit.
- AC-214 (D1): A delimited text of more than 1,000,000 cells is refused, and the refusal names the limit.
- AC-215 (D3): A gzip file of more than 10,000 members is refused. The refusal names the file and the
  limit, and it is not reported as damage.
- AC-216 (DQ2): A value of more than 64 characters is not read as a number, wherever the page reads one
  (quantities, prices, sequence numbers, group counts, BodyLength). Sums the page makes itself may be
  longer and are still shown.

From v3.3 on these sentences of earlier criteria read as the last column says; where it differs from
the text of the criterion above, the table holds.

| Where | Today | Becomes |
|---|---|---|
| Line 36 and AC-108 | the limits are bytes and messages | the field, cell and member limits are added |
| AC-016 | the warning shows "the measured size and message count" | a text over the byte limit is told its size and the limit; a log over a field or cell limit is told the limit; no count is taken in either case |
| AC-018 | a log over either limit is not decoded at all | still so for every limit of a log; a single message over 100,000 fields is the exception (AC-212) |
| AC-020 and AC-187 | the page's policy is `default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` | `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` |
| AC-066 | Qty, Price and the like: digits with an optional point and minus | the same, of at most 64 characters |
| AC-081 | the event shows which numbers were resent, gap-filled and never answered | not for a request answered in more than 20 runs (AC-208) |
| AC-185 | every member of a gzip file is read | up to 10,000 members (AC-215) |
| AC-197 | nothing is asked of the server when a file is opened or the language changes | one case is added: a file opened while the worker still has a `close` to answer starts a new worker (30 requests) |
| AC-198 | `Close file` ends the worker; a new one is started at once | `Close file` asks the worker to release the file; it is ended only as AC-207 says |
| TR-002 | the rules that make a message malformed | one more, checked first: more than 100,000 fields |
| AC-089, AC-093, AC-094 | the order's state and checks follow its reports in log order | a fill settled by an earlier cancel or correction gives no state and is not checked for CumQty and AvgPx (AC-209) |

AC-042 and AC-043 stay as approved. PRD line 39 ("served over HTTP or HTTPS") stays as approved; it is
the reason `upgrade-insecure-requests` is left out of the page's own policy.

G10 (changes to the response headers that the mutation tool reported as not caught) is not a fault: the
repository's test fails on any changed header value; the tool's report came from how it chooses the tests
to run. Nothing is changed for it.

Not in this story, by decision: millions of line breaks pasted into the browser's own text box (G11), the
time a file of 256 MiB to 1 GiB takes to read in the worker (G12), the advisories in the test tools
(G14), a pasted log read again when the language changes (O1.1), two files of the same name told apart
only by a number (O1.5), and the browser's own limits on a page it has loaded (O1.7, O3.3).

Open, waiting for Ubay Gonzalez: a fill reported after its own cancellation (O3.7). The reviewer asks for
it to be read in one pass; AC-042 and AC-043 say the corrections are read first, and FL-04 was closed on
that. Nothing was changed. And a pasted log above the size limit is still split up to 10,001 messages
before it is refused, because the one text of the refusal names both the bytes and the messages; a
refusal on bytes alone needs a new text (proposed in the report).

After this story the gate of AC-167 is run again on a new release, with the two re-checks of each fix.

## Technical Requirements

### TR-001: FIX Field Dictionary

- **Coverage:** a dictionary for FIX 4.2 and FIX 4.4, mapping each tag number to its field name and data type, and each enumerated value to its symbolic name. From v2.0 it also carries, per version and message type: the fields the message may carry, which of them are required, and its repeating groups (count field, first field, members, nesting).
- **Source:** generated by a build script from the official FIX Trading Community Orchestra files, `OrchestraFIX42.xml` and `OrchestraFIX44.xml`. They live in the `FIX Standard` folder of github.com/FIXTradingCommunity/orchestrations, are licensed Apache-2.0, and were translated from the FIX Unified Repository 2010 Edition. The repository's licence and copyright notice are kept alongside the generated file.
- **Content:** field names, types, enum values with their symbolic names, and the message structure above, only. No specification prose or descriptions are copied (Legal brief).
- **Version:** the dictionary is chosen per message from BeginString (8): `FIX.4.2` or `FIX.4.4`.
- **Size:** with the v2.0 content the page's size and load time stay within TR-005.
- **Pinning:** the source files are pinned to a specific commit of that repository, recorded in the build script, so the dictionary is reproducible.

### TR-002: Message Parsing and Framing

- **Delimiters:** fields are separated by SOH (0x01), `|`, the text `^A` or the text `<SOH>`. The delimiter is chosen per message: it is whichever of the four follows the BeginString value of that message. Only that delimiter separates fields in that message.
- **A delimiter inside a value:** when the delimiter is one of the three text forms, an occurrence of it separates fields only if a tag and `=` follow it (one or more digits, then `=`), or if it ends the CheckSum field. Any other occurrence is part of the value of the field it is in. With the SOH byte itself, every occurrence separates fields, as the protocol requires.
- **Byte counts:** in length and checksum calculations, each occurrence that separates fields counts as the single byte 0x01. An occurrence that is part of a value counts as its own bytes.
- **Text outside ASCII:** bytes are counted in UTF-8. A message whose BodyLength or CheckSum fails that way, and which has no character above U+00FF, is checked again with one byte per character (ISO-8859-1, which many FIX links use for accented names). It is valid when both match that way.
- **The one case that text cannot settle:** a value that contains the delimiter followed by digits and `=` reads as a new field. BodyLength still matches and CheckSum does not, so the message is reported with a CheckSum error.
- **Message boundaries:** a message starts at `8=FIX` and ends after its CheckSum field (`10=` followed by 3 digits). Text before `8=FIX` on a line (timestamps, direction markers) is ignored. Several messages on one line, and one message per line, are both supported.
- **Malformed:** a message is malformed if any of these holds:
    - its first three fields are not 8, 9 and 35, in that order;
    - it has no CheckSum (10) as its last field;
    - a field has no `=`;
    - a tag is not a positive integer;
    - BodyLength (9) doesn't equal the byte count from after the delimiter that ends field 9, up to and including the delimiter before `10=`;
    - CheckSum (10) doesn't equal the sum of all bytes before `10=`, modulo 256, written as 3 digits.
- **Positions:** character positions in error messages (AC-012) are positions in the pasted text, whatever the delimiter.
- **Routing:** the message type (tag 35) selects the decoder and the timeline handling.

- **v3.0:** files are read as bytes; data fields with a length field are read by their length (AC-124); a message may span two files or two TCP segments (AC-115, AC-134).

### TR-003: Session Behaviour Detection

- **v2.0:** sessions are identified as US-014 says, and sequence numbers, resends, heartbeats, restarts and rejects follow US-015 and US-016, per session and direction. Where a rule below differs from those stories, the stories apply once their tickets are built; until then the rules below describe the page.
- **Message types:** session events and order events follow the MsgType mapping in AC-008 and AC-009.
- **ExecutionReport mapping.** These are checked first:
    - **FIX 4.2**, by ExecTransType (20): `1` is TradeCancel, `2` is TradeCorrect, `3` is OrderStatus. `0`, or no tag 20, falls through to the mapping by ExecType.
    - **FIX 4.4**, by ExecType (150): `H` is TradeCancel, `G` is TradeCorrect, `I` is OrderStatus.
- **Then, by ExecType (150):**
    - `0` is Acknowledgement;
    - `1` or `2` (FIX 4.2) and `F` (FIX 4.4) are Fill;
    - `4` is Cancelled;
    - `5` is Replaced.
- **Consequence:** a FIX 4.2 report with ExecType `1` or `2` is a Fill only when its ExecTransType is `0` or absent.
- **Sequence numbers:** sequence numbers (34) are tracked separately for each direction, meaning each SenderCompID (49) / TargetCompID (56) pair.
    - A **SequenceGap** is a message whose MsgSeqNum is greater than the expected next number, which is the last MsgSeqNum seen for that direction plus one.
    - Messages with PossDupFlag (43)=Y don't advance or reset the expected number.
    - A SequenceReset (35=4) sets the expected next number to NewSeqNo (36).
    - A Logon with ResetSeqNumFlag (141)=Y, or with MsgSeqNum 1, resets the direction's expected next number to 1. So a session that starts again at 1 without the flag (a daily reset, or an engine set to reset on logout) is followed from 1, and a gap after the restart is found.

### TR-004: User Interface

- **Page:** a single-page static web app (HTML/JS, no backend), with a textarea and a "Decode" button.
- **Layout:** as US-006 describes.
- **Browsers:** current desktop Chrome, Firefox, Safari and Edge.
- **v3.0:** a file chooser and a drop area, the list of files, progress and Cancel, search, and paged lists (US-020 to US-022).
- **v3.1:** a language switch; every text comes from one of two sets of texts, English and Spanish (US-030).
- **Code structure:** the parsing, decoding and timeline logic, order grouping, the trading summary and the filters are plain JavaScript modules with no DOM access, so they can be tested without a browser.

### TR-005: Performance

- **Speed:** a 100-message log is processed in under 5 seconds, and so is a 10,000-message log of 10,485,760 bytes, measured on the logic modules.
- **Views:** for a 10,000-message log, order grouping, the trading summary and applying the filters each take under 1 second, measured on the logic modules.
- **The page:** in a current desktop browser, the first page of a 10,000-message log is on screen within 3 seconds of pressing Decode, and changing the page, a filter or the selected order redraws within 1 second. This is measured in a real browser at acceptance.
- **Baseline (2026-11-27, v1.2 with the limit lifted):** analysing 10,000 messages took 0.3 to 0.6 seconds and each view under 0.03 seconds on the logic modules; drawing all 10,000 messages at once took 11 seconds, which is why the page shows 200 at a time.
- **v2.0:** every result of v2.0 on a log of 10,000 messages stays within the limits above; field-level validation and the quantity cross-checks together add no more than half a second to Decode on the reference machine.
- **v3.0:** for a log of 500,000 messages opened as files, AC-110 and AC-123 hold. The figures at 10,000 messages stay as they are.
- **Limits:** logs up to the limits in Scope are handled without crashing. Larger logs are refused, as AC-016 to AC-018 describe.

### TR-006: Security

- **No network:** no data is sent to external servers (AC-020).
- **No persistence:** nothing is logged, cached or persisted (AC-021).
- **Output:** all output is rendered with text nodes or `textContent`, never `innerHTML` or `insertAdjacentHTML`, so pasted content can't inject markup. AC-023 also checks this.
- **Page:** no inline script or style, and no HTML attribute is ever set from pasted text (AC-033). The automated checks of AC-023 also fail the build on an inline `<script>` or `style` attribute in the page, and on `setAttribute` with a value that comes from pasted text.
- **Input:** input is framed and validated (TR-002) before decoding.
- **v2.0:** the privacy check (AC-098) and the markup check (AC-099) run in a real browser as part of the acceptance suite.
- **v3.0:** the same rules hold for files: no request, no storage, no third-party code (AC-107). The analysis may run in a worker of the page's own origin; the Content Security Policy names it.

- **v3.1:** on the internet the rules above are also enforced by the site's response headers (AC-165), and no release is uploaded before the security gate of AC-167 and the owner's written approval (AC-168). No deploy credential is kept in the harness or in any automation; uploads are made by the owner by hand.

## Success Metrics

### North Star Metric

Time from paste to understandable decode: under 5 seconds for a 100-message log.

### Leading Indicators

- Number of fields correctly decoded
- Number of session-level events correctly identified
- Number of malformed messages correctly rejected with clear error messages

### Lagging Indicators

- Reduction in time-to-diagnosis for FIX session issues (measured after 30 days of use)
- Number of support technicians using the tool weekly

## Delivery Plan

The agent delivery harness builds FIX Lens as ordered tickets. Each one goes through triage, planning, implementation, the deterministic gates, the cross-lab review and a handoff. Tickets 1 to 8 are v1.1 and are built. Tickets 9 to 16 are v1.2 and are built, with two corrections (17 and 18). Tickets 19 to 21 are v1.3. Tickets 22 to 26 are v1.4.

| # | Ticket | Depends on |
| --- | --- | --- |
| 1 | Log splitting and field parsing (TR-002 framing, delimiters, boundaries) |  |
| 2 | Malformed-message detection and error messages (US-003, TR-002) | 1 |
| 3 | FIX 4.2/4.4 dictionary generation from the Orchestra files and lookup, with enums and unknown tags (TR-001) |  |
| 4 | Field-by-field decoder (US-001 AC-003 to AC-006) | 1, 3 |
| 5 | Session timeline and sequence-gap detection (US-002, TR-003) | 1 |
| 6 | Size limits (US-004) | 1 |
| 7 | The page: textarea, Decode button, sections, safe rendering, CSP and no-retention checks (TR-004, TR-006, US-005) | 2, 4, 5, 6 |
| 8 | The dictionaries as JavaScript modules, so that the page works under its own CSP in a real browser | 7 |
| 9 | `^A` and `<SOH>` delimiters, and a delimiter inside a value (TR-002) |  |
| 10 | CancelRequest, ReplaceRequest, CancelReject, TradeCancel, TradeCorrect and OrderStatus events (AC-009, AC-010, TR-003) |  |
| 11 | Order grouping module (AC-035) |  |
| 12 | Trading summary module, with trade cancels and corrections (AC-039 to AC-048) | 10 |
| 13 | Filter module (AC-050 to AC-052, AC-056) | 11 |
| 14 | The presentation: layout, cards, timeline rows, summary strip, themes, the not-started message (US-006, AC-024) | 9, 10 |
| 15 | The order story on the page (US-007) | 11, 14 |
| 16 | The trading summary and the filters on the page (AC-049, AC-053 to AC-055) | 12, 13, 15 |
| 17 | Correction to 13: the Account filter keeps a message outside all orders that carries the Account, whatever its type | 13 |
| 18 | Correction to 15 and 16: styles for the order banner, the order links, the trading summary and the filters | 16 |
| 19 | Limits of 10,485,760 bytes and 10,000 messages, with performance tests at that size (AC-016, TR-005) |  |
| 20 | Paging module: which messages are on a page, and the page line (AC-057, AC-058, AC-060) |  |
| 21 | Paging on the page: the page line and buttons, the timeline and the cards in step, the return to the first page (US-010) | 19, 20 |
| 22 | Order grouping within the parties, and finding the order of a message (AC-035, AC-036) |  |
| 23 | Trading summary: executions identified with their executing party; cancels and corrections applied wherever the execution stands (AC-041 to AC-043) |  |
| 24 | A Logon with MsgSeqNum 1 restarts the expected number (TR-003) |  |
| 25 | Messages with single-byte text outside ASCII are valid (TR-002) |  |
| 26 | On the page: an id button opens the order of its message; figures round a half up (AC-036, AC-045) | 21, 22 |

Phase 2 (v2.0) is delivered in six steps and step 3b (added 2026-11-29), in this order. Each step gets its part of the technical design approved, its ground truth and hidden acceptance tests written, and then its tickets, numbered from 27 as they are written.

| Step | Stories | Tickets (estimate) |
| --- | --- | --- |
| 1. Dictionary and validation | US-011, US-013 | 5 to 6 |
| 2. Groups | US-012 | 2 to 3 |
| 3. Sessions and sequence numbers | US-014, US-015 | 5 to 6 |
| 3b. Readers | US-019 | 5 |
| 4. Heartbeats and restarts | US-016 | 3 |
| 5. Order state and cross-checks | US-017, US-018 | 6 to 8 |
| 6. Privacy and markup checks | AC-098, AC-099 | 1 to 2 |

Phase 3 (v3.0) is delivered in these steps, in this order. Each step gets its part of the technical design approved, its ground truth and hidden acceptance tests
written, and then its tickets, numbered from FXL-61 as they are written.

| Step | Stories | Tickets (estimate) |
| --- | --- | --- |
| 0. Measurement in a real browser once step 1 is designed (no ticket; reviewer's work) | decision 2 | 0 |
| 1. Reading files in pieces, off the main thread, with progress and Cancel | US-020 | 4 to 5 |
| 2. Several files, rotation, gzip | US-021 | 3 to 4 |
| 3. Search and paged lists | US-022 | 3 |
| 4. Data fields by length; logging prefixes | US-023, US-024 | 2 to 3 |
| 5. JSON | US-025 | 2 |
| 6. Clocks and precision | US-027, US-029 | 3 to 4 |
| 7. Latency | US-028 | 2 to 3 |
| 8. Network captures | US-026 | 3 to 4 |

The public page (v3.1, US-030 and US-031) is delivered between steps 3 and 4: the two languages, then the release folder, then the security gate, then the upload by the owner. About 4 to 6 tickets, numbered from FXL-76.

About 22 to 28 tickets. At the pace of phase 2 that is roughly two to three days of queue time.

The test with real FIX logs and a deployment have not happened. Ubay started phase 2 before them (2026-11-28, "v2.0 approved, start phase 2") and phase 3 as well (2026-12-02).

## Risks and Mitigations

### Risk 1: FIX Dictionary Completeness

- **Risk:** the dictionary may not cover every field used in real logs, such as custom or user-defined tags.
- **Mitigation:** generate the dictionary from the official FIX 4.2 and 4.4 Orchestra files, and show unknown tags as "Unknown tag X" with their raw values. The FIX Trading Community notes that these files are frozen, and that some FIX 4.2 repeating-group identities were aligned with later versions. That doesn't affect top-level field and enum lookup.

### Risk 2: Performance with Large Logs

- **Risk:** the tool may be slow, or crash, with large logs.
- **Mitigation:** hard limits of 10,485,760 bytes and 10,000 messages; linear-time parsing; the page draws one page of 200 messages at a time; performance tests on the logic modules at the limits.

### Risk 3: Malformed Message Handling

- **Risk:** malformed messages could crash the tool or produce wrong output.
- **Mitigation:** framing checks (TR-002) before decoding, malformed messages isolated from the rest, and clear errors with their positions.

### Risk 4: The Trading Summary Is Read as a Position Report

- **Risk:** a technician treats the net figure as the client's position.
- **Mitigation:** the note of AC-048 under the table. The figures cover the executions in this log only, and a log that starts mid-session is missing earlier ones (AC-044 reports the cancels and corrections that point outside the log).

### Risk 5: Hidden Tests Tied to the Old Page Structure

- **Risk:** the v1.1 acceptance tests describe the v1.1 page, so the presentation ticket would be reported as a regression.
- **Mitigation:** the harness gains a way to retire named hidden tests on purpose (harness change D19) before ticket 14 is loaded.

### Risk 6: Identifiers Are Scoped by CompID Only (until the v2.0 session tickets are built)

- **Risk:** v1.4 tells parties apart by SenderCompID and TargetCompID. A drop-copy session that carries the orders of two clients who reuse a ClOrdID still merges them, and sessions that differ only by SubID are still one.
- **Mitigation:** phase 2 (session identity and order identity in depth). The validation found every result right on logs where the identifiers of different parties do not collide.

### Risk 7: The Session Rule Guesses Wrong (AC-075)

- **Risk:** the page separates sessions by SubID where the counterparty does not, or the reverse, and invents or hides gaps.
- **Mitigation:** the rule used is shown for each CompID pair and can be overridden.

### Risk 8: Validation Noise

- **Risk:** real venues break the specification in small ways every day; a page full of findings hides the one that matters.
- **Mitigation:** findings never change validity, and they can be filtered and counted. The real-log test should be repeated on v2.0 for this.

### Risk 9: The Dictionary Grows

- **Risk:** required fields and groups for two versions add to the page's size and load time.
- **Mitigation:** measured in the technical design, and held to TR-005.

### Risk 10: Cross-checks on Partial Logs

- **Risk:** most pasted logs start mid-session, so a check would report a difference that is only missing history.
- **Mitigation:** AC-094 and AC-095 say what was not checked instead of inventing a finding.

### Risk 11: Memory at the Limit

- **Risk:** Messages held as objects with every field fill a browser tab at about 500,000 messages (measured: 5,572 MB at a million).
- **Mitigation:** the design keeps the file and, for each message, only the fields the analysis needs (measured: about 1,700 MB at 500,000 messages); step 0 measures it in a real browser, and the limit falls to 250,000 if that says so.

### Risk 12: The Hidden Tests Assume a Paste

- **Risk:** The acceptance suite calls the logic modules with one string.
- **Mitigation:** the reading in pieces is added beside the present entry point, which stays and keeps its tests.

### Risk 13: Latency Read as Fact

- **Risk:** A figure across two clocks looks as exact as one on a single clock.
- **Mitigation:** AC-147 keeps them under separate headings and AC-148 refuses the fallback.

### Risk 14: Capture Formats Are Wide

- **Risk:** Capture formats are wide.
- **Mitigation:** AC-138 names what is not read instead of guessing, and the step is last.

## Dependencies

- **FIX Trading Community Orchestra files** (`OrchestraFIX42.xml` and `OrchestraFIX44.xml`, in github.com/FIXTradingCommunity/orchestrations, Apache-2.0): the source for the field dictionary
- **Internal web server:** for deploying the static web app
- **Real FIX logs:** for testing before deployment (provided by the support team)

## Approvals

- **BRD:** Approved by Risk Committee (2026-11-24). Refreshed for the extended functionality of v1.2; the refresh was approved on 2026-11-26. Refreshed on 2026-11-27 for the phased plan (phases 1 to 4) and the limits of v1.3; approved by Ubay Gonzalez on 2026-11-27 without a new round with the role reviewers ("it is autoapproved").
- **PRD:** v1.2 approved by Ubay Gonzalez (2026-11-26). v1.1 approved by Ubay Gonzalez (2026-11-25).
- **Technical Design:** v1.2 approved by Ubay Gonzalez (2026-11-26) (see the child page FIX Lens - Technical Design). It replaces v1.1, which was approved under delegation on 2026-11-25. The v1.3 changes were approved by Ubay Gonzalez on 2026-11-27.
- **PRD v1.3:** approved by Ubay Gonzalez on 2026-11-27 ("approved", in answer to the request to approve PRD v1.3 and technical design v1.3). He had set the change the same day: "10000 is the max for now", "v1.3 is fine".
- **PRD v1.4:** approved by Ubay Gonzalez on 2026-11-27 ("v1.4 approved"). Scope approved by Ubay Gonzalez on 2026-11-27 ("as recommended", in answer to the recommendation to fix FL-01, FL-02, FL-03, FL-04, FL-05, FL-13 and FL-15 in phase 1).
- **PRD v2.0:** approved by Ubay Gonzalez on 2026-11-28 ("v2.0 approved, start phase 2"), in answer to the draft of the same day with its six decisions recommended. The phasing (themes C, D and E in phase 2) he had agreed on 2026-11-27.
- **PRD v2.0, theme F (US-019, step 3b):** approved by Ubay Gonzalez on 2026-11-29 ("approved fhe readers draft"), in answer to the draft of the same day. He had asked for it the same day: "lets decouple the frontend from the backend from the best of our ability to plug other protocols formats of input and even stuff that isnt FIX so that we can reuse pieces for decoding and summarising orders history files".
- **PRD v3.0:** approved by Ubay Gonzalez on 2026-12-02 ("approved"), in answer to the request of the same day to approve or correct the draft and its six decisions, each with a recommendation. The phasing (themes A, B and G in phase 3) he had agreed on 2026-11-27; he chose to continue with FIX Lens on 2026-12-02 ("1"). The limit of 500,000 messages in place of 1,000,000 he set the same day ("go with the recommendation"), in answer to the measurements and the three limits offered, 500,000 recommended.
- **PRD v3.1 (the public page, US-030 and US-031):** asked for by Ubay Gonzalez on 2026-12-05 (quoted in the section); the plan and its five decisions agreed by him on 2026-12-06 ("1. fine. 2 suggest. 3 ok. 4 I think you can handle it. 5 agreed"). AC-169 was added by the reviewer when writing this section and is not in the plan he saw; it waits for his word.
- **PRD v3.2 (the page with a hostile log, US-032):** written from the findings of the security gate. The six limits (2,000 fields, 1,000 characters, 500 entries, 20 reports, the characters shown as codes, the longest line) were proposed by the reviewer on 2026-12-07; Ubay Gonzalez answered "go on". Set by the reviewer afterwards and agreed by him on 2026-12-08 ("yes", "to both"), together with the list of permitted test edits (`validation/public-release/permitted-test-edits.md`): the longest line is 256 MiB, not the 16 MiB first proposed (16 MiB refuses logs with no line ends); 2,000 findings per card (AC-177); 10,000 field rows and 10,000 findings per page of cards (AC-188, AC-189); and the changes to design sections 57 and 70 (the worker is started with the page and kept over a language change; session notes and pair rules are those of the shown page of sessions).
- **PRD v3.3 (the second fix round, AC-206 to AC-216):** drafted by the reviewer on 2026-12-10 from the open findings of the security gate. The owner had decided on 2026-12-09 that all open low findings are fixed, on 2026-12-10 the two designs (the order list follows the summary; Close asks the worker and ends it after a second) and the six limits. Approved by Ubay Gonzalez on 2026-12-11 ("Yes, approve", in answer to the question whether he approves the PRD v3.3 additions and design sections 88 to 90 as drafted for tickets FXL-87 to FXL-92). He permitted the 76 existing test lines of `validation/public-release/permitted-test-edits-2.md` in the same answer ("Yes, permit").
- **Implementation:** v1.2 is built: tickets 1 to 18 are on the trusted main (2026-11-27), with 173 of 173 acceptance tests passing. It has not yet been tested with real logs or deployed. v1.3 is pending.
