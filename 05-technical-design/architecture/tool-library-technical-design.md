# Technical Design: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Author:** Claude (AI draft); engineering owner TBD
- **PRD Reference:** [04-prd/tool-library-prd.md](../../04-prd/tool-library-prd.md)
- **PRD Review:** **No approval is on record in this worktree because `review/tool-library.json` does not exist.** The PRD file also has uncommitted changes. Its SHA-256 when checked was `041a8ca6097bff219501c24764a2e032aaeb6230901fc549cde04ec6cf39b4fb`. This hash identifies the file and does not approve it. Check the relevant gate and lane in `review/<product>.json`; approval binds both the declared artifact path and the exact PRD bytes.
- **Build status:** This design does not authorise a build, estimate the work or show that the 42 Must stories fit 8 weeks. The PRD recommends authorising discovery only. No real member data or loans may be used until the BRD §5 conditions are cleared.
- **Labels:** **(design proposal)** marks a choice or value that the PRD does not set and that needs confirmation.

---

## 1. Architecture Overview

The system is a **modular monolith**: one FastAPI codebase with a separate API process and worker process. PostgreSQL holds the system of record. Each lending point is a separate installation with its own database, database roles, secrets, object storage prefix, hostname and containers. Installations share a host, reverse proxy, PostgreSQL server and release image. The application has no tenant column and no cross-point queries.

```
 Phone / desk browser
        │ HTTPS
        ▼
   Edge Proxy ──► Web Client (static files)
        │ /api (routed by hostname)
        ▼
 ┌──────────── Installation (one per lending point) ─────────────┐
 │ API Application ───────► PostgreSQL Database ◄──── Job Worker │
 │   domain modules           (data + Job Queue)          │      │
 └──────┬─────────────────────────────────────────────────┼──────┘
        ▼                                               ▼
 Object Store (photos, documents,        Email Provider ──► webhook ──► API
 exports) · Restore Ledger Store         Backup Store · Monitoring
```

**Main data flows**
1. **Allocation (reserve or check-out):** the API authorises the request and claims its idempotency key. The Availability Engine locks the tool row, checks every blocking condition and writes the allocation, domain record, audit event and any jobs in one transaction. Success is returned only after commit.
2. **Safety block:** the report, block, status event, reservation flags and audit event commit together under the same tool lock.
3. **Reminders:** the Job Worker claims a due record, rechecks the loan, calls the Email Provider and records the result. Signed webhooks add delivery and bounce events.
4. **Erasure, restriction or blocking:** Privacy Operations writes the decision to the Restore Ledger Store, applies it to the database, then reports completion.
5. **Restore:** the Operations Toolkit restores into a closed installation, reapplies the ledger and retention rules, reconciles reminders and only then opens access.

### Component Register

| Component | Responsibility | Epics |
|---|---|---|
| **Web Client** | Phone-first TypeScript single-page app; typed and camera code entry; assisted capture | E01–E09, E10 |
| **Edge Proxy** | TLS, hostname routing, static files, request size limits, coarse rate limits | E10 |
| **API Application** | FastAPI hosting the domain modules below; validation, authorisation, CSRF, idempotency | E01–E10 |
| **Identity Module** | Invitations, sessions, recovery, MFA, roles, permissions | E01 |
| **Member Module** | Minimal member records, eligibility, privacy state | E01, E08 |
| **Catalogue Module** | Tools, safety text versions, codes, search, labels, CSV import | E02, E04 |
| **Media Module** | Photo processing; signed documents (Could); private file access | E02, E07 |
| **Availability Engine** | The only code that creates or changes allocations or decides availability | E03, E04, E05, E09 |
| **Reservation Module** | Reservations, flags, warnings, collection rules | E03, E05 |
| **Loan Text Module** | Privacy notice, loan rules, safety text versions, acknowledgements | E01, E04, E09 |
| **Lending Module** | Check-out, check-in, condition, overdue, reconciliation list, task timings | E04, E06 |
| **Safety Module** | Reports, blocks, release, safety queue | E05 |
| **Notification Module** | Email composition, reminder scheduling, delivery problems | E01, E03, E06 |
| **Records Module** | Records, corrections, disputes, history, pilot measures | E07, E08 |
| **Privacy Operations Module** | Data requests, retention, erasure, self-service, exports | E08 |
| **Fallback Module** | Outage copy, backdated entry, conflict resolution | E09 |
| **Localisation Module** | Spanish and Catalan catalogues and completeness checks | E10 (all screens) |
| **Audit Module** | Attributable, append-only audit events | E01–E10 |
| **Support Access Module** | Time-limited operator grants in the application | E10 |
| **Job Worker** | Scheduler and runner for email, retention, exports and heartbeats | E01, E03, E06, E08, E10 |
| **PostgreSQL Database** | System of record, constraints, Job Queue | E01–E10 |
| **Object Store** | Private photos, documents and exports | E02, E07, E08 |
| **Restore Ledger Store** | Off-host decisions that a restore must reapply | E08, E10 |
| **Operations Toolkit** | Install, upgrade, backup, restore, monitoring checks | E10 |

### Components
- **API Layer:** FastAPI on Python 3.12, Pydantic v2, SQLAlchemy 2, Alembic **(design proposal)**. Domain modules call each other through service interfaces. Only the Availability Engine writes allocations.
- **Database:** PostgreSQL 16 or a later supported version, with `btree_gist` and `pg_trgm`.
- **Cache:** None for the pilot. Redis is not deployed. Availability is read from the database so a stale cache cannot show a blocked tool as available.
- **Queue:** A PostgreSQL `job` table, claimed with `FOR UPDATE SKIP LOCKED`. Jobs commit with the change that creates them. Celery and RabbitMQ are not used.
- **External APIs:** transactional email with webhooks, object storage, and uptime, heartbeat and error monitoring. DNS is infrastructure. OpenID Connect is optional and is not in this design.

**Scaling path.** The API keeps no in-process session state, so it can run as replicas. Workers can also be replicated because jobs are locked. First tune queries and connection pools. Then move PostgreSQL to its own host, then spread installations across hosts. Add a cache or broker only if load tests show the database cannot meet the targets.

### Availability Engine rules
All allocation, block, return, retirement and conflict operations follow these rules:

1. Lock the `tool` row with `SELECT … FOR UPDATE` before reading availability. For several tools, lock in ID order. Lock the tool before any member row. Use `READ COMMITTED`.
2. Refuse a new reservation or check-out if the tool is retired, lacks complete safety text, is blocked, has an open conflict, or has an overdue loan.
3. Refuse a check-out if the tool has any open loan.
4. A database exclusion constraint rejects overlapping active allocations. SQLSTATE `23P01` becomes `409 allocation_conflict`.
5. Periods are half-open date ranges, `[start, due_date + 1)`, in the lending point's time zone.
6. Overdue status is **calculated at read and decision time**, so a failed job cannot leave an overdue tool lendable.
7. Check-out of a reservation reuses its allocation. A change of dates must still pass the constraint.
8. Return marks the allocation `released`, which permits another loan the same day if nothing else prevents it.
9. A reservation allocation runs from collection date to due date. Collecting late does not move the due date **(design proposal)**. A missed reservation keeps its allocation until it is handled under the configured rule.
10. A walk-in may take a shorter due date only if the configured rules allow it.
11. Backdated events that conflict are saved with a `conflicted` allocation, outside the exclusion constraint, and open a `ConflictRecord`. This includes historical overlaps between actual loan times, which the engine checks explicitly.

Reservations stay disabled until an administrator sets the loan period, collection window and missed-collection rule. There are no defaults.

---

## 2. API Design
See `api-specs/` for OpenAPI specifications. The specification is included in §2.2 for `api-specs/tool-library.openapi.yaml`.

### Endpoints Summary
Here "Volunteer" includes administrators. **Adm+MFA** means an administrator session with a verified second factor. Every administrator session must be MFA-verified, including on volunteer endpoints.

| Resource (endpoint group; component; epics) | Endpoint | Methods | Auth |
|----------|----------|---------|------|
| **Auth API** (Identity; E01) | `/api/auth/invitations` | POST | Adm+MFA |
| | `/api/auth/invitations/accept` | POST | Invitation token |
| | `/api/auth/session` | GET†, POST, DELETE | Credentials or session |
| | `/api/auth/recovery` | POST | Public, rate-limited; token to complete |
| | `/api/auth/mfa` | POST | Partial or full session |
| **Access API** (Identity; E01) | `/api/users`† | GET | Adm+MFA |
| | `/api/users/{id}/access` | PATCH, DELETE | Adm+MFA |
| **Member API** (Member; E01) | `/api/members`, `/api/members/{id}` | GET, POST; GET, PATCH | Volunteer |
| **Text API** (Loan Text; E01, E04) | `/api/privacy-notice` | GET | None |
| | `/api/loan-texts` | GET, POST | Signed in; Adm+MFA to publish |
| | `/api/acknowledgements` | GET†, POST | Borrower or assisting volunteer |
| **Catalogue API** (Catalogue, Media; E02, E04) | `/api/tools`, `/api/tools/{id}` | GET, POST; GET, PATCH | Signed in; volunteer writes |
| | `/api/tools/by-code/{code}` | GET | Signed in |
| | `/api/tools/labels` | POST | Volunteer |
| | `/api/tools/imports/preview`, `/api/tools/imports` | POST | Volunteer |
| | `/api/tools/{id}/photo` | GET†, PUT, DELETE | Signed in to read; volunteer writes |
| **Reservation API** (Availability, Reservation; E03, E05) | `/api/lending-rules` | GET, PUT | Signed in; Adm+MFA writes |
| | `/api/tools/{id}/availability` | GET | Signed in |
| | `/api/reservations`, `/api/reservations/{id}/cancel` | GET, POST; POST | Member (own) or volunteer |
| | `/api/reservations/flags` | GET, PATCH | Volunteer |
| | `/api/reservations/{id}/warnings` | POST | Volunteer |
| **Lending API** (Lending; E04, E06) | `/api/loans`, `/api/loans/{id}/return` | POST | Volunteer |
| | `/api/loans/overdue`, `/api/inventory/reconciliation` | GET | Volunteer |
| | `/api/task-timings` | GET, POST | Adm+MFA reads; volunteer records |
| **Safety API** (Safety; E05) | `/api/tools/{id}/reports` | GET†, POST | Volunteer; member POST (Should) |
| | `/api/safety-reports` | GET, PATCH | Volunteer |
| | `/api/tools/{id}/release` | POST | `release_blocked_tool` |
| **Notification API** (Notification; E06, E03) | `/api/reminders/problems` | GET | Volunteer |
| | `/api/webhooks/email` | POST | Provider signature |
| **Records API** (Records; E07) | `/api/records`, `/api/records/{id}/corrections` | GET; POST | `view_records` |
| | `/api/records/{id}/corrections/{correctionId}`† | PATCH | `view_records` |
| | `/api/pilot-measures` | GET | Adm+MFA |
| | `/api/documents` | GET, POST, PATCH | Document permission; Adm+MFA to change access |
| **Privacy API** (Privacy Operations; E08) | `/api/data-requests` | GET, POST | Adm+MFA |
| | `/api/members/{id}/export`, `/api/exports/{dataset}` | POST | Adm+MFA |
| | `/api/export-files/{id}`† | GET | Adm+MFA, until expiry |
| | `/api/retention-settings` | GET, PUT | Adm+MFA |
| | `/api/me/history`, `/api/me/disputes` | GET; POST | Member |
| **Fallback API** (Fallback; E09) | `/api/fallback-copy`, `/api/backdated-entries` | POST | Volunteer |
| | `/api/conflicts` | GET, PATCH | Volunteer |
| **Platform API** (Support Access, API Application; E10) | `/api/support-access` | GET†, POST, DELETE | Adm+MFA |
| | `/api/health` | GET | None |

