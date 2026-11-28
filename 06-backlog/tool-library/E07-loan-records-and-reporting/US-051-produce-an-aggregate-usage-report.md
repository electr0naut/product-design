---
id: US-051
title: Produce an aggregate usage report
epic: E07
traces_to: [BR-023]
depends_on: [US-030, US-031]
components: []
creates: []
priority: Won't
estimate: XL
status: Draft
---

# US-051: Produce an aggregate usage report

**As a** lending-point administrator, **I want** to produce an aggregate usage report, **so that** I can show activity to a funder.

## Acceptance Criteria
- [ ] Given a payer has confirmed what it needs, the story has been re-prioritised and its design is approved, when I produce a report for a period, then it shows the agreed aggregate measures calculated from that lending point's records only.
- [ ] Given a produced report, when I review it, then it contains no names, contact details, member identifiers or rows about individual people.
- [ ] Given no activity or missing source data for the period, when I produce the report, then it says so clearly and does not present missing data as measured activity.
- [ ] Given a user without the approved permission to produce reports, when they try to produce one, then the request is refused and logged.

## Technical Notes
- Not to be built now. BR-023 is Won't until a payer confirms what it needs.
- The technical design has no reporting component or endpoint for this story. US-045's `/api/pilot-measures` is a different feature and must not be treated as this report.
- It must not be released to a funder without the small-count suppression in US-052.

## Tasks
- [ ] Record the payer's confirmed report needs and the re-prioritisation decision in a spec under `docs/specs/`. No application component changes.
- [ ] Revise the PRD and technical design to define the report's measures, access, format, components and data sources, then get them reviewed. No application component changes.
- [ ] Re-estimate and split this story against the revised design, including US-052, before any implementation. No application component changes.

## Open Questions
- Components are left empty because the design defines none. This is not a finding that the report is non-software work. No software work is authorised, and the current tasks are definition work only.
- The XL estimate is a provisional assumption, not a sizing. Proposed split after design: (a) report definitions and calculations; (b) access control and endpoint; (c) screen and output format, released only together with US-052.
- No payer has confirmed any need. Measures, periods, format, language, permissions, logging and retention are all undefined.
- The dependencies on US-030 and US-031 are an assumption that loan and return records are the minimum source data. Revisit them after design.
- Whether this report is needed for any paid municipal offer also depends on resolving the municipal conditions.
