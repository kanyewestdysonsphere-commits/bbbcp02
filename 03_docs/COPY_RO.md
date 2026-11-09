# LegalConsult.md — tot textul site-ului (RO)

Pentru proprietar. Schimbați cuvintele aici, apoi cereți să fie puse în pagini (sau editați direct fișierul indicat).
Data: 2026-11-06. `[—]` = de completat de dvs.

**Regulile vocii** (BRAND §5, §3b)
- Propoziții scurte, la persoana a doua de politețe („dvs.”). Cuvântul simplu întâi, termenul după, o singură dată: „declarația de venit (CET18)”.
- Protectorul, nu vânzătorul: numim frica, apoi spunem ce urmează și cât costă.
- Niciodată: „revoluționar”, „garantat”, „fără amenzi”, emoji. Asistentul AI nu e numit avocat sau consultant.
- Etichete fixe: „Generat de AI · nevalidat” · „Validat de consultant” (verde, doar aici) · „Plata după confirmarea consultantului”.

**Unde stă textul**
| Ce | Fișier |
|---|---|
| Paginile | `site/*.html` |
| Mesajele asistentului, „Ce urmează”, oferta | `site/assets/lc.js` |
| Contul, intrarea cu cod | `site/assets/cont.js` |
| Prețurile și serviciile | `server/catalog.json` (copie pentru demo: `site/assets/data.js`) |
| Termenele | `site/assets/data.js` → `LC_DEADLINES` |
| Răspunsul AI, pasul următor, oferta reală | serverul (`server/server.py`), nu site-ul |

---

## Comun tuturor paginilor

- **Meniu**: Cum lucrăm · Prețuri · Termene · Întrebări · Contact
- **Butoane antet**: Contul meu / Intră în cont (când serverul are conturi și nu sunteți intrat) · **Întreabă gratuit**
- **Subsol**: „Nu sunteți singur în fața statului. Taxe, declarații, e-Factura. Moldova și România.”
- Contact: +373 [—] · [e-mail] · [adresa biroului]
- Coloane: Servicii (Întreabă gratuit, Cum lucrăm · Prețuri, Termene, Contul meu) · Juridic (Confidențialitate, Termeni, Consultant)
- **Rândul legal**: „Răspunsurile „Generat de AI” sunt informative. Asistentul AI nu este avocat sau consultant. Date personale: legislația MD și GDPR (RO). Prototip, conținut provizoriu.”

---

# Textul paginilor (extras din HTML)

## index.html

