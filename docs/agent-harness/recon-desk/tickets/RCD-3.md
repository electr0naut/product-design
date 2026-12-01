+++
key = "RCD-3"
title = "Values: exact decimals, dates and times"
rank = 3
blocked_by = ["RCD-2"]
labels = []
+++
Technical design section 3. New pure module `src/recondesk/values.py`; it imports only the standard library.

- `parse_decimal(text) -> Decimal | None`: a `decimal.Decimal` when `text` matches
  `^[0-9]{1,18}(\.[0-9]{1,8})?$` in full, else `None`.
- `write_decimal(value: Decimal) -> str`: no exponent, no trailing zeros after the point, no point when
  nothing follows it.
- `parse_date(text) -> date | None`: `YYYY-MM-DD` exactly (ten characters, ASCII digits), a real date.
- `write_date(value) -> str`.
- `parse_time(text) -> datetime | None`: `YYYY-MM-DDTHH:MM:SS`, then optionally `.` and 1 to 6 digits, then
  `Z`. A real date and time. The result is timezone-aware, in UTC.
- `write_time(value: datetime) -> str`: the same form, in UTC whatever the zone of `value`; the fraction
  without trailing zeros, and left out with its point when zero. A naive `value` raises `ValueError`.

None of these ever builds a `float`.

Acceptance criteria
- AC1: `parse_decimal` returns a Decimal for `0`, `100`, `100.50`, `0.00000001`, `000.100` and
  `123456789012345678.12345678`, and `None` for the empty string, `.5`, `5.`, `-1`, `+1`, `1e3`, `1,000`,
  ` 1`, `1 `, `1.123456789` (nine decimals), `1234567890123456789` (nineteen digits), `1.2.3`, `NaN`, `١٢`
  (non-ASCII digits) and `1\n`.
- AC2: `write_decimal` gives `100` for `100.00`, `72.5` for `72.50`, `0` for `0.000`, `0.00000001` unchanged,
  `100` for `Decimal("1E+2")`, and `123456789012345678.12345678` unchanged.
- AC3: `parse_decimal("0.1") + parse_decimal("0.2") == parse_decimal("0.3")`, and
  `parse_decimal("100") == parse_decimal("100.00")`.
- AC4: `parse_date` accepts `2026-12-01` and `2028-02-29`, and returns `None` for `2026-02-29`, `2026-13-01`,
  `2026-1-01`, `20261201`, `2026-12-01 `, and `2026-12-01T00:00:00Z`.
- AC5: `parse_time` accepts `2026-12-01T09:30:00Z`, `2026-12-01T09:30:00.5Z` and
  `2026-12-01T09:30:00.123456Z`, and returns `None` for `2026-12-01T09:30:00` (no `Z`),
  `2026-12-01T09:30:00+00:00`, `2026-12-01 09:30:00Z`, `2026-12-01T24:00:00Z`, `2026-12-01T09:30:60Z`,
  `2026-12-01T09:30:00.Z`, `2026-12-01T09:30:00.1234567Z` and `2026-12-01t09:30:00z`.
- AC6: `write_time` gives `2026-12-01T09:30:00Z` for a zero fraction, `2026-12-01T09:30:00.5Z` for half a
  second, `2026-12-01T09:30:00.123456Z` unchanged, and `2026-12-01T08:30:00Z` for 09:30 at UTC+1. A naive
  datetime raises `ValueError`.
- AC7: The source of `values.py` contains no call to `float(` and imports only from the standard library.

Files expected to change: new `src/recondesk/values.py` and `tests/test_values.py`. No existing file is
expected to change.
