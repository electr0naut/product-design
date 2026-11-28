---
id: US-052
title: Suppress small counts in usage reports
epic: E07
traces_to: [BR-023, NFR-006]
depends_on: [US-051]
components: []
creates: []
priority: Won't
estimate: M
status: Draft
---

# US-052: Suppress small counts in usage reports

**As a** lending-point administrator, **I want** small counts suppressed in usage reports, **so that** individuals cannot be identified.

## Acceptance Criteria
- [ ] Given an approved suppression rule, when a report contains a count that the rule defines as small, then the count and any percentage that reveals it are withheld and marked as suppressed, not shown as zero.
- [ ] Given a suppressed value that could be worked out from totals, subtotals or other shown values, when the report is produced, then the approved rule also withholds enough related values to stop this.
- [ ] Given any output of the report, including a downloaded copy, when it is produced, then it applies the same suppression.
- [ ] Given no approved suppression rule, or a failure while applying it, when a report is requested, then no unsuppressed report is released.

## Technical Notes
- Not to be built now. It applies only to the report in US-051, which is also Won't.
- The technical design defines no component, endpoint or data entity for usage reports or suppression.
- Suppression alone does not show that a report is anonymous. Qualified privacy review is needed.

## Tasks
- [ ] Record the privacy-reviewed suppression threshold and complementary suppression rules in a spec under `docs/specs/`. No application component changes.
- [ ] Revise the technical design to place suppression in the report's calculation and output path. No application component changes.
- [ ] Define test cases for totals, percentages, overlapping periods and every output format, then re-estimate implementation. No application component changes.

## Open Questions
- Components are left empty because the design defines none. This is not a finding that suppression is non-software work. No software work is authorised unless the story is re-prioritised.
- The M estimate is a provisional assumption and covers no confirmed design. Re-estimate it once the report and rule are defined.
- The small-count threshold, complementary suppression method, treatment of percentages and zero values, and approver are not settled.
- Whether repeated reports over different or overlapping periods could reveal suppressed values needs privacy review.
