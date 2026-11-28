# Risk Assessment: Tool Library

## Date: 2026-11-28
## Analyst: Claude (AI risk analyst)
## Status: Draft

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](01-ideation/tool-library.md)

**Basis of this assessment:**
- The canvas describes a sample product for a trial run. It states that every figure is an assumption, and it reports no design partners or client feedback.
- Likelihood and impact scores are analyst judgement, not measurements.
- Competitor descriptions come from the canvas and have not been checked.
- Legal and regulatory points are questions for qualified advice, not legal conclusions.
- Figures marked **(analyst assumption)** are not in the canvas. They only show how sensitive a result is.
- IDs R1–R19 apply only to this assessment.

## 1. Market Risk

### Market adoption uncertainty
- **No demand evidence (R1).** The problem, the buyer and the willingness to switch are all untested. A notebook or spreadsheet is free and already in use. If volunteers have to keep it alongside the application, the product adds work.
- **The two-minute threshold covers only part of the effort (R1).** Assumption 1 concerns adding one tool. At two minutes each, 100 tools take up to 3.3 hours before labelling and any photo or data clean-up. Daily check-out, check-in and member sign-up effort also affect adoption.
- **Members may keep walking in (R5).** If walk-in loans are not recorded, availability becomes wrong and double bookings continue. Walk-ins need to be a supported way of borrowing, even if assumption 2 holds for some members.
- **Loss reduction is unproven.** Assumption 5 says names and due dates will reduce losses and damage. Some notebooks may already record both. No baseline is defined, and damage also needs condition checks at check-in.
- **The market sizing cannot be used for planning.** TAM is described as municipalities *and housing associations*, but the 8,100 figure counts only municipalities. SAM counts urban districts, while SOM counts lending points. None of this is researched, and none shows how many lending points exist or want to start.
- **Starting a lending point is a different sale.** The target includes organisations that "want to run" one. They also need space, tools, volunteers and rules, which software does not provide.

### Competitive threats
- **Free substitutes** are probably the main competitor (included in R1).
- **myTurn (R19)** is described as mature and built for tool libraries. Spanish and Catalan support and a focus on small sites may be easy to copy and are not a proven reason to switch.
- **Generic booking tools** may be good enough for a site with few tools and few loans.
- **Existing municipal systems** are not covered by the canvas. A civic centre might be required to use one, and this should be asked in discovery.
- **Hardware-chain rental** is an alternative for borrowers but does not replace the lending point's management tool.

### Market timing risk
- The canvas gives no reason why now, and no deadline or market window.
- **Municipal buying may be slow (R12).** Budget cycles and procurement rules may put first revenue well after the 25-week plan. The canvas names no municipal buyer or buying route.
- **The calendar is not set.** If work began in early December 2026, discovery would overlap the Spanish holiday period, when volunteers and municipal staff may be harder to reach.
- **The city is not chosen.** This affects language, recruitment, the buyer and the pilot site.

## 2. Technical Risk

### Technology maturity
- A web application with a catalogue, reservations and email uses well-established technology. The canvas shows no need for new technology.
- **Label scanning (R14)** depends on phone cameras, browser camera permission, lighting and labels that survive dirt and wear. Assumption 4 only covers having a capable phone. Manual code entry is needed as a fallback.
- **Booking correctness (R18).** Preventing double bookings requires conflict checks that hold when two people reserve at once. Rules are also needed for late returns that affect the next booking, broken tools, no-shows, cancellations and walk-ins. A database constraint cannot make an overdue tool available.
- **Connectivity** at the lending point is not described. Poor signal in a store room could block check-out, so a recovery procedure is needed.

### Scalability concerns
- Technical load is unlikely to be the constraint at 20 lending points, although no load figures are given.
- **Deployment overhead (R15).** "One lending point per installation at first" may mean 20 separate deployments for the first-year target, each needing upgrades, backups and monitoring. This also puts the assumed hosting cost of under 3 euros per point at risk. The infrastructure estimate, one small database and web service, does not say whether sites share it.
- Moving from separate installations to a shared service later may require data migration and new access controls. The technical design should settle this early.
- Onboarding and support are likely to limit growth before software capacity does (R11).

