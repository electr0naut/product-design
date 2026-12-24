# RCD-4: BLOCKED for a human

## RCD-4 · reviewer (t_418f688e) is blocked (needs_input)

Reason: RCD-4: 0 proven, 1 blocking-unproven, 2 notes, 0 skipped for budget; $4.5204 (see review.json)

Head the latest gates ran on (full sha): `6c47f6c8654d8509229503ed565e90f54a619374`

Host records for this load: gates x1, review x1, approval x0.

Fix passes: no fix pass

Latest gates: passed True; missing ACs []

## Latest review (cost $4.5204, decision {'blocking': [], 'blocking_unproven': ['F1'], 'notes': ['F2', 'F3']})
- F1 [high, conf 95] src/recondesk/csvfile.py:170 `_rows` uses `csv.reader` with Python's default field size limit of 131,072 characters and does not catch `csv.Error`. A file well within the byte limit that has one longer field makes `read` raise `_csv.Error`. It should ignore an unknown column or reject only the bad record.
- F2 [medium, conf 72] src/recondesk/csvfile.py:170 `csv.reader` runs in its default non-strict mode, so quoting that breaks RFC 4180 is silently accepted. An unterminated quote swallows every following line into one field, and text after a closing quote is joined onto the value.
- F3 [medium, conf 70] src/recondesk/csvfile.py:275 The `INVALID_VALUE` message names the column and quotes the value, but does not say which rule the value broke.
- F1: proven=None (test failed with '_csv.Error: field larger than field limit (131072)', not an assertion) test `tests/test_csvfile_long_field.py::test_long_field_in_an_unknown_column_is_ignored`
