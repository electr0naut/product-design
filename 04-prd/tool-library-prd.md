# Product Requirements Document: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Product Manager:** TBD (part-time product owner)
- **Engineering Lead:** TBD (developer, build and operations)
- **Design Lead:** TBD (designer, about 10 days)
- **Review Status:** Derived from `review/tool-library.json` for this artifact's declared path and current bytes; do not set this by hand.
- **BRD Reference:** [03-brd/tool-library-brd.md](../03-brd/tool-library-brd.md)
- **BRD Review:** Check the relevant gate and lane in `review/tool-library.json`; approval binds both the declared artifact path and the exact BRD bytes.

---

## 1. Overview
### 1.1 Problem Statement
Residents doing occasional home repairs need tools they rarely use. According to the idea canvas, informal lending points track these tools in notebooks or spreadsheets. As a result, tools go missing, damage can't be traced and bookings clash.

For the product, a volunteer at a lending desk needs to know quickly:
- what the tool is
- who has it and when it is due
- whether it may be lent
- who has reserved it next

A member needs to know whether a tool is available on the date they want, without learning who else uses it.

The pilot must answer two questions:
1. Will volunteers keep accurate loan records in the application with acceptable effort?
2. Will enough members reserve ahead to make online availability useful?

**The evidence is weak.** This is a sample product for a trial run, with no design partners or client feedback, and the canvas says all its figures are assumptions. This PRD does not authorise a build:
- Only the 3-week discovery is recommended for authorisation.
- The Must scope has no estimate. The product manager's sizing judgement is that it **will not fit the 8-week build** (see §8).
- Real member data and real loans stay blocked until the conditions in BRD §5 are cleared.

### 1.2 Goals & Non-Goals
**Goals:**
- Keep one trustworthy availability record for reservations, walk-in loans, overdue tools and blocked tools, with zero double allocations.
- Record every loan with a named borrower, a due date and the condition at check-out and check-in.
- Block a tool marked broken, under repair or unsafe as soon as the status is saved.
- Complete a check-out or check-in in under 30 s (median), and no more than 15 s slower than the current method.
- Let members reserve from a phone, with a target of at least 40% of loans in the final four weeks starting as member reservations.
- Make overdue loans visible and send due and overdue reminders by email.
- Produce the records needed to calculate the pilot measures, collecting minimal personal data.

**Non-Goals:**
- **BR-023, aggregate usage reports:** not built until a payer confirms what it needs. US-051 and US-052 are Won't for now. It is a prerequisite for a paid municipal offer based on reporting.
- **Payments, deposits and late fees:** outside the BRD's product scope. Version one takes no payments.
- **Subscription billing and tier limits:** outside the product scope.
- **Managing several lending points together:** outside the product scope. NFR-003 only asks for separate installations on one codebase.
- **Cooperative-specific membership features:** outside the product scope.
- **SMS, native apps and delivery logistics:** outside the product scope.
- **Commercial rental, marketplace and peer-to-peer lending:** outside the product scope.
- **Automated judgements:** no automated decisions about damage, fault or member standing, and no scores or automatic bans.
- **Safety certification:** the product does not inspect or certify tools. Physical inspection remains the lending point's responsibility, and "Available" never means safe.
- **Emergency reporting:** the product is not an emergency channel.
- **Offline application mode:** outages are covered by the fallback copy and later backdated entry (BR-014).
- **Assurance work:** SOC 2 and ISO/IEC 27001 are deferred until customers ask. ENS work is not funded, and no municipal contract or pilot proceeds until its applicability is settled.
- **Project work:** documents, agreements, training, interviews, legal reviews and runbooks are release plan tasks (§8), not stories.

## 2. User Personas
These personas are assumptions drawn from the BRD. They have not been researched, and discovery must test them.

### Persona 1: Volunteer
- **Role:** Runs the lending desk: catalogues tools, makes handovers, records condition and faults, and follows up late returns.
- **Pain points:** Notebook or spreadsheet records go stale, bookings clash, damage can't be traced, chasing returns takes effort, and time per shift is limited.
- **Goals:** Finish a handover quickly, know whether a tool may be lent, help people without email or a smartphone, and keep working during an outage.
- **Tech savviness:** Assumed mixed. Uses a personal phone, and camera scanning and desk connectivity are unverified.

### Persona 2: Member
- **Role:** Adult resident who borrows tools for occasional repairs.
- **Pain points:** Doesn't know whether a tool is free, and may arrive to find it gone.
- **Goals:** Check availability, reserve or cancel quickly, read safety information and know when to return the tool.
- **Tech savviness:** Varies widely. Some members may have no email or smartphone.

### Persona 3: Lending-point administrator
- **Role:** Coordinator or volunteer lead responsible for people's access, lending rules and member data requests.
- **Pain points:** Unclear data responsibilities, access that outlives a volunteer's involvement, and no reliable record when there is a dispute.
- **Goals:** Control access, apply the controller's retention decisions, handle data requests and be able to leave the service with the data.
- **Tech savviness:** Assumed moderate. Should not need technical help for routine administration.

### Persona 4: Service operator
- **Role:** The single developer or the backup technical contact, who hosts, backs up, restores and supports each installation.
- **Pain points:** No continuous cover, and a risk of silent failures.
- **Goals:** Detect failures, restore safely and give support only through authorised, logged access.
- **Tech savviness:** High.

## 3. Epics & Story Map
One row per story. Number stories US-001, US-002, ... across the whole PRD and
never reuse an ID. Acceptance criteria, dependencies and tasks are written per
epic in phase 06 (`06-backlog/`), after the technical design.

There are 70 stories: **42 Must (60%)**, 21 Should, 5 Could and 2 Won't. Should and Could stories are not funded. The count shows that the release is large for one developer (see §8).

### E01: Accounts, Members and Privacy
**Goal:** The right people have secure, role-limited access, and only eligible adults can borrow.
**Traces to:** BR-001, BR-002

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-001 | As a lending-point administrator, I want to invite a person to an individual account with a role, so that each person has only the access they need. | Lending-point administrator | BR-001, NFR-002, NFR-005 | Must |
| US-002 | As a member, I want to sign in and recover my account securely from my phone, so that I can get back in without sharing a login. | Member | BR-001, NFR-002, NFR-004 | Must |
| US-003 | As a lending-point administrator, I want my account to require a second sign-in factor, so that a stolen password is not enough to gain privileged access. | Lending-point administrator | BR-001, NFR-002, NFR-004 | Must |
| US-004 | As a lending-point administrator, I want to remove a person's access and end their active sessions, so that former users lose access at once. | Lending-point administrator | BR-001, NFR-002, NFR-005 | Must |
| US-005 | As a volunteer, I want to create and update a minimal member record with adult eligibility and no date of birth, so that only eligible adults can borrow. | Volunteer | BR-002, NFR-006 | Must |
| US-006 | As a member, I want to read the lending point's layered privacy notice, including wherever the product collects my data from me, so that I know how my data is used. | Member | BR-002, NFR-015 | Must |

