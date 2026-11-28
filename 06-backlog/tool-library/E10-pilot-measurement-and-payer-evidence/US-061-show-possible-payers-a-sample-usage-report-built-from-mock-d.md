---
id: US-061
title: Show possible payers a sample usage report built from mock data
epic: E10
traces_to: [BR-033, NFR-010]
depends_on: []
components: []
creates: []
priority: Must
estimate: M
status: Draft
---

# US-061: Show possible payers a sample usage report built from mock data

**As a** product owner, **I want** to show possible payers a sample usage report built from mock data, **so that** I can test reporting needs, price and purchase route.

## Acceptance Criteria
- [ ] Given the Discovery report, as a document or prototype, when it is reviewed before first use, then all its data is invented, every page or screen is clearly labelled as mock data, and nothing says or implies that reporting is available.
- [ ] Given a possible payer, when the product owner shows them the report with a specific price, then the manual Discovery record holds their response on reporting content, price and purchase route. It notes any budget line, approver and purchase route given, and whether they are a municipal budget holder.
- [ ] Given the Discovery payer evidence, when it is assessed, then it is marked met only if at least 3 possible payers reviewed the report and a price, at least one gave a budget line, approver and purchase route, and at least one municipal budget holder gave a view on reports, price and buying route.
- [ ] Given fewer responses or a missing item, when the evidence is assessed, then the criterion is recorded as not met, with the gap stated. Nothing is inferred from silence or general interest.
- [ ] Given a draft report containing real member, site or loan data, or data derived from such records, when it is reviewed, then it is not shown until that data is replaced with invented data.

## Technical Notes
- No technical design component, endpoint or data entity applies. The design treats the mock report as a Discovery document with invented data and no software component.
- BR-034 reporting, exports and small-count suppression are neither designed nor delivered here.
- Commercial evidence is assessed separately from pilot success.
- The proposed Discovery window is 2026-11-30 to 2026-12-18.

## Tasks
- [ ] Draft the mock report with invented data and a mock-data label on every page or screen (document only; no component).
- [ ] Review the report for real data, availability claims and the label before first use (document only; no component).
- [ ] Prepare a manual response record covering report content, price, budget line, approver, purchase route and municipal status (document only; no component).
- [ ] Run the reviews and record each response (Discovery activity; no component).
- [ ] Summarise the evidence against the payer criteria, including gaps (document only; no component).

## Open Questions
- This is not software work, so `components` and `creates` are empty. Assumption: the M estimate covers preparing the report, record and summary. It excludes time spent recruiting payers and waiting for meetings, which may take longer than 1-3 days.
- Report content, the specific price to show and the purchase route are not settled. Assumption: the product owner chooses the first content and price to test, and neither is a public pricing promise. Pricing and tier rules remain the BR-035 Discovery decision.
- Product asks for at least 3 municipal reviewers where available. This is separate from the minimum of one municipal budget holder. If municipal demand is not credible, the revenue model must change or a subsidised path must be explicitly approved.
- Assumption: Discovery interviews have their own privacy notice before any reviewer's personal data is recorded. The record holds only what the evidence needs. Its storage place, access and retention are not settled.
