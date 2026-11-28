---
id: US-005
title: Create and update a minimal member record with adult eligibility
epic: E01
traces_to: [BR-002, NFR-006]
depends_on: [US-001, US-002, US-006]
components: [Member Module, Identity Module, Loan Text Module, API Application, Web Client, Localisation Module, PostgreSQL Database, /api/members, /api/members/{id}, /api/auth/invitations, /api/privacy-notice, Member, UserAccount, IdempotencyKey]
creates: [Member Module, Member, /api/members, /api/members/{id}]
priority: Must
estimate: L
status: Draft
---

# US-005: Create and update a minimal member record with adult eligibility

**As a** volunteer, **I want** to create and update a minimal member record with adult eligibility and no date of birth, **so that** only eligible adults can borrow.

## Acceptance Criteria
- [ ] Given a volunteer with a person who may have no email or smartphone, when they show or read the privacy notice and save the required fields, then a member record is created without needing a sign-in account
- [ ] Given a volunteer records or changes the adult eligibility result, when it is saved, then the record stores the result, who recorded it and when, and no form, API or table accepts a date of birth, ID number or document, or home address
- [ ] Given a request with an extra field such as a date of birth, or with a missing required value, when it is submitted, then it is rejected, the invalid fields are identified, the entered form data is kept and nothing is saved
- [ ] Given two volunteers edit the same record, when the second saves with an old version, then they get `409 stale_version` and the first change is kept
- [ ] Given a member-role or signed-out user, when they search, create, view or update member records, then the server refuses it and returns no member data
- [ ] Given an administrator invites someone who already has a member record, when the invitation names that record, then the new account is linked to it, and a record already linked to another account is refused

## Technical Notes
- **Endpoints:** `/api/members` (GET with `q` and cursor, POST with CSRF token and `Idempotency-Key`) and `/api/members/{id}` (GET, PATCH with `version`). Both are for volunteers and administrators. `/api/auth/invitations` gains the optional `member_id`.
- **Entities:** `Member` (name, contact type and value, membership reference and status, `adult_eligible` with recorder and time, preferred language, `privacy_state`, `last_activity_at`, version) and `UserAccount.member_id` (unique, optional).
- Command schemas forbid extra fields. `membership_ref` is unique.
- Apply `privacy_state` through shared query functions in the Member Module from the start. Data-request actions that change it belong to E08.
- Search queries can contain names, so logs and error reports must exclude query strings and bodies.
- Member responses never include another person's identity. Personal responses use `Cache-Control: no-store`.
- A record with `adult_eligible` false can be saved. Reservation and check-out stories must refuse borrowing for it.

## Tasks
- [ ] Add the `Member` migration with its constraints, and add `UserAccount.member_id` with its unique foreign key
- [ ] Add Member Module services and command schemas with allow-listed fields, eligibility recorder and time, and shared privacy-state queries
- [ ] Add `/api/members` search and creation with pagination and `IdempotencyKey` handling
- [ ] Add `/api/members/{id}` viewing and updates with version checks
- [ ] Extend `/api/auth/invitations` and the Identity Module to link an account to a `Member`
- [ ] Add phone-first search, create and edit screens to the Web Client in Spanish and Catalan, with the privacy notice from `/api/privacy-notice` and a warning against health details on any free-text field
- [ ] Add tests for extra-field rejection, role access, stale edits, retries, privacy states, account linking and personal data in logs

## Open Questions
- **Assumption:** every volunteer counts as an "authorised volunteer" for viewing and updating member records. The permission list has no separate member-record permission.
- **Assumption:** invitation is the only way to link an account to a member record. The design gives no way to link an account that was accepted before its record existed.
- **Assumption:** an eligibility change replaces the stored result, recorder and time. Neither source requires eligibility history or an audit event, and NFR-005 is not traced here.
- How the volunteer checks that someone is an adult, without storing a document or date of birth, must come from the pilot's rules.
- The membership reference format, who assigns it and whether it can be corrected are not set. The update schema omits it.
- **Assumption:** a contact value is required unless the contact type is `none`. The schema does not say.
- **Assumption:** assisted collection needs no stored record that the notice was shown or read.
- When a member loses eligibility, future reservations must be flagged. Reservations do not exist yet, so an E03 story must extend the Member Module update and own this test.
- May members without accounts have records? The PRD's reading of BR-001 needs owner confirmation. A non-email contact gets no automated reminders.
- No real member data may be entered until the BRD §5 data conditions are cleared.
