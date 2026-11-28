---
id: US-003
title: Require a second sign-in factor for privileged accounts
epic: E01
traces_to: [BR-001, NFR-002, NFR-004]
depends_on: [US-002]
components: [Identity Module, API Application, Web Client, Localisation Module, PostgreSQL Database, /api/auth/mfa, /api/auth/session, UserAccount, Session]
creates: [/api/auth/mfa]
priority: Must
estimate: L
status: Draft
---

# US-003: Require a second sign-in factor for privileged accounts

**As a** lending-point administrator, **I want** my account to require a second sign-in factor, **so that** a stolen password is not enough to gain privileged access.

## Acceptance Criteria
- [ ] Given an administrator or operator account with no second factor, when its owner signs in, then they get a partial session that allows only second-factor actions, sign-out and session status until they confirm enrolment with a valid code
- [ ] Given an enrolled privileged account, when its owner enters the correct password and then a valid current code, then the session is rotated and marked as MFA-verified
- [ ] Given a partial session, when it calls any other protected endpoint, including one open to volunteers, then the server refuses it
- [ ] Given a wrong, expired or already used TOTP code, when it is submitted, then the session stays partial and no privileged access is granted
- [ ] Given an enrolled owner who cannot produce a TOTP code, when they use an unused recovery code, then the session is verified and that code cannot be used again
- [ ] Given an enrolled account that completes password recovery, when its owner next signs in, then the second factor is still required

## Technical Notes
- **Endpoint:** `/api/auth/mfa` (POST with `enrol_start`, `enrol_confirm`, `verify` or `recovery_code`; partial or full session, with CSRF token).
- **Entities:** `UserAccount` (`mfa_secret_encrypted`, `mfa_last_counter`, `mfa_recovery_hashes`) and `Session` (`mfa_verified`).
- MFA uses TOTP with replay protection and one-time recovery codes. Store only hashes of recovery codes.
- Encrypt TOTP secrets with an application key, in addition to storage encryption. The key comes from the installation's runtime secret files.
- The server enforces MFA for every administrator session, including on volunteer endpoints. Provide one reusable "administrator with MFA" check for later endpoints.
- Keep secrets and codes out of logs and error reports.
- Provider-account MFA for the vendor and operator is release task T-15, not part of this story. The application's support access is US-069.

## Tasks
- [ ] Add TOTP secret encryption, code verification with replay protection and hashed one-time recovery codes to the Identity Module and `UserAccount`
- [ ] Add `/api/auth/mfa` for enrolment, verification and recovery codes, with session rotation and attempt limits
- [ ] Add partial-session restrictions and the reusable administrator-with-MFA check to the API Application and Identity Module
- [ ] Extend `/api/auth/session` to report whether enrolment or verification is needed
- [ ] Add mobile enrolment, recovery-code and verification screens to the Web Client in Spanish and Catalan
- [ ] Add tests for partial-session access, replayed codes, reused recovery codes, password recovery and encrypted secret storage

## Open Questions
- Do volunteer accounts, especially those with extra permissions, need MFA? **Assumption:** it is mandatory only for administrator and operator accounts, and this story builds no volunteer enrolment. The design says it supports volunteer MFA, so the owner must settle this.
- **Assumption:** failed second-factor attempts use the same proposed limit as sign-in: a 15-minute delay after five failures.
- The number of recovery codes, how they are replaced and how a person changes their authenticator are not set.
- If the last administrator loses every factor, the design requires a logged operator procedure with independent identity verification. The steps, the tooling and the story or task that owns them are not set.
- **Assumption:** auditing of enrolment and recovery-code use is not required by this story's traces. The Audit Module arrives in US-001. Confirm whether these events must be audited.
