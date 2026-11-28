# Technical Design: Tool Library

## Document Control
- **Version:** 1.0
- **Date:** 2026-11-28
- **Author:** AI-drafted (Claude). Technical owner and Engineering Lead to be named.
- **PRD Reference:** [04-prd/tool-library-prd.md](../../04-prd/tool-library-prd.md)
- **PRD Review:** Check the relevant gate and lane in `review/<product>.json`; approval binds both the declared artifact path and the exact PRD bytes.
  - **Checked 2026-11-28:** `review/tool-library.json` does not exist (`review/` holds only `EXAMPLE.json`), so I found **no recorded PRD approval**. The request calls the PRD approved, but treat this design as a draft until the gate says otherwise.
  - **PRD bytes designed against:** SHA-256 `86b24c06fe3e3c3be70a9bc7b89ef51c0562fa35ac270f5b558a31c4b18c4b9f`.
- **Authority:** This design approves no spending or build. Pilot build requires Gate A. Nothing here has been estimated.
- **Verification:** The OpenAPI, SQLAlchemy, Pydantic and SQL listings have **not** been parsed, run or tested. Performance and capacity figures are targets or assumptions, not measurements.
- **Conventions:** **(design)** marks a choice made here that the PRD does not settle. **(PRD-proposed)** marks a PRD proposal that this design adopts but that still needs confirmation.
- **File layout:** The template refers to `api-specs/`, `data-models/` and `integrations/`. This document does not create those files. Their contents are embedded in sections 2, 3 and 4 for later extraction.

---

## 1. Architecture Overview

Tool Library is a **modular monolith**: one FastAPI codebase, one mobile-first web client, one job runner and one PostgreSQL database per lending point. The proposed load of 25 concurrent users and 5 requests per second does not justify microservices. The hardest requirement is booking integrity, which is simplest to enforce inside one database.

Scaling happens in this order:
1. Add installations (plan for 20).
2. Add stateless API replicas.
3. Move the database server or busy installations to their own hosts.

```text
 Phone / desk browser                      External monitor (off-host)
        | HTTPS                                   | checks, heartbeats
        v                                         v
 +--------------+   static files   +------------------------------------+
 |  EdgeProxy   |----------------->| WebClient (SPA, es/ca, scanner)    |
 +------+-------+                  +------------------------------------+
        | /api/v1 (routed by hostname to one installation)
        v
 +---------------------------- ApiService ----------------------------+
 | IdentityAccess  MemberPrivacy  Catalogue  AllocationEngine         |
 | Lending  SafetyControl  Reminders  RecordsDataControl              |
 | Continuity  SupportLog  PilotEvidence  Localisation                |
 +------+--------------------------+-----------------------+----------+
        | SQL                      | objects               | ledger entries
        v                          v                       v
 +-----------------+         +-------------+      +-------------------+
 | PrimaryDatabase |         | ObjectStore |      | RecoveryLedger    |
 | data, job queue |         | photos, docs|      | (off-host)        |
 +--------+--------+         | exports     |      +-------------------+
          | claim jobs       +------+------+
          v                         |
 +-----------------+                |        +----------------------------+
 |   JobRunner     |                +------->| BackupAgent -> off-host    |
 +--------+--------+                         | encrypted backup storage   |
          v                                  +----------------------------+
   EmailGateway <---- signed webhooks (via EdgeProxy) ---- email provider

 OpsToolkit (scripts, runbooks) manages every box. Telemetry collects from all.
```

### Component Catalogue

| Component | Responsibility | Epics |
|---|---|---|
| `WebClient` | Mobile-first React/TypeScript single-page app **(design)**. Holds member, desk and coordinator views, on-device scanning, help pages and the safety reporting page. | E01–E07, E09; E08 (fallback list view) |
| `EdgeProxy` | TLS, static files, hostname routing, request size limits, coarse rate limits and security headers | E01, E08 |
| `ApiService` | FastAPI host for the modules below: validation, authorisation, transactions, idempotency and error format | E01–E10 |
| `IdentityAccess` | Invitations, sign-in, recovery, MFA, sessions, roles, permissions and support grants | E01, E08 |
| `MemberPrivacy` | Minimal member records, adult eligibility and privacy notice records | E01 |
| `Catalogue` | Tools, labels, search, photos, safety text and CSV import | E02 |
| `AllocationEngine` | The **only** writer of allocations. Handles availability, lending rules and reservation issues. | E03, E04, E05, E08 |
| `Lending` | Check-out, check-in, renewal, condition, acknowledgement, signed documents and loss | E04 |
| `SafetyControl` | Safety reports, blocks, warning targets, warnings and release | E05 |
| `Reminders` | Overdue list, reminder scheduling and status, reminder issues and follow-up | E06 |
| `RecordsDataControl` | History, disputes, corrections, audit, data requests, exports and erasure | E07 |
| `Continuity` | Fallback list, backdated entry, reconciliation and restore mode | E08 |
| `SupportLog` | Support contacts and time logging | E09 |
| `PilotEvidence` | Stock checks, timings, baselines and metric queries | E10 |
| `Localisation` | Spanish and Catalan message catalogues for the interface, email and printables | E09 and all member-facing epics |
| `JobRunner` | One worker process with a scheduler: reminders, email, exports, ledger shipping, expiry and retention | E01, E06–E08 |
| `PrimaryDatabase` | PostgreSQL: system of record, booking constraints and job queue | E01–E10 |
| `ObjectStore` | Private storage for photos, signed documents and export files | E02, E04, E07, E08 |
| `EmailGateway` | Provider adapter and webhook verification | E01, E06, E08 |
| `RecoveryLedger` | Off-host record of actions that a restore must reapply | E05, E07, E08 |
| `BackupAgent` | Encrypted off-host backups and restore verification | E08 |
| `OpsToolkit` | Set-up, upgrade, backup, restore, erasure and exit scripts, plus runbooks | E07, E08, E09 |
| `Telemetry` | Uptime, job heartbeats, errors, metrics and logs | E08 |

**Module rules:**
- Modules call each other through service interfaces.
- Only `AllocationEngine` writes the `Allocation` and `ReservationIssue` entities.
- Each request that changes state uses one database transaction. The change, its audit event, any queued job and its idempotency record commit together.
- No external network call happens while a tool lock is held.

### Components
- **API Layer:** FastAPI (Python 3.12+), Pydantic v2, SQLAlchemy 2.x, Alembic. Synchronous endpoints and sessions are sufficient at this load **(design)**.
- **Database:** PostgreSQL 16+ with `btree_gist` and `pg_trgm`. It is needed for range exclusion constraints. MongoDB is not used.
- **Cache:** No Redis in v1 **(design)**. Availability must be current, load is small, and sessions, rate limits and idempotency records fit in PostgreSQL. Revisit if measurements show database contention.
- **Queue:** A PostgreSQL `Job` table claimed with `FOR UPDATE SKIP LOCKED`; no Celery or RabbitMQ **(design)**. This lets a business change and its job commit atomically. Delivery is at-least-once, so every handler must be idempotent.
- **External APIs:** Transactional email, S3-compatible object storage, off-host backup storage, uptime, job and error monitoring, and DNS. No vendor is selected. There is no external identity provider in v1.

### Key Data Flows

**Allocation write** (reserve, check-out, renew or change):
1. Reserve the idempotency key. A completed key returns the original result.
2. Lock the `Member` row, then the `Tool` row, using `FOR NO KEY UPDATE`. Always use this order.
3. Check permission, eligibility, tool state, open blocks, open or overdue loans, lending rules and, for check-out, reservation issues and acknowledgements.
4. Write the `Allocation`. Database constraints and a trigger check again.
5. Write the domain record, audit event, jobs and idempotency result, then commit.
6. Map a constraint violation to `409` with a specific reason code.

**Check-in with a safety concern:** lock the tool, close the loan, save the condition, apply the block, create warning targets, release the allocation and flag affected reservations. All of this commits at once, so the tool is never available in between.

**Safety report:** `SafetyControl` saves the `SafetyReport` and `ToolBlock` in one transaction. Warnings and ledger shipping follow, and their failure never undoes the block.

**Reminder:** the scheduler creates `Reminder` rows. `JobRunner` rechecks each one, sends it through `EmailGateway` and records acceptance. Webhooks then update delivery status.

### Allocation Model and Booking Integrity (NFR-006)

An `Allocation` is a **current or future claim on a tool**, not a history record. History lives in `Reservation` and `Loan`.

| Event | Effect on the allocation |
|---|---|
| Reserve | Create `[start, end + 1 day)` in lending-point local dates |
| Collect reservation | The **same row** gains `loan_id`; its period becomes `[checkout date, due + 1)`. It counts once. |
| Walk-in | Create `[today, due + 1)`. A due date that reaches the next reservation's start is refused. |
| Renew | Extend the upper bound; overlap is refused |
| Cancel, missed collection or return | Set `live = false`. A same-day walk-in then becomes possible. |
| Loan becomes overdue | No row change. The guard treats any overdue open loan as making the tool unavailable. |
| Block or retire | No row change. The guard refuses new or expanded claims and collection. |

**Guarantees:**
- An exclusion constraint prevents overlap between live, enforced allocations.
- A trigger locks the tool row and checks any change that **gains a claim**: insert, reactivation, wider period or conversion to a loan.
- That check covers blocks, retirement, overdue loans, other open loans and live exception allocations.
- Changes that release or narrow a claim always pass, so returns and cancellations remain possible.
- Overdue status is calculated at transaction time. Booking safety does not depend on a scheduled job.
- While a loan is overdue, **no new reservation is accepted for any date** **(design)**, because the return date is unknown. Existing later reservations are flagged and kept. Staff may cancel or narrow them, but cannot move or extend them. Confirm this rule in Discovery.
- A flagged reservation authorises check-out only after its blocking condition is gone. Late-return and missed-collection issues are rechecked live.

**How exceptions coexist with the constraint:**
- Paper records may show events that broke the rules. `Continuity` stores such a loan with `is_exception = true`.
- If it is still open, its allocation has `enforced = false` and must reference a `ReconciliationException`.
- The row is outside the exclusion constraint, but the trigger **refuses every new enforced claim that overlaps it**.
- Any open loan, exception or not, prevents another normal check-out.
- Resolving an exception never clears a block. The allocation becomes enforced only if it passes every normal check; otherwise it stays non-enforced until the loan is returned.
- Two physically contradictory open loans can therefore both be recorded, visibly, without permitting a third.

## 2. API Design
See `api-specs/` for OpenAPI specifications. For this version, the specification is embedded below.

### Conventions
- **Format:** JSON over HTTPS under `/api/v1`. File uploads use multipart; downloads are streamed through the API after authorisation.
- **Errors:** The body is `{code, message, details, request_id}`. `WebClient` translates `code`. FastAPI's default `422` is remapped to `400`. Status codes follow the PRD: 400, 401, 403, 404, 409 and 429. Unexpected failures return 500 or 503.
- **Idempotency:** `Idempotency-Key` (a UUID) is optional at protocol level for allocation changes, as the PRD requires acceptance. `WebClient` always sends it. It also applies to block, backdated-entry and follow-up writes **(design)**.
  - Reusing a key with a different payload returns 409.
  - `GET /operations/{key}` reports whether an operation was saved. `not_found` means no committed result is visible **at that moment**. Retrying with the same key remains safe.
  - Keys are kept for 72 hours **(design)**.
- **Concurrency:** Updates send `version`. A stale value returns 409.
- **Pagination:** Cursor-based, with a default of 25 and a maximum of 100.
- **Session and CSRF:** A secure cookie plus an `X-CSRF-Token` header on every cookie-authenticated write.
- **Privacy:** Separate response models serve members and staff. Member models contain no other person's identity.

### Endpoint Groups

| Endpoint group | Component | Epics |
|---|---|---|
| `EG-Public` | MemberPrivacy, SupportLog, Telemetry | E01, E05, E08, E09 |
| `EG-Auth` | IdentityAccess | E01 |
| `EG-Accounts` | IdentityAccess | E01 |
| `EG-Members` | MemberPrivacy | E01 |
| `EG-Texts` | MemberPrivacy, Catalogue, Lending | E01, E02, E04 |
| `EG-Tools` | Catalogue, AllocationEngine | E02, E03 |
| `EG-Labels` | Catalogue | E02 |
| `EG-Imports` | Catalogue | E02 |
| `EG-Rules` | AllocationEngine | E03 |
| `EG-Reservations` | AllocationEngine | E03 |
| `EG-Loans` | Lending | E04 |
| `EG-Acknowledgements` | Lending | E04 |
| `EG-Safety` | SafetyControl | E05 |
| `EG-FollowUp` | Reminders | E06 |
| `EG-Records` | RecordsDataControl | E07 |
| `EG-Continuity` | Continuity | E08 |
| `EG-Support` | IdentityAccess, SupportLog | E08, E09 |
| `EG-Pilot` | PilotEvidence | E10 |
| `EG-Webhooks` | EmailGateway | E06 |

### Endpoints Summary
All paths are under `/api/v1`. Auth codes: **P** public; **T** single-use token; **S** session; **M** member (own records); **V** volunteer; **C** coordinator; **R** block-release permission; **SO** support-owner permission; **PM** pilot-metrics permission. `†` marks an endpoint added by this design.