- **Titlu fereastră** LegalConsult.md — Nu sunteți singur în fața statului
- **Descriere** Întrebați gratuit despre taxe, declarații și e-Factura, în Moldova și România. Răspuns cu sursa și pasul următor. Un consultant verifică. Preț fix pentru ce face un om.
- Sari la întrebare
- LegalConsult.md Contul meuÎntreabă gratuit
- [buton] ×
- Întreabă gratuitContul meu Taxe și declarații · Moldova și România
- **H1** Nu sunteți singur în fața statului.
- Întrebați gratuit despre taxe, declarații sau e-Factura. Primiți răspunsul cu sursa și pasul următor.
- *etichetă:* Spuneți pe scurt ce s-a întâmplat
- *exemplu în câmp:* Ex.: am dat un apartament în chirie. Ce trebuie să plătesc?
- [buton] Întreabă gratuit
- Gratuit · fără cont Sau alegeți: TVA · e-Factura · chirie
- GratuitPrima întrebare nu costă nimic. Nici cont nu trebuie.
- Cu sursaFiecare răspuns arată articolul din lege.
- Preț fixCând lucrează un om, vedeți prețul înainte. Nu plătiți la oră.
- § 1
- **H2** Trei pași. Știți mereu ce urmează.
- 01
- **H3** Întrebați
- Scrieți cu cuvintele dvs. Asistentul AI răspunde în câteva secunde.
- Gratuit
- 02
- **H3** Aflați pasul următor
- Primiți termenul, sursa și ce faceți acum. Răspunsul e marcat „Generat de AI”.
- 03
- **H3** Un om lucrează, dacă vreți
- Consultantul verifică, depune declarația sau preia cazul. Vedeți prețul înainte.
- Preț fix
- Cum lucrăm și prețuri →
- § 2
- **H2** Legea o explicăm gratuit. Plătiți doar actul.
- Vă spunem ce e de făcut. Dacă vreți să o facem noi, aveți un preț fix.
- Cabinet 01Răspunde asistentul AI
- **H3** Gratuit, mereu
- Răspunsul la întrebare, cu sursa
- Termenul care vă privește
- Ce acte să păstrați
- Ce înseamnă o scrisoare de la fisc
- Întreabă gratuit → Cabinet 02Lucrează consultantul
- **H3** Preț fix, spus înainte
- Toate prețurile → § 3
- **H2** Termenele următoare
- Un termen cunoscut nu mai sperie.
- [buton] Moldova
- [buton] România
- [buton] Firmă
- [buton] Persoană
- Toate termenele →
- Gratuit · fără cont
- **H2** Întrebați despre taxe
- Răspunsul e gratuit și arată sursa. Un consultant îl verifică, dacă cereți.
- Asistent LegalConsultAI
- [buton] Conversație nouă
- Țara
- Sunteți
- Ce urmeazăScrieți ce vă îngrijorează. Răspunsul vine în câteva secunde.Cost: Gratuit
- *etichetă:* Întrebarea dvs. Enter trimite, Shift+Enter rând nou.
- *exemplu în câmp:* Scrieți întrebarea…
- [buton] Trimite
- Ce se întâmplă
- Răspunsul AI · gratuit, cu sursa.
- Pasul următor · ce faceți și până când.
- Dacă vreți un om · vedeți prețul fix. Plata după confirmarea consultantului.
- Generat de AI · nevalidatInformativ. Asistentul nu e avocat. Validat de consultantVerificat și asumat de un om.
- Demonstrație. Răspunsuri simulate.
- Întrebări
- **H2** Ce întreabă oamenii
- **Întrebare** Chiar e gratuit?
- Da. Întrebarea și răspunsul AI nu costă nimic. Plătiți doar dacă cereți ca un om să lucreze pentru dvs. Vedeți prețul înainte.
- **Întrebare** Răspunsul AI e o consultație?
- Nu. E informativ și marcat „Generat de AI · nevalidat”. Asistentul nu e avocat și nici consultant. Devine consultație doar după ce îl verifică și îl semnează consultantul.
- **Întrebare** Cum și când plătesc?
- Nu plătiți nimic pe site acum. Alegeți serviciul. Consultantul confirmă prețul și pașii. Plata vine după confirmare. Niciodată la oră.
- **Întrebare** Am primit o scrisoare de la fisc. Ce fac?
- Nu o ignorați. Scrieți-ne ce scrie în ea. Controlul, contestația și executarea le preia direct consultantul, nu asistentul.
- **Întrebare** Depuneți declarația în locul meu?
- Da, cu împuternicirea dvs.: prin Cabinetul personal SFS în Moldova sau prin SPV în România.
- **Întrebare** Cine vede ce scriu?
- Doar dvs. și consultantul. Datele dvs. nu intră în baza de cunoștințe. Nu scrieți IDNP, CNP sau numere de card.
- LegalConsult.md
- Nu sunteți singur în fața statului. Taxe, declarații, e-Factura. Moldova și România.
- Contact+373 [—][e-mail][adresa biroului] ServiciiÎntreabă gratuitCum lucrăm · PrețuriTermeneContul meu JuridicConfidențialitateTermeniConsultant
- Răspunsurile „Generat de AI” sunt informative. Asistentul AI nu este avocat sau consultant. Date personale: legislația MD și GDPR (RO). Prototip, conținut provizoriu.

## preturi.html

