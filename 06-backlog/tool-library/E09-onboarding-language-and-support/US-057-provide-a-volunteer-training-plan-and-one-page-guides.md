---
id: US-057
title: Provide a volunteer training plan and one-page guides
epic: E09
traces_to: [BR-031, BR-029, NFR-004]
depends_on: [US-005, US-006, US-008, US-011, US-012, US-021, US-022, US-023, US-024, US-025, US-026, US-028, US-030, US-031, US-032, US-033, US-034, US-036, US-038, US-048, US-049, US-056, US-059]
components: []
creates: []
priority: Must
estimate: L
status: Draft
---

# US-057: Provide a volunteer training plan and one-page guides

**As a** volunteer, **I want** a training plan and one-page guides in the site's languages, **so that** I can learn every core task.

## Acceptance Criteria
- [ ] Given the agreed list of core tasks, when the training pack is reviewed, then it has a plan for a session of about 60 minutes, and every task is covered by a one-page guide in each language the site requires. The pack includes the label sheet from US-011.
- [ ] Given a session with the local administrator and at least two volunteers using synthetic data, when each person tries the core tasks with only the guides, then completion and help needed are recorded per person and task. Training is not marked complete until at least two volunteers can do all core tasks.
- [ ] Given a task that a person cannot complete, or a guide step that does not match the app, when it is found, then the gap is recorded, the guide or training is corrected and the task is tried again before sign-off.
- [ ] Given the add-tool, reservation, check-out and check-in rehearsals, when volunteers are timed, then the timings, including condition recording and any acknowledgement at the desk, are recorded against the NFR-004 targets. Misses are reported and not treated as met.
- [ ] Given a printed guide, when it is checked, then it fits on one page and is readable. Where relevant, it shows typed entry without a camera, the paper fallback and the support route. Fault guidance says that reporting is not an emergency channel, and nothing presents "Available" as meaning safe.
- [ ] Given a new volunteer who joins mid-pilot, when they are onboarded, then the same plan and current guides can be used and their result is recorded.

## Technical Notes
- This is not software work: the technical design treats the training plan and one-page guides as printable documents. No component, endpoint or data entity is added.
- The guides describe the finished flows in the stories listed in `depends_on`. Their terms must match the interface wording from US-056.
- Rehearsals use staging with synthetic data. Real data and real loans stay behind Gates B and C, and training is a Gate C condition.
- The support route and incident runbooks come from US-059. Guides refer to them rather than restating different instructions.

## Tasks
- [ ] Agree and write the core task list and the 60-minute training plan, with a per-person completion and timing sheet.
- [ ] Write one-page guides for catalogue and labels, member records and eligibility, and assisted reservations and the issue queue.
- [ ] Write one-page guides for check-out, walk-ins, acknowledgement, renewal and check-in.
- [ ] Write one-page guides for safety reports, blocks, warnings and release, overdue and reminder follow-up, and outage fallback and paper entry.
- [ ] Translate the plan and guides into the site's languages, review for equivalent meaning and check printed readability.
- [ ] Rehearse the session with synthetic data, record results and NFR-004 timings, correct the guides and record sign-off.

## Open Questions
- The PRD does not list the core tasks. Assumption: they are the tasks covered by the guide tasks above. The product owner and pilot site must confirm the list, and whether release is taught to all volunteers or only authorised people.
- Assumption: "can do all core tasks" means completing each one with only the guide and without a trainer stepping in. The pass rule and who signs off are not settled. Release is practised only by people who are authorised to do it.
- Whether all core tasks fit in about 60 minutes is untested. If the rehearsal shows they do not, the product owner and site need to decide on a longer or second session.
- Scanning (US-013) and the Should stories are not dependencies. Assumption: any that ship are added to the guides before training, and typed entry is always taught.
- Rules such as loan period, block release checks, fallback-list age and safety report response times are undecided. Final guides cannot be approved until the pilot site settles them.
- Who delivers the training, who translates and approves the guides, and where the master files are kept and versioned are not settled.
- Rehearsal timings are early evidence only. Assumption: formal pilot timing measures belong to US-063.
- Assumption: L covers writing, one translation pass and one rehearsal. Review rounds and scheduling the session may extend the elapsed time.
