# Product Requirements Document: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Product Manager:** To be named
- **Engineering Lead:** To be named
- **Design Lead:** To be named
- **Review Status:** Derived from `review/<product>.json` for this artifact's declared path and current bytes; do not set this by hand.
- **BRD Reference:** [03-brd/tool-library-brd.md](../03-brd/tool-library-brd.md)
- **BRD Review:** Check the relevant gate and lane in `review/<product>.json`; approval binds both the declared artifact path and the exact BRD bytes.

---

## 1. Overview
### 1.1 Problem Statement
Residents need tools such as drills, ladders and tile cutters only a few times a year. Informal lending points track them in notebooks or spreadsheets. The idea canvas says tools go missing, damage can't be traced to a borrower and bookings clash.

In product terms, a volunteer at a lending desk needs to answer these quickly, often on a phone with poor signal:
1. Is this tool available, now and on a given date?
2. Who has it, and when is it due?
3. Is it blocked for safety or repair?
4. What condition was it in when it left and when it came back?

Members need to see availability and reserve before travelling. Online availability is only useful if every physical loan, including walk-ins, reaches the same record.

**Evidence status:** none of this is validated. There are no design partners or client feedback. Personas, flows, defaults and targets below are assumptions or proposals.

**What this PRD does not authorise:** it approves no spending or build. The BRD recommends approving at most Discovery. Pilot build requires Gate A. The BRD's cost estimate does not price extra development for the revised pilot scope, and this story map has not been estimated.

**How to read this PRD:** details marked **(proposed)** are product choices added here that the BRD does not settle. They need confirmation in Discovery, technical design or review. Proposed BRD conflict resolutions (C-01 to C-16) still await the owner's decision. Legal points also need qualified review.

### 1.2 Goals & Non-Goals
**Goals:**
- Test whether one volunteer-run lending point keeps accurate loan records with acceptable effort.
- Test whether enough members reserve ahead to make online availability useful.
- Show where each tool is, who has it and when it is due.
- Prevent double allocations, and keep blocked tools out of lending.
- Test whether automatic reminders support on-time returns with less volunteer work.
- Keep every core task possible without a camera, and keep lending possible during an outage.
- Measure setup effort, support hours, running cost and loan volume.
- Collect evidence on whether a payer will fund reporting, separately from pilot success.

**Non-Goals:**

*BRD requirements not covered by a story:*
| BRD ID | Not delivered | Reason |
|---|---|---|
| BR-020 | Richer history browsing and filtering | Could, v2+ candidate. Basic history under BR-019 covers pilot needs. Revisit if pilot users show a need. |
| BR-034 | Aggregate usage reports and exports with small-count suppression | Won't (v1). Needs confirmed demand, an estimate and delivery before any paid offer that includes reporting. The mock report (BR-033) and the customer data export (BR-027) are separate and are covered. |
| BR-035 | Pricing and tier rules, billing and tier enforcement | The BR remains a **Must decision in Discovery**, but it is a business decision and adds no product capability. It is tracked in sections 8 and 10. Billing and automatic tier enforcement are excluded from v1. |

*Out of scope for version 1:*
- Online payments, deposits and late fees. Associations keep their current processes. If Discovery shows payments are essential, re-scope the product and business case before building.
- Native apps.
- Central management of several lending points, or sharing of records between them.
- Cooperative-specific membership features.
- Subscription billing.
- Commercial rental, marketplace, tool sales, peer-to-peer lending and delivery.
- Maintenance management beyond status and condition notes.
- Automatic scores, fault judgements, penalties or bans.
- SMS reminders. The pilot uses email only.
- Access for minors.
- AI features.
- Supplier reuse of member data.

## 2. User Personas
All persona details are unvalidated assumptions to test in Discovery. The story map uses these persona names.

### Persona 1: Member
- **Role:** Adult (18+) resident who borrows from the lending point a few times a year.
- **Pain points:** May not know what is available before visiting. May find a tool already promised to someone else. May forget a return date.
- **Goals:** Find a tool, reserve it from a phone, collect it, use it with the relevant safety information and return it on time.
- **Tech savviness:** Mixed. Some have no suitable phone, email or online confidence and need a volunteer to act for them.

### Persona 2: Volunteer
- **Role:** Runs the lending desk, handles check-outs and returns, catalogues tools and follows up overdue loans.
- **Pain points:** Notebook or spreadsheet upkeep, clashing bookings, unclear tool location, interruptions at the desk and uneven handover practice between volunteers.
- **Goals:** Finish each task quickly, without redoing work after a failed scan or lost connection.
- **Tech savviness:** Basic to moderate. Uses a personal or shared phone. Volunteers may serve infrequently, so flows must be easy to relearn.

### Persona 3: Coordinator
- **Role:** The association's lending-point administrator. Manages volunteers, lending rules, tool releases, corrections and data requests. The association is the likely data controller.
- **Pain points:** Disputed damage, no clear history, uncertain safety and data duties, and reliance on a few volunteers.
- **Goals:** Keep unsafe tools out of lending, control access, hold factual records and be able to leave with the data.
- **Tech savviness:** Moderate.

### Persona 4: Operator
- **Role:** Developer with operations duties, vendor support and the backup technical contact.
- **Pain points:** Dependence on one person, silent job failures, untested restores and the effort of running separate installations.
- **Goals:** Deploy, monitor, recover and support an installation from documented procedures, with limited and logged access to customer data.
- **Tech savviness:** High.

### Persona 5: Product Owner
- **Role:** Part-time owner of Discovery, pilot measures, the pilot relationship and release acceptance. First-line support unless reassigned.
- **Pain points:** No validated demand or baselines, undefined reporting needs and limited time.
- **Goals:** Reach continue, pivot or stop decisions using evidence agreed in advance.
- **Tech savviness:** Moderate.

## 3. Epics & Story Map
One row per story. Number stories US-001, US-002, ... across the whole PRD and
never reuse an ID. Acceptance criteria, dependencies and tasks are written per
epic in phase 06 (`06-backlog/`), after the technical design.

Priority is MoSCoW for the single-site pilot. For US-029 and US-035, it applies to the second release. Release assignment is in section 8.

### E01: Access, Members and Privacy
**Goal:** Only the right people use the system, and people receive the privacy information before their data is collected.
**Traces to:** BR-006, BR-007, BR-008, BR-025, NFR-002, NFR-010, NFR-011

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-001 | As a coordinator, I want to invite people to individual accounts with a role, so that each person gets only the access their work needs. | Coordinator | BR-006, NFR-002 | Must |
| US-002 | As a member, I want to sign in and recover access securely from my phone, so that only I can use my account. | Member | BR-006, NFR-002, NFR-011 | Must |
| US-003 | As a coordinator, I want to require a second sign-in factor for privileged accounts, so that a stolen password alone cannot expose records. | Coordinator | BR-006, NFR-002 | Must |
| US-004 | As a coordinator, I want to remove a person's access and end their sessions, so that former volunteers or members cannot keep using the system. | Coordinator | BR-006, NFR-002 | Must |
| US-005 | As a volunteer, I want to create and update a member record with minimal data, including for someone without email or a suitable phone, so that they can borrow. | Volunteer | BR-006, BR-008, NFR-010 | Must |
| US-006 | As a volunteer, I want to record that a member is eligible as an adult before they book or borrow, so that the pilot is limited to adults. | Volunteer | BR-007, NFR-010 | Must |
| US-007 | As a member, I want to read the controller's layered privacy notice before my data is collected, so that I know how it will be used. | Member | BR-025, NFR-010, NFR-011 | Must |

### E02: Tool Catalogue and Labels
**Goal:** Every lendable tool is quick to record, identify and find, with its safety information.
**Traces to:** BR-001, BR-002, BR-003, BR-004, BR-021, BR-030, NFR-001, NFR-004, NFR-005, NFR-010

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-008 | As a volunteer, I want to add and edit a tool with a unique label code, so that the catalogue matches physical stock. | Volunteer | BR-001, NFR-004 | Must |
| US-009 | As a volunteer, I want to retire a tool without deleting its history, so that it can no longer be lent. | Volunteer | BR-001 | Must |
| US-010 | As a volunteer, I want to add an optional tool photo with location data removed, so that people can recognise the tool without exposing private information. | Volunteer | BR-001, NFR-004, NFR-010 | Should |
| US-011 | As a volunteer, I want to print sheets of labels with a scannable code and a short typed code, so that I can attach them while cataloguing. | Volunteer | BR-002, NFR-004, NFR-005 | Must |
| US-012 | As a volunteer, I want to find a tool by search or typed code, so that I can act on it without a camera. | Volunteer | BR-003, NFR-001, NFR-005 | Must |
| US-013 | As a volunteer, I want to scan a label during check-out or check-in, so that I can select the tool without typing. | Volunteer | BR-004, BR-003, NFR-005 | Should |
| US-014 | As a member, I want to read each tool's safety instructions and warnings, so that I know what to consider before borrowing it. | Member | BR-021, NFR-011 | Must |
| US-015 | As a volunteer, I want to preview and import a tool inventory from CSV, so that I don't have to retype an existing list. | Volunteer | BR-030, NFR-010 | Should |

