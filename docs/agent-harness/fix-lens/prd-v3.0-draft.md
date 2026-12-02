# FIX Lens PRD v3.0 (phase 3): DRAFT, not approved

**Status:** draft by the reviewing session, 2026-12-02, for Ubay Gonzalez to read and correct. Nothing in it is
approved, designed or ticketed. The approved PRD is `prd.md` (v2.0) and it is unchanged. When this draft is
approved, its stories are merged into `prd.md` as v3.0 and the technical design follows.

**Basis:** `phase-2-scope.md` (phase 3 is themes A, B and G, agreed by Ubay on 2026-11-27), the validation
brief (`validation/BRIEF-original.md`, points 9 to 14), and Ubay's choice of 2026-12-02 to continue with FIX
Lens ("1", to the option "more FIX Lens work").

**What is built:** v2.0 complete (tickets FXL-1 to FXL-60): FIX 4.2 and 4.4, one pasted log of at most 10,000
messages and 10,485,760 bytes, field validation, sessions, order states and cross-checks, readers, paging.

**Still not done from phase 1:** Ubay's own test with real FIX logs, and a deployment. This draft does not
depend on either.

## Decisions for Ubay before this can be approved

| # | Question | Recommendation | Why |
|---|---|---|---|
| 1 | Does the tool stay a page that runs entirely in the browser? | Yes | The promise "nothing you paste is sent, stored or logged" is what the Risk Committee approved. A browser can read local files in pieces without uploading them. A companion program would need a new BRD basis, an installer and a security review |
| 2 | How large a log? | 1,000,000 messages or 1,073,741,824 bytes of log text, over all the files opened together. Paste stays at 10,000 messages | A day of a busy session fits in it. **Measured on 2026-12-02 (below): today's analysis does not fit a browser tab at that size,** so the limit is reachable only with the redesign of step 1. If the redesign cannot hold it, I come back before any ticket |
| 3 | Which compressed files? | gzip (`.gz`) only | The browser decompresses gzip itself, so no library is added. zip, bzip2 and zstd would each bring third-party code into a page whose rule is to carry none |
| 4 | PCAP captures in phase 3? | Yes, as the last step, for unencrypted TCP only | It is the largest single item of theme B and the only one with a binary format. Last means it can be dropped without touching the rest. An encrypted stream is named as such and not read |
| 5 | A log's own timestamp that names no time zone | Shown as written, and not compared with FIX times until the technician names its zone | FIX times are UTC. Guessing the zone of a log line gives latencies that are wrong by whole hours and look precise |
| 6 | Order of delivery | Files and size first (A), then input forms (B), then time (G), PCAP last | A changes how the page works inside; B and G both build on it. G needs the timestamps that B's forms bring |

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
- So a million messages needs the result kept as the file's bytes and an index, with a message decoded only
  when it is shown. That is step 1 of the delivery plan. The page figures (AC-110, AC-123) are still to be
  measured in a real browser once step 1 has a design.
- **The cheaper alternative:** a limit of 250,000 messages needs no such redesign of the analysis, only
  reading off the main thread (about 25 s, 1,400 MB). I still recommend a million: rotated files of a whole
  day are the case theme A exists for.

## What changes for the technician

- **Files (theme A).** The technician opens or drops log files instead of pasting: one file or several, plain
  or gzip, up to a million messages. Rotated files are read as one log. The page stays usable at that size:
  it shows progress, can be cancelled, and every list is paged and searchable.
- **Input forms (theme B).** Lines with a logging prefix, FIX messages wrapped in JSON, and network captures
  are read as FIX logs. Data fields with a length are read by their length.
- **Time (theme G).** Every time the page shows says which clock it comes from. Latency figures are given
  only where the clocks allow, and say so where they do not.

## Out of scope for v3.0

- Phase 4: FIX 5.0 SP2 over FIXT 1.1, venue dictionaries, market data.
- Logs above the limit of decision 2, and anything that runs outside the browser.
- Compressed formats other than gzip (decision 3). Archives holding several files.
- Encrypted captures, UDP, and captures that need a key to read (decision 4).
- Reading a file that is still being written (following a live log).
- Export (PDF, CSV), repair or resending: unchanged from v2.0.

## Theme A: large logs and files

### US-020: Open log files

**As a** support technician
**I want to** open a log file from my machine instead of pasting it
**So that** I can read the logs I actually have, which are files too large to paste

- AC-106: The page takes files by a file chooser and by dropping them on the page. Pasting works as before,
  with the limits of v2.0.
- AC-107: A file is read inside the page. No part of it is sent anywhere or written to any browser storage;
  the privacy check of AC-098 covers files.
- AC-108: The limit for files is 1,000,000 messages or 1,073,741,824 bytes of log text, counted over all the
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
**I want to** search a log of a million messages and move through its results a page at a time
**So that** the answer I am after is not buried

- AC-120: A search box finds messages by text in the raw message, by `tag=value`, and by message number. The
  result is a filter like the others (US-009): it narrows the timeline and the cards and combines with them.
- AC-121: The list of orders, the list of sessions, the findings and the trading summary are each shown a
  page at a time when they are longer than 200 rows, with the page line of AC-058.
- AC-122: The list of orders can be sorted by first message, by last message and by state, and searched by
  any of its ids.
- AC-123: TR-005 holds at the limit size, with these figures: the first page is on screen within 60 seconds
  of opening a log of 1,000,000 messages; changing the page, a filter, the search or the selected order
  redraws within 2 seconds. Both are confirmed or corrected by the measurement of decision 2 before approval
  of the technical design.

## Theme B: more input forms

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

## Theme G: time and latency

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

## Checks added to the validation in phase 3

- AC-154 (partition): for every log of the ground truth, cutting it into files at any message boundary, and
  at any byte, gives the same results as the single file (AC-115, AC-116). Checked with generated cuts.
- AC-155 (forms): the same messages as a plain log, with a prefix, wrapped in JSON, gzip-compressed and as a
  capture give the same FIX results; only the log times and the context differ.
- AC-156 (size): the figures of AC-110 and AC-123 are measured in a real browser at the limit size as part of
  the acceptance suite.

## Technical requirements that change

- **TR-002 (parsing and framing):** read from bytes for files; data fields by length (AC-124); messages
  across file and segment boundaries.
- **TR-004 (user interface):** file chooser and drop area, the file list, progress and Cancel, search, paged
  lists.
- **TR-005 (performance):** the figures of AC-110 and AC-123 at 1,000,000 messages; the v2.0 figures at
  10,000 messages stay as they are.
- **TR-006 (security):** unchanged rules, extended to files: no request, no storage, no third-party code. The
  analysis may run in a worker of the page's own origin; the Content Security Policy names it.

## Delivery plan

Each step gets its part of the technical design approved, its ground truth and hidden acceptance tests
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

About 22 to 28 tickets. At the pace of phase 2 that is roughly two to three days of queue time.

## Risks added

- **Memory at the limit.** A million messages held as objects do not fit a browser tab (measured: 5,572 MB).
  Mitigation: the design keeps the file's bytes and an index, not an object per field; step 0 measures it in
  a real browser, and the limit falls if that says so.
- **The hidden tests assume a paste.** The acceptance suite calls the logic modules with one string.
  Mitigation: the reading in pieces is added beside the present entry point, which stays and keeps its
  tests.
- **Latency read as fact.** A figure across two clocks looks as exact as one on a single clock. Mitigation:
  AC-147 keeps them under separate headings and AC-148 refuses the fallback.
- **Capture formats are wide.** Mitigation: AC-138 names what is not read instead of guessing, and the step
  is last.