| Resource | Endpoint | Methods | Auth |
|----------|----------|---------|------|
| EG-Public | `/privacy-notices/current`, `/support-info`, `/health` | GET | P |
| EG-Auth | `/auth/invitations/accept` | POST | T |
| EG-Auth | `/auth/session` | POST, DELETE | POST: credentials; DELETE: S |
| EG-Auth | `/auth/recovery` | POST | P to start; T to complete |
| EG-Auth | `/auth/mfa` | POST | Partial or full S |
| EG-Auth | `/me` † | GET | S |
| EG-Accounts | `/invitations` | POST | C |
| EG-Accounts | `/accounts/{id}` | PATCH | C |
| EG-Members | `/members` | GET, POST | V, C |
| EG-Members | `/members/{id}` | GET, PATCH | V, C |
| EG-Texts | `/text-versions` † | GET, POST | GET: S; POST: V, C for safety text, C for other kinds |
| EG-Tools | `/tools` | GET, POST | GET: S; POST: V, C |
| EG-Tools | `/tools/{id}` | GET, PATCH | GET: S; PATCH: V, C |
| EG-Tools | `/tools/{id}/photo` | GET, PUT, DELETE | GET: S; others: V, C |
| EG-Tools | `/tools/{id}/availability` | GET | S |
| EG-Labels | `/labels` | POST | V, C |
| EG-Labels | `/labels/{code}` | GET | V, C |
| EG-Labels | `/tools/{id}/label` | PUT | V, C |
| EG-Imports | `/tool-imports`, `/tool-imports/{id}/commit` | POST | V, C |
| EG-Rules | `/lending-rules` | GET, PUT | GET: S; PUT: C |
| EG-Reservations | `/reservations` | GET, POST | S (M: own) |
| EG-Reservations | `/reservations/{id}` | PATCH | M: cancel own; V, C |
| EG-Reservations | `/reservation-issues` | GET | V, C |
| EG-Loans | `/loans` | GET, POST | GET: S (M: own); POST: V, C |
| EG-Loans | `/loans/{id}/return`, `/loans/{id}/renew` | POST | V, C |
| EG-Loans | `/loans/{id}/loss` † | POST | C |
| EG-Acknowledgements | `/acknowledgements` | POST | S (own, or witnessed by V, C) |
| EG-Acknowledgements | `/acknowledgements/{id}/document` | PUT, GET | C |
| EG-Safety | `/tools/{id}/blocks` | GET †, POST | V, C |
| EG-Safety | `/blocks/{id}/warnings` | GET, POST | V, C |
| EG-Safety | `/blocks/{id}/release` | POST | C, or V with R |
| EG-Safety | `/fault-reports` (v1.1) | POST | S |
| EG-FollowUp | `/overdue-loans`, `/reminder-issues` | GET | V, C |
| EG-FollowUp | `/follow-ups` | POST | V, C |
| EG-Webhooks | `/webhooks/email` | POST | Provider signature |
| EG-Records | `/members/{id}/history` | GET | Own M, or C |
| EG-Records | `/tools/{id}/history` | GET | V, C (identity by role) |
| EG-Records | `/disputes` | GET, POST | S (M: own) |
| EG-Records | `/disputes/{id}/resolution`, `/corrections` | POST | C |
| EG-Records | `/audit-events` | GET | C |
| EG-Records | `/data-requests` | GET, POST | C |
| EG-Records | `/exports` | POST | C |
| EG-Records | `/exports/{id}`, `/exports/{id}/download` † | GET | C |
| EG-Continuity | `/fallback-list` | GET | V, C |
| EG-Continuity | `/backdated-events` | POST | V, C |
| EG-Continuity | `/reconciliations` | GET, POST | C |
| EG-Continuity | `/operations/{key}` † | GET | S (own keys) |
| EG-Support | `/support-grants` | GET, POST | C |
| EG-Support | `/support-grants/{id}` † | DELETE | C |
| EG-Support | `/support-logs` (deferred) | GET, POST | SO |
| EG-Pilot | `/stock-checks` | GET, POST | V, C |
| EG-Pilot | `/pilot-metrics` (deferred) | GET | PM |

**Changes from the PRD's logical API:**
- Support-grant deletion takes an `{id}`.
- Export download has its own path.
- Text publishing, `/me`, operation status, loss recording and block listing are added.

**Vendor support access:** under an active grant, vendor support gets read-only access to the GET endpoints named in the grant's scopes **(design)**. It has no access otherwise. Document, export and download endpoints are never grantable.

**Build reduction (design, subject to Gate A and privacy review):**
- **Support log (US-060):** use a spreadsheet and defer `/support-logs`.
- **Pilot measures (US-062 to US-065):** use controlled operator queries and defer `/pilot-metrics`. US-066 stays in the application.
- **Rights actions (US-043 to US-045):** track them through `/data-requests`. Run person export through `/exports` and restriction as a flag. Run erasure as a tested `OpsToolkit` command with a dry run.
- **Mock report (US-061):** a Discovery document with invented data. It has no software component.
- **BR-034 reporting:** not designed.

### `api-specs/openapi.yaml`

`x-roles` documents authorisation; the server enforces it. Ownership and field-level limits follow the table above.