### E02: Tool Catalogue and Labels
**Goal:** Every lendable tool is recorded, labelled and accompanied by its safety information.
**Traces to:** BR-003, BR-015, BR-018, BR-019

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-007 | As a volunteer, I want to add, edit and retire a tool with a unique label code and safety text, so that the catalogue stays correct and keeps its history. | Volunteer | BR-003, NFR-005, NFR-013 | Must |
| US-008 | As a volunteer, I want to print label sheets that show each typeable code, so that tools can be identified without a camera. | Volunteer | BR-003, NFR-004, NFR-013 | Must |
| US-009 | As a member, I want to read a tool's safety instructions and warnings, so that I can consider them before borrowing it. | Member | BR-003, NFR-015 | Must |
| US-010 | As a volunteer, I want to scan a tool label during a handover, so that I can identify the tool faster than by typing its code. | Volunteer | BR-015, NFR-013, NFR-016 | Should |
| US-011 | As a member, I want to scan a tool label during my handover after signing in, so that I can confirm I am looking at the right tool. | Member | BR-015, NFR-004, NFR-016 | Should |
| US-012 | As a volunteer, I want to preview a CSV inventory file with row-level errors, so that I can fix problems before anything is saved. | Volunteer | BR-018 | Should |
| US-013 | As a volunteer, I want to import the valid rows of a previewed CSV file, so that I can set up the catalogue without typing every tool. | Volunteer | BR-018, NFR-005 | Should |
| US-014 | As a volunteer, I want to add a tool photo that is resized and stripped of location data, so that people can recognise the tool without exposing a location. | Volunteer | BR-019, NFR-004, NFR-006 | Should |
| US-015 | As a volunteer, I want to replace or remove a tool photo, so that I can correct an unsuitable or outdated image. | Volunteer | BR-019, NFR-006 | Should |

### E03: Availability and Reservations
**Goal:** Members and volunteers can reserve tools against one availability record that refuses conflicts.
**Traces to:** BR-004, BR-005, BR-006, BR-016

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-016 | As a lending-point administrator, I want to set the agreed loan period, collection rule and missed-collection rule, so that reservations and due dates follow our practice. | Lending-point administrator | BR-005, NFR-005 | Must |
| US-017 | As a member, I want to browse and search the lending point's catalogue on my phone, so that I can find the tool I need. | Member | BR-004, NFR-001, NFR-014, NFR-016 | Must |
| US-018 | As a member, I want to see a tool's availability by date without other people's identities, so that I can choose when to borrow it. | Member | BR-004, NFR-001, NFR-002 | Must |
| US-019 | As a volunteer, I want conflicting allocations refused even when requests arrive at the same time, so that one tool is never promised to two people. | Volunteer | BR-006, NFR-001 | Must |
| US-020 | As a member, I want to reserve an available tool from my phone, so that it is held for my collection date. | Member | BR-005, BR-006, NFR-013 | Must |
| US-021 | As a member, I want to see my upcoming reservations and cancel one, so that the tool is freed when my plans change. | Member | BR-005, NFR-002 | Must |
| US-022 | As a volunteer, I want to reserve or cancel for a member, so that people without a smartphone or email can still book. | Volunteer | BR-005, NFR-005, NFR-013 | Must |
| US-023 | As a volunteer, I want to resolve reservations flagged as conflicted or missed, so that affected bookings are handled before they cause a failed collection. | Volunteer | BR-005, BR-006 | Must |
| US-024 | As a member, I want an email reminder to collect my reserved tool, so that I don't miss the collection. | Member | BR-016, NFR-012, NFR-015 | Should |
| US-025 | As a volunteer, I want to see collection reminders that failed or could not be sent, so that I can contact those members another way. | Volunteer | BR-016, NFR-011 | Should |

### E04: Loans and Handovers
**Goal:** Every handover is recorded quickly, with the borrower, due date, condition and acknowledgement.
**Traces to:** BR-006, BR-007, BR-009, BR-014

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-026 | As a volunteer, I want to find a tool by search or typed code, so that I can start a handover without a camera. | Volunteer | BR-007, NFR-013, NFR-016 | Must |
| US-027 | As a lending-point administrator, I want to publish versioned loan rules and safety text in each pilot language, so that every acknowledgement points to the exact text shown. | Lending-point administrator | BR-009, NFR-005, NFR-015 | Must |
| US-028 | As a member, I want to read the loan rules and safety information and record my acknowledgement before a loan, so that what I was shown is on record. | Member | BR-009, NFR-005, NFR-015 | Must |
| US-029 | As a volunteer, I want to check out a reserved tool with its starting condition and due date, so that the loan is attributable. | Volunteer | BR-006, BR-007, NFR-001, NFR-013 | Must |
| US-030 | As a volunteer, I want to check out a tool to an eligible walk-in borrower, so that unreserved loans share the same availability record. | Volunteer | BR-006, BR-007, BR-009, NFR-013 | Must |
| US-031 | As a volunteer, I want to check a tool in with its returned condition, so that the loan closes with a record of any issue or none. | Volunteer | BR-007, NFR-001, NFR-005, NFR-013 | Must |
| US-032 | As a volunteer, I want a list showing where each tool is recorded as being, so that I can reconcile it against the shelves each week. | Volunteer | BR-007, BR-014 | Should |
| US-033 | As a lending-point administrator, I want task durations recorded without personal analytics profiles, so that I can compare handover and cataloguing times with their targets. | Lending-point administrator | BR-007, NFR-006, NFR-013 | Should |

### E05: Safety and Faults
**Goal:** A reported problem blocks the tool immediately and stays visible until an authorised person releases it.
**Traces to:** BR-006, BR-008, BR-017

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-034 | As a volunteer, I want to record a fault or safety report from any channel and block the tool, so that it cannot be reserved or checked out. | Volunteer | BR-006, BR-008, NFR-005 | Must |
| US-035 | As a volunteer, I want to warn members whose reservations are affected by a blocked tool and record that I did, so that each warning is followed through. | Volunteer | BR-008, NFR-005 | Must |
| US-036 | As an authorised volunteer, I want to release a blocked tool with a recorded reason, so that it returns to lending only by an accountable decision. | Volunteer | BR-008, NFR-002, NFR-005 | Must |
| US-037 | As a member, I want to submit a fault report in the application and receive confirmation, so that I know it has been recorded. | Member | BR-017, NFR-006, NFR-015 | Should |
| US-038 | As a member, I want my safety report to block the tool immediately, so that nobody else can borrow it while it is checked. | Member | BR-017, BR-008 | Should |
| US-039 | As a volunteer, I want safety reports in a visible queue with a named responsible person, so that no report is left unowned. | Volunteer | BR-017, NFR-005 | Should |

### E06: Overdue Loans and Reminders
**Goal:** Volunteers can see and follow up late loans, and routine reminders are sent automatically.
**Traces to:** BR-010, BR-011

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-040 | As a volunteer, I want to see all overdue loans with borrower and due date, so that I can follow them up. | Volunteer | BR-010, NFR-002 | Must |
| US-041 | As a member, I want automatic due and overdue emails without promotional content or duplicates, so that I remember to return the tool. | Member | BR-011, NFR-004, NFR-012, NFR-015 | Must |
| US-042 | As a volunteer, I want to see failed or bounced reminders and borrowers with no email address, so that I know whom to contact manually. | Volunteer | BR-011, NFR-011, NFR-012 | Must |

