---
id: US-003
title: Require a second sign-in factor for privileged accounts
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-002]
components: [IdentityAccess, WebClient, Localisation, /api/v1/auth/mfa, /api/v1/auth/session, /api/v1/me, Account, AuthSession, MfaCredential, RateLimitBucket, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-003: Require a second sign-in factor for privileged accounts

**As a** coordinator, **I want** to require a second sign-in factor for privileged accounts, **so that** a stolen password alone cannot expose records.

## Acceptance Criteria
- [ ] Given a coordinator, a vendor support account or any account with `release_block`, `support_owner` or `pilot_metrics`, when only the password has been verified, then the session is partial and can call only `/api/v1/auth/mfa` and sign-out. All other session-protected endpoints are refused.
- [ ] Given a privileged account with no confirmed factor, when the user starts TOTP enrolment and confirms a valid code, then the factor is saved, one-time recovery codes are provided, the session cookie is rotated and the session becomes full.
- [ ] Given an enrolled privileged account, when the user enters a valid, previously unused TOTP code, then the session becomes full and the cookie is rotated.
- [ ] Given a wrong code, a replayed TOTP code or a used recovery code, when it is submitted, then the session stays partial. Repeated attempts are limited.
- [ ] Given an unused recovery code, when it is submitted with the `recovery_code` action, then it grants a full session once and cannot be used again.
- [ ] Given a signed-in account that gains a privileged role or permission, when its next protected request arrives on a session without MFA verification, then access is refused until MFA is completed.

## Technical Notes
- `POST /api/v1/auth/mfa` accepts `enrol_start`, `enrol_confirm`, `verify` and `recovery_code`, using a partial or full session with CSRF protection.
- `MfaCredential` stores the secret with application-level encryption and versioned keys, hashed recovery codes, `confirmed_at` and `last_used_step` to block replay. `AuthSession.mfa_verified_at` marks a full session.
- Enforce in the central `IdentityAccess` policy, using the role and permissions loaded on each request. Hiding controls is not enough.
- Use a maintained TOTP library. Secrets and codes never reach logs or audit detail. The encryption key is a managed secret; losing it makes the data unrecoverable.
- Operator infrastructure access (hosting, SSH, database) also requires MFA, but is separate from application sign-in and not delivered here.

## Tasks
- [ ] Add the `MfaCredential` migration, with encryption through versioned managed keys.
- [ ] Implement the four `/api/v1/auth/mfa` actions, replay blocking, single-use recovery codes, cookie rotation and attempt limits.
- [ ] Enforce partial-session restrictions in the `IdentityAccess` policy and extend the CI role matrix to every route.
- [ ] Build localised enrolment, verification and recovery-code views in `WebClient`, usable on one phone with manual secret entry.
- [ ] Add audit events and tests for replay, reused recovery codes, concurrent submissions and newly granted privileges.
- [ ] Document the MFA reset procedure, with its identity check and audit evidence.

## Open Questions
- MFA reset needs a documented identity check and must be audited, but who performs it, what evidence is needed and how it runs are not defined. The design has no reset endpoint. **Assumption:** this story delivers a documented procedure, not a screen. If it needs a new command, re-estimate.
- **Assumption:** A user who loses both the authenticator and recovery codes, including the only coordinator, uses that reset procedure.
- The number of recovery codes, their regeneration, the TOTP time window and the MFA attempt limit are not set.
- Privacy and security review should confirm the PRD-proposed rule covering every account with release or administrator permissions. Built-in authentication also needs Gate A acceptance and independent review before real data.
