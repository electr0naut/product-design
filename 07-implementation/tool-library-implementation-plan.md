# Implementation Plan: Tool Library

## 0. Status and basis

| Item | State |
|---|---|
| Plan date | 2026-11-28 |
| Nature | A plan only. No application code, Docker files, CI configuration, migrations or runnable application were created. Paths, interfaces, test names and product commands below are **proposals**. |
| Authority | It approves no build or spending. Pilot build needs Gate A. |
| Review gate | `review/` was listed during this planning pass. `review/tool-library.json` was not there, so I found **no recorded approval** of the PRD, design or backlog. The input bundle's "Approved Inputs" heading is not evidence of approval. This plan records no decision. |
| Hashes checked | BRD `28e91dcf…4424` and PRD `86b24c06…4b9f` match `backlog.lock.json`. The technical design on disk is `04efa08a…92f`; the backlog lock does not cover it. |
| Not checked | Individual story hashes were not recomputed, and `validate_backlog.py` was not run. The design's OpenAPI, SQLAlchemy, Pydantic and SQL listings have not been parsed or run. |
| Source control | The session's starting git status showed the BRD, PRD, design and backlog as untracked. Commit the reviewed bytes before relying on them. |

**Read these five points first:**

1. **The Must scope very likely does not fit one developer in 8 weeks** (about 40 working days). There are 60 Must stories: 3 S, 26 M, 22 L and 9 XL. The stories treat XL as more than 3 days. Even if each of the other 51 took only 1 day and each XL only 3, the total would be 78 days. This is a rough floor, not an estimate: S stories may take less than a day, while M, L and XL may well take more. It also leaves out review, rehearsal, translation and defect work. Gate A needs a real estimate and a scope, capacity or schedule decision (§11).
2. **Shared foundations have unclear or conflicting owners.** Several stories also use something before the story that creates it (§2).
3. **Some behaviour needed before real lending has no story or no design.** Examples are loss recording, app terms, wrong-tool correction and several endpoints (§5.3, §12).
4. **The design listings need fixes before they become migrations.** One allocation guard check appears to fail open (§4.3).
5. **Two items are due soon.** US-060 time logging is needed when Discovery starts, proposed for Monday 2026-11-30. US-061 is Discovery material. Neither needs application code. Confirm the Discovery budget and privacy handling first.

---

## 1. Repository layout and ownership

### 1.1 Where the code goes (proposal)

Create a **separate product repository**, here called `tool-library/`. This repository is a clone-per-product document template, and its `src/app/` is the template's dashboard. Keeping the product separate avoids mixing two applications and two CI contracts. This repository's `make check` stays its own completion check. If the owner prefers a monorepo, put the same tree under `product/` and give it separate CI jobs.

The reviewed documents stay here as the system of record. The product repository records their hashes in `docs/inputs.lock.json`.

```text
tool-library/
  backend/
    pyproject.toml  uv.lock  alembic.ini
    app/
      main.py                  # ApiService factory, error mapping, middleware
      settings.py              # typed settings; fails on missing required values
      platform/                # db, uow, idempotency, jobs, audit, rate_limit, logging
      modules/
        identity/  member_privacy/  catalogue/  allocation/  lending/
        safety/  reminders/  records/  continuity/  support/  pilot/  localisation/
          # each: router.py  service.py  models.py  schemas.py  queries.py
      adapters/                # email/  object_store/  recovery_ledger/  monitoring/
      worker/                  # JobRunner: scheduler.py, runner.py, handlers/
    migrations/versions/
    tests/{unit,integration,concurrency,security,contract,migrations,recovery}/
  web/
    src/{app,features,api,i18n,scanner,printables}/
    tests/  e2e/
  contracts/openapi.yaml       # extracted from design §2
  locales/{es,ca}/             # one source for UI, email and printables
  ops/
    compose/  caddy/  toolkit/ (provision, upgrade, backup, restore,
    rights_erase, pilot_metrics, exit_export, exit_delete, first_coordinator,
    load_notice)  monitoring/  runbooks/  secrets/ (encrypted only)
  perf/
  docs/{specs,decisions,training,help}/
  .github/workflows/ci.yml
  Makefile
```

The design says it does not create `api-specs/`, `data-models/` or `integrations/`. In the product repository, `contracts/`, the module `models.py` files, `migrations/` and `adapters/` take those roles.

### 1.2 Ownership boundaries

| Owner | Owns (sole writer) | Must not |
|---|---|---|
| `identity` | Account, AuthSession, AuthToken, MfaCredential, SupportGrant, RateLimitBucket, the policy module | Let routers make their own role decisions |
| `member_privacy` | Member, PrivacyNoticeRecord, eligibility check | Write reservation issues directly |
| `catalogue` | Tool, Label, ToolImport, safety text publishing | Write allocations |
| `allocation` | **Allocation, ReservationIssue**, Reservation, LendingRuleVersion, availability | Make external calls while holding a lock |
| `lending` | Loan, LoanRenewal, ConditionRecord, Acknowledgement | Write Allocation |
| `safety` | SafetyReport, ToolBlock, WarningTarget, WarningRecord | Mark a target warned automatically |
| `reminders` | Reminder, FollowUp, ProviderEvent | Resend an unresolved `unknown` |
| `records` | AuditEvent writer, Dispute, Correction, DataRequest, ExportJob | Bypass the owning service in a correction |
| `continuity` | ReconciliationRecord, BackdatedEvent, ReconciliationException | Release a block or invent missing facts |
| `support`, `pilot` | Support information, PilotEvidence | Hold member names in pilot data |
| `platform` | Job, IdempotencyRecord, unit of work | Store tokens, message bodies or personal data copies |

