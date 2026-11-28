---
id: US-051
title: Set up and upgrade a separate lending-point installation by script
epic: E08
traces_to: [BR-006, NFR-002, NFR-003, NFR-013]
depends_on: [US-001, US-002, US-004, US-007, US-010]
components: [OpsToolkit, EdgeProxy, ApiService, JobRunner, WebClient, PrimaryDatabase, ObjectStore, IdentityAccess, EmailGateway, RecoveryLedger, GET /health, provision, upgrade, LendingPoint, Account, AuthToken, Job]
creates: [EdgeProxy, GET /health, provision, upgrade]
priority: Must
estimate: XL
status: Draft
---

# US-051: Set up and upgrade a separate lending-point installation by script

**As an** operator, **I want** to set up and upgrade a separate lending-point installation by script, **so that** it is repeatable without undocumented knowledge.

## Acceptance Criteria
- [ ] Given a prepared host and a complete installation configuration, when the operator runs `provision` following only the documented steps, then it creates a separate database and database roles, object storage prefix or bucket with its own credentials, secrets, containers, network, hostname and `LendingPoint`. It uses the shared versioned image, issues the first coordinator invitation and finishes with a passing `GET /health`.
- [ ] Given two installations on one host, when separation tests use one installation's database credentials, storage credentials and sessions against the other, then every attempt fails. `CONNECT` is revoked from `PUBLIC`, and the runtime database role cannot alter the schema or disable triggers.
- [ ] Given a deployed installation, when its configuration is checked, then only `EdgeProxy` is public, TLS is 1.2 or higher with HSTS and the required security headers, database storage and objects are encrypted at rest, containers run as non-root, no secret is stored in plain text in Git, images or logs, and operator access uses individual accounts with multi-factor authentication that is logged.
- [ ] Given a new version that has passed lint, type, test and build checks and has been deployed to staging with synthetic data, when it is manually approved and the operator runs `upgrade`, then installations are upgraded one at a time, a backup of the installation is confirmed before any database migration, and the new version passes its health check before the next one starts.
- [ ] Given any step of `provision` or `upgrade` fails, when the script detects it, then it stops at the first failure, exits with an error, does not move on to another installation and points to the documented rollback or forward fix. A rerun does not overwrite or delete an existing installation's data.
- [ ] Given a call to `GET /health` without signing in, when the service is healthy or unhealthy, then it returns 200 or 503 with no personal or internal detail.

## Technical Notes
- `OpsToolkit` gains the `provision` and `upgrade` scripts. Docker with Docker Compose is used, with no Kubernetes.
- Shared services are `EdgeProxy` (TLS, static files, hostname routing, size and rate limits, headers) and PostgreSQL. Each installation has its own `ApiService` and `JobRunner` containers and configuration. `WebClient` is built once.
- `PrimaryDatabase` needs `btree_gist` and `pg_trgm`. Migrations use Alembic with expand-and-contract changes, run by a migration role that is separate from the runtime role.
- `ObjectStore`, `EmailGateway` and `RecoveryLedger` get per-installation keys. The ledger credential is write-only.
- The first coordinator uses `IdentityAccess` invitations (`Account`, `AuthToken`, `Job`).
- Environments are local, staging (synthetic data only) and production. Releases avoid lending hours and the 24 hours before the busiest session, except urgent fixes.
- The product CI pipeline is separate from this document repository's `make check`.

## Tasks
- [ ] Define the Compose stack and `EdgeProxy` configuration, with hostname routing, TLS, headers, limits, log scrubbing, non-root containers, health checks and resource limits.
- [ ] Add `GET /health` to `ApiService`, with tests that it exposes no detail.
- [ ] Write `provision` for databases, roles, extensions, `ObjectStore` access, `EmailGateway` and `RecoveryLedger` keys, `LendingPoint` configuration and the first coordinator invitation.
- [ ] Add encrypted secret files and deployment-time mounting, with a documented rotation process and recovery access for a second authorised person.
- [ ] Add CI gates for the product: lint, types, tests on real PostgreSQL (including concurrency and the role matrix), migration from the previous release, OpenAPI difference, Spanish and Catalan keys, accessibility checks, image build and scan, and a synthetic staging deployment.
- [ ] Write `upgrade` with manual approval, one-at-a-time rollout, a pre-migration backup gate, stop on failure and a rollback or forward-fix note for each release.
- [ ] Add two-installation separation tests for database, storage and session access.
- [ ] Write the setup and upgrade runbooks, including local environment set-up, infrastructure access and named review of high-risk changes, and have the backup contact follow them on a clean host.

## Open Questions
- Estimate is XL. Suggested split, each part needing its own story ID in the PRD story map: (a) container stack, `EdgeProxy` and health check; (b) `provision`, secrets and separation tests; (c) CI gates and staging; (d) `upgrade` and runbooks.
- The hosting option (design option A or C), region and providers are not selected. They must be decided at Gate A from quotes. Option A is assumed here. Encrypted volume support must be verified.
- The pre-migration backup depends on the `backup` script from US-052, which depends on this story. Assumption: `upgrade` refuses to migrate without confirmation of a fresh backup. This is a manual, recorded step until US-052 connects it automatically.
- `ObjectStore` is created by US-010, a Should story, but this Must story and signed documents or exports need it. Assumption: the `ObjectStore` part must be built even if the photo feature is cut. The backlog owner should consider moving its creation to a Must story.
- The current backlog gives `OpsToolkit`, `ApiService`, `WebClient`, `PrimaryDatabase` and `LendingPoint` to US-007, and the first coordinator command is assumed to sit with the invitation work (US-001). Confirm this ownership. As a result, scripted setup comes after several features; the team may want an earlier basic deployment.
- A second authorised person and the backup contact are not named.
- Supported capacity for 20 installations is unmeasured. Assumption: this story proves repeatable setup and separation. Load testing, including the shared-host test before Gate E, is not covered and has no story.
- If no named reviewer is available for a high-risk change, assumption: the missing review is recorded in the release record.
