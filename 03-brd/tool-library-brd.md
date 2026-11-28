# Business Requirements Document: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Author:** Claude (AI-drafted business analysis)
- **Approvers:** Ubay Gonzalez (owner). Specialist reviewers for legal, privacy and finance are not yet named.
- **Status:** Draft

---

## 1. Executive Summary

**Need.** Residents of flats and small houses need tools such as drills, ladders and tile cutters only a few times a year. Informal lending points track them in notebooks or spreadsheets. The idea canvas says tools go missing, damage can't be traced to a borrower and bookings clash.

**Proposed solution.** A mobile-friendly web application for one lending point per installation:
- **Members** browse tools, check availability and reserve.
- **Volunteers** catalogue tools, record loans and returns, see overdue loans and block unsafe tools.
- **Not in version 1:** payments. Associations keep handling fees and deposits as they do today.

**Evidence status: nothing is validated.** The canvas describes a sample product for a trial run. There are no design partners or client feedback, and its figures are assumptions. The analyses are unreviewed AI drafts. Their added costs, targets and scores are planning assumptions or judgement. The compliance and legal analyses verified **no external legal source**. Legal statements here are items for qualified review.

**Recommendation:**
- **Approve at most the 3-week Discovery.** The Finance estimate is €6,153. It may not cover the legal work needed in that period (see C-02).
- **Do not yet approve the pilot build or a commercial rollout.**
- **Do not treat the canvas budget of €25,000 as enough.** Finance estimates €43,068 to the end of the pilot. That excludes the cost of any extra development needed for the revised pilot scope.
- **Do not plan on self-funding subscriptions.** Finance rates the product **Not Viable** as a self-funding business under its assumptions.

| Analysis | Verdict |
|---|---|
| Business development | Commercial opportunity **Weak**; limited Discovery worthwhile |
| Finance | **Not Viable** as self-funding; at most fund Discovery |
| Product | **More Research** |
| Operations | Readiness **3/10**; Discovery only |
| Risk | **High**; Discovery only |
| Legal | **High** risk |
| Compliance | **Medium** risk (provisional); High if key gates are not cleared |

**First decisions for the owner:**
1. Choose the project's purpose: commercial software, a funded civic project, or a trial with a fixed spending limit.
2. Choose the city to investigate and candidate pilot sites. Barcelona is suggested only as a first city to investigate.
3. Name who will obtain liability and privacy advice. The product liability check is due before **2026-12-09**.
4. Decide the conflicts listed in section 7.

**Source key:**

| Key | Source |
|---|---|
| IC §n | Idea canvas section |
| BD | Business development analysis |
| CMP | Compliance analysis |
| FIN | Finance analysis |
| LEG | Legal analysis |
| OPS | Operations analysis |
| PA | Product analysis |
| RA (Rn) | Risk assessment and its risk IDs |
| C-nn | Conflict listed in section 7 |

## 2. Business Objectives
- **Primary objective:** Test whether one volunteer-run lending point will keep accurate loan records in the application with acceptable effort, and whether enough members reserve ahead to make online availability useful.
- **Secondary objectives:**
  - Know where each tool is, who has it and when it is due.
  - Prevent double allocations, and test whether automatic reminders support on-time returns with less volunteer work.
  - Keep tools marked broken, under repair or reported unsafe out of lending.
  - Measure setup effort, support hours, running cost and loan volume.
  - Test separately whether a municipality, cooperative or other funder will pay, at what price and through which purchase route.
  - Record baselines for losses, damage, late returns and volunteer time where records allow. One pilot cannot show that losses have fallen.
- **Alignment with company strategy:** **Cannot be assessed.** The sources give no company vision, strategy or product portfolio (BD §5). The purpose decision determines how the product is funded and judged.