### E07: Loan Records and Reporting
**Goal:** The lending point has factual, correctable records that support pilot measurement.
**Traces to:** BR-012, BR-022, BR-023, BR-024

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-043 | As an authorised volunteer, I want to view factual loan records for a tool or member, so that I can see source, times and condition. | Volunteer | BR-012, NFR-002 | Must |
| US-044 | As an authorised volunteer, I want to record corrections and disputes without overwriting the original entry, so that a wrong history can be challenged and traced. | Volunteer | BR-012, NFR-005 | Must |
| US-045 | As a lending-point administrator, I want pilot measures calculated from loan records, so that I can review results without manual tallies. | Lending-point administrator | BR-012, NFR-006 | Should |
| US-046 | As an authorised volunteer, I want to browse a tool's detailed history, so that I can follow its loans and status changes over time. | Volunteer | BR-022 | Could |
| US-047 | As an authorised volunteer, I want to browse a member's detailed history within my permissions, so that I can answer a specific question about their loans. | Volunteer | BR-022, NFR-002 | Could |
| US-048 | As an authorised volunteer, I want to filter history by date and event type, so that I can find a record quickly. | Volunteer | BR-022 | Could |
| US-049 | As an authorised volunteer, I want to attach a signed document to a member or loan, so that required paperwork is kept with the record. | Volunteer | BR-024, NFR-004, NFR-005 | Could |
| US-050 | As a lending-point administrator, I want to control who can open signed documents, so that access to them stays restricted. | Lending-point administrator | BR-024, NFR-002, NFR-005 | Could |
| US-051 | As a lending-point administrator, I want to produce an aggregate usage report, so that I can show activity to a funder. | Lending-point administrator | BR-023 | Won't |
| US-052 | As a lending-point administrator, I want small counts suppressed in usage reports, so that individuals cannot be identified. | Lending-point administrator | BR-023, NFR-006 | Won't |

### E08: Data Rights, Retention and Exit
**Goal:** The controller's data decisions can be carried out, and members and the lending point can obtain their records.
**Traces to:** BR-013, BR-020, BR-021

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-053 | As a lending-point administrator, I want to retrieve and export one person's data, so that I can answer an access or export request. | Lending-point administrator | BR-013, NFR-005, NFR-006 | Must |
| US-054 | As a lending-point administrator, I want to record corrections and objections and to restrict or block a person's data, so that its use follows the controller's decision. | Lending-point administrator | BR-013, NFR-002, NFR-005 | Must |
| US-055 | As a lending-point administrator, I want to erase a person's data under the controller's rules, so that data is removed or blocked as required. | Lending-point administrator | BR-013, NFR-005, NFR-008 | Must |
| US-056 | As a lending-point administrator, I want configured retention periods applied automatically, so that records are not kept longer than approved. | Lending-point administrator | BR-013, NFR-008, NFR-011 | Must |
| US-057 | As a member, I want to see all my reservations, including past ones still retained, so that I can check my bookings. | Member | BR-020, NFR-002 | Should |
| US-058 | As a member, I want to see my loan history, so that I can check what is recorded about me. | Member | BR-020, NFR-002 | Should |
| US-059 | As a member, I want to dispute a damage entry in the application, so that my account of it is recorded for human review. | Member | BR-020, BR-012, NFR-005 | Should |
| US-060 | As a lending-point administrator, I want to export the catalogue in a portable format, so that we can reuse our inventory elsewhere. | Lending-point administrator | BR-021, NFR-005 | Should |
| US-061 | As a lending-point administrator, I want to export loan data in a portable format, so that our lending history survives an exit. | Lending-point administrator | BR-021, NFR-005 | Should |
| US-062 | As a lending-point administrator, I want to export member data in a portable format with restrictions applied, so that we can move services safely. | Lending-point administrator | BR-021, NFR-005, NFR-006 | Should |

### E09: Outage Fallback
**Goal:** Lending can continue through an outage, and the record can be made correct afterwards.
**Traces to:** BR-006, BR-014

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-063 | As a volunteer, I want to save a dated copy of current loans, reservations and blocked tools with minimal personal data, so that I can work during an outage. | Volunteer | BR-014, NFR-005, NFR-006 | Must |
| US-064 | As a volunteer, I want to enter backdated loans, returns and acknowledgements, so that the record reflects what happened during an outage. | Volunteer | BR-014, BR-009, NFR-005 | Must |
| US-065 | As a volunteer, I want to resolve conflicts created by backdated entries, so that availability becomes trustworthy again. | Volunteer | BR-014, BR-006 | Must |

### E10: Platform and Operations
**Goal:** The pilot works in its languages and can be recovered, monitored and supported safely.
**Traces to:** NFR-002, NFR-003, NFR-005, NFR-008, NFR-009, NFR-010, NFR-011, NFR-015

| ID | Story | Persona | Traces to | Priority |
|----|-------|---------|-----------|----------|
| US-066 | As a member, I want to use the application in Spanish or Catalan, so that I can understand screens and messages in my language. | Member | NFR-015, NFR-014 | Must |
| US-067 | As a service operator, I want encrypted off-host backups and a scripted restore that reapplies erasures and blocks, so that recovery does not revive restricted data. | Service operator | NFR-008, NFR-009, NFR-004 | Must |
| US-068 | As a service operator, I want alerts for downtime, errors, failed jobs, bounces and capacity without personal data, so that I can detect failures. | Service operator | NFR-010, NFR-011, NFR-006 | Must |
| US-069 | As a lending-point administrator, I want operator support access to require authorisation, expire and be logged, so that outside access to our data is controlled. | Lending-point administrator | NFR-002, NFR-005 | Must |
| US-070 | As a service operator, I want to set up and upgrade a separate installation by script, so that more lending points can run on one codebase. | Service operator | NFR-003 | Should |

## 4. Functional Specifications

Values marked **(proposed)** are PRD defaults that the BRD does not set. They need confirmation.

### 4.1a Feature: Accounts, Members and Privacy Notice
- **Description:** Individual accounts with three roles, minimal member records, adult eligibility and the layered privacy notice (US-001 to US-006).
- **User flow:**
  1. An administrator invites a person and assigns a role.
  2. The person reads the notice, sets credentials and signs in. Privileged accounts also set up a second factor.
  3. A volunteer creates or links the member record and records eligibility.
- **Business rules:**
  - The roles are member, volunteer and lending-point administrator. The server enforces permissions.
  - Releasing blocked tools and viewing loan records are explicit permissions that an administrator grants to volunteers. Administrators have both.
  - Only an administrator can invite people, change roles or remove access.
  - A member record can exist without a sign-in account, for people without email or a smartphone. Anyone with access gets an individual account. This reading of BR-001 needs owner confirmation.
  - Walk-in borrowers need a member record showing adult eligibility.
  - The record holds only name, one contact channel, membership reference and status, adult eligibility and loan records, plus what accounts, safety and audit require.
  - Eligibility is stored as a result, with who recorded it and when. No date of birth or ID document is stored.
  - Multi-factor authentication is mandatory for lending-point administrators. For vendor and operator accounts, it is enabled in each provider and in the application's support access.
  - Sessions expire after 12 hours of inactivity for members and 30 minutes for administrators, with a 7-day maximum. Volunteers get 8 hours of inactivity. Five failed sign-ins trigger a 15-minute delay **(all proposed)**.
- **Error handling:**
  - Sign-in and recovery messages do not reveal whether an account exists.
  - Expired or used invitation and recovery links can be requested again.
- **Edge cases:**
  - The last administrator cannot be removed.
  - Removing access ends all sessions but keeps loan records.
  - A removed person with an open loan stays visible to authorised volunteers.
  - A person without email needs an assisted route. Account recovery for someone with only a non-email channel is an open question.

### 4.1b Feature: Tool Catalogue, Labels, Photos and Import
- **Description:** Tool records, safety text and printable labels (US-007 to US-009). Scanning, CSV import and photos are Should (US-010 to US-015).
- **User flow:**
  1. A volunteer enters the name, category, description, safety instructions and warnings.
  2. The product assigns a code.
  3. The volunteer prints a label sheet and attaches the labels.
- **Business rules:**
  - Codes are random, unique, never reused and contain no personal data.
  - Codes are short enough to type and avoid easily confused characters.
  - Safety instructions and warnings are required before a tool can be lent. If a tool has no specific warning, the volunteer must say so explicitly.
  - Safety text must have equivalent Spanish and Catalan versions.
  - Retiring a tool keeps its history, blocks new allocations and flags future reservations.
  - A photo is never required.
  - A scanned link requires sign-in.
  - CSV preview saves nothing.
  - Photos are resized, stripped of metadata and stored encrypted. The upload screen says to keep people and home interiors out.