```yaml
openapi: 3.0.3
info: {title: Tool Library API, version: 1.0.0}
servers: [{url: /api/v1}]
security: [{cookieSession: []}]
tags:
  - {name: EG-Public}
  - {name: EG-Auth}
  - {name: EG-Accounts}
  - {name: EG-Members}
  - {name: EG-Texts}
  - {name: EG-Tools}
  - {name: EG-Labels}
  - {name: EG-Imports}
  - {name: EG-Rules}
  - {name: EG-Reservations}
  - {name: EG-Loans}
  - {name: EG-Acknowledgements}
  - {name: EG-Safety}
  - {name: EG-FollowUp}
  - {name: EG-Records}
  - {name: EG-Continuity}
  - {name: EG-Support}
  - {name: EG-Pilot}
  - {name: EG-Webhooks}

paths:
  /privacy-notices/current:
    get:
      tags: [EG-Public]
      security: []
      parameters: [{name: lang, in: query, required: true, schema: {$ref: '#/components/schemas/Lang'}}]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /support-info:
    get:
      tags: [EG-Public]
      security: []
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /health:
    get:
      tags: [EG-Public]
      security: []
      responses: {'200': {description: Healthy}, '503': {description: Unhealthy}}

  /auth/invitations/accept:
    post:
      tags: [EG-Auth]
      security: []
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/InvitationAccept'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /auth/session:
    post:
      tags: [EG-Auth]
      security: []
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Credentials'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
    delete:
      tags: [EG-Auth]
      security: &W [{cookieSession: [], csrfToken: []}]
      responses: {'204': {description: Signed out}, default: {$ref: '#/components/responses/Error'}}
  /auth/recovery:
    post:
      tags: [EG-Auth]
      security: []
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Recovery'}}}}
      responses: {'202': {description: Accepted; same response whether or not an account exists}, '204': {description: Recovery completed}, default: {$ref: '#/components/responses/Error'}}
  /auth/mfa:
    post:
      tags: [EG-Auth]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Mfa'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /me:
    get:
      tags: [EG-Auth]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /invitations:
    post:
      tags: [EG-Accounts]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/InvitationCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /accounts/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    patch:
      tags: [EG-Accounts]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/AccountPatch'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /members:
    get:
      tags: [EG-Members]
      x-roles: [volunteer, coordinator]
      parameters: [{$ref: '#/components/parameters/Query'}, {$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Members]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/MemberCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /members/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Members]
      x-roles: [volunteer, coordinator]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
    patch:
      tags: [EG-Members]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/MemberPatch'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /text-versions:
    get:
      tags: [EG-Texts]
      parameters:
        - {name: kind, in: query, required: true, schema: {$ref: '#/components/schemas/TextKind'}}
        - {name: tool_id, in: query, schema: {type: string, format: uuid}}
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Texts]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/TextPublish'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /tools:
    get:
      tags: [EG-Tools]
      parameters: [{$ref: '#/components/parameters/Query'}, {$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Tools]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ToolCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Tool'}, default: {$ref: '#/components/responses/Error'}}
  /tools/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Tools]
      responses: {'200': {$ref: '#/components/responses/Tool'}, default: {$ref: '#/components/responses/Error'}}
    patch:
      tags: [EG-Tools]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ToolPatch'}}}}
      responses: {'200': {$ref: '#/components/responses/Tool'}, default: {$ref: '#/components/responses/Error'}}
  /tools/{id}/photo:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Tools]
      responses: {'200': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Error'}}
    put:
      tags: [EG-Tools]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {$ref: '#/components/requestBodies/Upload'}
      responses: {'204': {description: Stored}, default: {$ref: '#/components/responses/Error'}}
    delete:
      tags: [EG-Tools]
      x-roles: [volunteer, coordinator]
      security: *W
      responses: {'204': {description: Removed}, default: {$ref: '#/components/responses/Error'}}
  /tools/{id}/availability:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Tools]
      parameters:
        - {name: from, in: query, required: true, schema: {type: string, format: date}}
        - {name: to, in: query, required: true, description: Inclusive; at most 92 days after from, schema: {type: string, format: date}}
      responses:
        '200': {description: Availability without identities, content: {application/json: {schema: {$ref: '#/components/schemas/Availability'}}}}
        default: {$ref: '#/components/responses/Error'}

  /labels:
    post:
      tags: [EG-Labels]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/LabelBatch'}}}}
      responses: {'201': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Error'}}
  /labels/{code}:
    parameters: [{name: code, in: path, required: true, schema: {type: string, maxLength: 64}}]
    get:
      tags: [EG-Labels]
      x-roles: [volunteer, coordinator]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /tools/{id}/label:
    parameters: [{$ref: '#/components/parameters/Id'}]
    put:
      tags: [EG-Labels]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/LabelAssign'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /tool-imports:
    post:
      tags: [EG-Imports]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {$ref: '#/components/requestBodies/Upload'}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /tool-imports/{id}/commit:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Imports]
      x-roles: [volunteer, coordinator]
      security: *W
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /lending-rules:
    get:
      tags: [EG-Rules]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
    put:
      tags: [EG-Rules]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/LendingRules'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /reservations:
    get:
      tags: [EG-Reservations]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Reservations]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ReservationCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Reservation'}, default: {$ref: '#/components/responses/Error'}}
  /reservations/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    patch:
      tags: [EG-Reservations]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ReservationPatch'}}}}
      responses: {'200': {$ref: '#/components/responses/Reservation'}, default: {$ref: '#/components/responses/Error'}}
  /reservation-issues:
    get:
      tags: [EG-Reservations]
      x-roles: [volunteer, coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}

  /loans:
    get:
      tags: [EG-Loans]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Loans]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/CheckOut'}}}}
      responses: {'201': {$ref: '#/components/responses/Loan'}, default: {$ref: '#/components/responses/Error'}}
  /loans/{id}/return:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Loans]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/CheckIn'}}}}
      responses: {'200': {$ref: '#/components/responses/Loan'}, default: {$ref: '#/components/responses/Error'}}
  /loans/{id}/renew:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Loans]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Renew'}}}}
      responses: {'200': {$ref: '#/components/responses/Loan'}, default: {$ref: '#/components/responses/Error'}}
  /loans/{id}/loss:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Loans]
      x-roles: [coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Loss'}}}}
      responses: {'200': {$ref: '#/components/responses/Loan'}, default: {$ref: '#/components/responses/Error'}}

  /acknowledgements:
    post:
      tags: [EG-Acknowledgements]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/AckCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /acknowledgements/{id}/document:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Acknowledgements]
      x-roles: [coordinator]
      responses: {'200': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Error'}}
    put:
      tags: [EG-Acknowledgements]
      x-roles: [coordinator]
      security: *W
      requestBody: {$ref: '#/components/requestBodies/Upload'}
      responses: {'204': {description: Stored}, default: {$ref: '#/components/responses/Error'}}

  /tools/{id}/blocks:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Safety]
      x-roles: [volunteer, coordinator]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Safety]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/BlockCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /blocks/{id}/warnings:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Safety]
      x-roles: [volunteer, coordinator]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Safety]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/WarningCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /blocks/{id}/release:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Safety]
      x-roles: [coordinator, volunteer_with_release]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/Reason'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /fault-reports:
    post:
      tags: [EG-Safety]
      x-release: v1.1
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/FaultReport'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

  /overdue-loans:
    get:
      tags: [EG-FollowUp]
      x-roles: [volunteer, coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
  /reminder-issues:
    get:
      tags: [EG-FollowUp]
      x-roles: [volunteer, coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
  /follow-ups:
    post:
      tags: [EG-FollowUp]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/FollowUpCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /webhooks/email:
    post:
      tags: [EG-Webhooks]
      security: [{providerSignature: []}]
      requestBody: {required: true, content: {application/json: {schema: {type: object, additionalProperties: true}}}}
      responses: {'204': {description: Recorded or duplicate ignored}, default: {$ref: '#/components/responses/Error'}}

  /members/{id}/history:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Records]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
  /tools/{id}/history:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Records]
      x-roles: [volunteer, coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
  /disputes:
    get:
      tags: [EG-Records]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Records]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/DisputeCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /disputes/{id}/resolution:
    parameters: [{$ref: '#/components/parameters/Id'}]
    post:
      tags: [EG-Records]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/DisputeResolve'}}}}
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /corrections:
    post:
      tags: [EG-Records]
      x-roles: [coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/CorrectionCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /audit-events:
    get:
      tags: [EG-Records]
      x-roles: [coordinator]
      parameters:
        - {name: actor_id, in: query, schema: {type: string, format: uuid}}
        - {name: record_id, in: query, schema: {type: string, format: uuid}}
        - {name: action, in: query, schema: {type: string}}
        - {name: since, in: query, schema: {type: string, format: date-time}}
        - {name: until, in: query, schema: {type: string, format: date-time}}
        - {$ref: '#/components/parameters/Cursor'}
        - {$ref: '#/components/parameters/Limit'}
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
  /data-requests:
    get:
      tags: [EG-Records]
      x-roles: [coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Records]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/DataRequestAction'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /exports:
    post:
      tags: [EG-Records]
      x-roles: [coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ExportCreate'}}}}
      responses: {'202': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /exports/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Records]
      x-roles: [coordinator]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /exports/{id}/download:
    parameters: [{$ref: '#/components/parameters/Id'}]
    get:
      tags: [EG-Records]
      x-roles: [coordinator]
      responses: {'200': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Error'}}

  /fallback-list:
    get:
      tags: [EG-Continuity]
      x-roles: [volunteer, coordinator]
      parameters: [{name: lang, in: query, required: true, schema: {$ref: '#/components/schemas/Lang'}}]
      responses: {'200': {$ref: '#/components/responses/File'}, default: {$ref: '#/components/responses/Error'}}
  /backdated-events:
    post:
      tags: [EG-Continuity]
      x-roles: [volunteer, coordinator]
      security: *W
      parameters: [{$ref: '#/components/parameters/IdempotencyKey'}]
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/BackdatedEvent'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /reconciliations:
    get:
      tags: [EG-Continuity]
      x-roles: [coordinator]
      parameters: [{$ref: '#/components/parameters/Cursor'}, {$ref: '#/components/parameters/Limit'}]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Continuity]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/ReconciliationAction'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /operations/{key}:
    parameters: [{name: key, in: path, required: true, schema: {type: string, format: uuid}}]
    get:
      tags: [EG-Continuity]
      responses:
        '200': {description: Result visibility, content: {application/json: {schema: {$ref: '#/components/schemas/OperationStatus'}}}}
        default: {$ref: '#/components/responses/Error'}

  /support-grants:
    get:
      tags: [EG-Support]
      x-roles: [coordinator]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Support]
      x-roles: [coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/GrantCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /support-grants/{id}:
    parameters: [{$ref: '#/components/parameters/Id'}]
    delete:
      tags: [EG-Support]
      x-roles: [coordinator]
      security: *W
      responses: {'204': {description: Revoked}, default: {$ref: '#/components/responses/Error'}}
  /support-logs:
    get:
      tags: [EG-Support]
      x-release: deferred
      x-roles: [support_owner]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Support]
      x-release: deferred
      x-roles: [support_owner]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/SupportLogCreate'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /stock-checks:
    get:
      tags: [EG-Pilot]
      x-roles: [volunteer, coordinator]
      responses: {'200': {$ref: '#/components/responses/Page'}, default: {$ref: '#/components/responses/Error'}}
    post:
      tags: [EG-Pilot]
      x-roles: [volunteer, coordinator]
      security: *W
      requestBody: {required: true, content: {application/json: {schema: {$ref: '#/components/schemas/StockCheck'}}}}
      responses: {'201': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}
  /pilot-metrics:
    get:
      tags: [EG-Pilot]
      x-release: deferred
      x-roles: [pilot_metrics]
      responses: {'200': {$ref: '#/components/responses/Object'}, default: {$ref: '#/components/responses/Error'}}

components:
  securitySchemes:
    cookieSession: {type: apiKey, in: cookie, name: __Host-session}
    csrfToken: {type: apiKey, in: header, name: X-CSRF-Token}
    providerSignature: {type: apiKey, in: header, name: X-Provider-Signature, description: Placeholder; set by the chosen provider}
  parameters:
    Id: {name: id, in: path, required: true, schema: {type: string, format: uuid}}
    IdempotencyKey: {name: Idempotency-Key, in: header, required: false, schema: {type: string, format: uuid}}
    Query: {name: q, in: query, schema: {type: string, maxLength: 100}}
    Cursor: {name: cursor, in: query, schema: {type: string}}
    Limit: {name: limit, in: query, schema: {type: integer, minimum: 1, maximum: 100, default: 25}}
  requestBodies:
    Upload:
      required: true
      content:
        multipart/form-data:
          schema: {type: object, required: [file], properties: {file: {type: string, format: binary}}}
  responses:
    Error: {description: '400, 401, 403, 404, 409, 429 or 5xx', content: {application/json: {schema: {$ref: '#/components/schemas/Error'}}}}
    Object: {description: Role-filtered resource, content: {application/json: {schema: {type: object, additionalProperties: true}}}}
    Page: {description: Role-filtered page, content: {application/json: {schema: {$ref: '#/components/schemas/Page'}}}}
    File: {description: Authorised file, content: {application/octet-stream: {schema: {type: string, format: binary}}}}
    Tool: {description: Tool, content: {application/json: {schema: {$ref: '#/components/schemas/Tool'}}}}
    Reservation: {description: Reservation, content: {application/json: {schema: {$ref: '#/components/schemas/Reservation'}}}}
    Loan: {description: Loan, content: {application/json: {schema: {$ref: '#/components/schemas/Loan'}}}}
  schemas:
    Lang: {type: string, enum: [es, ca]}
    TextKind: {type: string, enum: [privacy_notice, loan_rules, safety, app_terms]}
    Error:
      type: object
      required: [code, message, request_id]
      properties:
        code: {type: string, example: tool_blocked}
        message: {type: string}
        details: {type: object, additionalProperties: true}
        request_id: {type: string}
    Page:
      type: object
      required: [items]
      properties:
        items: {type: array, items: {type: object, additionalProperties: true}}
        next_cursor: {type: string, nullable: true}
    Tool:
      type: object
      required: [id, name, state, blocked, version]
      properties:
        id: {type: string, format: uuid}
        short_code: {type: string, nullable: true}
        name: {type: string}
        category: {type: string}
        description: {type: string}
        state: {type: string, enum: [active, retired]}
        blocked: {type: boolean}
        has_photo: {type: boolean}
        safety_text: {type: string, nullable: true}
        safety_text_status: {type: string, enum: [provided, not_provided]}
        safety_text_version_id: {type: string, format: uuid, nullable: true}
        version: {type: integer}
    Availability:
      type: object
      required: [tool_id, days]
      properties:
        tool_id: {type: string, format: uuid}
        days:
          type: array
          items:
            type: object
            required: [date, status]
            properties:
              date: {type: string, format: date}
              status: {type: string, enum: [available, unavailable]}
    Reservation:
      type: object
      required: [id, tool_id, start_date, end_date, status, version]
      properties:
        id: {type: string, format: uuid}
        tool_id: {type: string, format: uuid}
        member_id: {type: string, format: uuid, description: Own or staff view only}
        start_date: {type: string, format: date}
        end_date: {type: string, format: date}
        origin: {type: string, enum: [member, staff_assisted]}
        status: {type: string, enum: [active, cancelled, collected, missed]}
        issues: {type: array, items: {type: string}}
        version: {type: integer}
    Loan:
      type: object
      required: [id, tool_id, checked_out_at, due_date, version]
      properties:
        id: {type: string, format: uuid}
        tool_id: {type: string, format: uuid}
        member_id: {type: string, format: uuid}
        reservation_id: {type: string, format: uuid, nullable: true}
        checked_out_at: {type: string, format: date-time}
        due_date: {type: string, format: date}
        returned_at: {type: string, format: date-time, nullable: true}
        overdue: {type: boolean}
        is_exception: {type: boolean}
        version: {type: integer}
    InvitationCreate:
      type: object
      required: [sign_in_identifier, email, role]
      properties:
        sign_in_identifier: {type: string, maxLength: 254}
        email: {type: string, format: email}
        role: {type: string, enum: [member, volunteer, coordinator, vendor_support]}
        member_id: {type: string, format: uuid}
    InvitationAccept:
      type: object
      required: [token, password, notice_version_id, language]
      properties:
        token: {type: string}
        password: {type: string, minLength: 12, maxLength: 128}
        notice_version_id: {type: string, format: uuid}
        language: {$ref: '#/components/schemas/Lang'}
    Credentials:
      type: object
      required: [sign_in_identifier, password]
      properties: {sign_in_identifier: {type: string}, password: {type: string, maxLength: 128}}
    Recovery:
      type: object
      description: Send sign_in_identifier to start, or token and new_password to complete
      properties:
        sign_in_identifier: {type: string}
        token: {type: string}
        new_password: {type: string, minLength: 12, maxLength: 128}
    Mfa:
      type: object
      required: [action]
      properties:
        action: {type: string, enum: [enrol_start, enrol_confirm, verify, recovery_code]}
        code: {type: string}
    AccountPatch:
      type: object
      required: [version]
      properties:
        version: {type: integer}
        role: {type: string, enum: [member, volunteer, coordinator, vendor_support]}
        permissions: {type: array, items: {type: string, enum: [release_block, support_owner, pilot_metrics]}}
        status: {type: string, enum: [active, removed]}
    MemberCreate:
      type: object
      required: [name, contact_type, preferred_language, notice_version_id, notice_method]
      properties:
        name: {type: string, maxLength: 120}
        contact_type: {type: string, enum: [email, phone, in_person]}
        contact_value: {type: string, maxLength: 254, nullable: true}
        membership_ref: {type: string, maxLength: 80}
        preferred_language: {$ref: '#/components/schemas/Lang'}
        notice_version_id: {type: string, format: uuid}
        notice_method: {type: string, enum: [shown, read_aloud, paper]}
    MemberPatch:
      type: object
      required: [version]
      properties:
        version: {type: integer}
        name: {type: string, maxLength: 120}
        contact_type: {type: string, enum: [email, phone, in_person]}
        contact_value: {type: string, maxLength: 254, nullable: true}
        membership_ref: {type: string, maxLength: 80}
        preferred_language: {$ref: '#/components/schemas/Lang'}
        adult_eligible: {type: boolean}
        eligibility_method: {type: string, enum: [declaration, membership_check]}
    TextPublish:
      type: object
      required: [kind, translations]
      properties:
        kind: {$ref: '#/components/schemas/TextKind'}
        tool_id: {type: string, format: uuid}
        translations:
          type: array
          minItems: 1
          items:
            type: object
            required: [language, content]
            properties: {language: {$ref: '#/components/schemas/Lang'}, content: {type: string, maxLength: 20000}}
    ToolCreate:
      type: object
      required: [name, category]
      properties:
        name: {type: string, maxLength: 120}
        category: {type: string, maxLength: 80}
        description: {type: string, maxLength: 2000}
        label_code: {type: string}
    ToolPatch:
      type: object
      required: [version]
      properties:
        version: {type: integer}
        name: {type: string, maxLength: 120}
        category: {type: string, maxLength: 80}
        description: {type: string, maxLength: 2000}
        state: {type: string, enum: [retired]}
    LabelBatch:
      type: object
      required: [count]
      properties: {count: {type: integer, minimum: 1, maximum: 200}, language: {$ref: '#/components/schemas/Lang'}}
    LabelAssign:
      type: object
      required: [code]
      properties: {code: {type: string}, replacement_reason: {type: string, maxLength: 500}}
    LendingRules:
      type: object
      required: [version, max_loan_days, max_advance_days, max_active_reservations, max_renewals, renewal_days, collection_hours, missed_collection_days, reminder_hour, overdue_repeat_limit, missing_safety_text_blocks]
      properties:
        version: {type: integer}
        max_loan_days: {type: integer, minimum: 1}
        max_advance_days: {type: integer, minimum: 0}
        max_active_reservations: {type: integer, minimum: 1}
        max_renewals: {type: integer, minimum: 0}
        renewal_days: {type: integer, minimum: 1}
        collection_hours: {type: array, items: {type: object, required: [weekday, opens, closes], properties: {weekday: {type: integer, minimum: 0, maximum: 6}, opens: {type: string}, closes: {type: string}}}}
        missed_collection_days: {type: integer, minimum: 0}
        reminder_hour: {type: integer, minimum: 0, maximum: 23}
        overdue_repeat_limit: {type: integer, minimum: 0}
        missing_safety_text_blocks: {type: boolean}
    ReservationCreate:
      type: object
      required: [tool_id, start_date, end_date]
      properties:
        tool_id: {type: string, format: uuid}
        member_id: {type: string, format: uuid, description: Staff acting for another member only}
        start_date: {type: string, format: date}
        end_date: {type: string, format: date}
    ReservationPatch:
      type: object
      required: [version, action]
      properties:
        version: {type: integer}
        action: {type: string, enum: [cancel, change, keep, mark_missed]}
        start_date: {type: string, format: date}
        end_date: {type: string, format: date}
        contact_method: {type: string}
        outcome: {type: string, maxLength: 500}
    Condition:
      type: object
      required: [result]
      properties:
        result: {type: string, enum: [no_issue, issue_noted]}
        note: {type: string, maxLength: 1000}
    CheckOut:
      type: object
      required: [tool_id, member_id, due_date, condition, borrower_present]
      properties:
        tool_id: {type: string, format: uuid}
        member_id: {type: string, format: uuid}
        reservation_id: {type: string, format: uuid}
        due_date: {type: string, format: date}
        condition: {$ref: '#/components/schemas/Condition'}
        borrower_present: {type: boolean, enum: [true]}
        task_duration_ms: {type: integer, minimum: 0}
    BlockInput:
      type: object
      required: [reason]
      properties:
        reason: {type: string, enum: [broken, under_repair, reported_unsafe]}
        report: {$ref: '#/components/schemas/ManualReport'}
    ManualReport:
      type: object
      required: [source, description, received_at]
      properties:
        source: {type: string, enum: [in_person, phone, email, paper, other]}
        reporter_member_id: {type: string, format: uuid}
        description: {type: string, maxLength: 2000}
        received_at: {type: string, format: date-time}
        receipt_confirmed_at: {type: string, format: date-time}
    BlockCreate:
      allOf: [{$ref: '#/components/schemas/BlockInput'}]
    CheckIn:
      type: object
      required: [version, condition]
      properties:
        version: {type: integer}
        condition: {$ref: '#/components/schemas/Condition'}
        block: {$ref: '#/components/schemas/BlockInput'}
        task_duration_ms: {type: integer, minimum: 0}
    Renew:
      type: object
      required: [version, new_due_date]
      properties: {version: {type: integer}, new_due_date: {type: string, format: date}}
    Loss:
      type: object
      required: [version, outcome]
      properties: {version: {type: integer}, outcome: {type: string, maxLength: 1000}}
    AckCreate:
      type: object
      required: [member_id, tool_id, text_version_id, language, method]
      properties:
        member_id: {type: string, format: uuid}
        tool_id: {type: string, format: uuid}
        loan_id: {type: string, format: uuid}
        text_version_id: {type: string, format: uuid}
        language: {$ref: '#/components/schemas/Lang'}
        method: {type: string, enum: [self, volunteer_screen, read_aloud, signed_paper]}
        member_present: {type: boolean}
    Reason:
      type: object
      required: [reason]
      properties: {reason: {type: string, minLength: 3, maxLength: 1000}}
    WarningCreate:
      type: object
      required: [target_id, method, outcome, occurred_at]
      properties:
        target_id: {type: string, format: uuid}
        method: {type: string}
        outcome: {type: string, enum: [warned, attempted, unreachable]}
        occurred_at: {type: string, format: date-time}
    FaultReport:
      type: object
      required: [tool_id, description, safety_concern]
      properties:
        tool_id: {type: string, format: uuid}
        description: {type: string, maxLength: 2000}
        safety_concern: {type: boolean}
    FollowUpCreate:
      type: object
      required: [method, outcome, occurred_at]
      description: Exactly one of loan_id or reservation_id
      properties:
        loan_id: {type: string, format: uuid}
        reservation_id: {type: string, format: uuid}
        reminder_id: {type: string, format: uuid}
        method: {type: string}
        outcome: {type: string, maxLength: 500}
        occurred_at: {type: string, format: date-time}
    DisputeCreate:
      type: object
      required: [record_type, record_id, statement]
      properties:
        record_type: {type: string, enum: [loan, condition_record, acknowledgement]}
        record_id: {type: string, format: uuid}
        statement: {type: string, maxLength: 2000}
    CorrectionCreate:
      type: object
      required: [record_type, record_id, field, new_value, reason, record_version]
      properties:
        record_type: {type: string, enum: [loan, condition_record, acknowledgement]}
        record_id: {type: string, format: uuid}
        field: {type: string, description: Server allow-list per record type}
        new_value: {type: string, nullable: true}
        reason: {type: string, maxLength: 1000}
        record_version: {type: integer}
    DisputeResolve:
      type: object
      required: [decision, reason]
      properties:
        decision: {type: string, enum: [corrected, upheld]}
        reason: {type: string, maxLength: 1000}
        correction: {$ref: '#/components/schemas/CorrectionCreate'}
    DataRequestAction:
      type: object
      required: [action, type, member_id]
      properties:
        action: {type: string, enum: [open, record_decision, restrict, lift_restriction, request_erasure, close]}
        data_request_id: {type: string, format: uuid}
        type: {type: string, enum: [access, portability, correction, erasure, restriction, objection]}
        member_id: {type: string, format: uuid}
        identity_check_method: {type: string}
        controller_decision: {type: string, maxLength: 2000}
    ExportCreate:
      type: object
      required: [scope]
      properties:
        scope: {type: string, enum: [installation, person]}
        member_id: {type: string, format: uuid}
        data_request_id: {type: string, format: uuid}
    BackdatedEvent:
      type: object
      required: [client_event_id, outage_id, kind, occurred_at, payload]
      properties:
        client_event_id: {type: string, format: uuid}
        outage_id: {type: string, format: uuid}
        kind: {type: string, enum: [check_out, check_in, renewal, block, acknowledgement, reservation, cancellation]}
        occurred_at: {type: string, format: date-time}
        paper_ref: {type: string}
        payload: {type: object, additionalProperties: true, description: Validated per kind; see data-models BackdatedEventIn}
    ReconciliationAction:
      type: object
      required: [action]
      properties:
        action: {type: string, enum: [open_outage, resolve_exception, confirm_disposal, close_outage]}
        outage_id: {type: string, format: uuid}
        exception_id: {type: string, format: uuid}
        started_at: {type: string, format: date-time}
        ended_at: {type: string, format: date-time}
        note: {type: string, maxLength: 2000}
    OperationStatus:
      type: object
      required: [state]
      properties:
        state: {type: string, enum: [saved, not_found]}
        resource_type: {type: string}
        resource_id: {type: string, format: uuid}
    GrantCreate:
      type: object
      required: [account_id, scopes, reason, expires_at]
      properties:
        account_id: {type: string, format: uuid}
        scopes: {type: array, items: {type: string, enum: [tools, members, loans, history, audit]}}
        reason: {type: string}
        expires_at: {type: string, format: date-time, description: At most 72 hours ahead}
    SupportLogCreate:
      type: object
      required: [category, minutes, occurred_at]
      properties: {category: {type: string}, minutes: {type: integer, minimum: 1}, occurred_at: {type: string, format: date-time}, note: {type: string, maxLength: 500}}
    StockCheck:
      type: object
      required: [checked_at, physical_loans_found, loans_recorded, completed]
      properties:
        checked_at: {type: string, format: date-time}
        physical_loans_found: {type: integer, minimum: 0}
        loans_recorded: {type: integer, minimum: 0}
        completed: {type: boolean}
        discrepancies: {type: array, items: {type: string}}
```