### E03: Availability and Reservations
**Goal:** Members and volunteers can book from one record that does not allow conflicting allocations.
**Traces to:** BR-008, BR-009, BR-010, BR-011, NFR-001, NFR-004, NFR-006, NFR-011

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-016 | As a member, I want to browse the lending point's catalogue, so that I can find a suitable tool. | Member | BR-009, NFR-001, NFR-011 | Must |
| US-017 | As a member, I want to see a tool's availability by date without seeing who has it, so that I can plan while others stay private. | Member | BR-009, BR-011, NFR-001, NFR-010 | Must |
| US-018 | As a coordinator, I want to set the loan period, collection hours and booking limits, so that the system applies our agreed lending rules. | Coordinator | BR-011 | Must |
| US-019 | As a member, I want to reserve an available tool from my phone, so that it is held for my dates. | Member | BR-010, BR-011, NFR-001, NFR-004, NFR-006 | Must |
| US-020 | As a member, I want to view and cancel my reservations, so that unneeded tools become available to others. | Member | BR-010, BR-009 | Must |
| US-021 | As a volunteer, I want to create or cancel a reservation for a member, so that people who can't book online can still reserve. | Volunteer | BR-008, BR-011, NFR-006 | Must |
| US-022 | As a volunteer, I want a queue of reservations affected by late returns, blocks or missed collections, so that I can resolve each one and record any contact. | Volunteer | BR-011, BR-008 | Must |

### E04: Loans, Returns and Condition
**Goal:** Every physical loan and return has an accurate record with condition and acknowledgement.
**Traces to:** BR-005, BR-008, BR-011, BR-015, BR-019, BR-022, NFR-001, NFR-004, NFR-006, NFR-010

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-023 | As a volunteer, I want to check out a reserved tool with its condition, so that the loan starts with a complete record. | Volunteer | BR-005, BR-015, BR-011, NFR-001, NFR-004, NFR-006 | Must |
| US-024 | As a volunteer, I want to check out a tool to a walk-in member with its condition, so that unreserved loans update availability too. | Volunteer | BR-005, BR-008, BR-015, NFR-004, NFR-006 | Must |
| US-025 | As a volunteer, I want to check in a tool with a "no issue" or noted condition result, so that its return and condition are recorded quickly. | Volunteer | BR-005, BR-015, NFR-001, NFR-004 | Must |
| US-026 | As a member, I want to acknowledge the current loan rules and safety information, so that there is a record of the version I was shown. | Member | BR-022, BR-008 | Must |
| US-027 | As a coordinator, I want to attach a signed document or record a documented equivalent, so that we can meet any signature requirement from counsel, an insurer or the customer. | Coordinator | BR-022, NFR-002, NFR-010 | Should |
| US-028 | As a volunteer, I want to renew an active loan when the lending rules allow it, so that the due date and availability stay correct. | Volunteer | BR-011, NFR-006 | Must |

### E05: Safety Blocks and Fault Reporting
**Goal:** Unsafe or unusable tools stay out of lending, and safety reports reach a named person.
**Traces to:** BR-012, BR-013, BR-014, BR-008, NFR-006, NFR-011

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-029 | As a member, I want to submit a fault report in the app, so that I can tell the responsible person what is wrong. | Member | BR-014, BR-013, BR-012, NFR-011 | Should |
| US-030 | As a member, I want to see how to report a safety fault, who is responsible and the fallback contact, so that I can report it from the first loan. | Member | BR-013, NFR-011 | Must |
| US-031 | As a volunteer, I want to record a safety report received outside the app, so that the tool is blocked immediately and receipt is documented. | Volunteer | BR-013, BR-012 | Must |
| US-032 | As a volunteer, I want to mark a tool broken, under repair or reported unsafe, so that it cannot be reserved or checked out. | Volunteer | BR-012, NFR-006 | Must |
| US-033 | As a volunteer, I want to see who needs a warning about a blocked tool and record the outcome, so that no affected person is missed. | Volunteer | BR-012, BR-008 | Must |
| US-034 | As a coordinator, I want only authorised people to release a blocked tool with a recorded reason, so that every return to lending is accountable. | Coordinator | BR-012 | Must |

### E06: Overdue Loans and Reminders
**Goal:** Volunteers can see and follow up late loans, and members receive timely email reminders where email works.
**Traces to:** BR-008, BR-016, BR-017, BR-018, NFR-009, NFR-010, NFR-012

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-035 | As a member, I want a collection reminder by email, so that I remember to pick up my reservation. | Member | BR-018, NFR-009, NFR-010 | Should |
| US-036 | As a volunteer, I want a list of overdue loans, so that I know which returns need attention. | Volunteer | BR-016 | Must |
| US-037 | As a member, I want automatic due and overdue emails without promotions, so that I know when to return a tool. | Member | BR-017, NFR-009, NFR-010 | Must |
| US-038 | As a volunteer, I want to see failed, bounced or unavailable reminders and record manual follow-up, so that members email can't reach are still contacted. | Volunteer | BR-017, BR-008, NFR-009, NFR-012 | Must |

### E07: Records, Audit and Data Control
**Goal:** Records are factual, restricted and traceable, and the controller can handle data rights and leave with its data.
**Traces to:** BR-019, BR-023, BR-026, BR-027, NFR-002, NFR-008, NFR-010, NFR-012

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-039 | As a coordinator, I want to view basic loan and condition history by tool or member, so that I can check facts without automated judgements. | Coordinator | BR-019, NFR-002, NFR-010 | Must |
| US-040 | As a member, I want to view my own loan and condition records and dispute an entry, so that errors can be reviewed. | Member | BR-019, BR-009 | Must |
| US-041 | As a coordinator, I want to resolve disputes with auditable corrections, so that records can be fixed without hiding what changed. | Coordinator | BR-019, BR-023 | Must |
| US-042 | As a coordinator, I want to search an attributable, timestamped audit trail, so that I can see who did what and when. | Coordinator | BR-023, NFR-002, NFR-012 | Must |
| US-043 | As a coordinator, I want to produce one person's data in a portable file, so that I can answer access and portability requests. | Coordinator | BR-026, BR-023 | Must |
| US-044 | As a coordinator, I want to restrict or block a person's data and record objections, so that processing follows the controller's decision. | Coordinator | BR-026, BR-023, NFR-010 | Must |
| US-045 | As a coordinator, I want to erase or anonymise data under approved retention rules after any required blocking, so that data is not kept longer than permitted. | Coordinator | BR-026, BR-023, NFR-010 | Must |
| US-046 | As a coordinator, I want to export the catalogue, loan data and photos, so that the association can take its data elsewhere. | Coordinator | BR-027, BR-023 | Must |
| US-047 | As an operator, I want to return or delete an installation's data on the controller's instruction, so that exit follows the agreed shutdown terms. | Operator | BR-027, BR-026, BR-023 | Must |

### E08: Continuity and Operations
**Goal:** Lending continues through outages, and the service can be set up, monitored and recovered from documented procedures.
**Traces to:** BR-006, BR-012, BR-023, BR-024, BR-026, BR-032, NFR-002, NFR-003, NFR-006, NFR-007, NFR-008, NFR-012, NFR-013, NFR-015

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-048 | As a volunteer, I want a recent minimal-data list of loans, reservations and blocked tools that works without the service, so that I can lend safely during an outage. | Volunteer | BR-024, BR-012, NFR-010 | Must |
| US-049 | As a volunteer, I want to enter paper records with their actual times, so that the system catches up after an outage. | Volunteer | BR-024, BR-023 | Must |
| US-050 | As a coordinator, I want to reconcile conflicts and confirm secure disposal of paper sheets, so that the fallback leaves no unresolved records or loose personal data. | Coordinator | BR-024, BR-012, NFR-006, NFR-010 | Must |
| US-051 | As an operator, I want to set up and upgrade a separate lending-point installation by script, so that it is repeatable without undocumented knowledge. | Operator | BR-006, NFR-002, NFR-003, NFR-013 | Must |
| US-052 | As an operator, I want encrypted off-host backups with failure alerts, so that recent data and photos can be recovered. | Operator | BR-024, NFR-008, NFR-012 | Must |
| US-053 | As an operator, I want a rehearsed restore that reapplies erasures and blocks, so that recovery does not bring back restricted data. | Operator | BR-026, BR-024, NFR-008, NFR-013 | Must |
| US-054 | As an operator, I want alerts for downtime, job, email and capacity problems, so that I can act within the agreed support process. | Operator | BR-032, NFR-007, NFR-012, NFR-015 | Must |
| US-055 | As a coordinator, I want to grant time-limited, logged support access, so that vendor help does not give standing access to our data. | Coordinator | BR-006, BR-023, NFR-002 | Must |

