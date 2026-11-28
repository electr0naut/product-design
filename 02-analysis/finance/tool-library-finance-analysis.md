# Financial Analysis: Tool Library

## Date: 2026-11-28
## Analyst: Claude (AI-drafted financial analysis)
## Status: Draft

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](../../01-ideation/tool-library.md)

**How to read this:** the canvas has no research, design partners or client evidence, and calls this a sample product with assumed figures. Rates, volumes, support effort, churn and acquisition costs below are my assumptions unless marked "canvas". The results show what those assumptions imply. They are not a forecast.

**Model basis:**
- Amounts are in EUR, without VAT, other taxes or inflation.
- Month 1 (M1) is assumed to be December 2026. I have not allowed for holiday slippage.
- The canvas timeline is 25 weeks. Build spend is placed in M1–M6, and operating costs and users start in M7.
- A "user" is an **active lending point**, not a borrowing member, because the canvas charges per lending point.
- User counts are held flat within each quarter.
- The arithmetic was worked by hand, not with a script, and totals are rounded to whole euros. Check it again before relying on it for funding.

## 1. Cost Modeling

### Development Costs

All labour is costed, including the part-time product owner. Assumed day rates are €300 for the developer and designer, and €250 for the product owner and QA.

| Item | To end of pilot (19 weeks) | Second release (6 weeks) | Total |
|---|---:|---:|---:|
| **Engineering:** 1 developer, 67.5 + 30 days × €300 | 20,250 | 9,000 | 29,250 |
| **Product owner:** 38 + 12 days × €250 | 9,500 | 3,000 | 12,500 |
| **Design:** 10 days × €300 (canvas: two weeks) | 3,000 | 0 | 3,000 |
| **QA:** 6 + 4 days × €250 (not in the canvas team) | 1,500 | 1,000 | 2,500 |
| **Infrastructure:** hosting, email, tools, licences, label and test equipment | 700 | 200 | 900 |
| **Privacy and legal (€2,000), translation review (€500)** | 2,500 | 0 | 2,500 |
| Subtotal | 37,450 | 13,200 | 50,650 |
| Contingency, 15% | 5,618 | 1,980 | 7,598 |
| **Total** | **43,068** | **15,180** | **58,248** |

- The developer works half-time in discovery and the pilot, and full-time in both build periods.
- **The canvas budget of €25,000 to the end of the pilot is €18,068 (72%) short of this estimate.**
- Without contingency the estimate is still €37,450.
- If the product owner is unpaid and there is no contingency, cash cost is €27,950, which is still over budget.

### Ongoing Costs (Monthly)

Base scenario, with lending points shown as total / paying:

| Category | M12 (12 / 1) | M24 (35 / 7) | M36 (60 / 15) |
|---|---:|---:|---:|
| **Infrastructure:** €120 base (hosting, email, domain, monitoring, tools) + €3 per point | 156 | 225 | 300 |
| **Personnel:** developer 5 days (€1,500) + product owner 4 days (€1,000) | 2,500 | 2,500 | 2,500 |
| **Third-party services:** accounting and insurance allowance | 150 | 150 | 150 |
| **Support:** €25/hour; 2 hours per paying point, 1 hour per free point | 325 | 1,050 | 1,875 |
| Operating subtotal | 3,131 | 3,925 | 4,825 |
| Acquisition and onboarding (quarterly average) | 733 | 1,172 | 1,340 |
| **Total monthly cost** | **3,864** | **5,097** | **6,165** |
| Revenue | 40 | 280 | 600 |
| **Net monthly burn** | **3,824** | **4,817** | **5,565** |

- The canvas figure of under €3 per lending point for hosting excludes the fixed base, support and maintenance labour.
- The insurance allowance is not a quote. It may not cover injury claims involving tools.
- No payment-processing cost is included because version 1 takes no payments.

## 2. Revenue Projections

- **Columns:** ARPU is monthly revenue per **paying** point. MRR is users × conversion × ARPU. Cumulative means cumulative revenue.
- **Price:** €40 per paying point per month (canvas assumption).
- **Excluded:** the payments add-on, because it has no price or scope.
- **Conversion:** this is the share of active points that pay. It includes municipalities and cooperatives that start as paying customers, so it is not purely free-to-paid conversion.
- **M1–M6:** users, MRR and revenue are zero in all scenarios.

**Downside: slow adoption and slow purchasing; first paying point in M16–M18**

