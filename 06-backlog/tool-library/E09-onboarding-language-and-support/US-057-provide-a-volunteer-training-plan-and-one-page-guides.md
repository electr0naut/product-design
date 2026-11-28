---
id: US-057
title: Provide a volunteer training plan and one-page guides
epic: E09
traces_to: [BR-031, BR-029, NFR-004]
depends_on: [US-005, US-006, US-008, US-011, US-012, US-021, US-022, US-023, US-024, US-025, US-026, US-028, US-030, US-032, US-033, US-034, US-036, US-038, US-048, US-049, US-056, US-059]
components: [WebClient, Localisation, Catalogue, MemberPrivacy, AllocationEngine, Lending, SafetyControl, Reminders, Continuity]
priority: Must
estimate: L
status: Draft
---

# US-057: Provide a volunteer training plan and one-page guides

**As a** volunteer, **I want** a training plan and one-page guides in the site's languages, **so that** I can learn every core task.

## Acceptance Criteria
- [ ] Given the agreed list of core tasks, when the training pack is reviewed, then a plan for a session of about 60 minutes covers every task, and each task has a printable guide of one page in every site language.
- [ ] Given a rehearsal with synthetic data, when the local administrator and at least two volunteers complete the session using the guides, then each volunteer's result for every core task is recorded, and at least two volunteers can do them all. Any task not completed is recorded with a follow-up action, and readiness is not marked as met.
- [ ] Given the rehearsal includes adding a tool, check-out and check-in, when they are practised, then times are recorded against the NFR-004 targets (add tool under 2 min including label, check-out or check-in under 30 s), including condition recording and any desk acknowledgement. Missed targets are reported and not presented as pilot medians.
- [ ] Given a failed scan, denied camera permission, unknown save result or outage, when a volunteer follows the guide, then it leads to typed entry, a check of the result before any retry, or the paper fallback. No core task requires a camera.
- [ ] Given the guides that mention availability, blocks or fault reports, when they are reviewed, then they never present "Available" as safe, inspected or certified. They say blocked tools are not lent, even during an outage, that only authorised people release blocks and that fault reporting is not an emergency channel.
- [ ] Given each language version, when it is printed and reviewed by a person, then it is readable on one page, matches the released screen names and has equivalent meaning. A missing or unreviewed required version keeps the pack from being marked ready.

## Technical Notes
- The training plan and one-page guides are printable documents with no new endpoint or data entity.
- The listed components are the areas of the product that the guides describe. Screen names come from the `Localisation` messages used by `WebClient`.
- The label sheet comes from US-011. The member poster and member help belong to US-058. The support route and runbooks come from US-059, and the guides refer to them.
- Printed material is checked for readability. Rehearsals use staging with synthetic data only.
- Training is a Gate C condition, so the pack and rehearsal must be ready before the first real loan.
- Pilot speed measurement belongs to US-063. Rehearsal times are not pilot results.

## Tasks
- [ ] Write the core task list, the session plan of about 60 minutes and a competence checklist for the local administrator and volunteers.
- [ ] Write guides for the `Catalogue`, `MemberPrivacy` and `AllocationEngine` tasks: tools and labels, search and typed codes, member records and eligibility, and reservations and their issue queue.
- [ ] Write guides for the `Lending`, `SafetyControl` and `Reminders` tasks: check-out, walk-ins, acknowledgement, check-in, renewal, blocks, warnings and overdue follow-up.
- [ ] Write the `Continuity` and support guides: fallback list, paper records, backdated entry and who to contact.
- [ ] Produce the versions in the site's languages, check them against `Localisation` screen names, and record the meaning and print reviews.
- [ ] Run the rehearsal in staging, record competence, times and gaps, and correct the guides.

## Open Questions
- The documents do not define the full list of core tasks. Assumption: it is the tasks covered by the guide-writing items above. Block release and other coordinator duties are taught to the local administrator and to any explicitly authorised volunteer.
- Assumption: scanning (US-013, Should) is added to the guides only if delivered. If it becomes Must, add US-013 as a dependency. The same applies to photos, CSV import and signed documents (US-010, US-015, US-027) if delivered or required.
- Who delivers the training, how competence is judged and how volunteers who join mid-pilot are trained are not settled. Assumption: new volunteers use the same plan and checklist.
- Whether the session of about 60 minutes can cover every task is untested. If it cannot, the owner must decide whether to extend it or add follow-up practice.
- The required languages, translator and reviewer are undecided.
- The guides depend on site decisions about lending rules, safety contacts, who may release blocks and the maximum age of the fallback list. Assumption: these are not filled with invented values, and the pack stays not ready until they are settled.
- The estimate assumes short guides and available translation review, and excludes waiting for participants. If it does not fit 3 days, split guide writing from translation and rehearsal, under a backlog change.
