# KB fact-check — server/kb/fiscal.json — 2026-11-05

Scope: 23 draft entries checked, 10 new ones added (33 in total). Every entry now has a `checked` block. `verified` stays `false` everywhere except `ALL-CONTROL`, an internal rule that was already `true`. The JSON parses.

Main sources: the ANAF Brașov synthesis "Modificări fiscale 2026" (21.07.2026), the MF RM page "Modificările în Codul fiscal pentru 2026", PwC Worldwide Tax Summaries Moldova (reviewed 24.06.2026), legislatie.just.ro and the ANAF text of the RO-MD treaty. legis.md sits behind Cloudflare and could not be read automatically, so no MD entry is backed by the consolidated text of the Fiscal Code.

| id | finding | changed? | confidence | source |
|---|---|---|---|---|
| RO-TVA-COTE | 21% and 11% correct. Added: housing at 21%; the transitional 9% ran until 30.09.2026 (Law 161/2026) and has expired | yes | medium | static.anaf.ro/.../L_141_2025.pdf; contzilla (Law 161/2026) |
| RO-TVA-D300 | 25th correct. Added the conditions for quarterly filing | yes (minor) | medium | legislatie.just.ro/Public/DetaliiDocument/171282 |
| RO-TVA-PLAFON | 395,000 lei correct (from 01.09.2025, OG 22/2025). **Fixed** what happens on exceeding it: normal VAT from the day of exceeding, registration "immediately" | yes | high | ANAF synthesis 2026 |
| RO-EFACT | **Fixed**: 5 *calendar* days in 2024–2025, 5 *working* days only from 01.01.2026 (OUG 89/2025). Added non-established customers and the CNP exemption (Law 88/2026) | yes | high | ANAF synthesis 2026; DetaliiDocument/310662 |
| RO-SPV | No changes found | no (URL only) | medium | anaf.ro |
| RO-D212 | 25 May correct. Added the real / norm option | yes (minor) | high | ANAF synthesis 2026 |
| RO-IMPOZIT-VENIT | Rates correct. Added CASS ceilings: 72 minimum wages (independent activities), 6/12/24 (other income); reference minimum wage 4,050 lei | yes | medium | ANAF synthesis 2026 |
| RO-D112 | Deadline correct. Added the 300/200 lei non-taxable amount in 2026 and 2.25% CAM | yes | medium | ANAF synthesis 2026; OUG 89/2025 |
| RO-DIVIDENDE | 16% from 01.01.2026 correct. Added: the distribution date decides the rate | yes (minor) | high | ANAF synthesis 2026; L 141/2025 |
| RO-MICRO | 100,000 € and 1% correct. Added the employee condition, 90 days for new companies (OUG 8/2026), threshold measured on turnover | yes | high | ANAF synthesis 2026; MF |
| RO-PROFIT | 16% correct. Added IMCA at 0.5% in 2026, eliminated from 2027 | yes | medium | ANAF; OUG 89/2025 (secondary sources) |
| MD-TVA-COTE | 20%/8% correct. Added the lists, medical devices (2026) and the 2027 draft (HoReCa 8→12%, not adopted) | yes | medium | PwC MD; mf.gov.md; KPMG |
| MD-TVA-DECL | **Fixed the form name: TVA12, not TVA20** | yes | medium | monitorul.fisc.md; ASEM 2025 |
| MD-TVA-INREG | **Fixed: the threshold is 1.7m lei from 01.03.2026** (1.2m until 2025, then 1.5m in Jan–Feb 2026) | yes | medium | mf.gov.md; PwC MD; Bloomberg Tax |
| MD-IMPOZIT-VENIT | 12% correct. Added the zero rate on undistributed profit (2026), the 15% regime and the 2027 draft | yes | medium | PwC MD; KPMG |
| MD-CET18 | 30 April correct. **Fixed**: rent from individuals is taxed at 7% monthly, not through CET18 | yes | high | monitorul.fisc.md |
| MD-VEN12 | 25 March correct. Added the quarterly advance payments | yes (minor) | high | PwC MD tax administration |
| MD-EFACT | Rewritten: e-Factura is mandatory only in the art. 117 cases. There is no general B2B mandate as of 21.10.2026. Art. 102(18) was repealed from 2026 | yes | medium | mf.gov.md; sfs.md; wizcontabil |
| MD-CABINET | No changes found | no | medium | servicii.fisc.md |
| MD-SALARII | 12/9/24% and IPC21 on the 25th correct. Added the 2026 fixed amounts (22,878 / 12,636 lei) | yes (minor) | high | PwC MD |
| MD-DIVIDENDE | 6% correct. Citation fixed to art. 90^1. Added the 2027 draft (8% for non-residents) | yes | high | PwC MD; KPMG |
| MD-ITPARK | 7% still in force. Added the minimum (30% of average salary, ~5,220 lei/employee in 2026), IU17 and the guarantee to 2035 | yes | medium | mitp.md; invest.gov.md |
| ALL-CONTROL | Internal rule | no | high | — |
| RO-ETRANSPORT | NEW | added | medium | OUG 41/2022 (DetaliiDocument/259048); contabilul.manager.ro |
| RO-PFA-NORMA | NEW | added | medium | ANAF; contzilla/fiscalitatea |
| RO-CASS-CHIRII | NEW | added | medium | ANAF (tourist rentals); secondary sources (20%, CASS tiers) |
| RO-D101 | NEW — D101 due 25 June, D100 quarterly | added | high | ANAF synthesis 2026 (OUG 8/2026) |
| MD-IMOBIL-VANZARE | NEW — 50% of the gain × 12%; main home exempt after 3 years | added | medium | monitorul.fisc.md (2020); Logos Press 07.08.2026 |
| MD-CHIRII | NEW — 7% final, monthly by the 25th, contract registered within 7 days | added | medium | Moldpres 2026 |
| MD-IMM-4 | NEW — 4% regime, threshold 1.7m | added | low | PwC MD; Logos Press |
| MD-ANTREPRENOR-INDEPENDENT | NEW — 15% up to 1.2m lei, 35% above it, from 2026 | added | medium | mf.gov.md |
| MD-PATENTA | NEW — still in force, going digital from 05.2026, under review | added | low | monitorul.fisc.md; Radio Moldova |
| MD-RO-CONVENTIE | NEW — 1995 treaty: dividends/interest 10%, royalties 10/15%, 183 days, credit | added | high | static.anaf.ro/.../Conventii/Moldova.htm |

