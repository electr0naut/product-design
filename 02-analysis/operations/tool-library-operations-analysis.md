# Operations Analysis: Tool Library

## Date: 2026-11-28
## Analyst: Claude (operations leader role)
## Status: Draft

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](../../01-ideation/tool-library.md)

> **Basis of this analysis:** The canvas is a trial-run sample. All its figures are assumptions, and no design partners have been consulted. Costs, rates, effort and service targets added here are also **planning assumptions**. No vendor quotes, price pages or legal sources were checked. The service is technically small. The main operational risks are support effort, reliance on one developer, and unresolved responsibility for personal data and injuries.

### Key operational gaps

| # | Gap | Why it matters | Resolve by |
|---|-----|----------------|------------|
| G1 | No decision on data controller, data processed or retention | Affects contracts, data design and breach handling. No real member data should be loaded until this is settled | End of discovery (week 3) |
| G2 | Liability and waiver question is open | May change check-out, record keeping and association onboarding | End of discovery |
| G3 | No named support owner or support hours | The canvas calls support the main cost but does not staff it | Before pilot (week 12) |
| G4 | One developer, with no backup | Illness or departure stops fixes and recovery | Before pilot |
| G5 | Reminders, overdue list and fault reports come after the pilot | See the note below | Before the pilot build starts |
| G6 | Second release (weeks 20–25) is outside the stated budget | It includes adding three lending points, with no stated funding | Before the pilot ends |
| G7 | No plan for running several installations | "One lending point per installation" means 20 deployments to patch, back up and monitor at the year-one target | Technical design |
| G8 | No fallback for outages or poor signal at the lending desk | Volunteers still need to lend and receive tools | Before pilot |

**Note on G5:** The value proposition and main differentiator rely on reservations and automatic reminders, and the north star metric counts on-time returns. The timeline puts reminders in the second release. The recommendation is to **move basic email reminders and a simple overdue list into the pilot build**, and cut other scope or extend the build to fit them. Otherwise, volunteers need a manual chasing routine, and the pilot will not test the promised workload saving or the effect of reminders on returns.

## 1. Infrastructure Requirements

### Hosting/cloud needs
- **Architecture for operations:** one web application and a relational database, hosted in an EU region. This is a recommendation, pending the data protection review.
- **Installations:** keep one lending point per installation, but run them on shared infrastructure with a separate database and configuration for each. Use one codebase and version, with scripted setup, upgrades, backups and restores. A dedicated paid web service and database for each point is unlikely to meet the cost assumption.
- **Environments:** local development, one staging environment with synthetic data, and production.
- **Storage:** tool photos in object storage or on a backed-up volume. Resize them on upload and limit file size.
- **Scheduled jobs:** reminders need a scheduler with failure alerts and protection against duplicate sends.
- **Backups:** at least daily, encrypted, and stored away from the production host. Include both databases and photos. The proposed retention is 30 days, subject to the privacy review. Test a restore before the pilot and then quarterly.
- **Security basics:** HTTPS, individual volunteer accounts with no shared login, member and volunteer roles, access removal when a volunteer leaves, and multi-factor authentication on all operator accounts. Volunteers may use personal phones, so limit the member data shown and expire sessions.

### Third-party services
- Transactional email, with SPF, DKIM and DMARC set up and bounces monitored.
- Domain and DNS. TLS certificates can come from a free automated authority.
- A label printer or print sheets. QR codes are recommended, with a short printed code that can be typed if scanning fails.
- No payment provider in the first version.
- SMS is not in scope. Discovery should establish whether enough members use email for reminders to work.

### Development tools
- A Git repository with issue tracking, and continuous integration that runs linting, type checks, tests and the build.
- Scripted deployment and database migrations, with a documented rollback.
- A password and secrets manager with a second authorised person.
- Spanish and Catalan text kept in translation files from the start. The canvas positions the product as "Spanish and Catalan first".
- Phone testing for camera scanning on both Android and iOS browsers, using real printed labels in the pilot site's lighting.

