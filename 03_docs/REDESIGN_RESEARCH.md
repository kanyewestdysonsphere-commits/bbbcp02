# Redesign research — 2026-11-06

Short. Each finding ends in the decision it caused. Sources at the end of each block.
Confidence: most access-to-justice data is from US/Canada surveys; Moldova/Romania user data was not found and must come from the consultant's own clients.

## 1. Why people with little money do not ask for help

- Cost is the first reason people do not seek legal help (46 % of low-income Americans who skipped help named cost; 77 % in a Saskatchewan survey). The next reasons: they do not know the problem is legal, do not know where to go, or fear the process.
- Many people handle the problem alone because they think they should.
- 67 % of legal consumers still want to be able to talk to a human.

**Decisions**
- The first answer is free, and the page says so in the hero, the button ("Întreabă gratuit") and the chat bar.
- No account needed to ask. The account is optional and passwordless (e-mail code).
- The first screen names the fear, not the product: *„Nu sunteți singur în fața statului.”*
- A human is always one button away ("Cere verificarea", "Consultantul preia").

Sources: [LSC Justice Gap — Seeking Legal Help](https://justicegap.lsc.gov/?p=204) · [Architects of Justice, Univ. of Saskatchewan](https://lawtest.usask.ca/documents/research/faculty-research/researchsnapshot_architectsofjustice_final.pdf) · [2019 California Justice Gap Report](https://calbar.ca.gov/Portals/0/documents/accessJustice/2019-California-Justice-Gap-Report.pdf) · [LASP 2024 survey](https://lasp.org/news/survey-reveals-misconceptions-8-2024) · [Clio Legal Trends 2024](https://www.clio.com/uk/blog/highlights-from-2024-legal-trends-report/)

## 2. Fear, uncertainty and trust

- Stressed users need to know what comes next. Uncertainty about cost adds to the stress. Status updates, even with no news, lower anxiety.
- Fees that appear late ("drip pricing") raise anxiety; a price shown early lowers it. Most of this evidence is practitioner writing, not peer-reviewed.

**Decisions**
- A "Ce urmează" bar sits inside the chat, above the composer, on every screen size: the next step and its cost, always visible.
- Every answer ends with one next step, the deadline if there is one, and the human act that would solve it, with its fixed price, before any commitment.
- The case track (Primită → … → Gata în cont) stays in the account. Every status says who acts now.
- Deadlines are shown as dates with "zile rămase", plus what to do if one was missed. A known date is less frightening than a vague one.

Sources: [Designing for stressed users (HBR summary, mirror)](https://quartz-digitalbrain.pages.dev/Designing-for-stressed-users) · [Customer Think on uncertainty](https://customerthink.com/?p=1074036) · [Building Trust — price transparency](https://buildingtrust.org/practice/price-transparency/) · [Snow & Holmlid, certainty artefacts](https://ideas.repec.org/h/elg/eechap/21087_10.html)

## 3. Free first, fixed fees, and what failed

- 71 % of clients would prefer one fixed fee for the whole case, 51 % a fixed fee per task. Hourly billing is still the norm at 71 % of firms. That gap is the opening.
- **DoNotPay ("robot lawyer")**: the FTC's final order (Jan–Feb 2025) bans claims that the service works like a lawyer without evidence. It also imposed $193,000 in relief and notice to past subscribers. The complaint said it never tested the claim and had no lawyers checking its output.

**Decisions**
- A catalogue of human acts, each with a fixed price ("[—]" until the owner sets it), what you get, and for whom. No hourly rates anywhere.
- The AI is never called a lawyer or a consultant. It is "asistentul AI". Its answers carry „Generat de AI · nevalidat” and sources. Only the consultant's answer is „Validat de consultant”.
- The copy promises only what the firm controls: "Consultantul confirmă prețul și pașii." No "fără amenzi", no "garantat".
- Payment is shown as "Plata după confirmarea consultantului". Nothing is charged by a click.

Sources: [FTC final order, DoNotPay](https://www.ftc.gov/node/87474) · [Accounts Recovery on the $193k settlement](https://www.accountsrecovery.net/2025/02/12/robot-laywer-donotpay-to-pay-193k-in-settlement-with-ftc/) · [Clio, fixed fees](https://www.clio.com/uk/guides/fixed-fees-legal-trends/)

## 4. How Moldovan and Romanian users meet SFS and ANAF

- **RO e-Factura**: a B2B invoice that is not sent through e-Factura risks a fine of 15 % of the invoice total, for both issuer and buyer (from 01.07.2024, per secondary sources). Late sending has fixed fines by company size. The window is 5 working days from 2026 (see KB_FACTCHECK).
- **RO individuals**: ANAF said individuals do not have to access SPV for e-Factura. Non-residents cannot register in SPV. D212 is due 25 May.
- **MD individuals**: CET18 is due 30 April. It is filed online (pre-filled declaration), by e-mail, or at an office. It is paid via MPay or the personal cabinet. Since 2023 a mandate and an electronic signature (MobiSign) are needed to act for someone else.
- No user research on these users was found. These are the system's pain points, not measured user pain.

**Decisions**
- A deadline page (`termene.html`) with the next date of each main form, days left, who it applies to, and a "Ce trebuie să fac?" button that asks the assistant.
- Catalogue items are named after what people search for: "Declarația CET18", "Declarația unică D212", "e-Factura", "acces SPV".
- The fine figures are not printed on the site until the consultant confirms them. The page says "consultantul vă spune ce penalități pot fi".

Sources: [revistabiz on e-Factura fines](https://www.revistabiz.ro/factureaza-ro-informeaza-pe-scurt-dar-complet-tot-ce-trebuie-sa-stii-despre-e-factura/) · [startupcafe, ANAF webinar Q&A](https://startupcafe.ro/lista-intrebari-raspunsuri-efactura-webinar-anaf-2024-htm-28186) · [fiscalitatea, invoices missing in SPV](https://www.fiscalitatea.ro/e-factura-3-pasi-pe-care-sa-ii-urmati-daca-facturile-nu-apar-in-spv-24067/) · [Moldpres, CET18 deadline](https://www.moldpres.md/eng/economy/today-last-day-for-individuals-to-submit-income-tax-declaration-for-2024) · [AGE info, MobiSign](https://www.age.gov.md/sites/default/files/document/attachments/age_info_nr.6_3.pdf) · [monitorul.fisc.md, representatives' mandates](https://monitorul.fisc.md/en/monitorul/sfs-despre-obligatia-confirmarii-corespunzatoare-a-imputernicirilor-reprezentantilor-contribuabilului.html)

## 5. Plain language and legal-aid sites

- Plain language means active voice, short sentences (about 20 words on average, none over 40), and the main idea before conditions.
- LSC's website review found many legal-aid sites too dense, and asked for mobile-first design. 13 % of low-income US households depend on a smartphone.
- Michigan/Connecticut legal-aid projects use plain-language triage for people who cannot name their problem.

**Decisions**
- Romanian copy aims for 12 words per sentence or fewer. The term follows the plain word, once: "declarația de venit (CET18)".
- Chips under the chat name situations, not forms: "Am dat un apartament în chirie", "Mi-a venit o scrisoare de la ANAF".
- Phones first: every flow tested at 390 and 360 px. One primary button per screen.

Sources: [Federal Plain Language Guidelines (archive)](https://webarchive.library.unt.edu/web/20120915090932/http:/www.plainlanguage.gov/howto/guidelines/FederalPLGuidelines/TOC.cfm) · [digital.gov plain language](https://digital.gov/guides/plain-language/writing) · [LSC website toolkit](https://www.lsc.gov/press-release/lsc-releases-report-toolkit-improving-legal-aid-websites) · [MAP x GAP user-informed legal design](https://www.srln.org/system/files/attachments/MAP%20x%20GAP%20Report%20-%20Strategies%20for%20User-Informed%20Legal%20Design_0.pdf) · [LSC TIG 16017 (CTLawHelp)](https://www.lsc.gov/sites/default/files/attach/2019/02/TIG_16017_LSC_Approved_Final_Report.pdf)

## 6. Not found / to do

- OECD and WJP legal-needs data for Moldova and Romania were not reached in this pass.
- Real penalties (MD and RO) for late CET18/D212/e-Factura: the consultant confirms them before they are printed.
- Test the copy with five real clients: one with no firm, one PFA, one SRL, one elderly user, one in Romania.
