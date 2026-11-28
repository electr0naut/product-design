# Compliance Analysis: Tool Library

## Date: 2026-11-28
## Status: Draft — pending human compliance review

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](../../01-ideation/tool-library.md)

> **Verification limit:** I tried to check the main legal sources online, but permission for web search was not granted. **No source below was opened or checked for this draft.** Citations and links come from model background knowledge, which may be wrong or out of date. Treat every legal statement as unverified until a person checks the official, consolidated text.
>
> **Labels:** **[IC]** means a statement from the idea canvas. **[A]** means an assumption or recommendation by this draft. **[S#]** points to a source in Section 7. The canvas says all its figures are assumptions, and it reports no design partners or client evidence.
>
> **Scope assumed [A]:** The vendor ("us") and the lending points are in Spain and serve people in the EU. The canvas names no vendor legal entity, pilot city or hosting provider.

**Showstopper assessment (provisional):** I found no outright bar to the concept. These gates need to be cleared first:

| Gate | What must be resolved | Blocks |
|---|---|---|
| **G1: Tool safety and liability** | Who bears the risk of injury or damage, what insurance exists, and how unsafe tools are kept from being lent | Lending through the pilot |
| **G2: Data protection roles** | Controller and processor roles, a processing agreement, a privacy notice and a retention rule | Entering real member data |
| **G3: Public-sector security (conditional)** | Whether Spain's National Security Framework (ENS) applies, and at what category | Municipal contracts, including a municipal pilot. This could become a commercial showstopper if conformity is unaffordable. |

**Date to check now:** Directive (EU) 2024/2853 on product liability applies to products placed on the market after **9 December 2026**, 11 days after this draft's date [S11]. It treats software as a product. The planned release would probably come after that date [A].

## 1. Data Privacy

### GDPR applicability and requirements
The GDPR and Spain's data protection law (LOPDGDD) are expected to apply, because the service records identifiable members and volunteers: reservations, loans, reminders, fault reports and per-member history [IC] [S1, S2]. Being free or volunteer-run does not by itself remove these duties. The household exemption is unlikely to cover an organisation lending to its members [A].

**Roles.** This is a proposed answer to the canvas's open question [A]. Contracts and actual practice must support it [S3].

| Processing | Proposed controller | Vendor's role |
|---|---|---|
| Member and loan data for one lending point | The association, cooperative or municipality that decides why and how the point runs | Processor |
| A municipality funds a point that an association runs | Depends on who decides purposes and essential means. Funding alone does not settle it. Joint control is possible. | Processor |
| Vendor's customer contacts, billing and own security administration | Vendor | Controller |
| Vendor reuses member data for its own analytics, marketing or comparisons between points | Vendor, possibly jointly | Not covered by the processor role. Exclude from the first version. |

**Lawful basis** (each controller decides and documents it) [S1]:
- **Membership, reservations, loans and return reminders:** performance of a contract (Art. 6(1)(b)) is the likely basis for private organisations. Volunteer data needs its own assessment.
- **Municipal controllers:** public task (Art. 6(1)(e)) is likely and needs a basis in law. Legitimate interests is not available to public authorities performing their tasks.
- **Damage history and abuse prevention:** possibly legitimate interests for private controllers, with a documented balancing test.
- **Consent:** do not bundle it into the terms or a waiver. A signature on a waiver does not make data processing lawful.

**Controller and product requirements** [S1, S2]:
- **Transparency and records:** an Art. 13 privacy notice in the languages offered, and a record of processing (Art. 30). Do not rely on the small-organisation exemption, since the processing is not occasional.
- **Minimisation (Arts. 5 and 25) [A]:** collect name, one contact channel, membership reference, reservations and loans. Do not collect a national ID number, date of birth or home address unless a documented need exists. An age or eligibility flag may be enough.
- **Per-member history:** limit it to authorised volunteers at that point. Record facts rather than judgements such as "unreliable". Offer correction and a way to dispute damage entries. Do not add automatic scores or bans; these would need an Art. 22 and impact assessment review.
- **Free text and photos [A]:** fault reports could reveal health data, for example about an injury (Art. 9). Tell users not to include it, and handle incidents involving injury through a restricted process. Keep people out of tool photos and strip location metadata.
- **Rights:** support access, correction, erasure, restriction, objection and portability where each applies.
- **Blocking before deletion:** LOPDGDD Art. 32 generally requires data to be blocked, meaning reserved for legal liabilities, when it is corrected or erased. It is destroyed when the relevant period ends. A simple hard delete may not meet this [S2].
- **Impact assessment (DPIA):** document a screening against Art. 35 and the AEPD lists. A full DPIA looks unlikely for the described scope [A], but this is not confirmed.
- **Data protection officer:** public authorities must appoint one. For associations, cooperatives and the vendor, check GDPR Art. 37 and LOPDGDD Art. 34.
- **Minors:** LOPDGDD Art. 7 sets 14 as the age for a child's own data consent. That does not decide who may borrow a power tool or enter a loan contract. Limit borrower accounts to adults in the pilot [A]. Check for any later change to the age threshold.

**International transfers:** if hosting, email, support, logging or backup providers process data outside the EEA, or allow access from outside it, GDPR Chapter V applies [S1]. Prefer EEA hosting [A], but an EEA region alone does not rule out transfers. For US providers, check Data Privacy Framework certification or another valid mechanism, and the framework's current legal status [S4].

**Cookies and messages** [S5]:
- Storage or access that is strictly necessary for a service the user asked for, such as login, is generally exempt from cookie consent. Non-exempt analytics or tracking needs prior informed consent. Launch without trackers [A].
- Collection and return reminders should stay purely about the service. Promotional email needs separate review under LSSI Art. 21.
- A commercial vendor's website needs the LSSI Art. 10 provider information.

### CCPA/CPRA applicability
Not expected to apply [A]. The canvas targets Spain and names no California business [IC]. The law mainly covers for-profit businesses doing business in California that meet a revenue threshold, a data-volume threshold or a share of revenue from selling or sharing personal information [S6]. Check again before any US launch, including current thresholds and service-provider duties.

### Other regional privacy laws
- **Spain:** LOPDGDD and LSSI, as above.
- **Autonomous communities:** for public-sector controllers and their processors, the competent authority may be regional (for example in Catalonia, the Basque Country or Andalusia) rather than the AEPD. This depends on the city and the customer [S7].
- **Outside the EU:** the UK, Switzerland and other markets are not in the canvas and were not assessed.

### Data processing agreements needed
| Agreement | Parties | Minimum content |
|---|---|---|
| Processing agreement (GDPR Art. 28) | Each controller and the vendor | Subject, duration, purpose, data and people covered; documented instructions; confidentiality; security; sub-processor authorisation; help with rights, breaches and DPIAs; deletion or return; audits; transfers |
| Sub-processor terms | Vendor and its hosting, email, backup, logging and support providers | Equivalent data protection duties, plus a published list and change notices |
| Joint controller arrangement (Art. 26), if applicable | The joint controllers | Allocation of duties, with its essence made available to members |
| Public contract clauses, if applicable | Public body and vendor | Data protection, data and server location, subcontracting and security terms required by procurement law [S14] |

A volunteer-run free tier still needs the Art. 28 agreement. Build it into the standard terms [A].

## 2. Industry Regulations

### Sector-specific compliance

**Not expected for the described scope [A]**
- **PCI DSS:** the first version takes no member payments [IC]. Reassess before adding deposits or late fees, or if subscriptions are paid by card. A hosted payment provider can reduce scope but does not by itself remove it [S8]. Also assess payment services and consumer rules then.
- **HIPAA:** no US health-care covered entity or business associate role is described [S9].
- **SOX:** no public-company reporting role is described [S9]. A customer contract could still ask for controls evidence.
- **EU AI Act:** no AI feature is proposed. Reassess if one is added [S10].

**Tool safety and civil liability (gate G1)**

These points answer only part of the canvas's liability question. A Spanish lawyer must assess the actual lending model.
- **Gratuitous loan:** under Civil Code Art. 1752, a lender who knows of defects in the item and does not warn the borrower is liable for the resulting harm. General fault-based liability also applies (Art. 1902) [S12].
- **Fees change the analysis:** under Art. 1741, a loan stops being a gratuitous loan if the user pays for the use. Check whether membership fees or deposits [IC] count. Hire and consumer rules could then apply.
- **Waivers:** do not assume a signed waiver solves this. Consumer terms that limit liability or consumer rights can be void, especially for personal injury, and liability for wilful misconduct cannot be waived in advance [S12, S13]. Use clear safety information and acknowledgement of receipt. Whether to record a waiver stays **open**.
- **Product safety:** the General Product Safety Regulation reaches products supplied in a commercial activity, including used products and some free supply. Whether it covers association, cooperative or municipal lending is **uncertain** [S15].
- **Software liability:** the new product liability regime covers software, including software supplied as a service. It excludes free and open-source software developed or supplied outside commercial activity. A free tier in a paid commercial service should not be assumed to be excluded. The regime concerns defined harm to natural persons. A wrong availability or tool-status record could be argued to contribute to such harm [A] [S11].

**Product controls recommended before the pilot [A]:**
1. A tool marked broken, under repair or reported unsafe cannot be reserved or checked out until an authorised volunteer clears it. Existing reservations are flagged.
2. There is a way to report a fault from the first pilot loan, in the app or by a documented manual route. The canvas puts fault reports in the second release, **after** the 100-loan pilot [IC].
3. Keep a timestamped, attributable record of reports, status changes and clearance.
4. Record condition at check-out and check-in. Provide safety instructions and warnings with each tool.
5. The association sets rules for inspection, maintenance, excluded high-risk tools, borrower eligibility and recalls. The app must not imply that "available" means certified safe.
6. Obtain written confirmation of insurance for the lending point, volunteers, vendor product liability and professional or cyber risk. Check separately whether volunteering law requires cover for volunteers [S16].

**Other conditional obligations**
- **Accessibility:** public-sector web and mobile rules may apply to a municipal service, and to some privately run or publicly funded services [S17]. Separately, Spain's law implementing the European Accessibility Act may cover consumer e-commerce services from 28 June 2025. Service microenterprises are generally exempt. Whether free reservations count is uncertain [S18]. Design and test to WCAG 2.1 AA from the start [A]. This target does not by itself prove legal conformity.
- **Platform and data service rules:** hosting user content may bring the vendor under Digital Services Act hosting duties, some of which apply regardless of size [S19]. The Data Act's switching rules for data processing services, applicable from 12 September 2025, may cover this software service. Plan data export and review exit terms [S20].
- **Consumer information and language:** if members or small customers contract as consumers or on standard terms, review pre-contract information and unfair terms. Catalonia has its own consumer and language rules [S13, S21]. "Spanish and Catalan first" is a canvas positioning choice [IC], not proof of compliance.
- **Invoicing:** paid subscriptions bring invoicing and tax duties. Public customers may require electronic invoices. Check whether and when the VeriFactu invoicing-software rules apply to the vendor. Their dates have been postponed, and the current dates are **unverified** [S22].

### Required certifications
- **Private associations and cooperatives:** I identified no legally required certification for the described scope [A]. This is not proof that none exists.
- **Public-sector customers:** ENS conformity may be required [S23]. Under my understanding of RD 311/2022, Basic category systems can use a self-assessment declaration, while Medium and High need certification by audit. The public customer's requirements and the system categorisation decide this. Do not assume Basic.

### Audit requirements
- **GDPR:** the vendor must allow and contribute to controller audits and show compliance [S1].
- **ENS, if applicable:** a regular audit at least every two years for Medium and High, and after substantial changes. Basic uses self-assessment [S23].
- **Other:** no separate statutory sector audit was identified [A]. Municipal contracts may add one.

## 3. Security Standards

### Required security frameworks
- **GDPR Art. 32** requires security appropriate to the risk. It does not name a certification [S1].
- **ENS** is conditional. RD 311/2022 can extend to private suppliers of services or solutions to public bodies exercising their functions. LOPDGDD's first additional provision also links ENS measures to certain private suppliers [S2, S23]. Ask the first municipal prospect during discovery.
- **SOC 2 and ISO/IEC 27001** are voluntary assurance routes unless a contract or tender requires them. I identified no law requiring either here [A] [S24]. Neither should be treated as a substitute for ENS or GDPR compliance. Defer both until customers ask.
- **NIS2:** a very small software provider may fall outside its size thresholds, but there are exceptions and customers may pass on supply-chain terms. Spain's transposition status needs checking [S25].
- **Cyber Resilience Act:** standalone web software as a service is generally outside it, unless it is remote data processing that forms part of a covered product. Reassess before shipping an app or other downloadable software [S26].

### Encryption requirements
GDPR names encryption as an example measure, not a fixed technical standard [S1]. ENS may add specific requirements [S23].

Recommended baseline [A]:
- TLS 1.2 or later for all traffic, with TLS 1.3 preferred.
- Encryption at rest for databases, backups and stored photos.
- Managed secrets and keys, and no secrets in source code.
- Salted adaptive password hashing, or a reputable identity provider.
- Label codes that contain only a random tool identifier, with no personal data. Scanning a label must not grant access without authentication.
- No personal data in reminder links or logs. Links expire.

### Access control standards
Recommended baseline [A], supporting GDPR Arts. 25 and 32:
- **Roles:** member, volunteer, lending-point administrator and vendor support, each with least privilege.
- **Visibility:** members see availability, not who has a tool. They see only their own history.
- **Accounts:** individual volunteer accounts with no shared logins. Require multi-factor authentication for administrators and vendor staff.
- **Lifecycle:** remove access promptly when volunteers leave, and review it periodically.
- **Separation:** keep each customer's data separate. One installation per point [IC] helps, but shared hosting, backups and support access still need controls.
- **Support and logs:** support access is time-limited, authorised and logged. Logs cover loans, tool status, permissions, exports and deletions.
- **Resilience:** test backup restores, patch dependencies, limit login attempts and keep an offline procedure for lending and safety holds.

## 4. Reporting Obligations

### Regulatory reporting
- I identified no routine regulatory filing for the described service [A].
- Where a data protection officer is appointed, check the duty to notify the appointment to the authority [S2].
- Municipal usage reporting [IC] is a product or contract feature. Use aggregates, and suppress small counts that could identify someone [A].
- If a tool is dangerous or recalled, or causes an accident, an operator within product safety law may have notification duties. Settle responsibility under G1 [S15].
- ENS and public contracts may add security status or incident reporting [S23].

### Breach notification requirements
| Duty | Who | Deadline |
|---|---|---|
| Tell the controller about a personal data breach | Vendor as processor | Without undue delay (Art. 33(2)). Set a contract target of 24 hours or less [A]. |
| Notify the supervisory authority | Controller, unless the breach is unlikely to risk people's rights and freedoms | Without undue delay and, where feasible, within 72 hours of awareness. Explain any delay (Art. 33(1)). |
| Tell affected people | Controller, where high risk is likely, subject to Art. 34 exceptions | Without undue delay |
| Record every personal data breach | Controller | Includes breaches that are not notified (Art. 33(5)) |
| ENS, NIS2 or contract incident reporting | Depends on applicability | Check the instrument and contract |

Where the vendor is controller, the controller duties apply to it [S1]. EU proposals to simplify digital rules may include changes to breach reporting. Their status is **unverified**. This table reflects the GDPR text as I know it [S27].

### Record retention policies
The GDPR sets no general retention period for loan data. It requires storage limitation [S1]. **The operational periods below are proposals [A], not legal minimums.** Each controller must approve them after checking limitation periods, insurer terms, public records rules and association or cooperative duties.

| Record | Proposed rule [A] |
|---|---|
| Member account | While active. Close after membership ends or 24 months without activity, with notice, then block or delete as required. |
| Cancelled or unused reservations | 3 months |
| Completed loans with no incident | 12 months in active use, then block for any justified liability period, then delete or truly anonymise |
| Damage, loss or disputes | Until resolved, then block for the applicable limitation period |
| Injury or safety incidents, fault and clearance records | Restricted access. Legal and insurer review sets the period, including for minors and late-appearing injury [S11, S12]. |
| Reminder delivery logs | 90 days |
| Security logs | 12 months, adjusted for ENS or contract needs |
| Backups | Rolling 35 days. Reapply erasures and blocks after any restore. |
| End of customer contract | Return or delete as the controller instructs, subject to legal retention. Proposed export window: 30 days, checked against the Data Act [S1, S20]. |
| Vendor business and tax records | Check the six-year commercial bookkeeping period and the four-year general tax limitation period. Longer periods may apply [S28]. |

Anonymised tool history can support the product's metrics. Data that is only pseudonymised is still personal data.

## 5. Compliance Roadmap

**Priority:** P0 blocks the activity named; P1 is needed before launch or expansion; P2 can be triggered later.

**Timeline:** the canvas phases run about 25 weeks in sequence: discovery (3), pilot build (8), pilot (8) and second release (6) [IC]. No start date is given.

**Costs:** all are rough planning assumptions [A], with no quotes or sources. They cover external spend only and exclude tax and internal staff time.

| Requirement | Priority | Timeline | Cost Estimate |
|------------|----------|----------|--------------|
| Check the product liability date, Spanish transposition and vendor exposure | P0: release | Start now; check before 9 Dec 2026 | €500–1,500 |
| Liability and lending review: loan or hire, fees, terms, waiver, product safety (G1) | P0: pilot | Discovery, weeks 1–3 | €1,500–4,000 |
| Confirm insurance for lending point, volunteers and vendor | P0: pilot | Quotes in discovery; cover before first loan | €500–2,500 per year; obtain quotes |
| Safety holds, fault reporting route, condition and audit records; inspection rules | P0: pilot | Build, weeks 4–11 | No external spend assumed; development effort not estimated |
| Name vendor entity and pilot customer; map roles, data, lawful bases, DPIA screening and DPO need (G2) | P0: real data | Discovery | €500–1,500 |
| Processing agreement, sub-processor list, transfer check, privacy notice, record of processing | P0: real data | Drafts by week 6; final before real data | €1,000–2,500 |
| ENS applicability and category questions for municipal prospects (G3) | P0: municipal contract or pilot | Discovery | €0–1,000 |
| ENS gap work and declaration or certification, if triggered | P0 if triggered | Before the municipal service starts or as the tender requires; allow 3–9 months | €3,000–20,000+ |
| Security and access baseline, rights handling, retention with blocking, export and deletion | P0: real data | Build; test before pilot | €0–1,500; development effort not estimated |
| Breach and safety incident runbooks with named contacts | P0: pilot | Before pilot | €0–500 |
| Adult-only borrower rule and cookie or tracker check | P1 | Before pilot | €0–300 |
| Accessibility scoping and WCAG testing | P1; P0 if legally or contractually required | Design in build; test before pilot | €0–3,000 |
| Provider information, consumer terms, language, hosting and data-switching review | P1 | Before pilot; refresh before second release | €500–2,000 |
| Invoicing, tax, e-invoicing and VeriFactu check | P1: paid service | Before first invoice; check dates early | €200–800 |
| Review pilot incidents, retention, access and assumptions | P1: expansion | End of pilot, before more lending points | €0–1,000 |
| PCI DSS and payment review | P2: payments | Before payment design | €1,000–5,000 |
| SOC 2 or ISO/IEC 27001, if customers require it | P2 | After demonstrated demand; allow 6–18 months | €10,000–40,000+ |

**Budget effect [A]:** excluding ENS, payments and SOC 2 or ISO, the rows above total about **€4,700–22,100**, including one year of insurance. That is about **19–88%** of the assumed €25,000 pilot budget [IC]. The canvas does not show a compliance budget line. A municipal ENS requirement could push the total past the budget and extend the schedule. A non-municipal pilot would reduce this risk, but would not test the assumption that municipalities will pay.

**Questions to add to discovery interviews [A]:**
- Who owns, inspects and repairs the tools?
- What fees and deposits are charged?
- What insurance and written lending rules exist?
- Who may borrow, including minors?
- Who decides how member data is used?
- Does the municipality require ENS, accessibility evidence, EU data location or particular tender terms?

## 6. Risk Rating: Medium

This is a provisional judgement [A], not a measured score.
- **Lower-risk factors:** the described data is limited, and the first version has no payments, AI or intended sensitive data [IC].
- **Main risks:** liability for injury from lent tools is unresolved; fault reporting comes after the pilot; data protection roles are undecided; and municipal customers may require ENS and accessibility conformity.

Treat the risk as **High** if the pilot would start without clearing G1 or G2, if minors or high-risk tools are included without specific controls, or if a municipal contract proceeds without resolving G3. The Medium rating does not mean the pilot is cleared to start.

## 7. Sources, Applicability & Uncertainty

**Verification status for every row:** permission for web search was not granted, so **no source was retrieved or checked**. Links are recalled identifiers to help the reviewer and may be wrong. Dates identify the instrument as I recall it, not a confirmed current version. The reviewer should check consolidated text, amendments, transitional rules and guidance. No source is available for the cost estimates, lead times, product controls, contract targets or proposed retention periods; these are assumptions.

| Requirement / claim | Source (authority, title, date/version, link or precise citation) | Jurisdiction and applicability assumptions | Uncertain / unverified point and next check |
|---------------------|--------------------------------------------------------------------|------------------------------------------|---------------------------------------------|
| **S1:** Privacy principles, lawful basis, notice, rights, design, records, security, breaches, DPIA, DPO, transfers | EU, GDPR, Regulation (EU) 2016/679, 27 Apr 2016, Arts. 2–6, 9, 12–22, 25, 28, 30, 32–37, 44–49. [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | EU establishment; identifiable people | Check amendments, AEPD DPIA lists and guidance, and each controller's basis |
| **S2:** Age 14, blocking, DPO list and notification, ENS link | Spain, Organic Law 3/2018 (LOPDGDD), 5 Dec 2018, Arts. 7, 32, 34; first additional provision. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673) | Spain; ENS link depends on public-sector relationship | Check current text, any age reform and blocking design |
| **S3:** Controller, joint controller and processor roles | GDPR Arts. 4, 24, 26, 28; European Data Protection Board (EDPB) Guidelines 07/2020 on controller and processor, final version 2021 | Depends on actual decisions, not labels | Map each customer model and review contracts |
| **S4:** US transfers | European Commission EU–US Data Privacy Framework adequacy decision, C(2023) 4745, 10 Jul 2023; GDPR Arts. 44–49 | Only for transfers to or access from the US | Check litigation (including *Latombe*, T-553/23, and any appeal) and each provider's certification |
| **S5:** Cookies, commercial email, provider information | Spain, Law 34/2002 (LSSI), 11 Jul 2002, Arts. 10, 21, 22.2. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758). AEPD cookie guide, current version not identified | Information society services connected to economic activity | Check the current guide and the position of free and public services |
| **S6:** CCPA/CPRA | California Civil Code §1798.100 onward, including definition of "business" in §1798.140; CPRA amendments approved 2020 | California thresholds and activity | Check current inflation-adjusted thresholds before US entry |
| **S7:** Regional authorities | LOPDGDD Art. 57; relevant regional authority statutes (not individually identified) | Mainly regional public sector and related processing | Confirm authority once city and customer are known |
| **S8:** PCI DSS | PCI Security Standards Council, PCI DSS v4.0.1, 2024 | Card data or systems affecting its security; obligation usually arises through card scheme and acquirer contracts | Confirm current version and scope with the payment provider |
| **S9:** HIPAA and SOX | US: HIPAA, Pub. L. 104-191 (1996), and 45 CFR Parts 160 and 164; Sarbanes-Oxley Act, Pub. L. 107-204 (2002) | No relevant US role assumed | Revisit if business model or ownership changes |
| **S10:** AI Act | EU Regulation 2024/1689, 13 Jun 2024. [ELI](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) | No AI system in scope | Reassess new features and current application dates |
| **S11:** Software product liability, 9 Dec 2026, open-source exclusion, limitation | EU Directive 2024/2853, 23 Oct 2024; see Arts. 2, 4, 6–8, 16–17, 22. [ELI](https://eur-lex.europa.eu/eli/dir/2024/2853/oj) | Products placed on market or put into service after 9 Dec 2026; applies through national law | **High-priority check:** Spanish transposition, article references, treatment of service updates, free tier and limitation periods. Review the earlier regime for earlier releases. |
| **S12:** Loan, fee, fault liability, waiver limits, limitation | Spain, Civil Code, 1889, consolidated, Arts. 1102, 1255, 1740–1752, 1902, 1964, 1968. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763). Catalonia: Civil Code of Catalonia, including Art. 121-21 | Depends on loan structure and territory; regional civil law may differ | Lawyer to confirm governing law, fees, waiver and limitation periods |
| **S13:** Consumer terms and information | Spain, Royal Legislative Decree 1/2007, 16 Nov 2007, consolidated, including Arts. 60, 80–90 and product liability provisions. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555) | Depends on trader and consumer status | Check application to associations, cooperatives, municipalities and free service |
| **S14:** Public contract data clauses | Spain, Law 9/2017 on Public Sector Contracts, 8 Nov 2017, including Art. 122.2 and 25th additional provision. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2017-12902) | Public procurement | Review the actual tender, contract type and amendments |
| **S15:** Safety of lent products, notifications | EU General Product Safety Regulation 2023/988, 10 May 2023; applicable from 13 Dec 2024; see Arts. 2–3 and economic operator duties. [ELI](https://eur-lex.europa.eu/eli/reg/2023/988/oj) | Supply in commercial activity | Whether this lending is covered, and which party is which operator, is unresolved |
| **S16:** Volunteer protections and insurance | Spain, Law 45/2015 on Volunteering, 14 Oct 2015; relevant regional volunteering law not identified | Depends on organisation type, territory and whether people are legally volunteers | Check scope and the exact insurance provision |
| **S17:** Public-sector digital accessibility | Spain, Royal Decree 1112/2018, 7 Sep 2018, especially scope in Art. 2. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2018-12699); harmonised standard EN 301 549, current referenced version not checked | Public sector and certain related private services | Check coverage, exceptions, accessibility statement duties and required standard |
| **S18:** European Accessibility Act | EU Directive 2019/882, 17 Apr 2019 ([ELI](https://eur-lex.europa.eu/eli/dir/2019/882/oj)); Spain, Law 11/2023, 8 May 2023, Title I ([BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022)) | Covered consumer services; microenterprise test uses headcount and financial limits | Check free reservations, vendor size and implementing rules |
| **S19:** Hosting duties | EU Digital Services Act, Regulation 2022/2065, 19 Oct 2022, including Arts. 6, 11–18. [ELI](https://eur-lex.europa.eu/eli/reg/2022/2065/oj) | Depends on storing user-provided information as an intermediary service | Classify the service and check size exemptions for each duty |
| **S20:** Data switching and export | EU Data Act, Regulation 2023/2854, 13 Dec 2023, Chapter VI. [ELI](https://eur-lex.europa.eu/eli/reg/2023/2854/oj) | Data processing services; special cases may apply | Check classification, custom-service exceptions, notice and transition periods |
| **S21:** Catalan consumer and language rules | Catalonia, Law 22/2010 (Consumer Code) and Law 1/1998 on Language Policy, consolidated | Only if activity is within Catalonia's scope | No city chosen; check language duties then |
| **S22:** Invoicing and VeriFactu | Spain, Royal Decrees 1619/2012 (invoicing) and 1007/2023 (invoicing systems, [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2023-24840)); Law 25/2013 on public-sector e-invoicing; later postponements | Depends on vendor tax status, territory, software and customer; regional tax regimes may differ | Postponement instruments and dates were not verified. Tax adviser to check, including business-to-business e-invoicing. |
| **S23:** ENS scope, categories, conformity, audit, incidents | Spain, Royal Decree 311/2022, 3 May 2022, including Arts. 2, 31, 33, 38, 40–41 and annexes. [BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191); CCN-CERT guidance, specific guides not identified | Public sector and relevant private suppliers | Check article references, supplier scope, categorisation, route and incident channel with the customer |
| **S24:** Voluntary assurance routes | ISO/IEC 27001:2022; AICPA SOC 2 and Trust Services Criteria, current revision not checked | Customer or contract driven | These sources describe assurance routes. They do not prove that no other law requires one. |
| **S25:** NIS2 | EU Directive 2022/2555, 14 Dec 2022, Arts. 2–3, 21, 23. [ELI](https://eur-lex.europa.eu/eli/dir/2022/2555/oj) | Depends on sector, size and designation | Check Spanish transposition and service classification |
| **S26:** Cyber Resilience Act | EU Regulation 2024/2847, 23 Oct 2024; reporting duties from 11 Sep 2026, main duties from 11 Dec 2027. [ELI](https://eur-lex.europa.eu/eli/reg/2024/2847/oj) | Products with digital elements, including related remote processing | Check the web-only exclusion and reassess any distributed software, since reporting dates may already have passed |
| **S27:** Possible GDPR and digital-rule changes | European Commission Digital Omnibus proposals, late 2025; exact document references not verified | Proposals do not change law until adopted and applicable | Check legislative status before relying on Section 4 |
| **S28:** Business and tax records | Spain, Commercial Code Art. 30; General Tax Law 58/2003, Art. 66 onward | Depends on vendor's legal form and taxes | Accountant or lawyer to confirm periods, start dates, interruptions and regional rules |

**Missing evidence:**
- Vendor legal entity, pilot city and first customer type.
- Lending rules, tool categories, ownership, fees and deposits.
- Insurance policies and borrower eligibility.
- Data fields, hosting and email providers, and support locations.
- Whether the delivery is web-only.
- Municipal tender requirements.
- Interviews or design partner evidence. The canvas reports none [IC].

**Recommended order of review:** S11 first because of its date, then S12, S13 and S15 (liability), S1–S3 (data roles), and S23 (ENS). After those, check the remaining sources.

This draft and its provenance metadata do not establish compliance or human approval.
