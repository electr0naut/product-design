---
id: US-055
title: Grant time-limited, logged support access
epic: E08
traces_to: [BR-006, BR-023, NFR-002]
depends_on: [US-001, US-002, US-003, US-004, US-005, US-007, US-008, US-025, US-039, US-042]
components: [IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, GET /support-grants, POST /support-grants, "DELETE /support-grants/{id}", GET /tools, "GET /tools/{id}", GET /members, "GET /members/{id}", GET /loans, "GET /members/{id}/history", "GET /tools/{id}/history", GET /audit-events, SupportGrant, Account, AuthSession, MfaCredential, AuditEvent]
creates: [GET /support-grants, POST /support-grants, "DELETE /support-grants/{id}", SupportGrant]
priority: Must
estimate: L
status: Draft
---

# US-055: Grant time-limited, logged support access

**As a** coordinator, **I want** to grant time-limited, logged support access, **so that** vendor help does not give standing access to our data.

## Acceptance Criteria
- [ ] Given an active vendor support account, when a coordinator grants access with named scopes, a reason and an expiry no more than 72 hours ahead, then the grant and its creator are saved and audited. A request with a past or longer expiry, no reason, an unknown scope or a target that is not a vendor support account is refused.
- [ ] Given an active grant and a vendor support session verified with a second factor, when they call a GET endpoint covered by its scopes, then they get read-only data. The access updates the last accessed time and creates an audit event with the actor, endpoint action, record reference and time.
- [ ] Given no active grant, or a grant that has expired or been revoked, when vendor support calls any lending-point data endpoint, then access is refused on the next request, even in an existing session, without waiting for a scheduled job.
- [ ] Given an active grant, when vendor support tries any write, an endpoint outside the granted scopes or a document, export or download endpoint, then it is refused. No scope can allow these.
- [ ] Given a coordinator, when they view grants, then they see each grant's account, scopes, reason, expiry, status and last access. They can revoke an active grant at once, and the revocation is audited.
- [ ] Given a non-coordinator, including vendor support, when they try to create, list or revoke grants, then the request is refused.

## Technical Notes
- `IdentityAccess` introduces `SupportGrant` and `GET` and `POST /support-grants` and `DELETE /support-grants/{id}` (all coordinator only, with CSRF protection on writes).
- Scopes are `tools`, `members`, `loans`, `history` and `audit`. The deny-by-default policy module in `ApiService` checks `Account` role and status, MFA on `AuthSession` (`MfaCredential`) and the grant on every request.
- Candidate GET routes come from the catalogue, member, loan, history and audit endpoints listed in the components.
- Vendor accounts need no member record. Removing the account (US-004) ends its sessions and so its access.
- `AuditEvent` stores references only. `WebClient` and `Localisation` provide the coordinator screen.
- Operator infrastructure access (deployment, backups and restores) is separate and is not controlled by these grants (see US-051).

## Tasks
- [ ] Add the `SupportGrant` migration and `IdentityAccess` service, with expiry, scope and account validation.
- [ ] Add the three support grant endpoints in `ApiService`, with coordinator checks, CSRF and audit.
- [ ] Define one deny-by-default map from each scope to its GET routes and enforce it with MFA, expiry and revocation checks on every request.
- [ ] Audit each vendor support access and update `last_accessed_at`.
- [ ] Add the localised grant list, create and revoke screen in `WebClient`, showing the scopes, expiry and last access.
- [ ] Extend the route and role matrix tests to cover every endpoint without a grant, with each scope, after expiry and revocation, and for writes, documents, exports and downloads.

## Open Questions
- The design names the scopes but not their routes. Assumption: `tools` covers `GET /tools` and `GET /tools/{id}`; `members` covers `GET /members` and `GET /members/{id}`; `loans` covers `GET /loans`; `history` covers both history endpoints; `audit` covers `GET /audit-events`. All other data routes, including photos, are denied. The controller and privacy review must confirm this.
- Assumption: `history` shows borrower identities only if the `members` scope is also granted. The design limits identity by role but does not define this for vendor support.
- Assumption: public endpoints and the vendor user's own sign-in, MFA, `/me` and sign-out routes work without a grant.
- The design does not say how refused access attempts are logged. Assumption: refused attempts by vendor accounts are audited with minimal detail, and the audit trail records access attempts rather than the data viewed.
- Assumption: a grant cannot be extended. The coordinator creates a new one.
- It is undecided whether the data processing agreement needs further approval or notice before a grant (Gate B).
- The proposed role table says vendor support has no access to roles, corrections, data rights, exports or audit "by default", while the design allows an `audit` scope. This design choice is followed here and needs confirmation.
