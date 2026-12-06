+++
key = "RCD-4"
title = "Read and validate a file"
rank = 4
blocked_by = ["RCD-3"]
labels = []
+++
Technical design section 4 and the PRD's "File Format". New pure module `src/recondesk/csvfile.py`: it imports
`values`, `errors` and the standard library, never `psycopg` or `fastapi`.

`read(data: bytes) -> FileResult`. `FileResult` has `records`, the accepted records in file order, and
`rejections`, in line order. A whole-file refusal raises `ApiError` with the status and code of the table in
section 4, checked in that table's order.

A `Record` is a frozen dataclass with `line`, `record_type`, `broker`, `trade_date` (a `date`), `exec_id`,
`order_id`, `side`, `symbol`, `quantity` and `price` (Decimals), `currency`, `executed_at` (an aware
datetime). A `Rejection` is a frozen dataclass with `line`, `column` (a column name or `None`), `code` and
`message`.

The constants `MAX_BYTES = 20_971_520` and `MAX_RECORDS = 100_000` are module attributes, and `read` uses
them at call time (tests lower them).

Rules, all from section 4: RFC 4180 CSV; a byte order mark at the start is skipped; a line with nothing on it
is skipped and is not a record; values are not trimmed; header names are matched exactly and extra columns
are ignored; `line` is the line a record starts on, the header being line 1, and a quoted value that contains
a line break counts its lines. A record gets at most one rejection, the first of: `FIELD_COUNT`; then, column
by column in the order of the format table, `REQUIRED`, `INVALID_VALUE` or `MUST_BE_EMPTY`; then
`NOT_SUPPORTED_YET` for `CORRECT` and `CANCEL`, for which only `record_type`, `broker`, `trade_date`,
`exec_id` and `ref_exec_id` are checked first. "Printable ASCII, no spaces" means every character is from
`!` (0x21) to `~` (0x7E).

A rejection's message is one sentence that names the column (when there is one) and quotes the value at
fault cut to its first 40 characters.

Acceptance criteria
- AC1: A file with the twelve columns and two valid `NEW` records returns two records with the right types
  (`trade_date` a date, `quantity` a Decimal equal to the text, `executed_at` aware and in UTC), lines 2 and
  3, and no rejection. The same file with the columns in another order, with an extra column `note`, with CRLF
  line ends, and with a byte order mark, each give the same two records.
- AC2: `FILE_TOO_LARGE` (413) when the data is one byte over `MAX_BYTES`, and not when it is exactly
  `MAX_BYTES`. `FILE_NOT_UTF8` (422) for the bytes `b"\xff\xfe"` anywhere. `FILE_EMPTY` (422) for no bytes,
  for only blank lines, for a byte order mark alone, and for a header with no record.
- AC3: `HEADER_DUPLICATE_COLUMN` when `symbol` appears twice, with `details.columns == ["symbol"]`; a
  duplicated unknown column is not an error. `HEADER_MISSING_COLUMN` when `currency` and `side` are absent,
  with `details.columns == ["side", "currency"]`. A header with both faults gives `HEADER_DUPLICATE_COLUMN`.
  A header name with different letter case (`Symbol`) is a missing column.
- AC4: `FILE_TOO_MANY_RECORDS` when the records are one over `MAX_RECORDS` (test with it lowered to 3), and
  not at exactly `MAX_RECORDS`. Blank lines do not count.
- AC5: A line with one field too few or too many is rejected `FIELD_COUNT` with `column` `None`; the records
  around it are accepted.
- AC6: `INVALID_VALUE` on the right column for each of: `record_type` `new`; `broker` `brk-1`, `broker` of 17
  characters; `trade_date` `2026-02-30`; `exec_id` with a space, `exec_id` of 65 characters; `order_id` with a
  tab; `side` `Buy`; `symbol` of 33 characters; `quantity` `0`, `0.0`, `-5` and `1e3`; `price` `-1` and
  `1.123456789`; `currency` `eur` and `EURO`; `executed_at` without `Z`. `price` `0` and `quantity`
  `0.00000001` are accepted.
- AC7: `REQUIRED` on the right column when a `NEW` record leaves `order_id`, `side`, `symbol`, `quantity`,
  `price`, `currency` or `executed_at` empty, and when any record leaves `record_type`, `broker`,
  `trade_date` or `exec_id` empty. `MUST_BE_EMPTY` on `ref_exec_id` when a `NEW` record gives one.
- AC8: A record with two faults (`side` `Buy` and `currency` `eur`) gets one rejection, for `side`. A record
  with an invalid `broker` and the wrong field count gets `FIELD_COUNT`.
- AC9: A `CANCEL` record with a valid `ref_exec_id` and the other columns empty is rejected
  `NOT_SUPPORTED_YET` on `record_type`. A `CORRECT` record with an empty `ref_exec_id` is rejected `REQUIRED`
  on `ref_exec_id`. A `CANCEL` record with `trade_date` `nope` is rejected `INVALID_VALUE` on `trade_date`.
- AC10: A value quoted with `"` that contains a comma, a doubled quote or a line break is read as one value;
  a record after a two-line quoted value has the right `line`. A value with a leading space is not trimmed
  (so ` BUY` is `INVALID_VALUE`).
- AC11: A rejection message for a value of 60 characters contains its first 40 characters and not its 41st
  to 60th.
- AC12: The source of `csvfile.py` imports neither `psycopg` nor `fastapi`.

Files expected to change: new `src/recondesk/csvfile.py` and `tests/test_csvfile.py`. No existing file is
expected to change.