### Integration complexity
- Integration needs are low because payments are excluded.
- **Existing records** may need to be imported from spreadsheets or notebooks. The canvas does not include import.
- **A later payments add-on** would bring in a payment provider, refunds, disputes and more compliance work. Its revenue should not be relied on now.
- **Municipal reporting is not defined.** It is central to assumption 3 but absent from the proposed features and every timeline phase (R2). A simple history per tool and member may not meet a buyer's needs.

### Vendor/dependency risks
- **Email sender (R16).** Reminders may be delayed, filtered as spam or ignored. Sending-domain setup, delivery failures and a visible overdue list all matter.
- **Hosting provider.** Price changes or outages are possible. Portable hosting, tested restores and data export limit the exposure.
- **Browsers and scanning libraries.** Camera behaviour varies by device, so test on the pilot volunteers' own phones.
- **Security and privacy (R13).** Member identities and loan histories are personal data. Contact details are likely to be needed for reminders. Weak access control could expose one member's records to another, or one site's records to another site. Collect only what is needed, and define roles, retention, backups and incident handling.

## 3. Operational Risk

### Team capability gaps
- **Single developer (R9).** Build, operations, security and fixes depend on one person. Illness or departure could stop delivery or leave a live service unsupported.
- **Part-time product owner.** This person may have to cover interviews, onboarding, support and sales. No time allocation is given.
- **Missing or unassigned skills:** privacy and liability advice, municipal sales and procurement, volunteer onboarding, accessibility, and Spanish and Catalan content. The designer is planned for only two weeks.
- The canvas does not say whether team members are already available.

### Process maturity
- **The pilot may not test the value proposition (R6).** Reminders, the overdue list and fault reports arrive in the second release, *after* the pilot. Yet automatic chasing is a main advantage over a spreadsheet, and on-time return is part of the north star metric. The solution also lists tool history and broken or repair status, which the pilot milestone does not mention.
- **The loan target may be hard to reach (R6).** 100 loans in 8 weeks is 12.5 a week. If each active borrower takes 2–5 loans a year **(analyst assumption)**, reaching it would need about 130–325 active borrowers at one site, assuming even demand. The site's real loan volume should be checked before it is chosen.
- **Some measures run past the plan.** "Active after six months" cannot be observed in an 8-week pilot. The 60-day repeat-borrowing measure is longer than the pilot too. No baseline or pass threshold is set for losses or on-time returns.
- **Discovery has no exit rule.** It tests assumptions 1–3, but there are no pass or fail criteria. Interviews alone cannot show that adding a tool takes under two minutes or that members will reserve ahead. Assumption 4 is also cheap to test early.
- **Municipal evidence may be missing (R2).** Interviews with five lending points will not test assumption 3 unless they reach people who control municipal budgets.
- **Support and incidents have no defined process (R11).** There is no support channel, response expectation, onboarding guide or fallback for outages.

### Supply chain dependencies
- **Pilot site and volunteers (R10).** One site provides all pilot evidence. Volunteer turnover, closure or loss of interest could stop the pilot. No site has been recruited.
- **Physical items.** Labels, a way to print them and a durable way to attach them are needed. The canvas does not say who supplies or pays for these.
- **Association rules and records.** The software depends on each site's lending rules, waivers, deposits and fees, which may differ.
- **Deposits and late fees.** It is unknown whether leaving them out will block adoption. They are handled outside the application for now, so ask whether that is acceptable.

## 4. Financial Risk

### Funding requirements
- The assumed budget is **25,000 euros to the end of the pilot**, about week 19 (3 + 8 + 8).
- **Funding gap (R3).** The 6-week second release falls outside that budget as stated, although it contains reminders and expansion to three more sites. No funding source, committed amount or contingency is given.
- The budget has no cost breakdown. It is unclear whether it covers the product owner, designer, legal advice, translation, labels, taxes or pilot support.
- Maintenance, support, sales and operations after the pilot are unfunded in the canvas.

