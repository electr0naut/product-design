---
id: US-001
title: Invite people to individual accounts with a role
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-002, US-003, US-005, US-007]
components: [IdentityAccess, ApiService, WebClient, Localisation, MemberPrivacy, OpsToolkit, JobRunner, EmailGateway, POST /invitations, POST /auth/invitations/accept, GET /privacy-notices/current, Account, AuthToken, RateLimitBucket, Job, Member, PrivacyNoticeRecord, TextVersion, AuditEvent]
creates: [POST /invitations, POST /auth/invitations/accept]
priority: Must
estimate: L
status: Draft
---

# US-001: Invite people to individual accounts with a role

**As a** coordinator, **I want** to invite people to individual accounts with a role, **so that** each person gets only the access their work needs.

## Acceptance Criteria
- [ ] Given a coordinator with a verified second factor, when they invite a person with a sign-in identifier, email and role (`member`, `volunteer`, `coordinator` or `vendor_support`), then an `invited` account and an email job are saved with an audit event, and the email carries a single-use link that expires after 7 days.
- [ ] Given a valid invitation, when the invitee is shown the current privacy notice and sets a password that meets the password rules, then the account becomes `active`, the token is marked used, and the notice version, language, method and time are recorded. Setting up sign-in never requires consent to the notice, or accepts terms or a waiver together with it.
- [ ] Given a used, expired, replaced or unknown token, when someone tries to accept it, then the request is refused and no password or account state changes.
- [ ] Given an invited account whose link expired or never arrived, when a coordinator reissues the invitation, then a new link is sent, earlier unused links stop working and no second account is created.
- [ ] Given a signed-in volunteer or member, or a coordinator without a verified second factor, when they call `POST /invitations`, then it is refused and nothing is saved or sent. A sign-in identifier already used by another person's account is refused with 409.
- [ ] Given a new installation with a published privacy notice and no coordinator, when the operator runs the first-coordinator command, then an invitation is issued without any shared or preset password.

## Technical Notes
- Endpoints: `POST /invitations` (coordinator, CSRF protected) and `POST /auth/invitations/accept` (single-use token), both under `/api/v1`. The invitation page reads `GET /privacy-notices/current`.
- `InvitationCreate` takes `sign_in_identifier`, `email`, `role` and an optional `member_id`. `InvitationAccept` takes `token`, `password`, `notice_version_id` and `language`.
- `Account.member_id` links a member, or a staff member who also borrows, to one `Member`. Assisted members need no account, and `vendor_support` accounts have no member.
- The `Job` holds record references only. `JobRunner` creates the token when it sends, and stores only its hash in `AuthToken`. A retry issues a new token and revokes the previous one.
- The token goes in the URL fragment. Provider click and open tracking are disabled. Tokens must not appear in logs.
- Passwords use Argon2id, a 12-character minimum (128 maximum) and a common-password check, reusing the password service from US-002.
- Acceptance writes a `PrivacyNoticeRecord` against the account and, where linked, the member.
- A `vendor_support` account has no access without a support grant (US-055).
- Account changes, jobs and `AuditEvent` rows commit in one transaction. Audit detail holds no names or email addresses.

## Tasks
- [ ] Add `POST /invitations` in `IdentityAccess` and `ApiService`: coordinator-only policy, validation, optional `Member` link, invited `Account`, `AuditEvent` and `Job`.
- [ ] Add the invitation email handler to `JobRunner` and `EmailGateway`: token creation at send time in `AuthToken`, reissue and revocation, and Spanish and Catalan templates in `Localisation`.
- [ ] Add `POST /auth/invitations/accept` with token checks, attempt limits through `RateLimitBucket`, password setup and the `PrivacyNoticeRecord` write through `MemberPrivacy`.
- [ ] Build the coordinator invite and reissue screen in `WebClient`, keeping entered data after errors and showing a saved or not-saved result.
- [ ] Build the invitation acceptance page in `WebClient`: notice from `GET /privacy-notices/current` before password setup, usable on a phone.
- [ ] Add the first-coordinator command to `OpsToolkit`, using the same `IdentityAccess` invitation service.
- [ ] Add `IdentityAccess` role-matrix, token expiry and reuse, retry and log-scrubbing tests.

## Open Questions
- Assumption: reissue is a repeated `POST /invitations` for the same person while the account is still `invited`. The design defines no separate reissue endpoint or how the request identifies a reissue.
- Assumption: acceptance records the notice method as `shown`. `InvitationAccept` has no method field, and the design does not list the method values for self-service.
- Staff invitations collect an email address before the invitee has read the notice. The design says this needs privacy review before real data.
- Assumption: a `member` invitation requires an existing `member_id`, so the account can borrow. The schema makes the field optional and no endpoint is defined for linking a member later.
- Shared email or phone needs a Discovery decision. Delivery emails need not be unique, but sign-in identifiers must be. The format of the identifier is not settled.
- How is someone with a removed account invited again? Assumption: this story does not reactivate removed accounts.
- `POST /invitations` has no idempotency key. Assumption: the unique sign-in identifier prevents duplicate accounts, and a retry is handled as a reissue.
- No email provider is selected. Assumption: development and tests use a test adapter, and a provider must be chosen before real invitations are sent.
