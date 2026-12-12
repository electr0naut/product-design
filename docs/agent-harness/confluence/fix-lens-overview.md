# FIX Lens

FIX Lens is an internal browser tool for FIX support and client onboarding technicians. It reads FIX logs,
pasted or opened as files, and shows every message field by field, the sessions and their sequence numbers,
the story of each order, and what was bought and sold. It runs entirely in the page: nothing you paste or
open is sent anywhere, stored or logged.

## Status

Phase 3 is built (4 December 2026): logs opened as files, one or several, plain or gzip, up to 500,000 messages or 1 GB. All 942 hidden acceptance tests pass on the built code. It has not yet been tried on real FIX logs from support, and it is not deployed.

| Document | Version | Approved |
|---|---|---|
| BRD (Gate 2) | refreshed for v1.3 | Risk Committee 2026-11-24; refresh by Ubay Gonzalez 2026-11-27 |
| PRD | 3.0 (phase 3) | Ubay Gonzalez 2026-12-02 |
| Technical Design | sections 1 to 67 | each part by Ubay Gonzalez, dates in the page header |

## User guide

### Reading a log

- **Paste** a log into the box and press **Decode**. Up to 10,000 messages or 10 MB.
- **Open a log file** with the button, or drop files anywhere on the page. Up to 500,000 messages or 1 GB of
  log text over all the files opened together. A bar shows how far reading has got; **Cancel** stops it at
  once, and **Close file** clears the page.
- **Several files at once** (for example a log rotated into `app.log.1`, `app.log.2`, ...) are read as one
  log. They are put in time order by the first SendingTime in each file; files without one come last, by
  name. A message cut by the end of one file and finished in the next is one message. The list of files
  under the file line shows each file's size, messages and first and last time; **Earlier** and **Later**
  change the order, and the files are read again in it.
- **Gzip files** (`.gz`) are read as they are, alone or among other files. A damaged gzip file is named, and
  **Read the other files** reads the rest of the set without it.
- The same file chosen twice is read once.

### What the page shows

- **Summary**: the reader used (FIX, or a delimited order-history file with a header row), the number of
  messages, valid and malformed, sequence gaps, orders and messages with findings.
- **Sessions**: one row per session, with messages each way, first and last time, gaps, sequence numbers
  too low, resends, rejects, restarts and late heartbeats. Where two sessions share CompIDs, a button reads
  them as one session or separates them by SubID and LocationID.
- **Orders**: every order with its session, terms, state, filled quantity and average price. Pick one to see
  its whole story; **Show all messages** goes back.
- **Trading summary**: bought, sold, average prices and net per symbol, in exact decimals, each execution
  counted once after trade cancels and corrections.
- **Filters**: by account, CompIDs and SubIDs, session, findings only and, with several files, by file.
  **Clear filters** removes them.
- **Timeline**: the session and order events of the messages shown.
- **Message cards**: each message field by field (tag, field name, value and its meaning), with repeating
  groups indented, findings against the FIX specification marked, and links between related messages. With
  several files each card names its file and line. Long logs are shown 200 messages at a time.
- A malformed message is shown with what is wrong and where: its line and column in the file (and the file
  name with several files), or its position in a paste.

### Limits

- FIX 4.2 and 4.4 dictionaries; other versions are decoded without field names.
- Reads only what it is given: no network, no connection to any FIX engine, nothing sent.
- Network captures (`.pcap`) are not read yet.

## Documents

- Gate 1: Ideation
- Seven-role analysis (Gate 2): executive, compliance, legal, finance, technology and security, risk and
  operations briefs
- BRD (Gate 2)
- PRD
- Technical Design