The design names `AllocationEngine` as the sole writer of Allocation and ReservationIssue. Assigning Reservation and LendingRuleVersion to the same module is this plan's proposal. Shared ownership of `text_version` also needs one `texts` service in `member_privacy`, with a policy for each text kind.

Enforce boundaries with an import-rule test (`tests/unit/test_module_boundaries.py`). It rejects cross-module model imports for writes. Services receive the caller's transaction and never commit. Only the unit of work commits.

### 1.3 People to name before build

Engineering Lead, technical owner, developer, second authorised person, backup contact, named reviewer for high-risk changes, privacy adviser, and site owners for lending rules, safety and support. If a required review does not happen, record that it is missing.

---

## 2. Dependency corrections and shared foundations

The `depends_on` fields are not enough to order the build. The **WP** labels below exist only in this plan. They are not new story IDs, and each is part of an existing story.

| WP | Foundation | Problem found | Build as part of |
|---|---|---|---|
| WP-1 | Runtime, CI, real PostgreSQL test harness, migration and runtime roles | US-051 has no dependants, but nearly everything needs it | US-051 part (a), first |
| WP-2 | `LendingPoint` | US-007, US-017, US-030 and US-051 may each create it | US-051(a) |
| WP-3 | AuditEvent table, grants, trigger and writer | US-001 and US-042 both claim it; US-007 writes audit earlier | US-042 writer part, before US-007. US-042 search stays after US-003 |
| WP-4 | IdempotencyRecord and `/operations/{key}` | US-005 needs it, but US-019 creates it | Before US-005 |
| WP-5 | Job table, runner, leases, heartbeat hook | US-001 builds it; US-010 and US-015 only assume it | US-001 |
| WP-6 | Booking schema baseline: Reservation, ReservationIssue, Allocation, Loan, ToolBlock, reconciliation tables, constraints and guard | US-016, 017, 019, 020, 023 and 032 conflict over migrations. US-023 does not depend on US-020, which creates ReservationIssue | One migration chain before US-016. Behaviour stays with its stories |
| WP-7 | Idempotent `flag_reservations()` | US-032 must flag in the block transaction, but US-022(a), which depends on US-032, proposes the operation | US-032 |
| WP-8 | Warning target snapshot | US-025 needs targets, but it does not depend on US-033 | The WarningTarget part of US-033, between US-032 and US-025 |
| WP-9 | RecoveryLedger format and write adapter | First used by US-004. The design format cannot rebuild a lost block (§4.3) | Decide the format before US-004 |
| WP-10 | ObjectStore with private storage and encryption | First built by US-010 (**Should**), but needed by US-043 and US-046 and used by US-052 | A Must slice before US-043, even if photos are cut |
| WP-11 | Localisation loader and key check | US-056 comes after stories that already need it | US-056 mechanism, before US-007 UI. Language selection and review stay later |

**Other corrections for the backlog owner.** Editing any story invalidates the lock, so rerun validation and review afterwards.

- **A Must depends on a Should:** US-041 depends on US-027. US-043 and US-045 inherit that dependency. Proposal: leave document fields out of the correction allow-list and remove the dependency. If counsel requires signatures, make US-027 Must instead.
- **Eligibility withdrawal flagging (US-006):** assign it to US-019, with its test.
- **Other issue kinds:** `retired` belongs to US-009, `rule_change` to US-022, and `exception` to US-049.
- **No cycles to introduce:** US-023, US-025 and US-032 must not depend on US-022. If US-001 to US-003 are made to depend on US-042, there is a cycle; WP-3 avoids it.
- **Sequencing the dependencies do not show:** US-052 must precede any migration of non-disposable data. US-063 timing capture must be live before the first measured loan. US-065 snapshots must run before reminder logs expire.
- **XL splits:** US-001, 019, 022, 037, 043, 045, 049, 051 and 053 need owner-approved splits before work starts. Use the splits proposed in each story.

---

## 3. Component implementation tasks

Interfaces are proposed signatures. Every state-changing service takes `(uow, actor, command)`.

### 3.1 Platform and `ApiService` (US-051, US-042, US-019)

**Tasks**
1. App factory, request ID, structured logging with an allow-list, and security headers.
2. Error envelope `{code, message, details, request_id}`. Map FastAPI 422 to 400, without echoing submitted values in `details`.
3. `UnitOfWork`: set READ COMMITTED explicitly, because the guard depends on it. Retry a deadlocked transaction once, as a whole.
4. Idempotency: `begin(account_id, key, route, request_hash)` and `complete(status, resource_type, resource_id)`. Replays re-render the response under the caller's current permissions.
5. `audit.record(uow, actor, action, record_type, record_id, detail)`, rejecting unlisted detail keys.
6. `jobs.enqueue(uow, type, dedupe_key, payload, run_at)`. Claim with `FOR UPDATE SKIP LOCKED`; leases and bounded attempts.
7. Cursor pagination (25 default, 100 maximum), version checks and CSRF with `Origin`.

**Done when:** a forced failure leaves no change, audit event, job or idempotency result. Two concurrent requests with one key apply once. A changed payload returns 409. A dead job stays visible.

### 3.2 `IdentityAccess` (US-001–004, US-034, US-055)

- **Interfaces:** `authorise(principal, action, resource) -> Allow | Deny`; `revoke_all(account_id)`; `require_full_mfa(principal)`.
- **Tasks:** invitations and first coordinator; Argon2id passwords with a common-password check; opaque sessions; recovery; TOTP and recovery codes; rate limits; last-coordinator lock; `release_block` grant; support grants with an explicit route allow-list.
- **Done when:** a generated role-matrix test fails for any route without a policy entry. Revocation applies on the next request. The test-only principal cannot be loaded with production settings, and a test proves it. Built-in authentication has Gate A acceptance and independent review before real data.

