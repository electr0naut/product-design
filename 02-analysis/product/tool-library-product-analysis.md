# Product Analysis: Tool Library

## Date: 2026-11-28
## Analyst: Claude (AI-drafted product analysis, not yet reviewed)
## Status: Draft

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](../../01-ideation/tool-library.md)

> **Evidence warning:** No design partners have been consulted and there is no client feedback. The canvas says all its figures are assumptions, and Ubay Gonzalez gave only the product name. The personas, pains and competitor claims below are therefore **hypotheses**. No outside research was done for this analysis. Targets, effort sizes and priorities are proposals based on product judgement.

## 1. User Research Summary

**Validated so far: nothing.**

### Target personas (hypothesised)

| Persona | Role | What they need | What could break the hypothesis |
|---------|------|----------------|---------------------------------|
| **Lending point volunteer** (primary user, likely adoption gatekeeper) | Catalogues tools, hands them out, takes them back, chases late returns | Less admin than the notebook, and knowing who has what | The notebook is good enough at their loan volume, or data entry costs more than it saves |
| **Occasional-repair member** | Borrows a few times a year and has little storage | Knowing a tool is available before making the trip | They prefer to drop in or send a message, or collection hours are the real barrier |
| **Association or cooperative coordinator** (likely adoption decision-maker) | Accountable for inventory, membership and rules | Fewer losses, clear accountability, acceptable handling of member data | Liability or data protection concerns block adoption |
| **Municipal civic-centre manager** (assumed payer) | Funds or runs the service and reports on it | Usage reporting and a service that is straightforward to procure | They don't need reporting, won't pay 40 euros a month, or can't buy it quickly |

The primary design target should be the **volunteer**. If volunteers don't record tools and loans, members see inaccurate availability and municipalities get unreliable reports.

The audience combines three segments with different needs: volunteer associations, municipalities and housing cooperatives. The pilot should serve **one volunteer-operated lending point**. This point may be hosted or funded by another body. Closed-membership features and municipal reporting should not shape v1.

### User pain points (to validate)

| Pain point | Validation status | Discovery test |
|------------|-------------------|----------------|
| Tools go missing | Not validated | Count losses and total loans over the past 12 months, using notebooks or spreadsheets |
| Damage can't be traced to a borrower | Not validated | Ask for the last three damage incidents and what happened in each |
| Double bookings | Not validated | Count them in existing records. First check whether the point takes advance bookings at all |
| Chasing late returns takes effort | Not validated | Record the late-return rate and how much time volunteers spend chasing |
| Buying and storing rarely used tools is wasteful | Not validated | Ask members what they did the last time they needed a tool |
| Commercial rental is inconvenient or costly for household jobs | Not validated | Ask members which alternatives they used and what they cost |

The member pains may explain why someone uses a lending point, but they don't show that anyone needs **this software**. That case depends on the operational pains.

### Jobs to be done
- **Volunteer:** When someone collects or returns a tool, I want to record it in seconds so that the records stay accurate without extra work.
- **Volunteer:** When a tool is overdue, I want to see who has it and know they have been reminded so that I don't have to track it from memory.
- **Member:** When I am planning a household job, I want to know whether a tool is free on my dates and hold it so that I don't make a wasted trip.
- **Coordinator:** When a tool is lost or damaged, I want its loan and condition history so that I can apply the association's rules fairly.
- **Municipal manager (v2+ hypothesis):** When I review a funded service, I want usage figures so that I can justify its budget.

### Product-market fit challenges
1. **The better product may be a simpler one.** A shared calendar, a form or a configured booking tool may be enough for a small lending point. The canvas says generic tools lack inventory, condition and check-in/out, but nobody has tested whether target users find those gaps painful.
2. **Advance reservation is a behaviour change.** If members mostly drop in, the first product should be a fast volunteer loan register, with member booking second.
3. **Accountability may not reduce losses.** A paper notebook can also record a name and due date. The possible improvement is more complete records and consistent follow-up. Testing this needs a baseline, and one short pilot is unlikely to prove an effect.
4. **The user and payer differ.** A successful volunteer pilot would not show that municipalities will pay.
5. **The two-minute threshold adds up.** At two minutes per tool, cataloguing 100 tools takes about 3 hours 20 minutes. Test whether volunteers will do this, including taking photos and applying labels.
6. **Revenue may not support the business.** Twenty lending points, **all paying** 40 euros a month, would produce 9,600 euros a year. After the assumed maximum hosting cost of 3 euros per point per month, this is at least 8,880 euros before support and other costs. At that level, recovering the 25,000-euro pilot budget would take about 34 months or longer. The free tier would reduce the number of payers, and the budget excludes any stated cost for the second release. The 20-point SOM is itself unresearched.

