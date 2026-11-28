# Business Requirements Document: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Author:** Claude (AI-drafted business analysis)
- **Approvers:** Ubay Gonzalez (pending)
- **Status:** Draft

---

## 1. Executive Summary

Residents who do occasional home repairs need tools they rarely use. The canvas says informal lending points track those tools in notebooks or spreadsheets, so tools go missing, damage can't be traced and bookings clash. The proposed solution is a mobile web application for one lending point per installation. Members see availability and reserve tools. Volunteers manage the catalogue, loans, returns, tool condition and overdue items. Version one takes no payments.

**The evidence is weak.** This is a sample product for a trial run. There are no design partners or client feedback, and the canvas says all its figures are assumptions. No legal source cited by the Compliance or Legal analyses has been verified.

**The canvas budget does not pay for this release.**
- The canvas allows €25,000 to the end of the pilot.
- Finance estimates **€43,068** for roughly the canvas's pilot scope, a gap of €18,068. This includes a paid product owner, QA and 15% contingency.
- The Must requirements below add work to the canvas pilot, including reminders, an overdue list, safety controls and data handling. **No analysis has estimated this revised scope.**
- The 6-week second release has no stated funding.

The team recommendations support limited next steps, not a commitment to build. Business Development, Finance, Operations, Product and Risk recommend discovery before any build decision. Finance rates the product **Not Viable** as a self-funding business.

**Recommendation:**
- Authorise at most the 3-week discovery. Finance allows €6,153 for it, but that may not cover the legal work the Legal and Compliance analyses ask for in this period.
- Do not authorise the build until the Discovery gate (§6) is met, the Must scope is re-estimated and it is funded or reduced.
- Do not allow real member data or loans until the data protection and safety conditions are cleared.

**Scope of the first release (the pilot release):** BR-001 to BR-014 are Must.

**Deferred from the first release:**
- **Should:** camera scanning, collection reminders, the member fault-report form, CSV import, tool photos, members' own loan view with disputes, and the customer data export.
- **Could:** history browsing screens, municipal usage reports and attaching signed documents.
- **Not in the product scope of this BRD:**
  - Payments, deposits and late fees
  - Subscription billing and tier limits
  - Management of several lending points together
  - Cooperative-specific membership features
  - SMS
  - Native apps
  - Commercial rental or a marketplace
  - Peer-to-peer lending
  - Delivery logistics
  - Automated judgements about damage, fault or member standing