† Added to the PRD's logical API so that a required flow can be completed. Aggregate reporting (US-051, US-052) has no endpoint.

### 2.1 API conventions
- **CSRF:** cookie-authenticated state changes require `X-CSRF-Token` and an allowed `Origin`. Pre-session endpoints require JSON and an allowed `Origin`. The webhook uses a signature instead.
- **Safe retries:** record-creating requests require `Idempotency-Key`. The key is unique per actor and operation. It is inserted in the same transaction as the change. A matching retry returns the stored result; a different request with the same key gets `409`. Stored results hold record IDs, not personal data, and expire after 24 hours **(design proposal)**.
- **Token endpoints:** these do not store responses. Single-use token consumption prevents duplicate effects.
- **Concurrent edits:** edits send `version`; stale writes get `409 stale_version`.
- **Errors:** responses use a problem object with a stable `code`, translated by the Web Client. A timeout means **not confirmed**. The client retries with the same key.
- **Safety failure message:** unless success is confirmed, the client says: treat the tool as **not blocked** and follow the paper safety hold.
- **Privacy:** response schemas differ by role. Member responses never contain another person's identity, loan ID or reservation ID.
- **Tokens in links:** invitation and recovery tokens go in the URL fragment and are posted in the request body, so they do not reach access logs.
- **Pagination:** cursor-based, 50 items by default and 100 at most.

### 2.2 OpenAPI 3.0 specification

Core Must request bodies are typed. Generic `Object` bodies mark contracts still to be detailed before the relevant story is built. This is therefore a baseline contract, not a final one.