### 3.3 `MemberPrivacy` and texts (US-005–007, US-014, US-026)

- **Interfaces:** `record_notice(...)`; `is_eligible(uow, member_id) -> Eligibility`; `publish_text(kind, tool_id, translations)`; `required_acknowledgements(member_id, tool_id, loan_id) -> list[Missing]`.
- **Tasks:** public layered notice; minimal member records that reject extra fields; eligibility; immutable text versions that require every site language.
- **Done when:** no member exists without a notice record; an old acknowledgement never satisfies a newer version; search terms and bodies are absent from logs.

### 3.4 `Catalogue` (US-008, 011, 012, 014, 016; conditional US-010, 015)

- **Tasks:** labels and printable sheets, tools, accent-folded `search_text`, replacement locking, member and staff response models, retirement (US-009, after loans exist).
- **Done when:** two requests for one label yield one success; the QR payload is only `scan_id`; typed entry works with no camera; "Available" is never worded as safe.

### 3.5 `AllocationEngine` (US-017–022, and parts of US-009, 023–025, 028, 032, 041, 049, 050)

Build this as the only booking write path.

```text
availability(tool_id, from, to) -> list[DayStatus]
reserve(cmd) | change(cmd) | cancel(cmd) | keep(cmd) | mark_missed(cmd)
collect(reservation_id, loan_id, due) | walk_in(tool_id, member_id, loan_id, due)
renew(loan_id, new_due) | release(loan_id)
flag_reservations(tool_id | selector, kind, source_id)
record_exception_claim(loan_id, period, exception_id) | try_enforce(allocation_id)
```

**Tasks**
1. Lock Member then Tool with `FOR NO KEY UPDATE`. A path that locks only Tool must not lock a Member afterwards.
2. Always lock the Tool before updating its Allocation rows. This avoids relying on the trigger's later lock.
3. Check eligibility, restriction, rules, ownership, dates and open issues in the service. The trigger does not check them.
4. Recheck late and missed conditions live.
5. Map `tool_blocked`, `tool_retired`, `tool_not_returned` and `conflicts_with_exception` to 409. Map `allocation_no_overlap` to `dates_unavailable` (proposed code).
6. Calculate dates in the lending point's time zone through an injectable clock. The database guard uses `now()`, so database boundary tests need dates built relative to database time.
7. Refuse overdue renewal and early collection until the site decides.

**Done when:** every "Booking integrity" and "Blocks" case in §8.3 passes on real PostgreSQL, including direct writes using the runtime role.

### 3.6 `Lending` (US-023–028, US-036 data, loss recording)

- **Tasks:** acknowledgements; reserved and walk-in check-out; return, including an atomic block; renewal; signed documents (conditional); loss recording once it has a story ID.
- **Done when:** loan, condition, allocation, links, audit and idempotency commit together; no condition result is preselected; a return is accepted for overdue, blocked and retired tools; a failed check-in with block saves neither.

### 3.7 `SafetyControl` (US-029–034)

- **Interfaces:** `apply_block(uow, tool_id, reason, report, effective_at)`; `release_block(uow, block_id, reason)`; `snapshot_targets(uow, block_id)`; `record_warning(...)`.
- **Tasks:** public safety page; block service used by every caller; reports; warnings; release with MFA.
- The service **must lock the Tool row before inserting a ToolBlock.** The allocation trigger does not guard that insert, and the foreign key's lock does not conflict with `FOR NO KEY UPDATE`.
- The design puts target creation in the check-in transaction but also says warning steps never undo a block. US-033 leaves the choice to the Engineering Lead. Proposal: commit a snapshot job with the block, run it at once, and store an explicit `pending/ready/failed` state. A list that is not ready must never appear empty. This requires a design change, including how to capture who was affected at block time.
- **Done when:** no claim is accepted after a block commits; ledger or snapshot failure leaves the block in place; one release leaves other blocks open.

### 3.8 `Reminders` and `EmailGateway` (US-036–038; conditional US-035)

- **Interfaces:** `send(message, idempotency_key)`, `lookup(idempotency_key)`, `verify_webhook(headers, raw_body)`.
- **Tasks:** overdue query; scheduler every 5 minutes; recheck, then commit `sending`, then call; `unknown` handling; latest-only recovery; webhooks; issues and follow-up.
- **Done when:** a crash before or after acceptance causes no blind resend; unordered webhooks never downgrade delivery state; unreachable members are visible.

### 3.9 `RecordsDataControl` (US-039–047)

- **Tasks:** history; own records and disputes; corrections; audit search; data requests; export pipeline; person and installation exports; restriction; erasure and exit.
- Build a **personal-data registry** that lists every field's export, scrub and retention rule. A test must fail when a new column has no rule. Start it with the first migration, not at US-043.
- **Done when:** member views leak no other identity; an export is `ready` only after counts and hashes are verified; erasure supports dry run and safe rerun, and refuses to run without approved retention settings.

### 3.10 `Continuity` (US-048–050)

- **Tasks:** self-contained fallback list and paper sheet; outage records; one transaction for each backdated event; exceptions; reconciliation.
- **Done when:** conflicting paper facts are recorded visibly without allowing a further conflicting claim; entry never releases a block; an outage cannot close with unresolved exceptions or unconfirmed disposal.

### 3.11 `JobRunner`, `ObjectStore`, `RecoveryLedger`

| Job handler | Dedupe key (proposed) | Story |
|---|---|---|
| Invitation and recovery email | record reference and issue sequence | US-001, 002 |
| Reminder schedule and send | schedule window; `Reminder.id` | US-037, 035 |
| Late and missed flagging | reservation, kind and date | US-022 |
| Ledger shipping | ledger sequence ID | US-004, 032, 034, 044, 045 |
| Export build and expiry | export ID and stage | US-043, 046 |
| Orphan and import cleanup | object or date | US-010, 015, 027, 043 |
| Retention | data type and date | US-045 |
| Metric snapshot | period | US-065 |

