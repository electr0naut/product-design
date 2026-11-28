---
id: US-059
title: Show the support route and incident runbooks
epic: E09
traces_to: [BR-032, NFR-015]
depends_on: [US-007, US-030, US-032, US-038, US-048, US-049, US-056]
components: [SupportLog, ApiService, WebClient, Localisation, OpsToolkit, GET /support-info, LendingPoint]
creates: []
priority: Must
estimate: L
status: Draft
---

# US-059: Show the support route and incident runbooks

**As a** volunteer, **I want** to see the support channel, hours, escalation route and incident runbooks, **so that** I know what to do when something fails.

## Acceptance Criteria
- [ ] Given configured and approved support details, when a volunteer opens the support page on a phone in a site language, then it shows the named support channel, support owner, hours, escalation route and fallback contact, and tells them where to find the incident runbooks.
- [ ] Given a time outside the published hours, when the support page is read, then it shows an out-of-hours notice and SEV1 escalation instructions, including that security and data incidents are SEV1. It promises no 24/7 cover and does not present internal response targets as a guarantee.
- [ ] Given the service or the volunteer's connection is down, or the support details fail to load, when the volunteer needs help, then a printed copy gives the support route and the volunteer incident steps. A failed page load shows a clear error that points to that copy, not an empty contact section.
- [ ] Given a missing support channel, owner, hours, escalation route or fallback contact, when the launch readiness check runs, then it fails and names what is missing, so that nothing is left unpublished before the first loan.
- [ ] Given the runbooks for outage, safety block failure, email failure, restore, security or data breach, lost paper sheet, key rotation and developer absence, when launch readiness is reviewed, then each has an owner, steps, an escalation route and a rehearsal status. The backup contact's rehearsals are recorded, and any gap is shown as open.
- [ ] Given the support owner is away, when a volunteer follows the escalation route, then it names who to contact instead.

## Technical Notes
- `SupportLog` and `GET /support-info` are created by US-030. This story extends them for support details and does not recreate them. It does not build the deferred `/support-logs`.
- Contacts are read from `LendingPoint.support_contacts` and set through `OpsToolkit` configuration. `GET /api/v1/support-info` is public and returns only fields approved for public display.
- `WebClient` shows the support page, with fixed text in `Localisation`. There is no offline service worker, so offline access relies on printed copies.
- Runbooks belong with `OpsToolkit`. The restore (US-053), alerting (US-054) and reconciliation (US-050) stories must keep the related runbooks current as they are built.
- The volunteer steps rely on blocking (US-032), reminder follow-up (US-038), the fallback list (US-048) and paper entry (US-049). If a block cannot be saved, the steps are: mark the physical tool and fallback list, withhold the tool and record the report on paper.

## Tasks
- [ ] Extend the `SupportLog` allow-list and `GET /support-info` in `ApiService` for the support channel, owner, hours, escalation and fallback fields, with tests that non-public fields are not returned.
- [ ] Extend the `OpsToolkit` contact configuration and launch readiness check to require the support fields.
- [ ] Build the support page in `WebClient`, with out-of-hours, SEV1 and load-failure states and `Localisation` keys.
- [ ] Write the volunteer incident sheets in the site's languages for outage, safety block failure, email failure, security or data incident and lost paper sheet, and keep them with the `OpsToolkit` runbooks.
- [ ] Write or index the operator runbooks in `OpsToolkit` for restore, key rotation and developer absence, and for operator steps in the other incidents, with an owner and rehearsal status for each.
- [ ] Rehearse the volunteer sheets and escalation route with the backup contact using synthetic data, and record results and open gaps.

## Open Questions
- The support owner, channel, hours, escalation route, fallback and backup contacts are not named. They must be settled and published before the first loan. Response targets are internal and pending staffing and agreement.
- `GET /support-info` is public, and the design has no signed-in view for private contacts. Assumption: the app shows only publicly approved contacts, and any volunteer-only escalation numbers appear on the controlled printed sheet. If they must appear in the app, the technical design needs a change.
- The design does not say whether volunteers read runbooks in the app. Assumption: volunteer steps are printable sheets that the support page refers to. Operator runbooks have restricted access and are not shown to volunteers or published through the app.
- Assumption: the out-of-hours notice is always visible beside the published hours, so no business-hours or holiday calculation is needed.
- The full SEV1 and SEV2 definitions are not given here beyond security and data incidents being SEV1. The support owner must define them. The processor breach notice commitment (C-14) is also pending.
- Restore, alert and reconciliation runbooks depend on US-053, US-054 and US-050. They are not dependencies here, so those entries stay marked unrehearsed until that work is done. The launch review must check them again.
- If these runbooks cannot be written and rehearsed in 3 days, split off the operator runbooks. The PRD story map would need a new ID.
