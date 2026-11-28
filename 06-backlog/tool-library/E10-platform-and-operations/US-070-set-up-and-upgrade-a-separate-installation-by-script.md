---
id: US-070
title: Set up and upgrade a separate installation by script
epic: E10
traces_to: [NFR-003]
depends_on: [US-002, US-004, US-053, US-055, US-067, US-068]
components: [Operations Toolkit, Edge Proxy, Web Client, API Application, Job Worker, PostgreSQL Database, Object Store, Restore Ledger Store, Backup Store, privacy role, /api/health]
creates: []
priority: Should
estimate: XL
status: Draft
---

# US-070: Set up and upgrade a separate installation by script

**As a** service operator, **I want** to set up and upgrade a separate installation by script, **so that** more lending points can run on one codebase.

## Acceptance Criteria
- [ ] Given valid configuration for a new lending point, when I run the setup script, then it gets its own database, application, privacy, migration and backup database roles, secrets, storage prefixes, hostname and `api` and `worker` containers from the shared release image. Backups and monitoring are configured, and `/api/health` passes.
- [ ] Given two installations, when the isolation tests run, then neither one's database roles or storage credentials can reach the other's data, and a session cookie from one is refused by the other.
- [ ] Given a hostname or installation name already in use, invalid configuration or a setup step that fails, when the script runs, then it stops and reports the failed step without changing any existing installation. The new installation is not reported as ready, and rerunning after a fix does not create duplicates or overwrite existing data or secrets.
- [ ] Given existing installations and an approved release, when I run the upgrade, then each installation in turn gets a verified backup, migration and the new image, followed by health checks, with backward-compatible migrations and the outcome reported for each.
- [ ] Given a backup, migration or health check fails during an upgrade, when the script detects it, then it stops before upgrading the next installation and reports which versions are running. It rolls back the image only where compatible, and never restores a database as a routine rollback.

## Technical Notes
- The Operations Toolkit uses one Docker Compose project for each installation, plus a shared infrastructure project with the Edge Proxy and PostgreSQL Database. PostgreSQL is not publicly reachable.
- The Edge Proxy routes by hostname and serves the Web Client's static files.
- Containers use the same non-root, immutable image. Secret files are readable only by the relevant service, and no secrets are in source code or images.
- Each installation starts with at most 5 database connections across the API and worker.
- Backup configuration and verification use US-067. Monitoring and heartbeats use US-068.
- Migrations use expand-and-contract and set role grants. Production deployment needs manual approval.
- Adding an installation needs no application tenant column or cross-point query.

## Tasks
- [ ] Add validated per-installation configuration and secret file generation to the Operations Toolkit.
- [ ] Script PostgreSQL Database creation, extensions, the four roles including the privacy role, grants and migrations, safe to rerun.
- [ ] Script Object Store and Restore Ledger Store prefixes and credentials.
- [ ] Script the Compose project for the API Application and Job Worker, with Edge Proxy hostname routing to the Web Client.
- [ ] Configure Backup Store jobs, monitoring and the `/api/health` smoke test from the setup script.
- [ ] Script the sequential upgrade in the Operations Toolkit, with verified backup, migration, health checks, stop on first failure and compatible image rollback.
- [ ] Add Operations Toolkit tests with two installations for isolation, setup reruns and failed upgrades.

## Open Questions
- This is XL. Split it into: (a) database, role, secret and storage provisioning; (b) containers, routing, backups, monitoring and isolation tests; (c) the sequential upgrade with failure handling.
- This story is Should and is not funded. Manual setup and upgrade steps must be documented for the pilot, and the story is required before any expansion. Documenting the manual steps is not covered by this story.
- It is not settled how the first administrator of a new installation is created, since invitations need an existing administrator with MFA. Assumption: a separate, logged operator step does this. If it needs application code, it must be added and estimated.
- Assumption: DNS records, provider accounts and email authentication (SPF, DKIM and DMARC) are prepared manually. The providers have not been chosen.
- Assumption: the operator checks hostname and DNS readiness before setup.
- It is not settled how partly created resources are cleaned up after a failed setup. Assumption: the script keeps them for inspection and a safe rerun, and deletes nothing automatically.
- Load for 20 installations must be measured before expansion. The design's stress test of the shared host is not part of this story and needs an owner.
