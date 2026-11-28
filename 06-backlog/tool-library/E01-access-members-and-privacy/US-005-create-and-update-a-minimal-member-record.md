---
id: US-005
title: Create and update a minimal member record
epic: E01
traces_to: [BR-006, BR-008, NFR-010]
depends_on: [US-001, US-007]
components: [MemberPrivacy, IdentityAccess, WebClient, Localisation, /api/v1/members, /api/v1/members/{id}, /api/v1/invitations, Member, PrivacyNoticeRecord, Account, AuditEvent, IdempotencyRecord]
priority: Must
estimate: L
status: Draft
---

# US-005: Create and update a minimal member record

**As a** volunteer, **I want** to create and update a member record with minimal data, including for someone without email or a suitable phone, **so that** they can borrow.

## Acceptance Criteria
- [ ] Given a person who has been shown, read or handed the current privacy notice, when a volunteer records the notice version and method and saves their name, preferred language and contact type, then the `Member` and its `PrivacyNoticeRecord` are created together, with no account required.
- [ ] Given a person with no email or suitable phone, when the volunteer selects `in_person` with no contact value (or `phone` for someone with a phone but no email), then the record saves and the screen states that they will receive no automatic email and need manual follow-up.
- [ ] Given a create request with no notice version or method, or with an unlisted field such as date of birth, home address, ID number or health data, when it is submitted, then it returns 400, nothing is saved and the form keeps the entered data.
- [ ] Given an existing member, when a volunteer searches for them and updates allowed details with the current `version`, then the change is saved and audited without names or contact values in the audit detail. A stale version returns 409 and overwrites nothing.
- [ ] Given a save whose response is lost, when the same create request is retried with the same idempotency key, then only one member and one notice record exist.
- [ ] Given a member account or an unauthenticated visitor, when they call the staff member endpoints, then access is refused and no member data is returned.

## Technical Notes
- `GET` and `POST /api/v1/members` and `GET` and `PATCH /api/v1/members/{id}`, for volunteers and coordinators, using `MemberCreate` and `MemberPatch`.
- Create fields: `name`, `contact_type` (`email`, `phone`, `in_person`), nullable `contact_value`, optional `membership_ref`, `preferred_language`, `notice_version_id` and `notice_method` (`shown`, `read_aloud`, `paper`). Reject extra fields.
- `Member` is `Versioned`. `name` is nullable in the database only to allow later anonymisation. New records default to `adult_eligible = false`; setting eligibility belongs to US-006.
- This story creates `Member`, adds the foreign keys from `Account.member_id` (unique) and `PrivacyNoticeRecord.member_id`, and enables `member_id` linking in `POST /api/v1/invitations`.
- Search is cursor-paginated (default 25, maximum 100). Show only data needed for the desk task. Responses use `Cache-Control: no-store`. Keep search terms and request bodies out of logs.
- Member data is never stored persistently on the device. Real data waits for Gate B.

## Tasks
- [ ] Add the `Member` migration and its foreign keys to `Account` and `PrivacyNoticeRecord`.
- [ ] Implement member create, search and read in `MemberPrivacy`, with atomic notice recording and role-filtered responses.
- [ ] Add idempotent handling to member creation using `IdempotencyRecord`.
- [ ] Implement `PATCH /api/v1/members/{id}` for details, with version checks, contact validation and audit events.
- [ ] Add validated `member_id` linking to `POST /api/v1/invitations`, refusing a missing or already linked member.
- [ ] Build mobile desk views in `WebClient` for notice, create, search and edit, including the no-email warning and error-preserving forms.
- [ ] Add tests for extra fields, missing notice, retries, version conflicts, role refusal and log scrubbing.

## Open Questions
- **Assumption:** `POST /api/v1/members` accepts an `Idempotency-Key`, kept for 72 hours, to meet the PRD no-duplicate retry rule. The design's API does not list one for this endpoint and needs updating.
- **Assumption:** `email` and `phone` require a validated `contact_value`, and `in_person` requires none.
- The PRD allows "membership reference or status", but the design has only `membership_ref`. Confirm whether a status is needed.
- Duplicate-person detection, which fields volunteers can search and which member fields volunteers may see are not defined.
- How shared email or phone contacts are identified needs a Discovery decision.
- The design does not say how an invited account's email relates to the member's contact value, or whether changing one changes the other.
- The controller must confirm that each collected field is needed, and set retention, before Gate B. A member import is out of scope.