### Monitoring/observability
- External uptime checks for each installation.
- Error tracking, configured to keep member personal data out of reports.
- Alerts for failed backups, failed or missed reminder jobs, email bounces, and disk or database capacity.
- Structured logs with a set retention period.
- An audit trail of check-outs, check-ins, tool condition changes and who made them.
- Usage measures for the canvas metrics: on-time returns, loans that began as reservations, time to add a tool, and repeat borrowing within 60 days.

### Estimated infrastructure run cost (unverified)

| Item | Pilot (1 point), €/month | Year-one target (20 points), €/month |
|------|--------------------------|--------------------------------------|
| Compute and database | 10–30 | 25–60 |
| Backup and object storage | 2–10 | 5–15 |
| Transactional email | 0–20 | 10–25 |
| Monitoring and error tracking | 0–30 | 0–30 |
| Domain (monthly equivalent) | 1–2 | 1–2 |
| **Total** | **13–92** | **41–132** |
| **Per lending point** | **13–92** | **about 2–7** |

The canvas assumption of **under €3 per lending point per month** does not hold for one pilot site in this estimate. At 20 points, it holds only near the low end of the range, with shared infrastructure. These figures exclude labour. Self-managing the database may reduce fees but adds backup, patching and recovery work.

## 2. Team & Staffing

### Required roles

| Role | Assumed commitment | Responsibilities |
|------|--------------------|------------------|
| Product owner | About 1.5 days a week | Discovery, priorities, pilot relationship, metrics, release acceptance |
| Developer (full-stack, also operations) | Full-time in the build; about 40% in the pilot | Application, deployment, backups, monitoring, incidents |
| Designer | 10 days | Phone flows for reservation, tool entry and scanning; accessibility; labels |
| Support and onboarding owner | Product owner at first; 2–4 hours a week in the pilot, within or beyond the 1.5 days | First-line support, volunteer training, setup |
| Backup technical contact | 2 days of handover, then on call by arrangement | Restore, restart and rollback if the developer is unavailable |
| Privacy and legal adviser | External, short engagement | Controller and processor roles, agreements, privacy notice, liability, waiver |
| Pilot lead volunteer | At the lending point | Local administration, member questions, feedback |

If the product owner also provides support, 1.5 days a week may not be enough during discovery and onboarding. Track the hours from the first week.

### Hiring timeline

| When | Action |
|------|--------|
| Before week 1 | Name the product owner. Confirm the developer's availability through at least week 19 |
| Weeks 1–3 | Engage the legal adviser. Recruit a pilot lending point and lead volunteer. Book the designer |
| Weeks 4–5 | Most of the designer's time, ahead of building each flow. Keep 2–3 days for usability testing |
| By week 11 | Name the support owner and backup technical contact. Complete the handover and restore test |
| Weeks 17–19 | Decide on funding and capacity for the second release |
| After the pilot | Consider paid part-time support when measured effort stays above about 1 day a week. Do not hire ahead of that evidence |

### Training needs
- **Volunteers:** one session of about 60 minutes on adding tools, check-out and check-in, broken tools and the paper fallback. Add a one-page guide in Spanish and Catalan.
- **Local administrator:** accounts, removing access, correcting records, and handling requests about member data under the agreed process.
- **Members:** no formal training. Include short help text and an assisted route through a volunteer for people who cannot use the application.
- **Developer and backup:** restore, rollback and incident runbooks.

### Outsourcing considerations
- **Suitable:** design, legal and privacy advice, translation review, hosting, email delivery, and possibly an independent security check before a municipal rollout.
- **Keep in-house:** product decisions, pilot support and knowledge of production operations. Early support requests are product evidence.
- **If the developer is a contractor:** agree code ownership, put all accounts in the project owner's name, and require runbooks and handover.

### Budget check to the end of the pilot (weeks 1–19)
Assumed rates are €350 a day for development and €300 a day for design.

