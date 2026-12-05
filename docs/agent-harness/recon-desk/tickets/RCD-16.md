+++
key = "RCD-16"
title = "The operator confirms a suggested pair"
rank = 16
blocked_by = ["RCD-15"]
labels = []
+++
Technical design section 18, section 17 (`PAIRED_BY_OPERATOR`), section 21 (the pair route, an event's actor)
and section 22 (`0010_operator_pairs.sql`). PRD AC-061.

`POST /api/v1/breaks/{id}/pair` with `{"with": <break id>}`, operator only, as section 18 says. It answers 404
`NOT_FOUND`, then 409 `DAY_BEING_MATCHED`, then 409 `NOT_SUGGESTED`, the first that applies. A body without an
integer `with` answers 422 `PARAMETER_INVALID` naming `with`. On success, in one transaction: the operator pair
is stored with the executions' current versions; both breaks close `PAIRED_BY_OPERATOR` with their suggestions
cleared; each gets a `CLOSED` event with the operator's account as actor and detail
`{"reason": "PAIRED_BY_OPERATOR", "with": <other id>}`; the day is asked to be matched. The answer is 200 with
the break of `{id}`.

In `match_day`, before outcomes, an operator pair that has not ended ends when either execution is cancelled
(`CANCELLED`), its version differs from the one confirmed (`CHANGED`), or a live execution exists on the other
side under either key (`PAIRED_BY_KEY`). An operator pair that has not ended makes both keys `AGREE` and is
written to `pairs` with basis `OPERATOR`. When it ends, the two keys are matched as usual and their breaks
reopen if they do not agree.

Acceptance criteria
- AC1: Confirming a suggestion closes both breaks `PAIRED_BY_OPERATOR`, each with a `CLOSED` event by
  `operator` and the detail above, and answers 200 with the break. After matching, the day has one more pair,
  with basis `OPERATOR`, and no open break for those keys.
- AC2: Confirming breaks that are not each other's suggestion answers 409 `NOT_SUGGESTED` and changes nothing.
  An unknown id or `with` answers 404. The viewer gets 403. Confirming the same pair again answers 409
  `DAY_BEING_MATCHED` until the day is matched, then 409 `NOT_SUGGESTED`.
- AC3: While the day is being matched (loaded, not matched yet), confirming answers 409 `DAY_BEING_MATCHED`.
- AC4: Matching again with nothing changed keeps both breaks closed, writes no event and keeps the pair.
- AC5: A correction to either execution ends the operator pair (`CHANGED`), and the next match reopens both
  breaks with `REOPENED` events. A cancel of either ends it (`CANCELLED`). The surviving key's break reopens,
  and the cancelled one stays closed.
- AC6: An internal execution loaded later under the broker execution's exec id ends the pair
  (`PAIRED_BY_KEY`), and the keys are matched as usual.
- AC7: Every earlier test passes; the only change allowed is accepting `PAIRED_BY_OPERATOR` and an actor other
  than `service`. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/matching.py`, `src/recondesk/api/breaks.py`, new
`src/recondesk/migrations/0010_operator_pairs.sql`, and tests.
