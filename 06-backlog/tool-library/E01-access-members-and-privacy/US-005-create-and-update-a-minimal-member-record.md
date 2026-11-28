---
id: US-005
title: Create and update a minimal member record
epic: E01
traces_to: [BR-006, BR-008, NFR-010]
depends_on: [US-002, US-003, US-007]
components: [MemberPrivacy, IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, GET /members, POST /members, GET /members/{id}, PATCH /members/{id}, Member, PrivacyNoticeRecord, TextVersion, Account, AuditEvent]
creates: [GET /members, POST /members, GET /members/{id}, PATCH /members/{id}, Member, PrivacyNoticeRecord]
priority: Must
estimate: M
status: Draft
---

# US-005: Create and update a minimal member record

**As a** volunteer, **I want** to create and update a member record with minimal data, including for someone without email or a suitable phone, **so that** they can borrow.

## Acceptance Criteria
- [ ] Given the volunteer has first shown or read the current privacy notice to the person, or given it on paper, when they save a name, contact type, preferred language, any membership reference, the notice version and the method, then the member and notice record are saved together with the recorder and time. The member is not yet marked adult-eligible.
- [ ] Given a person without email or a suitable phone, when the volunteer creates an `in_person` record with no contact value, then it saves without any sign-in account, and staff see that no automatic email will be sent and follow-up must use the recorded channel.
- [ ] Given a missing notice version or method, or a version that is not the current published privacy notice, when creation is attempted, then nothing is saved. The form keeps the entered data and shows that it was not saved.
- [ ] Given a request with any other field, such as date of birth, ID number, home address or health data, when it is submitted, then it is rejected with 400 and none of that data is stored or logged.
- [ ] Given an existing member, when a volunteer or coordinator finds them and saves a change with the current `version`, then the record updates and the change is audited. A stale `version` returns 409 without overwriting the other change.
- [ ] Given a signed-in member or an unauthenticated visitor, when they call any `/members` endpoint, then access is refused and no member data is returned.

## Technical Notes
- Endpoints under `/api/v1`: `GET` and `POST /members`, and `GET` and `PATCH /members/{id}`, for volunteers and coordinators. Writes are CSRF protected. Lists use cursor pagination (default 25, maximum 100).
- `Member` fields written here: `name`, `contact_type` (`email`, `phone`, `in_person`), `contact_value`, `membership_ref` and `preferred_language` (`es`, `ca`).
- Create the full `Member` table from the design. Eligibility defaults to false. `name` and contact fields are nullable only where needed for anonymisation and optional contact. Restriction behaviour belongs to E07.
- This migration also adds the `Member` foreign keys from `Account.member_id` and `PrivacyNoticeRecord.member_id`.
- Input models forbid extra fields. `PrivacyNoticeRecord.method` here is `shown`, `read_aloud` or `paper`.
- `AuditEvent` detail holds record references and allow-listed keys, never names or contact values. Member responses use `Cache-Control: no-store`, and member data is not stored persistently on the device.
- Use synthetic data only until Gate B.

## Tasks
- [ ] Add `Member` and `PrivacyNoticeRecord` migrations, constraints and foreign keys in `PrimaryDatabase`, including the `Account` link.
- [ ] Add `POST /members` in `MemberPrivacy` and `ApiService`, validating the current `TextVersion` and committing member, notice record and `AuditEvent` together.
- [ ] Add `GET /members` search and `GET` and `PATCH /members/{id}` with version checks, pagination and `IdentityAccess` policy.
- [ ] Build the assisted create flow in `WebClient`: notice first, method recorded, minimal fields, no-email limit and saved or not-saved result, with `Localisation` text.
- [ ] Build member search and edit screens in `WebClient`, showing only the data the desk task needs.
- [ ] Add `MemberPrivacy` tests for extra-field rejection, role matrix, stale versions, atomic rollback and log scrubbing.

## Open Questions
- `POST /members` has no idempotency key, but the PRD says a retry must not create a duplicate. Assumption: `WebClient` prevents double submission and, after an unknown result, the volunteer searches before retrying. This does not fully prevent duplicates; the Engineering Lead should decide whether to add a key.
- Assumption: `email` and `phone` require a matching contact value, and `in_person` needs none. The schema allows a null value for every type.
- Duplicate-member rules and which fields `GET /members` searches are not defined. Assumption: search covers name and membership reference.
- Who may borrow with a shared email or phone is a Discovery decision. Assumption: contact values need not be unique.
- The collected fields are proposals subject to Gate A data requirements. The lawful basis and the way notice is recorded for assisted members need qualified review.
- A member import is not specified and is not part of this story.
