# FIX Lens: draft of design section 42 (not approved)

**Status: draft of 2026-11-29, not approved.** Section 37 describes the delimited reader and section 41 left
its page details to FXL-47. Ubay Gonzalez said on 2026-11-29 that the guessed columns of section 37 will do
for now ("2 yes for now"). This draft settles what section 37 leaves open; it was found by building the
reader once by hand. Ticket FXL-47 and its hidden tests are written to it. On approval it goes into the
technical design as section 42; FXL-47 is not loaded before that.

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
| Place in the list | After the FIX reader. `detect` reads the header from the first 4,096 characters |
| The trading summary's note | Unchanged (section 41): it still says `ExecID` and `execution reports` |

Not decided here, because the guess cannot tell: number formats with a decimal comma or thousands separators
(they are shown as written and left out of the sums like any value that is not a number, AC-097), time zones,
and exports with one line per order instead of one per event. They wait for a real file.