- Cum lucrăm
- **H1** Legea o explicăm gratuit. Plătiți doar actul.
- Prețul e fix și îl vedeți înainte. Nu plătiți la oră.
- Pasul 1Gratuit
- **H3** Întrebați
- Scrieți cu cuvintele dvs. Fără cont.
- Pasul 2Gratuit
- **H3** Aflați ce urmează
- Răspunsul AI vine cu sursa, termenul și pasul următor.
- Pasul 3Preț fix
- **H3** Alegeți serviciul
- Dacă vreți să lucreze un om, vedeți ce primiți și cât costă.
- Pasul 4Plata după confirmare
- **H3** Consultantul confirmă
- Vă scrie prețul exact și actele. Plătiți doar după ce sunteți de acord.
- Prețuri fixe
- **H2** Ce face un om și cât costă
- Prețurile sunt provizorii. Le confirmă consultantul înainte de orice plată.
- [buton] Moldova
- [buton] România
- [buton] Firmă
- [buton] Persoană
- Prețuri în MDL (Moldova) sau RON (România). Fără tarif pe oră. Plata după confirmarea consultantului.
- Cerere
- **H2** Cereți un serviciu
- Spuneți ce aveți nevoie. Consultantul vă scrie prețul exact și pașii. Nu plătiți nimic acum.
- *etichetă:* Serviciul
- Alegeți
- Alegeți serviciul. Prețul apare aici.
- *etichetă:* Țara
- AlegețiMoldovaRomânia
- *etichetă:* Sunteți
- AlegețiFirmă (SRL, ÎI, PFA)Persoană
- *etichetă:* Telefon sau e-mail
- *etichetă:* Pe scurt
- *exemplu în câmp:* Ce s-a întâmplat, pentru ce perioadă, ce venituri sau facturi.
- *etichetă:* Sunt de acord cu prelucrarea datelor. Cum le prelucrăm.
- [buton] Trimite cererea
- CEREREA · PRIMITĂ
- Consultantul confirmă prețul și pașii în cont. Plata după confirmarea consultantului.
- Primită
- Se pregătește
- Verificare
- Gata în cont
- Ce promitem
- **H2** Patru reguli
- Prima întrebare e gratuită. Și răspunsul AI, cu sursa.
- Nu plătiți la oră. Fiecare serviciu are un preț fix.
- Nu plătiți înainte de confirmare. Consultantul vă spune prețul exact și actele.
- Asistentul nu e avocat. Răspunsul lui e informativ până îl verifică un om.

## termene.html

- Termene
- **H1** Un termen cunoscut nu mai sperie.
- Datele principale pentru Moldova și România. Alegeți ce vă privește.
- [buton] Moldova
- [buton] România
- [buton] Firmă
- [buton] Persoană
- Calendar
- **H2** Următoarele termene
- Din baza noastră, în curs de verificare de consultant. Dacă termenul cade într-o zi liberă, întrebați-ne.
- Ați întârziat?
- **H2** Nu amânați mai mult.
- Depuneți cât mai repede. Fiecare zi contează.
- Scrieți-ne ce s-a întâmplat. Consultantul vă spune ce penalități pot fi și cum le reduceți.
- Păstrați actele. Contracte, extrase, facturi, scrisori de la fisc.
- Întreabă gratuit

## cont.html

- **Titlu fereastră** Contul meu — LegalConsult.md
- **Descriere** Contul dvs. LegalConsult.md: cazurile, răspunsurile verificate, serviciile cerute și ce urmează.
- LegalConsult.md Fără contCazurile stau în acest browser
- **H1** Contul meu
- Întreabă gratuitCere un serviciu
- **Panou** Intrați în cont
- —În lucru—Verificate—Servicii cerute—Documente
- **Panou** Cazuri în lucru
- *coloană:* Nr.
- *coloană:* Caz
- *coloană:* Statut
- **Panou** Traseu
- Alegeți o solicitare.
- **Panou** Întrebări și răspunsuri
- *coloană:* Data
- *coloană:* Subiect
- *coloană:* Cine a răspuns
- **Panou** Documente
- **Panou** Servicii și costuri
- **Panou** Profil și confidențialitate
- Datele dvs. stau separat de baza de cunoștințe. Le văd doar dvs. și consultantul.
- [buton] Descarcă datele mele
- [buton] Șterge datele mele
- Puteți cere oricând exportul sau ștergerea datelor. Politica de confidențialitate · Termeni

## admin.html