## 2. Competitive Analysis

### Feature comparison matrix

This matrix repeats only what the canvas states. **Unverified** means the canvas gives no information; it does not mean the feature is absent. Competitor claims need checking before they are used in positioning. The Tool Library column describes proposed features, none of which has been built.

| Capability | Tool Library (proposed) | Spreadsheet or notebook | myTurn | Hardware-chain rental | Generic booking tools |
|------------|------------------------|-------------------------|--------|-----------------------|-----------------------|
| Designed for tool lending | Yes | No dedicated workflow stated | Yes | Commercial rental | No |
| Availability and reservation | Planned | Double bookings reported as a weakness | Unverified | Unverified | Booking; details unverified |
| Inventory | Planned | Manual tracking | Unverified | Wide range; inventory functions unverified | No, per canvas |
| Check-in and check-out | Planned | Manual records | Unverified | Unverified | No, per canvas |
| Condition tracking | Planned | Damage accountability reported as a problem | Unverified | Unverified | No, per canvas |
| Reminders | Planned | No | Unverified | Unverified | Unverified |
| Loan history | Planned | No, per canvas | Unverified | Unverified | Unverified |
| Spanish and Catalan first | Proposed | User-defined | English first | Unverified | Unverified |
| Fit for small lending points | Proposed | Already in use | Described as designed for large US libraries | Not a lending-point system | Unverified |

The canvas says spreadsheets and notebooks keep no history, yet either can hold past records. Discovery should establish what is actually missing: searchable history, complete entries or any history at all.

### UX/UI benchmarking
No benchmarking has been done. Before design is fixed, time the same tasks on the current notebook or spreadsheet, myTurn (if accessible) and one generic booking tool.

| Task | Proposed bar for Tool Library |
|------|-------------------------------|
| Add one tool with photo and label code | Median under 2 minutes, including attaching a prepared label |
| Member finds and reserves a tool | Median under 1 minute for an already registered member on a phone |
| Check a tool out or in | Median under 30 seconds, and no more than 15 seconds slower than the current method |
| Recover from a failed label scan | Manual search or code entry without restarting the task |
| Serve a walk-in borrower | Volunteer completes the loan without a prior member reservation |

### Pricing comparison

| Option | Price stated in canvas | Assessment |
|--------|------------------------|------------|
| Spreadsheet or notebook | Free | The main benchmark; volunteer time has not been measured |
| myTurn | No figure; described as priced for large US libraries | Verify current plans, including any offer for small organisations |
| Hardware-chain rental | Daily trade rates plus deposit; no figures | An alternative for the borrower, not a software price comparison |
| Generic booking tools | "Cheap"; no figures | Verify prices and free tiers |
| Tool Library | Free for volunteer-run points up to 100 tools; monthly fee for municipalities and larger inventories (40 euros per point assumed for municipalities and cooperatives) | Willingness to pay is untested |

The pricing rules are ambiguous. It is unclear what applies to a municipal point with fewer than 100 tools, a volunteer-run cooperative or a municipally funded association. Do not build billing or tier limits until this is resolved.

**Positioning to test:** "A simple loan and reservation system for small neighbourhood lending points, in Spanish and Catalan." Neither language fit nor a free tier has yet been shown to be a lasting advantage.

## 3. Feature Prioritization

Priority is relative to the **single-site pilot**. "Won't" means not in v1. Effort is a rough relative size (S, M or L), not an engineering estimate.

