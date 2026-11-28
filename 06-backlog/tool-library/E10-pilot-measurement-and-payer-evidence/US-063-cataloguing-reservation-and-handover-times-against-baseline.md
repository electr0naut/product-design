---
id: US-063
title: Cataloguing, reservation and handover times against baseline
epic: E10
traces_to: [BR-028, NFR-004, NFR-010]
depends_on: [US-008, US-019, US-023, US-024, US-025, US-026, US-062]
components: [PilotEvidence, OpsToolkit, WebClient, Lending, PrimaryDatabase, pilot-metrics, POST /api/v1/loans, "POST /api/v1/loans/{id}/return"]
priority: Must
estimate: M
status: Draft
---

# US-063: Cataloguing, reservation and handover times against baseline

**As a** product owner, **I want** cataloguing, reservation and handover times, **so that** I can check the speed targets against a baseline.

## Acceptance Criteria
- [ ] Given a successful live check-out or check-in with `task_duration_ms`, when it is saved, then one `task_timing` record is stored without member names, and a retry with the same idempotency key does not add another.
- [ ] Given observed baselines and timed samples for cataloguing, reservation, check-out and check-in, when they are loaded, then each keeps its task type, timing method and time. Cataloguing includes any photo and attaching a prepared label.
- [ ] Given timing samples, when the `pilot-metrics` query runs, then it shows each median and sample count against these targets: cataloguing under 2 min, registered member reservation under 1 min, and check-out and check-in each under 30 s and no more than 15 s longer than their baseline.
- [ ] Given required acknowledgements, when times are reported, then acknowledgement time is shown. When the acknowledgement happens at the desk, it is included in check-out time.
- [ ] Given backdated or test records, or a failed save, when speed measures are calculated, then none of them adds a sample to the medians.
- [ ] Given a task has no samples or no baseline, when the report runs, then the affected comparison shows "not measurable". A required timing check that was missed is shown as "incomplete".

## Technical Notes
- `PilotEvidence` uses kinds `task_timing` and `baseline`. Its `data` is typed per kind and holds no member names.
- `task_duration_ms` is defined only for `POST /api/v1/loans` and `POST /api/v1/loans/{id}/return`. `WebClient` measures it and `Lending` accepts it.
- `task_duration_ms` measures application screen time only. Cataloguing through label attachment and comparison with the current method need observation.
- `/api/v1/pilot-metrics` is deferred. Results come from the `OpsToolkit` `pilot-metrics` framework from US-062.
- A missing or failed timing must not stop a loan or return.
- Baselines must be recorded before launch, and may be collected before this software exists.

## Tasks
- [ ] Define typed `PilotEvidence` data for `task_timing` and `baseline`, with validation that rejects member names and other unlisted fields.
- [ ] Capture screen duration in `WebClient` for check-out and check-in and send it as `task_duration_ms`, keeping the form usable if timing is unavailable.
- [ ] Have `Lending` store one timing record per successful live save, with tests for retries, failures, backdated entries and test records.
- [ ] Add an `OpsToolkit` command with a dry run to load observed timings and baselines into `PilotEvidence`.
- [ ] Add `pilot-metrics` queries for medians, sample counts, baseline differences and acknowledgement time, kept separate by timing method.

## Open Questions
- The technical design has no `task_duration_ms` field for adding a tool or reserving, and no field for acknowledgement time, although the PRD proposes app timing. Assumption: these three use observed timings, and adding app fields needs a technical design change.
- Where each timed task starts and ends is not settled for the app and observed methods. Assumption: one written definition per task is fixed before the baseline is taken and is also used during the pilot.
- It is not settled how to add desk acknowledgement time to app check-out time, or whether `task_duration_ms` already includes it. Assumption: observed check-out samples are used for this comparison and must not count the time twice.
- The sample size, observation schedule and which timing method decides each target are not defined. Assumption: the product owner fixes them before launch and results from different methods are not pooled.
- If the current method has no equivalent task or does not record condition, how to compare it is not settled. Assumption: the report states the difference in what each time includes.
- How long raw timing records are kept needs controller approval before real data.