| Month | Users | Conversion | ARPU | MRR | Cumulative |
|---:|---:|---:|---:|---:|---:|
| 9 | 2 | 0.0% | — | €0 | €0 |
| 12 | 8 | 0.0% | — | €0 | €0 |
| 15 | 9 | 0.0% | — | €0 | €0 |
| 18 | 11 | 9.1% | €40 | €40 | €120 |
| 21 | 13 | 7.7% | €40 | €40 | €240 |
| 24 | 15 | 13.3% | €40 | €80 | €480 |
| 27 | 17 | 11.8% | €40 | €80 | €720 |
| 30 | 18 | 16.7% | €40 | €120 | €1,080 |
| 33 | 20 | 15.0% | €40 | €120 | €1,440 |
| 36 | 22 | 18.2% | €40 | €160 | €1,920 |

**Base**

| Month | Users | Conversion | ARPU | MRR | Cumulative |
|---:|---:|---:|---:|---:|---:|
| 9 | 3 | 0.0% | — | €0 | €0 |
| 12 | 12 | 8.3% | €40 | €40 | €120 |
| 15 | 18 | 11.1% | €40 | €80 | €360 |
| 18 | 23 | 17.4% | €40 | €160 | €840 |
| 21 | 29 | 17.2% | €40 | €200 | €1,440 |
| 24 | 35 | 20.0% | €40 | €280 | €2,280 |
| 27 | 41 | 22.0% | €40 | €360 | €3,360 |
| 30 | 48 | 22.9% | €40 | €440 | €4,680 |
| 33 | 54 | 24.1% | €40 | €520 | €6,240 |
| 36 | 60 | 25.0% | €40 | €600 | €8,040 |

**Upside: 20 points by M12, matching the canvas first-year obtainable market (SOM)**

The canvas does not say when its "first year" starts. This scenario reaches 20 points about six months after operations begin.

| Month | Users | Conversion | ARPU | MRR | Cumulative |
|---:|---:|---:|---:|---:|---:|
| 9 | 5 | 0.0% | — | €0 | €0 |
| 12 | 20 | 15.0% | €40 | €120 | €360 |
| 15 | 30 | 20.0% | €40 | €240 | €1,080 |
| 18 | 40 | 25.0% | €40 | €400 | €2,280 |
| 21 | 50 | 28.0% | €40 | €560 | €3,960 |
| 24 | 60 | 30.0% | €40 | €720 | €6,120 |
| 27 | 75 | 32.0% | €40 | €960 | €9,000 |
| 30 | 90 | 33.3% | €40 | €1,200 | €12,600 |
| 33 | 105 | 34.3% | €40 | €1,440 | €16,920 |
| 36 | 120 | 35.0% | €40 | €1,680 | €21,960 |

**Three-year summary**

| Scenario | Revenue Y1 / Y2 / Y3 | 3-year revenue | 3-year cost | Cumulative net cash flow | M36 monthly net |
|---|---|---:|---:|---:|---:|
| Downside | €0 / €480 / €1,440 | €1,920 | €162,044 | **–€160,124** | –€3,889 |
| Base | €120 / €2,160 / €5,760 | €8,040 | €202,281 | **–€194,241** | –€5,565 |
| Upside | €360 / €5,760 / €15,840 | €21,960 | €280,536 | **–€258,576** | –€9,356 |

**Faster growth loses more money.** Under these assumptions, both free and paying points cost more to serve than they bring in, and each new point also costs money to acquire.

The upside's 120 points are 8% of the canvas's assumed serviceable market of 1,500. That market is unresearched. It counts urban districts, while the product is sold per lending point, and the link between the two has not been shown.

## 3. Unit Economics

Assumptions:
- **Paid acquisition:** €1,400 per paying point (5 product owner days at €250, plus €150 for travel and demos). This is on top of the 4 monthly maintenance days.
- **Free onboarding:** €100 per free point.
- **Churn:** 1.5% of paying points a month. Replacements are charged at €1,400. Free-point churn is not modelled, and free counts are net.
- **Free-to-paying mix:** 3:1, the base mix at M36.

| Metric, per paying point | Paid point alone | Including 3 free points |
|---|---:|---:|
| **CAC** | €1,400 | €1,700 |
| Monthly revenue | €40 | €40 |
| Monthly hosting and support | €53 | €137 |
| Monthly contribution | –€13 | –€97 |
| **Gross margin** | **–32.5%** | **–242.5%** |
| **LTV** (contribution basis) | Negative | Negative |
| **LTV:CAC** | Below zero | Below zero |
| **Payback period** | Never | Never |

Gross margin here deducts per-point hosting and support only. It excludes the fixed infrastructure base, maintenance labour and acquisition.

