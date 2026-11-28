---
id: US-063
title: Report cataloguing, reservation and handover times against a baseline
epic: E10
traces_to: [BR-028, NFR-004, NFR-010]
depends_on: [US-007, US-017, US-019, US-023, US-024, US-025, US-026, US-062, US-066]
components: [PilotEvidence, OpsToolkit, pilot-metrics, WebClient, ApiService, Lending, POST /loans, "POST /loans/{id}/return", Loan, Acknowledgement, IdempotencyRecord, PrimaryDatabase]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-063: Report cataloguing, reservation and handover times against a baseline

**As a** product owner, **I want** cataloguing, reservation and handover times, **so that** I can check the speed targets against a baseline.

## Acceptance Criteria
- [ ] Given a live check-out or check-in sent with `task_duration_ms`, when it is saved, then one `task_timing` record is stored with the task type and loan reference and no member name. A retry with the same idempotency key adds no second record.
- [ ] Given a check-out or check-in with no duration, when it is saved, then the loan action succeeds and no time is invented. Given a negative duration, when it is submitted, then it is rejected with 400, the entered data is kept and corrected resubmission works.
- [ ] Given observed timings and current-method baselines, when they are loaded, then each is stored with its task, method (observed or app) and date. Cataloguing times run from starting a tool to a saved record with the label attached, including any photo.
- [ ] Given timing data, when `pilot-metrics` runs, then it shows medians with sample counts against these targets: add-tool under 2 min, registered-member reservation under 1 min, and check-out and check-in under 30 s and no more than 15 s slower than baseline. App and observed timings are shown separately.
- [ ] Given an acknowledgement completed at the desk, when check-out time is reported, then check-out time includes it and acknowledgement time is also reported on its own.
- [ ] Given backdated or test records, or a measure with no samples or no baseline, when results are produced, then backdated and test records are excluded. A median or comparison that cannot be calculated shows "not measurable".

## Technical Notes
- `WebClient` sends `task_duration_ms` on `POST /api/v1/loans` and `POST /api/v1/loans/{id}/return`. `Lending` and `ApiService` store it as `PilotEvidence` (`task_timing`).
- The change, its timing record and its `IdempotencyRecord` commit in one transaction. No timing data blocks or changes allocation rules.
- `task_duration_ms` measures application screen time only. Cataloguing through label attachment and comparison with the current method need observation.
- `ToolCreate` and `ReservationCreate` have no timing field, so no API change is assumed for them.
- `pilot-metrics` reports from `PrimaryDatabase`, using the baseline input from US-062. `Loan` and `Acknowledgement` supply test, entry-mode and acknowledgement context.

## Tasks
- [ ] Measure check-out and check-in screen time in `WebClient`, including retries and reload cases, with no persistent member data.
- [ ] Store timings in `PilotEvidence` through `Lending` for `POST /loans`, covering reserved and walk-in check-outs, in the same transaction.
- [ ] Store timings for `POST /loans/{id}/return`, with idempotency tests using `IdempotencyRecord`.
- [ ] Extend the `pilot-metrics` input in `OpsToolkit` to load observed cataloguing, reservation, handover and acknowledgement timings and baselines into `PilotEvidence`.
- [ ] Add median, baseline comparison, acknowledgement and exclusion queries to `pilot-metrics`.
- [ ] Add tests of missing and invalid durations, exclusions, empty samples and name-free timing records in `ApiService` and `PilotEvidence`.

## Open Questions
- Assumption: cataloguing and reservation times use observed or prototype samples only. The PRD also proposes or lists app timing, but the design gives no field or endpoint for it. In-app capture needs a design change and a new estimate.
- The start and stop points for app timing are not defined, including how interruptions, failed saves and page reloads count. Assumption: timing runs from selecting the tool to a confirmed save, and a timing lost on reload is left missing.
- `task_duration_ms` has no way to show acknowledgement time, and a self-acknowledgement may happen before the desk visit. Assumption: acknowledgement time is observed. For desk cases, the observed total check-out time includes it, and app screen time is not adjusted by estimate.
- Assumption: check-out and check-in are reported separately, and each must meet both handover limits. Reserved and walk-in check-outs are combined and also shown by source.
- Sample sizes, who observes, the baseline method, and whether observed or app timings decide each target must be fixed before launch.
- "Registered member" is not defined for the reservation timing. Assumption: it means a signed-in member booking for themselves.
- The speed results may make US-013 (scanning) Must if manual entry misses the target. The product owner makes that decision.
