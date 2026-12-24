# FXL-47: the gates passed, but the runner cannot complete the card (the report is too large for one argument)

**I changed nothing:** no card, no code, no state.

## What happened
- The gatekeeper pass began 12:07:39. At **12:15:58:** `harness.reviewer error: [Errno 7] Argument list too long: 'docker'`; the unit failed and `OnFailure=` was triggered. **That is the quiet spell:** `STATE.md` last rewritten 11:55:54.
- Later passes succeed and log `idle; idle` (runner-status ok at 12:31), because the card is no longer `ready`: it still reads **running**, claimed at 12:07. At 12:32 I saw no gates or test process for it in the container.

## Cause
`gates.json` says **`passed: true`**. `gatekeeper.py` (about line 159) then calls `kanban complete ... --metadata json.dumps(report)`: **the whole report as one command-line argument, 203,281 bytes.** Linux limits one argument to **131,072**.
- `mutation` is 197,289 of it; **`mutation.survivors` alone 188,363.** Without `mutation` the report is 5,978 bytes.
- It has been growing: the same measure was 100,703 for FXL-45 and 73,870 for FXL-46.
- The reviewer's `complete` (`reviewer.py`, about line 1369) passes its report the same way (smaller today, not measured here).
- The host record of this gates run was written before the failing call.

## What I expect next (read from the code, not observed)
The claim runs out at **12:37:45**. The pass gives the attempt back as soon as the gates command returns, **before** the failing call, so the "already attempted once" guard would not stop it. If the board then makes the card `ready` again, the runner would run the gates again (about 8 minutes) and fail the same way. I do not know whether Hermes's own retry limit would block the card first. **An unblock or retry alone would meet the same limit** unless the report is smaller.

## For the fix (yours to choose; a kit change and a deploy, with this card running or parked)
Pass the card a summary (leave out or cap `mutation.survivors`; the full report is in the host record and the run folder), and cap any other report passed on a command line. A call that fails after the gates should also end the card as blocked with the reason, not as a failed pass. **Mind the order:** `harness-deploy` refuses while a card is running, and this one reads as running, so it probably needs to be blocked or held first, which is a decision of yours.