## 3. Stakeholders
| Name | Role | Responsibility | Sign-off Required |
|------|------|---------------|-------------------|
| Ubay Gonzalez | Owner | Purpose, scope, funding, gate decisions and conflict resolution | Yes: this BRD and each funding release |
| To be named | Product owner (part-time) | Discovery, priorities, pilot relationship, metrics, release acceptance; first-line support unless reassigned | Yes: scope and release acceptance |
| To be named | Developer, including operations | Build, deployment, security, backups, incidents | Yes: estimate and technical feasibility |
| To be named | Designer (10 days) | Phone workflows, accessibility, labels | No |
| To be named | Support and onboarding owner | Training, support, time logging | No |
| To be named | Backup technical contact | Restore, restart and rollback when the developer is away | No |
| To be named | QA (in Finance's estimate, not in the canvas team) | Testing | No |
| To be recruited | Pilot association or host, and its coordinator | Lending rules, inspections, insurance, safety duties; likely data controller | Yes: pilot agreement, processing agreement, lending rules |
| To be recruited | Pilot lead volunteer and at least one more volunteer | Daily lending, fallback, feedback | No |
| To be recruited | Members (borrowers) | Reserve, collect, return, report faults | No |
| To be identified | Possible payers: civic centre, municipal department, cooperative | Reporting needs, price, budget line, purchase route | No for the pilot; yes for their own contracts |
| To be engaged | Legal and privacy advisers | Liability, product safety, data roles, agreements | Yes: advice for the readiness gates |
| To be engaged | Insurer or broker | Cover for the lending point, volunteers and supplier | Written confirmation before the first loan |
| To be named | Supplier legal entity | Contracts and ownership of intellectual property | Yes: as contracting party |

## 4. Business Requirements

**Priority** applies to the single-site pilot unless another phase is named. Must, Should, Could and Won't follow MoSCoW. Priorities and targets are proposals until approved. Requirements affected by a conflict use this draft's proposed resolution.

### 4.1 Functional Requirements
| ID | Requirement | Priority | Source |
|----|------------|----------|--------|
| BR-001 | Volunteers can add, edit and retire tools, each with a unique label code. A photo is optional and never blocks cataloguing (C-07). | Must | IC §4, §7; PA §3 |
| BR-002 | The system supports printable labels carrying a scannable code and a short typed code. Codes contain only a random tool identifier. Scanning grants no access without sign-in. | Must | IC §4; OPS §1; CMP §3 |
| BR-003 | Volunteers can find a tool by search or typed code. Every core task can be completed without camera scanning. A failed scan does not force a restart. | Must | PA §3, §4; OPS §3; RA R14 |
| BR-004 | Volunteers can scan a printed label with a phone camera to check a tool out or in. This becomes Must if manual entry misses the speed target (C-08). | Should | IC §4, §7; PA §3 |
| BR-005 | Volunteers can check tools out and in, including walk-in loans with no prior reservation. Every loan records the tool, borrower, time out, due date and return time. | Must | IC §4; PA §3; RA R5 |
| BR-006 | The system provides basic member records and role-based access for members, volunteers, lending-point administrators and vendor support. Volunteers have individual accounts, and access can be removed promptly. | Must | PA §3; CMP §3; LEG §2; OPS §1 |
| BR-007 | Pilot accounts and borrowing are limited to adults (18+), using a proportionate declaration or the association's membership check. | Must | CMP §1; LEG §2 |
| BR-008 | Volunteers can book and lend for people who lack a suitable phone, email or online confidence. Any limits on their reminders, and any alternative, are defined. | Must | PA §6; OPS §2; RA §5 |
| BR-009 | Members can browse one lending point's catalogue and see availability by date. They cannot see who has a tool, and they see only their own history. | Must | IC §4; CMP §3; PA §3 |
| BR-010 | Members can reserve and cancel from a phone. | Must | IC §3, §4; PA §3 |
| BR-011 | Reservations, walk-ins, overdue loans and blocked tools share one availability record. Conflicting allocations are prevented. Affected reservations are flagged, and volunteers can resolve them. Loan periods, collection hours, missed collections, renewals and late-return effects follow rules settled in Discovery. | Must | IC §3; PA §3, §4; RA R18 |
| BR-012 | A tool marked broken, under repair or reported unsafe cannot be reserved or checked out. Existing reservations are flagged and the affected people warned, by a manual step if necessary. Only an authorised person can release it, recording why. The block also applies to the manual fallback. | Must | IC §4; CMP §2; LEG §2; RA R7 |
| BR-013 | A safety fault route works from the first pilot loan, in the app or as a documented manual process. It confirms receipt, names who is responsible, records the report and has a fallback contact. A safety report triggers the BR-012 block immediately; for manual reports, this happens as soon as the responsible person receives it. Members are told it is not an emergency channel (C-06). | Must | CMP §2; LEG §2, §3 |
| BR-014 | Members can submit fault reports in the app. This form is a Could in the pilot if BR-013 is met manually. | Should (second release) | IC §4, §10; PA §3 |
| BR-015 | Condition is recorded at check-out and check-in, including "no issue", with the time and person recording it. It should add as little handover time as possible (C-09). | Must | CMP §2; LEG §2; RA R17; PA §3 |
| BR-016 | Volunteers can see a list of overdue loans. | Must | IC §4; PA §3; OPS (G5); RA R6 (C-05) |
| BR-017 | The system sends automatic due and overdue email reminders with no promotional content. Failures and bounces are visible, and volunteers have a manual follow-up route (C-05). | Must | IC §3, §9; PA §3; BD §1; OPS (G5); RA R16 |
| BR-018 | The system sends collection reminders. | Should (by second release) | IC §4; PA §3 |
| BR-019 | The system keeps basic loan and condition records per tool and member. Entries are factual, access is restricted, corrections are auditable and members can dispute entries. Nothing is shared between lending points. There are no automatic scores, fault judgements or bans, and a person reviews any penalty. | Must | IC §4; PA §3, §4; CMP §1; LEG §2; RA R17 |
| BR-020 | Users have richer screens for browsing and filtering history. | Could (v2+ candidate) | PA §3, §4 |
| BR-021 | Users are shown safety instructions and warnings for each tool. "Available" is never presented as safe, inspected or certified. | Must | CMP §2; LEG §2; RA §5 |
| BR-022 | The system records a versioned acknowledgement of loan rules and safety information: user, tool or loan, time, text version and language. It is not treated as a liability waiver. If counsel, an insurer or the customer requires a signed document, it can be attached or a documented equivalent used. | Must | IC §12; LEG §3; CMP §2 |
| BR-023 | An attributable, timestamped audit trail covers loans, fault reports, tool status and releases, corrections, permissions, exports and deletions. | Must | CMP §2, §3; LEG §2; OPS §1 |
| BR-024 | A fallback works during outages or poor signal. It includes an accessible recent list of current loans, reservations and blocked tools with minimal personal data, paper recording, backdated entry, reconciliation and secure disposal of sheets. | Must | OPS (G8), §3; CMP §3; LEG §3; PA §4; RA R18 |
| BR-025 | A layered privacy notice in the controller's name is available before member data is collected, in the languages offered. Data use is not bundled into consent to terms or a waiver. Member app terms state who provides the app and who lends the tools. | Must | CMP §1; LEG §3 |
| BR-026 | Data rights can be handled as applicable: access, correction, erasure, restriction, objection and portability. Approved retention rules support blocking before deletion. Erasures and blocks are reapplied after a restore. Procedures may be assisted or manual if documented and tested. | Must | CMP §1, §4; LEG §2 |
| BR-027 | A customer can obtain a portable export of its catalogue, loan data and photos. At exit, data is returned or deleted on the controller's instruction, subject to legal retention. Shutdown terms are agreed with the pilot site. | Must | CMP §4; LEG §1, §2; RA §5 |
| BR-028 | Pilot measures cover cataloguing time, handover time, loan completion, loan source, return timing, condition recording, reminder outcomes and activation. Unrecorded loans are checked weekly against physical stock and handovers. | Must | IC §9; PA §3, §5; OPS §1 |
| BR-029 | The interface and member-facing text are available in Spanish and/or Catalan as the pilot site requires. Both are supported before wider release, with equivalent meaning (C-10). | Must | IC §6; PA §3; LEG §2; OPS §1 |
| BR-030 | Existing inventory can be imported from CSV. This becomes Must if manual setup would block the pilot. Unnecessary or stale personal data is removed before any member import, and any required notice is given. | Should | PA §3; BD §1; LEG §3; RA §2 |
| BR-031 | Onboarding includes a volunteer session of about 60 minutes, one-page guides in the site's languages, a label sheet, a member poster and short member help. A local administrator is trained, and at least two volunteers can do all core tasks. | Must | OPS §2; BD §1; PA §6; RA R10 |
| BR-032 | A named support owner provides one support channel with agreed hours, escalation and incident runbooks. Time and category are logged for each request and onboarding, from Discovery onward. | Must | OPS (G3), §3, §4; FIN §4; RA R11 |
| BR-033 | A sample usage report using mock data is prepared to test reporting needs, price and purchase route with possible payers. | Must (Discovery) | IC §3, §7; BD §1; PA §7; RA R2 |
| BR-034 | Usage reports and exports use aggregates and suppress small counts that could identify people. They need confirmed demand, an estimate and delivery before any paid offer that includes reporting. | Won't (v1) | IC §7; PA §3, §4; CMP §4; BD §1; FIN §6 |
| BR-035 | Pricing and tier rules state who pays, covering cooperatives, municipal points under 100 tools and municipally funded associations, plus what the fee buys and what happens above 100 tools. Billing and automatic tier enforcement are excluded from v1. | Must (decision in Discovery) | IC §5; BD §1; PA §2; LEG §3; RA R4 |

**Out of scope for version 1:** online payments, deposits and late fees; native apps; central management of several lending points; cooperative-specific membership features; subscription billing; commercial rental, marketplace, tool sales, peer-to-peer lending and delivery; maintenance management beyond status and condition notes; automated judgements about fault or liability. If Discovery shows payments are essential, re-scope the product and its business case before building. (IC §4; PA §3, §4)

### 4.2 Non-Functional Requirements
| ID | Requirement | Category | Target |
|----|------------|----------|--------|
| NFR-001 | Responsive catalogue and transactions on a typical mobile connection (OPS §4) | Performance | 95th percentile: catalogue and availability pages under 2 s; saving a reservation, check-out or check-in under 3 s |
| NFR-002 | Protect accounts and data and separate customers (CMP §3; LEG §4; OPS §1; RA R13) | Security | Server-side least-privilege access; multi-factor authentication for administrators, operators and vendor staff; TLS 1.2+ (1.3 preferred); encrypted databases, photos and backups; secure password hashing or a reputable identity provider; managed secrets; limited login attempts; expiring sessions and links; patched dependencies; time-limited, logged support access. Separation tested before real data. |
| NFR-003 | Add lending points without unmanageable deployment effort (OPS (G7), §1; RA R15; PA §6) | Scalability | One lending point per installation; plan for 20. Proposed: shared infrastructure, separate database and configuration, one codebase and version, scripted setup, upgrades, backups and restores. Technical design must compare options and cost. |
| NFR-004 | Core tasks are quick (IC §3, §7; PA §2; OPS §4) | Usability | Median add-tool time under 2 min, including photo if used and attaching a prepared label. Registered member reserves in under 1 min (median). Check-out or check-in median under 30 s and no more than 15 s slower than the current method, including condition recording. |
| NFR-005 | Works on volunteers' and members' phones (IC §4; OPS §1; RA R14) | Compatibility | Android and iOS browsers; scanning tested with real labels in site lighting; typed code always available; desk connectivity checked |
| NFR-006 | Booking integrity, including simultaneous requests (OPS §4; PA §5; RA R18) | Reliability | Zero conflicting allocations, enforced in the data or transaction layer. Late, cancelled, walk-in and blocked cases tested. |
| NFR-007 | Pilot availability without unsupported promises (OPS §4; LEG §3) | Availability | Internal objective of 99.0% a month in the pilot; 99.5% proposed for a later paid service. No numerical contractual promise for pilot or free tier. No 24/7 promise. |
| NFR-008 | Recover from loss or failure (OPS §1, §4; CMP §4) | Recoverability | Maximum data loss 24 h; pilot recovery within 1 business day. At least daily encrypted backups of data and photos, stored away from the production host. Restore tested before the pilot, then quarterly. Backup retention: 30 or 35 days, pending privacy approval (C-15). |
| NFR-009 | Reminder processing is dependable and observable (OPS §1, §4; PA §5) | Reliability | Passed to the email provider within 1 h of schedule; at least 95% of eligible due reminders accepted; no duplicates; bounces and job failures tracked; SPF, DKIM and DMARC set. Acceptance does not prove delivery. |
| NFR-010 | Privacy by design (CMP §1, §4; LEG §2) | Privacy | Collect only needed data: name, one contact channel, membership reference or status, loan records and any needed eligibility flag. No ID numbers or copies, date of birth, home address or health data without a documented need. Discourage health details in free text. Keep people and home interiors out of photos and strip location metadata. No optional trackers. EEA hosting preferred; all transfers and remote access checked. Retention approved by the controller. |
| NFR-011 | Accessible phone interface (CMP §2; LEG §2) | Accessibility | Design and test to WCAG 2.1 AA. Claim no conformity without testing. Assess legal duties before the pilot and municipal sales, including the current EN 301 549. |
| NFR-012 | Detect failures and keep usable logs (OPS §1; CMP §3, §4) | Observability | External uptime checks; alerts for backup, reminder, bounce and capacity problems; error and log data exclude personal data where possible, including reminder links. Proposed retention: security logs 12 months, reminder delivery logs 90 days. Audit-record retention is set separately. |
| NFR-013 | Changes and recovery do not depend on undocumented knowledge (OPS (G4), §1, §3; RA R9) | Maintainability | Local, staging (synthetic data) and production environments; automated lint, type, test and build checks; documented rollback or forward fix; second authorised person; runbooks and backup contact. High-risk changes have a named reviewer, or the missing review is recorded. |
| NFR-014 | Text can be maintained in both languages (OPS §1) | Localisation | Spanish and Catalan text held in translation files from the start |
| NFR-015 | Pilot support and incident response (OPS §4) | Supportability | Same-day response during agreed pilot cover. In supported hours, SEV1: response within 1 h and containment or workaround within 4 h. SEV2: response within 1 business day and workaround within 3. Security and data incidents are SEV1 on every tier. These are internal targets pending staffing and agreement. |

## 5. Constraints
- **Budget:**
  - The canvas assumes €25,000 to the end of the pilot. Finance estimates €43,068 for the same period (section 9).
  - No funding source is stated for the second release or later operation.
  - No spending is approved by this draft.
  - Moving reminders and other controls into the pilot requires a new estimate. Cut Could items, then Should items. Safety, privacy and legal gates are not cut. If the scope still does not fit, extend the schedule or run a volunteer-only register pilot. The latter would defer BR-009 and BR-010, would not test reservations and needs BRD re-approval.
- **Timeline:**
  - The canvas phases total 25 weeks (3 + 8 + 8 + 6). The pilot ends at week 19.
  - Dates in section 10 are proposals. Gates take precedence over dates.
  - The assumed team is a part-time product owner, one developer and a designer for 10 days.
- **Regulatory** (all subject to qualified review):
  - **Product liability:** Directive (EU) 2024/2853 is reported to treat software as a product and to apply to products placed on the market or put into service after 2026-12-09. Plan on it applying. Spain's transposition and effects on a free tier and later updates are unverified.
  - **Tool safety:** Injury liability, loan or hire classification (including the effect of fees or deposits), product safety rules, volunteer duties and insurance are unresolved. A waiver must not be relied on to remove personal injury liability.
  - **Data protection:** GDPR and Spanish law are expected to apply. The proposed roles are lending organisation as controller and supplier as processor. Actual decision-making determines the roles, and joint control is possible. Version 1 excludes supplier reuse of member data.
  - **Consumers and regional law:** Associations may count as consumers. Catalan consumer, language and civil rules may apply.
  - **Software and service rules:** Assess accessibility, data switching (Data Act), hosting duties (Digital Services Act), cookies and provider information. Recheck the Cyber Resilience Act before distributing any software, and the AI Act before adding AI.
  - **Municipal sales:** Assess Spain's National Security Framework (ENS), procurement, accessibility, data protection officer and e-invoicing needs. This also applies to a municipal pilot.
  - **Paid service and later expansion:** Check tax and invoicing before the first invoice. Repeat the relevant review before payments, another country, access for minors, a native app or AI.
- **Technical:**
  - Mobile web, one lending point per installation, no payment provider and email-only reminders for the pilot. SMS is excluded. Reopen the channel decision if most members cannot use email.
  - Camera scanning always has a manual alternative.
  - An EU-region host and a relational database are recommendations. No vendors are selected.
  - Releases are staged, kept outside lending hours and the 24 hours before the busiest session (urgent fixes excepted), with a backup before database migrations.

**Risk-mitigation gates.** These consolidate the analyses' gates. Their separate numbering is not reused. All gates are cumulative.

| Gate | Must be satisfied before | Conditions |
|---|---|---|
| **A: Build** | Releasing pilot build funds or starting design and build beyond the Discovery prototype | Discovery criteria in section 8 met. Funding path chosen (C-03). Revised scope estimated and funded. Product owner and support time paid or committed unpaid. Support owner and backup contact identified. Documented proposed answer on data roles. Owner and route for resolving liability and any waiver (C-04). Intellectual property assignments or employment coverage confirmed. Data fields, roles, retention, export and deletion requirements set. Supplier role defined: it does not own, inspect or lend tools or control funds. |
| **B: Real data** | Entering any real member data, including imports | Controller and processor roles recorded. Processing agreement signed. Privacy notice, record of processing, lawful bases, impact assessment screening, officer-need check, subprocessor and transfer review, retention rules, security baseline, separation test and breach runbook in place. Restore tested. |
| **C: Real loans** | The first real loan through the application | Contracting entity identified and pilot agreement signed. Member terms and lending rules reviewed. Liability, product safety and any waiver decisions made with legal advice. Insurance for the lending point and volunteers confirmed in writing. Supplier cover bound, or counsel's reasons for not binding it recorded. Inspection, excluded-tool, eligibility, recall and injury incident duties assigned. BR-012, BR-013 and the booking tests pass. Alerts, reminders, scanning or typed entry, fallback rehearsal, training and catalogue loading complete. |
| **D: Contract or charge** | Signing or charging any customer, including the pilot agreement | Contracting entity, suitable terms and intellectual property ownership in place. Before charging: pricing rules and tax and invoicing check complete. |
| **E: Expansion** | Adding three more lending points | Pilot thresholds met for use, on-time return, unrecorded loans and support time. Second release and at least 12 months of operation funded, or an explicit alternative approved. Multi-installation hosting and maintenance tested. Pilot incidents, access, retention and assumptions reviewed. |
| **M: Municipal** | Quoting or contracting with a municipality, as applicable | ENS applicability and category, procurement, accessibility, officer, data location and contract service levels assessed and priced. Applicability resolved before quoting; required conformity achieved before service starts or when the tender requires it. |

## 6. Assumptions & Dependencies
### Assumptions
All are unvalidated.
1. Associations will leave the notebook if adding a tool takes under two minutes. At that rate, 100 tools could take about 3 h 20 min, before any extra clean-up.
2. Members will reserve ahead rather than just turn up.
3. Municipalities will pay for usage reporting. Most of the municipal revenue case depends on this.
4. Volunteers have phones that can scan printed labels.
5. Names and due dates will reduce losses and damage. No baseline exists, and a notebook may already record both.
6. The first launch is in Spain, in an undecided city. UK and US launches are not planned.
7. The lending organisation owns and lends the tools. The supplier does not own, hold, inspect or lend them.
8. Enough members use email for reminders to work.
9. The pilot site has enough demand for 100 loans in 8 weeks (12.5 a week).
10. Existing association processes for fees and deposits are acceptable for version 1.
11. Hosting costs under €3 per point per month. **This is disputed:** Operations estimates €13–92 for a single pilot point and about €2–7 per point at 20. Finance adds a €120 monthly base to €3 per point.
12. Market sizing (about 8,100 municipalities; 1,500 serviceable urban districts; 20 first-year lending points) is **not suitable for planning**. The units are inconsistent: the first figure counts only municipalities despite including housing associations in its description, the second counts districts and the third counts lending points.

### Dependencies
1. A pilot lending point with committed inventory and time, a lead volunteer and at least one more volunteer. A reserve site is recommended.
2. Possible payers who can describe reporting needs, price, budget line, approver and purchase timing.
3. Legal and privacy advice, an insurer or broker, and the pilot organisation's agreement on safety duties.
4. A supplier entity and written intellectual property coverage for code, design, text and brand, including contractor and earlier work and third-party components.
5. Availability of the developer through at least week 19, a backup contact, a product owner, a support owner and a designer.
6. Hosting, backup storage, transactional email, domain, monitoring and label supplies. Vendor terms, data location and export are checked before selection.
7. A distinctive brand. "Tool Library" is a working title; run an initial clearance search before spending on a domain or branding.
8. A check of simpler alternatives, myTurn, other lending software and any system a municipal host requires. Competitor claims are unverified and must not be published as comparisons.
9. Dependency, font and icon licences reviewed, with photo and catalogue rights covered in terms.

## 7. Risk Summary (from 02-analysis)
Scores are Risk Assessment judgements (likelihood × impact, before mitigation). Rows marked "Other analyses" have no score there.

| Risk | Impact | Mitigation |
|------|--------|------------|
| R1: Lending points keep free notebooks or spreadsheets; demand unproven | Critical (20) | Discovery interviews, observation, timed prototype, comparison of alternatives, written pilot commitment |
| R2: Municipalities don't pay; reporting is undefined and unscheduled | Critical (20) | BR-033; budget holder interviews; written intent; no assumed municipal revenue |
| R3: Funding stops at the pilot or sooner. Finance puts €25,000 at about 11 weeks with all labour paid and contingency spread | Critical (16) | Gate A funding; second-release and 12-month estimate; funding decision date; BR-027 |
| R4: Subscriptions can't cover costs; free tier and pricing unclear. At €40 and 2 support hours, each paying point loses €13 a month before free users | Critical (16) | BR-035 and BR-032; test price, free limit or no free tier, and grant or sponsor models |
| R5: Walk-ins or unrecorded loans make availability wrong | Critical (16) | BR-005, BR-008, BR-011; weekly stock check |
| R6: Pilot lacks key features or loan volume | Critical (16) | BR-016, BR-017; verify site volume; set baselines and thresholds in advance |
| R7: A lent tool causes injury while duties and insurance are unclear | High (15); potentially the most severe event | BR-012, BR-013, BR-015, BR-021; Gate C |
| R8: Data roles, lawful basis and retention undefined | High (12) | Gate B; BR-025, BR-026; NFR-010 |
| R9: Dependence on one developer | High (12) | NFR-013; backup contact; project-controlled accounts |
| R10: Pilot site or key volunteer drops out | High (12) | Two or more volunteers; reserve site; exit terms; weekly review |
| R11: Onboarding and support exceed capacity or price | High (12) | BR-031, BR-032; support limits; delay expansion if effort is too high |
| R12: Municipal procurement outlasts funding (BD assumes 6–12 months or longer) | High (12) | Identify route early; don't tie the pilot to a municipal purchase |
| R13: Data exposure or access across users or sites | Medium (10) | NFR-002; incident rehearsal |
| R14: Scanning fails | Medium (9) | BR-003; test real phones and durable labels |
| R15: Separate installations raise cost and effort | Medium (9) | NFR-003; measure before expanding |
| R16: Reminders not delivered or acted on | Medium (9) | NFR-009; overdue list and manual follow-up |
| R17: Wrong history blames a member | Medium (9) | BR-015, BR-019, BR-023 |
| R18: Booking errors or data loss | Medium (8) | NFR-006, NFR-008; BR-024 |
| R19: Established or generic competitor limits adoption | Medium (6) | Verify alternatives against real workflows |
| Other analyses: new software product liability regime likely applies; insurance may exclude software-linked injury | High; exposure to injured people cannot be capped by contract (as reported) | Check before 2026-12-09; counsel and broker advice; keep release, test and incident records |
| Other analyses: ENS requirement makes municipal work unaffordable or late | Conditional commercial showstopper | Gate M; ask the first prospect in Discovery; CMP allows 3–9 months |
| Other analyses: contracting entity, intellectual property and brand unsettled | High; blocks contracting and may cause rework | Gate D; assignments before work; brand clearance |

### Conflicts Between Team Recommendations
These include differences between analyses and with the canvas. **All resolutions are proposals awaiting the owner's decision.** Legal points also need qualified review.

| Ref | Conflict | Proposed resolution |
|-----|----------|---------------------|
| C-01 | **Cost to the end of the pilot.** Canvas: €25,000. Finance: €43,068 with 15% contingency. Operations: €24,900–26,700, or €27,400–29,400 with 10% contingency, excluding product owner pay (about €10,000), support, backup contact and translation. Rates, effort, contingency and inclusions differ. | Plan on Finance's figure as a baseline, not a ceiling. Get quotes and re-estimate the revised scope at Gate A. |
| C-02 | **Legal, compliance and insurance cost.** Finance allows €2,000 for privacy and legal to the pilot, including €1,000 in Discovery. Legal estimates €4,950–12,350 for legal and setup, or €5,450–14,850 with insurance. Compliance estimates €4,700–22,100 including insurance, excluding ENS, payments and SOC 2 or ISO. Its four main Discovery reviews (liability dates, lending liability, data roles, ENS) total €2,500–8,000. | Don't add overlapping ranges. Get at least two legal quotes and a broker quote now. Approve a Discovery cap that reflects them; €6,153 may be too low. |
| C-03 | **Payment evidence needed to build.** Finance: two payers in writing at **€150 a month or more**, or equivalent grant or sponsorship. BD: one payer naming budget line and approver to leave Discovery; civic or trial work may use a funding source or spending limit; two letters at a recoverable price raise its rating. BD tests €480 and €900–1,200 a year, both below €150 a month. Product does not require proven payment for the pilot. Risk requires a budget holder's input, and a changed model or approved subsidy if demand is not credible. | Choose purpose first. **Commercial:** use Finance's stricter bar and also test BD's prices. A lower commitment requires a new financial forecast. **Civic:** require named funding covering the approved phase. **Trial:** require an approved spending limit covering the pilot; this departs from Finance's gate. A pilot approval never approves a subscription business. |
| C-04 | **When liability must be settled.** Operations wants data roles answered and a liability decision or agreed route early; its gap list says by week 3. Finance wants answers before pilot funding. Product wants them resolved enough to build. Risk and Legal set the firm block before real loans. | At Gate A, require a documented position or an owned route with a date. Require full clearance at Gate C. This is less strict than Finance, so the owner must accept it explicitly. |
| C-05 | **Reminders and overdue list.** The canvas puts them in the second release but promises automatic chasing. Product, Finance, Operations and Risk recommend moving basic versions into the pilot, with Operations allowing a manual routine if needed. BD allows dropping the claim from recruitment instead. | Include BR-016 and BR-017 in the pilot and re-estimate. |
| C-06 | **Fault reporting.** The canvas puts it after the pilot. Legal and Compliance require a pilot route (manual accepted). Product makes the member form a Could and defers it. | Safety blocking and a reporting route are Must. The in-app form follows in the second release. |
| C-07 | **Tool photos.** The canvas has volunteers add tools with a photo. Product recommends optional photos. | Photos optional. |
| C-08 | **Camera scanning.** It is part of the canvas solution. Product ranks it Should, with manual entry first. | Manual entry Must; scanning Should, upgraded if speed targets are missed. |
| C-09 | **Condition recording.** Product requires a note at return. Compliance, Legal and Risk require check-out and check-in. | Record both, with a quick "no issue" option, and test handover time. |
| C-10 | **Pilot languages.** The canvas says Spanish and Catalan first. Product ties v1 to the site's languages. Operations wants both in translation files; Legal and Compliance note regional duties. | Build for both; provide what the site and law require in the pilot, and both before wider release. |
| C-11 | **Reservation threshold.** BD: at least 50% of pilot loans. Product: at least 40% in the final four weeks, excluding volunteer-created walk-in records. | Use Product's 40% measure and also report the whole-pilot share. Fix it before launch. |
| C-12 | **Free tier and paying segments.** The canvas frees volunteer-run points up to 100 tools but also lists cooperatives as subscribers. Finance suggests limiting or removing the free tier if support cannot be controlled. | Decide under BR-035 using measured support effort. Make no public pricing promise before then. |
| C-13 | **Growth by month 12.** Canvas obtainable market: 20 points in year one. BD realistic: 8 live, 2 paying. Finance base: 12 active, 1 paying. Finance upside reaches 20. Their month baselines and activity definitions may differ. | Treat 20 as upside only. Set no market-share target. Re-forecast after Discovery and the pilot. |
| C-14 | **Processor breach notice.** Compliance: 24 h or less. Legal: possibly 24–48 h, only if achievable. | Always without undue delay. Aim for 24 h; commit contractually only after confirming out-of-hours cover. |
| C-15 | **Backup retention.** Operations: 30 days. Compliance: rolling 35 days. | Controller and privacy reviewer decide before Gate B. |
| C-16 | **Overall risk level.** Compliance says Medium; Legal and Risk say High. | Manage as **High**. |

## 8. Success Criteria & Kill Criteria
### Success Metrics
Thresholds are proposed. Confirm them after baseline research and before the pilot. Report counts with percentages.

**North star:** loans completed and returned on time per lending point per month, shown with total loans due, on-time percentage and loans still unreturned.

**Discovery (needed for Gate A)**
- [ ] At least 5 lending points interviewed; at least 3 show a recurring operational problem with records or recent examples and want to change.
- [ ] One lending point commits in writing, with a named lead, at least two volunteers, inventory, time and acceptance of the setup effort.
- [ ] A prototype test with at least 5 volunteers shows median cataloguing under 2 minutes. Scanning or typed entry works on their phones.
- [ ] The partner permits advance booking, and at least 6 of 10 or more members describe a realistic recent case where they would have used it (an early signal only).
- [ ] Records support the loan target, or the target or duration is changed. Email reach, desk connectivity and opening hours are checked.
- [ ] A simpler or existing option fails an important partner need.
- [ ] At least 3 possible payers, including municipal budget holders where available (Product asks for at least 3 municipal ones), review the sample report and a specific price. At least one identifies budget line, approver and purchase route, and at least one municipal budget holder gives a view on reports, price and buying route. If municipal demand is not credible, the revenue model changes or a subsidised path is explicitly approved.
- [ ] The C-03 funding condition is met for the chosen path.
- [ ] Reachable lending points in the city are counted, separating existing from prospective ones.
- [ ] A plan exists to control support effort, targeting about 0.5 hours a month per paying point and 0.25 per free point, or limiting or removing the free tier.

**Pilot**
- [ ] At least 100 loans in 8 weeks, or the revised target agreed before launch.
- [ ] At least 80% of the agreed inventory catalogued and a first real loan recorded within 7 days of onboarding.
- [ ] Median cataloguing time under 2 minutes; other NFR-004 task targets met.
- [ ] At least 95% of physical loans recorded, and at least 95% of completed returns checked in through the application.
- [ ] At least 95% of returns have a condition result.
- [ ] At least 80% of loans that fell due are returned on time, and no worse than a comparable baseline if one exists.
- [ ] At least 40% of loans in the final four weeks start as member reservations, excluding volunteer-created walk-in records (C-11).
- [ ] At least 40% of newly onboarded members with a full 30-day window reserve or borrow within it.
- [ ] At least 80% of scheduled volunteers use the application on duty in each window: by day 1, days 2–7 and days 8–30. Only those with a shift count; otherwise report "not measurable".
- [ ] At least 80% of responding volunteers rate ease of use 4 or 5 out of 5, and at least 80% of responding members rate reservation 4 or 5.
- [ ] Volunteers and coordinator prefer the application to their old method, give concrete reasons and choose to keep using it.
- [ ] Zero double allocations and zero check-outs of blocked tools.
- [ ] At least 95% of eligible due reminders accepted by the sender, with bounces tracked.
- [ ] Support and onboarding hours fully recorded and compared with the Discovery plan.

**Tracked without a pilot pass threshold**
- Losses and damaged returns per 100 loans, using baseline definitions and separating wear and pre-existing faults. Claim no reduction from this pilot alone.
- Second borrow within 60 days. Follow-up extends beyond the pilot; set a target after learning past borrowing frequency.
- Member day 1, 7 and 30 return (descriptive only) and optional NPS.
- Lending points active after six months and number of paying points.

**Commercial evidence (separate from pilot success):** credible payer and price, written intent, measured support cost and a revised financial case. Milestones are first paid invoice, two paying points, repeatable sales and renewal. On Finance's assumptions, €150 a month with low support (0.5 and 0.25 hours) and three free points per paying point needs **33 paying points (plus 99 free)** for monthly operating break-even. This excludes growth acquisition and recovery of earlier losses. At €40 with 2 and 1 hours, it never breaks even.

### Kill Criteria
These are proposed from the analyses' gates and verdicts. "Stop" means no further build spend or expansion until the owner records a new decision. A live service needs a safe wind-down with data export and deletion.

- Discovery finds little recurring pain: fewer than 3 of 5 points meet the problem criterion.
- No lending point will commit volunteers, inventory and time.
- An existing or configured tool meets the important needs at acceptable effort and cost. Use it instead of building.
- **Commercial path:** there is no credible payer or too few reachable lending points, or the payment gate fails. Stop commercial investment. Continue only if the owner explicitly re-approves a funded civic project or capped trial and its gates are met.
- No funding or approved spending limit covers the next phase, or spending would exceed the approved cap without re-approval.
- Liability, insurance, safety duties or data protection cannot be resolved. No real loans or data are processed as applicable.
- A required municipal obligation, such as ENS, is unaffordable. Stop the municipal route.
- At pilot end, the site or volunteers choose to return to their old method, or recording remains too incomplete for reliable availability after agreed corrective action.
- The second release or ongoing operation has no funding or owner by pilot end. Don't expand; agree continuation or shutdown with the site.
- Any blocked tool can be reserved or checked out, or a serious safety or data incident occurs. **Suspend** the affected activity immediately; resume only after review and clearance. This is not automatic discontinuation.

**Pivot rather than stop:** if operational pain is strong but members won't reserve ahead, reassess a volunteer-only loan register. **Unresolved evidence:** continue limited research only with newly approved funding.

### Post-Launch Review
A review will be conducted 30-90 days after launch to assess:
- Actual vs. expected success metrics
- Whether kill criteria have been triggered
- Next steps (continue, pivot, or discontinue)

With launch at the proposed pilot start of 2027-03-01, hold a 30-day review on **2027-03-31**, the end-of-pilot decision on **2027-04-23** and a final review within the window on **2027-05-28**. Also review support hours, cost, incidents, access and retention. Check 60-day repeat borrowing after each eligible cohort completes its window (about **2027-06-22** for first loans made by pilot end). Check six-month activity around **2027-09-01**.

## 9. Budget Summary
**Finance planning estimate, to the end of the second release.** Amounts are in EUR without tax. They are unquoted assumptions with all listed labour costed at €300 a day for developer and designer and €250 for product owner and QA. Finance's arithmetic was done by hand. The estimate **does not price extra development for the revised pilot scope**.

| Category | Estimate | Notes |
|----------|----------|-------|
| Development | €47,250 | To pilot end €34,250 (developer €20,250; product owner €9,500; design €3,000; QA €1,500). Second release €13,000. |
| Infrastructure | €900 | To pilot end €700; second release €200. Includes tools, licences, email, and label and test equipment. |
| Operations | €2,500 | Privacy and legal €2,000 and translation review €500, all before pilot end. This is not ongoing operations and may be too low (C-02). |
| Contingency (15%) | €7,598 | To pilot end €5,618; second release €1,980 |
| **Total** | **€58,248** | **To pilot end €43,068** (€18,068, or 72%, above €25,000); second release €15,180 |

**Release phases (Finance base case)**

| Phase | Amount | Release condition |
|---|---:|---|
| 0: Discovery | €6,153 | Owner accepts it may end the project; adequacy depends on C-02 |
| 1: Pilot build and pilot | €36,915 | Gate A; amount must be re-estimated |
| 2: Second release | €15,180 | 100 pilot loans (or the agreed revised target), measured support, viable price or funding; Gate E also applies before adding sites |
| 3: Operations, months 7–36, net of revenue | €135,993 | Committed revenue or grant covers the plan; review every 6 months |
| 4: Reserve (6 months of month-36 burn) | €33,390 | Held against remaining burn |
| **Total through month 36 with reserve** | **€227,631** | The reserve does not make the product self-funding |

**Outlook**

| Scenario | 3-year revenue | 3-year cost | Net cash flow | Approximate NPV (12%) | Funding with reserve |
|---|---:|---:|---:|---:|---:|
| Downside | €1,920 | €162,044 | −€160,124 | −€138,000 | €183,458 |
| Base | €8,040 | €202,281 | −€194,241 | −€165,000 | €227,631 |
| Upside | €21,960 | €280,536 | −€258,576 | −€215,000 | €314,712 |

- No scenario breaks even within 36 months, and faster growth loses more under these assumptions.
- Base monthly net burn is €3,824 at month 12 and €5,565 at month 36.
- Removing paid maintenance labour cuts the base deficit by €75,000 to €119,241. It shifts a real cost to unpaid people.
- With all labour paid, €25,000 lasts about 11 weeks with contingency spread evenly, or 12.7 weeks with it unused. With an unpaid product owner and 15% contingency on the rest (€32,143), it lasts about 14.8 weeks. None reaches the end of the pilot.

**Possible additions and uncertainties**
- **Legal and insurance:** for illustration only, replacing Finance's €2,000 privacy and legal allowance with Legal's €5,450–14,850 would add **€3,450–12,850 before contingency**. Scope may overlap other Finance lines, so this is not a revised total. Legal's range includes company formation and brand filing but excludes VAT, tax advice and litigation.
- **Conditional external costs (alternative estimates, not additive):**
  - ENS: €3,000–20,000+ (CMP) or €3,000–15,000+ (LEG).
  - Payments review: €1,000–5,000 (CMP) or €2,000–6,000 (LEG).
  - Municipal contract review: €1,500–5,000.
  - Accessibility: €0–3,000 for scoping and testing (CMP, included in its main range) or €1,500–5,000 for an audit excluding fixes (LEG).
  - SOC 2 or ISO/IEC 27001, only if demanded: €10,000–40,000+.
- **Not clearly priced:** municipal reporting, backup contact, developer replacement and any development needed for added controls.

## 10. Timeline
**Proposed calendar, not approved.** It assumes Discovery starts 2026-11-30 and allows a two-week holiday pause (2026-12-21 to 2027-01-03). The sources set no start date, and Finance assumes no holiday slippage. Re-forecast costs and dates at Gate A. Public holidays in early December and at Easter (late March 2027) may reduce availability. Discovery is very full for a part-time product owner and may need extending.

| Milestone | Date | Dependencies |
|-----------|------|-------------|
| Owner decisions: purpose, city, advice owner, Discovery budget; confirm product owner and developer | 2026-11-30 | BRD review; funding |
| Discovery starts (week 1) | 2026-11-30 | Approved Discovery spend; interview privacy notice; access to participants |
| Product liability and transposition check | By 2026-12-08 | Legal adviser engaged immediately. This check does not move an earlier build outside the new regime. |
| Discovery ends and Gate A decision (week 3) | 2026-12-18 | Section 8 Discovery criteria; revised estimate; funding; Gate A conditions. If unmet, stop, pivot or explicitly extend. |
| Pilot build starts (week 4); main design work in weeks 4–5 | 2027-01-04 | Gate A passed |
| Draft processing agreement and privacy documents (week 6) | 2027-01-22 | Data map and role decision |
| Build complete; support owner, backup handover and restore test done (week 11) | 2027-02-26 | Re-estimated scope fits 8 weeks, otherwise move later dates |
| Gates B, C and D (pilot agreement) cleared | Gate D before signature; B before real data; C before first loan; all by 2027-03-01 | Entity, agreements, advice, insurance, security and safety tests, training. Real catalogue loading may precede launch; member data waits for Gate B. |
| Pilot launch (week 12) | 2027-03-01 | Gates B and C |
| First-week activation check | Within 7 days of onboarding | Catalogue loaded; first loan |
| 30-day review | 2027-03-31 | Pilot data |
| Second-release funding and capacity decision (weeks 17–19) | 2027-04-05 to 2027-04-23 | Measured use and support; funding source |
| Pilot ends: loan target and continuation decision (week 19) | 2027-04-23 | Section 8 metrics and kill criteria |
| Second release: fault-report form, collection reminders if not already delivered, and refinements to reminders and overdue list (6 weeks) | 2027-04-26 to 2027-06-04 | Continuation decision and funding. Re-plan if funding is late. |
| Add three lending points | Not before 2027-06-04 | Gate E; second release accepted; Gates B–D for each point as applicable |
| Final review in the 30–90 day window | 2027-05-28 | Pilot results |
| Repeat-borrowing follow-up | About 2027-06-22 | 60-day cohort windows complete |
| Six-month activity check | About 2027-09-01 | Service still running |
| Paid or municipal offer | Not scheduled | Commercial evidence; BR-034 if reporting is sold; Gates D and M as applicable |

## 11. Approval
This table is blank on purpose: this draft approves no product, spending or compliance position. Under the project workflow, review decisions are recorded in `review/<product>.json` by the owner using `record_decision.py`.

| Name | Role | Signature | Date |
|------|------|-----------|------|
| Ubay Gonzalez | Owner | | |
| To be named | Product owner | | |
| To be named | Legal and privacy reviewer | | |
| To be named | Finance reviewer | | |
| To be named | Technical lead | | |
