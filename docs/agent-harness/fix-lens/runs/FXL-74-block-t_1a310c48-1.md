# FXL-74: BLOCKED for a human

## FXL-74 · implementer (t_1a310c48) is blocked (needs_input)

Reason: FXL-74 requires #order-tools between #search-form and #summary, but AC6 forbids changing the existing test at test/page.test.js:697 that requires #summary to immediately follow #search-form. All other 980 tests pass. Please authorize updating that one assertion or revise the placement requirement; the candidate is preserved in FXL-74/candidate.patch.

Head: the gates have not run on this ticket.

Host records for this load: gates x0, review x0, approval x0.

Fix passes: no fix pass