```yaml
openapi: 3.0.3
info: { title: Tool Library API, version: "1.0.0" }
servers: [ { url: "https://{installation}", variables: { installation: { default: example.invalid } } } ]
security: [ { sessionCookie: [] } ]
paths:
  /api/auth/invitations:
    post:
      tags: [Auth API]
      parameters: &write [ {$ref: '#/components/parameters/Csrf'}, {$ref: '#/components/parameters/IdemKey'} ]
      requestBody: {$ref: '#/components/requestBodies/Invitation'}
      responses: &created { '201': {$ref: '#/components/responses/Created'}, default: {$ref: '#/components/responses/Problem'} }
  /api/auth/invitations/accept:
    post:
      tags: [Auth API]
      security: []
      requestBody: {$ref: '#/components/requestBodies/TokenPassword'}
      responses: &ok { '200': {$ref: '#/components/responses/OK'}, default: {$ref: '#/components/responses/Problem'} }
  /api/auth/session:
    get: { tags: [Auth API], responses: *ok }
    post:
      tags: [Auth API]
      security: []
      requestBody: {$ref: '#/components/requestBodies/Credentials'}
      responses: *ok
    delete:
      tags: [Auth API]
      parameters: &csrf [ {$ref: '#/components/parameters/Csrf'} ]
      responses: *ok
  /api/auth/recovery:
    post:
      tags: [Auth API]
      security: []
      description: "Send email to request, or token and password to complete. The request response never reveals whether an account exists."
      requestBody: {$ref: '#/components/requestBodies/Recovery'}
      responses: *ok
  /api/auth/mfa:
    post: { tags: [Auth API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Mfa'}, responses: *ok }
  /api/users:
    get: { tags: [Access API], responses: *ok }
  /api/users/{id}/access:
    parameters: &id [ {$ref: '#/components/parameters/Id'} ]
    patch: { tags: [Access API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Access'}, responses: *ok }
    delete: { tags: [Access API], description: "Revokes access and all sessions. Refused for the last administrator.", parameters: *csrf, responses: *ok }
  /api/members:
    get: { tags: [Member API], parameters: [ {$ref: '#/components/parameters/Q'}, {$ref: '#/components/parameters/Cursor'} ], responses: *ok }
    post: { tags: [Member API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/MemberCreate'}, responses: *created }
  /api/members/{id}:
    parameters: *id
    get: { tags: [Member API], responses: *ok }
    patch: { tags: [Member API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/MemberUpdate'}, responses: *ok }
  /api/privacy-notice:
    get: { tags: [Text API], security: [], parameters: [ {$ref: '#/components/parameters/Lang'} ], responses: *ok }
  /api/lending-rules:
    get: { tags: [Reservation API], responses: *ok }
    put: { tags: [Reservation API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Rules'}, responses: *ok }
  /api/loan-texts:
    get: { tags: [Text API], parameters: [ {$ref: '#/components/parameters/Lang'} ], responses: *ok }
    post: { tags: [Text API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/TextPublish'}, responses: *created }
  /api/acknowledgements:
    get:
      tags: [Text API]
      parameters: [ {$ref: '#/components/parameters/ToolIdQ'}, {$ref: '#/components/parameters/MemberIdQ'} ]
      responses: *ok
    post: { tags: [Text API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Acknowledgement'}, responses: *created }
  /api/tools:
    get: { tags: [Catalogue API], parameters: [ {$ref: '#/components/parameters/Q'}, {$ref: '#/components/parameters/Cursor'} ], responses: *ok }
    post: { tags: [Catalogue API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/ToolCreate'}, responses: *created }
  /api/tools/{id}:
    parameters: *id
    get: { tags: [Catalogue API], responses: *ok }
    patch: { tags: [Catalogue API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/ToolUpdate'}, responses: *ok }
  /api/tools/by-code/{code}:
    get:
      tags: [Catalogue API]
      parameters: [ { name: code, in: path, required: true, schema: { type: string, maxLength: 16 } } ]
      responses: *ok
  /api/tools/labels:
    post:
      tags: [Catalogue API]
      parameters: *csrf
      requestBody: {$ref: '#/components/requestBodies/Labels'}
      responses: &file { '200': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Problem'} }
  /api/tools/imports/preview:
    post: { tags: [Catalogue API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Upload'}, responses: *ok }
  /api/tools/imports:
    post: { tags: [Catalogue API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Object'}, responses: *created }
  /api/tools/{id}/photo:
    parameters: *id
    get: { tags: [Catalogue API], responses: *file }
    put: { tags: [Catalogue API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Upload'}, responses: *ok }
    delete: { tags: [Catalogue API], parameters: *csrf, responses: *ok }
  /api/tools/{id}/availability:
    parameters: *id
    get:
      tags: [Reservation API]
      parameters:
        - { name: from, in: query, required: true, schema: { type: string, format: date } }
        - { name: to, in: query, required: true, description: "At most 90 days after from (query limit, not a lending rule)", schema: { type: string, format: date } }
      responses:
        '200': { description: Availability without identities, content: { application/json: { schema: {$ref: '#/components/schemas/Availability'} } } }
        default: {$ref: '#/components/responses/Problem'}
  /api/reservations:
    get: { tags: [Reservation API], parameters: [ {$ref: '#/components/parameters/MemberIdQ'}, {$ref: '#/components/parameters/Cursor'} ], responses: *ok }
    post: { tags: [Reservation API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Reservation'}, responses: *created }
  /api/reservations/{id}/cancel:
    parameters: *id
    post: { tags: [Reservation API], parameters: *write, responses: *ok }
  /api/reservations/flags:
    get: { tags: [Reservation API], responses: *ok }
    patch: { tags: [Reservation API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Resolution'}, responses: *ok }
  /api/reservations/{id}/warnings:
    parameters: *id
    post: { tags: [Reservation API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Warning'}, responses: *created }
  /api/loans:
    post: { tags: [Lending API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Checkout'}, responses: *created }
  /api/loans/{id}/return:
    parameters: *id
    post: { tags: [Lending API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Return'}, responses: *ok }
  /api/loans/overdue:
    get: { tags: [Lending API], responses: *ok }
  /api/inventory/reconciliation:
    get: { tags: [Lending API], responses: *ok }
  /api/task-timings:
    get: { tags: [Lending API], responses: *ok }
    post: { tags: [Lending API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Object'}, responses: *created }
  /api/tools/{id}/reports:
    parameters: *id
    get: { tags: [Safety API], responses: *ok }
    post: { tags: [Safety API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Report'}, responses: *created }
  /api/safety-reports:
    get: { tags: [Safety API], responses: *ok }
    patch: { tags: [Safety API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Object'}, responses: *ok }
  /api/tools/{id}/release:
    parameters: *id
    post: { tags: [Safety API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Release'}, responses: *ok }
  /api/reminders/problems:
    get: { tags: [Notification API], responses: *ok }
  /api/webhooks/email:
    post:
      tags: [Notification API]
      security: [ { providerSignature: [] } ]
      requestBody: {$ref: '#/components/requestBodies/Object'}
      responses: *ok
  /api/records:
    get:
      tags: [Records API]
      description: "Exactly one of tool_id or member_id. History filters are Could."
      parameters: [ {$ref: '#/components/parameters/ToolIdQ'}, {$ref: '#/components/parameters/MemberIdQ'}, {$ref: '#/components/parameters/Cursor'} ]
      responses: *ok
  /api/records/{id}/corrections:
    parameters: *id
    post: { tags: [Records API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Correction'}, responses: *created }
  /api/records/{id}/corrections/{correctionId}:
    parameters:
      - {$ref: '#/components/parameters/Id'}
      - { name: correctionId, in: path, required: true, schema: { type: string, format: uuid } }
    patch: { tags: [Records API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Resolution'}, responses: *ok }
  /api/pilot-measures:
    get: { tags: [Records API], responses: *ok }
  /api/documents:
    get: { tags: [Records API], responses: *ok }
    post: { tags: [Records API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Upload'}, responses: *created }
    patch: { tags: [Records API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Object'}, responses: *ok }
  /api/data-requests:
    get: { tags: [Privacy API], responses: *ok }
    post: { tags: [Privacy API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/DataRequest'}, responses: *created }
  /api/members/{id}/export:
    parameters: *id
    post: { tags: [Privacy API], parameters: *write, responses: *created }
  /api/exports/{dataset}:
    post:
      tags: [Privacy API]
      parameters:
        - { name: dataset, in: path, required: true, schema: { type: string, enum: [catalogue, loans, members] } }
        - {$ref: '#/components/parameters/Csrf'}
        - {$ref: '#/components/parameters/IdemKey'}
      responses: *created
  /api/export-files/{id}:
    parameters: *id
    get: { tags: [Privacy API], responses: *file }
  /api/retention-settings:
    get: { tags: [Privacy API], responses: *ok }
    put: { tags: [Privacy API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Object'}, responses: *ok }
  /api/me/history:
    get: { tags: [Privacy API], responses: *ok }
  /api/me/disputes:
    post: { tags: [Privacy API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Correction'}, responses: *created }
  /api/fallback-copy:
    post: { tags: [Fallback API], parameters: *csrf, responses: *file }
  /api/backdated-entries:
    post: { tags: [Fallback API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/Backdated'}, responses: *created }
  /api/conflicts:
    get: { tags: [Fallback API], responses: *ok }
    patch: { tags: [Fallback API], parameters: *csrf, requestBody: {$ref: '#/components/requestBodies/Resolution'}, responses: *ok }
  /api/support-access:
    get: { tags: [Platform API], responses: *ok }
    post: { tags: [Platform API], parameters: *write, requestBody: {$ref: '#/components/requestBodies/SupportGrant'}, responses: *created }
    delete:
      tags: [Platform API]
      parameters:
        - { name: grant_id, in: query, required: true, schema: { type: string, format: uuid } }
        - {$ref: '#/components/parameters/Csrf'}
      responses: *ok
  /api/health:
    get: { tags: [Platform API], security: [], responses: *ok }

components:
  securitySchemes:
    sessionCookie: { type: apiKey, in: cookie, name: __Host-session }
    providerSignature: { type: apiKey, in: header, name: X-Provider-Signature, description: "Header and scheme depend on the provider" }
  parameters:
    Id: { name: id, in: path, required: true, schema: { type: string, format: uuid } }
    Q: { name: q, in: query, schema: { type: string, maxLength: 80 } }
    Cursor: { name: cursor, in: query, schema: { type: string } }
    Lang: { name: lang, in: query, required: true, schema: { type: string, enum: [es, ca] } }
    ToolIdQ: { name: tool_id, in: query, schema: { type: string, format: uuid } }
    MemberIdQ: { name: member_id, in: query, schema: { type: string, format: uuid } }
    Csrf: { name: X-CSRF-Token, in: header, required: true, schema: { type: string } }
    IdemKey: { name: Idempotency-Key, in: header, required: true, schema: { type: string, format: uuid } }
  responses:
    OK: { description: Success, content: { application/json: { schema: { type: object } } } }
    Created: { description: Created or accepted, content: { application/json: { schema: {$ref: '#/components/schemas/Ref'} } } }
    File: { description: Private file with no-store caching, content: { application/octet-stream: { schema: { type: string, format: binary } } } }
    Problem:
      description: "400, 401, 403, 404, 409, 422, 429 or 503"
      content: { application/problem+json: { schema: {$ref: '#/components/schemas/Problem'} } }
  requestBodies:
    Object: { required: true, content: { application/json: { schema: { type: object } } } }
    Upload:
      required: true
      content: { multipart/form-data: { schema: { type: object, required: [file], properties: { file: { type: string, format: binary } } } } }
    Invitation: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Invitation'} } } }
    TokenPassword: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/TokenPassword'} } } }
    Credentials: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Credentials'} } } }
    Recovery:
      required: true
      content: { application/json: { schema: { oneOf: [ {$ref: '#/components/schemas/RecoveryRequest'}, {$ref: '#/components/schemas/TokenPassword'} ] } } }
    Mfa: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Mfa'} } } }
    Access: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Access'} } } }
    MemberCreate: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/MemberCreate'} } } }
    MemberUpdate: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/MemberUpdate'} } } }
    Rules: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Rules'} } } }
    TextPublish: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/TextPublish'} } } }
    Acknowledgement: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/AcknowledgementCreate'} } } }
    ToolCreate: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ToolCreate'} } } }
    ToolUpdate: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ToolUpdate'} } } }
    Labels: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Labels'} } } }
    Reservation: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ReservationCreate'} } } }
    Resolution: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/Resolution'} } } }
    Warning: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/WarningCreate'} } } }
    Checkout: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/CheckoutCreate'} } } }
    Return: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ReturnCreate'} } } }
    Report: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ReportCreate'} } } }
    Release: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/ReleaseCreate'} } } }
    Correction: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/CorrectionCreate'} } } }
    DataRequest: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/DataRequestCreate'} } } }
    Backdated: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/BackdatedCreate'} } } }
    SupportGrant: { required: true, content: { application/json: { schema: {$ref: '#/components/schemas/SupportGrantCreate'} } } }
  schemas:
    Uuid: { type: string, format: uuid }
    Lang: { type: string, enum: [es, ca] }
    BlockStatus: { type: string, enum: [broken, under_repair, unsafe] }
    ConditionResult: { type: string, enum: [no_issue, issue] }
    Ref: { type: object, required: [id], properties: { id: {$ref: '#/components/schemas/Uuid'} } }
    Problem:
      type: object
      required: [type, title, status, code]
      properties:
        type: { type: string }
        title: { type: string }
        status: { type: integer }
        code: { type: string }
        fields: { type: object, additionalProperties: { type: string } }
    Invitation:
      type: object
      required: [email, role]
      properties:
        email: { type: string, format: email }
        role: { type: string, enum: [member, volunteer, administrator] }
        member_id: {$ref: '#/components/schemas/Uuid'}
    TokenPassword:
      type: object
      required: [token, password]
      properties: { token: { type: string }, password: { type: string, minLength: 12, maxLength: 128, writeOnly: true } }
    Credentials:
      type: object
      required: [email, password]
      properties: { email: { type: string, format: email }, password: { type: string, maxLength: 128, writeOnly: true } }
    RecoveryRequest: { type: object, required: [email], properties: { email: { type: string, format: email } } }
    Mfa:
      type: object
      required: [action]
      properties: { action: { type: string, enum: [enrol_start, enrol_confirm, verify, recovery_code] }, code: { type: string } }
    Access:
      type: object
      required: [version]
      properties:
        version: { type: integer }
        role: { type: string, enum: [member, volunteer, administrator] }
        permissions: { type: array, items: { type: string, enum: [release_blocked_tool, view_records, manage_documents] } }
    MemberCreate:
      type: object
      required: [name, contact_type, membership_ref, membership_status, adult_eligible, preferred_language]
      properties:
        name: { type: string, maxLength: 120 }
        contact_type: { type: string, enum: [email, phone, other, none] }
        contact_value: { type: string, maxLength: 254 }
        membership_ref: { type: string, maxLength: 40 }
        membership_status: { type: string, enum: [active, inactive] }
        adult_eligible: { type: boolean }
        preferred_language: {$ref: '#/components/schemas/Lang'}
    MemberUpdate:
      type: object
      required: [version]
      properties:
        version: { type: integer }
        name: { type: string, maxLength: 120 }
        contact_type: { type: string, enum: [email, phone, other, none] }
        contact_value: { type: string, maxLength: 254 }
        membership_status: { type: string, enum: [active, inactive] }
        adult_eligible: { type: boolean }
        preferred_language: {$ref: '#/components/schemas/Lang'}
    Rules:
      type: object
      required: [loan_period_days, collection_window_days, missed_collection_rule, allow_shorter_walk_in, time_zone]
      properties:
        loan_period_days: { type: integer, minimum: 1 }
        collection_window_days: { type: integer, minimum: 0 }
        missed_collection_rule: { type: string, description: "Allowed values follow the pilot's agreed rules (open)" }
        allow_shorter_walk_in: { type: boolean }
        time_zone: { type: string }
    TextPublish:
      type: object
      required: [kind, content_es, content_ca]
      properties:
        kind: { type: string, enum: [privacy_notice, loan_rules, general_safety] }
        content_es: { type: string }
        content_ca: { type: string }
    SafetyText:
      type: object
      required: [instructions_es, instructions_ca, no_specific_warning]
      properties:
        instructions_es: { type: string }
        instructions_ca: { type: string }
        warnings_es: { type: string }
        warnings_ca: { type: string }
        no_specific_warning: { type: boolean }
    ToolCreate:
      type: object
      required: [name, category, description]
      properties:
        name: { type: string, maxLength: 120 }
        category: { type: string, maxLength: 60 }
        description: { type: string, maxLength: 2000 }
        safety: {$ref: '#/components/schemas/SafetyText'}
    ToolUpdate:
      type: object
      required: [version]
      properties:
        version: { type: integer }
        name: { type: string, maxLength: 120 }
        category: { type: string, maxLength: 60 }
        description: { type: string, maxLength: 2000 }
        safety: {$ref: '#/components/schemas/SafetyText'}
        lifecycle: { type: string, enum: [retired] }
    Labels:
      type: object
      required: [tool_ids]
      properties: { tool_ids: { type: array, minItems: 1, maxItems: 500, items: {$ref: '#/components/schemas/Uuid'} } }
    Availability:
      type: object
      required: [tool_id, days]
      properties:
        tool_id: {$ref: '#/components/schemas/Uuid'}
        days:
          type: array
          items:
            type: object
            required: [date, state]
            properties: { date: { type: string, format: date }, state: { type: string, enum: [available, allocated, unavailable] } }
    ReservationCreate:
      type: object
      required: [tool_id, collection_date]
      properties:
        tool_id: {$ref: '#/components/schemas/Uuid'}
        collection_date: { type: string, format: date }
        member_id: {$ref: '#/components/schemas/Uuid'}
    Resolution:
      type: object
      required: [id, outcome, reason, version]
      properties:
        id: {$ref: '#/components/schemas/Uuid'}
        outcome: { type: string }
        reason: { type: string, maxLength: 1000 }
        version: { type: integer }
    WarningCreate:
      type: object
      required: [flag_id, method, warned_at]
      properties:
        flag_id: {$ref: '#/components/schemas/Uuid'}
        method: { type: string, enum: [phone, in_person, message, email_manual, other] }
        warned_at: { type: string, format: date-time }
    AcknowledgementCreate:
      type: object
      required: [tool_id, member_id, text_version_ids, safety_version_id, language, capture_method]
      properties:
        tool_id: {$ref: '#/components/schemas/Uuid'}
        member_id: {$ref: '#/components/schemas/Uuid'}
        text_version_ids: { type: array, items: {$ref: '#/components/schemas/Uuid'} }
        safety_version_id: {$ref: '#/components/schemas/Uuid'}
        language: {$ref: '#/components/schemas/Lang'}
        capture_method: { type: string, enum: [own_device, volunteer_device, assisted] }
    CheckoutCreate:
      type: object
      required: [tool_id, member_id, source, due_date, acknowledgement_id, condition]
      properties:
        tool_id: {$ref: '#/components/schemas/Uuid'}
        member_id: {$ref: '#/components/schemas/Uuid'}
        source: { type: string, enum: [reservation, walk_in] }
        reservation_id: {$ref: '#/components/schemas/Uuid'}
        due_date: { type: string, format: date }
        acknowledgement_id: {$ref: '#/components/schemas/Uuid'}
        condition: {$ref: '#/components/schemas/ConditionResult'}
        condition_note: { type: string, maxLength: 1000 }
    ReturnCreate:
      type: object
      required: [condition]
      properties:
        condition: {$ref: '#/components/schemas/ConditionResult'}
        condition_note: { type: string, maxLength: 1000 }
        returned_by_other_note: { type: string, maxLength: 500 }
        report: {$ref: '#/components/schemas/ReportCreate'}
    ReportCreate:
      type: object
      required: [kind, channel, description]
      description: "kind=safety requires block_status when entered by a volunteer. For members the server sets unsafe."
      properties:
        kind: { type: string, enum: [fault, safety] }
        channel: { type: string, enum: [in_person, phone, email, paper, application, other] }
        description: { type: string, maxLength: 2000 }
        block_status: {$ref: '#/components/schemas/BlockStatus'}
    ReleaseCreate:
      type: object
      required: [reason, resolutions]
      properties:
        reason: { type: string, minLength: 1, maxLength: 1000 }
        resolutions:
          type: array
          items:
            type: object
            required: [report_id, note]
            properties: { report_id: {$ref: '#/components/schemas/Uuid'}, note: { type: string, minLength: 1 } }
    CorrectionCreate:
      type: object
      required: [target_type, kind, reason]
      properties:
        target_type: { type: string, enum: [loan, condition, report, status_event, warning, acknowledgement] }
        target_id: { type: string, format: uuid, description: "Required on /api/me/disputes; elsewhere the path id is used" }
        kind: { type: string, enum: [correction, dispute] }
        proposed: { type: object }
        reason: { type: string, maxLength: 1000 }
    DataRequestCreate:
      type: object
      required: [member_id, action, decision, reason, identity_verified]
      properties:
        member_id: {$ref: '#/components/schemas/Uuid'}
        action: { type: string, enum: [access, correction, export, restriction, objection, blocking, erasure, lift_restriction] }
        decision: { type: string, enum: [approved, refused, partial] }
        reason: { type: string, maxLength: 1000 }
        identity_verified: { type: boolean }
        scope: { type: object }
    BackdatedCreate:
      type: object
      required: [event, tool_id, occurred_at, paper_ref]
      properties:
        event: { type: string, enum: [checkout, return, acknowledgement, safety_report] }
        tool_id: {$ref: '#/components/schemas/Uuid'}
        member_id: {$ref: '#/components/schemas/Uuid'}
        loan_id: {$ref: '#/components/schemas/Uuid'}
        occurred_at: { type: string, format: date-time }
        paper_ref: { type: string, maxLength: 60 }
        due_date: { type: string, format: date }
        condition: {$ref: '#/components/schemas/ConditionResult'}
        condition_note: { type: string, maxLength: 1000 }
        acknowledgement: { type: object, description: "Omit if none was captured; never invented" }
        report: {$ref: '#/components/schemas/ReportCreate'}
    SupportGrantCreate:
      type: object
      required: [operator_account_id, reason, expires_at]
      properties:
        operator_account_id: {$ref: '#/components/schemas/Uuid'}
        reason: { type: string }
        expires_at: { type: string, format: date-time, description: "At most 24 h ahead (proposed)" }
```