Handlers must be idempotent. Circuit state is held per process. Upload objects before committing references. Encrypt documents and exports in the application.

### 3.12 `WebClient`, `Localisation`, support and pilot

- React and TypeScript SPA. Vite is proposed. Generate API types from `contracts/openapi.yaml`.
- One save-state helper shows **Saved / Not saved / Result unknown**. It keeps only the idempotency key and operation type in `sessionStorage`. After an unknown result, it offers a status check and the paper fallback.
- Keep form data in memory after errors. Store no member data persistently. Clear state on sign-out.
- Lazy-load coordinator views and the scanner. Initial compressed JavaScript and CSS stay under 200 KB.
- US-056, 058 and 059: `es` and `ca` text, help, poster, support page and runbooks. US-057: training pack and rehearsal, after screen names settle.
- US-060 is a spreadsheet and US-061 is an invented-data document. Neither has application code. Keep filled logs and payer responses outside Git.
- US-066 is in the app. US-062 to 065 use `OpsToolkit` queries and snapshots; `/pilot-metrics` and `/support-logs` stay deferred.

---

## 4. Data model and migrations

### 4.1 Proposed migration chain

Migrations run under the migration role. Numbers show order, not existing files.

| Revision | Content | Host |
|---|---|---|
| 0001 | `btree_gist`, `pg_trgm`, role grants, LendingPoint | WP-1, WP-2 |
| 0002 | Account (member link without FK yet), append-only AuditEvent | WP-3 |
| 0003 | TextVersion (tool link without FK yet), TextTranslation, PrivacyNoticeRecord | US-007 |
| 0004 | AuthToken, Job | US-001, WP-5 |
| 0005 | AuthSession, RateLimitBucket, MfaCredential | US-002, 003 |
| 0006 | IdempotencyRecord, Member, deferred member FKs | WP-4, US-005 |
| 0007 | Tool, Label and indexes; Tool FK on TextVersion | US-011, 008 |
| 0008 | LendingRuleVersion | US-018 |
| 0009 | Reservation, ReservationIssue, Loan, SafetyReport, ToolBlock, reconciliation tables, Allocation | WP-6 |
| 0010 | Exclusion constraint, `guard_allocation`, delete revocations | WP-6 |
| 0011+ | One additive revision each for: Acknowledgement and ConditionRecord; WarningTarget and WarningRecord; LoanRenewal; Reminder, FollowUp and ProviderEvent; PilotEvidence; Dispute and Correction; DataRequest and ExportJob; SupportGrant; ToolImport (conditional) | Owning story |

Do not create SupportLogEntry while it is deferred. If tables are first needed in a different order, add a new revision. Never rewrite an applied one.

### 4.2 Rules

- Add the `CHECK` constraints for string enumerations that the listing leaves to migrations.
- Use expand-and-contract. Each revision states its rollback or forward fix.
- CI tests an empty database upgrade and an upgrade from the previous release with synthetic data. After the first release, it checks for model and migration drift.
- Extensions are installed with the required privilege, never by the runtime role.
- The runtime role cannot change schema, disable triggers, update or delete AuditEvent, or delete Allocation, Loan, ToolBlock or SafetyReport. Retention uses a separate role.
- No tenant column is added. Each installation has its own database.

### 4.3 Resolve before writing the affected migration

| ID | Issue | Proposed action |
|---|---|---|
| DM-1 | In `guard_allocation`, if `lending_point` has no row, `today` is NULL. `due_date < today` is then not true, so a new reservation can pass despite an overdue loan. This comes from reading the SQL; it was not run. | Raise an error when `today` is NULL. Require one valid time zone. Add a direct database test. |
| DM-2 | The guard does not refuse renewal of the same overdue loan, despite its nearby comment. | Enforce the interim refusal in the service, test it and correct the comment. Decide whether the database should enforce it too. |
| DM-3 | The ledger entry cannot rebuild a lost block, which needs a reason and applying user. A subject may also be newer than the backup. | Extend the format with non-free-text fields and define handling of unmatched subjects. Until then, restore stays held. |
| DM-4 | The ledger has no entry for permission reductions or grant revocation. | Add actions, or revoke all grants and require role review before reopening. |
| DM-5 | `Loan.due_date` and `ConditionRecord.result` cannot represent missing paper data. | Design an explicit missing-data state before US-049. Store no invented values. |
| DM-6 | A wrong-tool correction conflicts with immutable `Allocation.tool_id`, unique `loan_id` and revoked delete. | Design it, or explicitly exclude it with a manual procedure. |
| DM-7 | There is no storage for fallback-list maximum age, collection reminder lead time, site default language or the objection's processing scope. | Add typed fields once decided. |
| DM-8 | There is no model for legal data blocking; only a status exists. | Obtain a controller definition before US-045. |
| DM-9 | `NULLS NOT DISTINCT` needs PostgreSQL 15 or later and matching library support. | PostgreSQL 16+ satisfies the server need. Pin and test the library versions. |
| DM-10 | `/me`, sessions and notice records use accounts that may have no member. Erasure also faces restricted account foreign keys. | Clear account fields and keep opaque rows, subject to privacy review. |

---

## 5. API work

### 5.1 Contract process

1. Extract design §2 into `contracts/openapi.yaml` and validate it.
2. Resolve §5.3 through reviewed design changes.
3. CI compares the Pydantic-generated document with the approved contract. Compare only implemented operations during the build and require full agreement at release. List deferred operations explicitly.
4. Replace generic objects with typed, role-specific response models, especially wherever identity may appear.

