+++
key = "FXL-70"
title = "The File filter hides malformed messages like every other filter"
rank = 70
blocked_by = ["FXL-69"]
labels = []
+++
Technical design section 63 (AC-117) and PRD AC-054. The `File` filter "narrows like the other filters
(US-009)", and while any filter is set or an order is selected, malformed messages are not shown (AC-054).
After FXL-69, when `File` is the only filter set, the malformed messages of the chosen file are still shown
as cards (and counted in the pages). With any other filter, or `File` together with another filter, they
are hidden, as AC-054 says.

This ticket changes `src/present.js` only, and its tests, below.

**The rule.** While a filter is set (`File` included) or an order is selected, no malformed message is
shown, on the cards or in the pages, whichever filters are set. With no filter and no order, every malformed
message is shown at its place, as today, with its file and line when there is more than one file.

Acceptance criteria
- AC1: With more than one file, choosing a file in the `File` filter shows only that file's valid messages
  that pass the other filters; no malformed message is shown, and the pages count only what is shown.
- AC2: Setting `File` back to `All`, with no other filter and no order, shows every message again, malformed
  ones included, at their places.
- AC3: With one file, and for a paste, nothing changes.
- AC4: Every existing test passes without being changed, except a test that expects a malformed message to
  be shown while the `File` filter is set, which changes only as far as needed to expect it hidden. No other
  test is changed or removed.
