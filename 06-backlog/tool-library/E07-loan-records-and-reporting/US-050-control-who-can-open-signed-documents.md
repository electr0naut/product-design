---
id: US-050
title: Control who can open signed documents
epic: E07
traces_to: [BR-024, NFR-002, NFR-005]
depends_on: [US-001, US-003, US-004, US-049]
components: [Web Client, API Application, Media Module, Identity Module, Audit Module, Localisation Module, /api/documents, "/api/users/{id}/access", SignedDocument, UserAccount, AuditEvent]
creates: []
priority: Could
estimate: M
status: Draft
---

# US-050: Control who can open signed documents

**As a** lending-point administrator, **I want** to control who can open signed documents, **so that** access to them stays restricted.

## Acceptance Criteria
- [ ] Given I am an administrator with a verified second factor, when I allow an eligible account to open a document, then that account can open it, and the change is logged with who, what and when.
- [ ] Given an account with access, when I remove that access, then its next attempt to open the document is refused, including from an existing session.
- [ ] Given a user who is not an MFA-verified administrator, when they try to change document access, even if they uploaded the document or have `manage_documents`, then the change is refused and logged.
- [ ] Given a person whose application access has been removed, when they try to open a document that still lists their account, then access is refused.
- [ ] Given an unknown, removed or ineligible account, or a save that fails, when I change access, then the change is rejected, the previous access stays in force and success is not shown.

## Technical Notes
- `PATCH /api/documents` changes access (Adm+MFA) and updates `SignedDocument.allowed_account_ids`.
- The Media Module checks current account state and document access every time a document is opened. Access is denied by default.
- Granting or removing `manage_documents` uses `/api/users/{id}/access`.
- Cookie-authenticated changes require CSRF protection. Changes and access attempts are written to `AuditEvent`.
- Application controls do not control an operator with host, database or storage-provider access.

## Tasks
- [ ] Add the access-change service with account validation and audit (Media Module, Audit Module, SignedDocument, UserAccount, AuditEvent).
- [ ] Add the typed `PATCH /api/documents` contract with MFA and CSRF enforcement (API Application, Identity Module, /api/documents).
- [ ] Build the document access screen in both languages (Web Client, Localisation Module).
- [ ] Add tests for grant, removal, existing sessions, removed accounts, failed saves and the role matrix (Media Module, Identity Module, /api/documents, /api/users/{id}/access).

## Open Questions
- Could stories are not funded or scheduled. A promotion to Must needs a new estimate.
- The relationship between `manage_documents` and each document's `allowed_account_ids` is not defined. Assumption: opening requires an active account that is either an administrator or both has `manage_documents` and is listed for that document.
- Which roles may be listed, including whether a member may open their own document in the application, is not settled. Assumption: members are not eligible.
- `PATCH /api/documents` has a generic body and no document ID in its path.
- `SignedDocument` has no `version` field, although the API convention requires versions for concurrent edits. Assumption: the design adds one before this story is built.
