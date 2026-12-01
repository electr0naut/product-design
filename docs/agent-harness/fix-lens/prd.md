# Product Requirements Document: FIX Lens

**Product:** FIX Lens
**Version:** 2.0 (phase 2)
**Status:** v2.0 was approved by Ubay Gonzalez on 2026-11-28 ("v2.0 approved, start phase 2"), with the six decisions of its draft taken as recommended. v1.4 is built; v2.0 is built theme by theme (see the delivery plan), and until a theme's tickets land the page behaves as v1.4 for it. v1.4 was approved by Ubay Gonzalez on 2026-11-27 ("v1.4 approved"); its scope, seven findings of the validation, he had approved the same day ("as recommended"). v1.3 was approved by Ubay Gonzalez on 2026-11-27. v1.2 was approved at Gate 3 on 2026-11-26.
**BRD Status:** Approved by Risk Committee (2026-11-24). Refreshed on 2026-11-27 for the phased plan and the limits of v1.3; that refresh was approved by Ubay Gonzalez.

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
- **Input:** raw FIX logs pasted into a textarea. Fields may be separated by SOH, by `|`, or by the text `^A` or `<SOH>`, as terminals and log viewers show the SOH byte.
- **Output:** a field-by-field decode with the findings of field-level validation, the sessions of the log, a session behaviour timeline, a summary of the log, a trading summary per symbol, filters, and a view of a single order, all viewable in the browser. The timeline and the decode are shown a page of messages at a time.
- **Max log size:** 10,485,760 bytes (UTF-8) or 10,000 messages.
- **Error handling:** malformed messages are rejected gracefully, with clear error messages.
- **Data handling:** in-memory processing only. No retention, no logging, no caching.
- **Delivery:** static web app (HTML/JS, no backend), served over HTTP or HTTPS. Opening the file from disk is not supported, and the page says so (AC-024).

### Out of Scope (Proof of Concept)

- FIX 5.0 support.
- Reading log files, and logs larger than the limits above. Later phases are outlined in the BRD (refresh of 2026-11-27).
- Export functionality (PDF, CSV).
- Conditional field rules of the specification ("required when OrdType is Limit"). They are prose in the specification, not data. Required fields, data types, code sets and repeating groups are in scope (US-011, US-012).
- Repair or resending of anything: the page only reads.
- Matching one execution seen on several feeds across different executing parties' ids (a drop copy that renumbers ExecIDs). v2.0 tells apart what the ids allow (AC-096) and says when it cannot.
- JSON, TCP and PCAP input, venue dictionaries, time zones and latency, market data (phases 3 and 4).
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
- **Code structure:** the parsing, decoding and timeline logic, order grouping, the trading summary and the filters are plain JavaScript modules with no DOM access, so they can be tested without a browser.

### TR-005: Performance

- **Speed:** a 100-message log is processed in under 5 seconds, and so is a 10,000-message log of 10,485,760 bytes, measured on the logic modules.
- **Views:** for a 10,000-message log, order grouping, the trading summary and applying the filters each take under 1 second, measured on the logic modules.
- **The page:** in a current desktop browser, the first page of a 10,000-message log is on screen within 3 seconds of pressing Decode, and changing the page, a filter or the selected order redraws within 1 second. This is measured in a real browser at acceptance.
- **Baseline (2026-11-27, v1.2 with the limit lifted):** analysing 10,000 messages took 0.3 to 0.6 seconds and each view under 0.03 seconds on the logic modules; drawing all 10,000 messages at once took 11 seconds, which is why the page shows 200 at a time.
- **v2.0:** every result of v2.0 on a log of 10,000 messages stays within the limits above; field-level validation and the quantity cross-checks together add no more than half a second to Decode on the reference machine.
- **Limits:** logs up to the limits in Scope are handled without crashing. Larger logs are refused, as AC-016 to AC-018 describe.

### TR-006: Security

- **No network:** no data is sent to external servers (AC-020).
- **No persistence:** nothing is logged, cached or persisted (AC-021).
- **Output:** all output is rendered with text nodes or `textContent`, never `innerHTML` or `insertAdjacentHTML`, so pasted content can't inject markup. AC-023 also checks this.
- **Page:** no inline script or style, and no HTML attribute is ever set from pasted text (AC-033). The automated checks of AC-023 also fail the build on an inline `<script>` or `style` attribute in the page, and on `setAttribute` with a value that comes from pasted text.
- **Input:** input is framed and validated (TR-002) before decoding.
- **v2.0:** the privacy check (AC-098) and the markup check (AC-099) run in a real browser as part of the acceptance suite.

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

The test of v1.4 with real FIX logs and a deployment have not happened. Ubay started phase 2 before them (2026-11-28, "v2.0 approved, start phase 2").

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
- **Implementation:** v1.2 is built: tickets 1 to 18 are on the trusted main (2026-11-27), with 173 of 173 acceptance tests passing. It has not yet been tested with real logs or deployed. v1.3 is pending.