- **Error handling:**
  - Invalid fields are identified without clearing the form.
  - A failed print can be repeated with the same codes.
  - A failed scan or denied camera permission goes to typed entry without restarting the task.
  - Invalid CSV rows are reported by row and reason.
- **Edge cases:**
  - Identical tools are separate records with separate codes.
  - A damaged or lost label can be reprinted.
  - A tool on loan cannot be retired until the loan is closed.
  - Importing the same file twice must not silently create duplicates.

### 4.1c Feature: Availability and Reservations
- **Description:** Catalogue browsing, availability by date and reservations for members and volunteers (US-016 to US-025).
- **User flow:**
  1. A member finds a tool and opens its availability.
  2. They choose a collection date.
  3. The product applies the loan rules and shows the period.
  4. The member confirms. They can later view and cancel the reservation.
- **Business rules:**
  - One availability service decides reservations, walk-ins, overdue tools and blocked tools.
  - Conflicts are enforced atomically in the database, not only on screen.
  - Members never see who holds or reserved a tool.
  - "Available" means only that no recorded allocation or block applies. It is never presented as safe, inspected or certified.
  - Loan period, collection window and missed-collection handling are configured to the pilot point's agreed rules. This PRD sets no defaults for them.
  - An overdue tool has no assumed return date and cannot be checked out.
  - Reservations affected by an overdue or blocked tool are flagged for a volunteer. They are not cancelled automatically.
  - A missed collection is flagged and handled under the configured rule.
  - Dates use the lending point's time zone.
- **Error handling:**
  - If another request takes the slot first, the product explains this and refreshes availability.
  - Retried requests do not create duplicate reservations.
  - If saving fails, the product never shows a success message.
- **Edge cases:**
  - Simultaneous requests: exactly one succeeds.
  - Rule changes apply to new reservations only.
  - When a block or overdue state clears, flags stay until a volunteer resolves them.
  - A member who loses eligibility has their future reservations flagged.
  - Collection reminders (Should) skip cancelled reservations.

### 4.1d Feature: Handovers and Acknowledgement
- **Description:** Finding tools, versioned loan texts, acknowledgements, check-out and check-in (US-026 to US-033).
- **User flow:**
  1. The volunteer finds the tool by search or code.
  2. The volunteer selects the reservation or an eligible walk-in borrower.
  3. The borrower reads the rules and safety information and acknowledges them, on their own phone or on the volunteer's device.
  4. The volunteer records condition and due date and confirms the check-out.
  5. At return, the volunteer records condition, including "no issue", and checks the tool in.
- **Business rules:**
  - Every loan has a named eligible borrower, a due date, a source (reservation or walk-in), and attributable times.
  - Condition is required at both ends.
  - No check-out happens without an acknowledgement of the current text versions.
  - Each acknowledgement records person, tool or loan, time, text version, language and capture method, including who helped.
  - An acknowledgement is never worded as a waiver or release from liability.
  - Published text versions cannot be changed.
  - Overdue and blocked tools cannot be checked out.
  - A damaged return can open a fault report in the same flow. If it is marked broken, under repair or unsafe, the block takes effect immediately.
- **Error handling:**
  - A failed save keeps the entered data and says clearly that nothing was recorded.
  - Repeated confirmations do not create a second loan or return.
- **Edge cases:**
  - A walk-in that overlaps a later reservation is refused for the overlapping period. A shorter due date can be chosen if the pilot rules allow it.
  - A tool returned by someone other than the borrower is checked in with a note.
  - If the text changes between reading and check-out, the borrower must acknowledge again.
  - Task timings (Should) contain no personal analytics profiles.

### 4.1e Feature: Safety and Fault Handling
- **Description:** Recording reports, blocking, warning and release (US-034 to US-036). The member form and queue are Should (US-037 to US-039).
- **User flow:**
  1. A volunteer records the report and its channel.
  2. The volunteer sets the status to broken, under repair or unsafe.
  3. The product blocks the tool and lists affected reservations.
  4. The volunteer warns each member outside the product's automated reminders, then records the method and time.
  5. An authorised person releases the tool with a reason.
- **Business rules:**
  - Blocking happens in the same transaction as the status change.
  - A safety report is never saved without blocking the tool.
  - Only a person with the release permission can release it.
  - A release clears the block but not flags that still need action.
  - With several open reports, release must show and address each one.
  - Reports, status changes, warnings and releases are timestamped, attributable and not editable. Corrections are added as new entries.
  - Until US-037 ships, members report faults through a documented manual route (task T-12).
  - The form warns that it is not an emergency channel and asks for no health details.
- **Error handling:**
  - If the save fails, the volunteer is told the tool is **not** blocked and to follow the paper safety hold.
  - A failed member submission never shows a confirmation.
- **Edge cases:**
  - A tool reported while on loan stays recorded as on loan and is also blocked. The product prompts the volunteer to warn the current borrower.
  - Members without email are listed for manual contact.
  - A safety block must survive restores and fallback reconciliation. Reports newer than a restored backup are re-entered from the fallback records.

### 4.1f Feature: Overdue List and Reminders
- **Description:** The overdue list, due and overdue emails, and delivery problems (US-040 to US-042).
- **User flow:**
  1. A scheduled job finds eligible loans and sends reminders.
  2. Volunteers review overdue loans and delivery problems.
  3. They follow up manually.
- **Business rules:**
  - A loan is overdue after the end of its due date in the lending point's time zone **(proposed)**.
  - One due reminder goes the day before the due date. One overdue reminder goes the day after, then one a week later **(proposed schedule)**.
  - Each loan, reminder type and scheduled time has a unique key, which prevents duplicate sends.
  - Emails have no promotional content and minimal data. Links contain no personal data, expire and require sign-in for personal content.
  - Provider acceptance is not described as delivery.
- **Error handling:**
  - Temporary failures are retried safely.
  - Missed jobs raise an alert and are caught up without duplicates.
  - Permanent failures and bounces appear in the volunteer view.
- **Edge cases:**
  - Reminders are rechecked just before sending, so returned loans are skipped.
  - Changing a due date reschedules reminders.
  - Borrowers with no email address are listed.
  - Restricted or blocked records are handled under the controller's decision.

### 4.1g Feature: Loan Records, Corrections and Disputes
- **Description:** Factual records and an audit trail (US-043 and US-044). Pilot measures, history screens, signed documents and reports are later work (US-045 to US-052).
- **User flow:**
  1. An authorised volunteer opens a tool's or member's records.
  2. They add a correction or dispute with a reason.
  3. A person reviews the dispute and records the outcome.
