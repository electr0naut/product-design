---
id: US-051
title: Set up and upgrade a separate lending-point installation by script
epic: E08
traces_to: [BR-006, NFR-002, NFR-003, NFR-013]
depends_on: []
components: [OpsToolkit, EdgeProxy, ApiService, JobRunner, PrimaryDatabase, ObjectStore, WebClient, IdentityAccess, Telemetry, "GET /health", LendingPoint]
priority: Must
estimate: XL
status: Draft
---

# US-051: Set up and upgrade a separate lending-point installation by script

**As an** operator, **I want** to set up and upgrade a separate lending-point installation by script, **so that** it is repeatable without undocumented knowledge.

## Acceptance Criteria
- [ ] Given a prepared host and valid installation settings and secrets, when the second authorised person runs `provision` using only the documentation, then a healthy installation is created with its own database, database role, object credentials, secrets, containers, network, hostname and configuration, using the shared versioned image.
- [ ] Given two installations with synthetic data, when the separation test uses one installation's database, object or session credentials against the other, then every attempt fails. The runtime database role also cannot alter the schema or disable triggers.
- [ ] Given a new version, when `upgrade` runs, then it confirms a successful backup before any database migration, rolls out one installation at a time, checks health and records the version.
- [ ] Given a missing setting or secret, a failed backup step or any failed command, when `provision` or `upgrade` runs, then it stops at the first failure, reports the step and starts no further installation. A documented rollback or forward fix applies.
- [ ] Given a code change, when the pipeline runs, then lint, type, test, migration and build checks must pass, staging uses only synthetic data, and production rollout needs manual approval.
- [ ] Given scripts, images, logs and the repository, when they are checked, then no plain-text secret appears, containers run as non-root and only `EdgeProxy` is publicly reachable.

## Technical Notes
- Hosting option A is recommended but not decided: Docker Compose, shared `EdgeProxy`, PostgreSQL and `BackupAgent`, and per-installation `api` and `jobrunner`.
- `OpsToolkit` provides `provision` and `upgrade`. There are no public endpoints for them.
- PostgreSQL 16+ needs `btree_gist` and `pg_trgm`. Revoke `CONNECT` from `PUBLIC`, and separate the migration and runtime roles.
- Secrets are encrypted files (for example SOPS with age), mounted read-restricted. They are separate per environment and installation.
- TLS 1.2+ with 1.3 preferred, HSTS, security headers and encrypted volumes. `GET /health` returns no internal detail.
- Environments are local, staging and production. Releases avoid lending hours and the 24 hours before the busiest session, except urgent fixes. Migrations use expand-and-contract.
- US-001 (first coordinator) and US-007 (first privacy notice) add their own `OpsToolkit` commands. US-030 assumes safety contacts are set through installation configuration.
- US-052 supplies the real backup. Until then, `upgrade` refuses to migrate an installation that holds anything other than disposable synthetic data.

## Tasks
- [ ] Define the Docker Compose and `EdgeProxy` setup for shared and per-installation services, with health checks, resource limits, restart policies and TLS.
- [ ] Add the `OpsToolkit` `provision` script for the database, roles, `ObjectStore` access, hostname and `LendingPoint` configuration, including support and safety contacts.
- [ ] Add per-environment and per-installation secret handling, with second-person recovery access and key rotation instructions.
- [ ] Add automated installation separation and runtime-role tests with two synthetic installations.
- [ ] Add the `upgrade` script with the backup precondition, migrations, staged rollout, health check, version record, stop-on-failure and rollback or forward-fix notes.
- [ ] Add the product CI/CD pipeline stages, using real PostgreSQL and a synthetic staging deployment with manual production approval.
- [ ] Write the setup and upgrade runbooks and record a clean rehearsal by the second authorised person.

## Open Questions
- Estimate is XL. Assumption: split into (a) the runtime stack, secrets, `provision` and separation tests, (b) `upgrade`, rollback and runbook rehearsal and (c) the CI/CD pipeline and staging. Part (a) may need further splitting after the hosting choice. Keep US-051 until the owner approves new IDs.
- Hosting option A or C, the providers, EEA location and encrypted-volume support are Gate A decisions. Option C would change these tasks.
- Many earlier-numbered stories need a runtime and CI foundation, but their dependency lists do not name this story. Assumption: part (a) and basic CI are scheduled first.
- The final stage list includes OpenAPI comparison, translation completeness, accessibility, role-matrix and concurrency checks. Assumption: feature stories supply their tests, and this story supplies the pipeline hooks.
- The design assigns no owner for changing safety and support contacts after setup. Assumption: the operator changes installation configuration with a documented script run.
- The second authorised person, backup contact and named reviewer for high-risk changes are not yet named. A missing review must be recorded.
- Capacity for 20 installations is unmeasured and must be tested before Gate E. It is not part of this estimate.