---

## 3. Data Models
See `data-models/` for detailed schemas (§3.1 and §3.2 below).

### Entity Relationship Summary
- **UserAccount** optionally links one-to-one to **Member**. It has many **Session** and **AccountToken** records. A Member can exist without an account.
- **Tool** has many **ToolSafetyVersion**, **Allocation**, **Loan**, **SafetyReport** and **ToolStatusEvent** records.
- **LendingRules** is versioned. Each **Reservation** references the version applied to it.
- **Reservation** belongs to a Tool and a Member. It has one **Allocation** and many **ReservationFlag** records. Each flag has many **WarningRecord** entries.
- **Loan** belongs to a Tool and a Member, optionally to a Reservation. It has one Allocation and up to one **ConditionRecord** per stage.
- **LoanTextVersion** holds published rules, safety and privacy texts. An **Acknowledgement** references the exact text versions and ToolSafetyVersion shown. A Loan references at most one Acknowledgement; only a backdated loan may have none.
- **ConflictRecord** belongs to a Tool and points to the affected records.
- **ReminderDelivery** belongs to exactly one Loan or Reservation. **ProviderEvent** records webhook events.
- **CorrectionOrDispute** targets a record by type and ID.
- **DataRequest** belongs to a Member. **LedgerEntry** mirrors decisions into the Restore Ledger Store. **RetentionSetting** controls each record class.
- **AuditEvent** records actors and targets. **SupportGrant** links an operator account to an authorising administrator.
- **Job** and **IdempotencyKey** are technical entities. **ImportBatch**, **TaskTiming** and **SignedDocument** are conditional.

**Immutability.** The application database role cannot update or delete published text versions, safety versions, acknowledgements, condition records, status events, warnings or audit events. A separate privacy role performs approved erasure, redaction and retention. A loan row holds current values; each correction keeps the previous and new values. Warnings, releases and report changes are added as events.

**Privacy states.** `normal`, `restricted` and `blocked` are enforced in shared query functions. Each module declares which purposes may read non-normal records. Erasure replaces or removes identifying fields, including relevant free text, while keeping only what the controller's decision allows. A retained random ID is pseudonymous data, not automatically anonymous.

### 3.1 `data-models/models.py` (SQLAlchemy 2)

Alembic must first run `CREATE EXTENSION IF NOT EXISTS btree_gist` and `pg_trgm`. Role grants are set in migrations.

