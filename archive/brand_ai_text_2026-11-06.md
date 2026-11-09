# AI text removed from BRAND.md — 2026-11-06

**Hand: AI (Claude).** Not his writing. Moved out of BRAND.md under his order „the brand doc is skewed with ai slop”. Kept whole so he can reclaim any line. Line-by-line origin: labels in the 2026-11-06 audit are summarised below; §3b was filed on his „add this in the brand doc” (2026-11-06 12:59), every word Claude's.

Never said by him: „Nu sunteți singur în fața statului”, responsa/patron, free first answer, fixed fees, catalogue, e-mail codes, offers, reminders, „e-tax”, palette „fixed”, green-only-for-validated, „Law stays, as the second room”, voice rules of §5, glass block rules of §6.

---

## Previous BRAND.md, verbatim

# LegalConsult.md — Brand

Living document. Replaces the retired `vault/LEGALCONSULT/construction/brandDOCS/BRAND.md`.
Last update: 2026-11-05.

## 1. What it is

**RO:** Consultanță e-fiscală și juridică online, pentru Moldova și România.
**EN:** Digital tax compliance and legal advice, online, for Moldova and Romania.

*e-fiscal* in English is **e-tax**. "Fiscal" in English means the state budget; clients say "tax".

Main goal: **e-fiscal.** Law stays, as the second room.

## 2. Who it serves

| | Moldova (SFS) | România (ANAF) |
|---|---|---|
| **Firme** (SRL, ÎI, PFA, SA) | TVA, VEN12, salarii, e-Factura MD | D300, D112, e-Factura RO, SPV |
| **Persoane fizice** | CET18, chirii, vânzări de bunuri | Declarația unică D212, chirii, investiții |

## 3. What it does (three services)

1. **Întrebare fiscală** — the AI answers at once, with sources. A consultant validates.
2. **Declarații** — we prepare and file declarations for the client (with mandate).
3. **e-Factura** — set-up, issuing, checking, for MD and RO.

Then: legal documents, monthly bookkeeping subscription.

Sold as a fixed-price catalogue of human acts (`server/catalog.json`). The first answer and the deadline calendar are free. Nothing is billed hourly. Payment comes after the consultant confirms.

## 3b. Business frame: clients with no experience and no money

**Modern practice**
1. **The free part must be useful.** Give a clear first answer for free: what the problem is, what the deadline is, what paper to keep. Charge only when a human has to act: write, file, take the case. Small fixed fees, never hourly. Hourly billing scares people with no money.
2. **Make it simple, and trust follows.** People without experience are afraid of the law. Three steps, one next action, plain words, and who checks the answer. Fear drops when they know what happens next and what it costs. Clarity is the marketing.

**Wisdom**
3. **The law is the lamp, not the wall.** Roman jurists gave *responsa* to citizens for free. Their pay was standing, and the wealthy cases followed. Teach freely, charge for the act. Whoever explains the law to the poor is trusted by everyone.
4. **The weak need a protector, not a seller.** The ancient patron stood by his client in front of the court and the powerful. Frame the firm as the guardian at the door: *„nu sunteți singur în fața statului.”* People do not pay for information. They pay to stop being afraid.

## 4. AI principles (from the brief, non-negotiable)

- Every AI answer is labelled **„Generat de AI · nevalidat”**. Validated answers are labelled **„Validat de consultant”**, in green.
- Every answer names its sources. No source → the AI says so and sends the case to the consultant.
- A human can take over at any stage. Autonomy per domain: **Automat · Cu aprobare · Preia consultantul**.
- Client data never enters the knowledge base. Two stores, kept apart.
- Consultant corrections become agent rules.
- Fiscal control, court, enforcement: always the consultant. Sensitive cases get no offer; the consultant decides.
- The assistant is never called a lawyer or a consultant. Fixed label: „Plata după confirmarea consultantului”.

## 5. Voice

Romanian first, English second. Short declarative sentences.
Protector voice: name the fear, then the next step, then the cost. H1: „Nu sunteți singur în fața statului.” Never print fine amounts or promises the firm does not control („fără amenzi”, „garantat”). Plain words before terms; the term follows in brackets once (TVA, SPV, CET18). No hype, no "revolutionary", no emojis.

## 6. Visual system

- **Page 1 — the building:** night ground, cream double lines, the orange lava spine, stairs. Marble as interior, at low opacity.
- **Page 2 — the platform:** orange field, white cloud pages with a symmetric whipped-paint edge.
- **Palette (fixed):** night `#0c0a08` · cream `#efe6da` · orange `#e8731f` · green `#2f7d55` (validated only) · white `#fbf7f2` · ink `#1d150e`. Orange text on light uses `#a84a0c`.
- **Type:** deferred. Placeholders: American Typewriter (display), Marion (text), system mono (labels).
- **Green** only for „Validat de consultant”, never on an action button.
- **Glass block** (from his `Untitled-1.psd`): a brick wall on the 8u grid refracting the blueprint stairs; silver/night left of the spine, orange right, mirrored on the axis. Used for deadlines. Material only, not his imagery. Placement A/B/C open (board).
- **Never:** planets, stars, sacred geometry, grain texture.

## 7. Mark

- Source: his sketchbook LOGO MVP (tilted L with trefoil, peaked C, optional ring).
- ComfyUI candidates 2026-11-05: `legalconsult_v2_p1_mvp_2tone_00001.png` (key-L with fleur bow, C, spire, double ring) and `legalconsult_v2_p3_lc_cipher_2tone_00001.png` (Victorian LC cipher, oval).
- **2026-11-05, built:** digital hand-drawn mark from his skeleton (tilted L stem, clover finial, V foot, peaked C, double ring), pen-simulated strokes. Small mark for 16px (no ring). Cipher kept as the alternative. Masters + generator: `01_brand/logo/`; site copies: `site/img/brand/`; board: `legalconsult_logo_board.html`.
- **Open (his call):** primary vs cipher · keep the brim line in the cap · the hand-lettered wordmark is a placeholder until type is chosen.

## 8. Status

- MVP v1 frozen: `MVP_v1_2026-11-05/`.
- MVP v2 (this pass): e-fiscal content + real AI (`server/`).
- **Redesign 2026-11-06:** new pages `preturi.html`, `termene.html`; e-mail-code accounts; offers + accept; reminders; deploy kit `server/deploy`, `server/ops/RUNBOOK.md`.
- Open: prices, glass A/B/C, contacts, company name, lawyer review, payments, domain, copy test with five real clients.