- **Titlu fereastră** Cabinet de administrare — LegalConsult.md
- **Descriere** Cabinetul consultantului LegalConsult.md: revizuirea răspunsurilor AI, cazuri, baza de cunoștințe.
- Administrare [Nume consultant]Proprietar · acces securizat
- **H1** Cabinet de administrare
- Prototip · date fictive
- [buton] Resetează demo
- [buton] Ieșire
- —De revizuit—Sensibile—Conversații azi— MDLÎncasat luna aceasta
- **Panou** Răspunsuri și documente de revizuitGenerate de AI
- Se încarcă…
- **Panou** Toate solicitările
- *coloană:* Nr.
- *coloană:* Beneficiar
- *coloană:* Subiect
- *coloană:* Statut
- **Panou** Autonomie AI pe domenii
- Automat · Cu aprobare · Preia consultantul
- Baza de cunoștințe
- *etichetă:* Încarcă
- [—]Moldova[—]România[—]Verificate[—]De verificat[—]Modele de acte
- *coloană:* Document
- *coloană:* Tip
- *coloană:* Actualitate verificată
- Codul fiscal al Republicii MoldovaLegislație MD[data]De verificat Codul fiscal al RomânieiLegislație RO[data]La zi Ghid e-Factura MD / ROInstrucțiuni[data]De verificat
- Datele private ale clienților nu intră aici. Baza e separată.
- **Panou** Prețuri (catalog)Proprietarul decide
- Preț fix, nu pe oră. Gol = „[—]”. Clientul vede prețul înainte să ceară serviciul. Plata după confirmarea consultantului.
- *coloană:* Serviciu
- *coloană:* Preț
- *coloană:* Etichetă
- *coloană:* Afișat · cerut (30 zile)
- Prețurile se editează doar cu serverul pornit. Fișierul: server/catalog.json.
- **Panou** Reguli agent
- Moldova și România: întreabă țara când răspunsul diferă.Activ Indică mereu sursa din baza de cunoștințe. Fără sursă: la consultant.Activ Control fiscal, contestații, executare, instanță: trimite consultantului.Activ Din corectură: la TVA, întreabă cifra de afaceri pe 12 luni.Nou
- **Panou** Clienți și servicii
- [Beneficiar] · abonament— MDLAchitat Caz
- [buton] Închide

## termeni.html

- Juridic
- **H2** Termeni de utilizare
- Versiunea 0.1 · ultima actualizare: 5 noiembrie 2026
- Ciornă. Textul trebuie verificat de consultant și de jurist înainte de lansare. Câmpurile [—] se completează.
- Pe scurt: asistentul AI dă informații gratuit. Nu este avocat și nici consultant. Un răspuns devine consultație doar după ce îl validează consultantul. Ce face un om are un preț fix, spus înainte.
- **H3** 1. Ce oferim
- LegalConsult.md oferă online: răspunsuri la întrebări fiscale, pregătirea și depunerea declarațiilor, configurarea e-Factura. Pentru Moldova și România, pentru firme și persoane fizice.
- **H3** 2. Răspunsurile AI sunt informative
- Fiecare răspuns AI este marcat „Generat de AI · nevalidat”.
- Un răspuns AI nu este consultație fiscală sau juridică.
- Poate conține erori sau poate fi depășit de modificări ale legii.
- Sursele indicate pot fi încă neverificate de consultant. Le marcăm „neverificată”.
- Nu garantăm corectitudinea unui răspuns înainte de validare. Nu luați decizii, nu depuneți declarații și nu plătiți pe baza lui fără validare.
- **H3** 3. Validarea umană
- La cererea dvs., consultantul verifică răspunsul. Îl confirmă, îl corectează sau preia cazul. Răspunsul verificat este marcat „Validat de consultant” și apare în chat și în cont.
- Răspunsul validat se bazează pe informațiile pe care le-ați dat. Dacă situația e alta, răspunsul se poate schimba. Răspunderea consultantului: [limite și asigurare profesională — de stabilit].
- **H3** 4. Cazuri pe care le preia doar consultantul
- Control fiscal, contestații, executare silită, instanță. Asistentul nu răspunde la ele. Cazul merge direct la consultant.
- **H3** 5. Obligațiile dvs.
- Dați informații corecte și complete.
- Respectați termenele fiscale. Un răspuns nevalidat nu prelungește niciun termen.
- Nu scrieți date de care nu e nevoie. Vezi Confidențialitate.
- **H3** 6. Declarații și împuternicire
- Depunem declarații doar cu împuternicirea dvs.: prin Cabinetul personal SFS în Moldova sau prin SPV în România. Răspundem de depunerea la timp a documentelor primite complet.
- **H3** 7. Prețuri și plată
- Prima întrebare și răspunsul AI sunt gratuite. Fiecare serviciu făcut de un om are un preț fix, afișat în Prețuri înainte de cerere. Nu facturăm la oră. Prețurile sunt provizorii, în MDL sau RON. Plata se face după ce consultantul confirmă prețul și pașii.
- **H3** 8. Legea aplicabilă
- [Legea Republicii Moldova / a României — de stabilit]. Litigiile se rezolvă mai întâi pe cale amiabilă.
- **H3** 9. Contact
- [e-mail] · +373 [—] · [adresa biroului]

