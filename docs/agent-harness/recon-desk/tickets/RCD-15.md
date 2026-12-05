+++
key = "RCD-15"
title = "Suggest a pair for two missing breaks that fit only each other"
rank = 15
blocked_by = ["RCD-14"]
labels = []
+++
Technical design section 17 ("Suggestions") and section 22 (`0009_suggestions.sql`). PRD AC-060 and AC-062.

After the outcomes of a match are known, the day's open `MISSING_INTERNAL` breaks (with their live broker
executions) are compared with its open `MISSING_BROKER` breaks (with their live internal executions). A broker
execution B and an internal execution I fit when order id, side, symbol and currency are the same text,
quantity is the same value and the prices agree within the broker's tolerance. Each of the two breaks is
suggested to the other only when I is the only fit for B and B is the only fit for I. Otherwise the suggestion
is null. Setting or clearing a suggestion writes no event and is not a change in the sense of section 17.

A break adds `"suggested_pair"`: the other break's id, or null.

Acceptance criteria
- AC1: A broker execution `B7` and an internal execution `I7` that fit each other, with different exec ids,
  give a `MISSING_INTERNAL` and a `MISSING_BROKER` break, each suggesting the other.
- AC2: Two internal executions that both fit one broker execution give no suggestion to any of the three.
- AC3: A fit that differs only in price within the tolerance is suggested; one over the tolerance is not.
- AC4: When one of the two breaks closes, or a new execution makes the fit not unique, the next match clears
  both suggestions and writes no event.
- AC5: A `MISMATCH` break is never suggested and never gets a suggestion.
- AC6: Every earlier test passes; a test that compares a break's exact keys changes only to accept
  `suggested_pair`. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/matching.py`, `src/recondesk/api/breaks.py`, new
`src/recondesk/migrations/0009_suggestions.sql`, and tests.
