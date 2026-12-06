+++
key = "FXL-33"
title = "A char field takes a single space"
rank = 33
blocked_by = ["FXL-28"]
labels = []
+++
A correction to `checkValue` in `src/validate.js` (PRD v2.0 AC-066; technical design v2.0 section 18, "The
checks on a value": a `char` is "exactly one character (one code point)"). A space is a character, so a
`char` field whose value is one space is fine. Today `checkValue` returns `bad_format` for it.

The text of FXL-28 said that a space anywhere in the value fails every form. That sentence is right for
the number, date and time forms and wrong for `char`; this ticket puts `char` right and changes nothing
else.

Acceptance criteria
- AC0: `checkValue("FIX.4.4", 206, " ")` and `checkValue("FIX.4.2", 206, " ")` (OptAttribute, a `char`
  with no code set, value one space) return `null`.
- AC1: For the same field, `A`, `7` and `é` still return `null`; two spaces and `AB` still return
  `bad_format`; an empty value still returns `empty_value`.
- AC2: A space still fails the other forms: OrderQty 38 with `1 0` and ListSeqNo 67 with ` 5` return
  `bad_format`, and ExecInst 18 (a `MultipleValueString`) with one space returns `bad_format`.

Files expected to change: `src/validate.js` and `test/validate.test.js`. No existing test is expected to
change; the new cases are added.
