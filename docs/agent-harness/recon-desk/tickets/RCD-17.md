+++
key = "RCD-17"
title = "Sign off a day"
rank = 17
blocked_by = ["RCD-16"]
labels = []
+++
Technical design section 19 (everything except "Late data"), section 21 (sign-off routes, a day's new keys)
and section 22 (`0011_signoff.sql`). PRD AC-070, AC-071, AC-073 and the sign-off rule of AC-052.

`POST /api/v1/days/{broker}/{trade_date}/signoff`, operator only, no body. It refuses with 404 `NOT_FOUND`,
409 `DAY_BEING_MATCHED`, 409 `ALREADY_SIGNED_OFF` or 409 `DAY_HAS_OPEN_BREAKS` (`details.open_breaks`, the
count), the first that applies, in that order. Otherwise it answers 201 with the day.
`GET /api/v1/days/{broker}/{trade_date}/signoffs` lists the sign-offs oldest first, as a JSON array, each
`{"id", "signed_by", "signed_at"}`, not paged. An unknown day answers 404.

A day adds `"signed_off"`, `"signed_off_at"`, `"signed_off_by"`, `"changed_after_signoff"` (false until RCD-18)
and `"changed_by_load"` (null until RCD-18). `days.last_load_id` is set whenever a load asks for the day to be
matched. A tolerance change no longer asks for signed-off days to be matched again.

Acceptance criteria
- AC1: A matched day with no open breaks signs off: 201, `signed_off` true, `signed_off_by` `operator`,
  `signed_off_at` set; the sign-offs route lists one.
- AC2: A day with two open breaks answers 409 `DAY_HAS_OPEN_BREAKS` with `details.open_breaks` 2, and stays
  not signed off.
- AC3: Signing off again answers 409 `ALREADY_SIGNED_OFF`.
- AC4: A day loaded and not yet matched answers 409 `DAY_BEING_MATCHED`; an unknown day answers 404; the
  viewer gets 403.
- AC5: Changing the broker's tolerance does not rematch a signed-off day: its breaks and counts stay. Its other,
  not signed-off days are matched again.
- AC6: Every earlier test passes; a test that compares a day's exact keys changes only to accept the new keys. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/api/days.py`, `src/recondesk/ingest.py`,
`src/recondesk/api/brokers.py`, new `src/recondesk/migrations/0011_signoff.sql`, and tests.
