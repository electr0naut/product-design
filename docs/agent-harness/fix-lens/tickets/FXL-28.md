+++
key = "FXL-28"
title = "The form of a value: checkValue and isDecimal"
rank = 28
blocked_by = ["FXL-27"]
labels = []
+++
A new pure module, `src/validate.js`, with the check of one value against its data type (PRD v2.0 AC-064,
AC-066, AC-067; technical design v2.0 section 18, "The checks on a value"). Nothing on the page changes with
this ticket; FXL-29 runs the check over each message and FXL-31 uses `isDecimal`.

`checkValue(beginString, tag, value)` returns the name of a rule, or `null` when the value is fine:

1. An empty value is `empty_value`, for every tag, known or not, in every version. Nothing else is checked
   on it.
2. A tag the dictionary does not have, or an unsupported BeginString: `null`.
3. With `kind = baseType(beginString, tag)` (FXL-27):
   - `MultipleValueString`: the value is split at every single space. An empty part (a leading, a trailing
     or a double space) is `bad_format`. Otherwise, when the field has a code set, a part that is not in it
     is `not_in_code_set`.
   - any other field with a code set: a value that is not in it is `not_in_code_set`. Its form is not
     checked as well.
   - a field with no code set: `bad_format` when the value does not have the form of `kind`:

| `kind` | Form |
|---|---|
| `int` | `-?[0-9]+` |
| `Length`, `SeqNum`, `NumInGroup` | `[0-9]+` |
| `Qty`, `Price`, `PriceOffset`, `Amt`, `float` | `-?([0-9]+(\.[0-9]*)?|\.[0-9]+)` |
| `char` | exactly one character |
| `Boolean` | `Y` or `N` |
| `UTCTimestamp` | `YYYYMMDD-HH:MM:SS` or `YYYYMMDD-HH:MM:SS.sss`, a real date and time |
| `UTCTimeOnly` | `HH:MM:SS` or `HH:MM:SS.sss`, a real time |
| `UTCDateOnly`, `UTCDate`, `LocalMktDate` | `YYYYMMDD`, a real date |
| anything else | any value |

Each form is the whole value: digits are the ASCII digits 0 to 9 only, and a space, a sign `+`, an exponent,
`0x`, a thousands separator or a line end anywhere in the value fails it. A real date has a month 01 to 12
and a day that the month has in that year, with leap years by the Gregorian rule (2024 and 2000 have a 29
February; 2100 and 2023 do not). A real time has an hour 00 to 23, a minute 00 to 59 and a second 00 to 60
(a leap second). A fraction of a second is exactly three digits, or there is none.

`isDecimal(value)` returns true when the value has the form of the `Qty` row, and false for anything else,
the empty value included.

`src/validate.js` and a new `test/validate.test.js` are expected to change. `src/dictionary.js` is used, not
changed. No existing test changes.

Acceptance criteria
- AC0: `src/validate.js` exports `checkValue(beginString, tag, value)` and `isDecimal(value)`; both are pure
  and read nothing but the dictionary.
- AC1: `checkValue("FIX.4.4", 38, v)` is `null` for `100`, `100.`, `.5`, `0.50`, `-3`, `007` and is
  `bad_format` for `1e3`, `0x10`, ` 100`, `100 `, `+100`, `1,000`, `0b11`, `Infinity`, `NaN`, `.`, `-` and
  `1.2.3`. `isDecimal` is true and false for the same values.
- AC2: MsgSeqNum 34 (`SeqNum`) and BodyLength 9 (`Length`) take digits only: `-1`, `1.0` and `1e3` are
  `bad_format`. A field of type `int` also takes a leading minus: ListSeqNo 67 takes `5` and `-5`, and not
  `1.0` or `+5`.
- AC3: A `char` field with no code set takes exactly one character: OptAttribute 206 takes `A` and `7`,
  and `AB` is `bad_format`. The dictionary gives every Boolean field a code set of `Y` and `N`, so
  PossDupFlag 43 takes those two, and `y`, `1` and `YES` are `not_in_code_set`.
- AC4: SendingTime 52: `20261128-10:00:00` and `20261128-10:00:00.123` are fine, as are a second of `60`
  and `20240229-00:00:00`. `20261128-10:00:00.1`, `20261128-10:00:00.123456`, `20261128 10:00:00`,
  `20261128-24:00:00`, `20261128-10:60:00`, `20261128-10:00:61`, `20261328-10:00:00`, `20260230-10:00:00`,
  `20230229-10:00:00`, `21000229-10:00:00` and `2026-11-28T10:00:00` are `bad_format`.
- AC5: Date and time-only fields follow the same rules: in FIX 4.4 TradeDate 75 (`LocalMktDate`) takes
  `20261128` and not `20261131` or `2026-11-28`; MDEntryDate 272 is a `UTCDateOnly` in FIX 4.4 and a
  `UTCDate` in FIX 4.2, and is checked the same way in both.
- AC6: A field of any other type (`String`, `data`, `Currency`, `Exchange`, `Country`, `MonthYear`,
  `DayOfMonth`, `Percentage`) takes any value that is not empty.
- AC7: A field with a code set is checked against the code set only: Side 54 takes `1` and not `X` or `11`
  (`not_in_code_set`).
- AC8: ExecInst 18: `1`, `1 6` and `G 1 6` are fine; `1 ZZ` is `not_in_code_set`; `1  6`, ` 1` and `1 ` are
  `bad_format`.
- AC9: A tag the dictionary does not have (for example 9999, or 20 in FIX 4.4) gets `empty_value` for an
  empty value and `null` for any other; an unsupported BeginString the same. Text such as `constructor` or
  `__proto__` is an ordinary value.