| Item | Estimate (€) |
|------|--------------|
| Developer in discovery, 3 days | 1,050 |
| Developer build, 40 days | 14,000 |
| Developer in pilot, 16 days | 5,600 |
| Designer, 10 days | 3,000 |
| Legal and privacy review | 1,000–2,500 |
| Infrastructure and tools, about 4.5 months | 70–400 |
| Labels and printing | 150 |
| **Subtotal** | **about 24,900–26,700** |
| **With 10% contingency** | **about 27,400–29,400** |

- The **€25,000 budget is not enough with contingency** under these assumptions. At best, it barely covers the subtotal.
- The estimate **excludes pay for the product owner and support**. Paying the product owner for 28.5 days at an assumed €350 a day adds about €10,000. The backup contact and translation are also excluded.
- The second release would need about **€10,500 more in development alone** (30 days), before support or contingency.
- Moving reminders into the pilot build does not fit at no cost. Reduce other scope or add development time.
- Taxes are not included.

### Support economics (illustrative)
At 20 lending points, assume 1 support hour per point per month at €30 an hour, plus about €60 for infrastructure.

| Monthly run cost | Cost (€) | Paying points needed at €40 |
|------------------|----------|------------------------------|
| Support and infrastructure | about 660 | 17 of 20 |
| Plus 2 developer days of maintenance | about 1,360 | 34, more than the year-one target of 20 |

The free tier of up to 100 tools could cover many volunteer-run points. **On these assumptions, subscriptions are unlikely to cover running costs in year one.** Onboarding is extra, at an assumed 4–8 hours per point, or 80–160 hours for 20 points. Funding, the free-tier terms and the price all need review once pilot support effort has been measured.

## 3. Processes

### Development methodology
- Work in one-week iterations from a single prioritised backlog, with a short weekly demo to the pilot lead.
- In discovery, test assumptions 1–3. Also check assumption 4 (phone scanning), email reach, desk connectivity, opening hours and weekly loan volume.
- **Check pilot volume early:** 100 loans in 8 weeks is 12.5 loans a week. Confirm that the pilot site's demand can support this, or change the target or duration.
- Done means reviewed, tested, usable on a phone, translated and documented where operations are affected. With one developer, name a reviewer for high-risk changes such as access control and data migrations, or record that this review is missing.

**Pilot entry criteria:**
- [ ] Data roles agreed, required agreements signed and privacy notice published
- [ ] Liability and waiver approach decided with legal advice
- [ ] Restore tested and alerts confirmed
- [ ] Scanning and manual code entry tested on volunteers' phones
- [ ] Reminders tested, or a manual chasing routine assigned
- [ ] Paper fallback and support contact in place
- [ ] Volunteers trained and tool catalogue loaded

### Release management
- Release small changes through staging, at most weekly during the pilot apart from urgent fixes.
- Avoid releases during lending hours and in the 24 hours before the busiest session.
- Back up before any database migration, and have a tested rollback or forward-fix plan.
- Keep all installations on the same version. When there are several, upgrade one first, check it, then upgrade the rest.
- Send volunteers a short plain-language note when their workflow changes.

### Incident response

| Severity | Example | Action |
|----------|---------|--------|
| SEV1 | Suspected data exposure, data loss, or an outage during lending hours | Contain, switch to the paper fallback where relevant, tell the lending point, work until stable or safely contained |
| SEV2 | Check-in, check-out, reservations or reminders broken; double booking | Provide a workaround and prioritise the fix |
| SEV3 | Minor fault with a usable workaround | Add to the backlog |

- Name an incident owner. This is the developer, or the backup contact when the developer is away.
- Write a short review after every SEV1 and any repeated SEV2.
- Prepare a personal data breach procedure before launch. GDPR generally requires a controller to notify the authority within 72 hours of becoming aware of a notifiable breach, and a processor to tell the controller without undue delay. The legal adviser should confirm roles, thresholds and contacts.
- **Paper fallback:** record tool code, borrower reference, time out, due date, time in and condition. Keep a recent list of current loans and reservations available outside the application, with minimal personal data. Enter paper records afterwards, then securely dispose of the sheets under the agreed retention rule. The application needs a way to enter backdated loans and returns.
- **Physical safety:** an injury or unsafe tool needs a separate local procedure. A tool reported unsafe should be withdrawn from lending until checked. A software status does not replace a physical inspection. Responsibility for inspections must be agreed with each lending point.