## What the consultant must confirm first

1. **MD VAT threshold, 1.7m lei from 01.03.2026.** Find the law number and the MO issue on legis.md, plus the deadline for filing the registration request after the threshold is exceeded.
2. **MD e-Factura.** Confirm on sfs.md that no general B2B mandate exists (some foreign sources claim one from 01.10.2026) and check the cases in art. 117 alin. (1^1)–(1^5).
3. **MD 2027 draft** (first reading 10.09.2026: HoReCa/agri VAT 8→12%, non-resident dividends 8%, 18% CIT for finance). Find out whether it passed the final reading. If it did, MD-TVA-COTE, MD-DIVIDENDE and MD-IMPOZIT-VENIT need updating.
4. **MD-IMM-4** (low): the exact eligibility condition and the filing deadline in art. 54^1–54^5.
5. **MD-PATENTA** (low): whether the digital procedure is live, and the current fees.
6. **RO e-Factura / CNP:** whether the act is "Legea 88/2026" or "OUG 88/2026" (ANAF and the legislative portal differ).
7. **RO-TVA-COTE:** that Law 161/2026 exists and closed the 9% window on 30.09.2026.
8. **MD-IMOBIL-VANZARE:** that the 50% inclusion still applies in 2026 (the MF proposal to tax the full gain).
9. **MD-ANTREPRENOR-INDEPENDENT:** whether the 10/25 payment dates apply to the single tax.
10. **Article numbers given from memory:** RO art. 18^1 (IMCA), art. 322, art. 84/170 (rents), and 2.25% CAM.
