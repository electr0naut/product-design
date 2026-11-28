---
id: US-055
title: Grant time-limited, logged support access
epic: E08
traces_to: [BR-006, BR-023, NFR-002]
depends_on: [US-001, US-002, US-003, US-005, US-016, US-025, US-039, US-042]
components: [IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, EG-Support, "GET /support-grants", "POST /support-grants", "DELETE /support-grants/{id}", Account, AuthSession, MfaCredential, SupportGrant, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-055: Grant time-limited, logged support access

**As a** coordinator, **I want** to grant time-limited, logged support access, **so that** vendor help does not give standing access to our data.

## Acceptance Criteria
- [ ] Given an active `vendor_support` account, when a coordinator grants it chosen scopes with a reason and an expiry at most 72 hours ahead, then the grant is saved and audited. A past or longer expiry, missing reason, unknown scope or other account role is refused.
- [ ] Given a vendor support user with multi-factor authentication and an active grant, when they call a GET endpoint in a granted scope, then they get read-only access, `last_accessed_at` is updated and the access is audited.
- [ ] Given a vendor support user with no grant, an expired or revoked grant or only a partial session, when they request customer data, then access is refused on that request, even if the session started earlier.
- [ ] Given an active grant, when vendor support tries a write, an endpoint outside the scopes, or any document, export or download endpoint, then it is refused and no data changes or is returned.
- [ ] Given existing grants, when a coordinator lists or revokes them, then they see account, scopes, reason, expiry and last access, and revocation takes effect on the next request and is audited. Non-coordinators cannot create, list or revoke grants.
- [ ] Given that the access audit event cannot be saved, when vendor support requests customer data, then no data is returned.

## Technical Notes
- `IdentityAccess` owns `SupportGrant` and enforces it through the deny-by-default policy module. Role, status and grant are checked on every request.
- Endpoints are `GET` and `POST /support-grants` and `DELETE /support-grants/{id}` (`EG-Support`). Cookie writes need CSRF protection.
- Scopes are `tools`, `members`, `loans`, `history` and `audit`. Responses are role-filtered.
- MFA is required for `vendor_support` (US-003). Audit search comes from US-042.
- Operator infrastructure access is separate: individual accounts with MFA, SSH keys and access logs. It is not controlled by `SupportGrant`.

## Tasks
- [ ] Add the `SupportGrant` model and the grant, list and revoke endpoints in `IdentityAccess`, with validation and audit.
- [ ] Add scope-to-endpoint rules to the policy module with read-only enforcement, per-request expiry checks, access audit and `last_accessed_at`.
- [ ] Add role-matrix tests in CI for every route, including MFA, expiry, revocation, excluded endpoints and audit failure.
- [ ] Add the coordinator grant view in `WebClient` in `es` and `ca`, showing times in the lending point's time zone.
- [ ] Document the support access steps, keeping them separate from logged operator infrastructure access.

## Open Questions
- The design does not map scopes to GET endpoints or response fields. Assumption: only explicitly listed routes are allowed. The controller and privacy review must approve the map, including whether `history` or `loans` reveals member identity without the `members` scope. Fallback list, data request, dispute and acknowledgement routes stay closed unless explicitly mapped.
- The OpenAPI `x-roles` entries do not include `vendor_support`. The specification needs updating once the map is agreed.
- Assumption: refused vendor support requests are also logged. The design requires every access to be audited but does not settle refusals.
- How does a vendor support person ask for access, and how is their identity checked? Assumption: this is handled through the manual support channel.
- Assumption: removing the account's access also ends the usefulness of all its grants, and restoring an account does not revive them without a new grant.
- Restoring a backup could bring back a revoked grant. The recovery ledger has no grant action; see US-053.
- Operator access to production data goes beyond in-app grants. The processing agreement and privacy review must settle its conditions and the controller's visibility of its logs.