### 5.2 Endpoint delivery

| Group | Paths (under `/api/v1`) | Increment |
|---|---|---|
| Public | `/privacy-notices/current`, `/health`, `/support-info` | I0–I2; support part in I7 or earlier |
| Auth, accounts, members, texts | `/auth/*`, `/me`, `/invitations`, `/accounts/{id}`, `/members*`, `/text-versions` | I1–I3 |
| Tools, labels, rules | `/tools*`, `/labels*`, `/lending-rules` | I2 |
| Booking and blocks | `/reservations*`, `/operations/{key}`, `/tools/{id}/blocks`, `/blocks/{id}/*` | I3 (`operations` in I1) |
| Lending | `/acknowledgements`, `/loans*`, `/reservation-issues` | I3–I4 |
| Follow-up | `/overdue-loans`, `/reminder-issues`, `/follow-ups`, `/webhooks/email` | I4–I5. US-022 needs `/follow-ups` first |
| Records and continuity | histories, `/disputes*`, `/corrections`, `/audit-events`, `/fallback-list`, `/backdated-events`, `/reconciliations` | I5; audit search may start earlier |
| Rights, export, support access | `/data-requests`, `/exports*`, `/support-grants*` | I6 |
| Pilot | `/stock-checks` | I5 |

Conditional: `/tools/{id}/photo`, `/tool-imports*`, `/acknowledgements/{id}/document` and `/fault-reports`. Deferred: `/support-logs` and `/pilot-metrics`.

US-016 shows a photo only if US-010 is delivered.

### 5.3 Contract gaps to settle

| Gap | Needed by |
|---|---|
| Idempotency for member, tool, label batch, stock check and dispute creation. Proposal: add the key to each, or approve another duplicate rule for that endpoint | US-005, 008, 011, 066, 040 |
| Read or list acknowledgement status and IDs; write `equivalent_note` | US-023, 026, 027 |
| Staff `member_id` filter on reservations | US-021 |
| Site languages before sign-in | US-056 |
| Contact recording and resolution in one transaction, or confirmed as separate | US-022 |
| Add receipt confirmation after a report is saved, if required | US-031 |
| Warning snapshot readiness state; cross-tool outstanding list if required | US-033 |
| Staff-assisted dispute submission | US-040 |
| Export review before release, if required | US-043 |
| Volunteers listing open outages; resolving `needs_review`; payloads for four backdated event kinds; paper safety report fields | US-049, 050 |
| `vendor_support` scope-to-route and field map in the contract | US-055 |
| Handling of non-safety in-app reports | US-029 |
| Timing fields for cataloguing, reservation and acknowledgement, or observation only | US-063 |
| A story for `POST /loans/{id}/loss`; owner for `app_terms` publication and display | Before the first real loan |
| `oneOf` for follow-up subject; kind-specific role rules for text publication | Contract validation |

---

## 6. Integrations

No vendor is selected. Each adapter gets a fake, shared contract tests and a sandbox check once a provider is chosen. CI never calls a real provider.

| Integration | Work | Selection or acceptance check |
|---|---|---|
| Email | Adapter, signature and timestamp checks on raw body, deduplication, `es` and `ca` templates | Send idempotency **or** lookup by caller reference; tracking off; SPF, DKIM and DMARC |
| Object storage | Private per-installation access, streamed downloads, encryption, version deletion | Cross-installation access fails; no direct URLs |
| Backup storage | Encrypt first; dump database before copying objects | Off-host; restricted delete where supported; second key holder |
| Recovery ledger | Write-only credential, retry, lag signal, separate restore-time read access | DM-3 and DM-4 settled; retention covers backups, subject to approval |
| Monitoring | Uptime, TLS, heartbeats, errors and metrics | Scrubbing on host; independent alert channel |
| DNS and hosting | Hostname per installation; recorded setup | MFA and second authorised person |
| Scanner (conditional) | Bundled lazy decoder | Licence and pilot-device tests; images stay local |

Starting values are those in the design: 3 s connect and 10 s read timeouts; at most one interactive retry for idempotent calls; job retries after about 1, 5, 15 and 30 minutes, then hourly up to 24 hours; circuit opens after 5 transient failures and probes after 5 minutes; honour `Retry-After`; do not retry permanent 4xx errors. Email `unknown` handling takes precedence over generic retry.

Before choosing any provider, check terms, data location, subprocessors, transfers, remote access, export, limits and cost.

---

## 7. Configuration, deployment and observability

### 7.1 Required configuration

Missing required values must stop the affected action. Use no silent production defaults.

| Setting | Decide by | If missing |
|---|---|---|
| Name, time zone, languages | Provisioning | Provision fails |
| Hostname, database and storage credentials, versioned encryption keys | Provisioning | Service does not start |
| Email key, sender and webhook secret | Before email is enabled | Sending disabled and visible |
| Lending rules, including `missing_safety_text_blocks` | Gate C | No booking or check-out |
| Safety and support contacts and public flags | Gate C | Gap shown; not ready |
| Fallback-list maximum age | Gate C | List generation refuses |
| Retention periods | Gate B | No real data; retention and erasure refuse |
| Backup retention (30 or 35 days) | Gate B | Real-data backup configuration refused, so no real data |
| Session lifetimes and rate limits | Security review | Design starting values, recorded explicitly |
| Alert thresholds and recipients | Before pilot | Not ready |

Add an environment flag that distinguishes synthetic from real data (proposed). Production rejects test authentication and fake adapters. `GET /health` must not expose configuration detail.

### 7.2 Deployment