### Cash flow projections
A forecast is not possible because the canvas gives no spending schedule, running payroll, conversion rate, sales timing or payment terms. Plan on **no pilot revenue**, since none is stated.

The table below is a sensitivity view, not a forecast. It treats 40 euros as net revenue and 3 euros as the hosting cost, which is a conservative use of "under 3". It excludes support, acquisition, maintenance, tax and churn.

| Paying lending points | Monthly revenue | Hosting for paying points | Monthly amount before other costs | Annualised amount |
|---|---|---|---|---|
| 5 | €200 | €15 | €185 | €2,220 |
| 10 | €400 | €30 | €370 | €4,440 |
| 20 | €800 | €60 | €740 | €8,880 |

- The 20-point row assumes **every first-year SOM site pays for a full year**. The free tier means this should not be expected. Free sites also add hosting and support costs.
- **Support (R11).** At 30 euros an hour **(analyst assumption)**, the 37 euros left per paying point covers about 1.2 hours of support a month, before any other cost or support for free sites.
- **Unclear pricing (R4).** Cooperatives are listed as subscribers, but the free-tier rule does not say whether a volunteer-run cooperative with up to 100 tools pays. A municipal point run by volunteers could also fit both rules.

### Break-even timeline
**No break-even date can be supported.** Recovering the 25,000 euros alone, at 37 euros per paying point per month, takes about **676 paying point-months**:

| Constant paying points | Time to recover €25,000 |
|---|---|
| 10 | About 68 months |
| 20 | About 34 months |
| 53 | About 13 months |

- These times are optimistic. They assume all points pay from the first month and nobody leaves, and they ignore every other cost, including the second release.
- If maintenance and operations cost 1,000 euros a month **(analyst assumption)**, at least **28 paying points** would be needed just to cover that amount. This is above the first-year SOM of 20 lending points and still recovers none of the initial spend.
- **Revenue risk (R4).** On these figures, subscriptions at the first-year scale are unlikely to sustain a paid team. Grants, sponsorship, a municipal contract, higher or setup pricing, or running it as a deliberately subsidised civic project are options to test. None is evidenced.

### Currency/economic exposure
- Currency exposure appears **low** because the budget and price are in euros and the stated market is Spain. Vendor billing currency is not given, so check for non-euro charges.
- Cuts or changes in municipal budgets and priorities could affect new sales and renewals.
- Reliance on a few municipal contracts would concentrate revenue. No inflation or price-review policy is stated.

## 5. Reputational Risk

### Brand impact scenarios
- **Disputed records (R17).** A member is shown as holding or damaging a tool because a check-in was missed or recorded wrongly. A history that assigns blame needs correction rights, condition notes at both ends and an audit trail.
- **Unreliable availability (R5, R18).** A member travels to collect a reserved tool that is not there. Repeated cases could push volunteers back to the notebook.
- **Abandoned service (R3, R9).** Associations enter their inventory and the service then stops or is no longer maintained. A clear data export and shutdown commitment would reduce the harm.

### Public perception risks
- Residents may see per-member histories as monitoring, especially if a municipality can view them. Reports should be aggregated unless there is a justified and disclosed need for personal data.
- A phone-first reservation process may exclude people with limited digital access, language or accessibility needs. Offer volunteer-assisted booking. Check which accessibility duties apply to municipal use.
- A paid service for community lending may meet resistance if free-tier limits or later price changes are unclear. A later late-fee feature could add to this.

### Crisis scenarios
- **Injury from a borrowed tool (R7).** This is potentially the most severe event for people and for the project. Liability is an open question. A waiver may not remove liability, and recording one does not settle who is responsible. A tool marked broken or under repair must not be bookable, and existing reservations for it need to be flagged. Safety inspections, insurance, eligibility and incident handling need named owners. The application should not suggest that "available" means safety-certified.
- **Personal data breach (R8, R13).** Controller and processor roles are undecided. Before real member data is collected, get advice on EU and Spanish data protection duties, including legal basis, notices, processing agreements, retention, member rights and breach response. Roles depend on who actually decides how and why data is used, so they cannot be assigned by preference alone.
- **Data loss during active loans (R18).** The lending point could lose track of who has each tool. It needs tested restores and an exportable list of current loans.

