# Legal Analysis: Tool Library

## Date: 2026-11-28
## Status: Draft — pending human legal review

---

## Reference
- **Idea Canvas:** [01-ideation/tool-library.md](../../01-ideation/tool-library.md)

**Verification notice: no external source in this draft was checked.** Permission for web search and page fetching was not granted. All 12 official pages requested failed to load for that reason.
- External citations come from the model's training knowledge. Its cutoff is June 2026, so later changes may be missing.
- Citations are there so a reviewer can look them up. Check each one against the official text before relying on it.
- No trademark, patent or competitor search was run.

**Evidence labels**
- **[Canvas]:** stated in the idea canvas. The canvas says its figures are assumptions, and it reports no design partners or client feedback. A canvas statement is therefore not evidence that something is true.
- **[S#]:** an unverified external source, listed in section 7.
- **[Assumption]:** this draft's own premise or estimate. Legal conclusions without another label are preliminary analysis for counsel to test.

**Working assumptions [Assumption]**
- The first launch is in Spain, in a city not yet chosen. The canvas gives a Spanish market and Spanish and Catalan as first languages.
- "We" means a Spain-based software supplier. The canvas names no legal entity.
- The association owns and lends the tools. The supplier never owns, holds, inspects or lends them.
- The UK and US are possible later markets only. The canvas plans neither.

**Gates**

| Gate | Blocking issue | What clears it |
|------|----------------|----------------|
| **B1: before real member data is entered** | Data protection roles are undecided, and there is no processing agreement or member privacy notice. | A written role allocation, a signed processor agreement, a notice, a list of subprocessors and basic security measures |
| **B2: before the first real loan through the app** | Responsibility for injury or damage is unallocated, and insurance is unknown. | A written allocation, the pilot association's insurer confirming cover, supplier cover bound or a documented decision by counsel, and handling of unsafe tools |
| **B3: before signing or charging a customer** | No contracting entity or terms are identified, and the canvas does not show who owns the code and design. | An entity, subscription or pilot terms, and written IP assignments. Assignments are best signed before work starts. |
| **B4: before a municipal contract (conditional)** | Public-sector security, accessibility and procurement requirements are unassessed. | A review of the tender or contract, and any required security conformity |

None of these gates blocks discovery interviews. The interviews still collect personal data, so give participants a short privacy notice.

## 1. Intellectual Property

### Patents, trademarks, copyrights applicable

**Trademarks**
- "Tool Library" appears to describe the service itself. It is likely to be refused or to give weak protection as a word mark for lending-management software, particularly in English-speaking markets [S1]. The result may differ for other languages or for a logo.
- **[Assumption]** Treat it as a working title. Choose a distinctive brand, then clear it before spending on a domain, labels or design.
- Search OEPM, EUIPO and TMview, plus UKIPO and the USPTO if you expand. Include company names and domains. Classes 9 and 42 are the likely starting points; counsel should confirm them and consider others.
- **myTurn:** the canvas names it as a competitor. Its trademark status was not checked. Don't imitate its name or branding.
- **Comparative claims:** the canvas says myTurn is priced and designed for large US libraries and is English first. Nothing supports this. Don't publish it, or any other comparison, until it is objective, checked, dated and not disparaging [S2].
- **Labels:** the canvas specifies a scannable label but no format. If you use QR codes, check the rights holder's current trademark and usage terms for the name "QR Code" and the applicable standard.

**Copyright, databases and open source**
- Source code, interface text and design assets can be protected by copyright. The general idea of reserving and lending tools is not protected by copyright [S3].
- Tool photos belong initially to whoever has rights in them, which is not automatically the supplier or the association. The terms need a licence for hosting and display. Don't copy manufacturer or retailer images without permission. Tell users to keep people and house interiors out of photos.
- An association may hold rights in its catalogue, including a possible EU database right if the legal test is met [S4]. **[Assumption]** The contract should leave catalogue data with the customer, license it to the supplier only to run the service, and provide for export.
- Keep an inventory of dependencies, fonts and icons with their licences. Review copyleft terms before use, including network-use terms such as AGPL.

### Freedom to operate analysis
- **No freedom-to-operate conclusion can be given.** No patent search or claim analysis was done.
- Computer programs "as such" are excluded from European and Spanish patentability. Inventions implemented in software that have a technical character can still be patented [S5]. US eligibility follows a different test [S6]. None of this shows that the product infringes nothing.
- **[Assumption]** Catalogue, reservation and label-scanning functions are common practice, so the patent risk looks manageable for a Spain pilot. Counsel should decide whether to search, and should do so before any US launch.
- Build independently. Don't copy competitors' code, text, screens or catalogue data. Check a competitor's terms before using an account for research.

### IP creation/ownership
- **[Canvas]** The team is a part-time product owner, one developer and a designer for two weeks. Their employment or contractor status is not stated.
- Spanish law has a specific rule giving the employer exploitation rights in software that employees create as part of their duties or on instruction [S7]. Don't assume it covers contractors, founders working before incorporation, or design work.
- Get written assignments or licences to the contracting entity. Cover code, design, text and brand assets, and state the rights, territory, duration and permitted uses. Include earlier work and third-party components. Moral rights need separate treatment because they may not be assignable [S7].
- **[Canvas]** Claude drafted the idea canvas for Ubay Gonzalez. If AI tools also produce code or design, protection of purely machine-generated material is uncertain and varies by jurisdiction. Record human contributions, check the tool provider's terms and review output for third-party material.
- For a UK or US contractor, don't assume that payment transfers ownership. Use a signed written assignment [S8].

## 2. Regulatory Requirements

### Industry-specific regulations

**Data protection (EU and Spain) [S9–S11]**

**[Canvas]** The product has reservations, reminders, fault reports, a history for each member, and volunteer access. The controller question is open.

The proposed answer to "the association or us?" follows. It depends on who actually decides why and how data is processed, not only on the contract wording.

| Processing | Likely role |
|------------|-------------|
| Member accounts, reservations, loans and history for a lending point | The association, cooperative or municipality is controller. The supplier is processor. |
| The supplier's own customer billing, sales contacts and website | The supplier is controller. |
| Any supplier reuse of member data, such as its own analytics, benchmarking or marketing | The supplier is likely a controller or joint controller for that use. It needs its own lawful basis and a compatibility assessment. **[Assumption]** Leave this out of version one. |

- **Processor duties:** an Article 28 agreement, documented instructions, confidentiality, security, authorisation of subprocessors, help with data subject requests and breaches, and deletion or return of data.
- **Lawful basis:** each controller chooses it. Performance of a contract or legitimate interests are likely candidates for loan administration. A municipality may rely on a public task. Don't bundle everything into one consent checkbox.
- **Data minimisation:** start with name, one contact channel, membership status and loan records. Don't collect ID numbers or ID copies, date of birth, home address or health data unless a documented need exists.
- **Member history:** notes about late returns or damage can harm a member. Use structured, factual fields, restrict who sees them, set retention periods and provide a way to correct them. Don't share them between lending points. Don't ban members automatically without first assessing Article 22 and fairness.
- **Retention:** define periods for loan history, inactive accounts, logs and backups. Allow for the time needed to handle injury or damage claims.
- **Access:** give volunteers individual accounts with least-privilege roles, separate each customer's data, and remove access when volunteers leave.
- **Impact assessment and DPO:** screen and record whether an impact assessment (DPIA) is needed. The described pilot does not obviously require one. A public-authority controller generally needs a data protection officer (DPO). Others need one if the GDPR or Spanish criteria apply.
- **Records:** keep records of processing. Don't rely on the exemption for organisations under 250 people, because it is unlikely to cover regular processing.
- **Transfers:** check where hosting, email, backup and support providers process or access data. Transfers outside the EEA need a valid mechanism.

**Minors**
- Spain generally sets 14 as the age for a child's own data protection consent [S10]. That does not give a child capacity to borrow tools, or make it safe.
- **[Assumption]** Limit pilot accounts and borrowing to adults aged 18 or over, using a proportionate declaration or the association's membership check. Any access for minors needs a separate review.

**Website, email and cookies [S12]**
- Publish the supplier's identity and contact details.
- Collection and return reminders are service messages if they contain no promotion. They still need data protection compliance. Marketing messages need consent or a valid statutory exception.
- Cookies or similar storage that are strictly necessary for a requested service can be exempt from consent. Analytics and other optional tracking need separate assessment. **[Assumption]** Launch without optional tracking.

**Tool safety and the loan itself**
- A free loan is generally a *comodato* under the Spanish Civil Code. A lender who knows of defects and does not warn the borrower can be liable for the resulting harm [S13].
- A charge tied to borrowing may change how the arrangement is classified. The canvas says associations handle membership fees and deposits, but it does not describe their terms.
- **A fault report may create evidence that the lender knew of a defect.** **[Assumption]** A safety report should immediately block new check-outs. It should warn people with existing reservations and stay blocked until an authorised person records why the tool was released. Keep an audit trail. An unread report inbox is a hazard.
- **[Canvas]** Section 4 includes fault reports, but section 10 puts them, with reminders and the overdue list, in the second release. The pilot therefore has no stated in-app route for members to report faults. **Move safety reporting and blocking into the pilot build**, or require and record an equivalent manual process.
- **General Product Safety Regulation:** it can reach products supplied free of charge in the course of a commercial activity, including used products [S14]. Whether volunteer, municipal or cooperative lending counts is unresolved. Check recall handling and the lending point's duties.
- The app should not describe a tool as "safe", "inspected" or "certified" just because it is available.
- Ladders and cutting tools carry obvious injury risk. Each lending point needs rules on inspection, instructions, protective equipment, excluded tools and withdrawal from use. Workplace equipment and occupational safety rules may apply if staff or business users handle the tools. This needs a separate check, including any volunteer-specific rules.

**Software-specific EU rules**

| Rule | Preliminary position |
|------|----------------------|
| Revised Product Liability Directive [S15] | It expressly treats software as a product. See section 4. |
| European Accessibility Act and Spain's Law 11/2023 [S16] | Possibly applies if reservations count as a consumer e-commerce service, which is unclear for free loans. It has applied generally since 28 June 2025. Microenterprises providing services are exempt (fewer than 10 people, and turnover or balance sheet of no more than €2 million). Customers' own duties need separate assessment. |
| Public-sector web and app accessibility [S17] | Relevant to a municipal service and likely to be passed to the supplier by contract. **[Assumption]** Design to WCAG 2.1 AA from the start, check the current version of EN 301 549, and don't claim conformity without testing. |
| Data Act, switching between data processing services [S18] | Likely relevant to hosted software sold in the EU, and applicable since 12 September 2025. Check the terms on switching, notice, export, deletion and charges, and any exception. Don't assume that being small or offering a free tier exempts you. |
| Cyber Resilience Act [S19] | A web app used only in a browser may fall outside it. A downloadable app, or other distributed software with required remote processing, could bring it within scope. Reporting duties date from 11 September 2026 and most others from 11 December 2027. Decide before choosing how to distribute the product. |
| Digital Services Act [S20] | Hosting users' photos and fault text may make this a hosting service. Check the notice-and-action, contact, terms and statement-of-reasons duties. Small size does not remove all of them. Expected practical risk is low for a closed lending point. |
| AI Act | The canvas describes no AI feature in the product. Reassess if one is added. |

### Licensing requirements
- No licence specific to supplying this software has been identified. This is not a verified finding that none is required.
- Check municipal, premises, activity and insurance requirements for each physical lending point. They depend on the city and the operator.
- Payments are outside version one **[Canvas]**. Before adding deposits or late fees, review payment-services regulation, whether the supplier ever controls funds, consumer terms, penalty fairness, refunds and tax [S21]. Using a licensed payment provider may reduce the burden but does not settle these questions.
- **Municipal sales (B4):**
  - Spain's National Security Scheme (ENS) can apply to private suppliers' systems used to serve public bodies. The category required and the evidence of conformity must be determined [S22].
  - Public procurement rules apply even at the assumed €40 a month. A low value does not guarantee a direct award, and splitting contracts to stay under thresholds is restricted [S23].
  - Expect processor terms, accessibility and language clauses, and electronic invoicing requirements.
- Tax, including VAT on subscriptions, is outside this analysis. Get tax advice.

### Geographic considerations

**Spain and Catalonia**
- The city is undecided **[Canvas]**.
- In Catalonia, check consumer-language rights, the Catalan Consumer Code and any relevant provisions of the Catalan Civil Code. These may change the analysis based on the Spanish Civil Code [S24].
- **[Assumption]** Provide terms, notices and safety text in Spanish and Catalan there, with equivalent meaning.

**Rest of the EU**
- The GDPR applies broadly, but children's age rules, contracts, tort, consumer protection and the transposition of directives need checks in each country.

**UK, only if you expand [S25]**
- **Data:** the UK GDPR and Data Protection Act 2018, as amended by the Data (Use and Access) Act 2025. Check which amendments are in force, along with PECR, the data protection fee, transfers and whether you need a UK representative.
- **Children:** assess the Age Appropriate Design Code if children are likely to use the service.
- **Liability:** consumer law and the Unfair Contract Terms Act 1977 limit exclusions. Liability for death or personal injury caused by negligence cannot be excluded where those provisions apply.
- **Other:** EU product liability changes don't automatically apply in Great Britain, and Northern Ireland needs a separate check. Review accessibility under the Equality Act 2010 (Northern Ireland has separate law) and public-sector rules.

**US, only if you expand [S26]**
- **Privacy:** review state privacy and breach-notification laws. California's CCPA has applicability thresholds and generally targets for-profit businesses. COPPA concerns online data from children under 13. Check CAN-SPAM for email and separate rules for any text messages.
- **Liability:** waivers and negligence rules vary by state. The federal Volunteer Protection Act gives qualifying individual volunteers limited protection. It does not protect the organisation in the same way, or a commercial software supplier.
- **Other:** assess accessibility under the ADA and any government-customer requirements.

## 3. Contractual Considerations

The first open question is who is liable for an injury and whether the app must record a signed waiver.

**Preliminary answer:**
- Liability depends on fault, defect, roles and local law. No single party is always liable.
- No general requirement for the app to hold a signed waiver has been identified. This is unverified, and an insurer, city or customer may require a signature.
- **Don't rely on a waiver to remove liability for personal injury.** EU, Spanish and UK rules restrict such exclusions, especially against consumers, and US treatment varies by state [S15, S25–S27].
- **[Assumption]** Record a versioned acknowledgement of loan rules and safety information: user, tool or loan, time, text version and language. Record condition at check-out and check-in, and support attaching a signed document if one is required.
- An acknowledgement is evidence of what was shown and accepted. It is not proof of safety or a release from liability.

### Terms of service requirements

Use three separate documents or layers.

**1. Supplier–customer subscription or pilot agreement**
- Scope, roles and an express statement that the customer owns the physical lending operation.
- Customer duties for inspection, maintenance, warnings, membership, volunteers and insurance.
- Free limit of 100 tools, fees, renewal, price changes and what happens above the limit. The 100-tool tier and assumed €40 monthly fee come from the **[Canvas]**.
- IP, data licence, acceptable use, support, suspension, termination, export and deletion.
- Warranties, liability limits, indemnities, governing law and disputes.
- The tiers need reconciling. **[Canvas]** The free tier covers volunteer-run points up to 100 tools, while the revenue streams also list cooperatives as subscribers.

**Associations may legally be consumers.** Spanish consumer law can cover non-profit legal entities and unincorporated groups acting outside a business activity [S27]. Don't assume these contracts are business-to-business. Unfair-term, information and any withdrawal rules may apply, including to liability caps.

**2. Member terms for using the app**
- Eligibility, accounts, reservations, acceptable use, user content and how to report problems.
- A clear statement of who provides the app and who lends the tool. The statement must match how the service actually works.
- An in-app warning that fault reports are not an emergency channel.

**3. Lending point–member loan rules, owned by the lending point**
- Condition, instructions, permitted use, return, loss, damage, existing fees or deposits, complaints and safety.
- Templates supplied by the software company need local legal review. Say who is responsible for adapting them.

Don't use blanket "use at your own risk" wording, or hold a consumer responsible for all loss regardless of fault.

### Privacy policy needs
- A layered Article 13 notice for members, under the controller's name. It should cover purposes, legal bases, recipients, transfers, retention, rights, complaints to the AEPD or other competent authority, whether data is required, and any automated decisions. Add Article 14 information where data comes from someone else, such as an imported member list.
- A separate supplier notice for its website, customers, sales and interviewees.
- A cookie and storage notice that matches what is actually used.
- A check before importing notebook or spreadsheet records: delete data that is unnecessary or stale, especially informal comments about members.

### SLA obligations
- No general statutory uptime percentage has been identified. Statutory, consumer or tender obligations may still apply.
- **[Assumption]** For the pilot and free tier, promise no numerical availability. Describe support, maintenance, backups and incident contacts accurately. A "no SLA" clause does not remove mandatory duties.
- Require a manual fallback for check-out, check-in and the list of unsafe tools during outages.
- Don't promise that reminders will arrive or that double booking is impossible. The canvas makes both value claims, so test them and word them carefully.
- Paid municipal contracts may require service levels, recovery targets and penalties. Price these before accepting them.

### Third-party agreements

| Agreement | Key points |
|-----------|------------|
| Hosting, database, email, backup and monitoring | Processor or subprocessor terms where personal data is involved, location, transfers, security, breach notice and deletion |
| Customer data processing agreement | Article 28 terms, a subprocessor list and objection process, and audit support |
| Developer, designer and product owner | IP, confidentiality and data handling |
| Design partner or pilot association | Pilot scope, safety duties, insurance, data, feedback rights, publicity consent and exit |
| Insurers | Written confirmation covering lent tools, volunteers, members and third-party injury. The supplier separately covers software and cyber risk. |

## 4. Liability Assessment

| Scenario | Possible responsible parties | Preliminary risk | Mitigation |
|----------|------------------------------|------------------|------------|
| A defective or badly maintained tool injures someone | Lender or operator, manufacturer or others in the supply chain, and possibly a person who altered the tool | High severity. Likelihood unknown. | Inspection rules, warnings, withdrawal from use and insurance |
| A software error shows a faulty tool as available | Supplier and lending point | High | Safety blocking, a safe default state, tests and an audit trail |
| A report is lost or nobody acts on it | Supplier, lending point or both | High | Confirmed receipt, a visible queue, a named person responsible and a fallback contact |
| Member data is exposed or reaches another customer | Controller, processor or both | Medium to High | Access control, customer separation and an incident plan |
| Double booking or a missed reminder | Mainly contractual; depends on the promises made | Low to Medium | Accurate claims, tests and a manual fallback |
| A wrong history leads to a member being excluded or charged | Controller or lender, possibly supplier | Medium | Corrections, human review and an appeal route |

These ratings are **[Assumption]**. The canvas has no incident data.

### Product liability exposure

**Current EU and Spanish regime**
- Spain's consumer law implements the earlier product liability regime. It is separate from general contract and negligence liability [S27, S28].

**Revised Directive (EU) 2024/2853 [S15]**
- **The transposition deadline is 9 December 2026, 11 days after this draft's date.**
- The new regime applies to products placed on the market or put into service **after** that date. The older regime remains relevant to earlier products.
- It covers software, including software supplied as a service.
- It provides no-fault liability for defective products, subject to its conditions and defences. Recoverable harm to natural persons includes death, personal injury and certain property or data loss. Property and data used professionally are subject to exclusions.
- Liability to an injured person cannot be excluded or limited by contract. A cap in the supplier–customer agreement may allocate risk between those parties, subject to other law, but cannot defeat the injured person's claim.
- Free and open-source software developed or supplied outside a commercial activity is excluded. **[Assumption]** Don't expect that to cover a free tier in a commercial service.
- **[Canvas]** Discovery takes 3 weeks and the pilot build 8 weeks. **[Assumption]** Starting now, with no gaps, the pilot would begin in about 11 weeks, in mid-February 2027. **Plan on the new regime applying**, subject to national implementation. Spain's transposition status on this date is unverified.
- Later substantial changes or software updates may affect the analysis. Keep release, test and incident records.

**General liability**
- Spanish Civil Code rules on contract and negligence can apply separately, including rules on responsibility for other people in defined circumstances. Liability for deliberate wrongdoing cannot be waived in advance [S28].
- Volunteer status alone should not be treated as immunity. Check the applicable volunteering law and the organisation's duty to insure volunteers [S29].

### Data breach liability
- A controller generally must notify the supervisory authority within 72 hours of becoming aware of a breach, unless the breach is unlikely to create a risk to people. High-risk breaches may also require telling those affected. A processor must tell the controller without undue delay [S9].
- **[Assumption]** The agreement should set a fixed outer limit for processor notice, such as 24 to 48 hours, only if you can meet it.
- Affected people can claim compensation. GDPR fine ceilings reach €10 million or 2% of worldwide annual turnover, or €20 million or 4%, depending on the infringement; for undertakings the higher amount applies [S9]. These are maximums, not estimates for this product. Spanish public bodies have a distinct enforcement regime [S10].
- Before the pilot, have encryption in transit, secure authentication, role-based access, customer separation, tested backups, dependency updates and a one-page incident runbook.

### Professional liability
- No profession-specific regime has been identified for supplying this software.
- Negligent configuration, data import, support or safety-template advice could still lead to claims. Don't present templates as legal advice or safety certification.
- Ask a broker about technology errors and omissions, cyber, general and product liability cover. Confirm in writing whether **bodily injury connected to software**, the revised product liability regime, volunteers and expansion territories are excluded. A technology policy should not be assumed to cover injury.

## 5. Recommendations

### Must-have legal protections

**Before design is frozen or building starts**
1. Sign IP assignments, or confirm the employment terms cover the work.
2. Decide the supplier's role and keep it clear of physical lending, inspection and control of funds. Wording alone won't protect the supplier if its actual conduct differs.
3. Move fault reporting and safety blocking into the pilot. Add versioned acknowledgements and condition records.
4. Set data fields, roles, retention, export and deletion requirements.
5. Choose a distinctive working brand and run an initial clearance search.

**Before the pilot (B1–B3)**

6. Complete the processing agreement, privacy notices, records, impact assessment screening, subprocessor review and incident runbook.
7. Sign the pilot agreement. Have member terms and loan rules reviewed in the pilot city's required languages.
8. Obtain the association's insurance confirmation and the broker's advice. Bind appropriate supplier cover, or record counsel's reasons for not doing so.
9. Get counsel's short opinion on injury liability, the revised product liability regime, product safety rules and local loan law.
10. Test that a blocked tool cannot be reserved or checked out, including through existing reservations and manual fallback.

**Before wider release or municipal sales**

11. Assess accessibility and Data Act duties before selling the hosted service. Don't defer an obligation that already applies to the pilot.
12. For municipalities, review ENS, procurement, DPO and accessibility requirements before quoting a price.
13. Before payments, another country, a native app, access for minors or an AI feature, repeat the relevant review.

**Add these questions to discovery**
- What is each lending point's legal form?
- Who owns the tools?
- What fees or deposits does it charge, and for what?
- What insurance does it hold?
- Who inspects tools?
- Do minors borrow?
- Which city and languages apply?
- What would a municipal buyer require?

### Recommended legal structure
- **[Assumption]** Consider a Spanish limited company (*sociedad limitada*, SL) as the contracting and IP-owning entity, in place before signing the pilot agreement. The alternative of trading as a self-employed individual generally exposes personal assets [S28, S30].
- An SL does not replace insurance. It does not necessarily protect a person from liability for their own wrongful acts, from director liability or from guarantees they give.
- Get tax and social security advice. Check minimum capital and the conditions attached to low-capital companies.
- If there is more than one founder, add a founders' agreement.

### Estimated legal costs

These are **[Assumption] planning ranges for Spain, not quotes or researched market prices**. They exclude VAT, tax advice and litigation. Check the official fee separately.

**Pilot stage**

| Item | Estimate (€) |
|------|--------------|
| Pilot agreement, member terms, loan rules, privacy notices, processing agreement and screening | 2,000–5,000 |
| Liability, product safety and local-law opinion | 1,000–2,500 |
| IP assignments and licence check | 300–1,000 |
| Company formation | 500–1,500 |
| Brand clearance and one filing. This assumes an online EUIPO application in one class, with a recalled official fee of €850 [S1]. Each added class costs extra. | 1,150–2,350 |
| **Legal and setup subtotal** | **4,950–12,350** |
| First-year supplier insurance (broker quote needed) | 500–2,500 |
| **Total including insurance** | **5,450–14,850** |

- **[Canvas]** The budget to the end of the pilot is an assumed €25,000, with no stated legal or insurance allowance.
- The total is about **22–59% of that budget**. Add a legal line or reassess the budget.
- Deferring the trademark filing may save money, but it leaves brand risk. Keep an initial search. Translation is not separately priced and may add cost.

**Later, conditional costs**

| Item | Estimate (€) |
|------|--------------|
| Municipal contract and procurement review | 1,500–5,000 |
| ENS gap work and conformity (very uncertain; remediation may cost more) | 3,000–15,000+ |
| Accessibility audit, excluding fixes | 1,500–5,000 |
| Payments review | 2,000–6,000 |
| UK launch review | 2,000–6,000 |
| US launch review, limited to selected states | 5,000–20,000+ |

At the assumed €40 a month, one paying lending point brings in €480 a year. Compare municipal compliance costs with expected contracts before committing to that segment.

## 6. Risk Rating: High

This is a preliminary rating of the proposal **as it stands**, not a finding that it is unlawful.

**Why High**
- Lent tools can cause serious injury.
- Liability and insurance are unresolved.
- Safety fault reporting is not in the pilot build milestone.
- The revised EU product liability regime is likely to apply by the time of launch.
- Data roles, the contracting entity and IP ownership are not settled.
- No external source has been verified.

**Why not Critical:** the issues appear manageable for a one-site pilot with no payments, and no ban on the concept has been identified. That absence has not been verified by research.

**Could fall to Medium** for the Spain pilot if B1–B3 are cleared, safety blocking is tested, insurance is confirmed and counsel verifies the key points. This would not cover municipal sales or UK or US expansion. Injury would remain a severe possible outcome.

## 7. Sources, Applicability & Uncertainty

**None of the sources below was verified in this session.** No page was successfully opened. Links and citations are lookup pointers from model knowledge and have not been tested. Dates are those of adoption or application as recalled, not confirmed current consolidations. Check the latest consolidated text, including any amendments after June 2026. This includes any EU "digital omnibus" changes to data, cookie, cyber or Data Act rules, whose status on this date is unknown to this draft.

| Claim / recommendation | Source (authority, title, date/version, link or precise citation) | Jurisdiction and applicability assumptions | Uncertain / unverified point and next check |
|------------------------|--------------------------------------------------------------------|------------------------------------------|---------------------------------------------|
| **S1.** Descriptive marks; filing and fee | EU, Regulation (EU) 2017/1001, 14 June 2017, arts 7(1)(b)–(c) and Annex I, https://eur-lex.europa.eu/eli/reg/2017/1001/oj. Spain, Ley 17/2001 de Marcas, 7 Dec 2001, art. 5. | EU and Spain. Assumes a word mark for lending software. | Registrability and current fee. Search the registers, check the EUIPO fee schedule and get counsel's view. UK and US need separate checks. |
| **S2.** Limits on comparative claims | EU, Directive 2006/114/EC, 12 Dec 2006, art. 4. Spain, Ley 34/1988 General de Publicidad and Ley 3/1991 de Competencia Desleal (incl. art. 10). | EU and Spain, for published comparisons. | Whether each claim is accurate. Keep dated evidence. UK and US rules not analysed. |
| **S3.** Copyright protects expression, not ideas | EU, Directive 2009/24/EC, 23 Apr 2009, art. 1. Spain, Real Decreto Legislativo (RDL) 1/1996, 12 Apr 1996, arts 10 and 96. | EU and Spain. | Depends on the originality of each work. |
| **S4.** Possible database right | EU, Directive 96/9/EC, 11 Mar 1996, art. 7. Spain, RDL 1/1996, art. 133 onwards. | Requires substantial qualifying investment. | A small catalogue may not qualify. |
| **S5.** Software patent exclusion "as such" | European Patent Convention, art. 52(2)–(3). Spain, Ley 24/2015 de Patentes, 24 Jul 2015, art. 4. | European and Spanish patents. | Not a freedom-to-operate result. Decide on a professional search. |
| **S6.** US patent eligibility | US Supreme Court, *Alice Corp. v. CLS Bank International*, 573 U.S. 208 (2014). | US, expansion only. | Later case law and relevant patents not checked. |
| **S7.** Employee software, transfers and moral rights | Spain, RDL 1/1996, arts 14, 43, 51 and 97(4), https://www.boe.es/buscar/act.php?id=BOE-A-1996-8930 | Depends on the working relationship and type of work. | Review the actual contracts. |
| **S8.** Contractor assignments | UK, Copyright, Designs and Patents Act 1988, ss. 11 and 90(3). US, 17 U.S.C. §§ 101, 201, 204(a). | UK or US law governing the work. | Governing law and individual facts. |
| **S9.** Roles, lawful basis, notices, processors, records, security, breaches, DPIA, DPO, transfers, rights, compensation, fines | EU, Regulation (EU) 2016/679, 27 Apr 2016, arts 3–6, 8, 13–14, 22, 26–28, 30, 32–35, 37, 44–49, 82–83, https://eur-lex.europa.eu/eli/reg/2016/679/oj | EU. Assumes the roles in section 2. | Map actual data flows. Check AEPD guidance and DPIA lists, and the current validity of any transfer mechanism. |
| **S10.** Age 14, DPO cases, public-body enforcement | Spain, Ley Orgánica (LO) 3/2018, 5 Dec 2018, arts 7, 34, 77, https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673 | Spain. The age rule concerns data consent only. | Check current text, including proposals to change the age. Borrowing capacity is a separate question. |
| **S11.** Controller and processor allocation depends on actual decisions | European Data Protection Board, Guidelines 07/2020 on controller and processor, version 2.0, 7 Jul 2021. | EU. | Counsel to apply to each customer type. |
| **S12.** Provider information, marketing, cookies | Spain, Ley 34/2002 (LSSI-CE), 11 Jul 2002, arts 10, 21, 22.2, https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758 | Spain-based online service within the law's scope, including a possible free tier with commercial purpose. | Check current AEPD cookie guidance and classify actual storage and messages. |
| **S13.** Free loan; lender's liability for known defects | Spain, Código Civil, 1889, arts 1740–1752, especially 1752, https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763 | Gratuitous loan under common civil law. | Effect of fees, membership dues, municipal operation and regional law. Treating a report as knowledge is this draft's inference. |
| **S14.** Product safety for supply free of charge or used goods | EU, Regulation (EU) 2023/988, 10 May 2023, applying from 13 Dec 2024, arts 2–3 and operator duties, https://eur-lex.europa.eu/eli/reg/2023/988/oj | EU consumer products, supply in a commercial activity. | Status of non-profit or public lending, and each party's role. Online marketplace status also unassessed. |
| **S15.** Software as a product, timing, harm, no contractual exclusion | EU, Directive (EU) 2024/2853, 23 Oct 2024, including arts 2, 4, 6, 7, 8, 11, 15, 22, https://eur-lex.europa.eu/eli/dir/2024/2853/oj | EU. Products placed on the market or put into service after 9 Dec 2026. | **Priority check:** exact article text, Spain's implementation, and how it applies to this hosted app. |
| **S16.** Accessibility of consumer e-commerce services | EU, Directive (EU) 2019/882, 17 Apr 2019, arts 2–4. Spain, Ley 11/2023, 8 May 2023, https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022 | EU and Spain, consumer services in scope. | Whether free reservations are in scope, the supplier's size, transition rules and customer duties. |
| **S17.** Public-sector accessibility | EU, Directive (EU) 2016/2102. Spain, Real Decreto 1112/2018, 7 Sep 2018. | Public bodies and other covered entities. | Contract wording and current harmonised standard. |
| **S18.** Switching between data processing services | EU, Regulation (EU) 2023/2854, arts 23–31 and 50, applying from 12 Sep 2025, https://eur-lex.europa.eu/eli/reg/2023/2854/oj | Assumes the service meets the "data processing service" definition. | Scope, exceptions, charge phase-out and later amendments. |
| **S19.** Cyber Resilience Act scope and dates | EU, Regulation (EU) 2024/2847, 23 Oct 2024, arts 2–3, 14, 71, https://eur-lex.europa.eu/eli/reg/2024/2847/oj | Products with digital elements, including certain remote processing. | Check architecture and distribution against current Commission guidance. |
| **S20.** Hosting duties | EU, Regulation (EU) 2022/2065, 19 Oct 2022, including arts 3, 6, 11–18. | Applies if user content is hosted for users. | Classification and duty-by-duty scope. |
| **S21.** Payment services | EU, Directive (EU) 2015/2366. Spain, Real Decreto-ley 19/2018. | Future payments only. | Flow of funds and any replacement legislation. |
| **S22.** ENS for public-sector suppliers | Spain, Real Decreto 311/2022, 3 May 2022, including art. 2, https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191. LO 3/2018, additional provision 1. | Systems supplied to Spanish public bodies. | System category, tender terms and conformity route. |
| **S23.** Public procurement and e-invoicing | Spain, Ley 9/2017 de Contratos del Sector Público, 8 Nov 2017, including arts 99 and 118. Ley 25/2013 on electronic invoicing. | Municipal purchases. | Procedure, current thresholds and invoicing exemptions. |
| **S24.** Catalan consumer, language and civil law | Catalonia, Ley 22/2010, Código de consumo, 20 Jul 2010 (including language provisions). Ley 1/1998 de política lingüística. Civil Code of Catalonia, Book Six (Ley 3/2017). | Only if the city or contract brings Catalan law into play. | Exact articles, and whether Book Six or the Spanish Civil Code governs these loans. Not determined. |
| **S25.** UK data, marketing, liability and accessibility | UK: UK GDPR; Data Protection Act 2018; Data (Use and Access) Act 2025; PECR 2003 (SI 2003/2426); Consumer Rights Act 2015, Part 2 incl. s. 65; Unfair Contract Terms Act 1977 s. 2; Consumer Protection Act 1987, Part I; Equality Act 2010; Data Protection (Charges and Information) Regulations 2018; SI 2018/952 (public-sector accessibility); ICO Age Appropriate Design Code. | UK expansion only. Application differs between England and Wales, Scotland and Northern Ireland. | Commencement, territorial scope and current guidance. UK local review. |
| **S26.** US privacy, email, children, volunteers, accessibility | US: Cal. Civ. Code § 1798.100 onwards (incl. § 1798.140); COPPA, 15 U.S.C. §§ 6501–6506 and 16 C.F.R. Part 312; CAN-SPAM, 15 U.S.C. § 7701 onwards; Volunteer Protection Act, 42 U.S.C. §§ 14501–14505; ADA, 42 U.S.C. § 12101 onwards. State waiver and breach laws: **no specific source cited**. | US expansion only. | States not chosen. Thresholds and text-message rules not analysed. State-by-state review. |
| **S27.** Non-profits as consumers, unfair exclusions, consumer product liability | Spain, RDL 1/2007, 16 Nov 2007, arts 3, 80–91, 128–149 (incl. 130), https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555. EU, Directive 93/13/EEC, Annex point 1(a). Directive 85/374/EEC, art. 12. | Spain and EU. Depends on consumer status and type of claim. | **Priority check:** consumer status of each association, and how the new directive is transposed. |
| **S28.** Contract and negligence liability, deliberate wrongdoing, personal assets | Spain, Código Civil, arts 1101–1104, 1255, 1902–1903, 1911 (link as S13). | Spain, subject to regional and special laws. | Application to volunteers and the supplier depends on facts. |
| **S29.** Volunteering duties and insurance | Spain, Ley 45/2015 de Voluntariado, 14 Oct 2015. Applicable regional law: **not identified**. | Depends on whether the organisation and volunteers fall within the statute. | Scope, insurance duty and the pilot region's law. |
| **S30.** Limited company liability and capital | Spain, RDL 1/2010 (Ley de Sociedades de Capital), arts 1 and 4, as amended by Ley 18/2022. | Spain-based supplier. | Current capital conditions, formation cost, director liability and tax. |
| Safety blocking, 18+ pilot, data minimisation, manual fallback, move fault reports into the pilot | No external source. Design recommendations from this draft, based on canvas §§4 and 10. | Pilot. | Test in discovery and with counsel and the insurer. These are not stated legal mandates unless law, contract or insurer requires them. |
| Cost ranges, schedule projection and risk ratings | **No verifiable source available.** Draft assumptions; budget and timeline inputs from canvas §§5, 10 and 11. The €850 fee is covered by S1. | Spain, small supplier, one-site pilot. | Get at least two legal quotes and a broker quote. Revisit after discovery. |

**What to check first:**
1. Product liability: S15, Spain's transposition and S27.
2. Liability under the loan itself and product safety: S13, S14, S24, S28 and S29.
3. Insurance policy wording.
4. Data roles: S9–S11.
5. Before any municipal offer: S22 and S23.

**Evidence still needed:** the pilot city, the legal form and loan terms of each lending point, who owns the tools, fees and deposits, insurance policies, data flows and vendors, hosting and app architecture, team contracts, the intended brand, the supplier entity and any tender documents.

This draft and its provenance metadata do not establish legal truth or human approval. It needs review by qualified counsel for the relevant jurisdictions.