## confidentialitate.html

- Juridic
- **H2** Confidențialitate
- Versiunea 0.1 · ultima actualizare: 5 noiembrie 2026
- Ciornă. Textul trebuie verificat de consultant și de jurist înainte de lansare. Câmpurile [—] se completează.
- Pe scurt: folosim datele dvs. doar ca să răspundem la întrebare și să prestăm serviciul. Întrebările sunt procesate de un furnizor de AI. Datele dvs. nu intră în baza de cunoștințe. Puteți cere oricând exportul sau ștergerea lor.
- Cine prelucrează datele
- Ce date prelucrăm
- Asistentul AI
- Două baze separate
- Scop și temei legal
- Cine vede datele
- Cât timp le păstrăm
- Drepturile dvs.
- Securitate
- **H3** 1. Cine prelucrează datele
- Operatorul este [denumirea juridică], IDNO / CUI [—], cu sediul la [adresa]. Contact pentru date personale: [e-mail].
- Aplicăm legea Republicii Moldova privind protecția datelor cu caracter personal și Regulamentul (UE) 2016/679, GDPR (România și UE).
- De verificat. Legea nr. 195/2024 pare să fi înlocuit Legea nr. 133/2011 din 23.08.2026. Juristul confirmă numărul legii înainte de lansare.
- **H3** 2. Ce date prelucrăm
- Întrebările și mesajele pe care le scrieți asistentului.
- Datele din formularul de serviciu: telefon sau e-mail, descrierea, țara, tipul de client.
- Un identificator aleatoriu al browserului. Leagă cazurile de dispozitivul dvs. Nu conține numele dvs.
- Istoricul cazului: statut, răspunsuri, corecturile consultantului.
- Nu folosim cookie-uri de urmărire, analiză de trafic sau fonturi externe. Pagina nu încarcă nimic de la terți.
- Nu scrieți în întrebare date de care nu e nevoie: IDNP, CNP, numere de cont, date despre sănătate.
- **H3** 3. Asistentul AI
- Întrebările dvs. sunt trimise furnizorului de AI Anthropic (Anthropic PBC, SUA) pentru a genera răspunsul. Furnizorul primește textul conversației și țara aleasă. Nu primește datele de contact din formular.
- Transferul în afara Moldovei și a UE se face cu garanții contractuale: [clauze contractuale standard / acord de prelucrare — de confirmat]. Păstrarea datelor la furnizor și neutilizarea lor pentru antrenarea modelelor: [de confirmat din contractul cu furnizorul].
- Răspunsul AI este informativ până când îl validează consultantul. Vezi Termenii.
- **H3** 4. Două baze separate
- Baza de cunoștințe conține doar legislație și ghiduri publice. Datele dvs. stau separat, în baza de cazuri. Nu intră în baza de cunoștințe.
- Când consultantul corectează un răspuns, corectura poate deveni o regulă generală pentru asistent. Regula nu conține date personale.
- **H3** 5. Scop și temei legal
- Răspunsul la întrebare și prestarea serviciului: executarea contractului sau pași înainte de contract (art. 6 alin. 1 lit. b GDPR; legea MD privind datele personale).
- Formularul de serviciu: consimțământul dvs., pe care îl puteți retrage oricând.
- Evidența contabilă și fiscală a serviciilor plătite: obligație legală.
- **H3** 6. Cine vede datele
- Dvs. și consultantul. Furnizori tehnici, doar cât e nevoie: găzduirea [furnizor, țara] și furnizorul de AI (Anthropic). Nu vindem și nu închiriem date.
- **H3** 7. Cât timp le păstrăm
- Cazurile: [termen — de stabilit] de la ultima activitate. Documentele contabile: termenul cerut de lege. Apoi le ștergem sau le anonimizăm.
- **H3** 8. Drepturile dvs.
- Acces: aflați ce date avem despre dvs.
- Export: primiți datele într-un fișier (portabilitate).
- Ștergere: cereți ștergerea cazurilor și a datelor de contact.
- Rectificare, restricționare și opoziție.
- Retragerea consimțământului, fără efect asupra prelucrării anterioare.
- Scrieți la [e-mail] și indicați numărul cazului (ex.: LC-2611-0001). Răspundem în cel mult 30 de zile.
- Puteți depune plângere la Centrul Național pentru Protecția Datelor cu Caracter Personal (Moldova) sau la ANSPDCP (România).
- **H3** 9. Securitate
- Conexiune criptată, acces la cazuri doar pentru consultant, cu cheie. Cazurile sunt legate de identificatorul browserului. Dacă ștergeți datele browserului, cazurile nu se mai văd din acel browser. Le recuperăm la cerere.
- Modificările acestei pagini se anunță aici, cu data versiunii.