## 3. Data Models
See `data-models/` for detailed schemas. For this version, they are embedded below.

### Entity Relationship Summary

| Entity group | Entities | Epics |
|---|---|---|
| Installation | `LendingPoint`, `LendingRuleVersion`, `TextVersion`, `TextTranslation` | E01–E05, E09 |
| Identity | `Account`, `AuthSession`, `AuthToken`, `MfaCredential`, `SupportGrant` | E01, E08 |
| People | `Member`, `PrivacyNoticeRecord` | E01 |
| Catalogue | `Tool`, `Label`, `ToolImport` | E02 |
| Booking | `Reservation`, `ReservationIssue`, `Allocation` | E03, E04, E08 |
| Lending | `Loan`, `LoanRenewal`, `ConditionRecord`, `Acknowledgement` | E04 |
| Safety | `SafetyReport`, `ToolBlock`, `WarningTarget`, `WarningRecord` | E05 |
| Follow-up | `Reminder`, `FollowUp`, `ProviderEvent` | E06 |
| Records | `Dispute`, `Correction`, `AuditEvent`, `DataRequest`, `ExportJob` | E07 |
| Continuity | `ReconciliationRecord`, `BackdatedEvent`, `ReconciliationException`, `RecoveryLedgerEntry` (off-database) | E05, E07, E08 |
| Support and pilot | `SupportLogEntry`, `PilotEvidence` | E09, E10 |
| Platform | `Job`, `IdempotencyRecord`, `RateLimitBucket` | E01–E08 |

**Relationships:**
- There is one `LendingPoint` per database, so no table carries a tenant ID.
- `Member` 0..1 — 0..1 `Account`. Assisted members have no account; vendor accounts have no member.
- `Member` 1 — many `Reservation`, `Loan`, `Acknowledgement` and `PrivacyNoticeRecord`.
- `Tool` 1 — many `Label`, `Reservation`, `Loan`, `Allocation` and `ToolBlock`. At most one label is assigned at a time.
- `Reservation` 1 — 0..1 `Loan`. Both share one `Allocation`.
- `Loan` 1 — many `LoanRenewal`; at most one `ConditionRecord` per stage.
- `ToolBlock` many — 0..1 `SafetyReport`. `ToolBlock` 1 — many `WarningTarget` 1 — many `WarningRecord`.
- `TextVersion` 1 — many `TextTranslation`. A published version is immutable.
- `ReconciliationRecord` 1 — many `BackdatedEvent` 1 — many `ReconciliationException`.

**Derived values, never stored as editable fields:** availability, "blocked" (any open block) and "overdue" (an open loan whose due date is before the local date).

### `data-models/models.py` (SQLAlchemy 2.x)

Enumerations are strings with `CHECK` constraints, added in migrations where not shown.