- **Pending Gate A:** option A is recommended: Docker Compose; shared Caddy, PostgreSQL and backup service; per-installation API and job runner. Compare it with option C using real quotes. Option C changes WP-1, backup and restore tasks.
- Containers run as non-root with health checks, resource limits and restart policies. Only the proxy is public.
- Use SOPS with age or an equivalent. Never store plain-text secrets in Git, images or logs. Rehearse recovery of keys **and installation secrets** without the original host.
- Local HTTPS is needed to test the `__Host-session` cookie and camera behaviour.
- CI stages: lint, types and unit; PostgreSQL integration, concurrency and role matrix; migrations; contract and translation checks; accessibility; image, dependency and secret scans; synthetic staging; manual approval; one installation at a time.
- `upgrade`: verify a fresh backup, migrate, deploy, check health, record the version and stop at the first failure. Until US-052 works, it refuses to migrate anything except disposable synthetic data.
- Avoid lending hours and the 24 hours before the busiest session, except for urgent fixes.

### 7.3 Backup, restore and exit

- Back up every 12 hours; alert on failure and escalate when the newest good backup is over 18 hours old.
- `restore_hold` must be enforced at proxy, API and worker. Email and jobs stay off.
- Replay the ledger, revoke sessions and tokens, reconcile reminders, enter paper events, compare stock and get named approval to reopen. Releases need a person's confirmation.
- Before US-053, decide how coordinators sign in and reach a held installation, and which jobs, such as ledger replay, are allowed.
- Rehearse before the pilot and quarterly. Targets: at most 24 hours of data loss and recovery within one business day.
- Destructive scripts need the installation name, dry run, written instruction, confirmation and evidence stored outside the affected database.

### 7.4 Observability

| Signal | Trigger | Story |
|---|---|---|
| Downtime and TLS expiry | Off-host check; threshold to agree | US-054 |
| Scheduler, worker and backup heartbeats | Missed beat | US-052, 054 |
| Dead or old jobs | Any dead job; age threshold to agree | US-054 |
| Late reminder | Not accepted after 30 minutes | US-038 |
| Ledger lag | Unshipped after 5 minutes | Writers, then US-054 |
| Backup | Failure; age over 18 hours | US-052 |
| 5xx, latency, bounce, disk, memory, database connections | Thresholds to agree | US-054 |
| Export, erasure or snapshot failure | Any failure | US-054, 065 |

Build signals with their features; US-054 connects recipients and routing. Logs contain request ID, installation, route template, status, duration and opaque account ID only. Exclude bodies, cookies, authorisation headers, query strings, contacts and tokens. Monitoring failure must not stop lending. Alerts and the 99.0% internal objective do not promise 24/7 cover.

---

## 8. Test strategy

For behaviour changes, write a short spec first. For core logic and bugs, write the failing test first. Use synthetic data only.

### 8.1 Layers

| Layer | Tooling (proposed) | Covers |
|---|---|---|
| Unit | pytest; Vitest | Validation, policy, dates, state changes, metric definitions, save states, module boundaries |
| Integration | pytest with real PostgreSQL 16; never SQLite | Transactions, constraints, grants, roles, rollback, idempotency |
| Concurrency | Separate connections with barriers or advisory locks | Both orderings of each race; final database invariants |
| Contract | Schema comparison; shared adapter tests | API, email, storage, ledger |
| Migration | Alembic against empty and previous-release data | Upgrade and documented recovery |
| Security and privacy | pytest plus scans | Route-role matrix, identity leaks, CSRF, MFA, installation separation, log scrubbing, personal-data registry |
| End to end | Playwright, Chromium and WebKit | Full user journeys and forced lost responses |
| Recovery | Compose-based drills | Restore, replay, missing key or object |
| Performance | k6 for load; throttled browser for page timing | §8.4 |
| Manual | Real devices and people | Accessibility, scanning, printing, translation meaning, timed tasks, runbooks |

Playwright's WebKit does not replace testing Safari on a real iPhone.

### 8.2 End-to-end journeys

1. First notice → first coordinator → MFA → invite and sign-in.
2. Labels → tool → safety text → member → eligibility → reserve.
3. Acknowledge → check out → renew → return; also an assisted walk-in with no account.
4. Check-in with safety concern → affected reservations → warnings → authorised release.
5. Overdue → reminder failure → follow-up.
6. Outage → fallback list → paper entry → exception → reconciliation → closure.
7. Own record → dispute → correction → person export → restriction → erasure.
8. Backup → restore → replay → held → approved reopening.

### 8.3 Release-blocking cases

| Area | Cases |
|---|---|
| Booking integrity | Parallel reservations; walk-in against reservation; cancel against collection; renewal conflict; overdue chain; early and late return; same-day reissue; per-member limits; daylight-saving days; missing LendingPoint |
| Blocks | Block against reservation and check-out; check-in with block; several blocks; retired tool; direct writes; ToolBlock insert race |
| Exceptions | Overlap and blocked-tool paper loans; no new claim over an exception; resolution leaves blocks open |
| Retries | Lost response; repeated key; changed payload; concurrent same key |
| Reminders | Crash before and after acceptance; renewal; return; outage; repeated and unordered webhooks |
| Security and privacy | Full role matrix; identity leakage; installation separation; MFA; immediate revocation; scrubbing; export completeness; erasure |
| Recovery | Full restore, repeated replay, missing key, missing object, unmatched ledger entry |

Concurrency tests must run repeatedly in CI (proposal: 50 iterations on release builds). A flaky result is a defect. Passing repetitions do not prove that no race exists.

### 8.4 Performance

Use 500 tools, 500 members, 10,000 loans, 2,000 reservations and 100,000 audit events; 25 concurrent users, 5 requests per second, a 70/30 read/write mix and same-tool contention. Use the design's network: 150 ms round trip, 1.6 Mbps down and 750 kbps up, on a mid-range Android phone.