## 404.html

- Eroare 404
- 404
- **H2** Pagina nu există
- Adresa e greșită sau pagina a fost mutată.
- Prima paginăPune o întrebareContul meu

---

# Textul care apare în timpul folosirii

## Asistentul (index.html § Întrebați)
- **Salut**: „Bună ziua. Spuneți pe scurt ce s-a întâmplat. Răspunsul e gratuit. Alegeți țara de mai sus, dacă știți.”
- **Butoane rapide**: Trebuie să mă înregistrez în TVA? · e-Factura: ce trebuie să fac? · Am dat un apartament în chirie · Mi-a venit o scrisoare de la fisc
- **Așteptare**: Analizez întrebarea / Caut în baza fiscală. → (8 s) Verific sursele / Un răspuns complet durează de obicei 10–40 de secunde. → (25 s) Încă lucrez / Întrebarea cere mai multă analiză. Puteți anula oricând. · [Anulează]
- **Oprit**: „Oprit. Întrebarea e din nou în câmpul de mai jos. Modificați-o sau trimiteți-o din nou.”
- **Erori**: „Nu am legătură cu serverul. Verificați internetul și încercați din nou.” · „Răspunsul durează prea mult. Încercați din nou sau scrieți întrebarea mai scurt.” · „Asistentul nu a răspuns. Încercați din nou.” · [Încearcă din nou]
- **Răspunsul AI** (eticheta „Generat de AI · nevalidat”): Pe scurt · pași · **Pasul următor** · **Termen** · Surse (cu „neverificată” + „Neverificată: consultantul nu a confirmat încă textul acestei surse.”) · „nr. LC-… · răspuns gratuit, informativ până la validare”
- **Oferta** (sub răspuns): „Dacă vreți să lucreze un om” · [titlul serviciului] · [preț] · [de ce] · [Vreau acest serviciu] · „Preț fix. Plata după confirmarea consultantului.”
- **După „Vreau acest serviciu”**: „Cerere trimisă: [serviciu] · nr. LC-… Consultantul confirmă prețul și pașii. Plata după confirmarea consultantului. Urmăriți în cont →”
- [Cere verificarea consultantului] → „Trimis consultantului · nr. LC-… Răspunsul verificat apare aici și în cont.”
- **La consultant**: „Răspunsul e pregătit și trece la consultant · nr. LC-… Primiți răspunsul validat aici și în cont.”
- **Caz sensibil** (control, contestație, executare, instanță): „Caz transmis consultantului · nr. LC-… [motivul] Nu sunteți singur: un om citește cazul.” Fără ofertă: decide consultantul.
- **Validat** (verde, „Validat de consultant”): „Verificat și asumat de consultant · [data]. Are valoare de consultație.”
- **Bara „Ce urmează”** (mereu sub mesaje): înainte: „Scrieți ce vă îngrijorează. Răspunsul vine în câteva secunde.” · Cost: Gratuit. După răspuns: pasul următor + „Dacă vreți un om: [serviciu] · [preț]”. După cerere: „Consultantul vă scrie în cont prețul exact și pașii.” · „[serviciu] · [preț] · plata după confirmare”.