### E09: Onboarding, Language and Support
**Goal:** At least two volunteers and a local administrator can run the lending point in the site's languages, with a named route to help.
**Traces to:** BR-029, BR-031, BR-032, NFR-004, NFR-011, NFR-014, NFR-015

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-056 | As a member, I want the interface and member-facing text in the site's languages, with Spanish and Catalan supported by the system, so that I understand what I am doing. | Member | BR-029, NFR-011, NFR-014 | Must |
| US-057 | As a volunteer, I want a training plan and one-page guides in the site's languages, so that I can learn every core task. | Volunteer | BR-031, BR-029, NFR-004 | Must |
| US-058 | As a member, I want short help and a poster explaining how to join, reserve and return, so that I can get started. | Member | BR-031, BR-029, NFR-011 | Must |
| US-059 | As a volunteer, I want to see the support channel, hours, escalation route and incident runbooks, so that I know what to do when something fails. | Volunteer | BR-032, NFR-015 | Must |
| US-060 | As a product owner, I want to log time and category for each support request and onboarding activity, so that effort can be compared with the plan. | Product Owner | BR-032, NFR-015 | Must |

### E10: Pilot Measurement and Payer Evidence
**Goal:** Continue, pivot or stop decisions rest on measures defined in advance.
**Traces to:** BR-028, BR-033, NFR-004, NFR-009, NFR-010

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-061 | As a product owner, I want to show possible payers a sample usage report built from mock data, so that I can test reporting needs, price and purchase route. | Product Owner | BR-033, NFR-010 | Must |
| US-062 | As a product owner, I want loan volume, source, completion, return timing and condition measures, so that I can assess record quality and use. | Product Owner | BR-028, NFR-010 | Must |
| US-063 | As a product owner, I want cataloguing, reservation and handover times, so that I can check the speed targets against a baseline. | Product Owner | BR-028, NFR-004, NFR-010 | Must |
| US-064 | As a product owner, I want activation, repeat-use and volunteer-use measures, so that I can see whether people take up the application. | Product Owner | BR-028, NFR-010 | Must |
| US-065 | As a product owner, I want reminder outcome measures, so that I can check the reminder targets and the need for manual follow-up. | Product Owner | BR-028, NFR-009 | Must |
| US-066 | As a volunteer, I want to record a weekly check of physical stock and handovers against the system, so that unrecorded loans are found. | Volunteer | BR-028 | Must |

## 4. Functional Specifications

Rules that apply to all features:
- The server enforces permissions and booking rules. Hiding a control is not enough.
- A failed save keeps the entered data and shows whether the action was saved. A retry must not create a duplicate.
- Times are stored in UTC and shown in the lending point's time zone **(proposed)**.

**Proposed role permissions** (the technical design and controller must confirm them):

| Capability | Member | Volunteer | Coordinator | Vendor support |
|---|---|---|---|---|
| Browse, reserve and cancel for self | Yes, if eligible | Through own member record | Through own member record | No |
| Act for another member; check out and in | No | Yes | Yes | No |
| Manage tools and apply a block | No | Yes | Yes | No |
| Release a block | No | Only if explicitly authorised | Yes | No |
| View history | Own only | Active loans, reservations and tool condition history | All at this lending point | Only under a time-limited grant |
| Roles, corrections, data rights, exports, audit | No | No | Yes | No by default |

The Operator persona also covers infrastructure administration (deployment, backups, restores). This access is separate from the in-app vendor support role, requires multi-factor authentication and must be logged.

### 4.1 Feature: Access, Member Records and Privacy
- **Description:** Individual accounts, four roles, minimal member records, an adult eligibility flag and a layered privacy notice (US-001 to US-007).
- **User flow:**
  1. A coordinator invites a person and assigns a role. Open public self-registration is not offered **(proposed)**.
  2. The invitee reads the privacy notice, then sets up sign-in.
  3. A volunteer records adult eligibility from a declaration or the association's membership check.
  4. For an assisted member, the volunteer first gives or reads them the notice, then creates a record with no sign-in.
- **Business rules:**
  - Collect only name, one contact channel, membership reference or status, loan records and any needed eligibility flag. No ID numbers or copies, date of birth, home address or health data without a documented need.
  - Only eligible adults can reserve or borrow.
  - Reading the privacy notice is not consent, and is never bundled with accepting terms or a waiver. The system records the notice version and how it was provided **(proposed)**.
  - Member app terms state who provides the app and who lends the tools.
  - Coordinators, operators and vendor staff must use multi-factor authentication. This includes anyone with release or administrator permissions **(proposed)**.
  - Assisted members receive no automatic email if they have no address. Volunteers see this limit and follow up through the recorded channel.
- **Error handling:** Sign-in and recovery messages do not reveal whether an account exists. Repeated attempts are limited. Expired invitations and links can be reissued.
- **Edge cases:** Shared email or phone (needs a Discovery decision, since sign-in identifiers must be unique); a volunteer who also borrows; removal of access while the person still has a loan (the loan and follow-up record remain); removal of the last coordinator (blocked); eligibility withdrawn with future reservations (flagged).

### 4.2 Feature: Tool Catalogue, Labels, Search and Import
- **Description:** Tool records with labels, search, optional photos and scanning, safety information and CSV import (US-008 to US-015).
- **User flow:**
  1. A volunteer prints a sheet of unassigned labels in advance **(proposed)**.
  2. They add a tool, attach a label, then scan it or type its short code to link it.
  3. They add safety text and, if useful, a photo.
  4. For import, they upload a CSV, review row errors and likely duplicates, then confirm.
- **Business rules:**
  - Each active tool has one unique random identifier and a unique short typed code. Retired codes are never reused.
  - The scannable code contains only the random identifier **(proposed interpretation: not a web link)**. Scanning therefore happens inside the signed-in app. A scan grants no access.
  - The typed code avoids easily confused characters **(proposed)** and always works.
  - A photo is optional and never blocks saving. Location metadata is removed. Guidance tells users to keep people and home interiors out of photos.
  - Safety text comes from the lending organisation. "Available" must never be worded or styled to mean safe, inspected or certified. Missing safety text must not be shown as "no risks". Whether it blocks lending is an open question.
  - Scanning is Should. It becomes Must if manual entry misses the speed target.
  - CSV import covers tools only in this story map. It becomes Must if manual setup would block the pilot. A member import is not specified and would need a new story, data cleaning and notice, and Gate B.
- **Error handling:** A failed scan or denied camera permission leads straight to typed entry without losing the transaction. A failed photo upload still saves the tool. Invalid CSV rows are reported by row, and nothing is imported before confirmation.
- **Edge cases:** Damaged or lost label (assign a new one and audit the change); identical tools (separate records and codes); unknown or retired code; code already linked; retiring a tool that is on loan (blocked until the return or a recorded loss is resolved) or reserved (affected reservations flagged); repeated import of the same file.

### 4.3 Feature: Availability and Reservations
- **Description:** One availability record shared by reservations, walk-ins, renewals, overdue loans and blocks (US-016 to US-022).
- **User flow:**
  1. A member browses, opens a tool and sees available dates.
  2. They choose dates, review the collection and return rules and confirm.
  3. The system rechecks availability when saving and shows the result.
  4. The member can cancel. A volunteer can book or cancel on their behalf.
  5. Affected reservations enter a queue. A volunteer contacts the member, then keeps, changes or cancels the reservation and records the outcome.
- **Business rules:**
  - Reservations use whole days in the lending point's time zone, with start and end dates inclusive **(proposed)**. Same-day return and reissue by walk-in is possible only after check-in and if no conflicting reservation exists.
  - Loan periods, collection hours, missed collections, renewals and late-return effects follow rules settled in Discovery. US-018 makes values configurable but cannot cover a rule type that Discovery has not yet defined.
  - The data or transaction layer prevents overlapping allocations, including simultaneous requests.
  - A blocked or retired tool cannot be reserved.
  - An unreturned tool stays unavailable after its due date. Later reservations are flagged and not silently cancelled.
  - Flagged reservations do not authorise check-out while the conflict or block remains.
  - Members never see who holds or reserved a tool.
  - Reservations record their origin: member, volunteer on a member's behalf, or walk-in. This supports the C-11 measure.