- **Business rules:**
  - The basic view shows source, due and return times and condition.
  - Corrections add entries and keep the original.
  - The current and original values are distinguishable.
  - The product creates no scores, rankings or automatic bans.
  - If US-045 is not built, an operator extracts pilot measures by a documented method under the lending point's instructions (task T-13).
  - Signed documents (Could) have restricted, logged access.
  - Usage reports (Won't) need payer confirmation and small-count suppression.
- **Error handling:** Unauthorised access is refused and logged. Invalid corrections, such as a return before check-out, are rejected.
- **Edge cases:**
  - A correction that changes availability runs the conflict check again.
  - Erased or blocked people are not exposed through history views.

### 4.1h Feature: Data Requests, Retention, Self-Service and Exit
- **Description:** Administrator data-request tools and retention (US-053 to US-056). Member self-service and exports are Should (US-057 to US-062).
- **User flow:**
  1. The administrator verifies the request outside the product, following the controller's procedure.
  2. They select the person and the action, then record the decision and reason.
  3. The product applies it and logs the result.
- **Business rules:**
  - The actions are access, correction, export where applicable, restriction, objection, blocking and erasure.
  - Blocked data is hidden from ordinary use and available only for approved purposes.
  - Retention periods are configuration. The BRD's proposals are not enabled until the controller approves them.
  - Erasure and block decisions are kept in a minimal ledger, separate from the database backup, and reapplied after a restore.
  - Audit entries must not keep erased personal data beyond approved periods.
  - Exports contain no one else's personal data unless the request is the lending point's full export.
- **Error handling:**
  - A partially failed erasure or retention run is reported, alerted and safe to rerun.
  - The product never reports completion early.
- **Edge cases:**
  - Open loans, open disputes, and damage or injury records may require blocking or a hold instead of erasure. The controller decides.
  - The notice period for inactive accounts must be handled for people without email.
  - Expired exports cannot be downloaded.

### 4.1i Feature: Outage Fallback
- **Description:** A copy kept outside the application, backdated entry and conflict resolution (US-063 to US-065).
- **User flow:**
  1. Before or during each lending session, a volunteer saves or prints the copy.
  2. During an outage, they record handovers and acknowledgements on paper.
  3. Afterwards, they enter them with the actual times and resolve conflicts.
- **Business rules:**
  - The copy shows its generation time.
  - It includes current loans, reservations and blocked tools, with tool codes, dates and the minimum borrower identity.
  - It excludes contact details and history unless the privacy review approves them.
  - Backdated entries keep both event time and entry time, and who entered them.
  - A backdated record states what happened. It is saved even if it conflicts, then flagged.
  - Unresolved conflicts prevent further allocation of that tool.
  - The paper process must define what happens to new safety holds and when old copies are destroyed (task T-14).
- **Error handling:**
  - Impossible sequences or missing required values are rejected with an explanation.
  - A missing acknowledgement is recorded as missing and never invented.
- **Edge cases:**
  - A stale copy may omit a new block.
  - Two volunteers may enter the same paper record.
  - A paper loan of a blocked tool is recorded and flagged for urgent safety follow-up.

### 4.1j Feature: Languages, Recovery, Monitoring and Support Access
- **Description:** Platform capabilities for the pilot (US-066 to US-069) and scripted installation (US-070, Should).
- **User flow:**
  - A user selects Spanish or Catalan.
  - The operator monitors alerts and restores from backup when needed.
  - An administrator authorises time-limited support access.
- **Business rules:**
  - All interface, notice, safety and email text is held in translation files or versioned bilingual content. Languages are confirmed after the city is chosen.
  - Backups run at least daily, are encrypted and are stored away from the production host.
  - Retention is 30 or 35 days, pending the privacy decision.
  - After a restore, erasures and blocks are applied before users get access. Reminder jobs stay paused until sent reminders are reconciled.
  - Support access expires after at most 24 hours **(proposed)**.
- **Error handling:**
  - A failed backup or restore raises an alert.
  - A restore that cannot reapply the ledger stays closed to users.
- **Edge cases:**
  - Monitoring must also detect its scheduled job not running.
  - A missing translation fails the build.
  - The backup technical contact must be able to restore without the developer.

### 4.2 API Requirements
These are logical requirements. The technical design may use server actions or different paths with the same behaviour. All endpoints use TLS. Authorisation is enforced on the server, state-changing requests are protected against cross-site request forgery, and requests that create records are safe to retry. "Own" means only the signed-in person's data.

| Endpoint | Method | Purpose | Auth Required |
|----------|--------|---------|--------------|
| /api/auth/invitations | POST | Invite a person with a role | Administrator with MFA |
| /api/auth/invitations/accept | POST | Accept an invitation and set credentials | Invitation token |
| /api/auth/session | POST, DELETE | Sign in or out | Credentials or session |
| /api/auth/recovery | POST | Request or complete account recovery | Public request, rate-limited; recovery token to complete |
| /api/auth/mfa | POST | Enrol or verify a second factor | Partial or full session |
| /api/users/{id}/access | PATCH, DELETE | Change role or permissions, or remove access and sessions | Administrator with MFA |
| /api/members | GET, POST | Search or create member records | Volunteer or administrator |
| /api/members/{id} | GET, PATCH | View or update a record and eligibility | Authorised volunteer or administrator |
| /api/privacy-notice | GET | Read the layered notice by language | None |
| /api/lending-rules | GET, PUT | Read or set loan and collection rules | Signed in to read; administrator to write |
| /api/loan-texts | GET, POST | Read current text or publish a version | Signed in to read; administrator to publish |
| /api/tools | GET, POST | Search the catalogue or add a tool | Signed in; volunteer to add |
| /api/tools/{id} | GET, PATCH | View safety information, edit or retire | Signed in; volunteer to write |
| /api/tools/by-code/{code} | GET | Identify a tool by typed or scanned code | Signed in |
| /api/tools/labels | POST | Generate a printable label sheet | Volunteer |
| /api/tools/imports/preview | POST | Preview a CSV file (Should) | Volunteer |
| /api/tools/imports | POST | Import a previewed file (Should) | Volunteer |
| /api/tools/{id}/photo | PUT, DELETE | Add, replace or remove a photo (Should) | Volunteer |
| /api/tools/{id}/availability | GET | Availability by date, with no identities | Signed in |
| /api/reservations | GET, POST | List or create reservations | Member (own) or volunteer |
| /api/reservations/{id}/cancel | POST | Cancel a reservation | Member (own) or volunteer |
| /api/reservations/flags | GET, PATCH | List and resolve flagged reservations | Volunteer |
| /api/acknowledgements | POST | Record an acknowledgement | Borrower or assisting volunteer |
| /api/loans | POST | Check out a reservation or walk-in | Volunteer |
| /api/loans/{id}/return | POST | Check in with condition | Volunteer |
| /api/loans/overdue | GET | List overdue loans | Volunteer |
| /api/inventory/reconciliation | GET | Recorded tool locations (Should) | Volunteer |
| /api/task-timings | GET, POST | Record and summarise task durations (Should) | Volunteer to record; administrator to view |
| /api/tools/{id}/reports | POST | Record a report and apply a block; member use is Should | Volunteer; member |
| /api/safety-reports | GET, PATCH | View and assign the safety queue (Should) | Volunteer |
| /api/reservations/{id}/warnings | POST | Record that a member was warned | Volunteer |
| /api/tools/{id}/release | POST | Release a blocked tool with a reason | Release permission |
| /api/reminders/problems | GET | Failed, bounced and no-email cases | Volunteer |
| /api/webhooks/email | POST | Receive delivery and bounce events | Verified provider signature |
| /api/records | GET | Loan records by tool or member; history filters are Could | Records permission |
| /api/records/{id}/corrections | POST | Add a correction or dispute | Records permission |
| /api/pilot-measures | GET | Calculated pilot measures (Should) | Administrator with MFA |
| /api/documents | GET, POST, PATCH | Signed documents and their access (Could) | Specific document permission |
| /api/data-requests | GET, POST | Record and carry out data requests | Administrator with MFA |
| /api/members/{id}/export | POST | Export one person's data | Administrator with MFA |
| /api/retention-settings | GET, PUT | View or set approved retention periods | Administrator with MFA |
| /api/me/history | GET | Own reservations and loans (Should) | Member |
| /api/me/disputes | POST | Dispute a damage entry (Should) | Member |
| /api/exports/{dataset} | POST | Catalogue, loan or member export (Should) | Administrator with MFA |
| /api/fallback-copy | POST | Generate the outage copy, with logging | Volunteer |
| /api/backdated-entries | POST | Enter backdated events | Volunteer |
| /api/conflicts | GET, PATCH | Review and resolve conflicts | Volunteer |
| /api/support-access | POST, DELETE | Grant or revoke support access | Administrator with MFA |
| /api/health | GET | Uptime check with no personal data | None |

Retention jobs, backup, restore and installation run as server-side jobs or operator scripts, not as public endpoints. Aggregate reporting has no endpoint while it is Won't.

### 4.3 External Integrations
No provider has been chosen. Rate limits and prices must be checked against each provider's terms during technical design. Each service needs an owner, data terms where relevant, an exit route, a project-owned account, two authorised administrators and MFA.

| Service | Purpose | API Type | Rate Limits | Cost |
|---------|---------|----------|-------------|------|
| Application hosting and database (EEA preferred) | Run each installation | Provider-specific | TBD | BRD assumes under €3 per point per month and calls this doubtful. Operations estimates €13–92 for one pilot point and about €2–7 per point at 20. |
| Backup storage, off the production host | Encrypted database and photo backups | Object storage API or similar | TBD | TBD; within Finance's €700 pre-contingency infrastructure allowance |
| Transactional email | Invitations, recovery and reminders, with bounce events; SPF, DKIM and DMARC | SMTP or HTTPS API, plus webhooks | TBD; must meet NFR-012 | TBD; same allowance |
| Domain and DNS | Web address and email authentication | DNS | Not applicable | TBD; same allowance |
| Uptime and error monitoring | Alerts without personal data | HTTPS API or agent | TBD | TBD; same allowance |
| Identity provider (optional) | Alternative to built-in password handling | OpenID Connect | TBD | TBD; not budgeted separately |
| Label printing (manual) | Print label sheets on ordinary equipment | None; printable file | Not applicable | Labels within the same allowance |

## 5. Non-Functional Requirements
- **Performance:**
  - NFR-001: at the 95th percentile on a typical mobile connection, catalogue and availability load in under 2 s. Saving a reservation, check-out or check-in takes under 3 s. The technical design must define the test connection and data volume.
  - NFR-013: median under 2 min to add a tool with a prepared label and any photo, under 1 min for a registered member to reserve, and under 30 s per check-out or check-in. Handovers must be no more than 15 s slower than the current method. Whether the 30 s includes reading and acknowledging the rules must be defined before baselines are taken.
- **Availability:** NFR-010 sets an internal objective of 99.0% a month. It is not a contractual SLA, and there is no 24/7 cover. Lending sessions have an urgent contact and the paper fallback.
- **Scalability:**
  - NFR-003: one installation and separate database per point, on shared infrastructure and one codebase version, designed for the 20-point year-one assumption.
  - Scripted backup and restore are Must (US-067). Scripted setup and upgrade (US-070) is Should for the one-point pilot and is required before any expansion.
  - Load target per installation: 30 concurrent users and 5 requests per second, with up to 500 tools **(proposed test targets, not demand estimates)**.
- **Security:**
  - NFR-002: least-privilege roles enforced on the server, with tests showing no access beyond a role or across lending points. No shared logins. MFA for lending-point administrators and all vendor and operator accounts. Sessions expire and sign-in attempts are limited.
  - NFR-004: TLS 1.2 or later (1.3 preferred); encrypted databases, photos, documents and backups; salted adaptive password hashing or a reputable identity provider; no secrets in source code; patched dependencies; random label identifiers; and expiring reminder links with no personal data.
  - NFR-005: attributable, timestamped logs of loans, condition and status changes, corrections, permissions, exports, deletions and support access.
- **Privacy:**
  - NFR-006: collect only the data listed in §6.2. No personal data in error reports or unnecessarily in logs, no optional trackers and no vendor reuse.
  - NFR-007: EEA hosting preferred. Record every provider and remote access path, and use only verified lawful mechanisms for transfers outside the EEA (task T-05).
- **Data retention:** Under NFR-008, periods are configurable and enforced after controller approval. See §6.2.
- **Recoverability:** NFR-009 requires at least daily encrypted off-host backups, at most 24 h of data loss and recovery within 1 business day. Restore is tested before the pilot and quarterly.
- **Observability:** NFR-011 requires uptime checks, error tracking, and alerts for failed backups, failed or missed reminder jobs, bounces and capacity.
- **Reliability:** NFR-012 requires reminders to reach the email provider within 1 h of schedule and at least 95% of eligible due reminders to be accepted. Bounces are tracked, and the sending domain uses SPF, DKIM and DMARC. Delivery is not guaranteed.
- **Usability and compatibility:** Under NFR-013 and NFR-016, core workflows run as mobile web on current Android and iOS browsers and work without camera access. A failed scan does not restart a task, and volunteers can help people without email or a smartphone.
- **Accessibility:** NFR-014 requires design and testing to WCAG 2.1 AA. This alone does not establish legal conformity.
- **Localisation:** NFR-015 requires Spanish and Catalan with equivalent meaning from the first release, subject to the city choice.

## 6. Data Requirements
### 6.1 Data Models (high-level)
- **UserAccount:** role, permissions, credential or identity reference, MFA state, status and optional link to a Member.
- **Session and token:** account, expiry and revocation; invitation and recovery tokens are single-use.
- **Member:** name, one contact channel, membership reference and status, adult eligibility with recorder and time, preferred language, and restriction or block state.
- **Tool:** name, category, description, label code, bilingual safety text and its version, lifecycle state (active or retired) and optional photo.
- **LendingRules:** loan period, collection and missed-collection rules, time zone and effective date.
- **Allocation:** the shared record of the periods for which a tool is committed by a reservation or loan, used to enforce no overlaps. Overdue and block states are applied by the same availability service. Backdated records that conflict are held as flagged conflicts.
- **Reservation:** tool, member, period, status, creator and the rules applied.
- **ReservationFlag:** reservation, reason, status, resolution, and warning method, time and recorder.
- **Loan:** tool, borrower, source, linked reservation, check-out time, due date, return time, recorders, event time and entry time.
- **ConditionRecord:** loan, stage (out or in), result including "no issue", note, time and recorder.
- **LoanTextVersion:** type, language, version, content and publication time.
- **Acknowledgement:** person, tool or loan, text version, language, time and capture method.
- **SafetyReport and ToolStatusEvent:** channel, description, status, block, responsible person (Should), release reason and actor.
- **ReminderDelivery:** loan or reservation, type, scheduled time, unique key, provider status and bounce.
- **CorrectionOrDispute:** target record, original and proposed values, reason, outcome and actors.
- **DataRequest, erasure and block ledger:** request type, decision, scope, dates and a minimal subject identifier.
- **RetentionSetting:** record class, period, action and approval reference.
- **AuditEvent:** actor, action, target, time and support grant, with minimal personal data.
- **SupportGrant:** operator, authoriser, reason, start, expiry and revocation.
- **Conditional models:** ImportBatch and TaskTiming (Should); SignedDocument (Could).

Each lending point has its own database (NFR-003).

### 6.2 Data Privacy
- **PII handling:**
  - Stored data is limited to name, one contact channel, membership reference and status, adult eligibility and loan records, plus what accounts, safety and audit require.
  - If a member's one contact channel is not email, they receive no automated reminders and appear in the manual follow-up list. How this works with email-based sign-in and recovery is an open question.
  - No ID number or copy, date of birth, home address or intended health data is collected.
  - Free-text fields warn against health details.
  - There are no optional trackers and no vendor reuse for analytics, marketing or comparisons between points. Pilot measures serve the lending point under its instructions.
  - The proposed roles are the lending point's responsible organisation as controller and the vendor as processor. This depends on who actually makes decisions and needs qualified review.
  - No real member data is entered until the BRD §5 data conditions are cleared. Development and testing use made-up data.
- **Data residency:** EEA hosting is preferred. Every provider and remote access path is recorded, and any transfer outside the EEA needs a verified lawful mechanism.
- **Retention/deletion policies:** These are proposals pending controller approval.

| Record | Proposed treatment |
|--------|--------------------|
| Inactive accounts | 24 months, with notice |
| Cancelled or unused reservations | 3 months |
| Incident-free loans | 12 months in active use, then blocked as required before deletion or true anonymisation |
| Delivery logs | 90 days |
| Security logs | 12 months |
| Damage and injury records | Periods set by review |
| Backups | 30 or 35 days, pending privacy decision |

Periods for acknowledgements, audit events, signed documents and generated exports must also be decided. Erasures and blocks are reapplied after every restore.

## 7. UX/UI Requirements
- **Wireframes:** TBD. The designer prototypes catalogue entry, labels, reservation, check-out with acknowledgement, check-in and safety blocking. Discovery prototype tests need at least 5 volunteers. Camera scanning is tested at that stage even though it is Should, because discovery must test the scanning assumption.
- **Design system:** A small set of accessible mobile web components, with no separate brand system in this release. "Tool Library" is a working title.
- **Layout and interaction:**
  - Phone-first screens with large touch targets and one primary action per step.
  - Typed code entry is always available.
  - Success is shown only after the server confirms the save.
  - Blocked and overdue states use text as well as colour.
- **Content:**
  - "Available" is never paired with wording or icons that suggest safe, inspected or certified.
  - Acknowledgement wording does not read as a waiver.
  - Member views show no other person's identity.
- **Assisted use:** Volunteers can register, reserve and capture acknowledgements for people without email or a smartphone, and the record shows that help was given.
- **Languages:** Spanish and Catalan. Layouts must fit the longer text in either language.
- **Accessibility:** WCAG 2.1 AA, with keyboard, screen reader, zoom and contrast checks on core flows. This alone does not establish legal conformity.

## 8. Release Plan
Dates assume a start on **2026-11-30**, which is not confirmed, and no holiday or gate-delay slack. The build window covers December and January holidays, so the dates are optimistic. A missed gate moves later dates.

| Phase | Features | Target Date | Success Metric |
|-------|----------|-------------|---------------|
| Discovery (no product build) | Tasks T-01 to T-07; prototype and baselines | 2026-11-30 to 2026-12-18 | Discovery gate in BRD §6 met, or a decision to pivot, use an existing option, research more or stop |
| MVP: build, **conditional** | The 42 Must stories | 2026-12-21 to 2027-02-12 (**not shown to be feasible**) | Conflict, safety-block, role-separation, restore, alert and reminder tests pass |
| MVP: pilot entry and pilot, **conditional** | One lending point; tasks T-08 to T-16 | Entry 2027-02-12; pilot 2027-02-15 to 2027-04-09 | Pilot thresholds in §9, including 100 loans or a target revised before launch, and zero double allocations |
| v1.1, **unfunded and conditional** | Agreed Should stories, for example US-024, US-025 and US-037 to US-039; US-070 before expanding to three more points | 2027-04-12 to 2027-05-21 | Expansion conditions in BRD §8 met; each new point meets the data and loan conditions |
| v2.0, not scheduled | Could stories; US-051 and US-052 only if a payer confirms needs and they are re-prioritised; municipal conditions resolved for any municipal offer | Not scheduled | Payer evidence and funded operation |

### Capacity and scope warning
- The plan has one developer and an 8-week build, about 40 weekdays before holidays.
- There are 42 Must stories, which leaves **less than one developer day per story**. Stories are sized to take up to a few days each, and the work also includes testing, deployment and security.
- The product manager's judgement is that **the Must scope will not fit**. This is not a developer estimate.
- Finance's €43,068 estimate covers roughly the canvas's pilot scope, not this one. It already exceeds the €25,000 budget by €18,068.
- The developer must estimate the Must stories before the 2026-12-18 gate. **No build starts** unless the scope fits an agreed schedule and funded budget, or is formally reduced.

### What is cut first
1. **All Should, Could and Won't work (28 stories)** leaves the funded plan first. This does not reduce the 42 Must stories, so it creates no spare capacity if they alone don't fit.
2. **Then extend the schedule with matching funding.**
3. **Or re-scope to a volunteer-only loan register.** This needs a BRD revision and a revised PRD.
   - Remove US-017, US-018, US-020, US-021, US-022, US-023 and US-035, leaving 35 Must stories.
   - Narrow US-019 to walk-in, overdue and blocked-tool conflicts.
   - Narrow US-016 to the loan period.
   - Remove reservation paths from US-029, US-063 and US-065, including US-029 entirely if US-030 covers all check-outs.
   - Keep member access to safety information and acknowledgement, using assisted capture where needed.
   - US-024, US-025 and US-057 would also need removal or revision.
   - This option does not test member reservations. It may still not fit, so it needs its own estimate.
4. **If it still cannot be funded, do not build.**

Safety blocking, acknowledgements, access control, data rights, retention and recovery are not cut to meet a date.

### Conditional promotions
Each of these adds Must work and requires a new estimate. The 60% Must limit must then be checked again.

| Trigger | Stories promoted |
|---------|------------------|
| Manual entry misses the handover time target | US-010, US-011 |
| Discovery shows manual setup would block the pilot | US-012, US-013 |
| Review finds a switching or export duty applies to the pilot | US-060 to US-062 |
| Legal, insurer or customer review requires signed documents in the product | US-049, US-050 |

### Suggested build order
1. Technical foundation, access, languages and audit (E01, US-066).
2. Catalogue and typed codes.
3. Shared availability and conflict enforcement.
4. Loan texts, acknowledgements and handovers.
5. Safety blocking.
6. Reservations.
7. Overdue list and reminders.
8. Records, data rights and retention.
9. Fallback, backups, monitoring and support access.

Backups, monitoring and role-separation tests should start early. The technical design confirms dependencies.

### Release plan tasks (outside the software)
Unnamed owners must be assigned before work starts.

| Task | Description | Owner | Due |
|------|-------------|-------|-----|
| T-01 | Set the project purpose, city to investigate and advice owner; approve discovery spending (Finance allows €6,153, which may not cover the legal work) | Ubay Gonzalez | 2026-11-30 |
| T-02 | Verify the product liability directive text, Spanish transposition and vendor exposure, including any free tier | Privacy and legal adviser | 2026-12-04 |
| T-03 | Run discovery: interview privacy notice; at least 5 lending points, handovers observed at 2 or more, 10 members, 5 volunteers in prototype tests and 3 municipal budget holders; separate cooperative payment test; alternatives comparison; checks on rules, fees, insurance, loan volume, email reach and connectivity; baselines | Product owner | 2026-12-18 |
| T-04 | Run the Discovery gate, including a developer estimate, funding decision, agreed support effort and named owners for liability and data roles | Ubay Gonzalez, product owner, developer | 2026-12-18 |
| T-05 | Document data roles, processing agreement, privacy notice, record of processing, subprocessor list, remote access and transfer check, lawful bases, retention, impact assessment screening, data protection officer decision and breach runbook | Privacy and legal adviser | Drafts 2027-01-08; final before any real data |
| T-06 | Confirm IP assignments or employment terms, developer and designer availability, the brand name check and the contracting entity or interim arrangement; recruit a reserve site | Product owner, adviser | 2026-12-18 |
| T-07 | Raise municipal ENS, accessibility, procurement and tender questions; start no municipal pilot or contract until resolved | Product owner, adviser | Questions by 2026-12-18 |
| T-08 | Review responsibility for injury and damage, loan or hire classification, waivers, product safety, member terms and lending rules (inspection, maintenance, excluded tools, eligibility, recalls, incidents), each with an owner | Adviser, pilot coordinator | 2027-02-12 |
| T-09 | Get written insurance confirmation, including software-related injury and product liability exclusions, and supplier cover or counsel's reasons it is not needed | Insurer or broker, adviser | 2027-02-12 |
| T-10 | Complete the pre-pilot checks on accessibility, Data Act switching, hosting-service duties, consumer and language rules and cookies; test WCAG 2.1 AA | Adviser, designer, developer | 2027-02-12 |
| T-11 | Sign the pilot agreement, name a lead and at least two volunteers, load the catalogue and train volunteers | Product owner, support owner | 2027-02-12 |
| T-12 | Write safety and incident runbooks and the manual route for member fault reports | Pilot coordinator, product owner | 2027-02-12 |
| T-13 | Confirm success thresholds and baselines; document how pilot measures are extracted, checked weekly and reviewed | Product owner, developer | 2027-02-12 |
| T-14 | Write and rehearse the paper fallback, including safety holds and secure destruction of old copies | Product owner, volunteer lead | 2027-02-12 |
| T-15 | Name the support owner, backup technical contact and urgent session contact; record support time from discovery; hand over and test a restore; enable provider MFA and two administrators | Developer, product owner | 2027-02-12 |
| T-16 | Name the second-release funding source and decision date before the pilot; decide in weeks 17–19 | Ubay Gonzalez | Name by 2027-02-12; decide 2027-03-22 to 2027-04-09 |
| T-17 | Document the manual wind-down export and the controller-instructed return or deletion process, needed if US-060 to US-062 are not built | Developer, product owner | 2027-02-12 |
| T-18 | Hold the first post-launch review; follow up on 60-day repeat borrowing and six-month retention | Product owner | 2027-04-09; follow-ups through about 2027-08 |

No real loans or data processing start while the relevant BRD §5 conditions are unmet. Suspend after a serious safety or data incident, a double allocation or a safety-block failure, until it is contained, fixed and retested. The remaining BRD §8 kill criteria also apply and still need owner approval.

## 9. Analytics & Metrics
Metrics come from operational records, a weekly physical check, observation and short surveys. There are no optional trackers. Thresholds are proposals to confirm after baseline research and before the pilot. Report counts with percentages. Where a Should story would automate a measure, use the documented manual method (T-13).

| Metric | Definition | Target | Tracking Method |
|--------|-----------|--------|----------------|
| Loans returned on time (north star) | Per lending point per month, reported with total loans due, on-time percentage and loans still out | Reported; see on-time rate | Loan records |
| Catalogue activation | Share of agreed inventory catalogued and first real loan recorded, within 7 days of onboarding | At least 80%, plus a first loan | Tool and loan records, agreed inventory list |
| Task times | Median times for adding a tool, reserving and handovers, compared with the current method | Meet NFR-013 | Timed observation; US-033 if built |
| Pilot loan volume | Loans completed through the application in 8 weeks | 100, or a target revised before launch | Loan records |
| Loan recording completeness | Physical loans that are recorded | At least 95% | Weekly handover and inventory check |
| Return recording completeness | Physical returns checked in through the application | At least 95% | Weekly check; backdated entries identified |
| Return condition coverage | Returns with a condition result, checked against all physical returns | At least 95% | Condition records and weekly check |
| Reservation share | Loans starting as a member reservation, excluding volunteer-created walk-ins | At least 40% in the final four weeks; also report the whole pilot | Loan source and reservation creator. Report volunteer-assisted reservations separately; whether they count is an open question. |
| On-time return rate | Loans due that are returned on time | At least 80%, and no worse than a comparable baseline | Loan records |
| Double allocations | Conflicting allocations of one tool; report outage-created conflicts separately | Zero | Conflict records, weekly check, incident log |
| Reminder acceptance | Eligible due reminders accepted by the provider; also report timeliness, bounces and borrowers without email | At least 95% | Reminder delivery records |
| Member activation | Newly onboarded members with a full 30-day window who reserve or borrow within it | At least 40% | Member, reservation and loan records |
| Volunteer use | Volunteers with a duty shift who use the application during one by day 1, in days 2–7 and in days 8–30 | At least 80% in each window; "not measurable" if none had a shift | Duty roster and attributable actions |
| Core task coverage | Volunteers who complete the core tasks | At least two | Observation and records |
| Ease ratings | Respondents rating 4 or 5 out of 5: volunteers on ease of use, members on reservation | At least 80% of each group | Short survey |
| Continued use | Volunteer team and coordinator choose the application over the previous method, with concrete reasons | Yes | Pilot exit review |
| Support hours | Hours per lending point | No pilot threshold | Time log from discovery |
| Losses and damage | Losses and damaged returns per 100 loans, using baseline definitions | No pilot threshold; claim no reduction | Records and baseline |
| Repeat borrowing | Second borrowing within 60 days | No pilot threshold | Follow-up after each cohort's window |
| Site retention | Site still using the product at six months | No pilot threshold | Follow-up about August 2027 |
| Paying points | Lending points that pay | No pilot threshold | Business records |

A successful pilot does not validate the subscription business or show that municipalities will pay.

## 10. Open Questions
- [ ] Is the project a commercial software business, a funded civic-tech project or a trial with a spending limit? (Owner)
- [ ] The BRD shows status "Draft" and approvers pending. Has the required gate in `review/tool-library.json` been approved for its current bytes? (Owner)
- [ ] Does the developer's estimate for the 42 Must stories fit a funded schedule? If not, will the owner fund an extension, choose the volunteer-only register or stop? (Owner and developer)
- [ ] Which city will be investigated, and are Spanish and Catalan still the right languages?
- [ ] Who obtains legal and privacy advice, and what do real quotes show given the conflicting cost estimates?
- [ ] Who is controller and processor, and who is liable for injury and damage?
- [ ] What does the product liability check conclude, given the 9 December 2026 date reported by the Legal and Compliance analyses and not yet verified?
- [ ] What are the pilot point's loan period, collection window and missed-collection rule? Can a walk-in take a shorter loan before a reservation?
- [ ] May members without sign-in accounts have records, with volunteer-assisted reservations and acknowledgements? Is assisted acknowledgement legally acceptable?
- [ ] If a member's one contact channel is not email, how do invitation, sign-in and recovery work?
- [ ] Do volunteer-assisted reservations count towards the 40% reservation share? They are not walk-ins, but they don't show member self-service.
- [ ] Which volunteers may release blocked tools and view loan records?
- [ ] Do volunteer accounts also need MFA? NFR-002 requires it only for administrator, vendor and operator accounts.
- [ ] Are the proposed session, sign-in limit, reminder schedule, overdue, support access and load-test values acceptable?
- [ ] What may the fallback copy contain, how often is it refreshed and how are new safety holds handled during an outage?
- [ ] Which retention periods will the controller approve, including those for acknowledgements, audit events and exports? Will backups be kept for 30 or 35 days?
- [ ] What breach notice time can the processor actually meet?
- [ ] Do any conditional promotions apply to scanning, CSV import, data export or signed documents?
- [ ] Is the pilot point's handling of fees and deposits outside the application acceptable, and do fees change the loan or hire classification?
- [ ] Do email reach, desk connectivity and phone cameras support the planned workflows?
- [ ] Can the site produce 100 loans in 8 weeks? If not, what revised target or duration is re-costed?
- [ ] Which providers will be used, and what are their rate limits, costs, locations and exit routes?
- [ ] Will the owner approve the proposed Discovery gate, success thresholds, kill criteria and reservation threshold?