```python
from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import (
    BigInteger, CheckConstraint, DateTime, ForeignKey, Index, LargeBinary,
    String, Text, UniqueConstraint, func, text,
)
from sqlalchemy.dialects.postgresql import ARRAY, DATERANGE, JSONB, Range
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    type_annotation_map = {datetime: DateTime(timezone=True), dict: JSONB, list[str]: ARRAY(String)}


class Entity(Base):
    __abstract__ = True
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class Versioned(Entity):
    __abstract__ = True
    version: Mapped[int] = mapped_column(default=1)  # service sets version_id_col per mapper


def fk(target: str, **kw):
    return mapped_column(ForeignKey(target, ondelete="RESTRICT"), **kw)


# --- Installation ---
class LendingPoint(Versioned):
    __tablename__ = "lending_point"
    singleton: Mapped[bool] = mapped_column(default=True, unique=True)
    name: Mapped[str]
    timezone: Mapped[str]
    languages: Mapped[list[str]]
    safety_contacts: Mapped[dict] = mapped_column(default=dict)  # includes public-display flags
    support_contacts: Mapped[dict] = mapped_column(default=dict)
    mode: Mapped[str] = mapped_column(default="normal")  # normal | restore_hold | exit
    __table_args__ = (CheckConstraint("singleton"),)


class LendingRuleVersion(Entity):
    __tablename__ = "lending_rule_version"
    number: Mapped[int] = mapped_column(unique=True)
    rules: Mapped[dict]  # validated by LendingRules schema
    created_by: Mapped[uuid.UUID] = fk("account.id")


class TextVersion(Entity):
    __tablename__ = "text_version"
    kind: Mapped[str]  # privacy_notice | loan_rules | safety | app_terms
    tool_id: Mapped[uuid.UUID | None] = fk("tool.id")
    number: Mapped[int]
    published_at: Mapped[datetime | None]
    __table_args__ = (
        UniqueConstraint("kind", "tool_id", "number", postgresql_nulls_not_distinct=True),
        CheckConstraint("(kind = 'safety') = (tool_id IS NOT NULL)"),
    )


class TextTranslation(Entity):
    __tablename__ = "text_translation"
    text_version_id: Mapped[uuid.UUID] = fk("text_version.id")
    language: Mapped[str] = mapped_column(String(2))
    content: Mapped[str] = mapped_column(Text)
    __table_args__ = (UniqueConstraint("text_version_id", "language"),)


# --- Identity ---
class Account(Versioned):
    __tablename__ = "account"
    sign_in_identifier: Mapped[str] = mapped_column(unique=True)  # stored normalised
    email: Mapped[str | None]  # delivery address, not necessarily unique
    password_hash: Mapped[str | None]  # Argon2id
    role: Mapped[str]
    permissions: Mapped[list[str]] = mapped_column(default=list)
    status: Mapped[str] = mapped_column(default="invited")  # invited | active | removed
    member_id: Mapped[uuid.UUID | None] = fk("member.id", unique=True)


class AuthSession(Entity):
    __tablename__ = "auth_session"
    account_id: Mapped[uuid.UUID] = fk("account.id", index=True)
    token_hash: Mapped[bytes] = mapped_column(LargeBinary, unique=True)
    csrf_hash: Mapped[bytes] = mapped_column(LargeBinary)
    mfa_verified_at: Mapped[datetime | None]
    last_seen_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class AuthToken(Entity):
    __tablename__ = "auth_token"
    account_id: Mapped[uuid.UUID] = fk("account.id", index=True)
    purpose: Mapped[str]  # invitation | recovery
    token_hash: Mapped[bytes] = mapped_column(LargeBinary, unique=True)
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


class MfaCredential(Entity):
    __tablename__ = "mfa_credential"
    account_id: Mapped[uuid.UUID] = fk("account.id", unique=True)
    secret_ciphertext: Mapped[bytes] = mapped_column(LargeBinary)
    recovery_code_hashes: Mapped[list[str]]
    confirmed_at: Mapped[datetime | None]
    last_used_step: Mapped[int | None] = mapped_column(BigInteger)  # blocks TOTP replay


class SupportGrant(Entity):
    __tablename__ = "support_grant"
    account_id: Mapped[uuid.UUID] = fk("account.id", index=True)
    granted_by: Mapped[uuid.UUID] = fk("account.id")
    scopes: Mapped[list[str]]
    reason: Mapped[str]
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
    last_accessed_at: Mapped[datetime | None]  # every access is also audited


# --- People ---
class Member(Versioned):
    __tablename__ = "member"
    name: Mapped[str | None]  # nullable only to allow anonymisation
    contact_type: Mapped[str | None]
    contact_value: Mapped[str | None]
    membership_ref: Mapped[str | None]
    preferred_language: Mapped[str] = mapped_column(String(2))
    adult_eligible: Mapped[bool] = mapped_column(default=False)
    eligibility_method: Mapped[str | None]
    eligibility_checked_at: Mapped[datetime | None]
    eligibility_checked_by: Mapped[uuid.UUID | None]  # account id, no FK: avoids a cycle
    processing_restricted: Mapped[bool] = mapped_column(default=False)
    objection_recorded_at: Mapped[datetime | None]
    anonymised_at: Mapped[datetime | None]
    is_test: Mapped[bool] = mapped_column(default=False)


class PrivacyNoticeRecord(Entity):
    __tablename__ = "privacy_notice_record"
    member_id: Mapped[uuid.UUID | None] = fk("member.id", index=True)
    account_id: Mapped[uuid.UUID | None] = fk("account.id", index=True)
    text_version_id: Mapped[uuid.UUID] = fk("text_version.id")
    language: Mapped[str] = mapped_column(String(2))
    method: Mapped[str]
    provided_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID | None] = fk("account.id")
    __table_args__ = (CheckConstraint("member_id IS NOT NULL OR account_id IS NOT NULL"),)


# --- Catalogue ---
class Tool(Versioned):  # id is the random tool identifier
    __tablename__ = "tool"
    name: Mapped[str]
    category: Mapped[str]
    description: Mapped[str | None]
    search_text: Mapped[str]  # app-normalised: lower case, accents folded
    state: Mapped[str] = mapped_column(default="active")
    photo_key: Mapped[str | None]
    is_test: Mapped[bool] = mapped_column(default=False)
    __table_args__ = (
        Index("ix_tool_search", "search_text", postgresql_using="gin",
              postgresql_ops={"search_text": "gin_trgm_ops"}),
    )


class Label(Entity):
    __tablename__ = "label"
    scan_id: Mapped[uuid.UUID] = mapped_column(unique=True, default=uuid.uuid4)  # QR payload
    short_code: Mapped[str] = mapped_column(String(10), unique=True)
    status: Mapped[str] = mapped_column(default="unassigned")  # unassigned | assigned | replaced
    tool_id: Mapped[uuid.UUID | None] = fk("tool.id")
    __table_args__ = (
        Index("uq_label_active", "tool_id", unique=True, postgresql_where=text("status = 'assigned'")),
    )


class ToolImport(Entity):
    __tablename__ = "tool_import"
    uploaded_by: Mapped[uuid.UUID] = fk("account.id")
    file_sha256: Mapped[str] = mapped_column(index=True)  # warns on repeat import
    preview: Mapped[dict]  # rows, errors, likely duplicates; purged after expiry
    status: Mapped[str] = mapped_column(default="validated")
    expires_at: Mapped[datetime]
    committed_at: Mapped[datetime | None]


# --- Booking ---
class Reservation(Versioned):
    __tablename__ = "reservation"
    tool_id: Mapped[uuid.UUID] = fk("tool.id", index=True)
    member_id: Mapped[uuid.UUID] = fk("member.id", index=True)
    start_date: Mapped[date]
    end_date: Mapped[date]  # inclusive
    origin: Mapped[str]  # member | staff_assisted
    created_by: Mapped[uuid.UUID] = fk("account.id")
    rule_version_id: Mapped[uuid.UUID] = fk("lending_rule_version.id")
    status: Mapped[str] = mapped_column(default="active")
    is_test: Mapped[bool] = mapped_column(default=False)
    __table_args__ = (CheckConstraint("end_date >= start_date"),)


class ReservationIssue(Entity):
    __tablename__ = "reservation_issue"
    reservation_id: Mapped[uuid.UUID] = fk("reservation.id")
    kind: Mapped[str]  # late_return | block | missed | retired | eligibility | rule_change | exception
    source_id: Mapped[uuid.UUID | None]
    resolved_at: Mapped[datetime | None]
    resolved_by: Mapped[uuid.UUID | None] = fk("account.id")
    resolution: Mapped[str | None]
    __table_args__ = (
        Index("uq_issue_open", "reservation_id", "kind", unique=True,
              postgresql_where=text("resolved_at IS NULL")),
    )


class Allocation(Entity):
    __tablename__ = "allocation"
    tool_id: Mapped[uuid.UUID] = fk("tool.id", index=True)
    reservation_id: Mapped[uuid.UUID | None] = fk("reservation.id", unique=True)
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id", unique=True)
    period: Mapped[Range[date]] = mapped_column(DATERANGE)  # [start, end + 1)
    live: Mapped[bool] = mapped_column(default=True)
    enforced: Mapped[bool] = mapped_column(default=True)
    exception_id: Mapped[uuid.UUID | None] = fk("reconciliation_exception.id")
    __table_args__ = (
        CheckConstraint("reservation_id IS NOT NULL OR loan_id IS NOT NULL"),
        CheckConstraint("enforced OR exception_id IS NOT NULL"),
        CheckConstraint("NOT isempty(period) AND NOT lower_inf(period) AND NOT upper_inf(period)"),
    )  # exclusion constraint and trigger: see integrity.sql


# --- Lending ---
class Loan(Versioned):
    __tablename__ = "loan"
    tool_id: Mapped[uuid.UUID] = fk("tool.id", index=True)
    member_id: Mapped[uuid.UUID] = fk("member.id", index=True)
    reservation_id: Mapped[uuid.UUID | None] = fk("reservation.id", unique=True)
    source: Mapped[str]  # reservation | walk_in
    checked_out_at: Mapped[datetime]  # actual time
    checkout_entered_at: Mapped[datetime]
    checked_out_by: Mapped[uuid.UUID] = fk("account.id")
    original_due_date: Mapped[date]
    due_date: Mapped[date]
    returned_at: Mapped[datetime | None]
    return_entered_at: Mapped[datetime | None]
    returned_by: Mapped[uuid.UUID | None] = fk("account.id")
    entry_mode: Mapped[str] = mapped_column(default="live")  # live | backdated
    return_entry_mode: Mapped[str | None]
    loss_outcome: Mapped[str | None]
    loss_recorded_at: Mapped[datetime | None]  # closes the loan without claiming a return
    is_exception: Mapped[bool] = mapped_column(default=False)
    is_test: Mapped[bool] = mapped_column(default=False)
    __table_args__ = (
        Index("uq_loan_open", "tool_id", unique=True, postgresql_where=text(
            "returned_at IS NULL AND loss_recorded_at IS NULL AND NOT is_exception")),
        Index("ix_loan_due_open", "due_date", postgresql_where=text(
            "returned_at IS NULL AND loss_recorded_at IS NULL")),
        CheckConstraint("returned_at IS NULL OR returned_at >= checked_out_at"),
    )


class LoanRenewal(Entity):
    __tablename__ = "loan_renewal"
    loan_id: Mapped[uuid.UUID] = fk("loan.id", index=True)
    old_due_date: Mapped[date]
    new_due_date: Mapped[date]
    occurred_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID] = fk("account.id")


class ConditionRecord(Versioned):
    __tablename__ = "condition_record"
    loan_id: Mapped[uuid.UUID] = fk("loan.id")
    stage: Mapped[str]  # out | in
    result: Mapped[str]  # no_issue | issue_noted
    note: Mapped[str | None]
    occurred_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID] = fk("account.id")
    __table_args__ = (UniqueConstraint("loan_id", "stage"),)


class Acknowledgement(Versioned):
    __tablename__ = "acknowledgement"
    member_id: Mapped[uuid.UUID] = fk("member.id", index=True)
    account_id: Mapped[uuid.UUID | None] = fk("account.id")
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id")  # linked at check-out
    text_version_id: Mapped[uuid.UUID] = fk("text_version.id")
    language: Mapped[str] = mapped_column(String(2))
    method: Mapped[str]
    witness_id: Mapped[uuid.UUID | None] = fk("account.id")
    occurred_at: Mapped[datetime]
    document_key: Mapped[str | None]
    equivalent_note: Mapped[str | None]


# --- Safety ---
class SafetyReport(Entity):
    __tablename__ = "safety_report"
    tool_id: Mapped[uuid.UUID] = fk("tool.id", index=True)
    source: Mapped[str]
    reporter_member_id: Mapped[uuid.UUID | None] = fk("member.id")
    description: Mapped[str | None]
    safety_concern: Mapped[bool] = mapped_column(default=True)
    received_at: Mapped[datetime]
    receipt_confirmed_at: Mapped[datetime | None]
    responsible_person: Mapped[str]


class ToolBlock(Versioned):
    __tablename__ = "tool_block"
    tool_id: Mapped[uuid.UUID] = fk("tool.id")
    reason: Mapped[str]  # broken | under_repair | reported_unsafe
    safety_report_id: Mapped[uuid.UUID | None] = fk("safety_report.id")
    applied_by: Mapped[uuid.UUID] = fk("account.id")
    applied_at: Mapped[datetime]  # when recorded in the system
    effective_at: Mapped[datetime]  # receipt or actual time
    released_by: Mapped[uuid.UUID | None] = fk("account.id")
    released_at: Mapped[datetime | None]
    release_reason: Mapped[str | None]
    __table_args__ = (
        Index("ix_block_open", "tool_id", postgresql_where=text("released_at IS NULL")),
        CheckConstraint("(released_at IS NULL) = (released_by IS NULL)"),
        CheckConstraint("released_at IS NULL OR length(release_reason) > 0"),
    )


class WarningTarget(Entity):  # snapshot, so later cancellation does not drop a person
    __tablename__ = "warning_target"
    block_id: Mapped[uuid.UUID] = fk("tool_block.id", index=True)
    member_id: Mapped[uuid.UUID] = fk("member.id")
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id")
    reservation_id: Mapped[uuid.UUID | None] = fk("reservation.id")
    __table_args__ = (
        UniqueConstraint("block_id", "loan_id", "reservation_id",
                         postgresql_nulls_not_distinct=True),
    )


class WarningRecord(Entity):
    __tablename__ = "warning_record"
    target_id: Mapped[uuid.UUID] = fk("warning_target.id", index=True)
    method: Mapped[str]
    outcome: Mapped[str]  # warned | attempted | unreachable; only 'warned' completes a target
    occurred_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID] = fk("account.id")


# --- Follow-up ---
class Reminder(Entity):
    __tablename__ = "reminder"
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id")
    reservation_id: Mapped[uuid.UUID | None] = fk("reservation.id")
    type: Mapped[str]  # collection | due_soon | overdue
    scheduled_for: Mapped[datetime]
    status: Mapped[str] = mapped_column(default="scheduled")
    # scheduled | sending | retry | unknown | accepted | delivered | bounced
    # | failed | suppressed | unreachable
    provider_ref: Mapped[str | None] = mapped_column(index=True)
    first_attempt_at: Mapped[datetime | None]
    accepted_at: Mapped[datetime | None]
    failure_code: Mapped[str | None]
    __table_args__ = (
        UniqueConstraint("loan_id", "reservation_id", "type", "scheduled_for",
                         postgresql_nulls_not_distinct=True),
        CheckConstraint("num_nonnulls(loan_id, reservation_id) = 1"),
    )


class FollowUp(Entity):
    __tablename__ = "follow_up"
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id", index=True)
    reservation_id: Mapped[uuid.UUID | None] = fk("reservation.id", index=True)
    reminder_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("reminder.id", ondelete="SET NULL"))  # reminder logs expire first
    method: Mapped[str]
    outcome: Mapped[str]
    occurred_at: Mapped[datetime]
    recorded_by: Mapped[uuid.UUID] = fk("account.id")
    __table_args__ = (CheckConstraint("num_nonnulls(loan_id, reservation_id) = 1"),)


class ProviderEvent(Entity):
    __tablename__ = "provider_event"
    provider_event_id: Mapped[str] = mapped_column(unique=True)
    provider_ref: Mapped[str] = mapped_column(index=True)
    kind: Mapped[str]
    occurred_at: Mapped[datetime]


# --- Records and data control ---
class Dispute(Versioned):
    __tablename__ = "dispute"
    record_type: Mapped[str]
    record_id: Mapped[uuid.UUID] = mapped_column(index=True)
    member_id: Mapped[uuid.UUID] = fk("member.id", index=True)
    statement: Mapped[str | None]
    status: Mapped[str] = mapped_column(default="open")
    decision_reason: Mapped[str | None]
    decided_by: Mapped[uuid.UUID | None] = fk("account.id")
    decided_at: Mapped[datetime | None]


class Correction(Entity):
    __tablename__ = "correction"
    dispute_id: Mapped[uuid.UUID | None] = fk("dispute.id")
    record_type: Mapped[str]
    record_id: Mapped[uuid.UUID] = mapped_column(index=True)
    field: Mapped[str]
    old_value: Mapped[str | None]  # erasable under approved retention rules
    new_value: Mapped[str | None]
    reason: Mapped[str | None]
    actor_id: Mapped[uuid.UUID] = fk("account.id")


class AuditEvent(Entity):  # append-only for the application role
    __tablename__ = "audit_event"
    actor_id: Mapped[uuid.UUID | None] = mapped_column(index=True)  # reference, no FK
    actor_kind: Mapped[str]  # account | system | operator | provider
    action: Mapped[str]
    record_type: Mapped[str]
    record_id: Mapped[uuid.UUID | None]
    detail: Mapped[dict] = mapped_column(default=dict)  # allow-listed keys; no names or free text
    __table_args__ = (
        Index("ix_audit_record", "record_type", "record_id", "created_at"),
        Index("ix_audit_time", "created_at"),
    )


class DataRequest(Versioned):
    __tablename__ = "data_request"
    type: Mapped[str]
    member_id: Mapped[uuid.UUID] = fk("member.id", index=True)
    identity_check_method: Mapped[str | None]
    controller_decision: Mapped[str | None]
    status: Mapped[str] = mapped_column(default="open")
    # open | decided | on_hold | blocked_data | running | failed | completed | closed
    hold_reason: Mapped[str | None]
    evidence: Mapped[dict] = mapped_column(default=dict)
    completed_at: Mapped[datetime | None]


class ExportJob(Entity):
    __tablename__ = "export_job"
    requester_id: Mapped[uuid.UUID] = fk("account.id")
    scope: Mapped[str]
    member_id: Mapped[uuid.UUID | None] = fk("member.id")
    data_request_id: Mapped[uuid.UUID | None] = fk("data_request.id")
    status: Mapped[str] = mapped_column(default="queued")  # queued | running | ready | failed | expired
    object_key: Mapped[str | None]
    manifest_sha256: Mapped[str | None]
    expires_at: Mapped[datetime | None]
    downloaded_at: Mapped[datetime | None]


# --- Continuity ---
class ReconciliationRecord(Versioned):
    __tablename__ = "reconciliation_record"
    started_at: Mapped[datetime]
    ended_at: Mapped[datetime | None]
    status: Mapped[str] = mapped_column(default="open")
    disposal_confirmed_by: Mapped[uuid.UUID | None] = fk("account.id")
    disposal_confirmed_at: Mapped[datetime | None]
    note: Mapped[str | None]


class BackdatedEvent(Entity):
    __tablename__ = "backdated_event"
    reconciliation_id: Mapped[uuid.UUID] = fk("reconciliation_record.id", index=True)
    client_event_id: Mapped[uuid.UUID] = mapped_column(unique=True)
    kind: Mapped[str]
    occurred_at: Mapped[datetime]
    entered_by: Mapped[uuid.UUID] = fk("account.id")
    paper_ref: Mapped[str | None]
    payload: Mapped[dict]  # included in erasure and retention
    result: Mapped[str]  # applied | applied_with_exception | needs_review


class ReconciliationException(Versioned):
    __tablename__ = "reconciliation_exception"
    event_id: Mapped[uuid.UUID] = fk("backdated_event.id", index=True)
    tool_id: Mapped[uuid.UUID] = fk("tool.id", index=True)
    loan_id: Mapped[uuid.UUID | None] = fk("loan.id")
    kind: Mapped[str]  # overlap | blocked_tool_lent | missing_data | state_conflict
    incident_required: Mapped[bool] = mapped_column(default=False)
    resolved_at: Mapped[datetime | None]
    resolved_by: Mapped[uuid.UUID | None] = fk("account.id")
    resolution: Mapped[str | None]


# --- Support, pilot and platform ---
class SupportLogEntry(Entity):  # deferred while the spreadsheet is used
    __tablename__ = "support_log_entry"
    category: Mapped[str]
    minutes: Mapped[int]
    occurred_at: Mapped[datetime]
    note: Mapped[str | None]
    recorded_by: Mapped[uuid.UUID] = fk("account.id")


class PilotEvidence(Entity):
    __tablename__ = "pilot_evidence"
    kind: Mapped[str]  # stock_check | task_timing | baseline | shift | survey | metric_snapshot
    occurred_at: Mapped[datetime]
    data: Mapped[dict]  # typed per kind; no member names
    complete: Mapped[bool] = mapped_column(default=True)
    __table_args__ = (Index("ix_pilot_kind_time", "kind", "occurred_at"),)


class Job(Entity):
    __tablename__ = "job"
    type: Mapped[str]
    dedupe_key: Mapped[str] = mapped_column(unique=True)
    payload: Mapped[dict]  # record references only; no tokens or message bodies
    run_at: Mapped[datetime]
    attempts: Mapped[int] = mapped_column(default=0)
    lease_until: Mapped[datetime | None]
    status: Mapped[str] = mapped_column(default="queued")  # queued | running | done | dead
    last_error_code: Mapped[str | None]
    __table_args__ = (Index("ix_job_ready", "run_at", postgresql_where=text("status = 'queued'")),)


class IdempotencyRecord(Entity):
    __tablename__ = "idempotency_record"
    account_id: Mapped[uuid.UUID] = fk("account.id")
    key: Mapped[uuid.UUID]
    route: Mapped[str]
    request_hash: Mapped[str]
    status_code: Mapped[int | None]
    resource_type: Mapped[str | None]
    resource_id: Mapped[uuid.UUID | None]  # response is re-rendered; no PII copy
    expires_at: Mapped[datetime] = mapped_column(index=True)
    __table_args__ = (UniqueConstraint("account_id", "key"),)


class RateLimitBucket(Base):
    __tablename__ = "rate_limit_bucket"
    key_hash: Mapped[str] = mapped_column(primary_key=True)  # HMAC of identifier or IP
    window_start: Mapped[datetime] = mapped_column(primary_key=True)
    count: Mapped[int]
```