- **Error handling:** If another request wins, explain that the dates are no longer available and show current availability. A repeated submission returns the original result.
- **Edge cases:** Two people reserve at once; walk-in overlaps a future reservation (the due date must end before it, or check-out is refused); cancellation at the time of check-out; rule changes after booking (existing reservations stay and any conflicts are flagged **(proposed)**); late return affects a chain of reservations; clock change days.

### 4.4 Feature: Loans, Returns, Condition and Acknowledgement
- **Description:** Check-out, walk-in loans, check-in, renewals and versioned acknowledgements (US-023 to US-028).
- **User flow:**
  1. The volunteer selects the tool by search, typed code or scan.
  2. They select the reservation, or the member for a walk-in.
  3. The system checks eligibility, availability, blocks and acknowledgement.
  4. The volunteer records "no issue" or a condition note, confirms the due date and saves.
  5. At return, they select the tool, record the condition result and save. If there is a safety concern, they apply a block in the same flow.
- **Business rules:**
  - Every loan records the tool, borrower, time out, due date and return time.
  - Condition is required at check-out and check-in, with time and recorder. "No issue" takes one action but is not preselected **(proposed)**.
  - A tool has at most one open loan.
  - Each acknowledgement records user, tool or loan, time, text version and language. It is not a liability waiver. An acknowledgement of the current version is required before check-out **(proposed)**.
  - For an assisted member, the volunteer records the method (such as read on the volunteer's screen or signed on paper). The volunteer must not acknowledge on the member's behalf without the member being present.
  - A renewal is allowed only under the lending rules, and never when it conflicts with a reservation or block.
  - A return is always recordable, including for late, blocked or retired tools.
  - A safety concern at check-in blocks the tool in the same saved action, so it never becomes available in between **(proposed)**.
- **Error handling:** Show the specific refusal reason (blocked, ineligible, conflicting, already on loan or missing acknowledgement). If connectivity fails and the result is unknown, check it before retrying. If it cannot be checked, use the paper fallback.
- **Edge cases:** A different person collects a reservation (not allowed as the same loan **(proposed)**); tool returned by someone else (record the note without assigning fault); partial or damaged return; lost tool (kept as an open, blocked loan until the coordinator records a loss outcome **(proposed)**); wrong tool selected (corrected through US-041); pre-existing damage.

### 4.5 Feature: Safety Blocks and Fault Reporting
- **Description:** A block that stops lending, plus a safety reporting route available from the first loan (US-029 to US-034).
- **User flow:**
  1. In the pilot, a member can follow the published manual route. It names the responsible person and fallback contact.
  2. When that person receives a report, they record it. The block applies in the same action.
  3. They confirm receipt to the reporter.
  4. The system lists current borrowers and people with reservations who need a warning. A volunteer warns them and records the method, time and result.
  5. An authorised person releases the tool with a reason.
  6. In the second release, members can submit the same report in the app.
- **Business rules:**
  - Block reasons are broken, under repair and reported unsafe.
  - A safety report blocks the tool immediately, without waiting for review. For manual reports, this means as soon as the responsible person receives it.
  - The in-app form must block a safety report on submission and show confirmation of receipt. It is Could in the pilot if the manual route is in place, and Should for the second release.
  - Every report screen and guide says that this is not an emergency channel.
  - A block never expires automatically. Release does not mean the tool is certified safe.
  - Several open reasons must each be resolved before release **(proposed)**.
  - Warnings can be manual. Inclusion in the warning list does not count as a warning.
  - The block also applies to the paper fallback.
- **Error handling:** If the block cannot be saved, say so clearly. The volunteer must mark the physical tool and fallback list, withhold it and record the report on paper. The member form shows the manual and fallback contacts if submission fails.
- **Edge cases:** Report on a tool already on loan (warn the borrower; return remains possible); several reports; mistaken report (release with reason, report retained); report during check-out; unavailable responsible person (use fallback contact); false or abusive free text; health details in a report (discourage them; handle injury incidents through the assigned manual duty).

### 4.6 Feature: Overdue Loans and Email Reminders
- **Description:** Overdue list, due and overdue emails, delivery problem tracking, manual follow-up and later collection reminders (US-035 to US-038).
- **User flow:**
  1. The system identifies open loans past their due date.
  2. A scheduled job passes eligible reminders to the email provider.
  3. Provider results update reminder status.
  4. A volunteer reviews failures, bounces and members without email, then records follow-up.
- **Business rules:**
  - A loan becomes overdue after the end of its due date **(proposed; confirm against collection hours)**.
  - Proposed schedule: one reminder the day before the due date, one the day after, then weekly up to a limit agreed with the site.
  - Messages carry no promotional content and as little personal data as possible.
  - The system rechecks the loan and reservation just before sending. Returned loans and cancelled reservations receive nothing.
  - Each loan, reminder type and scheduled time produces at most one message.
  - Provider acceptance is not shown as delivery.
  - Collection reminders are due by the second release.
- **Error handling:** Retry temporary failures without duplicating messages. If the provider's result is unknown, check it before retrying. Alert on job failure. A permanent failure or bounce goes to manual follow-up.
- **Edge cases:** Renewal after scheduling; same-day loan; recovery after an outage (send only the latest relevant reminder, not the whole backlog **(proposed)**); changed email address; restricted or objected processing; reminder links in logs (must be excluded).

### 4.7 Feature: History, Audit, Data Rights and Export
- **Description:** Factual histories, disputes, audit trail, data-rights actions, customer export and exit (US-039 to US-047).
- **User flow:**
  1. A member views their records and disputes an entry.
  2. A coordinator reviews it, then corrects it or records why it stays.
  3. For a data request, the coordinator verifies the requester, records the controller's decision and runs or requests the relevant action.
  4. For exit, the coordinator exports the data. The operator then returns or deletes it on written instruction and records completion.
- **Business rules:**
  - Records are factual. There are no scores, automatic fault findings or bans. A person reviews any penalty outside the system's automation.
  - No records are shared between lending points.
  - Corrections keep the earlier value, new value, actor, time and reason, subject to approved erasure and retention rules.
  - The audit trail covers loans, fault reports, status changes and releases, corrections, permissions, exports and deletions. Ordinary users cannot edit or delete it. It should hold references rather than copies of personal data where possible **(proposed)**.
  - Retention periods come from the controller. Required blocking comes before deletion.
  - Rights procedures may be assisted or manual if documented and tested. US-043 to US-045 may be met by controlled operator procedures if technical design and privacy review accept that; the stories then deliver the procedure and its evidence.
  - The portable export uses documented CSV or JSON files plus photos **(proposed)**. It excludes credentials and secrets.
- **Error handling:** An incomplete export is marked failed and cannot be downloaded as complete. Download links expire. A failed erasure stays visible until completed. A retention hold stops erasure and records why.
- **Edge cases:** Erasure with an open loan or dispute (controller decides); records containing another person's data; personal data in free text, attachments or audit entries; an assisted member's identity check; backups that still hold erased data until they expire.

### 4.8 Feature: Outage Fallback and Operations
- **Description:** Offline lending information, paper recording and reconciliation, scripted installations, backups, restore, monitoring and support access (US-048 to US-055).
- **User flow:**
  1. Before each lending session, a volunteer saves or prints the current fallback list.
  2. During an outage, they use the list and paper sheet.
  3. After recovery, they enter events in time order with actual and entry times.
  4. The coordinator resolves exceptions and confirms disposal of sheets and old lists.
- **Business rules:**
  - The list shows current loans, upcoming reservations and blocked tools, its creation time and minimal personal data. It must be accessible. Offline software synchronisation is not required.
  - Blocked tools are not lent during an outage. Blocks received during the outage are added to the list at once.
  - An outdated list cannot show changes made after it was created. The runbook must set a maximum age and say how to handle new reports **(proposed)**.
  - Backdated entry records what physically happened. If it overlaps another allocation or shows lending of a blocked tool, save it as a flagged exception, never as a normal check-out. It must not clear a block. A blocked-tool loan triggers incident review and counts against the pilot's zero target **(proposed)**.
  - Pilot access to real data follows Gates B and C. Staging uses synthetic data only.
  - Each lending point has a separate database and configuration on shared infrastructure, with one codebase and version **(BRD proposal; technical design compares options and cost)**.
  - Daily encrypted backups of data and photos are stored away from the production host.
  - Support access expires automatically and is logged.
  - Releases are staged, avoid lending hours and the 24 hours before the busiest session (urgent fixes excepted), and take a backup before database migrations.
- **Error handling:** Backup, restore, job, email, uptime and capacity failures raise alerts. A restored service is not reopened until erasures, restrictions and blocks have been reapplied and records reconciled. Setup and upgrade scripts stop on failure and document rollback or a forward fix.
- **Edge cases:** Outage without a recent list (the coordinator decides under the runbook; do not lend a tool whose safety status is unknown **(proposed)**); lost paper sheet (assess as a possible data incident); safety blocks or erasures made after the backup point (keep a separate recovery record); unavailable developer (backup contact follows runbooks).

### 4.9 Feature: Languages, Onboarding and Support
- **Description:** Translated interface, training materials, member help and a single support route (US-056 to US-060).
- **User flow:**
  1. The site chooses its pilot languages.
  2. The local administrator and at least two volunteers complete a session of about 60 minutes.
  3. Members use the help page and poster.
  4. Users contact the named support channel. The support owner logs time and category.
- **Business rules:**
  - Spanish and Catalan text is held in translation files from the start. The pilot provides what the site and law require. Both languages, with equivalent meaning, are required before wider release.
  - The pack includes one-page guides, a label sheet (US-011), a member poster and short member help.
  - At least two volunteers can do all core tasks.
  - Support hours, owner, escalation and fallback contacts are published before the first loan.
  - Time logging starts in Discovery. Until the software exists, use a manual log. A spreadsheet or support tool may meet US-060 if the technical design does not justify an in-app log.
  - Logs exclude unnecessary member data.
- **Error handling:** Missing required translations fail the release check **(proposed)**. The support route shows an out-of-hours notice and SEV1 escalation instructions. It promises no 24/7 cover.
- **Edge cases:** A member prefers a different language from the volunteer; safety text exists in only one language (resolve before showing it in another **(proposed)**); a new volunteer joins mid-pilot; the support owner is away.

### 4.10 Feature: Pilot Measurement and Sample Report
- **Description:** Mock usage report for Discovery, pilot measures and weekly stock reconciliation (US-061 to US-066).
- **User flow:**
  1. In Discovery, the product owner shows possible payers a mock report with a specific price and records their response.
  2. Before launch, they record baselines and fix measure definitions and thresholds.
  3. Each week, a volunteer compares physical stock and handovers with system records.
  4. The product owner reviews counts and percentages at agreed intervals.
- **Business rules:**
  - US-061 is a Discovery document or prototype using invented data only. It must be clearly labelled as mock data and must not imply that reporting is available.
  - Report counts with percentages. Show "not measurable" when there is no valid denominator.
  - Report reservation share for the whole pilot and the final four weeks. The threshold uses the final four weeks and excludes volunteer-created walk-in records. Whether assisted advance bookings count as member reservations must be fixed before launch.
  - Measures use first-party operational records, with no optional trackers. Internal pilot measures are not a customer report under BR-034.
  - Measures can come from a controlled operator query if a screen is not justified **(proposed)**.
- **Error handling:** Mark measures as incomplete when records are missing or checks were skipped. Do not estimate missing events.
- **Edge cases:** Backdated entries (use actual event time; exclude their screen duration from speed measures); renewals (report on-time results against both original and renewed due dates **(proposed)**); loans not yet due; erased or anonymised records; test transactions (excluded).

### 4.2 API Requirements
These are **proposed** logical endpoints. The technical design may change them.

- Use JSON over HTTPS under `/api/v1`, except for file uploads and downloads.
- "Session" means a secure, expiring signed-in session. Privileged roles also need multi-factor authentication. Cookie-based sessions need CSRF protection.
- The server checks role and record ownership on every request. Member responses never include another person's identity.
- Requests that create or change allocations accept an idempotency key.
- Expected errors are 400 (invalid), 401 (not signed in), 403 (not allowed), 404 (not found or not visible), 409 (booking, block or version conflict) and 429 (too many attempts).

| Endpoint | Method | Purpose | Auth Required |
|----------|--------|---------|--------------|
| `/api/v1/privacy-notices/current` | GET | Read the current notice by language | No |
| `/api/v1/support-info` | GET | Read support and safety contacts. Publish only contacts approved for public display. | No |
| `/api/v1/health` | GET | Uptime check with no personal or internal detail | No |
| `/api/v1/auth/invitations/accept` | POST | Accept an invitation and set up sign-in | Single-use expiring token |
| `/api/v1/auth/session` | POST, DELETE | Sign in or out. An identity provider may replace this. | POST: credentials; DELETE: session |
| `/api/v1/auth/recovery` | POST | Start or complete account recovery | No to start; single-use token to complete |
| `/api/v1/auth/mfa` | POST | Enrol or verify a second factor | Partial or full session |
| `/api/v1/invitations` | POST | Invite a person with a role | Coordinator |
| `/api/v1/accounts/{id}` | PATCH | Change role or permissions, or remove access and end sessions | Coordinator |
| `/api/v1/members` | GET, POST | Search or create member records | Volunteer, Coordinator |
| `/api/v1/members/{id}` | GET, PATCH | View or update minimal data and eligibility | Volunteer, Coordinator |
| `/api/v1/tools` | GET | Browse and search the catalogue | Session |
| `/api/v1/tools` | POST | Add a tool | Volunteer, Coordinator |
| `/api/v1/tools/{id}` | GET | Read tool and safety information | Session |
| `/api/v1/tools/{id}` | PATCH | Edit or retire a tool | Volunteer, Coordinator |
| `/api/v1/tools/{id}/photo` | PUT, DELETE | Manage the optional photo | Volunteer, Coordinator |
| `/api/v1/tools/{id}/photo` | GET | Retrieve the photo | Session |
| `/api/v1/tools/{id}/availability` | GET | Availability by date, with no identities | Session |
| `/api/v1/labels` | POST | Generate a printable label batch | Volunteer, Coordinator |
| `/api/v1/labels/{code}` | GET | Resolve a scanned identifier or typed code | Volunteer, Coordinator |
| `/api/v1/tools/{id}/label` | PUT | Assign or replace a label | Volunteer, Coordinator |
| `/api/v1/tool-imports` | POST | Upload and validate CSV | Volunteer, Coordinator |
| `/api/v1/tool-imports/{id}/commit` | POST | Confirm an import | Volunteer, Coordinator |
| `/api/v1/lending-rules` | GET | Read the lending rules | Session |
| `/api/v1/lending-rules` | PUT | Change the lending rules | Coordinator |
| `/api/v1/reservations` | GET, POST | List or create; members are limited to their own | Session |
| `/api/v1/reservations/{id}` | PATCH | Cancel; volunteers can also change or resolve | Session; owner or Volunteer, Coordinator |
| `/api/v1/reservation-issues` | GET | List flagged reservations | Volunteer, Coordinator |
| `/api/v1/loans` | GET | List loans; members see only their own | Session |
| `/api/v1/loans` | POST | Check out a reserved or walk-in tool with condition | Volunteer, Coordinator |
| `/api/v1/loans/{id}/return` | POST | Check in with condition and any block | Volunteer, Coordinator |
| `/api/v1/loans/{id}/renew` | POST | Renew a loan | Volunteer, Coordinator |
| `/api/v1/acknowledgements` | POST | Record an own or witnessed assisted acknowledgement | Session |
| `/api/v1/acknowledgements/{id}/document` | PUT, GET | Attach or retrieve a signed document | Coordinator |
| `/api/v1/tools/{id}/blocks` | POST | Apply a block, including from a manual safety report | Volunteer, Coordinator |
| `/api/v1/blocks/{id}/warnings` | GET, POST | List affected people and record warnings | Volunteer, Coordinator |
| `/api/v1/blocks/{id}/release` | POST | Release with a reason | Coordinator or authorised Volunteer |
| `/api/v1/fault-reports` | POST | Submit an in-app report (v1.1) | Session |
| `/api/v1/overdue-loans` | GET | Overdue list | Volunteer, Coordinator |
| `/api/v1/reminder-issues` | GET | Failed, bounced and unreachable reminders | Volunteer, Coordinator |
| `/api/v1/follow-ups` | POST | Record manual follow-up | Volunteer, Coordinator |
| `/api/v1/webhooks/email` | POST | Receive provider delivery events and bounces | Verified provider signature |
| `/api/v1/members/{id}/history` | GET | Member history | Own member, or Coordinator |
| `/api/v1/tools/{id}/history` | GET | Tool loan and condition history; borrower identity limited by role | Volunteer, Coordinator |
| `/api/v1/disputes` | GET, POST | Submit or list disputes; members see their own | Session |
| `/api/v1/disputes/{id}/resolution` | POST | Resolve with or without a correction | Coordinator |
| `/api/v1/corrections` | POST | Make an auditable correction without a dispute | Coordinator |
| `/api/v1/audit-events` | GET | Search the audit trail | Coordinator |
| `/api/v1/data-requests` | GET, POST | Track rights requests and run approved actions | Coordinator |
| `/api/v1/exports` | POST | Start a customer or single-person export | Coordinator |
| `/api/v1/exports/{id}` | GET | Check status and download through an expiring link | Coordinator |
| `/api/v1/fallback-list` | GET | Generate the minimal-data fallback list | Volunteer, Coordinator |
| `/api/v1/backdated-events` | POST | Enter paper records | Volunteer, Coordinator |
| `/api/v1/reconciliations` | GET, POST | Resolve exceptions and record sheet disposal | Coordinator |
| `/api/v1/support-grants` | GET, POST, DELETE | Manage time-limited support access | Coordinator |
| `/api/v1/support-logs` | GET, POST | Log support and onboarding time, if built in-app | Support owner permission |
| `/api/v1/stock-checks` | GET, POST | Record weekly checks | Volunteer, Coordinator |
| `/api/v1/pilot-metrics` | GET | Read pilot measures, aggregated where possible. This is not a customer report. | Pilot measures permission, granted by the Coordinator |

Setup, upgrades, backups, restores and exit deletion (US-047, US-051 to US-053) use scripts and runbooks, not public endpoints.

### 4.3 External Integrations
No vendors are selected. Check terms, data location, subprocessors, transfers, remote access and export before choosing one. Rate limits depend on the vendor. The only costs given below are BRD figures, and all are unquoted. No payment or SMS integration is planned.

| Service | Purpose | API Type | Rate Limits | Cost |
|---------|---------|----------|-------------|------|
| Hosting, relational database and photo storage (EEA preferred) | Run each installation | Provider deployment tools | To be confirmed | Disputed. Under €3 per point per month is assumed; Operations estimates €13–92 for one pilot point and about €2–7 per point at 20; Finance adds a €120 monthly base to €3 per point. |
| Off-host backup storage | Encrypted backups | Storage API or provider tools | To be confirmed | To be quoted; overlap with hosting estimates must be checked |
| Transactional email | Invitations, recovery and reminders; delivery events | HTTPS API or SMTP, plus signed webhooks; SPF, DKIM, DMARC | To be confirmed; must meet the 1-hour reminder target | To be quoted |
| Uptime, error and job monitoring | Alerts and diagnostics with personal data minimised | HTTPS checks or SDK | To be confirmed | To be quoted |
| Domain and DNS | Web address and email authentication | DNS | Not applicable | To be quoted; run brand clearance first |
| Identity provider (optional) | Sign-in, recovery and multi-factor authentication | OIDC | To be confirmed | To be quoted |
| Device camera and barcode library | Label scanning; images processed on the device **(proposed)** | Browser API and library, not a remote service | Not applicable | Licence review required |
| Label supplies and printer | Durable labels | Printable file; no API | Not applicable | Within Finance's tools, licences, email and equipment allowance |

## 5. Non-Functional Requirements
- **Performance:**
  - NFR-001: on a typical mobile connection, 95% of catalogue and availability pages load in under 2 s. For reservation, check-out and check-in saves, the 95th percentile is under 3 s. The technical design must define the test network and data volume.
  - NFR-004: median add-tool time is under 2 min, including any photo and attaching a prepared label. A registered member's median reservation takes under 1 min. Median check-out or check-in takes under 30 s, and no more than 15 s longer than the current method, including condition recording. Required acknowledgement time must be measured and reported, and included in check-out time when it happens at the desk **(proposed)**.
- **Availability:**
  - NFR-007: internal objective of 99.0% a month in the pilot; 99.5% proposed for a later paid service. No numerical contractual promise for pilot or free tier, and no 24/7 promise.
  - NFR-008: lose at most 24 h of data and recover within 1 business day in the pilot. Back up data and photos at least daily, encrypted and off the production host. Test restore before the pilot, then quarterly.
- **Scalability:**
  - NFR-003: one lending point per installation; plan for 20, with one codebase and version and scripted setup, upgrades, backups and restores.
  - The BRD gives no concurrency target. **Proposed** load test per installation: 500 tools, 500 members, 25 concurrent users and 5 requests per second while meeting NFR-001. Confirm against pilot site data.
- **Security:**
  - NFR-002: server-side least-privilege access; multi-factor authentication for administrators, operators and vendor staff; TLS 1.2+ (1.3 preferred); encrypted databases, photos and backups; secure password hashing or a reputable identity provider; managed secrets; limited sign-in attempts; expiring sessions and links; patched dependencies; time-limited, logged support access. Test customer separation before real data.
  - Encryption and access rules also cover signed documents and export files.
- **Data retention:**
  - The controller approves retention before real data (Gate B).
  - BRD proposals: security logs 12 months and reminder delivery logs 90 days.
  - Backup retention is unresolved at 30 or 35 days (C-15).
  - Set audit records, loan and condition history, member records, signed documents, support logs and exports separately. No period is set here.
- **Booking integrity (NFR-006):** zero conflicting allocations, enforced in the data or transaction layer. Test simultaneous, late, cancelled, walk-in, renewal and blocked cases.
- **Compatibility (NFR-005):** Android and iOS browsers. Test scanning with real labels under site lighting. Typed codes always work. Check desk connectivity. The technical design sets supported browser versions.
- **Reminder reliability (NFR-009):** pass reminders to the provider within 1 h of schedule; at least 95% of eligible due reminders accepted; no duplicates; track bounces and job failures; set SPF, DKIM and DMARC. Acceptance does not prove delivery.
- **Privacy (NFR-010):** see section 6.2.
- **Accessibility (NFR-011):** design and test to WCAG 2.1 AA. Claim no conformity without testing.
- **Observability (NFR-012):** external uptime checks; alerts for backup, reminder, bounce and capacity problems; keep personal data out of error and log data where possible, including reminder links.
- **Maintainability (NFR-013):** local, synthetic-data staging and production environments; automated lint, type, test and build checks; documented rollback or forward fix; a second authorised person; runbooks and a backup contact. High-risk changes get a named reviewer, or the missing review is recorded.
- **Localisation (NFR-014):** Spanish and Catalan text is held in translation files from the start.
- **Supportability (NFR-015):** same-day response during agreed pilot cover. In supported hours, SEV1 response within 1 h and containment or workaround within 4 h. SEV2 response within 1 business day and workaround within 3. Security and data incidents are SEV1 on every tier. These are internal targets pending staffing and agreement.

## 6. Data Requirements
### 6.1 Data Models (high-level)
All models belong to one lending point's installation. Fields are **proposed** and subject to Gate A data requirements.

- **LendingPoint:** name, time zone, languages, safety and support contacts, versioned lending rules.
- **Account:** sign-in identifier, authentication reference, role, permissions, status. It links to a member record where relevant. Vendor and operator accounts need no member record.
- **Member:** name, one contact channel, membership reference or status, adult eligibility flag with check method and time, preferred language, processing restriction. An account is optional.
- **PrivacyNoticeRecord:** member, notice version, language, method and time provided.
- **Tool:** random identifier, short code, name, category, description, lifecycle state (active or retired), optional photo, versioned safety text by language.
- **Label:** random identifier, short code, status (unassigned, assigned or replaced), tool link.
- **Reservation:** tool, member, dates, origin, creator, status (active, cancelled, collected or missed), issue flags and resolution.
- **Loan:** tool, member, optional reservation, time out, due date and renewal history, return time, recording users, actual and entry times, any loss outcome.
- **ConditionRecord:** loan, stage (out or in), result ("no issue" or issue noted), note, recorder, time.
- **Acknowledgement:** user or member, tool or loan, time, text version, language, method, witness, optional signed document.
- **TextVersion:** loan rules, safety text or terms; version, language, content.
- **SafetyReport:** tool, source, reporter where needed, description, received time, receipt confirmation, responsible person.
- **ToolBlock:** tool, reason, optional report, applied by and time, release by, time and reason. A tool is blocked while any block is open.
- **WarningRecord:** block, affected loan or reservation, method, time, recorder, outcome.
- **Reminder:** loan or reservation, type, scheduled time, status, provider reference, accepted time, bounce or failure.
- **FollowUp:** loan or reservation, method, time, recorder, outcome.
- **Dispute and Correction:** record reference, member statement, decision, old and new values, reason, actor, time.
- **AuditEvent:** actor, action, record reference, time, minimal change detail.
- **DataRequest:** type, person, controller decision, status, dates, action evidence. A separate recovery record lists erasures, restrictions and blocks to reapply after restore.
- **ExportJob and SupportGrant:** requester, scope, status, expiry, access or download times.
- **ReconciliationRecord:** outage period, exceptions, resolution, sheet disposal confirmation.
- **PilotEvidence:** weekly stock checks, task timings, support and onboarding logs, baselines, survey results.

**Integrity rules:**
- A tool has no overlapping reservation or loan allocations, and at most one open loan.
- A reservation converted to a loan counts as one allocation.
- Overdue open loans keep the tool unavailable.
- Flagged conflicts and reconciliation exceptions are kept visibly as exceptions. The technical design must show how they coexist with the database constraint without allowing a new conflicting allocation.
- Availability is derived from allocations, blocks and tool state, not from an editable "available" field.

### 6.2 Data Privacy
All legal positions need qualified review. The BRD reports that no external legal source was verified. GDPR and Spanish law are expected to apply.

- **PII handling:**
  - Proposed roles: lending organisation as controller and supplier as processor. Actual decision-making determines the roles, and joint control is possible.
  - Collect only what NFR-010 allows. Do not collect ID numbers or copies, date of birth, home address or health data without a documented need.
  - Discourage health details and unnecessary personal data in free text.
  - Treat signed documents, reports, notes, photos, support logs and paper sheets as possible sources of personal data. The need for fields in a signed document must be reviewed.
  - Keep people and home interiors out of photos, and strip location metadata.
  - Use no optional trackers. Do not reuse member data for the supplier's own purposes.
  - Use synthetic data outside production.
  - Gate B comes before any real member data: roles, processing agreement, privacy notice, processing record, lawful bases, impact assessment screening, officer-need check, subprocessor and transfer review, retention rules, security baseline, separation test, breach runbook and tested restore.
  - Discovery interviews need their own privacy notice.
  - Notify the controller of a processor breach without undue delay. Aim for 24 h; commit contractually only after confirming out-of-hours cover (C-14).
- **Data residency:** EEA hosting is preferred. Check every transfer and remote-access path, including email, monitoring, backups, identity and support.
- **Retention/deletion policies:**
  - The controller approves retention for each data type.
  - Support access, correction, erasure, restriction, objection and portability as applicable. Assisted or manual procedures are acceptable if documented and tested.
  - Apply required blocking before deletion. Reapply erasures and blocks after any restore.
  - At exit, return or delete data on the controller's instruction, subject to legal retention.
  - Define when backups, logs, exports, attachments and paper sheets expire or are destroyed.

## 7. UX/UI Requirements
- Wireframes: Not yet created. The Discovery prototype should cover cataloguing, search with typed entry, scanning on volunteers' phones, reservation, check-out, check-in and safety blocking. The prototype does not authorise pilot build.
- Design system: Not selected. Use a small, consistent set of mobile-first components. Review font, icon and component licences.
- Accessibility: WCAG 2.1 AA
  - Claim no conformity without testing. Assess legal duties, including the current EN 301 549, before the pilot and any municipal sale.
  - Do not use colour alone to show availability, blocks or overdue status.
  - Provide labelled controls, readable errors, keyboard and screen-reader access, adequate contrast and text that can be enlarged. Comfortable touch targets are an additional design aim **(proposed)**.
  - Check that printed guides, posters, labels and the fallback list are readable.
- **Desk workflows:** keep core actions to as few screens as possible. Keep entered data after errors. Always show typed entry beside scanning. Show an unmistakable saved or not-saved result. Make "no issue" a quick action.
- **Shared phones:** provide easy sign-out and show who is signed in, so actions are attributed correctly.
- **Safety wording:** show blocks prominently. Never present "Available" as safe, inspected or certified. State that fault reporting is not an emergency channel.
- **Privacy in views:** member availability shows no identities. Avoid showing more member data than the desk task needs.
- **Language:** allow room for Spanish and Catalan text. Review both for equivalent meaning.
- **Branding:** "Tool Library" is a working title. Run an initial clearance search before spending on branding or a domain.

## 8. Release Plan
Dates are **proposals, not approved**. Gates take precedence over dates. MVP, v1.1 and v2.0 are release labels and do not change this document's version.

| Phase | Features | Target Date | Success Metric |
|-------|----------|-------------|---------------|
| Discovery (before MVP) | Interviews, observation, timed prototype, baselines, mock report (US-061), manual support log, BR-035 pricing decision, scope estimate | 2026-11-30 to 2026-12-18 | BRD section 8 Discovery criteria and Gate A conditions met; otherwise stop, pivot or explicitly extend |
| MVP | All Must stories except US-061, plus Should stories US-010, US-013, US-015 and US-027 if they fit. Manual safety route. US-029 is optional as a pilot Could if there is capacity. | Build 2027-01-04 to 2027-02-26; pilot 2027-03-01 to 2027-04-23 | BRD pilot thresholds (section 9) |
| v1.1 | Second release: US-029 fault form, US-035 collection reminders if not already delivered, refinements to reminders and overdue list, and justified deferred Should items | 2027-04-26 to 2027-06-04, only after a continuation and funding decision | Accepted release with no safety or booking regressions; support effort and use remain acceptable |
| v2.0 | Not scoped. Candidates need evidence and new approval: richer history (BR-020), reporting (BR-034) | Not scheduled | Set after commercial evidence and a revised financial case. BR-034 may be needed sooner if a paid offer includes reporting. |

**Delivery risk:** the MVP has a large Must scope for one developer over 8 weeks, with a designer for only 10 days. It has not been estimated and may not fit. Small stories do not mean the total fits.
- Estimate every story at Gate A, including security, translation, accessibility testing and runbooks.
- Cut optional US-029 first, then Should items. Moving a Should that has become Must is not allowed (US-013 or US-015 where their triggers apply). US-027 cannot be cut if a signature or documented equivalent is required.
- Do not cut safety, privacy or legal gates.
- If Must scope still does not fit, extend the schedule or seek BRD re-approval for a volunteer-only register pilot. That option defers BR-009 and BR-010 and does not test reservations.
- Confirm which procedural options in section 4 (data rights, support log and pilot measures) can reduce build work.

**Gates and key dates:**

| Gate or milestone | Required before | Proposed date |
|---|---|---|
| Owner decisions: purpose, city, advice owner, Discovery budget; product owner and developer confirmed | Discovery | 2026-11-30 |
| Product liability and transposition check | Does not by itself move a later build outside the new regime | By 2026-12-08 |
| A: Build | Pilot build funds, or design and build beyond the Discovery prototype | 2026-12-18 |
| Draft processing agreement and privacy documents | Gate B | 2027-01-22 |
| Build, support owner, backup handover and restore test | Launch readiness | 2027-02-26 |
| D: Contract or charge | Signing the pilot agreement or charging any customer; pricing and tax checks before charging | Before signature, by 2027-03-01 |
| B: Real data | Any real member data, including imports | Before data entry, by 2027-03-01 |
| C: Real loans | First real loan; includes insurance, legal decisions, safety duties, block and booking tests, fallback rehearsal, training and catalogue loading | By 2027-03-01 |
| 30-day review | Not applicable | 2027-03-31 |
| Second-release funding and capacity decision | v1.1 | 2027-04-05 to 2027-04-23 |
| End-of-pilot decision | Continuation | 2027-04-23 |
| Final 30–90 day review | Not applicable | 2027-05-28 |
| E: Expansion | Adding three more lending points; includes pilot thresholds, 12 months of funding or approved alternative, and tested multi-installation operation | Not before 2027-06-04 |
| M: Municipal | Quoting or contracting with a municipality; includes a municipal pilot where applicable | As applicable; applicability resolved before quoting |

All gates are cumulative. The full conditions in BRD section 7 apply. BR-021, BR-022, BR-025 and the other Must requirements must also be ready for the first loan. The calendar assumes a pause from 2026-12-21 to 2027-01-03. The 2027-05-28 review comes before v1.1 ends, so it assesses the pilot, not the completed second release.

## 9. Analytics & Metrics
Thresholds are proposed. Confirm them after baseline research and **fix them before launch**. Report counts with percentages. Use first-party records, observation and short surveys, with no optional trackers. "Pilot" means the 8-week period unless noted. Definitions marked (proposed) are additions to the BRD.

| Metric | Definition | Target | Tracking Method |
|--------|-----------|--------|----------------|
| **North star:** loans completed and returned on time | Per lending point per month, shown with total loans due, on-time percentage and loans still unreturned | No separate count target | Loan records |
| Loan volume | Real loans in 8 weeks | At least 100, or a revised target agreed before launch | Loan records plus reconciled paper entries |
| Activation | Share of agreed inventory catalogued and first real loan within 7 days of onboarding | At least 80% and at least one loan | Tool and loan timestamps |
| Cataloguing time | Median from starting a tool to saved record with label attached | Under 2 min | Prototype and observed timings; app timing (proposed) |
| Reservation time | Median for a registered member | Under 1 min | App timing and observation |
| Handover time | Median check-out and check-in, including condition | Under 30 s and no more than 15 s slower than baseline | Observed baseline and pilot samples; app timing |
| Loan recording completeness | Physical loans recorded ÷ physical loans found | At least 95% | US-066 weekly stock and handover check |
| Returns through app | Completed returns checked in through the app ÷ all completed returns | At least 95%; whether backdated entries count must be fixed before launch | Return source and weekly check |
| Condition coverage | Returns with a condition result ÷ returns | At least 95%. The product requires a result for app entries, so also count incomplete paper records. | Condition and paper records |
| On-time return | Loans that fell due and were returned on time ÷ loans that fell due | At least 80%, and no worse than a comparable baseline if one exists | Loan records; original and renewed due dates |
| Member reservation share | Loans starting as member reservations, excluding volunteer-created walk-in records; final four weeks and whole pilot | At least 40% in the final four weeks (C-11) | Reservation origin and loan records |
| Member 30-day activation | Newly onboarded members with a full 30-day window who reserve or borrow within it | At least 40% | Member, reservation and loan dates |
| Volunteer use | Scheduled volunteers using the app on duty by day 1, in days 2–7 and in days 8–30 | At least 80% in each window; only those with a shift count, otherwise "not measurable" | Shift list matched to attributed actions |
| Volunteer ease | Responding volunteers rating ease 4 or 5 out of 5 | At least 80% | Survey with response count |
| Member ease | Responding members rating reservation 4 or 5 out of 5 | At least 80% | Survey with response count |
| Preference and continuation | Volunteers and coordinator prefer the app, give concrete reasons and choose to keep using it | Met | Interviews and recorded decision |
| Allocation integrity | Double allocations created or allowed | Zero | Data constraints, exceptions and incident log |
| Block integrity | Check-outs of blocked tools, including during fallback; also reservations accepted while blocked | Zero | Loan, block, reconciliation and incident records |
| Reminder acceptance | Eligible due reminders accepted by the sender; also share sent within 1 h, duplicates, bounces and job failures | At least 95% accepted; no duplicates; bounces tracked. NFR-009 requires sending within 1 h. | Reminder and job records; export measures before 90-day logs expire |
| Support and onboarding effort | Hours and categories compared with the Discovery plan | Fully recorded. Planning target about 0.5 h a month per paying point and 0.25 h per free point, or limit or remove the free tier. | US-060 log |
| Running cost | Monthly cost per installation | Measure; no pass threshold | Provider invoices |
| Service reliability | Monthly availability, backup success and restore results | 99.0% internal availability objective; NFR-008 recovery limits | Monitoring and restore records |
| Page and save speed | 95th percentile response times | NFR-001 limits | Performance tests and server measures |
| Losses and damaged returns | Per 100 loans, using baseline definitions and separating wear and pre-existing faults | No pass threshold; claim no reduction from this pilot alone | Condition records and review |
| Second borrow within 60 days | Eligible members borrowing again | Set after learning past frequency; follow up about 2027-06-22 for first loans made by pilot end | Loan records |
| Member day 1, 7 and 30 return | Descriptive repeat use | No target | Sign-in and activity records, if retention rules permit |
| NPS (optional) | Member recommendation score | No target | Survey |
| Lending points active after six months; paying points | Counts; define "active" before use | No pilot threshold; check about 2027-09-01 | Service and commercial records |

**Discovery evidence** is tracked manually against all BRD section 8 criteria:
- At least 5 lending points interviewed, with at least 3 showing a recurring problem and wanting to change.
- One written site commitment with a named lead, at least two volunteers, inventory and time, accepting the setup effort.
- At least 5 volunteers test the prototype; median cataloguing is under 2 min, and scanning or typed entry works.
- Advance booking is permitted, and at least 6 of 10 or more members describe a realistic recent use case. This is only an early signal.
- The loan target is supported or changed, and email reach, desk connectivity and opening hours are checked.
- A simpler or existing option fails an important partner need.
- At least 3 possible payers review the report and a price. At least one gives budget line, approver and purchase route, and at least one municipal budget holder gives a view on reports, price and buying route. Product asks for at least 3 municipal reviewers where available. If municipal demand is not credible, change the revenue model or explicitly approve a subsidised path.
- The C-03 funding condition is met, reachable existing and prospective lending points are counted separately, and a support-effort plan exists.

**Commercial evidence is separate from pilot success.** It covers a credible payer and price, written intent, measured support cost and a revised financial case. Later milestones are first paid invoice, two paying points, repeatable sales and renewal.

**Kill criteria:** all criteria in BRD section 8 apply. Any reservation or check-out of a blocked tool that the system allows or that happens physically, or any serious safety or data incident, **suspends** the affected activity until review and clearance. If operational pain is strong but members won't reserve ahead, reassess a volunteer-only register.

## 10. Open Questions
**Approval and funding**
- [ ] The BRD header says Draft, its approval table is blank, and it recommends approving at most Discovery. Does `review/tool-library.json` record the required BRD approval for these exact bytes? This PRD makes no approval claim. (Owner)
- [ ] Is the purpose commercial software, a funded civic project or a capped trial, and which C-03 funding condition therefore applies? (Owner, by 2026-11-30)
- [ ] What Discovery cap reflects legal and broker quotes, given that €6,153 may be too low (C-02)? (Owner)
- [ ] Which city and candidate sites will be investigated? Barcelona is only a suggestion. (Owner)
- [ ] Which proposed resolutions for C-01 to C-16 are accepted, including the less strict liability timing in C-04? (Owner)
- [ ] Who are the product owner, engineering lead, designer, support owner, backup contact and QA? Is product owner and support time paid or committed unpaid? (Owner, by Gate A)

**Scope and estimate**
- [ ] Does the MVP fit 8 weeks and funding? If not, extend, or seek approval for a register-only pilot? (Engineering Lead and Owner, Gate A)
- [ ] Do the BR-030 or BR-004 triggers make CSV import or scanning Must? Is a member import needed? (Product Owner)
- [ ] Which data-rights, support-log and measurement stories can be procedures or queries instead of screens? (Engineering Lead and privacy adviser)
- [ ] Are payments essential to the pilot site? If so, re-scope before build. (Product Owner)

**Lending operations**
- [ ] What are the loan period, collection hours, booking limits, missed-collection rule, renewal rule and late-return effects? Are whole-day reservations enough? (Pilot site, Discovery)
- [ ] What reminder schedule, overdue cut-off and weekly reminder limit apply? (Pilot site)
- [ ] How are members without email, or sharing contact details, identified and reminded? If most cannot use email, reopen the channel decision. (Product Owner)
- [ ] May someone collect or return for the borrower, and how are lost tools closed? (Coordinator)
- [ ] Who can release blocks, and what inspection is needed first? (Pilot site, insurer and counsel)
- [ ] Who receives safety reports, who is the fallback, and what happens outside lending hours? A manual report is blocked only once received, so how quickly must reports be checked? (Pilot site, before Gate C)
- [ ] Does missing safety text block lending? Who writes, translates and approves it? (Pilot site and counsel)
- [ ] How old may the fallback list be, and what happens without a current one? (Operator and pilot site)
- [ ] Do you accept the proposed handling of backdated loans that conflict with allocations or blocks: record the facts as exceptions and review the incident? (Owner and Engineering Lead)

**Legal, privacy and security** (qualified review)
- [ ] How do the new product liability regime and Spain's transposition affect the free tier and later updates?
- [ ] What are the liability, loan or hire, product safety, volunteer duty, waiver and insurance positions? Is a signed document required?
- [ ] Are the controller and processor roles right? What lawful bases, retention periods, officer need and impact assessment outcome apply?
- [ ] How is adult eligibility checked proportionately, and how are notice and acknowledgement recorded for assisted members?
- [ ] Is backup retention 30 or 35 days (C-15), and what processor breach notice can be promised (C-14)?
- [ ] Which languages does the site and law require in the pilot?
- [ ] Do accessibility, consumer, Data Act, Digital Services Act, cookie, provider-information, Cyber Resilience Act or ENS duties change scope?
- [ ] Which supplier entity contracts, are intellectual property rights assigned, and is the brand clear?

**Measurement and commercial**
- [ ] What baselines exist, and can the site reach 100 loans in 8 weeks?
- [ ] Do assisted advance bookings count as member reservations? Do backdated entries count as app returns? Which due date decides on-time return? Fix these before launch.
- [ ] What pricing and tier rules apply under BR-035, including cooperatives, small municipal points, funded associations and more than 100 tools? Make no public pricing promise before this decision. (Owner, Discovery)
- [ ] What report content, price and purchase route do possible payers support? (Product Owner, Discovery)

**Technical design**
- [ ] Do hosting options meet NFR-003 and NFR-008 at acceptable cost? The hosting estimates conflict.
- [ ] Should sign-in use an identity provider, passwords or email links, particularly with shared phones or email?
- [ ] Should labels contain only an identifier, as proposed, and so be scanned inside the app?
- [ ] Are the proposed load profile, supported browsers and test network suitable?
