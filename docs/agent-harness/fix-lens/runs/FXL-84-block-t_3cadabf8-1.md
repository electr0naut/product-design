# FXL-84: BLOCKED for a human

## FXL-84 · implementer (t_3cadabf8) is blocked (needs_input)

Reason: AC12 forbids editing an existing assertion that conflicts with AC10: test/filework.test.js:1008 expects the uncapped count (3,273), but the required count at a limit of 3,000 is 3,001. Please authorize replacing that one assertion with expect(messages).toBe(3001); all 17 new tests passed, and the candidate is preserved in local commit cedce99.

Head: the gates have not run on this ticket.

Host records for this load: gates x0, review x0, approval x0.

Fix passes: no fix pass
