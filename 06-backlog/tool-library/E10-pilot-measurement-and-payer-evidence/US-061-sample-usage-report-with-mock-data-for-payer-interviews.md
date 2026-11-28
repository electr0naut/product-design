---
id: US-061
title: Sample usage report with mock data for payer interviews
epic: E10
traces_to: [BR-033, NFR-010]
depends_on: []
components: []
priority: Must
estimate: M
status: Draft
---

# US-061: Sample usage report with mock data for payer interviews

**As a** product owner, **I want** to show possible payers a sample usage report built from mock data, **so that** I can test reporting needs, price and purchase route.

## Acceptance Criteria
- [ ] Given the sample report, when any page, screen or extract of it is viewed on its own, then it is clearly labelled as mock data and does not say or imply that reporting is available.
- [ ] Given the report's contents, when they are checked before first use, then all data is invented, none comes from a real member, loan or lending point, and no person can be identified.
- [ ] Given a possible payer reviews the report with a specific price, when the session ends, then their response on reporting needs and price is recorded, with budget line, approver and purchase route each recorded as given or not obtained.
- [ ] Given the Discovery review, when payer evidence is summarised, then it shows whether at least 3 possible payers reviewed the report and price, at least one gave a budget line, approver and purchase route, and at least one municipal budget holder gave a view on reports, price and buying route.
- [ ] Given any of those thresholds is missed or a payer only expresses general interest, when the summary is written, then the criterion is shown as not met and missing answers are not inferred. If municipal demand is not credible, the summary refers the owner to the required choice: change the revenue model or explicitly approve a subsidised path.

## Technical Notes
- The technical design defines this as a Discovery document with invented data. It has no software component, endpoint or data entity, so `components` is empty.
- It does not use `PilotEvidence`, `/api/v1/pilot-metrics` or any production data. BR-034 reporting and exports are not designed and are not part of this story.
- Discovery interviews need their own privacy notice. Payer contacts and responses can be personal data.
- PRD timing: Discovery, proposed for 2026-11-30 to 2026-12-18. The dates are not approved.
- The estimate covers preparing the material and the evidence summary. It does not cover waiting for or holding payer sessions.

## Tasks
- [ ] Draft the sample report as a Discovery document using only invented data, with a mock-data label on every page.
- [ ] Add a payer session sheet covering reporting needs, the price shown, response, budget line, approver, purchase route and municipal view.
- [ ] Review the report and session sheet for real data, identifiable people, wording that implies availability and use of the Discovery privacy notice.
- [ ] Add an evidence summary template that marks each payer criterion as met or not met, and keeps commercial evidence separate from pilot success.

## Open Questions
- Assumption: the product owner chooses the report content and the specific price before the first session. Neither is settled.
- Assumption: the mock report shows only aggregate figures. Showing it does not commit to BR-034 content, delivery or small-count rules.
- Assumption: the price is presented to reviewers as a test price, not a public pricing promise. The BR-035 pricing and tier decision is still open.
- Product asks for at least 3 municipal reviewers where available. Assumption: having fewer does not by itself fail the criterion if at least one municipal budget holder gives the required view.
- What makes municipal demand "credible" is not defined. Assumption: the owner decides and records the reasons.
- Who writes the Discovery privacy notice, where payer responses are stored and how long they are kept are not settled. Assumption: they are kept outside the source repository.
- Assumption: the PRD and technical design are approved, as this request states. The technical design records that on 2026-11-28 it found no `review/tool-library.json` and no recorded PRD approval. The owner should confirm this, as well as the Discovery budget. This applies to every story in this epic, and none of them authorises pilot build before Gate A.