Targets: 95% of catalogue and availability pages usable under 2 s, for first and repeat visits; client p95 save under 3 s; server p95 under 300 ms for reads and 500 ms for writes. Check query plans. Measure memory, Argon2 and database connections. Test all 20 installations together before Gate E.

Task targets need observation: tool added under 2 minutes with label; reservation under 1 minute; check-out and check-in under 30 s and no more than 15 s above baseline. Record the current-method baseline before launch.

### 8.5 Verification commands

**These product-repository targets do not exist yet.** WP-1 must create them. A target with no tests must fail, not pass silently.

```bash
make check            # lint, types, unit, integration, contract, i18n, web build
make test-unit        # cd backend && uv run pytest tests/unit; cd web && npm test
make test-integration # cd backend && uv run pytest tests/integration
make test-concurrency # cd backend && uv run pytest tests/concurrency
make test-security    # cd backend && uv run pytest tests/security
make test-migrations  # cd backend && uv run pytest tests/migrations
make test-contract    # cd backend && uv run pytest tests/contract
make i18n-check
make e2e              # cd web && npx playwright test
make perf             # k6 and page timing against synthetic staging
make restore-drill    # synthetic recovery environment only
```

In **this template repository**, the existing commands are:

```bash
python shared/scripts/validate_backlog.py --brd 03-brd/tool-library-brd.md --prd 04-prd/tool-library-prd.md
make check
```

The first command also generates `traceability.md`. It checks traceability and does not record approval. Neither command was run for this plan, and neither verifies product code.

---

## 9. Delivery order and exit criteria

Order stories within a row from left to right. `→` marks a required sequence. Increments have no dates because there is no estimate. Every increment must also pass `make check`, including its role, audit, translation and privacy-registry tests.

| Inc. | Content | Exit criteria | Added verification |
|---|---|---|---|
| **P** (no build) | US-060, US-061; Discovery; baselines; names; reviews; estimates; XL splits; §2, §4.3 and §5.3 decisions | Recorded Gate A decision through the owner's process; gate for backlog-to-implementation satisfied | Backlog validation |
| **I0** | US-051(a), basic CI, WP-1, WP-2, WP-3, WP-11; US-030 | Two synthetic installations are separated; empty database upgrades; safety page works | `test-migrations`, `test-security` |
| **I1** Access and people | US-007 → 001 → 002 → 003 → 042; then 004; WP-4 → 005 → 006; US-056 mechanism and early selection. WP-5 and WP-9 where first used | Journey 1; revocation immediate; role matrix covers every route | `test-integration`, `test-security`, `e2e` |
| **I2** Catalogue and rules | US-011 → 008 → 012, 014, 016 → 017; 018. WP-6 before 016 | Typed-only catalogue use; no identity in availability; DM-1 resolved | `test-integration`, `perf` (pages) |
| **I3** Booking and safety | US-019 → 020 → 021; 032 with WP-7 → 031, 034; 026; WP-8; US-052 and 051(b) as early as possible | One winner in booking races; no claim after block; journey 2 | `test-concurrency`, `e2e` |
| **I4** Lending | US-023 → 024; 025; 033; 028; 036 → 009; contact slice of 038 → 022. Loss story. US-063 timing capture | Journeys 3 and 4; return and block atomic; timings captured | `test-concurrency`, `perf` |
| **I5** Follow-up, records, continuity | US-037 → 038; 066; 048; 039 → 040 → 041; 049 → 050 | Journeys 5 and 6; no duplicate send in fault tests | `test-contract`, `e2e` |
| **I6** Data control and operations | WP-10 → US-043 → 044, 046; 045; 047; 051(c); 054; 055; 053 last | Journeys 7 and 8; recorded restore and exit rehearsals; alerts delivered | `test-security`, `restore-drill` |
| **I7** Pilot readiness | US-056 completion; 059, 058 → 057; 062 → 063 reports, 064, 065; full performance and manual checks | §9.1 satisfied | All targets |

**Parallel work:** adapter selection, runbooks, translation, privacy review and baselines can proceed beside code. With one developer, development stories do not run in parallel.

**Critical chain:** access → catalogue → reservation and block → check-out → return, renewal and reminders → paper entry → erasure → alerts and restore. The late position of US-045 puts US-053 and US-054 at risk, so settle retention and data blocking early. Build basic monitoring and backup before then.

### 9.1 Readiness before real data and lending

**Before real data (Gate B):** controller-approved notice, fields, retention, backup retention, restriction and blocking behaviour; processing terms and provider checks; independent security review or the formally required alternative; installation separation proven; working backup.

**Before the first real loan (Gate C):** release-blocking tests pass; restore rehearsed; rights procedures tested; lending rules and missing-safety-text choice set; safety contacts, response duties, app terms and loss handling in place; current fallback list and paper procedure; support route, help and training ready; at least two volunteers meet the US-057 competence criterion; Spanish and Catalan required for the site reviewed by a person.

These are inputs to the gate decision, not an automatic approval. Use the full gate definitions in the reviewed PRD. Wider release also needs both languages. Scaling to 20 installations needs the Gate E capacity test.

### 9.2 Definition of done for each story

- Gate conditions for the work are satisfied.
- A spec exists, and every story acceptance criterion maps to a test or recorded manual check.
- Role, audit, idempotency where required, translation, accessibility, logging and personal-data rules are covered.
- Migration and rollback or forward-fix notes exist.
- `make check` and the increment's added targets have recorded results.
- Security, booking, privacy and recovery changes have a named review. A missing review is recorded.

---

## 10. Risks

