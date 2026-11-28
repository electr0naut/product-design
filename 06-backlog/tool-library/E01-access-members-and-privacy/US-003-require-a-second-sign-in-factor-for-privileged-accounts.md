---
id: US-003
title: Require a second sign-in factor for privileged accounts
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-002, US-007]
components: [IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, OpsToolkit, POST /auth/mfa, DELETE /auth/session, MfaCredential, Account, AuthSession, RateLimitBucket, AuditEvent]
creates: [POST /auth/mfa, MfaCredential, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-003: Require a second sign-in factor for privileged accounts

**As a** coordinator, **I want** to require a second sign-in factor for privileged accounts, **so that** a stolen password alone cannot expose records.

## Acceptance Criteria
- [ ] Given a coordinator, a vendor support account, or any account with `release_block`, `support_owner` or `pilot_metrics`, when they sign in with only a password, then the session is partial and can call only `/auth/mfa` and sign-out. Every other protected request is refused.
- [ ] Given a privileged account with no confirmed factor, when the person enrols a TOTP authenticator and confirms a valid code, then the factor is saved with its secret encrypted, one-time recovery codes are issued and stored only as hashes, the session is rotated and enrolment is audited.
- [ ] Given an enrolled account, when a valid TOTP code or unused recovery code is submitted, then the session gains full access and is rotated. A used recovery code cannot be used again.
- [ ] Given a wrong code, a TOTP code from an already used time step or repeated attempts, when verification is tried, then access is not granted and attempts are limited. A partial session cannot replace an already confirmed factor.
- [ ] Given a signed-in non-privileged account, when it gains a privileged role or permission, then its next protected request requires a verified second factor.
- [ ] Given a person who has lost both authenticator and recovery codes, when a reset is carried out after the documented identity check, then the old factor and recovery codes stop working, the account's sessions are revoked, the reset is audited and enrolment is required again.

## Technical Notes
- Endpoint: `POST /api/v1/auth/mfa` with actions `enrol_start`, `enrol_confirm`, `verify` and `recovery_code`. It accepts a partial or full session and is CSRF protected.
- `MfaCredential.secret_ciphertext` uses application-level encryption with versioned keys. `last_used_step` blocks TOTP replay.
- `AuthSession.mfa_verified_at` marks a verified session. The `IdentityAccess` policy decides on every request, from the current role and permissions, whether it is required.
- Use a maintained TOTP library. Secrets and codes must not appear in logs.
- This is the first story that needs `AuditEvent`. The application role gets only `INSERT` and `SELECT`. A trigger rejects update and delete for every role except the retention role. Detail uses allow-listed keys, with no names or free text. Searching the trail is US-042.
- Operator infrastructure MFA (hosting, SSH, deployment) is separate from this in-app factor and is not delivered here.

## Tasks
- [ ] Add the `AuditEvent` table, append-only grants and trigger, and a write helper that commits in the caller's transaction in `PrimaryDatabase` and `ApiService`.
- [ ] Add the `MfaCredential` migration, secret encryption and recovery-code hashing in `IdentityAccess`.
- [ ] Add `POST /auth/mfa` enrolment, verification and recovery-code actions, with replay protection, `RateLimitBucket` limits and `AuthSession` rotation.
- [ ] Enforce partial-session and privileged-account rules in the `IdentityAccess` policy, and extend the role-matrix tests across routes, including `DELETE /auth/session`.
- [ ] Build accessible, localised enrolment, verification and recovery-code screens in `WebClient` using `Localisation`.
- [ ] Add an audited MFA reset command to `OpsToolkit` that revokes `AuthSession` rows and records evidence of the identity check, with a runbook.

## Open Questions
- Assumption: MFA reset is an `OpsToolkit` command. The design requires a documented identity check and audit but names no endpoint or who may reset. The procedure, including for the only coordinator, needs approval.
- Assumption: as the earliest story that needs it, this one creates `AuditEvent`. Later stories that write audit events must depend on it.
- The number of recovery codes, how they are regenerated and the MFA attempt limits are not set.
- The design does not say whether a privileged session must re-verify during its lifetime, or whether a device can be remembered. Assumption: verification is once per session and no device is remembered.
- A second authorised person must hold recovery access to the encryption keys. That person is not yet named.
