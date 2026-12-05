+++
key = "RCD-14"
title = "A price tolerance per broker"
rank = 14
blocked_by = ["RCD-13"]
labels = []
+++
Technical design section 17 ("Tolerance"), section 20 and section 22 (`0008_tolerance.sql`). PRD AC-050 to AC-053.

Prices agree when `abs(broker price - internal price) <= tolerance`, with tolerance 0 for a broker that has no
setting. A key that agrees only because of the tolerance is a pair with basis `TOLERANCE` and its
`price_difference`. A mismatch lists `price` only when the difference is over the tolerance. `match_day`
reads the tolerance once, at its start.

Routes: `GET /api/v1/brokers`, `GET /api/v1/brokers/{broker}` and `PUT /api/v1/brokers/{broker}/tolerance`,
as section 20 says. A change records `{"old_tolerance", "new_tolerance", "changed_by", "changed_at"}` and asks
every day of that broker to be matched again. Section 19's exception for signed-off days lands with RCD-17.
Setting the value the broker already has records nothing and matches nothing.

Acceptance criteria
- AC1: With tolerance `0.01`, broker price 72.51 and internal price 72.50 agree as a `TOLERANCE` pair with
  `price_difference` `"0.01"`; broker 72.50 and internal 72.51 give `"-0.01"`; 72.52 against 72.50 is a
  `MISMATCH` listing `price`. A difference equal
  to the tolerance agrees.
- AC2: A key that differs in price and in quantity, with the price within tolerance, is a `MISMATCH` listing
  `quantity` only.
- AC3: `PUT` answers 200 with the broker, and the broker's days are matched again: an open price mismatch
  within the new tolerance closes `RESOLVED_BY_DATA`. Lowering the tolerance reopens it.
- AC4: `GET /api/v1/brokers/{broker}` lists the changes oldest first, with the operator's account as
  `changed_by`; the first change has `old_tolerance` `"0"`. Setting the same value again adds no change.
- AC5: `price_tolerance` of `-1`, `abc`, `1e3`, a number instead of a string, or a missing key answers 422
  `TOLERANCE_INVALID`; a broker name with a lower-case letter answers 422 `PARAMETER_INVALID`.
- AC6: The viewer gets 403 on the `PUT`; the viewer can read both `GET` routes.
- AC7: `GET /api/v1/brokers` lists every broker that has a day or a setting, sorted, with its tolerance.
- AC8: Every earlier test passes unchanged. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/matching.py`, a new `src/recondesk/api/brokers.py`,
`src/recondesk/app.py`, new `src/recondesk/migrations/0008_tolerance.sql`, and tests.