## Termene (index § 3 și termene.html)
- Fiecare rând: [zi] [lună] · MD/RO · firme/persoane · [formular] · [ce] · [notă] · „în N zile” / „azi” / „mâine” · [Ce trebuie să fac?]
- Lista (editați în `data.js`): TVA12 · IPC21 · impozitul pe chirie 7 % · VEN12 · CET18 · D300 · D112 · D100 · D212 · D101 · e-Factura (5 zile lucrătoare)
- Gol: „Niciun termen pentru alegerea făcută.”

## Prețuri și cerere (preturi.html)
- Rândul fiecărui serviciu: titlu · ce primiți · țara · pentru cine · preț · [Cere]
- Alegerea în formular: „[serviciu] · [preț] / [ce primiți]” · înainte: „Alegeți serviciul. Prețul apare aici.”
- Chitanța: „CEREREA LC-… · PRIMITĂ” · „Consultantul confirmă prețul și pașii în cont. Plata după confirmarea consultantului.” · Primită → Se pregătește → Verificare → Gata în cont · [Urmăriți în cont] [Altă cerere]

## Contul (cont.html)
- **Intrare, pasul 1**: „Intrați în cont” · „Păstrați cazurile pe orice telefon. Fără parolă: vă trimitem un cod de 6 cifre.” · Adresa de e-mail · [Trimite codul] · „Puteți întreba și fără cont. Cazurile din acest browser trec în cont după intrare.”
- **Pasul 2**: „Am trimis un cod de 6 cifre la [e-mail]. Uitați-vă și în Spam.” · Codul din e-mail · [Intră în cont] · [Alt e-mail sau cod nou]
- **Erori**: „Scrieți o adresă de e-mail corectă.” · „Codul are 6 cifre.” · „Codul nu e corect sau a expirat. Verificați și încercați din nou.” · „Serverul nu răspunde. Încercați din nou.”
- **Gata**: „Sunteți în cont” · „Ați intrat ca [e-mail]. Cazurile din acest browser sunt acum în cont.” · „În cont: [e-mail] · Ieșire”
- **Fără cont** (bara din stânga): „Fără cont · Cazurile stau în acest browser · Intră în cont”
- **Caz**: oferta (ca în chat) sau „Serviciu cerut · [serviciu] · [preț] · Consultantul confirmă prețul și pașii. Plata după confirmarea consultantului.”
- **Memento**: „Termen: [dată]” · „Vreau un memento” [dată] [Amintiți-mi] · „Memento pe [dată] · Scoate” · „Cu cont, vă scriem pe e-mail în ziua aleasă. Fără cont, îl vedeți aici.”
- **Servicii și costuri**: Cerute / Propuse · „Nimic de plătit. Întrebările sunt gratuite.”
- **Sensibil**: „Caz sensibil. Asistentul nu răspunde. Consultantul preia cazul. Nu sunteți singur.”

## Cabinetul consultantului (admin.html, intern)
- **Prețuri (catalog)**: „Preț fix, nu pe oră. Gol = „[—]”. Clientul vede prețul înainte să ceară serviciul. Plata după confirmarea consultantului.” · coloane: Serviciu · Preț · Etichetă · Afișat · cerut (30 zile) · [Salvează] → „Salvat. Clienții văd prețul nou.”
- **Cod 2FA** (dacă e pornit): „Codul din aplicația de autentificare” · „Cod greșit. Încercați din nou.”
- Pe fiecare caz: „Ofertă: [serviciu] · [preț]” + „Propusă” / „Cerută de beneficiar” · „Din cazul LC-…”