**Support is the deciding variable.**
- At €40, a paying point covers its own hosting and support only if it needs **less than 1.48 support hours a month**.
- Even at 0.5 hours, contribution is €24.50 (61% margin) and LTV is about €1,633.
- LTV:CAC is then 1.17 for the paid point alone, with payback in about 57 months. Using the €1,700 blended CAC but still excluding free-point running costs, it is 0.96, with payback in about 69 months.
- If the three free points each need 0.25 hours, their running cost (€27.75) exceeds that €24.50.

**Price and support sensitivity** (paid point only, excluding free points; cells show monthly contribution / LTV:CAC / payback):

| Monthly price | 0.5 support hours | 1 hour | 2 hours |
|---:|---|---|---|
| €40 | €24.50 / 1.2 / 57 months | €12 / 0.6 / 117 months | –€13 / negative / never |
| €80 | €64.50 / 3.1 / 22 months | €52 / 2.5 / 27 months | €27 / 1.3 / 52 months |
| €150 | €134.50 / 6.4 / 10 months | €122 / 5.8 / 11 months | €97 / 4.6 / 14 months |

LTV is monthly contribution divided by 1.5% churn. This is undiscounted and implies an average life of about 67 months, longer than the model horizon and unsupported by any evidence. Treat these ratios as generous. The €80 and €150 prices are test points only; nothing shows that anyone will pay them.

## 4. Funding Requirements

### Total investment needed

| Funding need | Downside | Base | Upside |
|---|---:|---:|---:|
| Cumulative deficit to M36 | €160,124 | €194,241 | €258,576 |
| Reserve: 6 months at M36 net burn | €23,334 | €33,390 | €56,136 |
| **Total** | **€183,458** | **€227,631** | **€314,712** |

The reserve does not make the product self-funding, and further money would be needed after it. It also assumes burn stays at the M36 level, which would not hold if growth continued to raise costs.

### Funding phases (base)

| Phase | Amount | Release condition |
|---|---:|---|
| **0. Discovery** (3 weeks) | €6,153 | Release now only if the owner accepts that it may end the project |
| **1. Pilot build and pilot** (16 weeks) | €36,915 | The Phase 0 gate below is passed |
| **2. Second release** (6 weeks) | €15,180 | 100 pilot loans, measured support hours, and a viable price or funding source |
| **3. Operations, M7–M36** (net of revenue) | €135,993 | Committed revenue or grant funding covers the plan; review every 6 months |
| **4. Reserve** | €33,390 | Held against the remaining burn |
| **Total** | **€227,631** | |

Phase 0 covers 7.5 developer days (€2,250), 6 product owner days (€1,500), 2 designer days (€600) and initial privacy and legal work (€1,000), plus 15% contingency. These amounts are part of the €43,068 pilot estimate, not extra.

**Proposed Phase 0 gate:**
- Interview at least five lending points (canvas).
- Test canvas assumptions 1–3.
- Get written interest from at least two prospective payers at **€150 a month or more**, or an equivalent grant or sponsor commitment. Written interest does not prove they will buy.
- Identify how municipalities would buy, who approves it and how long it takes.
- Set out an answer on injury liability, waivers and the data controller role.
- Produce a credible plan to keep support near 0.5 hours per paying point and 0.25 per free point, or to limit or remove the free tier.

### Runway analysis

| Case | How far €25,000 goes |
|---|---|
| All labour paid, with contingency spread evenly | About **11 weeks**: roughly the end of the pilot build, **before the 8-week pilot** |
| All labour paid, contingency unused | About 12.7 weeks: early in the pilot |
| Product owner unpaid, with 15% contingency on the rest (€32,143) | About 14.8 weeks: less than halfway through the pilot |

Weekly spend is averaged over the 19 weeks, so actual timing depends on when invoices fall.

Cumulative base net cash need is €58,248 at M6, €78,583 at M12, €130,689 at M24 and €194,241 at M36.

**Volunteer or unpaid maintenance:** removing the €2,500 monthly maintenance labour for M7–M36 reduces the base deficit by €75,000, to **€119,241**. This still includes paid development, support and acquisition. It moves a real cost to an unpaid person and creates dependence on that person.

## 5. ROI Analysis

NPV uses a 12% annual discount rate, quarterly cash flows discounted at quarter-end, and no terminal value.

| Scenario | Break-even timeline | 3-year NPV | IRR | 3-year ROI (net cash flow ÷ total cost) |
|---|---|---:|---|---:|
| Downside | None within 36 months | **about –€138,000** | Undefined | –98.8% |
| Base | None within 36 months | **about –€165,000** | Undefined | –96.0% |
| Upside | None within 36 months | **about –€215,000** | Undefined | –92.2% |