```python
from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint, Date, DateTime, ForeignKey, Index, LargeBinary, String, Text,
    UniqueConstraint, func, text,
)
from sqlalchemy.dialects.postgresql import ARRAY, DATERANGE, JSONB, ExcludeConstraint, Range
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    type_annotation_map = {datetime: DateTime(timezone=True), date: Date, str: Text}


def pk() -> Mapped[uuid.UUID]:
    return mapped_column(primary_key=True, default=uuid.uuid4)


def fk(target: str) -> Mapped[uuid.UUID]:
    return mapped_column(ForeignKey(target), index=True)


def fk_opt(target: str) -> Mapped[uuid.UUID | None]:
    return mapped_column(ForeignKey(target), index=True)


def now() -> Mapped[datetime]:
    return mapped_column(server_default=func.now())


def one_of(column: str, *values: str) -> CheckConstraint:
    allowed = ", ".join(f"'{v}'" for v in values)
    return CheckConstraint(f"{column} IN ({allowed})", name=f"ck_{column}")


class Member(Base):
    __tablename__ = "member"
    id: Mapped[uuid.UUID] = pk()
    name: Mapped[str | None]
    contact_type: Mapped[str]
    contact_value: Mapped[str | None]
    membership_ref: Mapped[str | None] = mapped_column(String(40), unique=True)
    membership_status: Mapped[str]
    adult_eligible: Mapped[bool]
    eligibility_recorded_by: Mapped[uuid.UUID]  # account ID; no FK, avoids a cycle
    eligibility_recorded_at: Mapped[datetime]
    preferred_language: Mapped[str]
    privacy_state: Mapped[str] = mapped_column(default="normal")
    last_activity_at: Mapped[datetime] = now()
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (
        one_of("contact_type", "email", "phone", "other", "none"),
        one_of("privacy_state", "normal", "restricted", "blocked", "erased"),
        one_of("preferred_language", "es", "ca"),
    )


class UserAccount(Base):
    __tablename__ = "user_account"
    id: Mapped[uuid.UUID] = pk()
    member_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("member.id"), unique=True)
    login_email: Mapped[str | None] = mapped_column(String(254), unique=True)  # stored lower-case
    password_hash: Mapped[str | None]
    role: Mapped[str]
    permissions: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    mfa_secret_encrypted: Mapped[bytes | None] = mapped_column(LargeBinary)
    mfa_last_counter: Mapped[int | None]
    mfa_recovery_hashes: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    status: Mapped[str] = mapped_column(default="invited")
    failed_attempts: Mapped[int] = mapped_column(default=0)
    delayed_until: Mapped[datetime | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (
        one_of("role", "member", "volunteer", "administrator", "operator"),
        one_of("status", "invited", "active", "removed"),
    )


class Session(Base):
    __tablename__ = "session"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    account_id: Mapped[uuid.UUID] = fk("user_account.id")
    csrf_hash: Mapped[str]
    mfa_verified: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = now()
    last_seen_at: Mapped[datetime] = now()
    absolute_expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class AccountToken(Base):
    __tablename__ = "account_token"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    account_id: Mapped[uuid.UUID] = fk("user_account.id")
    purpose: Mapped[str]
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]
    __table_args__ = (one_of("purpose", "invitation", "recovery"),)


class Tool(Base):
    __tablename__ = "tool"
    id: Mapped[uuid.UUID] = pk()
    label_code: Mapped[str] = mapped_column(String(16), unique=True)  # never deleted or reused
    name: Mapped[str]
    category: Mapped[str]
    description: Mapped[str]
    lifecycle: Mapped[str] = mapped_column(default="active")
    block_status: Mapped[str | None]
    current_safety_version_id: Mapped[uuid.UUID | None]  # FK added by migration (cycle)
    photo_key: Mapped[str | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (
        one_of("lifecycle", "active", "retired"),
        one_of("block_status", "broken", "under_repair", "unsafe"),
        Index("ix_tool_name_trgm", "name", postgresql_using="gin",
              postgresql_ops={"name": "gin_trgm_ops"}),
    )


class ToolSafetyVersion(Base):
    __tablename__ = "tool_safety_version"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    number: Mapped[int]
    instructions_es: Mapped[str]
    instructions_ca: Mapped[str]
    warnings_es: Mapped[str | None]
    warnings_ca: Mapped[str | None]
    no_specific_warning: Mapped[bool]
    published_by: Mapped[uuid.UUID] = fk("user_account.id")
    published_at: Mapped[datetime] = now()
    __table_args__ = (
        UniqueConstraint("tool_id", "number"),
        CheckConstraint("btrim(instructions_es) <> '' AND btrim(instructions_ca) <> ''",
                        name="ck_instructions"),
        CheckConstraint(
            "(no_specific_warning AND warnings_es IS NULL AND warnings_ca IS NULL) OR "
            "(NOT no_specific_warning AND coalesce(btrim(warnings_es), '') <> '' "
            "AND coalesce(btrim(warnings_ca), '') <> '')", name="ck_warnings"),
    )


class LendingRules(Base):
    __tablename__ = "lending_rules"
    id: Mapped[uuid.UUID] = pk()
    loan_period_days: Mapped[int]
    collection_window_days: Mapped[int]
    missed_collection_rule: Mapped[str]
    allow_shorter_walk_in: Mapped[bool]
    time_zone: Mapped[str]
    effective_at: Mapped[datetime] = now()
    set_by: Mapped[uuid.UUID] = fk("user_account.id")


class Reservation(Base):
    __tablename__ = "reservation"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    member_id: Mapped[uuid.UUID] = fk("member.id")
    rules_id: Mapped[uuid.UUID] = fk("lending_rules.id")
    collection_date: Mapped[date]
    due_date: Mapped[date]
    status: Mapped[str] = mapped_column(default="active")
    created_by: Mapped[uuid.UUID] = fk("user_account.id")
    created_by_role: Mapped[str]  # distinguishes self-service from assisted
    created_at: Mapped[datetime] = now()
    cancelled_at: Mapped[datetime | None]
    __table_args__ = (
        one_of("status", "active", "cancelled", "collected", "missed_closed"),
        CheckConstraint("due_date >= collection_date", name="ck_res_dates"),
    )


class Loan(Base):
    __tablename__ = "loan"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    member_id: Mapped[uuid.UUID] = fk("member.id")
    reservation_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("reservation.id"), unique=True)
    source: Mapped[str]
    acknowledgement_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("acknowledgement.id"), unique=True)
    checked_out_at: Mapped[datetime]  # event time
    checkout_entered_at: Mapped[datetime] = now()
    checkout_by: Mapped[uuid.UUID] = fk("user_account.id")
    due_date: Mapped[date]
    returned_at: Mapped[datetime | None]  # event time
    return_entered_at: Mapped[datetime | None]
    return_by: Mapped[uuid.UUID | None] = fk_opt("user_account.id")
    return_note: Mapped[str | None]
    backdated: Mapped[bool] = mapped_column(default=False)
    conflicted: Mapped[bool] = mapped_column(default=False)
    paper_ref: Mapped[str | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (
        one_of("source", "reservation", "walk_in"),
        CheckConstraint("returned_at IS NULL OR returned_at >= checked_out_at",
                        name="ck_return_order"),
        CheckConstraint("backdated OR acknowledgement_id IS NOT NULL", name="ck_ack"),
        CheckConstraint("(source = 'reservation') = (reservation_id IS NOT NULL)",
                        name="ck_source_link"),
        Index("uq_loan_open_tool", "tool_id", unique=True,
              postgresql_where=text("returned_at IS NULL AND NOT conflicted")),
        Index("ix_loan_open_due", "due_date", postgresql_where=text("returned_at IS NULL")),
        Index("uq_loan_paper", "tool_id", "paper_ref", unique=True,
              postgresql_where=text("paper_ref IS NOT NULL")),
    )


class Allocation(Base):
    __tablename__ = "allocation"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    reservation_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("reservation.id"), unique=True)
    loan_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("loan.id"), unique=True)
    period: Mapped[Range[date]] = mapped_column(DATERANGE)
    state: Mapped[str] = mapped_column(default="active")
    __table_args__ = (
        one_of("state", "active", "released", "conflicted"),
        CheckConstraint("reservation_id IS NOT NULL OR loan_id IS NOT NULL", name="ck_owner"),
        CheckConstraint("NOT isempty(period)", name="ck_period"),
        ExcludeConstraint(("tool_id", "="), ("period", "&&"), name="ex_allocation_overlap",
                          using="gist", where=text("state = 'active'")),
    )


class ReservationFlag(Base):
    __tablename__ = "reservation_flag"
    id: Mapped[uuid.UUID] = pk()
    reservation_id: Mapped[uuid.UUID] = fk("reservation.id")
    reason: Mapped[str]
    opened_at: Mapped[datetime] = now()
    resolved_at: Mapped[datetime | None]
    resolved_by: Mapped[uuid.UUID | None] = fk_opt("user_account.id")
    resolution: Mapped[str | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (
        one_of("reason", "blocked", "overdue", "missed", "retired", "ineligible", "conflict"),
        Index("uq_open_flag", "reservation_id", "reason", unique=True,
              postgresql_where=text("resolved_at IS NULL")),
    )


class WarningRecord(Base):
    __tablename__ = "warning_record"
    id: Mapped[uuid.UUID] = pk()
    flag_id: Mapped[uuid.UUID] = fk("reservation_flag.id")
    method: Mapped[str]
    warned_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID] = fk("user_account.id")
    recorded_at: Mapped[datetime] = now()


class ConditionRecord(Base):
    __tablename__ = "condition_record"
    id: Mapped[uuid.UUID] = pk()
    loan_id: Mapped[uuid.UUID] = fk("loan.id")
    stage: Mapped[str]
    result: Mapped[str]  # 'not_recorded' only for backdated entries
    note: Mapped[str | None]
    recorded_by: Mapped[uuid.UUID] = fk("user_account.id")
    recorded_at: Mapped[datetime] = now()
    __table_args__ = (
        UniqueConstraint("loan_id", "stage"),
        one_of("stage", "out", "in"),
        one_of("result", "no_issue", "issue", "not_recorded"),
    )


class LoanTextVersion(Base):
    __tablename__ = "loan_text_version"
    id: Mapped[uuid.UUID] = pk()
    kind: Mapped[str]
    language: Mapped[str]
    number: Mapped[int]  # es and ca publish together with one number
    content: Mapped[str]
    published_by: Mapped[uuid.UUID] = fk("user_account.id")
    published_at: Mapped[datetime] = now()
    __table_args__ = (
        UniqueConstraint("kind", "language", "number"),
        one_of("kind", "privacy_notice", "loan_rules", "general_safety"),
        one_of("language", "es", "ca"),
    )


class Acknowledgement(Base):
    __tablename__ = "acknowledgement"
    id: Mapped[uuid.UUID] = pk()
    member_id: Mapped[uuid.UUID] = fk("member.id")
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    text_version_ids: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(
        LoanTextVersion.__table__.c.id.type))  # validated by Loan Text Module
    safety_version_id: Mapped[uuid.UUID] = fk("tool_safety_version.id")
    language: Mapped[str]
    capture_method: Mapped[str]
    captured_by: Mapped[uuid.UUID] = fk("user_account.id")
    occurred_at: Mapped[datetime]
    entered_at: Mapped[datetime] = now()
    __table_args__ = (one_of("capture_method", "own_device", "volunteer_device",
                             "assisted", "paper"),)


class SafetyReport(Base):
    __tablename__ = "safety_report"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    kind: Mapped[str]
    channel: Mapped[str]
    description: Mapped[str]
    status: Mapped[str] = mapped_column(default="open")  # projection of status events
    responsible_account_id: Mapped[uuid.UUID | None] = fk_opt("user_account.id")
    reported_by: Mapped[uuid.UUID] = fk("user_account.id")
    occurred_at: Mapped[datetime]
    entered_at: Mapped[datetime] = now()
    __table_args__ = (one_of("kind", "fault", "safety"), one_of("status", "open", "addressed"))


class ToolStatusEvent(Base):
    __tablename__ = "tool_status_event"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    report_id: Mapped[uuid.UUID | None] = fk_opt("safety_report.id")
    event: Mapped[str]
    block_status: Mapped[str | None]
    reason: Mapped[str | None]
    actor_id: Mapped[uuid.UUID] = fk("user_account.id")
    at: Mapped[datetime] = now()
    __table_args__ = (one_of("event", "blocked", "assigned", "report_addressed",
                             "released", "retired"),)


class ConflictRecord(Base):
    __tablename__ = "conflict_record"
    id: Mapped[uuid.UUID] = pk()
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    kind: Mapped[str]
    record_refs: Mapped[list[dict[str, Any]]] = mapped_column(JSONB)
    urgent_safety: Mapped[bool] = mapped_column(default=False)
    outage_created: Mapped[bool]
    opened_at: Mapped[datetime] = now()
    resolved_at: Mapped[datetime | None]
    resolved_by: Mapped[uuid.UUID | None] = fk_opt("user_account.id")
    resolution: Mapped[str | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (Index("ix_conflict_open", "tool_id",
                            postgresql_where=text("resolved_at IS NULL")),)


class ReminderDelivery(Base):
    __tablename__ = "reminder_delivery"
    id: Mapped[uuid.UUID] = pk()
    loan_id: Mapped[uuid.UUID | None] = fk_opt("loan.id")
    reservation_id: Mapped[uuid.UUID | None] = fk_opt("reservation.id")
    kind: Mapped[str]
    scheduled_at: Mapped[datetime]
    unique_key: Mapped[str] = mapped_column(unique=True)  # subject:kind:scheduled_at
    status: Mapped[str] = mapped_column(default="pending")
    provider_message_id: Mapped[str | None] = mapped_column(index=True)
    accepted_at: Mapped[datetime | None]
    bounced_at: Mapped[datetime | None]
    error_code: Mapped[str | None]
    __table_args__ = (
        CheckConstraint("num_nonnulls(loan_id, reservation_id) = 1", name="ck_subject"),
        one_of("kind", "due", "overdue_1", "overdue_2", "collection"),
        one_of("status", "pending", "sending", "accepted", "delivered", "bounced", "failed",
               "unknown", "no_email", "cancelled", "suppressed"),
        Index("ix_reminder_pending", "scheduled_at",
              postgresql_where=text("status = 'pending'")),
    )


class ProviderEvent(Base):
    __tablename__ = "provider_event"
    event_id: Mapped[str] = mapped_column(primary_key=True)
    message_id: Mapped[str] = mapped_column(index=True)
    event_type: Mapped[str]
    occurred_at: Mapped[datetime]


class CorrectionOrDispute(Base):
    __tablename__ = "correction_or_dispute"
    id: Mapped[uuid.UUID] = pk()
    target_type: Mapped[str]
    target_id: Mapped[uuid.UUID] = mapped_column(index=True)
    kind: Mapped[str]
    original_value: Mapped[dict[str, Any]] = mapped_column(JSONB)
    proposed_value: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    reason: Mapped[str]
    outcome: Mapped[str | None]
    outcome_reason: Mapped[str | None]
    raised_by: Mapped[uuid.UUID] = fk("user_account.id")
    decided_by: Mapped[uuid.UUID | None] = fk_opt("user_account.id")
    raised_at: Mapped[datetime] = now()
    decided_at: Mapped[datetime | None]
    version: Mapped[int] = mapped_column(default=1)
    __mapper_args__ = {"version_id_col": version}
    __table_args__ = (one_of("kind", "correction", "dispute"),)


class DataRequest(Base):
    __tablename__ = "data_request"
    id: Mapped[uuid.UUID] = pk()
    member_id: Mapped[uuid.UUID] = fk("member.id")
    action: Mapped[str]
    decision: Mapped[str]
    reason: Mapped[str]
    scope: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    state: Mapped[str] = mapped_column(default="pending")
    decided_by: Mapped[uuid.UUID] = fk("user_account.id")
    created_at: Mapped[datetime] = now()
    completed_at: Mapped[datetime | None]
    __table_args__ = (one_of("state", "pending", "partial_failure", "completed", "refused"),)


class LedgerEntry(Base):
    __tablename__ = "ledger_entry"
    id: Mapped[uuid.UUID] = pk()
    sequence: Mapped[int] = mapped_column(unique=True)  # from a DB sequence
    action: Mapped[str]  # erase|block|restrict|lift|access_revoke|safety_block
    subject_id: Mapped[uuid.UUID]
    scope: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)  # no direct identifiers
    decided_at: Mapped[datetime]
    stored_off_host_at: Mapped[datetime | None]


class RetentionSetting(Base):
    __tablename__ = "retention_setting"
    record_class: Mapped[str] = mapped_column(primary_key=True)
    period_days: Mapped[int | None]
    action: Mapped[str | None]
    approval_ref: Mapped[str | None]
    enabled: Mapped[bool] = mapped_column(default=False)
    __table_args__ = (CheckConstraint(
        "NOT enabled OR (period_days IS NOT NULL AND action IS NOT NULL "
        "AND approval_ref IS NOT NULL)", name="ck_approved"),)


class AuditEvent(Base):
    __tablename__ = "audit_event"
    id: Mapped[uuid.UUID] = pk()
    actor_id: Mapped[uuid.UUID | None]  # null for system jobs
    action: Mapped[str]
    target_type: Mapped[str]
    target_id: Mapped[uuid.UUID | None] = mapped_column(index=True)
    support_grant_id: Mapped[uuid.UUID | None]
    details: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)  # allow-listed keys
    at: Mapped[datetime] = mapped_column(server_default=func.now(), index=True)


class SupportGrant(Base):
    __tablename__ = "support_grant"
    id: Mapped[uuid.UUID] = pk()
    operator_id: Mapped[uuid.UUID] = fk("user_account.id")
    authorised_by: Mapped[uuid.UUID] = fk("user_account.id")
    reason: Mapped[str]
    starts_at: Mapped[datetime] = now()
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
    __table_args__ = (CheckConstraint(
        "expires_at > starts_at AND expires_at <= starts_at + interval '24 hours'",
        name="ck_grant_length"),)


class Job(Base):
    __tablename__ = "job"
    id: Mapped[uuid.UUID] = pk()
    kind: Mapped[str]
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB)  # IDs only
    dedupe_key: Mapped[str] = mapped_column(unique=True)
    run_after: Mapped[datetime] = now()
    attempts: Mapped[int] = mapped_column(default=0)
    locked_until: Mapped[datetime | None]
    state: Mapped[str] = mapped_column(default="queued")
    __table_args__ = (Index("ix_job_ready", "run_after",
                            postgresql_where=text("state = 'queued'")),)


class IdempotencyKey(Base):
    __tablename__ = "idempotency_key"
    actor_id: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    operation: Mapped[str] = mapped_column(primary_key=True)
    key: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    request_hash: Mapped[str]  # keyed HMAC of method, path and body
    status_code: Mapped[int | None]
    result_id: Mapped[uuid.UUID | None]
    expires_at: Mapped[datetime]


# Conditional models (add only when the story is funded)
class ImportBatch(Base):  # Should: US-012, US-013
    __tablename__ = "import_batch"
    id: Mapped[uuid.UUID] = pk()
    file_hash: Mapped[str] = mapped_column(unique=True)
    rows: Mapped[list[dict[str, Any]]] = mapped_column(JSONB)
    created_by: Mapped[uuid.UUID] = fk("user_account.id")
    committed_at: Mapped[datetime] = now()


class TaskTiming(Base):  # Should: US-033; deliberately has no person identifier
    __tablename__ = "task_timing"
    id: Mapped[uuid.UUID] = pk()
    task: Mapped[str]
    duration_ms: Mapped[int]
    recorded_on: Mapped[date]


class SignedDocument(Base):  # Could: US-049, US-050
    __tablename__ = "signed_document"
    id: Mapped[uuid.UUID] = pk()
    member_id: Mapped[uuid.UUID] = fk("member.id")
    loan_id: Mapped[uuid.UUID | None] = fk_opt("loan.id")
    object_key: Mapped[str] = mapped_column(unique=True)
    allowed_account_ids: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    uploaded_by: Mapped[uuid.UUID] = fk("user_account.id")
    uploaded_at: Mapped[datetime] = now()
```

