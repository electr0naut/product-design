---
id: US-001
title: Invite people to individual accounts with a role
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-007]
components: [IdentityAccess, MemberPrivacy, WebClient, JobRunner, EmailGateway, OpsToolkit, Localisation, /api/v1/invitations, /api/v1/auth/invitations/accept, Account, AuthToken, PrivacyNoticeRecord, AuditEvent, Job]
priority: Must
estimate: XL
status: Draft
---

# US-001: Invite people to individual accounts with a role

**As a** coordinator, **I want** to invite people to individual accounts with a role, **so that** each person gets only the access their work needs.

## Acceptance Criteria
- [ ] Given an authorised coordinator, when they invite a new person with a sign-in identifier, email address and role (`member`, `volunteer`, `coordinator` or `vendor_support`), then an `invited` account is created, an invitation email is queued and an audit event is saved in the same transaction.
- [ ] Given a valid invitation, when the invitee opens it, reads the current privacy notice and sets a password of 12–128 characters that passes the common-password check, then the account becomes `active`, the token is marked used and a `PrivacyNoticeRecord` stores the notice version, language, method and time. No notice consent checkbox is shown.
- [ ] Given an invitation token that is expired (after 7 days), already used, revoked or invalid, when someone tries to accept it, then no password or account change is saved and the person is told how to get a new invitation.
- [ ] Given someone who is not an authorised coordinator, including an unauthenticated visitor, when they call the invitation endpoint, then the server refuses with 401 or 403 and creates nothing. No public self-registration route exists.
- [ ] Given an invitation email that fails or is retried, when a new token is issued by a retry or a coordinator's reissue, then earlier unused tokens are revoked, no second account is created and only the new token works.
- [ ] Given a new installation with a published privacy notice and no coordinator, when an operator runs the first-coordinator command, then an invitation is issued for a coordinator account without setting a password on that person's behalf.

## Technical Notes
- `POST /api/v1/invitations` (coordinator) takes `InvitationCreate`. `POST /api/v1/auth/invitations/accept` (single-use token) takes `InvitationAccept`: `token`, `password`, `notice_version_id` and `language`.
- `IdentityAccess` owns `Account` and `AuthToken`. Use one deny-by-default policy module and store roles separately from explicit permissions. Normalise `sign_in_identifier`, keep it unique and keep it separate from the delivery email.
- Hash passwords with Argon2id through a maintained library. Store only token hashes.
- The `Job` holds record references only. The worker creates the token at send time. The link carries it in the URL fragment. Disable provider click and open tracking.
- The account change, `AuditEvent` and `Job` commit together. `AuditEvent` is append-only for the application role and holds no names or free text.
- Send through `EmailGateway.send(message, idempotency_key)` using the common timeout and backoff policy. No email vendor is selected. Use synthetic data outside production.
- The invitation page links to the notice, which must be read before sign-in setup.
- Real sessions come from US-002 and MFA enforcement from US-003. Until then, test coordinator routes with a test-only principal that cannot be enabled in production.
- US-005 creates `Member`, adds the foreign keys to it and delivers invitation linking through `member_id`.

## Tasks
- [ ] Add `Account`, `AuthToken` and append-only `AuditEvent` migrations, with constraints, database grants and the audit-writing interface.
- [ ] Build the deny-by-default role policy in `IdentityAccess`, with a role-matrix test harness that every later route joins.
- [ ] Add the `Job` table and the minimum `JobRunner` claim, lease, retry and dead-job handling.
- [ ] Add the `EmailGateway` send adapter (with a synthetic test adapter) and the localised invitation message, creating and revoking tokens at send time.
- [ ] Implement `POST /api/v1/invitations`, including reissue, and the coordinator invitation screen in `WebClient`.
- [ ] Implement `POST /api/v1/auth/invitations/accept` and the notice-then-password screen, recording the `PrivacyNoticeRecord`.
- [ ] Add the first-coordinator command to `OpsToolkit`, with regression tests for expiry, reuse, reissue, role refusal and email retry.

## Open Questions
- **Split needed (XL):** Split into (a) accounts, role policy and audit foundation; (b) job runner and invitation email delivery; and (c) invitation, acceptance and first-coordinator flows. The owner would need to add story IDs to the PRD story map. This expansion keeps one story.
- **Assumption:** The technical design records that it found no PRD approval in `review/tool-library.json` on 2026-11-28. The owner should confirm the review gate before implementation. This story records no approval.
- **Assumption:** Calling `POST /api/v1/invitations` again for a still-`invited` account reissues the invitation. The design defines no reissue endpoint. An identifier belonging to an active account returns 409. Reinviting a removed account is not settled.
- **Assumption:** Accepting an invitation does not sign the person in. They then sign in through US-002.
- **Assumption:** A `member` invitation links to a `Member` record created through US-005, so it is usable for members only after US-005. The design makes `member_id` optional and does not say who creates the record otherwise. Confirm how this works with notice provision at both steps, and when staff accounts get a member record for borrowing.
- Collecting a staff email before the invitee has read the notice needs privacy review.
- The email provider is not selected. It must support send idempotency or lookup by caller-supplied reference.
- This story creates only the `vendor_support` role. Its access requires a time-limited grant under US-055.