### Customer support model
- **Members → lending point volunteers:** reservations, tool availability, local rules, damage and late returns.
- **Volunteers → support owner:** application questions and faults, through one shared email address or ticket queue.
- **Support owner → developer:** confirmed faults, data fixes and security concerns.
- Tool fault reports go to the local lending point, not to the software team.
- Provide a short FAQ and quick-start guide in Spanish and Catalan.
- Record each request's category and time spent. This tests the unit economics.
- Before municipal sales, define extra needs: processing agreements, usage reports, accessibility obligations, security questionnaires and contractual service levels. Legal advice should confirm which public-sector requirements apply.

## 4. SLAs & Performance

### Uptime targets
These are internal objectives for the pilot, not contractual guarantees.

| Stage | Monthly availability | Allowed downtime in 30 days | Recovery point (maximum data loss) | Recovery time target |
|-------|----------------------|-----------------------------|------------------------------------|----------------------|
| Pilot | 99.0% | about 7.2 hours | 24 hours | 1 business day |
| Paid service (proposed) | 99.5% | about 3.6 hours | 24 hours, reviewed against paying customers' needs | 8 supported hours |

- The percentages cover all hours, but one person cannot provide continuous response. An overnight or weekend outage could exceed the downtime allowance. Do not make either target contractual until on-call cover and measured performance support it.
- A 24-hour recovery point could lose a full day of loans and reservations. The desk record may help rebuild loans but may not recover reservations made remotely. If this is unacceptable, use more frequent or point-in-time backups and cost them.

### Response time requirements

| Measure | Target |
|---------|--------|
| Catalogue and availability pages, 95th percentile on a typical mobile connection | Under 2 seconds |
| Saving a reservation, check-out or check-in, 95th percentile | Under 3 seconds |
| Member finds an available tool and reserves it | Under 1 minute, in usability tests |
| Volunteer adds a tool with photo and label | Under 2 minutes (assumption 1) |
| Reminder processing | Passed to the email provider within 1 hour of the scheduled time. This does not guarantee delivery |
| Double bookings | Zero. Enforce this in the data layer, including simultaneous requests |

### Support tiers

| Tier | Who | Coverage | Commitment |
|------|-----|----------|------------|
| Local help | Lending point volunteers | Local opening hours | Set by each lending point |
| Free volunteer-run (up to 100 tools) | Support owner | Business days, email | First response within 2 business days; best effort on resolution |
| Paid (municipality, cooperative, larger inventory) | Support owner, then developer | Business days, email | First response within 1 business day |
| Pilot | Support owner and developer | Business days, plus agreed cover for lending sessions | Same-day response during agreed cover |

Many lending sessions may fall in evenings or at weekends, which is an assumption to check in discovery. Agree one limited urgent-contact method for SEV1 during the pilot's sessions, with a named person and any on-call pay. Do not promise 24/7 support.

| Severity | First response in supported hours | Workaround or containment target |
|----------|-----------------------------------|----------------------------------|
| SEV1 | 1 hour | 4 supported hours |
| SEV2 | 1 business day | 3 business days |
| SEV3 | The tier's standard response | Planned release |

The severity targets apply to pilot and paid support. Free-tier requests remain best effort for resolution, but security and data incidents are handled as SEV1 for every tier. Outside supported hours, lending continues on the paper fallback.

### Escalation procedures
1. A volunteer reports the problem with the lending point, time, tool code if relevant and what happened. Screenshots should not show unnecessary member data.
2. The support owner sets the severity and acknowledges the report.
3. For SEV1, or an unresolved SEV2 workflow fault, the support owner escalates to the developer. For SEV1 this is immediate.
4. If the developer has not acknowledged a SEV1 within 30 minutes during supported hours, contact the backup technical contact.
5. For data incidents, tell the relevant controller contact under the agreed breach procedure. Do not wait for the fix.
6. Update the affected lending point at agreed intervals, and close with the cause and follow-up action.

