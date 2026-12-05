+++
key = "RCD-18"
title = "Late data lifts a sign-off and marks breaks late"
rank = 18
blocked_by = ["RCD-17"]
labels = []
+++
Technical design section 19 ("Late data") and section 17 ("Changes"); `breaks.late` in migration
`0012_late.sql` (section 22). PRD AC-072.

When `match_day` runs on a signed-off day and changes anything (a break event written, or a different set of
pairs), it sets `signoff_id` to null and `changed_by_load` to the day's `last_load_id`. Every break it opens or
reopens in that run gets `late = true`, and a break once late stays late. A run that changes nothing leaves the
sign-off in effect. A break adds `"late"`.

Acceptance criteria
- AC1: A signed-off day receives a broker execution with no internal one. After matching, `signed_off` is
  false, `changed_after_signoff` true, `changed_by_load` that load's id, and the new break has `late` true.
- AC2: A load of repeats only for a signed-off day leaves it signed off.
- AC3: A correction that keeps every key agreeing but turns a pair from `EXACT` to `TOLERANCE` lifts the
  sign-off, and no break is late. A correction that changes only `executed_at` (not compared) changes nothing
  and leaves the sign-off in effect.
- AC4: The day can then be signed off again once its breaks are closed: the sign-offs route lists two,
  `changed_after_signoff` becomes false and `changed_by_load` null. The late break stays `late` after it
  closes.
- AC5: Breaks opened before the sign-off, or on a day never signed off, have `late` false.
- AC6: Every earlier test passes; a test that compares a break's exact keys changes only to accept `late`. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/matching.py`, `src/recondesk/api/breaks.py`, new
`src/recondesk/migrations/0012_late.sql`, and tests.