| Feature | User Value | Business Value | Effort | Priority (MoSCoW) |
|---------|-----------|---------------|--------|-------------------|
| Tool catalogue: add, edit, retire, label code; optional photo | High | High | M | Must |
| Basic member records and role-based access | High | High | M | Must |
| Volunteer check-out and check-in, including walk-ins | High | High | M | Must |
| Manual tool search or code entry | High | High | S | Must |
| Member catalogue and date availability | High | High | M | Must |
| Member reservation and cancellation, with conflict prevention shared with walk-in loans | High | High | L | Must |
| Overdue list | High | High | S | Must |
| Automatic due and overdue email reminders | High | High | M | Must |
| Collection reminder | Medium | Medium | S | Should |
| Mark broken or under repair and block new loans; flag affected reservations | High | High | S | Must |
| Condition note at check-in | High | High | S | Must |
| Basic loan records per tool and member | Medium | High | S | Must |
| Pilot event measurement, including loan source and on-time return | Low (direct) | High | S | Must |
| Spanish and Catalan interface (the pilot site's languages) | High | High | M | Must |
| Privacy and liability handling identified by qualified review | High | High | Unsized | Must |
| Camera scanning of printed labels | Medium to High | Medium | M | Should |
| CSV import of existing inventory | Medium | Medium | M | Should (Must if discovery shows manual setup blocks the pilot) |
| Member fault-report form | Medium | Medium | S | Could |
| History browsing and filtering screens | Medium | Medium | M | Could |
| Usage reporting or export for municipalities | Low for pilot users | Potentially High | M | Won't (v2+) |
| Several lending points managed together | Low for pilot users | Potentially High | L | Won't (v2+) |
| Closed-membership features for cooperatives beyond basic access control | Segment-specific | Unknown | M | Won't (v2+) |
| Self-service subscription billing and tier enforcement | Low | Low for pilot | M | Won't (v2+) |
| Deposits, late fees and online payments | Unknown | Unknown | L | Won't (revisit after discovery) |
| Native mobile apps | Low | Low | L | Won't |
| Commercial rental or marketplace features | Low | Low | L | Won't |

### Changes to the canvas plan
- **Move due reminders and the overdue list into the pilot.** The canvas promises automatic chasing and measures on-time returns, but schedules both features after the pilot. Without them, the pilot cannot test an important part of the value proposition.
- **Keep the ability to block broken tools in v1.** The separate member fault-report form can wait because volunteers can record faults reported in person or through existing channels.
- **Don't let camera scanning block launch.** It remains desirable and is part of the proposed solution. Manual code entry must work first. Assumption 4 still needs testing, and scanning should become a Must if manual entry misses the speed bar.
- **Treat photos as optional.** A missing photo should not stop a tool from being catalogued.
- **Cut municipal reporting from v1.** It is central to the payment hypothesis, so test demand with a mock report and a pricing conversation before building it.

These changes add reminders to the pilot build. The eight-week estimate must be checked again. If it doesn't fit, cut the Could and Should items first. If that is still not enough, extend the schedule or run a **volunteer-only register pilot**. That narrower pilot would not test member reservations.

## 4. MVP Definition

**MVP hypothesis:** One volunteer-run lending point will keep accurate loan records in the application with acceptable effort, and enough members will reserve ahead to make online availability useful.

### In scope for v1
- One lending point, used on mobile web
- Tool catalogue with label codes and optional photos
- Basic member records, with separate member and volunteer access
- Availability by date, reservation and cancellation
- One consistent availability record for reservations, walk-ins, overdue tools and broken tools
- Volunteer check-out and check-in with manual search or code entry
- Condition note at return, and broken or under-repair status
- Overdue list, plus automatic due and overdue emails
- Basic loan records per tool and member
- Spanish and Catalan as required by the pilot site
- Measurement of cataloguing time, loan completion, loan source and return timing
- Privacy and liability requirements confirmed before real member data or loans are handled
- **If capacity permits:** camera scanning, collection reminders and CSV import

**Product rules to settle in discovery:** loan length and time unit, collection hours, missed collections, renewals, how an overdue tool affects the next reservation, who can become a member, and how people without email or a smartphone borrow.

**Pilot entry criteria:**
- Reservation and loan tests produce no conflicting allocations. An overdue or broken tool cannot be checked out again while it remains in that state.
- Reminder delivery and failures can be observed.
- Volunteers can complete all core tasks without camera scanning.
- A fallback and reconciliation process exists for outages.
- The responsible parties have recorded decisions on liability, any waiver requirement, data controller and processor roles, data access and retention.

### Deferred to v2+
- Member fault-report form
- Richer history screens
- Municipal usage reports and exports for reporting
- Central management of several lending points
- Cooperative-specific membership features
- Subscription billing and tier enforcement
- Deposits, late fees and payments, subject to demand. If discovery shows they are essential for adoption, revisit the MVP and business case before building.
- Rollout to three more lending points, after the pilot gates are met. Separate installations may be enough and do not require central multi-site management.

### Out of scope
These are outside the current product direction:
- Native mobile apps
- Commercial or trade tool rental
- Peer-to-peer lending between residents
- Delivery logistics
- Tool sales or an open marketplace
- Automated judgements about damage fault or liability

## 5. Success Metrics

All targets are **proposed pilot thresholds**, not benchmarks. Confirm them after baseline research and before the pilot starts. Report counts alongside percentages because the samples may be small.

**North star:** loans completed and returned on time per lending point per month. Always show it with total loans due and the on-time percentage, so growth in volume doesn't hide poor returns. Loans not yet returned must stay visible in the figures.

### Activation rate target

| Measure | Proposed target |
|---------|-----------------|
| **Lending point activation:** at least 80% of the agreed pilot inventory catalogued and the first real loan recorded within 7 days of onboarding | Met for the pilot site (yes/no; one site cannot give a meaningful rate) |
| **Member activation:** newly onboarded members who make a reservation or borrow within 30 days | At least 40%, measured only for members with a full 30-day window |
| **Cataloguing time:** median per tool, including photo when used and prepared label | Under 2 minutes |
| **Record completeness:** physical loans recorded in the application, checked weekly against handovers and inventory | At least 95% |

### Retention targets (D1, D7, D30)

Members are expected to borrow only a few times a year, so low daily use is **not** necessarily failure. D1, D7 and D30 should be descriptive for members, with no growth target.

| Cohort | D1 | D7 | D30 |
|--------|----|----|-----|
| Members: return to browse, reserve or manage a loan on the specified day after first activation | Observe only | Observe only | Observe only |
| Volunteers scheduled to handle loans: percentage using the application during a duty shift in the period ending on that day (day 0 is onboarding) | At least 80% of those with a shift by D1 | At least 80% of those with a shift during days 2–7 | At least 80% of those with a shift during days 8–30 |

- Exclude volunteers with no scheduled shift from the relevant denominator. Show "not measurable" if nobody had a shift.
- **Second borrow within 60 days:** an eight-week pilot lasts only 56 days, so no member cohort can complete this window within it. Continue follow-up for at least 60 days after the cohort's first loans. Set a target after learning how often members borrowed before.
- **Site retention:** the pilot site chooses to keep using the application at the end of the pilot. Measure six-month retention separately.

### NPS/CSAT targets
- **Volunteer task satisfaction:** at least 80% of respondents score ease of use 4 or 5 out of 5.
- **Member reservation satisfaction:** at least 80% of respondents score 4 or 5 out of 5.
- **NPS:** record it for later comparison if wanted, with no pilot gate. A small single-site sample would make it unstable.
- **Preference test:** the volunteer team and coordinator say they would rather keep the application than return to their previous method, and give concrete reasons.

### Feature adoption targets

| Behaviour | Proposed target |
|-----------|-----------------|
| Loans that started as a member reservation, excluding volunteer-created walk-in records | At least 40% in the final four weeks |
| Completed returns checked in through the application, verified against physical returns | At least 95% |
| Returns with a recorded condition result, including "no issue" | At least 95% |
| Loans returned on time, among all loans that fell due | At least 80% and no worse than a comparable baseline, if one exists |
| Due reminders accepted by the email sender, among eligible loans with an email address | At least 95%; also track bounces, since acceptance does not prove delivery |
| Double allocations | Zero |
| Check-out and check-in time | Meets the benchmark in Section 2 |

**Pilot volume:** The canvas target of 100 loans in eight weeks means 12.5 loans a week. Confirm that the pilot site's normal demand can support this. If it can't, extend the pilot or revise the target before launch.

**Loss and damage:** Track losses and damaged returns per 100 loans, using the same definitions as the baseline. Distinguish wear, pre-existing faults and damage found during the loan. Do not claim a reduction from this pilot alone.

## 6. Product Risks

### Usability risks

| Risk | Impact | Mitigation or test |
|------|--------|--------------------|
| Initial cataloguing is too much work | The lending point never activates | Time real cataloguing, make photos optional and test whether import is needed |
| Recording a handover is slower than using the notebook | Volunteers stop using the application | Test during a busy session and keep manual code entry quick |
| Camera scanning fails on some devices, labels or lighting | Handovers are delayed | Test on volunteers' phones and always provide manual entry |
| Reservations ignore opening hours or late returns | Members make wasted trips | Define collection rules; flag affected bookings and give volunteers a way to resolve them |
| Walk-ins bypass the system or take reserved tools | Availability becomes unreliable | Put walk-ins through the same check-out and conflict rules |
| Some people lack email, a suitable phone or confidence online | Access becomes unequal | Let volunteers assist, and define a reminder alternative or its limits |
| Shared devices or broad volunteer access expose member data | Privacy harm and loss of trust | Limit access by role and test shared-device sign-out |

### Adoption risks

| Risk | Impact | Mitigation or test |
|------|--------|--------------------|
| No lending point has a strong enough problem | No viable pilot or market | Interview five points and review actual records, not only opinions |
| One committed volunteer carries all the work | Use stops when that person is away | Require at least two volunteers to complete core tasks |
| Members don't reserve ahead | The member side adds little value | Measure current behaviour and trial advance requests manually |
| Liability, waiver or data roles remain unresolved | Pilot cannot safely start | Assign an owner during discovery and get qualified review |
| Payments or deposits are essential | v1 doesn't fit how the point works | Test whether the association's existing process is acceptable |
| Municipalities don't value reporting or take too long to buy | The assumed revenue doesn't arrive | Test a mock report, budget owner, price and purchase process |
| The free tier covers most points | Revenue doesn't cover support | Map likely customers to tiers and measure support time during the pilot |
| myTurn or a generic tool already works well enough | A custom product is unjustified | Run the same task tests and compare total effort and price |

### Feature creep risks

| Pressure | Why it is risky | Boundary |
|----------|-----------------|----------|
| Municipal dashboards | Optimises for an untested payer before the workflow works | Use a mock report until demand and need are shown |
| Payments, deposits and fines | Adds money handling and disputes | Keep outside v1 unless the MVP is formally re-scoped |
| Multi-site and cooperative variants | Three segments pull the product in different directions | Serve one volunteer-operated point first |
| Maintenance management | A simple status could grow into repair scheduling and parts tracking | Limit v1 to status and a condition note |
| Messaging channels | Each channel adds setup and support | Use email for the pilot; if most members cannot use it, reopen this decision |
| Custom rules for every association | Raises support cost and complexity | Settle the pilot's rules and require evidence from other points before adding options |

**One installation per lending point** also needs a business check. The canvas assumes hosting under 3 euros per point per month and calls for a small database and web service. Technical design should establish whether that cost holds for separate installations, including support, backups and upgrades. This analysis does not choose the architecture.

## 7. Product Recommendation: More Research

**Proceed with the three-week discovery. Do not yet commit to the eight-week pilot build or the commercial rollout.** The operational problem is plausible, but there is no evidence yet for demand, a pilot site, advance booking or willingness to pay. This does not justify a No-Go, and there is not enough evidence to choose a pivot.

### Discovery work
1. **Interview five lending points** and, where possible, review 12 months of loan records. Record loan volume, losses, damage, double bookings, late returns and volunteer time.
2. **Observe handovers** at two or more points, including walk-ins.
3. **Speak with at least 10 members** about the last time they needed a tool and whether they would reserve ahead. Include people less comfortable with phone-based services.
4. **Test a clickable or lightweight prototype** with at least five volunteers. Include real cataloguing, manual code entry and label scanning.
5. **Compare simpler options**: the current method, myTurn if accessible and a configured generic tool.
6. **Test payment separately** with at least three relevant municipal budget holders or managers. Use a mock report and a specific price, and identify the purchase process. The same approach is needed for cooperatives before counting on their subscriptions.
7. **Resolve pilot constraints:** city, languages, liability and any waiver, data roles and retention, and need for deposits or late fees.

### Proposed gates for the pilot build

| Gate | Evidence required |
|------|-------------------|
| Problem | At least 3 of 5 points show a recurring operational problem through records or recent examples, and want to change |
| Design partner | One point commits named volunteers, inventory and pilot time; at least two volunteers will take part |
| Cataloguing | Median under 2 minutes, and the partner agrees to the total setup effort |
| Booking behaviour | The partner permits advance booking, and at least 6 of 10 members describe a realistic recent case where they would have used it. This is only an early signal; actual use is tested in the pilot |
| Alternative | A simpler or existing option fails an important need identified by the partner |
| Feasibility | The revised scope has an engineering estimate that fits an agreed schedule and budget |
| Responsibility and privacy | Required decisions have owners and are resolved enough to build; all pilot entry requirements are resolved before launch |

**How to decide after discovery:**
- **Go:** all pilot gates are met.
- **Pivot to a volunteer loan register:** operational pain is strong, but members don't want to reserve ahead. Keep inventory, walk-in loans, return tracking and condition status, then reassess scope and value.
- **Use or configure an existing option:** it meets the important needs with acceptable effort and cost.
- **No-Go:** lending points show little recurring pain or won't commit people to changing their process.
- **More Research:** a pilot constraint remains unresolved.

A Go for the pilot would **not** be a Go for the subscription business. Before expanding commercially, require evidence of a credible payer and price, measured support costs and a revised financial case. If municipalities won't pay, decide whether this should be funded as a community service, sold to another customer or stopped.