- **Assurance work:** SOC 2 and ISO/IEC 27001 are deferred until customers ask. ENS (Spain's National Security Framework) work is not funded. A municipal contract or municipal pilot cannot proceed until its applicability is settled.

**If the Must scope still doesn't fit:** first drop all Should and Could work from the funded plan. Then extend the schedule with matching funding, or re-scope to a **volunteer-only loan register**. That option removes BR-004 and BR-005 and narrows BR-006 to walk-in, overdue and blocked-tool conflicts. It would not test member reservations, and this BRD would need revision.

## 2. Business Objectives
- **Primary objective:** Show at one volunteer-operated lending point that volunteers will keep accurate loan records in the application with acceptable effort, and that enough members will reserve ahead to make online availability useful.
- **Secondary objectives:**
  - Know where each tool is, who has it, when it is due and whether it may be lent.
  - Prevent conflicting allocations and follow up late returns with less volunteer effort.
  - Keep tools marked broken, under repair or reported unsafe out of lending.
  - Measure cataloguing time, loan source, on-time return and support effort.
  - Test separately whether any payer or funder will support the service. A volunteer pilot does not show that municipalities will pay.
- **Alignment with company strategy:** This cannot be assessed because the sources give no company strategy or product portfolio. Before further funding, the owner must say whether this is a commercial software business, a funded civic-tech project or a trial with a fixed spending limit.

## 3. Stakeholders
| Name | Role | Responsibility | Sign-off Required |
|------|------|---------------|-------------------|
| Ubay Gonzalez | Idea owner; assumed project sponsor | Project purpose, funding, scope and gate decisions | Yes |
| TBD | Product owner (part-time) | Discovery, priorities, pilot relationship, metrics, acceptance | Yes |
| TBD | Developer (build and operations) | Estimate, delivery, hosting, backups, incidents | Yes (feasibility and estimate) |
| TBD | Designer (about 10 days) | Phone workflows, labels, usability and accessibility design | No |
| TBD | Support and onboarding owner | Volunteer training, first-line support, time tracking | No |
| TBD | Backup technical contact | Handover, restore, restart and rollback | No |
| TBD | Privacy and legal adviser | Data roles, agreements, liability, product liability, loan terms | Yes (before real data and loans) |
| TBD | Insurer or broker | Written confirmation of cover and exclusions | Written confirmation required |
| TBD | Pilot association coordinator | Lending rules, inspection, membership, insurance, expected data controller | Yes (pilot scope and entry) |
| TBD (at least two) | Pilot volunteers, including a lead | Catalogue, handovers, safety holds, feedback | No |
| TBD | Members (adult borrowers in the pilot) | Reserve, borrow, return, report faults | No |
| TBD | Municipal budget holders and cooperative payers | Price, reporting needs, purchase route | No (a contract would need separate approval) |

## 4. Business Requirements

### 4.1 Functional Requirements

Priorities apply to the pilot release. There are 24 requirements: **14 Must (58%)**, 7 Should and 3 Could. Should and Could items are not funded.

| ID | Requirement | Priority | Source |
|----|------------|----------|--------|
| BR-001 | The product gives each person an individual account with a member, volunteer or lending-point administrator role. It supports secure sign-in and account recovery from a phone. An authorised person can remove access, which also ends active sessions. | Must | Product §3; Operations §1; Compliance §3; Legal §2 |
| BR-002 | Authorised volunteers can create and update a minimal member record and record adult eligibility without storing a date of birth. Only eligible adults can borrow in the pilot. Members can read the lending point's layered privacy notice. Where the product collects their data directly, the notice is available at that point. | Must | Product §3; Compliance §1; Legal §2, §3 |
| BR-003 | Volunteers can add, edit and retire tools, keeping their history. Each tool has a unique label code and its safety instructions and warnings, which borrowers can read. Volunteers can print label sheets that show a typeable code. A photo is not required. | Must | Canvas §4; Product §3; Compliance §2; Operations §1 |
| BR-004 | Members can browse the lending point's catalogue and see each tool's availability by date. They do not see who holds or reserved it. "Available" is never presented as safe, inspected or certified. | Must | Canvas §3, §4; Product §3; Compliance §2, §3; Legal §2 |
| BR-005 | Members can reserve and cancel from a phone, and volunteers can do both for them. Reservations follow the pilot point's agreed loan period, collection and missed-collection rules. | Must | Canvas §4; Product §3, §4; Risk §5 |
| BR-006 | Reservations, walk-in loans, overdue tools and blocked tools share one availability record. It prevents conflicting allocations, including simultaneous requests. An overdue or blocked tool cannot be checked out. When one affects a later reservation, the reservation is flagged for a volunteer to resolve. | Must | Product §4; Operations §4; Risk §2 (R5, R18) |
| BR-007 | Volunteers can check tools out and in, including to walk-in borrowers, finding each tool by search or typed code. Every loan has a named borrower and a due date. Condition is recorded at both check-out and check-in, including "no issue", with the time and the person who recorded it. | Must | Canvas §4; Product §3; Compliance §2; Legal §3; Risk §5 (R17) |
| BR-008 | Volunteers can record a fault or safety report received through any channel and mark a tool broken, under repair or unsafe. This immediately blocks new reservations and check-outs, flags existing reservations and gives the volunteer a way to warn those members and record that it was done. Only an authorised person can release the tool, with a recorded reason. Reports, status changes and releases are timestamped and attributable. | Must | Compliance §2; Legal §2, §4; Product §3; Risk §5 (R7) |
| BR-009 | Before a loan, the product shows the applicable loan rules and safety information and records the borrower's acknowledgement: person, tool or loan, time, text version and language. Walk-ins are included. It is not presented as a waiver or a release from liability. | Must | Legal §3, §5; Compliance §2 |
| BR-010 | Volunteers can see all overdue loans, with the borrower and due date, and follow them up manually. | Must | Canvas §4; Product §3; Operations (G5); BizDev §1; Risk §6 (R6) |
| BR-011 | The product automatically emails due and overdue reminders without promotional content. It avoids duplicate sends. Volunteers can see failed or bounced reminders and borrowers with no email address. | Must | Canvas §3; Product §3, §4; Operations (G5); BizDev §1; Finance §6; Risk §6 |
| BR-012 | Authorised volunteers can view basic, factual loan records for each tool and member. These include loan source (reservation or walk-in), due and return times and condition, so that pilot measures can be calculated. Corrections and disputes can be recorded with an audit trail. The product assigns no scores or automatic bans. | Must | Canvas §4, §9; Product §3, §5; Compliance §1; Legal §2; Risk §5 |
| BR-013 | An authorised administrator can handle member data requests: access, correction, export where applicable, restriction, objection, blocking and erasure. The product applies the controller's approved retention periods, including blocking before deletion where required. | Must | Compliance §1, §4; Legal §2; Risk §6 (R8) |
| BR-014 | For outages, volunteers can keep an up-to-date copy of current loans, reservations and blocked tools outside the application, with minimal personal data. They can later enter backdated loans, returns and acknowledgements, and resolve any conflicts. | Must | Operations §3; Legal §3; Product §4; Risk §5 (R18) |
| BR-015 | Volunteers and members acting in a handover can scan a printed label with a phone camera to identify a tool. Typed code remains available, and scanning gives no access without sign-in. This becomes Must if manual entry misses the handover time target. | Should | Canvas §4; Product §3; Operations §1; Risk §2 (R14) |
| BR-016 | The product emails a reminder to collect a reserved tool. | Should | Canvas §4; Product §3 |
| BR-017 | Members can report a fault in the application and receive confirmation. A safety report blocks the tool immediately under BR-008 and appears in a visible queue with a responsible person. The form warns that it is not an emergency channel and asks users not to include health details. | Should | Canvas §4, §10; Legal §2, §3; Compliance §1; Product §4 |
| BR-018 | Volunteers can preview and import tool inventory from a CSV file. This becomes Must if discovery shows manual setup would block the pilot. | Should | Product §3; Risk §2 |
| BR-019 | Volunteers can add an optional tool photo. The product resizes it, removes location metadata and tells the user to keep people and home interiors out of it. | Should | Canvas §4; Product §3; Compliance §1; Legal §1; Operations §1 |
| BR-020 | Members can see their own reservations and loan history and dispute a damage entry in the application. Until then, volunteers handle requests under BR-012 and BR-013. | Should | Compliance §1, §3; Legal §4; Risk §5 |
| BR-021 | An administrator can export the lending point's catalogue, loan and member data in a portable format for exit or shutdown. This becomes Must if review finds a switching or export duty applies to the pilot. | Should | Compliance §4; Legal §2, §3; Risk §5 |
| BR-022 | Authorised volunteers can browse and filter detailed history by tool and member. | Could | Product §3, §4 |
| BR-023 | The product produces aggregate usage reports, suppressing small counts that could identify people. Build only after a payer confirms what it needs. It is a prerequisite for a paid municipal offer based on reporting. | Could | Canvas §5, §7; BizDev §1; Compliance §4; Finance §6; Product §3; Risk §1 (R2) |
| BR-024 | An authorised volunteer can attach a signed document to a member or loan, with restricted access. This becomes Must if legal, insurer or customer review requires signed documents to be held in the product. | Could | Canvas §12; Legal §3 |

### 4.2 Non-Functional Requirements
| ID | Requirement | Category | Target |
|----|------------|----------|--------|
| NFR-001 | Core pages and actions respond quickly on phones. | Performance | At the 95th percentile on a typical mobile connection: catalogue and availability under 2 s; saving a reservation, check-out or check-in under 3 s |
| NFR-002 | The server enforces least-privilege roles and keeps each lending point's data separate. | Security | Tests show no access across members beyond role or across lending points. Members see only their own personal records. No shared logins. Multi-factor authentication for lending-point administrators and all vendor or operator accounts. Sessions expire and sign-in attempts are limited. |
| NFR-003 | The service can grow to more lending points without separate codebases. | Scalability | One installation and separate database per point, on shared infrastructure and one codebase version, with scripted setup, upgrade, backup and restore. Design for the 20-point year-one assumption, with no multi-site features. |
| NFR-004 | Data and credentials are protected. | Security | TLS 1.2 or later (1.3 preferred). Databases, photos and backups encrypted at rest. Salted adaptive password hashing or a reputable identity provider. No secrets in source code. Dependencies patched. Random label identifiers with no personal data. No personal data in reminder links, and links expire. |
| NFR-005 | Sensitive actions can be traced. | Auditability | Attributable, timestamped logs of loans, condition and status changes, corrections, permissions, exports and deletions. Support access is authorised, time-limited and logged. |
| NFR-006 | Personal data collection is minimal. | Privacy | Name, one contact channel, membership reference and status, adult eligibility and loan records, plus only what accounts, safety and audit require. No ID number or copy, date of birth, home address or intended health data. No personal data in error reports, and none unnecessary in logs. No optional trackers. No vendor reuse for analytics, marketing or comparisons between points. Pilot measures serve the lending point under its instructions. |
| NFR-007 | Data location and transfers are controlled. | Privacy | EEA hosting preferred. Every provider and remote access path is recorded. Any transfer outside the EEA has a verified lawful mechanism. |
| NFR-008 | Retention can be set and enforced. | Data retention | Proposals pending controller approval: inactive accounts, 24 months with notice; cancelled or unused reservations, 3 months; incident-free loans, 12 months in active use, then blocked as required before deletion or true anonymisation; delivery logs, 90 days; security logs, 12 months. Damage and injury records follow reviewed periods. Erasures and blocks are reapplied after a restore. |
| NFR-009 | Data can be recovered. | Recoverability | At least daily encrypted backups of databases and photos, away from the production host. Backup retention of 30 or 35 days, pending privacy decision. Maximum data loss 24 h; recovery within 1 business day. Restore tested before the pilot and quarterly. |
| NFR-010 | The pilot service is reliably available. | Availability | Internal objective of 99.0% a month, not a contractual SLA. One developer cannot provide continuous cover. |
| NFR-011 | Failures are detected. | Observability | Uptime checks, error tracking and alerts for failed backups, failed or missed reminder jobs, bounces and capacity |
| NFR-012 | Reminders are processed reliably. | Reliability | Passed to the email provider within 1 h of schedule. At least 95% of eligible due reminders accepted, with bounces tracked. Sending domain authenticated (SPF, DKIM, DMARC). Delivery is not guaranteed. |
| NFR-013 | Core tasks are quick enough to replace the current method. | Usability | Median: add a tool, including a prepared label and any photo used, under 2 min; registered member reserves in under 1 min; check-out or check-in under 30 s and no more than 15 s slower than the current method. A failed scan does not restart the task. Volunteers can help people without email or a smartphone. |
| NFR-014 | The interface is accessible. | Accessibility | Designed and tested to WCAG 2.1 AA. This alone does not establish legal conformity. |
| NFR-015 | The product, notices, safety text and emails use the pilot's languages. | Localisation | Spanish and Catalan with equivalent meaning, kept in translation files. Both are planned from the first release; confirm after the city is chosen. |
| NFR-016 | Core workflows work on volunteers' and members' phones. | Compatibility | Mobile web on current Android and iOS browsers, with no native app. All core tasks work without camera access. |

## 5. Constraints
- **Budget:**
  - The canvas assumes €25,000 to the end of the pilot (about week 19). It states no funding for the second release or later operation.
  - Finance's estimate is €43,068. Even without contingency it is €37,450.
  - With the product owner unpaid, cash cost is €27,950 without contingency, or €32,143 with it. Both exceed the budget.
  - With all labour paid and contingency spread evenly, €25,000 lasts about 11 weeks, roughly to the end of the build and before the pilot.
  - The Must scope needs a new estimate. The 8-week build is not shown to be feasible for it.
- **Timeline:** The canvas gives 3 weeks of discovery, 8 of build, 8 of pilot and 6 of second release, 25 in total. The team is one part-time product owner, one developer and a designer for two weeks. §10 allows no holiday or gate-delay slack.
- **Regulatory:** These are provisional constraints for qualified review, not verified legal conclusions.
  - **Before real member data:**
    - Controller and processor roles are documented. The proposed arrangement is the lending point's responsible organisation as controller and the vendor as processor, depending on who actually makes the decisions.
    - A processing agreement, privacy notice, record of processing, subprocessor list and transfer check are in place.
    - Lawful bases, retention, impact assessment screening and the need for a data protection officer are decided.
    - The breach runbook is ready. A controller generally has 72 hours to notify the authority of a notifiable breach; the processor must tell the controller without undue delay.
    - Discovery interviewees need their own short privacy notice.
  - **Before real loans:**
    - Injury and damage responsibility, loan or hire classification (including the effect of fees), waiver approach, product safety duties and lending-point rules are reviewed.
    - The rules cover inspection, maintenance, warnings, excluded high-risk tools, eligibility, recalls and incidents, each with an owner.
    - The pilot association's insurer confirms cover for lent tools, volunteers, members and third-party injury.
    - Supplier cover is bound, or counsel's reasons for not requiring it are recorded. The confirmation addresses software-related bodily injury and product liability exclusions.
    - No waiver is relied on to remove liability for personal injury.
  - **Product liability:** Legal and Compliance report that Directive (EU) 2024/2853 treats software as a product and applies to products placed on the market or put into service after **9 December 2026**. The planned pilot falls after that date. Verify the text, Spain's transposition and vendor exposure now. Don't assume a free tier is excluded.
  - **Before signing or charging a customer:** A contracting entity and terms exist. Associations may count as consumers. Tax and invoicing duties are checked. IP assignments or equivalent employment terms are needed, preferably before work starts. Legal proposes considering a Spanish limited company.
  - **Municipal pilot or contract:** ENS applicability and category, accessibility, procurement, data protection officer and contract terms must be resolved first.
  - **Before the pilot:** Check accessibility, Data Act switching, hosting-service duties, consumer and language rules, and cookies.
  - **Later changes:** Payments, another country, access for minors, a native app or an AI feature each need a new review.
- **Technical:**
  - Mobile web, one lending point per installation.
  - No payments, SMS or native app.
  - Manual code entry must work before camera scanning.
  - Email is the only automated reminder channel, so email reach must be checked.
  - Connectivity at the lending desk is unknown, so a manual fallback is required.
  - One developer builds and operates the service.

## 6. Assumptions & Dependencies
### Assumptions
1. Associations will leave the notebook if adding a tool takes under two minutes. At that rate, 100 tools still take about 3 h 20 min.
2. Members will reserve ahead. Walk-ins must work either way.
3. Municipalities will pay for usage reporting. The pilot does not test this, and the report is not funded.
4. Volunteers have phones that can scan printed labels.
5. Naming a borrower and due date will reduce losses and damage. This is unproven, and one pilot cannot establish it.
6. The first launch is in Spain, in a city not yet chosen. Barcelona is only a suggestion to investigate.
7. The pilot uses one volunteer-operated point. The association owns and lends the tools; the vendor never holds, inspects or lends them.
8. Borrowers are adults, and the pilot point's current handling of fees and deposits outside the application is acceptable.
9. The free tier covers volunteer-run points up to 100 tools. Paid points are assumed at €40 a month. Treatment of small cooperatives, municipal points and municipally funded associations is unresolved. No revenue is planned from the pilot.
10. Hosting costs under €3 per point per month. Operations estimates €13–92 for a single pilot point and about €2–7 per point at 20 points, so this is doubtful.
11. The market figures (about 8,100 municipalities, 1,500 districts and 20 first-year points) are unresearched. They mix different units and should not be used for planning.

### Dependencies
1. **Owner decisions:** project purpose, city to investigate, funding, and who obtains legal and privacy advice. Open questions remain on liability, data roles, deposits and late fees, and city.
2. **Discovery coverage:**
   - Interview at least 5 lending points and observe handovers at 2 or more.
   - Speak with at least 10 members, including people less comfortable with phones.
   - Prototype-test with at least 5 volunteers, including cataloguing, typed codes and scanning.
   - Interview at least 3 municipal budget holders or managers, with a mock report and a price. Test cooperative payment separately before counting on it.
   - Compare the current method, myTurn (if accessible) and a generic tool. Ask about any required municipal system.
   - Check legal form, tool ownership, rules, fees, insurance, minors, loan volume, losses, email reach, connectivity and opening hours. Record baselines.
3. **Proposed Discovery gate (needs owner approval).** All of the following:
   - At least 3 of 5 points show a recurring problem through records or recent examples and want to change.
   - One point commits in writing, with a named lead, at least two volunteers, inventory and time.
   - Median cataloguing time is under 2 minutes, the partner accepts total setup effort, and scanning or typed codes work on volunteers' phones.
   - The partner allows advance booking, and at least 6 of 10 members describe a realistic recent case for using it.
   - The site's volume supports 100 loans in 8 weeks, or the target or duration is revised and re-costed.
   - An existing or simpler option fails an important need.
   - **If commercial:** at least 2 payers give written interest at €150 a month or more, with purchase route, approver and timing identified. A grant or sponsor commitment may be equivalent. There is also a credible plan to reduce support effort or limit the free tier, and a revised financial case.
   - **If civic-tech or a trial:** a named funding source or approved spending limit replaces the commercial condition.
   - The Must scope has an estimate that fits an agreed schedule and funded budget, with product owner and support time paid or explicitly committed unpaid.
   - Liability and data roles have named owners and are resolved enough to design, with a route to clearance before real data and loans.
4. **Before the build:** IP assignments or confirmed employment terms, confirmed developer and designer availability, and an initial check of a distinctive brand name ("Tool Library" is treated as a working title). Recruit a reserve pilot site.
5. **Pilot entry:**
   - The data and loan conditions in §5 are cleared.
   - A pilot agreement is signed, and member terms and loan rules are reviewed.
   - Tests cover conflicts, safety blocking (including existing reservations and fallback), role separation, restore and alerts.
   - Reminders and their failure reporting are tested.
   - Core tasks work without a camera on volunteers' phones.
   - The catalogue is loaded, volunteers are trained and the paper fallback is rehearsed.
   - A support owner, backup technical contact, urgent contact for lending sessions, and breach and safety runbooks are in place.
6. **External services:** hosting, backup storage, transactional email, domain, monitoring and printed labels. Each needs an owner, data terms where relevant and an exit route. Accounts belong to the project, with two authorised administrators.
7. **Support model:** Local volunteers help members, and the support owner helps volunteers. Pilot support has agreed cover during lending sessions and no 24/7 promise. Time spent is recorded from discovery onward.

**Conflicts between analyses**

Proposed resolutions are not approved decisions.

| # | Conflict | Proposed treatment in this BRD |
|---|----------|--------------------------------|
| C1 | **Cost.** Finance estimates €43,068. Operations estimates €27,400–29,400 with 10% contingency, excluding product owner and support pay. They differ on developer rate (€300 or €350 a day), developer days in the pilot (20 or 16) and product owner days (38 or 28.5). | Use Finance for the budget summary and obtain real quotes. |
| C2 | **Legal and compliance cost.** Finance allows €2,000 for privacy and legal work. Legal estimates €5,450–14,850 including setup and insurance. Compliance estimates about €4,700–22,100, including insurance but excluding ENS, payments and SOC 2 or ISO. The scopes overlap and differ. | Do not add them together. Treat Finance's allowance as likely too low and get quotes early. |
| C3 | **Reminders and overdue list.** The canvas puts them in the second release. BizDev, Operations, Product and Risk favour moving them into the pilot (BizDev and Finance also allow narrowing the claim). | Both are Must (BR-010, BR-011). Re-estimate. |
| C4 | **Fault reports.** The canvas defers them. Legal and Compliance need a reporting route and blocking in the pilot, and allow a manual route. Product defers the member form. | Blocking and volunteer recording are Must (BR-008), with a documented manual route for members. The form is BR-017 (Should). |
| C5 | **Scanning and photos.** The canvas treats both as part of the solution. Product makes scanning Should and photos optional. | BR-015 and BR-019 are Should. Typed codes are in the Must scope. Assumption 4 is still tested. |
| C6 | **Reservation threshold.** BizDev proposes at least 50% of pilot loans; Product proposes at least 40% in the final four weeks. | Use Product's measure and report the whole-pilot share too. Confirm before the pilot. |
| C7 | **Price and payer test.** The canvas assumes €40 a month. BizDev tests €480 or €900–1,200 a year. Finance's gate needs €150 or more a month. Their payer thresholds differ, and Risk asks for at least one municipal budget holder. | The commercial gate uses Finance's threshold and Product's three-interview coverage. Lower prices may be tested but do not pass it without a new financial case. |
| C8 | **Viability and risk.** BizDev: Weak. Finance: Not Viable. Product: More Research. Operations: readiness 3/10. Compliance: Medium risk. Legal and Risk: High risk. | Treat overall risk as High. Release discovery spending only. |
| C9 | **Pilot site and payment evidence.** Product favours a volunteer-run pilot. BizDev also makes a possible municipal payer a top-priority partner. A non-municipal pilot reduces ENS exposure but does not test payment. | Pilot with a volunteer-operated point and test payment separately. |
| C10 | **Backup retention and breach notice.** Backups: Operations 30 days, Compliance 35. Processor notice: Compliance 24 h or less, Legal for example 24–48 h. | Privacy review decides. Agree only a notice time that can be met. |
| C11 | **Second-release funding timing.** Risk wants a funding source and decision date before the pilot. Operations places the decision in weeks 17–19. | Name the source and date before the pilot; decide in weeks 17–19. |
| C12 | **Support effort.** Operations illustrates 1 h per point per month. Finance's base assumes 2 h per paid and 1 h per free point, and its gate seeks about 0.5 h and 0.25 h. | Measure it. Make no viability claim on any of these figures. |

## 7. Risk Summary (from 02-analysis)
| Risk | Impact | Mitigation |
|------|--------|------------|
| Lending points keep using free notebooks or a simpler tool, and demand is unproven (R1, R19) | Critical: no adoption | Discovery gate, observation, prototype timing and comparison with alternatives |
| The budget runs out before or during the pilot, and later work is unfunded (R3) | Critical: stalled or abandoned service | Re-estimate, fund or cut before the build, name later funding, provide export and shutdown terms |
| No payer; reporting is undefined; municipal buying is slow (R2, R12) | Critical for the commercial case | Test price, report and purchase route; plan no municipal revenue without evidence |
| Support and the free tier cost more than subscriptions earn (R4, R11) | Critical: Finance's base shows a €194,241 deficit over 36 months | Choose the project purpose, record support time, review free tier and price before expansion |
| A borrowed tool injures someone while liability and insurance are unresolved (R7) | High likelihood-impact score; potentially severe harm | No loans until cleared; BR-003, BR-008, BR-009; physical inspection and incident owners |
| The new software product liability regime applies; a wrong tool status or lost report could contribute to harm | High: possible no-fault exposure | Early legal review, safe blocking, tests, release and audit records, insurance confirmation |
| Unrecorded walk-ins, late returns or errors make availability wrong (R5, R18) | Critical for trust and use | BR-006, BR-007, BR-014; weekly stock reconciliation |
| The pilot lacks value features or loan volume (R6) | Critical: inconclusive result | BR-010 and BR-011 in the pilot; check volume; set baselines and thresholds beforehand |
| Cataloguing or handovers are too much effort, or scanning fails (R14) | High: volunteers stop using it | NFR-013, typed codes, real-phone tests; promote BR-015 or BR-018 if needed |
| Data roles are undefined, or data is exposed (R8, R13) | High: harm, legal exposure, loss of trust | Conditions in §5; BR-013; NFR-002 and NFR-004 to NFR-008 |
| A wrong history blames or excludes a member (R17) | Medium: unfair treatment | Condition records at both ends, corrections, disputes, human review |
| One developer is unavailable (R9) | High: delay or unsupported service | Runbooks, second authorised person, backup contact, tested restore |
| The only pilot site or key volunteer drops out (R10) | High: no pilot evidence | At least two volunteers, a reserve site, exit terms |
| Reminders fail or are ignored (R16) | Medium: late returns | BR-010, BR-011, NFR-012, manual follow-up |
| Municipal ENS, accessibility or tender duties are unaffordable | High: could block municipal sales | Ask in discovery and price before quoting; no municipal start until resolved |
| Separate installations increase cost and maintenance (R15) | Medium: limits expansion | NFR-003; measure real cost before adding sites |

## 8. Success Criteria & Kill Criteria
### Success Metrics
These are proposed pilot thresholds, not benchmarks. Confirm them after baseline research and before the pilot. Report counts with percentages.

- [ ] **North star:** report loans returned on time per lending point per month, with total loans due, on-time percentage and loans still out.
- [ ] At least 80% of the agreed inventory is catalogued and the first real loan recorded within 7 days of onboarding.
- [ ] Task times meet NFR-013.
- [ ] 100 loans are completed through the application during the 8-week pilot, or a target revised before launch is met.
- [ ] At least 95% of physical loans are recorded, checked weekly against handovers and inventory.
- [ ] At least 95% of physical returns are checked in through the application.
- [ ] At least 95% of returns have a condition result.
- [ ] At least 40% of loans in the final four weeks start as a member reservation. Volunteer-created walk-in records are excluded from the reservation count.
- [ ] At least 80% of loans due are returned on time, and no worse than any comparable baseline.
- [ ] There are zero double allocations.
- [ ] At least 95% of eligible due reminders are accepted by the email provider.
- [ ] At least 40% of newly onboarded members with a full 30-day window reserve or borrow within it.
- [ ] Among volunteers scheduled for a duty shift, at least 80% use the application during one by day 1, during days 2–7 and during days 8–30. Report "not measurable" if none had a shift.
- [ ] At least two volunteers complete the core tasks.
- [ ] At least 80% of volunteer respondents rate ease of use, and at least 80% of member respondents rate reservation, 4 or 5 out of 5.
- [ ] The volunteer team and coordinator choose to keep the application over their previous method and give concrete reasons.

**Tracked without a pilot threshold:**
- Support hours per point.
- Losses and damaged returns per 100 loans, using baseline definitions and claiming no reduction from this pilot alone.
- Second borrowing within 60 days, with follow-up after the pilot.
- Six-month site retention.
- Paying points.

A successful pilot does not validate the subscription business.

**Before adding three more sites:** pilot thresholds are met, support effort is within a limit agreed in advance, the second release and at least 12 months of operation are funded (or an alternative is approved), and multi-site hosting and maintenance are tested.

### Kill Criteria
Conditions under which the product should be discontinued:

These are proposed and need owner approval.

- **Discontinue the custom product** if discovery finds little recurring pain or no lending point will commit people to changing its process.
- **Use or configure an existing option instead** if it meets the important needs with acceptable effort and cost.
- **Do not build** if the Must scope can be neither funded nor formally re-scoped.
- **Do not start, or suspend, real loans or data processing** while the relevant conditions in §5 are unmet. Suspend after a serious safety or data incident, or a double allocation or safety-block failure, until it is contained, fixed and retested. Discontinue if the conditions cannot be met.
- **Discontinue or re-scope after the pilot** if the site will not keep using it, or recording completeness or handover effort still misses its threshold with no credible, funded fix.
- **Pivot** to a volunteer loan register if the operational pain is strong but members won't reserve ahead. Reassess scope and value.
- **Stop commercial investment** if there is no credible payer and price, or measured support costs leave no viable financial case. Continue only as an explicitly funded civic project.
- **Wind down** if ongoing operation has no funding or named owner. Give notice, provide the data export (by a documented manual method if BR-021 is not built), and return or delete data as the controller instructs.

### Post-Launch Review
A review will be conducted 30-90 days after launch to assess:
- Actual vs. expected success metrics
- Whether kill criteria have been triggered
- Next steps (continue, pivot, or discontinue)

Launch means the pilot start. The first review is planned for 2027-04-09, about eight weeks later. It also covers incidents, access, retention, support time and costs. Follow up on 60-day repeat borrowing once each cohort completes its window, and on site retention at six months.

## 9. Budget Summary
Finance's estimate runs **to the end of the pilot** (19 weeks) and excludes VAT and other taxes. Its 15% contingency is spread across the rows, which are rounded. It is **not an estimate of the revised Must scope**.

| Category | Estimate | Notes |
|----------|----------|-------|
| Development | €28,463 | Developer €20,250, design €3,000 and QA €1,500, plus contingency. QA is not in the canvas team. |
| Infrastructure | €805 | Hosting, email, tools, licences, labels and test equipment (€700), plus contingency |
| Operations | €13,800 | Product owner €9,500 and privacy, legal and translation €2,500 (of which translation is €500), plus contingency. No separately costed support or backup contact. Insurance and company setup are not itemised. |
| **Total** | **€43,068** | **€18,068 (72%) over the canvas's €25,000.** Likely understates the need because of added Must scope and the cost conflicts C1 and C2. |

**Release of funds (Finance, base case):**

| Phase | Amount | Release condition |
|-------|--------|-------------------|
| Discovery (part of €43,068) | €6,153 | The owner accepts that it may end the project |
| Pilot build and pilot (part of €43,068) | €36,915 as currently estimated | Discovery gate met and revised estimate funded |
| Second release (additional) | €15,180 | 100 pilot loans, measured support hours and a viable price or funding source. Excludes any added estimate for reporting. |

**Beyond the pilot:**
- Finance's base case has a monthly net burn of €3,824 at month 12.
- Over 36 months it shows €8,040 revenue against €202,281 cost, a €194,241 deficit. Including a six-month reserve, the funding need is €227,631.
- No scenario breaks even within 36 months.
- At €40 a month and 2 support hours, each paying point loses money before fixed costs.
- Twenty points all paying €40 would bring in only €9,600 a year.
- These figures rest on unvalidated assumptions and are not forecasts.

**Not included in the total:** further legal or insurance cost under C2; ENS work (Legal €3,000–15,000+, Compliance €3,000–20,000+); and later accessibility, payments or assurance work.

## 10. Timeline
Dates **assume a start on Monday 2026-11-30** with the canvas durations back to back. No start date is confirmed. They make no allowance for December and January holidays or delayed gates, so they are optimistic. Missed gates move later dates.

| Milestone | Date | Dependencies |
|-----------|------|-------------|
| Owner sets project purpose and city to investigate, assigns advice owner and approves discovery spending | 2026-11-30 | Product owner and team availability |
| Product liability check: text, Spanish transposition, vendor exposure | By 2026-12-04 | Legal adviser engaged. This is urgent given the 9 December date; it does not by itself remove exposure. |
| Discovery (weeks 1–3): interviews, prototype, payer tests, baselines, liability, data, insurance and ENS questions | 2026-11-30 to 2026-12-18 | Access to participants; interview privacy notice; reaching them in 3 weeks is at risk |
| Discovery gate: go, pivot, use an existing option, more research or stop; Must scope re-estimated | 2026-12-18 | Gate evidence in §6; funding and capacity |
| Build prerequisites: IP terms, brand check, data and safety requirements | By 2026-12-18 | Contracting entity or interim arrangement confirmed by counsel |
| Pilot build (weeks 4–11) | 2026-12-21 to 2027-02-12 | Gate passed; designer mostly in weeks 4–5, with 2–3 days kept for usability testing. The 8-week duration is unconfirmed. |
| Draft processing agreement, notices and processing record | By 2027-01-08 | Data roles and vendor list |
| Support owner and backup contact named; handover and restore test; second-release funding source and decision date named | By 2027-02-12 | Staffing and owner decision |
| Pilot entry gate | 2027-02-12 | All pilot entry conditions in §6, including contracts, advice and insurance. Finalise data documents before any real member data is entered, even if earlier. |
| Pilot (weeks 12–19): one lending point | 2027-02-15 to 2027-04-09 | Entry gate passed; trained volunteers; loan demand |
| Second-release funding and capacity decision | 2027-03-22 to 2027-04-09 | Interim pilot results and support time |
| Pilot result, 100-loan milestone and first post-launch review | 2027-04-09 | Measures and baselines |
| Second release (weeks 20–25): agreed deferred features, such as BR-016 and BR-017, and expansion to three more points | 2027-04-12 to 2027-05-21, **unfunded and conditional** | €15,180 or a new estimate; expansion conditions in §8; each new point meets the data and loan conditions. Reminders and the overdue list move to the pilot. |
| Paid offer | Not scheduled | Payer evidence, contracting entity and terms, tax and invoicing checks; for a municipal reporting offer, BR-023 and municipal conditions |
| Follow-up on repeat borrowing and site retention | 60 days after each cohort's first loans; about six months after pilot start (2027-08) | Service still operating with an owner and funding |

## 11. Approval
| Name | Role | Signature | Date |
|------|------|-----------|------|
| Ubay Gonzalez | Idea owner / assumed project sponsor | | |
| TBD | Product owner | | |
| TBD | Developer (feasibility and estimate) | | |
| TBD | Privacy and legal adviser | | |
| TBD | Pilot association coordinator (before pilot) | | |