### `data-models/integrity.sql`

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;  -- must run before the trigram index

ALTER TABLE allocation ADD CONSTRAINT allocation_no_overlap
  EXCLUDE USING gist (tool_id WITH =, period WITH &&) WHERE (live AND enforced);

CREATE FUNCTION guard_allocation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  today date;
  tool_state text;
  gains boolean;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.tool_id <> OLD.tool_id THEN
    RAISE EXCEPTION 'allocation_tool_immutable' USING ERRCODE = 'check_violation';
  END IF;

  -- Serialise every claim on this tool. Under READ COMMITTED, the statements
  -- below see changes committed by the previous lock holder.
  SELECT state INTO tool_state FROM tool WHERE id = NEW.tool_id FOR NO KEY UPDATE;

  IF TG_OP = 'INSERT' THEN
    gains := NEW.live;
  ELSE
    gains := NEW.live AND (
         NOT OLD.live
      OR NOT (NEW.period <@ OLD.period)
      OR (OLD.loan_id IS NULL AND NEW.loan_id IS NOT NULL)
      OR (NEW.enforced AND NOT OLD.enforced));
  END IF;

  -- Releases and narrowing always pass. Exception rows are recorded facts.
  IF NOT gains OR NOT NEW.enforced THEN
    RETURN NEW;
  END IF;

  SELECT (now() AT TIME ZONE timezone)::date INTO today FROM lending_point;

  IF tool_state <> 'active' THEN
    RAISE EXCEPTION 'tool_retired' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM tool_block
             WHERE tool_id = NEW.tool_id AND released_at IS NULL) THEN
    RAISE EXCEPTION 'tool_blocked' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM loan
             WHERE tool_id = NEW.tool_id
               AND returned_at IS NULL AND loss_recorded_at IS NULL
               AND id IS DISTINCT FROM NEW.loan_id
               -- any other open loan stops a new loan; an overdue one stops every claim
               AND (NEW.loan_id IS NOT NULL OR due_date < today)) THEN
    RAISE EXCEPTION 'tool_not_returned' USING ERRCODE = 'check_violation';
  END IF;
  -- Renewal of an already overdue loan is allowed only through the same guards.
  IF EXISTS (SELECT 1 FROM allocation a
             WHERE a.tool_id = NEW.tool_id AND a.id <> NEW.id
               AND a.live AND NOT a.enforced AND a.period && NEW.period) THEN
    RAISE EXCEPTION 'conflicts_with_exception' USING ERRCODE = 'exclusion_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER allocation_guard BEFORE INSERT OR UPDATE ON allocation
  FOR EACH ROW EXECUTE FUNCTION guard_allocation();

-- Migrations also:
--  * grant the application role INSERT and SELECT only on audit_event, and add a
--    trigger rejecting UPDATE/DELETE for every role except the retention role;
--  * revoke DELETE on allocation, loan, tool_block and safety_report from the app role.
```

`AllocationEngine` performs the checks that the trigger does not: eligibility, lending rules, reservation ownership and dates, open reservation issues and acknowledgements. These require service-level tests. The trigger covers writes to `allocation`, so every loan or reservation change must go through `AllocationEngine`.

### `data-models/schemas.py` (Pydantic v2, representative)

The OpenAPI component schemas are the field-level contract. These classes show the shared rules and the cross-field validation that OpenAPI cannot express. In implementation, Pydantic generates the OpenAPI document, and CI compares it with the approved specification.

```python
from datetime import date
from typing import Annotated, Literal, Union
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator


class In(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ConditionIn(In):
    result: Literal["no_issue", "issue_noted"]  # deliberately no default
    note: str | None = Field(None, max_length=1000)

    @model_validator(mode="after")
    def note_when_issue(self):
        if self.result == "issue_noted" and not self.note:
            raise ValueError("note_required")
        return self


class ReservationCreate(In):
    tool_id: UUID
    member_id: UUID | None = None
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def ordered(self):
        if self.end_date < self.start_date:
            raise ValueError("end_before_start")
        return self


class CheckOut(In):
    tool_id: UUID
    member_id: UUID
    reservation_id: UUID | None = None
    due_date: date
    condition: ConditionIn
    borrower_present: Literal[True]
    task_duration_ms: int | None = Field(None, ge=0)


class FollowUpCreate(In):
    loan_id: UUID | None = None
    reservation_id: UUID | None = None
    reminder_id: UUID | None = None
    method: str
    outcome: str = Field(max_length=500)
    occurred_at: AwareDatetime

    @model_validator(mode="after")
    def one_subject(self):
        if (self.loan_id is None) == (self.reservation_id is None):
            raise ValueError("exactly_one_subject")
        return self


class PaperCheckOut(In):
    kind: Literal["check_out"]
    tool_id: UUID
    member_id: UUID
    reservation_id: UUID | None = None
    due_date: date
    condition: ConditionIn | None = None  # missing paper data is recorded, never invented


class PaperCheckIn(In):
    kind: Literal["check_in"]
    tool_id: UUID
    loan_id: UUID | None = None
    condition: ConditionIn | None = None


class PaperBlock(In):
    kind: Literal["block"]
    tool_id: UUID
    reason: Literal["broken", "under_repair", "reported_unsafe"]
    description: str | None = Field(None, max_length=2000)


# Renewal, acknowledgement, reservation and cancellation follow the same pattern.
PaperPayload = Annotated[Union[PaperCheckOut, PaperCheckIn, PaperBlock], Field(discriminator="kind")]


class BackdatedEventIn(In):  # service maps the API's kind + payload into the union
    client_event_id: UUID
    outage_id: UUID
    occurred_at: AwareDatetime
    paper_ref: str | None = None
    event: PaperPayload


class RecoveryLedgerEntry(In):  # stored off-host, not in PrimaryDatabase
    sequence_id: UUID
    installation: str
    action: Literal["block", "block_release", "erasure", "restriction",
                    "restriction_lifted", "objection", "access_removed"]
    subject_type: Literal["tool", "member", "account"]
    subject_id: UUID  # identifiers only, no names or free text
    related_id: UUID | None = None
    effective_at: AwareDatetime
```

### Lifecycle and Integrity Rules

**Locking:** lock `Member` then `Tool`. This also serialises booking limits and eligibility changes. Removing the last coordinator is blocked by locking all active coordinator accounts and counting them.

**Retirement:** refused while the tool has an open loan. When it succeeds, reservations are flagged.

**Lost tool:**
- The loan stays open and blocked until a coordinator records a loss.
- Recording a loss sets `loss_recorded_at`, releases the allocation and retires the tool in one transaction **(design)**.
- If the tool is later found, a coordinator makes an audited correction and the block stays until released.

**Rule changes:** each reservation keeps its `rule_version_id`. A change flags non-conforming reservations without cancelling them.

**Acknowledgement:**
- Check-out requires acknowledgement of the current `loan_rules` version and, if published, the tool's current `safety` version.
- If `missing_safety_text_blocks` is true, a tool without safety text cannot be checked out. The setting has **no default**; the site must choose before Gate C.
- The client always shows "Safety information not provided" and never "no risks".
- A version is publishable only with every language required by the site. This prevents an unreviewed fallback language.
- A document or `equivalent_note` can meet US-027.

**Block release:** release one block at a time with a reason. The tool stays blocked until none are open. Releasing a block does not certify the tool.

**Corrections:**
- Only allow-listed fields can change, through the owning service.
- A date correction passes through `AllocationEngine`.
- Safety blocks cannot be cleared through a correction.

**Restriction and erasure:**
- Restriction suppresses reminders and blocks new bookings, pending the controller's decision **(design)**. Returns and safety warnings remain visible to staff.
- Erasure applies blocking first, then anonymises `Member` and removes linked accounts, sessions and documents.
- It scrubs free text in condition notes, reports, disputes, corrections, follow-ups, warnings, backdated payloads and pilot evidence.
- Exports are expired. Manual review covers free text that may name another person.
- Opaque IDs and non-identifying loan facts remain where retention rules allow. This may still be pseudonymous personal data, so a qualified reviewer must decide.

**Retention:** every period is configuration approved by the controller. Real data is not admitted until it is set (Gate B). Proposed defaults are not applied silently.

## 4. External Integrations
See `integrations/` for integration specs. For this version, they are embedded below. No vendor is selected. Before selection, check terms, data location, subprocessors, transfers, remote access, export, rate limits and cost.

| Service | Protocol | Auth Method | Failover Strategy |
|---------|----------|-------------|-------------------|
| Transactional email | HTTPS API; signed webhooks; SPF, DKIM, DMARC | Per-installation API key; webhook signature | Queued retry, circuit breaker, then manual follow-up |
| Object storage (photos, documents, exports) | S3-compatible HTTPS | Per-installation, least-privilege key | Bounded retry and circuit breaker; core lending continues |
| Off-host backup storage | HTTPS through an encrypting backup tool | Dedicated credential, no delete from the production host where supported | Retry, alert, manual run; a secondary target is a runbook option |
| Recovery ledger storage | S3-compatible HTTPS, off-host, with object retention if available | Write-only application credential | Queued retry and alert; see rules below |
| Uptime and job heartbeat | HTTPS checks and pings | Per-check secret URL, stored as a secret | Independent of the host; second alert recipient |
| Error monitoring | SDK over HTTPS | Project key | Fire-and-forget; local logs remain |
| Domain and DNS | DNS | Provider account with MFA | Documented records and a second authorised person |
| Hosting | Provider tools or SSH | MFA and individual keys | Rebuild by script from backup |
| Device camera and barcode library | Local browser API and bundled library | Browser permission | Typed code is always present |

### Common Resilience Policy (starting values, **design**)

| Setting | Value |
|---|---|
| Timeouts | 3 s to connect; 10 s per read |
| Interactive retries | At most 1, only for idempotent calls |
| Job backoff | About 1, 5, 15 and 30 min with jitter; then hourly up to 24 h |
| Circuit breaker | Open after 5 consecutive transient failures; probe once after 5 min. State is held in each process. |
| Not retried | Permanent 4xx errors |
| Provider 429 | Honour `Retry-After` |

### `integrations/email.md`

**Adapter:** `EmailGateway.send(message, idempotency_key)`, `lookup(idempotency_key)` and `verify_webhook(headers, raw_body)`.

**Provider selection requirement:** it must support send idempotency **or** lookup by caller-supplied reference. Plain SMTP supports neither reliably, so it is not recommended.

**Reminder pipeline:**
1. Every 5 minutes, the scheduler creates due `Reminder` rows. The unique key prevents duplicate rows. A renewal suppresses unsent reminders for the old due date.
2. The worker claims a job and rechecks the loan or reservation, due date, restriction or objection decision, address and relevance. It then commits `sending` before the provider call.
3. The idempotency key is the `Reminder.id`.
4. Success records `accepted`. This does **not** mean delivered.
5. A timeout, crash or stale `sending` row becomes `unknown`. The worker looks it up before any retry. If the result cannot be determined, it does not resend. The item goes to reminder issues for manual follow-up.
6. Resend through the idempotency key only within the provider's documented deduplication window.
7. After an outage, only the latest relevant reminder per loan is sent. Older ones are suppressed.
8. Members without email get an `unreachable` item.

**Limits:**
- Exactly-once delivery cannot be guaranteed. The policy prefers a possible missed email, made visible for follow-up, over a duplicate.
- A return that commits between the final recheck and the provider call can still receive a message.

**Timing:** alert if an eligible reminder has not been accepted 30 minutes after its schedule. This leaves time to act within the NFR-009 one-hour limit.

**Invitation and recovery email:** the job holds only references. The worker creates the token at send time and stores only its hash. A retry issues a new token and revokes the previous one. The link carries the token in the URL fragment, so servers do not log it. Disable provider click and open tracking.

**Webhooks:**
- Verify the signature on the raw body and check the timestamp.
- Deduplicate by `provider_event_id`.
- Tolerate events that arrive out of order. `accepted` never overwrites `delivered` or `bounced`.
- Store no raw payload.

**Content:** localised, with no promotions, minimal personal data and no tracking pixels.

### `integrations/object-storage.md`
- Buckets are private. Browsers get no direct storage URLs. `ApiService` authorises and streams every download.
- **Photos:**
  - Allow-list JPEG, PNG and WebP, with a 10 MB and pixel-count limit.
  - Decode and re-encode on the server, which removes metadata. Create a thumbnail.
  - Discard the original. Convert or refuse HEIC after device testing.
  - A failed upload never blocks saving a tool.
- Signed documents and exports get application-level authenticated encryption before upload. Accept PDF and images only, serve them as attachments and decide on malware scanning at Gate A.
- Upload first, then commit the reference. A daily job removes orphans.
- Exports expire after 24 hours **(design)**. The file is `ready` only after row counts, file hashes and the manifest are complete. The archive holds CSV or JSON plus photos, neutralises spreadsheet formulas and excludes credentials.
- Signed documents are included in person exports where the controller's decision says so.
- Erasure removes all object versions covered by the approved rule.

### `integrations/recovery-ledger.md`
- Each entry is a `RecoveryLedgerEntry`, containing identifiers only.
- **Erasure:** the ledger write must succeed before the request is marked completed.
- **Blocks, restrictions, objections and access removal:** these commit locally at once. A ledger job commits with them and runs immediately. An external failure never delays a safety block.
- Alert if any entry is unshipped after 5 minutes. A host lost before shipping could lose that entry, so the runbook also requires a paper or fallback-list note for new blocks.
- A block release is applied after restore only after a person confirms it. Otherwise the tool **stays blocked**.

### `integrations/monitoring.md`
- Telemetry carries no request bodies, cookies, authorisation headers, query strings, email addresses or tokens. Scrubbing happens before data leaves the host.
- Monitor failure never affects lending.

### `integrations/device-scanning.md`
- The QR payload is the label's random `scan_id` only, not a web link **(PRD-proposed)**.
- Typed codes use 8 characters from an alphabet without `0/O` or `1/I/L` **(design)**.
- Use a bundled decoder loaded only when scanning starts. Native browser barcode support must not be assumed, particularly on iOS. Candidates need a licence and device test.
- Images stay on the device. A denied permission or failed scan returns to typed entry with the form intact.

## 5. Security Design

- **Authentication:** Built-in sign-in with **opaque server-side sessions**. JWT, OAuth2 and public API keys are not used **(design)**.

| Option | Assessment |
|---|---|
| Passwords with TOTP, built in | **Chosen.** No extra subprocessor. Supports separate sign-in identifiers and immediate revocation. The team owns the security risk. |
| External OIDC provider | Less authentication code, but adds cost, a subprocessor and per-installation configuration. Revisit if security review requires it. |
| Email links only | Rejected. Shared or missing email and poor signal make it fragile. |

  - **Passwords:** Argon2id, a 12-character minimum and a common-password check. Use a maintained library.
  - **MFA:** TOTP with one-time recovery codes. Required for coordinators, vendor support and any account with `release_block`, `support_owner` or `pilot_metrics`. A partial session can call only `/auth/mfa` and sign-out. MFA reset needs a documented identity check and is audited.
  - **Cookies:** `__Host-session`, `Secure`, `HttpOnly`, `SameSite=Lax`, one hostname per installation. Rotate after sign-in and MFA. Only token hashes are stored.
  - **Expiry (design, confirm for shared phones):** staff sessions have a 30-minute idle and 12-hour absolute limit. Member sessions have a 7-day idle and 30-day absolute limit.
  - **CSRF:** a per-session token plus an `Origin` check. Pre-session POSTs also check `Origin` and require JSON.
  - **Rate limits (starting values):** 5 failed sign-ins per identifier in 15 minutes, plus a higher per-IP limit for shared networks. Delay rather than lock permanently. Recovery is limited too.
  - **Enumeration:** use generic responses and comparable timing.
  - **Tokens:** single-use. Invitations last 7 days; recovery links last 30 minutes.
  - **Notice before collection:** a member's notice record exists before staff create the record. Staff invitations link to the notice, which must be read before sign-in setup. Collecting a staff email before then needs privacy review.
  - **Shared email or phone:** the identifier is separate from the contact address. Whether this is acceptable is a Discovery decision. Shared mailboxes can compromise account recovery, so such accounts need assisted recovery.
  - **First coordinator:** created by an `OpsToolkit` command that issues an invitation.
- **Authorization:** RBAC with the roles `member`, `volunteer`, `coordinator` and `vendor_support`, plus explicit permissions `release_block`, `support_owner` and `pilot_metrics`.
  - Deny by default through one policy module, with ownership checks in each query.
  - A resource that is not visible returns 404.
  - Load role and status on every request. Access removal revokes sessions immediately.
  - Vendor support needs an active, scoped and unexpired grant. It is read-only, and every access is audited.
  - Operator infrastructure access is separate: individual accounts, MFA, SSH keys, access logs and no shared logins.
  - CI tests every route against the full role matrix.
- **Encryption:** At rest / in transit
  - TLS 1.2+ with 1.3 preferred, plus HSTS. Verified TLS to external services, and to the database if it leaves the host.
  - Encrypted disks or volumes for the database; verify that the chosen host can provide this. Storage-side encryption for objects.
  - Application-level encryption for MFA secrets, signed documents and exports, with versioned keys.
  - Client-side encryption for backups.
  - Disk encryption does not protect against a compromised running host.
- **Secrets management:**
  - Encrypted secret files (for example SOPS with age), decrypted at deployment into read-restricted mounted secrets. Never put them in Git as plain text, images or logs.
  - Separate secrets per environment and installation.
  - A second authorised person holds recovery access to backup and encryption keys. Losing a key makes data unrecoverable.
  - Document rotation, and rotate immediately after suspected exposure or staff departure.

**Installation separation:**
- Each lending point has its own database and database role. Revoke `CONNECT` from `PUBLIC`.
- Use separate object prefixes or buckets with separate credentials, secrets, containers, networks and hostnames.
- The migration role is separate from the runtime role. The runtime role cannot alter schema or disable triggers.
- Before real data, test that one installation's credentials and sessions fail against another.

**Application hardening:**
- Strict Content Security Policy with no third-party scripts, plus frame, content-type and referrer protections. The camera is allowed only for the site's own origin.
- Parameterised queries and output escaping. Neutralise CSV formulas in imports and exports. Limit CSV size and row count.
- Printable output must not fetch remote resources.
- Sensitive API responses use `Cache-Control: no-store`.
- Provide easy sign-out, show the signed-in name and clear client state on sign-out.

**Supply chain and assurance:** lock files, dependency and image scans, secret scanning, and prompt patching of serious findings. Security-sensitive changes get a named reviewer, or the missing review is recorded.

**Audit limit:** the audit trail cannot be edited by application users. It is not tamper-proof against someone with database administrator access. Off-host copies and operator access logs reduce that risk.

**Incidents:** security and data incidents are SEV1. The processor notifies the controller without undue delay and aims for 24 h (C-14, pending). This is not a promise of out-of-hours cover.

## 6. Infrastructure

### Hosting Options (NFR-003)
No quotes were obtained for this design, so the cost column is relative only. The BRD's disputed estimates are €13–92 a month for one pilot point and about €2–7 per point at 20. Finance instead adds a €120 monthly base to €3 per point. None is verified, and none is mapped to these options.

| Option | Isolation | Operating effort | Relative cost | Assessment |
|---|---|---|---|---|
| A. Shared VM; per-installation containers; one PostgreSQL server with separate databases | Logical and process level | Moderate | Lowest | **Recommended for the pilot** |
| B. One VM per lending point | Strongest | Grows with every point | Highest per point | Use for a customer needing dedicated hosting |
| C. Managed PostgreSQL and managed containers | Depends on configuration | Lowest for database operations | Likely higher base cost | Compare quotes at Gate A, especially given one developer |
| D. One shared database with tenant IDs | Weakest | Lowest per point | Low | Rejected: conflicts with the BRD's separate-database proposal |

**Option A risk:** one host failure or bad host change affects every point. An independent off-host backup and a scripted rebuild are required. Option A also puts database patching and recovery on the developer.

**Capacity:** 20 installations would run about 40 Python processes or more. Their memory use is unmeasured. Measure one installation under load and size the host before Gate E.

- **Cloud provider:** Not selected. An EEA-region VM or managed provider with encrypted volumes and an export route.
- **Container orchestration:** Docker with Docker Compose; no Kubernetes **(design)**.
  - Shared: `EdgeProxy` (for example Caddy), PostgreSQL and `BackupAgent`.
  - Per installation: `api`, `jobrunner` and configuration. The same versioned image serves all installations.
  - Run containers as non-root, with health checks, resource limits and restart policies. Only the proxy is public.
- **CI/CD pipeline:** GitHub Actions is proposed.
  1. Run lint, type checks and unit tests.
  2. Run integration tests on real PostgreSQL, including concurrency and the role matrix.
  3. Test migrations from the previous release.
  4. Check the OpenAPI difference and that Spanish and Catalan keys are complete.
  5. Run accessibility checks, which do not replace manual testing.
  6. Build and scan the image.
  7. Deploy to staging with synthetic data.
  8. Require manual approval, then roll out one installation at a time.
  - Releases avoid lending hours and the 24 hours before the busiest session, except urgent fixes.
  - Take a backup before migrations. Use expand-and-contract migrations. State a rollback or forward fix for each.
  - `OpsToolkit` stops at the first failure.
  - This pipeline is for the product code. This repository's `make check` remains its own completion check.
- **Monitoring:**
  - External uptime and TLS-expiry checks.
  - Dead-man's-switch heartbeats for scheduler, worker and backup, so silence raises an alert.
  - Alerts for 5xx rate, latency, oldest queued job, dead jobs, late reminders, bounce rate, ledger lag, export or erasure failure, disk, memory, database connections and backup age.
  - Alerts reach the operator and backup contact through a channel independent of the app. These are not a 24/7 promise.
- **Logging:**
  - Structured JSON with request ID, installation, route template, status, duration and opaque account ID.
  - No bodies, tokens, codes or contact data. Proxy logs must follow the same rules.
  - Restricted access and rotation. Proposed retention is 12 months for security logs and 90 days for reminder delivery logs.
  - `AuditEvent` has its own retention period.

### Backup and Restore (NFR-008)
- Back up each database and its objects **every 12 hours** **(design)**. This leaves margin within the 24-hour loss limit if one run fails. Alert immediately on failure, and escalate if the newest good backup is over 18 hours old.
- Encrypt before upload. Store off the production host, preferably with another provider or account.
- Order the database dump before the object copy, and check every referenced object during restore.
- Retention is a required setting of 30 or 35 days (C-15).
- Test restore before the pilot and quarterly. Record elapsed time against the one-business-day target.

**Restore procedure:**
1. Restore with `mode = restore_hold`, with outgoing email and jobs disabled and public access closed.
2. Reapply ledger entries: erasures, restrictions, objections, access removals and blocks. Apply releases only after confirmation.
3. Revoke all sessions and unused tokens.
4. Reconcile reminders with the provider where possible. Suppress uncertain ones for manual follow-up.
5. Re-enter lost events from paper and compare physical stock. Hold any tool with uncertain location or safety status.
6. A named person approves reopening.

In `restore_hold`, only coordinator reconciliation and the actions needed for it are allowed.

### Outage Fallback
- `GET /fallback-list` produces a readable, printable file that needs no scripts or network. It lists loans, upcoming reservations, blocked tools, creation time, a "do not use after" time and the safety contact.
- It shows only a name or membership reference needed at the desk. There are no contact details unless the controller justifies them.
- A tool-code list shows lending status without claiming safety.
- The maximum age is set by the runbook and must be decided before Gate C. Without a current list, a tool with unknown safety status is not lent.
- Backdated entries are applied one at a time, oldest first, each in its own transaction.
  - Normal rules are evaluated for both the recorded history and current state.
  - A conflict produces an exception. A blocked-tool loan also sets `incident_required`.
  - Events needing identification that cannot be matched stay `needs_review`.
  - Paper entry never releases a block. A backdated block applies immediately.
  - A return is always recordable.
- Outage closure requires all exceptions to be resolved and disposal of sheets and old lists to be confirmed.

### Environments, Operations and Exit
- **Environments:** local and staging use synthetic data only. Production gets real data only after Gates B and C.
- **Scripts:** `provision`, `upgrade`, `backup`, `restore`, `rights-erase`, `pilot-metrics`, `exit-export` and `exit-delete`. Destructive scripts need the installation name, a dry run, the recorded written instruction and confirmation. They produce evidence outside the database being deleted.
- **Exit:** export and verify, obtain the instruction, return the data, delete the database, objects and secrets, then record backup expiry.
- **Runbooks:** outage, safety block failure, email failure, restore, security or data breach, lost paper sheet, key rotation and developer absence. The backup contact rehearses them.

### Client, Localisation and Support
- **Supported browsers (design, confirm at Gate A):** the current and previous major versions of Safari on iOS and Chrome on Android. Test on the pilot's actual devices.
- Build the SPA once. Installation settings come from the API.
- Keep form data in memory after errors. Do not store member data persistently on the device. A page reload can therefore lose an unsaved form.
- Retain the idempotency key and operation type in `sessionStorage` until the result is known.
- Show "Saved", "Not saved" or "Result unknown" explicitly.
- Use WCAG 2.1 AA as the target and test it; make no conformity claim.
- `Localisation` uses `es` and `ca` message files for the interface, email and printables. A release check fails on missing keys. People must still review that the meanings match.
- Help pages and the safety route are in the app. The poster, one-page guides and training plan are printable documents. The safety page says it is **not an emergency channel**.

## 7. Performance Considerations

- **Expected load:**
  - Per installation: 500 tools, 500 members, 25 concurrent users and 5 requests per second **(PRD-proposed)**.
  - Test data also includes 10,000 loans, 2,000 live or past reservations and 100,000 audit events **(design)**.
  - Test a 70/30 read/write mix, plus simultaneous requests for the same tool.
  - Also test 20 installations on the target host with realistic simultaneous peaks. Passing one installation alone does not prove shared-host capacity.
- **Test network (design):** 150 ms round trip, 1.6 Mbps down and 750 kbps up, on a mid-range Android phone. Also test the site's real connection.
- **Targets:**
  - 95% of catalogue and availability pages usable in under 2 s, measured separately for first and repeat visits.
  - p95 save time under 3 s, measured from the client.
  - Internal server budgets: p95 300 ms for reads and 500 ms for writes.
  - Initial compressed JavaScript and CSS under 200 KB. Lazy-load the scanner and coordinator views.
- **Bottlenecks:**
  - Cold loads over weak signal.
  - Unresized photos.
  - Argon2 CPU and memory use on a shared host. Tune and limit concurrency.
  - Database connections. Twenty installations at 4 API and 2 worker connections need 120, so cap pools, set server limits with headroom and add PgBouncer only if measured.
  - Exports and image processing. Limit worker concurrency, stream files and avoid them in lending hours where practical.
  - Per-tool locks are very short and affect only that tool.
- **Caching strategy:**
  - No server cache.
  - Never cache availability, blocks, loans or reservations.
  - Hashed static assets are immutable. The entry HTML is revalidated.
  - Thumbnails use `Cache-Control: private, no-cache` with an ETag, so every use is revalidated against the session.
  - Catalogue responses use `no-store` in v1. The catalogue includes block status.
  - Compress text. Paginate lists.
  - There is no offline service worker.
- **Database indexing:**
  - Exclusion GiST index on live enforced allocations; a B-tree on `allocation.tool_id`.
  - Open loans: unique by tool for normal loans, and indexed by due date.
  - Open blocks by tool, open reservation issues and ready jobs, as partial indexes.
  - Foreign keys used by history queries, with `(member_id, checked_out_at)` and `(tool_id, checked_out_at)` composites if query plans need them.
  - Audit by record and time.
  - Trigram search on normalised text. Typed and scanned codes use unique indexes.
  - Check plans with `EXPLAIN ANALYZE` on the test data. Add a partial index for live non-enforced allocations if needed.
- **Async processing:** email, exports, ledger shipping, orphan cleanup, expiry, retention and metric snapshots run in `JobRunner`.
  - Allocations, returns and blocks are **always synchronous**.
  - Jobs use leases and bounded attempts. Dead jobs raise alerts and are never silently dropped.
- **Scaling:** `ApiService` keeps no business state in memory. Per-process circuit state is disposable. Add replicas within the connection budget, then move PostgreSQL or selected installations to separate hosts.

**Pilot measures:**
- `task_duration_ms` measures application screen time. Cataloguing time through label attachment, and comparison with the current method, still need observation. Client timing is stored as `PilotEvidence`.
- Backdated and test records are excluded from speed measures.
- Report counts with percentages, "not measurable" when the denominator is zero and "incomplete" when checks were missed.
- Store aggregate reminder snapshots before 90-day logs expire.
- Fix metric definitions before launch, including assisted reservations, backdated returns and original versus renewed due dates.

### Required Release Tests

| Area | Cases |
|---|---|
| Booking integrity | Parallel reservations; walk-in against reservation; cancellation during check-out; renewal conflict; overdue chain; late and early return; same-day reissue; booking limits; daylight-saving days |
| Blocks | Block racing reservation and check-out; check-in with block; several blocks; retired tool; direct database write attempts |
| Exceptions | Overlapping and blocked-tool paper loans; no new claim over an exception; resolution without clearing blocks |
| Retries | Lost response, repeated key, changed payload |
| Reminders | Crash before and after provider acceptance, renewal, return, outage recovery, repeated and unordered webhooks |
| Security and privacy | Role matrix, member identity leakage, installation separation, MFA, immediate revocation, log scrubbing, export completeness, erasure |
| Recovery | Full restore with ledger replay, missing key rehearsal and objects check |

## 8. Technical Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| No recorded PRD approval was found; owner and C-01 to C-16 decisions are open | Design rework; phase 06 built on unapproved input | Record reviews through the owner's review process; recheck this design if PRD bytes change |
| The Must scope may not fit one developer in 8 weeks; this design adds integrity, privacy and recovery work | Late or unsafe pilot | Estimate every story at Gate A; use the build reductions in section 2; cut in PRD order; extend or re-approve scope. Never cut safety, privacy or legal gates. |
| One developer holds all knowledge | Slow recovery and unreviewed high-risk changes | Backup contact, runbooks, rehearsals and named review |
| Built-in authentication is implemented wrongly | Account takeover | Maintained libraries, targeted tests, independent review before real data; reconsider OIDC |
| A write bypasses the allocation guard or lock order | Double allocation or deadlock | One writer module, database constraints, concurrency tests; retry a deadlocked transaction once, safely |
| Refusing all bookings during an overdue loan is too strict | Members cannot book distant dates or move flagged reservations | Confirm in Discovery; any relaxation must change the guard and its tests |
| The system cannot know about physical actions or unreceived reports | Unsafe or missing tool shown as available | Published safety route, response time set by the site, weekly stock check; never describe "available" as safe |
| Old fallback list during an outage | Blocked tool is lent | Maximum age, immediate annotation of new blocks, withhold when unknown, incident review |
| A restore loses recent records or actions | Wrong availability; erased data or access returns | 12-hour backups, off-host ledger, restore hold and physical reconciliation. Ledger lag remains a residual risk. |
| Shared host fails or is compromised | All installations are affected; separation may fail | Off-host backups, scripted rebuild, least privilege, patching; dedicated hosting if needed |
| Backup job or key fails | Data cannot be recovered | Backup-age alert, key held by a second person, restore tests |
| Email outcome is uncertain or mail goes to spam | Missed or late reminders | Idempotent provider, no blind resend, domain authentication, bounce alerts, manual follow-up |
| Camera scanning is unreliable on pilot phones | Slow desk work | Test real labels and light; typed code is primary fallback; US-013 can be cut only if its Must trigger does not apply |
| Weak signal at the desk | Speed targets missed; result unknown | Small client, idempotency, status check, paper fallback; test connectivity in Discovery |
| Shared phones or email addresses | Misattributed actions or compromised recovery | Short staff sessions, visible identity, easy sign-out, assisted recovery |
| Personal data in free text, photos or paper | Privacy breach or incomplete erasure | Field guidance, length limits, metadata stripping, erasure coverage, manual review, disposal confirmation |
| Hosting estimates conflict | Running cost exceeds funding | Quote options A and C at Gate A; measure monthly cost |
| Legal, retention or residency decisions arrive late | Gates B or C slip | Keep values configurable, require them explicitly and involve qualified review early |

### Decisions Needed Before Build (Gate A)
1. Is built-in authentication acceptable, and how are shared contact details handled?
2. Hosting option A or C, based on quotes, and which providers?
3. The overdue booking rule, collection before the start date and lost-tool closure. Until the site decides on early collection, refuse it **(design)**.
4. The deferred support log and pilot metrics screens, and the operator-run erasure procedure (privacy review).
5. Browser, device, network and load assumptions.
6. Malware scanning for uploaded documents.

**Needed before Gate B or C:** retention periods, backup retention, restriction effects, lending rules, missing-safety-text behaviour, required languages, fallback-list age and safety report response times.

### Story Traceability

| Epic | Stories | Main components | Endpoint groups | Main entities |
|---|---|---|---|---|
| E01 | US-001–007 | IdentityAccess, MemberPrivacy | EG-Public, EG-Auth, EG-Accounts, EG-Members, EG-Texts | Account, AuthSession, AuthToken, MfaCredential, Member, PrivacyNoticeRecord, TextVersion |
| E02 | US-008–015 | Catalogue, ObjectStore, WebClient | EG-Tools, EG-Labels, EG-Imports, EG-Texts | Tool, Label, ToolImport, TextVersion |
| E03 | US-016–022 | AllocationEngine, Catalogue | EG-Tools, EG-Rules, EG-Reservations | Reservation, ReservationIssue, Allocation, LendingRuleVersion |
| E04 | US-023–028 | Lending, AllocationEngine | EG-Loans, EG-Acknowledgements, EG-Texts | Loan, LoanRenewal, ConditionRecord, Acknowledgement |
| E05 | US-029–034 | SafetyControl, AllocationEngine, RecoveryLedger | EG-Safety, EG-Public | SafetyReport, ToolBlock, WarningTarget, WarningRecord |
| E06 | US-035–038 | Reminders, JobRunner, EmailGateway | EG-FollowUp, EG-Webhooks | Reminder, FollowUp, ProviderEvent, Job |
| E07 | US-039–047 | RecordsDataControl, OpsToolkit, RecoveryLedger | EG-Records | Dispute, Correction, AuditEvent, DataRequest, ExportJob |
| E08 | US-048–055 | Continuity, OpsToolkit, BackupAgent, Telemetry, IdentityAccess | EG-Continuity, EG-Support, EG-Public | ReconciliationRecord, BackdatedEvent, ReconciliationException, SupportGrant, RecoveryLedgerEntry |
| E09 | US-056–060 | Localisation, WebClient, SupportLog | EG-Public, EG-Support | LendingPoint, TextTranslation, SupportLogEntry |
| E10 | US-061–066 | PilotEvidence, OpsToolkit (US-061 is a document only) | EG-Pilot | PilotEvidence |