CSV preview saves nothing. The import call sends the previewed rows and file hash again; the server revalidates them before creating an ImportBatch. Generated export files are tracked by a `job` row and an expiring Object Store key.

### 3.2 `data-models/schemas.py` (Pydantic v2)

These are the core command schemas. The OpenAPI document lists the rest. FastAPI-generated OpenAPI must be checked against §2.2 in CI.

```python
from datetime import date
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

BlockStatus = Literal["broken", "under_repair", "unsafe"]
Condition = Literal["no_issue", "issue"]


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ReservationCreate(Command):
    tool_id: UUID
    collection_date: date
    member_id: UUID | None = None  # forced to own ID for members


class ReportCreate(Command):
    kind: Literal["fault", "safety"]
    channel: Literal["in_person", "phone", "email", "paper", "application", "other"]
    description: str = Field(min_length=1, max_length=2000)
    block_status: BlockStatus | None = None
    # SafetyService enforces the role-dependent block rule for kind="safety".


class CheckoutCreate(Command):
    tool_id: UUID
    member_id: UUID
    source: Literal["reservation", "walk_in"]
    reservation_id: UUID | None = None
    due_date: date
    acknowledgement_id: UUID
    condition: Condition
    condition_note: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def check_source(self) -> Self:
        if (self.source == "reservation") != (self.reservation_id is not None):
            raise ValueError("reservation_id must be set only for reservation loans")
        return self


class ReturnCreate(Command):
    condition: Condition
    condition_note: str | None = Field(default=None, max_length=1000)
    returned_by_other_note: str | None = Field(default=None, max_length=500)
    report: ReportCreate | None = None  # saved in the same transaction


class Resolved(Command):
    report_id: UUID
    note: str = Field(min_length=1, max_length=1000)


class ReleaseCreate(Command):
    reason: str = Field(min_length=1, max_length=1000)
    resolutions: list[Resolved]  # must equal the open report set, checked under tool lock
```

### 3.3 Key transaction rules
| Operation | Rule |
|---|---|
| Check-out | The acknowledgement must match the person and tool, use the current text versions, and be unused. The borrower must be adult-eligible and permitted by privacy state. Otherwise return `acknowledgement_stale` or the relevant refusal. |
| Return | Close the loan, save the condition, release the allocation, cancel pending reminders and apply any report and block together. |
| Safety report | A safety report always blocks. If a member submits it (Should), the status is `unsafe`. A volunteer's fault report blocks if a status is selected. An on-loan tool also prompts a borrower warning. |
| Release | Every open report must be addressed. A report added concurrently causes `409`. Flags remain open. |
| Retire | Refused while on loan. Future reservations are flagged. |
| Eligibility loss | Future reservations are flagged. |
| Due-date correction | Recheck availability, cancel old pending reminders and create or reactivate those for the new date. A conflict from correcting a planned date is refused. A correction stating what physically happened is saved and flagged. |
| Backdated entry | Keep event and entry times. Reject impossible sequences. Record a missing acknowledgement as null. A paper loan of a blocked tool opens an urgent safety conflict. A duplicate `paper_ref` is refused. |

A job opens flags for newly overdue or missed reservations. The reservation list also calculates these states at read time, so delayed jobs do not hide them.

---

## 4. External Integrations
See `integrations/` for integration specs. No provider has been selected. **Provider rate limits, prices, locations, terms and features were not checked for this draft** and must be verified before selection.

| Service | Protocol | Auth Method | Failover Strategy |
|---------|----------|-------------|-------------------|
| Hosting and database (EEA preferred) | Provider-specific; PostgreSQL over a private network | Provider accounts with MFA; per-installation DB roles | No automatic failover. Restore to a new host within 1 business day; paper fallback meanwhile |
| Transactional email | HTTPS API and signed webhooks | Per-installation API key where supported; webhook signature | Bounded retries, circuit breaker, manual contact list |
| Object Store | S3-compatible HTTPS | Credentials limited to the installation prefix | Short retry; photo failure does not block lending; documents and exports fail closed |
| Backup Store | S3-compatible HTTPS, separate from production host and account **(design proposal)** | Upload-only host credential; separate restore credential | Retry and alert. A second provider is not planned |
| Restore Ledger Store | S3-compatible HTTPS, separate from database backups, versioned | Write-only application credential; separate restore credential | Privacy actions stay pending if unavailable; safety blocks never wait for it |
| Uptime and heartbeat monitoring | HTTPS | Secret heartbeat URLs or tokens | Provider's alerts; manual health check in the session checklist |
| Error monitoring | HTTPS SDK | Project ingest key | Send asynchronously and drop on failure; keep local logs |
| Domain and DNS | DNS | Two administrators with MFA | Documented zone export and registrar recovery |
| Identity provider (optional, not designed) | OpenID Connect | Not applicable | Built-in authentication is used |
| Label printing | Printable PDF | None | Reprint the same codes; write the code by hand |

