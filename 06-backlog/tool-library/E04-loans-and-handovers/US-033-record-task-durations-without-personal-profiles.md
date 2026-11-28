---
id: US-033
title: Record task durations without personal profiles
epic: E04
traces_to: [BR-007, NFR-006, NFR-013]
depends_on: [US-001, US-003, US-007, US-029, US-030, US-031, US-066]
components: [Web Client, Lending Module, Localisation Module, /api/task-timings, TaskTiming]
creates: [/api/task-timings, TaskTiming]
priority: Should
estimate: M
status: Draft
---

# US-033: Record task durations without personal profiles

**As a** lending-point administrator, **I want** task durations recorded without personal analytics profiles, **so that** I can compare handover and cataloguing times with their targets.

## Acceptance Criteria
- [ ] Given a volunteer completes a tool addition, check-out or check-in, when the save is confirmed, then one timing is recorded with only a record ID, task type, duration and date.
- [ ] Given a stored timing, when its data is inspected, then it has no person, account, member, tool, loan, session or device identifier, and no free text. No optional tracker or external analytics service is used.
- [ ] Given recorded timings, when an MFA-verified administrator views the summary, then it shows the count and median for each task type, with the targets of under 2 minutes to add a tool and under 30 s per check-out or check-in. A task with no data says so instead of showing zero.
- [ ] Given saving the timing fails, when the underlying task has already succeeded, then the task stays confirmed, the volunteer's flow is not blocked and no duration is invented.
- [ ] Given a retried timing request with the same `Idempotency-Key`, or a request with an unknown task type, extra fields or an invalid duration, when it is processed, then a retry creates no duplicate and invalid input is refused.
- [ ] Given a volunteer, member or administrator without a verified second factor, when they request the summary, then it is refused. Only volunteers, including MFA-verified administrators, can record timings.

## Technical Notes
- **`/api/task-timings`:** `POST` (volunteer, CSRF and `Idempotency-Key`); `GET` (Adm+MFA). The design leaves the request body generic, so it must be typed, with extra fields forbidden, before this story is built.
- **`TaskTiming`:** `id`, `task`, `duration_ms`, `recorded_on`. It deliberately has no person identifier.
- **Lending Module:** validates and summarises. The Web Client measures time and sends it separately from the task's save, so timing never delays or rolls back a handover.
- **Comparison:** the 15 s comparison with the current method needs a manual baseline. Timed observation is still required.

## Tasks
- [ ] Add the conditional `TaskTiming` migration.
- [ ] Define the typed request and summary schemas in the OpenAPI contract, then add `GET` and `POST /api/task-timings` with authorisation, validation and idempotency in the Lending Module.
- [ ] Add non-blocking Web Client timing for tool addition, both check-out paths and check-in.
- [ ] Build the administrator summary view with counts, medians, targets and Spanish and Catalan strings.
- [ ] Add tests for data minimisation (stored fields, logs and audit events), roles, invalid input, retries, median calculation and a failed timing save.

## Open Questions
- Start and end points are not defined, including whether handover time includes acknowledgement. Assumption: timing runs from opening the task's flow to the confirmed save. Acknowledgement time is reported separately and also in the total, once its timing points are agreed. This may need separate task types.
- NFR-013's tool-addition target covers a prepared label and any photo. Assumption: timings do not tell these cases apart. Timed observation checks the exact conditions.
- Handling of abandoned, interrupted or failed tasks is not settled. Assumption: only successfully completed tasks are recorded, so the summary must not be read as showing failure rates.
- It is not settled whether reserved and walk-in check-outs need separate figures, or what date range the summary covers. Assumption: one check-out type and all retained records.
- The idempotency record holds an actor ID and result ID for 24 hours (design proposal), which could temporarily link a timing to a person. Assumption: the privacy review must approve this, or this operation must retry safely without keeping the link. Request logs and timestamps must also be checked for indirect linking. With very few volunteers, date and task type alone may identify someone.
- Reservation time (under 1 minute) is not covered because this story is limited to handover and cataloguing.
- The retention period for timings is not set. If US-029 is cut in a re-scope, remove it from `depends_on`. If this story is not funded, use the manual method (T-13).