| Risk | Effect | Mitigation and trigger |
|---|---|---|
| Must scope exceeds capacity | Late or unsafe pilot | Estimate at Gate A; do not start I0 without a scope or schedule decision |
| No recorded review; inputs may change | Rework | Record reviews; stop if input hashes change and reassess |
| Foundation ownership remains unclear | Duplicate migrations or hidden dependencies | Approve §2; include foundation effort in estimates |
| Allocation bypass, race or guard defect | Double allocation or blocked tool lent | One writer, database guards, race tests, DM-1; integrity failure blocks release |
| Warning list incomplete | Affected person missed | Explicit readiness state, alert and manual stock and record check |
| Built-in authentication is wrong | Account takeover | Maintained libraries, tests, independent review; reconsider OIDC |
| Ledger is insufficient or lags | Restore loses blocks or restores access | DM-3 and DM-4; paper notes; keep installation held. Lag remains a residual risk |
| Late legal and retention decisions | US-045, 053 and Gate B slip | Start review in Discovery |
| Single developer | Slow recovery; weak review | Backup contact, runbooks and rehearsals |
| Shared host fails | All installations affected | Off-host backups, scripted rebuild; quote managed and dedicated options |
| Email outcome uncertain | Missed reminder | Provider criterion, no blind resend, manual queue |
| Old fallback list | Blocked tool lent | Maximum age; annotate new blocks; withhold if safety is unknown |
| Physical state differs from records | Unsafe or missing tool appears available | Safety route, weekly check; never describe "available" as safe |
| Weak signal, shared phones or poor scanning | Slow work or wrong attribution | Test at site; typed entry; short staff sessions; easy sign-out |
| Strict overdue rule rejected in Discovery | Booking rework | Confirm early; update guard and tests together |
| Cost estimates conflict | Funding shortfall | Quote options A and C; measure monthly cost |

---

## 11. Scope control

1. **Apply the design's reductions**, subject to Gate A and privacy review: spreadsheet support log, operator pilot queries, and operator-run erasure. US-043 and US-044 still keep their in-app tracking unless the review selects another route.
2. **Hold the six Should stories out of the baseline:** US-029 first (v1.1), then US-035 (due by v1.1), and US-010, 013, 015 and 027. Respect their triggers: US-013 becomes Must if typed entry misses the speed target; US-015 if manual setup would block the pilot; US-027 cannot be cut if a signature or equivalent is required. Cut in the PRD's order.
3. **Cutting Shoulds does not close the gap.** The 78-day floor already excludes them. Further reductions need the owner to change scope under the PRD, add suitable capacity or move the date.
4. **Never cut** safety, privacy or legal gates, booking integrity, backup and restore, or the outage route.

---

## 12. Open questions

Each needs a named person; the roles shown are proposed.

### Before build (Gate A)

| # | Question | Proposed owner |
|---|---|---|
| 1 | Are the PRD, design and backlog reviewed and recorded? | Product owner and reviewers |
| 2 | What are the estimates, splits, capacity and scope? | Product owner, Engineering Lead |
| 3 | Separate product repository or monorepo? | Engineering Lead |
| 4 | Built-in authentication or OIDC? How do shared contacts and assisted recovery work? How is MFA reset? | Engineering Lead, privacy adviser |
| 5 | Hosting A or C; which providers, region and cost? | Product owner, Engineering Lead |
| 6 | Overdue booking, overdue renewal, early collection and loss handling? | Pilot site |
| 7 | Which story owns loss recording and `app_terms`? Is wrong-tool correction in the pilot? | Product owner |
| 8 | Accept the foundation ownership, warning snapshot approach and US-027 dependency change? | Engineering Lead, product owner |
| 9 | Accept the build reductions and operator erasure? Is document malware scanning required? | Privacy and security reviewers |
| 10 | Which browsers, devices, network and load assumptions? Does typed entry meet the speed target? | Engineering Lead, pilot site |

### Before real data or lending (Gates B and C)

| # | Question | Proposed owner |
|---|---|---|
| 11 | Retention, backup retention (C-15), legal blocking, restriction, objection, export contents and processor breach notice (C-14)? Resolve the other open C-01 to C-16 items in the PRD | Controller, qualified reviewer |
| 12 | How is adult eligibility checked? What acknowledgement or signature evidence is sufficient, and can it be reused across loans? | Counsel, pilot site |
| 13 | Lending rules: limits, missed collection, renewal, collection hours and missing safety text? | Pilot site |
| 14 | Safety report recipients, response times, injury duties, release authority and inspection needs? How are warnings escalated? | Pilot site, insurer, counsel |
| 15 | Required languages, translators and reviewers? Who supplies safety and notice text? | Controller, pilot site |
| 16 | Fallback-list age, paper disposal, outage authority and handling of lost sheets? | Controller, pilot site |
| 17 | Support hours, contacts, severity definitions, backup contact and alert thresholds? | Product owner |
| 18 | How is a restored installation accessed, and who approves reopening? | Engineering Lead |
| 19 | Fixed metric definitions, baselines, stock-check method and reminder eligibility? | Product owner |
| 20 | Reminder schedule and weekly limit, and v1.1 collection reminder timing? | Pilot site, product owner |

Story-level open questions stay in force even where this table does not repeat them. A story is not ready while a question that changes its behaviour is open, unless an interim rule is explicitly accepted.

---

## 13. Immediate next actions

1. Name the owners in §1.3.
2. Confirm Discovery budget and privacy handling, then prepare US-060 and US-061 for the proposed 2026-11-30 start.
3. Commit the source documents, run backlog validation and record reviews through the owner's review process.
4. Review DM-1 to DM-10 and the §5.3 gaps. Recheck affected approvals after any change to reviewed documents.
5. Estimate every story, including the §2 foundations, and take the capacity decision to Gate A.