## 5. Vendor Management

Vendors are candidates, not selections. Costs are **unverified estimates**. Check current prices, free-tier limits (including whether commercial use is allowed), data location, processing terms, subprocessors and data export before choosing. Cost rows overlap with the infrastructure estimate above and should not be added to it.

| Vendor/Service | Purpose | Cost | Risk | Alternative |
|---------------|---------|------|------|-------------|
| Hetzner (candidate) | EU compute and database hosting | €10–60/month | More self-managed work; a shared host affects every installation | Scaleway, OVHcloud or a managed application platform |
| Object and backup storage, separate from the main host | Photos and encrypted backups | €2–15/month | Untested or incomplete restores; lost credentials | Another EU object storage provider |
| Brevo (candidate) | Transactional email and reminders | €0–25/month | Reminders marked as spam; quotas; account suspension | Mailjet, Postmark or another SMTP provider, after the same checks |
| GitHub | Code, issues and continuous integration | €0 assumed at this size | Outage blocks delivery; account access depends on one person | GitLab |
| Sentry (candidate) | Error tracking | €0–30/month, shared monitoring allowance | Personal data captured in error reports | GlitchTip or logs on the host |
| Better Stack (candidate) | Uptime and scheduled-job alerts | Within the monitoring allowance | Missed or ignored alerts | UptimeRobot or a self-hosted monitor on a separate host |
| Domain and DNS provider | Web address and email authentication | About €1–2/month | Expiry or lost access takes the service or email down | Another registrar or DNS host |
| Password manager | Shared operator credentials and recovery | €0–10/month; add to the infrastructure estimate if paid | Lockout or excessive access | Another team password manager |
| Label supplies and printing | QR labels on tools | About €150 for the pilot | Labels wear off, get dirty or fail to scan | Durable tags, local print shop; typed code as fallback |
| Legal and privacy adviser | Data roles, agreements and liability | €1,000–2,500 initial | Delay blocks the pilot; wider advice or insurance may cost more | Another specialist firm; association or municipal counsel for their own review |

**Management approach:**
- Keep a register with each vendor's owner, plan, renewal date, data handled, processing agreement and exit route.
- Use accounts owned by the project, with two authorised administrators.
- Set billing alerts, and review cost, incidents and terms quarterly.
- Keep database and photo exports portable, and test them during a restore.
- Treat myTurn as a build-versus-buy comparison. The canvas's claims about its price, audience and language support have not been checked here. Check them and its current fit during discovery before committing to the build.

## 6. Operational Readiness Score: 3/10

**Assessment:** Discovery can start once its owners and capacity are confirmed. **The product is not ready to run a pilot with real members.** The low score reflects missing ownership, agreements, evidence and procedures more than technical difficulty.

| Area | Position |
|------|----------|
| Technical simplicity | Favourable: a small application with no payments |
| Pilot plan | Partial: phases and a loan target exist, but there is no confirmed site and reminders come too late |
| Staffing | Weak: no support owner or technical backup |
| Budget | Weak: short with contingency, with unpaid roles and the second release not covered |
| Data and liability | Unresolved |
| Support and incident processes | Proposed here, not yet agreed or tested |
| Evidence | None from design partners or clients |

**Recommendation:** Approve the 3-week discovery only, subject to its cost being funded. Decide on the pilot build at the end of week 3.

**Conditions for starting the build:**
1. A pilot lending point and lead volunteer are committed, with enough demand for the loan target.
2. The data controller question has a documented answer, and there is an agreed route to resolve liability and waivers before any lending through the application.
3. The budget is increased or scope reduced, including the decision on reminders. Product owner and support time are explicitly funded or committed unpaid.
4. A support owner and backup technical contact are identified.
5. Discovery supports assumptions 1–3 well enough to continue, with the pass criteria set before the interviews. Phone scanning, email reach and desk connectivity have also been checked.

**To reach about 7/10 before the pilot:** meet all pilot entry criteria, confirm support cover and escalation contacts, pass a restore test, and rehearse the paper fallback with volunteers. Reassess then, and again before adding the three further lending points.