## 6. Risk Matrix

**Score = likelihood × impact.** Bands: **Critical** 16–25, **High** 12–15, **Medium** 6–11, **Low** 1–5. Scores assume the plan as written, before the proposed mitigations. A high impact score still deserves attention when the total score is lower.

| Risk | Likelihood (1-5) | Impact (1-5) | Score | Mitigation |
|------|------------------|--------------|-------|------------|
| R1: Lending points do not replace free notebooks or spreadsheets, and demand is unproven | 4 | 5 | **20 Critical** | Interview five lending points and watch their current process. Time a prototype for tool entry, check-out and check-in. Ask one site for a written pilot commitment with a named volunteer lead before the build. Offer help with initial data entry. |
| R2: Municipalities do not pay, and the reporting they would pay for is undefined and unscheduled | 4 | 5 | **20 Critical** | Add municipal budget holders to discovery. Agree sample reports, price, buying route and decision timing. Seek a letter of intent or paid trial commitment. Do not count this revenue until there is evidence. Schedule reporting only once needs are confirmed. |
| R3: Funding stops at the pilot, leaving the second release and ongoing service unfunded | 4 | 4 | **16 Critical** | Break down the budget and add contingency. Estimate the second release and 12 months of operation. Name a funding source and a decision date before the pilot starts. Agree export and shutdown terms with the pilot site. |
| R4: Subscription revenue cannot cover costs, given the free tier and unclear pricing | 4 | 4 | **16 Critical** | Define who pays. Test the price, setup fees and free-tier limits. Track hosting and support time per site. Compare subsidised, grant and contract models, and set a minimum viable number of paying sites. |
| R5: Members borrow without reserving or loans go unrecorded, so availability is wrong | 4 | 4 | **16 Critical** | Make walk-in check-out quick and part of the first release. Allow volunteers to book for members. Reconcile stock regularly. Measure the share of reserved and unrecorded loans. |
| R6: The pilot lacks key value features or enough loan volume to give a reliable result | 4 | 4 | **16 Critical** | Move basic reminders and the overdue list into the pilot, and re-estimate time and cost. Keep a way to block broken tools in the pilot. Check the site's past loan volume. Set baselines and pass thresholds, and plan longer follow-up for 60-day and six-month measures. |
| R7: A borrowed tool injures someone while liability and safety duties are unclear | 3 | 5 | **15 High** | Get legal and insurance advice before real loans. Assign inspection and incident duties. Decide on waivers and eligibility from that advice. Block unsafe tools and flag affected bookings. Do not start loans through the application until this is settled. |
| R8: Data roles, legal basis and retention are undefined when personal data is collected | 3 | 4 | **12 High** | Map data and decision-making before design. Get privacy advice. Put notices and any required agreements in place before the pilot. Minimise data and define retention, deletion and member-rights handling. |
| R9: Dependence on one developer delays delivery or leaves the service unsupported | 3 | 4 | **12 High** | Use a simple, common technology stack. Document deployment and recovery. Give a second trusted person controlled access. Automate tests and backups, and identify backup development cover. |
| R10: The only pilot site or its key volunteer drops out | 3 | 4 | **12 High** | Recruit at least two volunteers and a reserve site. Agree roles, duration and exit terms. Review use weekly and keep a manual fallback. |
| R11: Onboarding and support take more time than the team or price can cover | 4 | 3 | **12 High** | Record support time from discovery onward. Write short Spanish and Catalan guides. Set support limits, especially for free sites. Delay expansion until effort per site is acceptable. |
| R12: Municipal procurement delays revenue beyond the available funding | 4 | 3 | **12 High** | Identify the buyer, budget cycle, procurement route and supplier requirements early. Plan cash without municipal revenue. Do not tie the pilot to a municipal purchase. |
| R13: Weak security exposes member data or lets one user or site reach another's records | 2 | 5 | **10 Medium** | Define roles and enforce access on the server. Test member and site separation. Protect accounts and secrets, patch dependencies, limit logged personal data and rehearse incident response. Review before real data is used. |
| R14: Label scanning is unreliable on volunteers' phones or with worn labels | 3 | 3 | **9 Medium** | Test labels and real phones during discovery. Provide manual code entry and search. Choose durable labels with a readable code and an easy way to replace them. |
| R15: Separate installations raise hosting and maintenance effort as sites are added | 3 | 3 | **9 Medium** | Compare shared and separate hosting in the technical design. Automate setup, upgrades, backups and monitoring. Measure real cost before adding three sites. |
| R16: Email reminders are not delivered or acted on | 3 | 3 | **9 Medium** | Set up sending-domain authentication. Monitor bounces and failures. Show overdue loans to volunteers and keep a manual follow-up route. Confirm that members use email. |
| R17: Incorrect history wrongly blames a member for loss or damage | 3 | 3 | **9 Medium** | Record condition at check-out and check-in, with the time and the person recording it. Keep corrections auditable. Give members a way to dispute entries and require human review before any penalty. |
| R18: Booking errors or data loss make availability or active loans unreliable | 2 | 4 | **8 Medium** | Enforce conflict checks at the database or transaction level. Test simultaneous, late, cancelled and broken-tool cases. Test restores and provide an export of active loans. |
| R19: An established or generic competitor limits adoption | 2 | 3 | **6 Medium** | Check competitor features, languages and pricing. Ask sites why they have or have not adopted them. Test the proposed difference against real workflows. |