Each service needs an owner, data terms where relevant, an exit route, a project-owned account, two authorised administrators and MFA.

### 4.1 `integrations/email.md`
- **Interface:** `EmailGateway.send(message, idempotency_key)` and `parse_webhook(headers, body)`, so the provider can be replaced.
- **Timeouts:** 3 s to connect and 10 s total **(design proposal)**. No user request waits for the provider.
- **Retries:** for failures known not to have been accepted, retry after about 1, 5 and 15 minutes, then every 30 minutes, with jitter. Obey `Retry-After`. Stop reminder retries after 24 hours **(design proposal)** and list the failure. Alert before an unaccepted reminder passes 1 hour late; 45 minutes is proposed.
- **Circuit breaker:** open after 5 consecutive transient failures; probe after 2 minutes **(design proposal)**. Jobs stay queued.
- **Duplicate prevention:** commit `sending` before the call. If a timeout or crash leaves the result unclear, retry only if the provider guarantees idempotency for that period. Otherwise mark `unknown`, alert and list it for manual follow-up. This prefers a missed email to a duplicate.
- **Final check:** immediately before sending, skip returned or cancelled subjects, changed schedules and recipients excluded by privacy state. A return during the provider call can still cross with an email.
- **Webhooks:** verify the signature over the raw body, check timestamp where supported, and deduplicate by event ID. Out-of-order events must not turn `bounced` back into `accepted`. An early event is stored and matched later.
- **Schedule (proposed by the PRD):** day before due, day after due and one week after the first overdue reminder. The send time is 09:00 local **(design proposal)**. If a loan is made after the due-reminder time, send at once only while it is not yet due; mark this separately in timeliness measures.
- **Catch-up:** do not send a due reminder after the loan is overdue. If both overdue reminders were missed, send only the latest.
- **Content:** bilingual versioned templates in the recipient's language, no promotion and minimal data. Turn off open and click tracking.
- **Authentication:** SPF, DKIM and DMARC.
- **No email:** list the borrower for manual contact as soon as the loan is created.
- **Account email:** create the token when sending, so no raw token is stored in the Job Queue.

### 4.2 `integrations/object-storage.md`
- Buckets are private and use TLS and encryption at rest. Files are served through authorised API calls.
- Use two quick retries with short timeouts. After repeated failures, pause storage calls for 1 minute.
- **Photos:** limit upload size and pixel count, decode an allow-list of formats, re-encode without metadata and keep only the resized image.
- **Replacement and deletion:** use new keys and queue deletion of the old object. Include live photos in encrypted backups or a protected replica with the approved deletion period.
- **Exports:** expire after 24 hours **(design proposal; controller decides)**. The API enforces expiry even if deletion is delayed. Neutralise spreadsheet formulas in CSV.
- **Signed documents (Could):** log every access. File scanning and retention must be designed before this story is built.

### 4.3 `integrations/backup-and-ledger.md`
- **Schedule:** run `pg_dump` for each database every 12 hours **(design proposal)** to leave a margin within the 24-hour loss limit. Alert if the newest verified backup is older than 18 hours.
- **Encryption:** encrypt before upload with public-key encryption, for example `age`. Keep restore keys off the host and available to both the developer and backup technical contact.
- **Retention:** 30 or 35 days must be chosen before real data. Storage versioning and backups must not extend it unintentionally.
- **Ledger contents:** pseudonymous IDs, action, scope and sequence. Keep entries at least as long as any recoverable backup that needs them.
- **Privacy decision order:** commit a pending request and entry, which immediately hides data when the decision requires it. Write and confirm the off-host entry, apply irreversible changes, then mark complete. A restored `lift` is honoured only in sequence.
- **Design additions:** the ledger also records access revocations and safety blocks, so a restore does not revive removed access or drop a known block. A safety block commits even if the off-host write fails. Replay does not automatically release a block; an authorised person must release it again. A block that never reached the ledger comes from the fallback records.

### 4.4 `integrations/monitoring.md`
Send heartbeats from the scheduler, reminder sweep, retention run, backup and restore test. The monitoring service must be outside the production host. Error events use an allow-list, with request bodies, cookies, headers, query strings, local variables and user identity removed. A monitoring failure never blocks a user action.

---

## 5. Security Design
- Authentication: JWT / OAuth2 / API Keys — **opaque server-side session cookies; no JWT or user API keys.** This supports immediate revocation and idle expiry. Provider API keys are used only for integrations.
- Authorization: RBAC / ABAC — **RBAC with explicit permissions and ownership rules**, enforced in the API and domain services, with deny by default.
- Encryption: At rest / In transit — **encrypted storage for database, files and backups; TLS 1.2 minimum, 1.3 preferred.**
- Secrets management: **per-installation runtime secret files, readable only by the relevant service; encrypted copies in an access-controlled secrets store or SOPS with `age`**. No secrets in source code or images.

### Authentication and sessions
- Hash passwords with Argon2id. Require at least 12 characters and reject known common passwords **(design proposal)**.
- Use random session and account tokens and store only their hashes. Cookies are `__Host-`, `Secure`, `HttpOnly` and `SameSite=Lax`.
- Rotate sessions after sign-in and MFA. Revoke them after recovery, role changes or access removal. Check account state on every request.
- Idle expiry is 12 h for members, 8 h for volunteers and 30 min for administrators, with a 7-day maximum **(PRD proposals)**.
- After five failures, delay attempts for 15 minutes. Also rate-limit by source address in PostgreSQL and at the Edge Proxy. Account delays can be abused to lock someone out, so test and monitor this.
- Sign-in and recovery return uniform messages. Send recovery email asynchronously to reduce timing differences.
- Invitations expire after 72 hours and recovery tokens after 30 minutes **(design proposals)**. Both are single-use.
- MFA uses TOTP with replay protection and one-time recovery codes. Administrators and operator accounts must use it. A partial session can only use `/api/auth/mfa`, session sign-out and session status.
- Password recovery does not bypass MFA. Losing every factor for the last administrator needs a logged operator procedure with independent identity verification.
- The privacy notice is public and linked on every screen that collects data from a person, including invitation acceptance, fault reports and disputes. Assisted collection shows or reads it to the person.

### Authorisation
| Capability | Member | Volunteer | Administrator | Operator |
|---|---|---|---|---|
| Catalogue and availability without identities | Yes | Yes | Yes | Only under grant |
| Own reservations and acknowledgements | Yes | Assist others | Assist others | No |
| Members, catalogue, handovers, safety recording, fallback | No | Yes | Yes | No writes |
| Release blocked tool; view records | No | If granted | Yes | No release |
| Access, rules, texts, data requests, retention, exports | No | No | Yes | No |

Operator access is read-only through an active `SupportGrant`, limited to what the support case needs, and logged. Administrators cannot remove or demote the last administrator; lock the administrator set during this check. Tests cover every endpoint and role, object ownership, privacy state and access with another installation's cookie.

**Important limit:** application support grants do not control an operator with host, database or provider access. That access needs named accounts, MFA, least privilege, logging and the controller-approved operating procedure. Do not describe the application grant as preventing infrastructure access.

### Application and data protection
- Validate input strictly, use parameterised queries, escape output and set a restrictive Content Security Policy, HSTS, `Referrer-Policy: no-referrer` and a same-origin camera policy.
- Use `Cache-Control: no-store` for personal responses and files. No service worker caches application data.
- Label codes use 8 random characters from an unambiguous 31-character set **(design proposal)**. A scanned link contains only the code and requires sign-in. A code is not an access secret.
- Encrypt TOTP secrets with an application key in addition to storage encryption. Storage encryption alone does not protect data from a compromised running host.
- Each installation uses separate application, privacy, migration and backup database roles. None of the application roles can connect to another installation's database. The privacy role is used only by Privacy Operations code and jobs.
- Logs contain request ID, route template, status and duration. They contain no bodies, cookies, query strings, names or email addresses. This matters because member search queries can contain names. Any source IP security log needs an approved purpose and retention period.
- Free-text fields warn against health details. The safety form states that it is not an emergency channel.
- Pin and scan dependencies and images, scan for secrets, and set patch response times before the pilot.

---

## 6. Infrastructure
- Cloud provider: **Not selected.** Use an EEA-located virtual machine and storage where possible, subject to price, terms, remote-access and transfer checks.
- Container orchestration: **Docker Compose**; one project per installation plus a shared infrastructure project. No Kubernetes.
- CI/CD pipeline: **GitHub Actions and versioned container images (design proposal)**, with manual production approval.
- Monitoring: external uptime and heartbeat checks, scrubbed error tracking and host/database capacity checks.
- Logging: structured JSON with the fields allowed in §5; rotation and approved retention.

### Deployment topology
- **Shared:** Edge Proxy (for example Caddy) and PostgreSQL, with PostgreSQL not publicly reachable.
- **Per installation:** one `api` and one `worker` container from the same non-root image, separate network access, secrets and storage prefixes.
- **Web Client:** built once and served as static files by the Edge Proxy.
- **Environments:** local, CI, staging with made-up data and production. Production data is never copied elsewhere.
- **Single points of failure:** one host and one PostgreSQL server affect every installation. NFR-010's 99.0% objective is not demonstrated by this design and there is no 24/7 cover.
- **Cost:** not estimated here. Measure memory and database use with one installation and simulate 20 before relying on the per-point figures.

### CI/CD
1. Run lint, type checks and unit tests for Python and TypeScript.
2. Run integration tests on real PostgreSQL: concurrent reservations and check-outs, safety-block races, release races, idempotent retries and migrations.
3. Run the role matrix, cross-installation, privacy-state, reminder duplicate and restore-ledger tests.
4. Check OpenAPI compatibility, Spanish and Catalan key completeness and placeholders, and automated accessibility rules. Manual WCAG testing and translation review remain necessary.
5. Scan dependencies, images and secrets; build one immutable image.
6. Deploy to staging and run smoke tests.
7. After approval, back up, migrate and upgrade each installation, stopping on the first failure. Use backward-compatible expand-and-contract migrations. Roll back the image where compatible; do not restore a database as a routine rollback.

For the product repository, `make check` must also cover any implemented application tests.