- **Break-even:** no quarter has positive operating cash flow in any scenario.
- **IRR:** it cannot be calculated because no quarterly net cash flow is positive.
- **ROI:** the upside percentage is less negative, but its loss in euros and NPV is the worst.
- **No terminal value:** with a negative run-rate, there is no basis for assigning one.

**What monthly operating break-even would require**

These figures use €2,770 of fixed monthly cost and €21 per paying point for churn replacement. They exclude acquisition for growth and recovery of earlier losses.

| Model | Net monthly contribution per paying point | Paying points needed |
|---|---:|---:|
| €40, 2 hours paid / 1 hour free, 3 free per paying | –€118 | Never |
| €150, same support and free mix | –€8 | Never |
| €150, 0.5 hours paid / 0.25 free, 3 free per paying | €85.75 | **33** (plus 99 free) |
| €150, 2 hours, no free tier | €76 | **37** |
| €40, 0.5 hours, no free tier | €3.50 | 792 |

- The base reaches only 15 paying points by M36.
- The upside reaches 42. At €150 with low support, and keeping its own mix of 78 free points, it would cover about €1,275 a month **before growth acquisition**. Adding 2 paying points a month costs €2,800, so it would still use cash while growing at that pace.
- This applies upside volumes to a much higher price without lowering demand. It is not a forecast.
- With fixed labour unpaid (€270 fixed cost), either €150 model with a positive contribution needs about 4 paying points. This does not repay development or acquisition spending.

## 6. Financial Recommendation: Not Viable

**The product is not financially viable as a self-funding business as the canvas describes it.** At €40 a month and the assumed support effort, each added point increases the loss. More users or more development money would not fix this.

This verdict does not say that lending points lack the problem, or that the tool has no civic value. It could be run as a **grant-funded, municipally sponsored or volunteer-maintained civic project**, judged on social benefit with its subsidy stated openly. I have not assessed that benefit or whether such funding is available. The confidence in specific amounts is low because none of the main inputs has been validated.

**Recommended decision:** do not approve the full build, and do not treat €25,000 as enough to finish the pilot. At most, spend about **€6,153 on discovery** against the Phase 0 gate. Stop if the gate is not met. Passing it justifies a re-forecast before pilot funding is released, not a change of verdict by itself.

### Financial risks

| Risk | Rating | Why it matters | What to do |
|---|---|---|---|
| Support cost exceeds price | Critical | At 2 hours, a €40 point loses €13 a month before any free users | Time all support during discovery and the pilot |
| Free tier has no paying base to carry it | Critical | Three free points cost €84 a month at base support levels | Test a lower tool limit, self-service only, a sponsored tier or no free tier |
| Budget shortfall | Critical | €25,000 may run out before the pilot starts | Cut scope and get new quotes, or secure €43,068 before building |
| No demand or payment evidence | Critical | Interviews, design partners and client feedback are all absent | Seek commitments from payers, not only interest from users |
| Municipal purchasing delay or refusal | High | Paying for reporting is an untested assumption; no procurement route is confirmed | Identify the buyer, budget line and purchasing route |
| Reporting is not budgeted explicitly | High | Municipalities are expected to pay for it, but the pilot and second-release scope do not list it | Define and estimate it; it may raise development cost |
| Injury liability and personal data | High | Waivers, data agreements or insurance could add cost or block launch; €2,000 is only an allowance | Get qualified advice before the pilot handles member data or loans |
| Deposits or late fees needed at launch | High | Version 1 excludes payments, so adding them changes cost and scope | Test this in interviews; do not count add-on revenue yet |
| Dependence on one developer | High | Absence or turnover could stop maintenance, and replacement is not budgeted | Keep handover documentation and name a backup |
| Competitors and free substitutes | Medium | Spreadsheets cost nothing; competitor pricing and language support have not been verified here | Research current alternatives before setting a price |
| Pilot cannot test the full value claim | Medium | Reminders and the overdue list come in the second release, although the value proposition depends on chasing late returns | Add basic reminders to the pilot and re-estimate, or narrow what the pilot is meant to prove |
| Loan target may not be reachable | Medium | 100 loans in 8 weeks is 12.5 a week at one site, with no activity data to support it | Check the site's current loan volume during discovery |

### Evidence needed before the next version
1. Monthly support hours for free and paying points, including setup and volunteer turnover.
2. The price each type of payer will commit to, and the reporting they require for it.
3. Developer and design quotes, and whether product owner and maintenance time will be paid.
4. Sales effort, purchasing time, churn and the free-to-paying mix.
5. Current loan volumes, losses and damage at candidate pilot sites.
6. Liability, insurance and data protection requirements.
7. Any grant or sponsor funding: amount, duration and conditions.