**Distribution:** 6 Critical, 6 High, 7 Medium, 0 Low.

## 7. Overall Risk Rating: High

**Rationale:** The core software appears technically manageable. The main uncertainty is whether anyone will adopt and fund it. There is no client evidence, the paid offer depends on reporting that is neither defined nor scheduled, the budget stops before the second release, and the pilot leaves out features needed to test the main benefit. The rating is High rather than Critical because discovery is only 3 weeks and the team can stop or change direction before the build. That reasoning holds only if the gates below are enforced. Six individual risks score in the Critical band, and building without these checks would justify reassessing the whole project.

This rating applies to a venture expected to sustain itself. A deliberately subsidised civic project would be less exposed to R4, but it would still need named funding and an owner for ongoing operation.

**Recommendation: proceed to discovery only. Do not yet commit to the pilot build.** The thresholds below are proposed by the analyst and need the owner's agreement.

**Gate 1: before the pilot build**
- At least 3 of 5 interviewed lending points describe the problem with recent examples, and one commits in writing to a pilot with a named volunteer lead (R1, R10).
- A prototype test with volunteers shows a typical tool can be added in under two minutes. Scanning or its manual fallback works on their phones (R1, R14).
- The pilot site's loan records or member data show that reserving ahead is plausible and that the loan target is achievable. Otherwise, change the target or the duration (R5, R6). Actual reservation behaviour still has to be measured in the pilot.
- At least one municipal budget holder has described the reports needed, the price view and the buying route. If paid municipal demand is not credible, change the revenue model or explicitly approve a subsidised approach (R2, R4, R12).
- Pilot scope includes basic reminders, the overdue list, walk-in loans and blocking of broken tools. Time and budget are re-estimated (R5, R6, R7).

**Gate 2: before real members or loans**
- Liability, insurance and safety duties have been reviewed, with owners assigned (R7).
- Data roles, notices, any required agreements and retention rules are in place (R8).
- Access controls, booking conflicts and data restore have been tested (R13, R18).

**Gate 3: before adding three more sites**
- Pilot results meet thresholds agreed in advance for use, on-time return, unrecorded loans and support time (R5, R6, R11).
- The second release and at least 12 months of operation are funded, or an explicit alternative has been approved (R3, R4).
- Hosting and maintenance for several sites have a tested approach (R15).

**First decisions needed:** choose the city and candidate pilot sites. Decide whether the aim is a self-sustaining product or a supported civic service. Name who will obtain liability and privacy advice.

Reassess after discovery, before real loans, and at the end of the pilot.
