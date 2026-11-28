---
id: US-059
title: Show the support route and incident runbooks
epic: E09
traces_to: [BR-032, NFR-015, NFR-014]
depends_on: [US-002, US-030, US-056]
components: [SupportLog, WebClient, ApiService, Localisation, EG-Public, "GET /api/v1/support-info", LendingPoint, OpsToolkit]
priority: Must
estimate: L
status: Draft
---

# US-059: Show the support route and incident runbooks

**As a** volunteer, **I want** to see the support channel, hours, escalation route and incident runbooks, **so that** I know what to do when something fails.

## Acceptance Criteria
- [ ] Given the site's support details are configured and approved for display, when a volunteer opens the support page, then it shows the single support channel, hours, support owner, escalation route and fallback contact, with links to the incident runbooks.
- [ ] Given a volunteer opens the page or its printed copy, including outside support hours or while the support owner is away, when they look for urgent help, then they find an out-of-hours notice, SEV1 escalation instructions and the fallback contact. No 24/7 cover or numerical response promise for the pilot service is implied.
- [ ] Given an outage, failed safety block, email failure, lost paper sheet or suspected security or data incident, when a volunteer opens the matching runbook, then it gives immediate steps, whom to contact and what to record. Security and data incidents are marked SEV1, and the failed block steps say to mark the physical tool and fallback list, withhold the tool and record the report on paper.
- [ ] Given the app or connection is unavailable, when a volunteer needs help, then a current printed copy of the support route and volunteer runbooks, showing its version and date, can be used without the service.
- [ ] Given a contact is not approved for public display, or required support details are missing or cannot be loaded, when `GET /api/v1/support-info` is called or the page is opened, then the unapproved contact is absent from the response. The page says what is unavailable, directs the volunteer to the printed copy and shows no placeholder as valid.
- [ ] Given the support owner and backup contact review the runbooks, when readiness for the first loan is checked, then the internal NFR-015 targets are recorded against SEV1 and SEV2, and the restore, key rotation and developer absence runbooks can be located. Any missing runbook or contact is recorded and readiness is not marked as met.

## Technical Notes
- `SupportLog` handles support contacts. `GET /api/v1/support-info` (`EG-Public`, no authentication) reads `LendingPoint.support_contacts`. The server filters out anything not approved for public display. US-030 delivers the safety contact part.
- The page is in `WebClient`, with interface text and volunteer guidance in the site's languages through `Localisation`. There is no offline service worker, so the offline copy is a printed document.
- Technical design runbooks: outage, safety block failure, email failure, restore, security or data breach, lost paper sheet, key rotation and developer absence. The backup contact rehearses them.
- Operator technical procedures belong with the E08 work in `OpsToolkit`, including the alert runbooks in US-054. This story provides the volunteer steps and an index, and refers to those procedures without copying them.
- NFR-015: same-day response during agreed pilot cover. In supported hours, SEV1 response within 1 h with containment or workaround within 4 h; SEV2 response within 1 business day with workaround within 3. These are internal targets pending staffing and agreement.
- Support hours, owner, escalation and fallback contacts must be published before the first loan.

## Tasks
- [ ] Define and validate the `LendingPoint.support_contacts` structure, including public-display flags, with synthetic staging data and an `OpsToolkit` configuration step.
- [ ] Add the support part of `GET /api/v1/support-info` in `SupportLog` and `ApiService`, with tests that unapproved contacts are never returned.
- [ ] Write the volunteer runbooks for outage, safety block failure, email failure, lost paper sheet and suspected security or data incident, with the severity and escalation guidance.
- [ ] Build the `WebClient` support page with runbook links, the out-of-hours notice, and loading, missing and failure states, using `Localisation`.
- [ ] Add a self-contained printable copy with version and date in the site's languages.
- [ ] Add the runbook index with `OpsToolkit` references, and record a walkthrough with synthetic scenarios, meaning review, accessibility and print checks, and open gaps.

## Open Questions
- The support channel, hours, support owner, escalation route, fallback and backup contacts are unnamed or not agreed. The product owner is first-line support unless reassigned.
- SEV1 and SEV2 are not fully defined beyond security and data incidents being SEV1. Assumption: the support owner and pilot site agree definitions before the first loan.
- The design defines no signed-in response for support contacts that are not approved for public display. Assumption: everything needed on the support page is approved for public display. Otherwise the private contacts go only on the printed copy, and the design needs updating.
- The design has no endpoint or screen for editing support contacts. Assumption: the operator sets them through installation configuration. US-051 does not need to be finished to build this page with synthetic data, but production values must be configured before the first loan.
- Assumption: volunteer runbooks are versioned documents delivered with the app, linked from a signed-in page and holding no secrets. The documents do not settle their storage or access control.
- Operator runbooks may not be finished when this page is built. Assumption: they are checked at launch readiness, so they are not story dependencies.
- The maximum fallback list age, rules for new reports during an outage, injury incident duties, processor breach notice (C-14) and the required languages are undecided. The runbooks must not fill these with invented values.
- The estimate assumes short runbooks. If it does not fit 3 days, split the support page and endpoint from runbook writing and walkthrough, under a backlog change.