### Operations Toolkit
- **Setup and upgrade:** document manual steps for the pilot. Scripted setup and upgrade is US-070 (Should), required before expansion. The steps above that need automation must be costed accordingly.
- **Backup and restore:** scripted and Must (US-067).
- **Restore sequence:**
  1. Fence off the failed installation. Start the target in `restore_closed` mode, with user traffic, webhooks and workers disabled.
  2. Restore database and files.
  3. Revoke all sessions and account tokens.
  4. Retrieve and verify the ledger, including sequence gaps. Replay erasures, restrictions, blocks, lifts, access revocations and safety blocks. Reconcile access changes against the administrator's current list.
  5. Run approved retention rules.
  6. Reconcile reminders using provider records. If sending cannot be ruled out, mark the affected reminder `suppressed` or `unknown` and list it for manual follow-up. This includes reminders created after the backup.
  7. Run invariant checks. If ledger replay or its completeness cannot be verified, **stay closed**.
  8. Open restricted volunteer access for fallback reconciliation. Keep affected tools on paper safety hold until newer safety reports and blocks are entered. Lending resumes only after this and conflict checks.
- Test restore before the pilot and quarterly. The backup technical contact performs it without developer help. Provider webhooks missed during restore need replay or manual reconciliation.

### Fallback Module
Generate a printable, self-contained HTML copy with generation time, current loans, reservations, blocked tools, tool codes, dates and minimum borrower identity. Exclude contacts and history unless approved. Log every generation. The paper procedure controls refresh, new safety holds, secure storage and destruction.

### Monitoring and alerts
| Signal | Proposed alert |
|---|---|
| Uptime | Two failed checks, checked every minute |
| API errors | Error rate over 5% for 5 minutes with at least 10 requests, plus new unhandled exception types |
| Scheduler | No 5-minute heartbeat for 15 minutes |
| Reminders | Failed or missed sweep, oldest due item over 45 minutes, any `unknown`, or acceptance below 95% |
| Bounces | Each permanent bounce appears in the application; alert the operator on unusual volume |
| Backups | Failed run or newest verified copy over 18 hours old |
| Restore and retention | Any failed or partial run, or an overdue scheduled run |
| Ledger | Any entry not stored off-host within 5 minutes |
| Capacity | Disk over 75%, database connections over 75%, sustained memory pressure |

Operator and urgent-session contacts must be named before the pilot.

---

## 7. Performance Considerations
- Expected load: per installation, **30 concurrent users, 5 requests per second and up to 500 tools (PRD proposed test targets, not demand estimates)**. If all 20 reached this together, the host would receive 100 requests per second. Test this separately; it is a stress assumption, not forecast demand.
- Bottlenecks: shared database connections, host memory, availability queries, password hashing, image processing, exports, backups and the venue's mobile connection.
- Caching strategy: no data cache. Cache versioned static assets for a long period. Do not cache availability or personal responses.
- Database indexing: constraints and indexes are shown in §3.1.

### NFR-001 test definition (design proposal)
- **Connection:** 1.6 Mbit/s down, 750 kbit/s up and 150 ms round-trip time.
- **Client:** a representative mid-range Android phone, also checked on current iOS. Record device and browser versions.
- **Data:** 500 tools, 1,000 members, 20,000 loans and 2,000 future reservations.
- **Load:** the per-installation target for 30 minutes, with a realistic read/write mix and deliberate contention.
- **Measures:** 95th percentile from user action to usable catalogue or availability under 2 s; confirmed reservation, check-out or check-in under 3 s. Measure first visit and later visits separately.
- **Server budget:** p95 under 300 ms for reads and 500 ms for writes.
- **Client budget:** initial compressed JavaScript and CSS under 200 KB. Load scanning code only when used.

### Query and processing design
- Paginate the catalogue. Load photo thumbnails lazily.
- Fetch availability for at most 90 days using a fixed number of queries for allocations, open loans, blocks and conflicts. This limit is not a booking rule.
- Use the allocation GiST constraint for overlap checks; `tool_id` and state indexes support related reads. Use trigram search on names and exact unique lookup on codes. Add indexes only after checking query plans.
- Keep external calls outside database transactions.
- Set lock and statement timeouts. A timeout returns an unconfirmed or failed result, never success.
- Start with at most 5 database connections per installation across API and worker, without overflow: about 100 across 20. Set the server limit above this with room for migrations, backups and monitoring, and load-test it.
- Limit concurrent password hashing and image processing. Run exports and retention in batches in the Job Worker. Stagger backups.

### Handover time (NFR-013)
Use one screen per primary action, preserve entered data after errors and keep typed entry available. A `no_issue` condition takes one explicit tap. The server never preselects it. Time acknowledgement separately and as part of the total until the 30 s definition is agreed. API speed does not show that the human task targets are met; timed tests are required.

### Pilot measures
US-045 calculates measures from operational records. Physical completeness also needs weekly manual checks. Assisted reservations are reported separately. If US-045 is not built, use the documented T-13 method. Task timings contain no person ID.

### Dependencies and suggested build order
1. PostgreSQL, migrations, Identity Module, authorisation, Audit Module, Localisation Module and the privacy notice. Start CI, backups and monitoring here.
2. Member Module, then Catalogue Module and safety text.
3. Availability Engine with lending rules and concurrency tests.
4. Loan Text Module, then Lending Module.
5. Safety Module and basic reservation flags.
6. Reservation Module.
7. Job Worker's reminder flow and Notification Module. A minimal worker and account email are needed earlier, in step 1.
8. Records Module and Privacy Operations Module, including the Restore Ledger Store.
9. Fallback Module, full restore rehearsal and Support Access Module.

Privacy-state checks and ledger interfaces must be designed from the start.

---

## 8. Technical Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| The 42 Must stories do not fit one developer's 8-week build | Missed pilot or unsafe shortcuts | Developer estimate before the gate; follow PRD §8 to extend with funding, re-scope through revised documents or stop. Do not cut safety, privacy or recovery |
| PRD and BRD approval is not established | Design may rest on content that changes | Owner reviews the exact bytes; recheck this design after changes |
| A code path bypasses availability locking | Double allocation or lending a blocked tool | One writer component, database overlap constraint, concurrency tests. The constraint alone does not enforce blocks or overdue status |
| Records differ from physical reality, including during outages | Wrong availability or unsafe loan | Paper holds, weekly checks, backdated entry, conflict blocking and rehearsal |
| A restore loses recent data or safety blocks | Unsafe lending or inconsistent history | Closed restore, ledger replay, paper reconciliation before lending |
| Restore Ledger Store is unavailable, incomplete or behind | Removed data or access could reappear | Confirmed writes for privacy decisions, sequence verification, alerts and fail-closed restore. Access revocations and safety blocks apply immediately but may await off-host storage; reconcile manually |
| One shared host fails or is compromised | All installations are affected | Off-host backups, separate credentials, hardening and restore drills. Reassess shared hosting before expansion |
| Single developer and no continuous cover | Slow incident response | Named backup contact, tested runbooks and urgent session contact |
| Email timeout, bounce or provider outage | Missed or late reminder; NFR-012 may fail | Safe retries, `unknown` state, alerts and manual list. Verify provider idempotency support |
| Members lack email | No automated reminder; sign-in and recovery may not work | Assisted registration and manual follow-up. Resolve the account route before building it |
| Lending-rule semantics are unsettled | Rework in reservations and constraints | Confirm collection window, late and early collection, missed handling and shorter walk-ins in discovery |
| Assisted acknowledgement is not legally acceptable | Handover flow may exclude some borrowers or need redesign | Qualified review before real loans; never treat it as a waiver |
| Free text or retained history contains personal or health data | Privacy harm or incomplete erasure | Warnings, minimal fields, tested erasure map and controller-approved retention |
| Volunteer accounts have no mandatory MFA | A stolen password exposes member data and handover actions | Decide in security review. This design supports MFA for volunteers, especially those with extra permissions |
| Infrastructure access sits outside application support grants | Operator access may not be authorised or visible to the controller | Procedural controls, provider logs, MFA and agreed access terms |
| Member safety reports are misused (Should) | Tools are blocked unnecessarily | Signed-in access, rate limits, attribution and authorised release |
| Camera, connectivity or handover times fail | Volunteers stop keeping records | Typed entry, early device and site tests; review scanning promotion and re-estimate |
| OpenAPI and schemas are incomplete or drift | Inconsistent implementation | Finish generic contracts before each story, validate the spec and compare it in CI |

### Epic traceability
| Epic | Main components | Endpoint groups | Main entities |
|---|---|---|---|
| E01 | Identity, Member, Loan Text | Auth, Access, Member, Text APIs | UserAccount, Session, AccountToken, Member, LoanTextVersion |
| E02 | Catalogue, Media | Catalogue API | Tool, ToolSafetyVersion, ImportBatch |
| E03 | Availability Engine, Reservation, Notification | Reservation API | LendingRules, Reservation, Allocation, ReservationFlag, ReminderDelivery |
| E04 | Lending, Loan Text, Availability Engine, Catalogue | Lending, Text, Catalogue APIs | Loan, ConditionRecord, Acknowledgement, TaskTiming |
| E05 | Safety, Availability Engine, Reservation | Safety, Reservation APIs | SafetyReport, ToolStatusEvent, ReservationFlag, WarningRecord |
| E06 | Lending, Notification, Job Worker | Lending, Notification APIs | ReminderDelivery, ProviderEvent, Job |
| E07 | Records, Audit, Media | Records API | CorrectionOrDispute, AuditEvent, SignedDocument |
| E08 | Privacy Operations, Member, Records | Privacy API | DataRequest, LedgerEntry, RetentionSetting |
| E09 | Fallback, Availability Engine, Loan Text, Safety | Fallback API | Loan, Allocation, Acknowledgement, ConflictRecord |
| E10 | Localisation, Support Access, Operations Toolkit, Job Worker, Restore Ledger Store | Platform API | SupportGrant, AuditEvent, LedgerEntry, Job |

### Decisions needed before affected work starts
- All applicable PRD §10 questions remain open, including approval, scope and funding.
- Confirm these design choices: a TypeScript client, session cookies, no Redis or broker, late-collection behaviour, 12-hour backups and the extra ledger entries.
- Confirm every value marked **(design proposal)** and the endpoints marked †.
- Define the allowed missed-collection rules, volunteer MFA, non-email account recovery and fallback contents.

---

**Notes on this draft (not part of the template):**
- **Not saved:** I returned the design here and changed no files. A design already exists at `05-technical-design/architecture/tool-library-technical-design.md`. I didn't open or compare it, because this draft uses the supplied PRD as its source.
- **Approval:** the request calls the PRD approved, but `review/tool-library.json` doesn't exist here. Treat this as a draft until the owner approves the PRD.
- **Not verified:** I haven't validated the OpenAPI YAML or run the Python models, and I didn't run `make check`. The spec reuses blocks through YAML anchors, so run it through an OpenAPI validator before using it.
- **Stories:** if you replace the existing design, check the phase 06 stories against the component, endpoint group and entity names here.
- **Saving it:** I can save this as a `.draft.md` and split out the spec, models and integration files, then validate them.
