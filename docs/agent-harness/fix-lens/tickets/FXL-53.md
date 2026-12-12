+++
key = "FXL-53"
title = "Exact decimals: a module for quantities, prices and their sums"
rank = 53
blocked_by = ["FXL-52"]
labels = []
+++
Quantities, prices and their sums must be exact decimals, not binary floating point (PRD v2.0 AC-097;
technical design v2.0 section 43). This ticket adds the module. Nothing uses it yet: the trading summary
moves to it with FXL-54.

New pure module `src/decimal.js`. It imports `isDecimal` from `src/validate.js` and nothing else. It never
converts a value to a JavaScript number: the arithmetic is done on `BigInt`.

- `parse(value)` returns a **Decimal** when `isDecimal(value)` is true, otherwise `null`. A Decimal holds a
  whole number of units and a scale, the number of digits after the point **as written**: `100.50` has
  scale 2, `100` and `5.` have scale 0, `.5` has scale 1. The other functions take and return Decimals;
  how one is held is the module's own business.
- `ZERO` is the Decimal of `0`.
- `add(a, b)`, `subtract(a, b)` and `multiply(a, b)` are exact, whatever the size of the values.
- `compare(a, b)` is `-1`, `0` or `1` by value: `1.50` and `1.5` compare `0`.
- `text(d)` is the exact value as a string: no exponent, no trailing zeros after the point, no point when
  nothing is left after it, a leading `0` before the point, a `-` for a value below zero. Zero is `0`,
  never `-0`.
- `shown(d)` returns `{ text, rounded }`: the value with at most 8 decimals. With 8 or fewer it is
  `text(d)` and `rounded` is `false`. With more it is rounded to 8 decimals, a half away from zero, written
  as `text` writes, and `rounded` is `true` when a digit other than zero was lost.
- `quotient(a, b)` returns `{ text, rounded }` for `a / b` rounded to 8 decimals, a half away from zero,
  written as `text` writes; `rounded` is `true` when the division is not exact at 8 decimals. It returns
  `null` when `b` is zero.
- `agrees(reported, numerator, denominator)` is `true` when `reported` differs from
  `numerator / denominator` by less than one unit of the last decimal place `reported` was written with
  (scale 2: by less than 0.01; scale 0: by less than 1). It is `false` when `denominator` is zero. It
  divides nothing: the comparison is made on whole numbers.

Acceptance criteria
- AC0: `parse` returns a Decimal for `0`, `100.50`, `-3.25`, `.5`, `5.`, `-.5` and `000.100`, and `null`
  for the empty string, ` 1`, `+1`, `1e3`, `0x10`, `1,000`, `1.2.3`, `-`, `.`, `null`, `undefined` and the
  number `5`.
- AC1: `text` gives `100.5` for `100.50`, `100` for `100.00`, `0.5` for `.5`, `5` for `5.`, `0` for `-0.0`,
  and `123456789012345678901234567890.000000000000000000001` unchanged.
- AC2: `0.1 + 0.2` is `0.3`; `9007199254740993 + 2` is `9007199254740995`; `1 - 1.25` is `-0.25`;
  `1.5 × -2.5` is `-3.75`; `71.25 × 1500` is `106875`.
- AC3: `shown` gives `{ text: '1.12345679', rounded: true }` for `1.123456785`, `-1.12345679` for
  `-1.123456785`, `{ text: '2', rounded: true }` for `1.999999995`, `{ text: '1.12345678', rounded: false }`
  for `1.1234567800`, and `{ text: '0', rounded: true }` for `-0.000000001`.
- AC4: `quotient` gives `{ text: '3.10715', rounded: false }` for `34.17865 / 11`,
  `{ text: '0.33333333', rounded: true }` for `1 / 3`, `-0.66666667` for `-2 / 3`, `-2.5` for `10 / -4`,
  and `null` for `1 / 0` and `1 / 0.00`.
- AC5: with the fills giving `100126 / 1000`, `agrees` is `true` for a reported `100.13`, `100.12`,
  `100.126` and `100.1260`, and `false` for `100.11`, `100.14` and `100.1261`. It is `true` for `100`
  against `1009 / 10` and `false` for `101` against `1000 / 10`.

Files expected to change: new `src/decimal.js` and new `test/decimal.test.js`. No existing file and no
existing test is expected to change.
