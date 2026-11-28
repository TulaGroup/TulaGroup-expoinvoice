# ExpoLife – PROJECT_STATUS

_Laatst bijgewerkt: 28 november 2026 • Stap 1: klikbare demo + rekenmodel_

Status-labels in dit document:
**GEBOUWD** = bestaat en werkt · **GETEST** = automatisch of handmatig gecontroleerd · **ONTWERP** = alleen bedacht of nagebootst, werkt niet echt.

---

## 1. Wat er nu staat

| Onderdeel | Bestand | Status |
|---|---|---|
| Klikbare demo van de kernflow | `expolife-demo.html` | GEBOUWD, GETEST (automatisch, zie §3) |
| Rekenmodel abonnementen + Sagor | `expolife-rekenmodel.xlsx` | GEBOUWD, formules GETEST (91 formules, 0 fouten) |
| Dit statusdocument | `PROJECT_STATUS.md` | – |

De demo is één zelfstandig HTML-bestand: alleen inline CSS en JS, geen CDN's, geen netwerkverkeer, geen AI-calls, geen API-sleutels. Openen = dubbelklikken (of op de telefoon via AirDrop/mail openen). Bovenin staat steeds het label "Concept • Demogegevens".

### Kernflow in de demo

| # | Stap | Wat werkt in de demo | Wat is ONTWERP |
|---|---|---|---|
| 1 | Onboarding | Taalkeuze SQ/MK/NL/EN; profiel (werknemer/zzp/gezin/huurder, meerdere tegelijk); toestemming per levensdomein, **gezondheid standaard UIT** | Profiel stuurt nu alleen kleine hints ("Voor jou"-labels) |
| 2 | Brief scannen | 3 voorbeeldbrieven: voorlopige aanslag IB (Belastingdienst), terugvordering zorgtoeslag (Dienst Toeslagen), gemeentelijke belastingen + WOZ-beschikking (gemeente Den Haag) | Foto/bestand-knoppen tonen alleen een melding; geen OCR, geen upload |
| 3 | Uitleg in eigen taal | Vier vaste blokken: wat is dit / wat moet ik doen / vóór welke datum / wat als ik niets doe. Bronnen + voorbehoud "Uitleg, geen advies. Regels kunnen wijzigen." Originele brief (NL) uitklapbaar | Uitleg is vooraf geschreven, niet door AI gegenereerd |
| 4 | Agenda + herinnering | Deadline toevoegen, herinnering 7/3/1 dag vooraf kiezen, **export naar telefoonagenda (.ics) werkt echt** (incl. alarm) | In-app pushherinneringen worden niet verstuurd |
| 5 | "Laat Sagor dit regelen" | Overzicht wat wel/niet gedeeld wordt, verzendknop staat uit tot het vinkje voor expliciete toestemming is gezet; komt in toegangslog van het document | Er wordt niets verstuurd; geen koppeling met Sagor |
| 6 | Paywall | Eerste uitleg gratis; tweede brief → keuze Basis €4,99 / Plus €9,99 / Gezin €14,99 | Geen betaling; "kiezen" zet het pakket alleen lokaal aan |
| 7 | Mijn kluis | Documenten standaard "Privé"; delen per document (Sagor of partner) met toestemmingsvinkje; delen stoppen; toegangslog per document | Geen echte opslag/versleuteling; alles staat in de browser (localStorage) |
| + | Privacy-scherm | Toestemmingen en profiel aanpassen, demo resetten. Domein uitzetten blokkeert het lezen van brieven uit dat domein | – |

Data blijft in de browser van de gebruiker (localStorage) zodat de demo na herladen dezelfde stand heeft. "Demo opnieuw starten" wist alles.

### Spelregels – hoe de demo ze toont
- **Privé blijft privé:** niets wordt automatisch gedeeld; elke deelactie vraagt een vinkje per document en staat in het toegangslog.
- **AI legt uit, beslist niet:** zichtbaar onder elke uitleg ("AI legt uit, maar beslist niet en betaalt niets").
- **Primaire bronnen:** elke uitleg verwijst naar Belastingdienst / overheid.nl / wetten.overheid.nl (AWR, Awir, Awb art. 6:7, Wet WOZ, Invorderingswet 1990).

### Vertalingen
- Alle teksten (UI én uitleg van de 3 brieven) staan in SQ, MK, NL en EN.
- **Twijfelzinnen zijn gemarkeerd.** Klik op het vlaggetje ⚑ rechtsboven (of Privacy → Vertaalcontrole): twijfelachtige zinnen worden geel. Nu gemarkeerd: 17 sleutels in SQ, 15 in MK, 1 in EN. Vooral de fiscale termen: *voorlopige aanslag*, *terugvordering*, *bezwaar*, *aanmaning/dwangbevel*, *WOZ-beschikking*, plus mannelijk/vrouwelijk vormen (I/e punësuar, Вработен/а).
- Albanees is geschreven in standaard-Albanees; Macedonisch in het Cyrillisch.
- Nederlandse vaktermen (Belastingdienst, toeslagen, Mijn Belastingdienst, zzp, WOZ, UWV) zijn bewust onvertaald gelaten, zodat gebruikers ze herkennen op hun brieven.
- Datums in SQ/MK gebruiken eigen maandnamen in de code, omdat niet elke browser die talen kent.

---

## 2. Rekenmodel – eerste uitkomsten (met de standaard-aannames)

Alle invoer staat op tabblad **Aannames** (gele cellen, blauwe tekst), met per regel of het een **AANNAME**, **GEBRUIKERSINPUT** of **FEIT** is. Uitkomsten staan op **Uitkomsten**: per betaler, LTV/CAC/terugverdientijd, maandmarge bij 250/1.000/5.000 betalers, Sagor-omzet apart, en een gevoeligheidstabel (conversie × abonnementsduur).

Extra aannames die nodig waren en niet in de opdracht stonden (graag controleren): btw 21% zit in de prijzen, activatie download → eerste brief 40%, 2 actieve gratis gebruikers per betaler, support €0,40 per betaler, vaste kosten €2.500 per maand, Sagor-tarief IB-aangifte €95 met 20% korting voor Plus en Gezin.

| Uitkomst (standaard-aannames) | Waarde |
|---|---|
| Gemiddelde prijs incl. btw (mix 50/35/15) | € 8,24 |
| Netto per betaler (na btw en 15% commissie) | € 5,79 |
| Contributiemarge per betaler per maand | € 4,59 |
| LTV (contributiemarge × 10 maanden) | € 45,88 |
| CAC (€2 per download, 40% activatie × 6% conversie) | € 83,33 |
| LTV / CAC | 0,55x |
| Terugverdientijd | 18,2 maanden (langer dan de looptijd van 10 maanden) |

| Maandmarge | 250 | 1.000 | 5.000 betalers |
|---|---|---|---|
| Vóór marketing | −€ 1.353 | € 2.088 | € 20.442 |
| Na marketing (alleen opzeggers vervangen) | −€ 3.436 | −€ 6.245 | −€ 21.225 |
| Extra Sagor-omzet per maand (apart) | € 143 | € 570 | € 2.850 |

**Eerlijke lezing:** zonder betaalde marketing is de app vanaf ongeveer 550 betalers winstgevend. **Met betaalde advertenties van €2 per download verdien je een klant bij deze aannames niet terug.** Het businessmodel hangt dus vooral af van goedkope klantenwerving (bestaande Sagor-klanten, community, mond-tot-mond) en van conversie en abonnementsduur. In de gevoeligheidstabel kom je bij 1.000 betalers pas rond 10% conversie en 24 maanden looptijd boven nul. Dit zijn aannames, geen metingen. Stap 2 moet juist deze drie getallen meten.

---

## 3. Wat er getest is (en wat niet)

**GETEST – automatisch (Playwright + Chromium, telefoonformaat 390×844):**
- Volledige flow in alle 4 talen: onboarding → brief → uitleg → agenda → Sagor-verzoek → paywall bij 2e brief → pakket kiezen → herinnering wijzigen → .ics-export → delen stoppen/starten in kluis → domein uitzetten blokkeert brief → domein weer aanzetten.
- Gezondheid staat standaard uit; Sagor-verzoek en delen zijn uitgeschakeld zonder toestemmingsvinkje.
- Elke taal heeft precies dezelfde sleutels als NL (geen ontbrekende vertalingen); geen JavaScript-fouten; **geen enkel netwerkverzoek**; geen horizontale scroll; de enige `<a>`-elementen zijn bronlinks, alle acties zijn `<button>`.
- Rekenmodel: herberekend in LibreOffice, 91 formules, 0 fouten; uitkomsten met de hand nagerekend (o.a. gevoeligheidstabel).

**NIET GETEST:**
- Op een echte iPhone/Android (alleen gesimuleerd telefoonformaat in Chromium).
- Met een schermlezer (wel: echte knoppen, `aria-pressed`/`role=switch`, labels).
- Vertalingen door een moedertaalspreker – **nodig vóór er iemand uit de doelgroep naar kijkt.**
- **Bronlinks:** wetten.overheid.nl en belastingdienst.nl waren niet bereikbaar vanuit de bouwomgeving. De BWBR-nummers (AWR BWBR0002320, Awir BWBR0018472, Awb BWBR0005537, Wet WOZ BWBR0007119) zijn uit mijn kennis en moeten nog worden aangeklikt. Belastingdienst-links verwijzen nu naar de homepage met een zoekterm, niet naar een diepe pagina.
- Inhoud van de uitleg is algemeen en volgens mij juist (bezwaartermijn 6 weken, aanmaning/dwangbevel, verrekening door Toeslagen, WOZ telt mee voor de maximale huur), maar is **niet gecontroleerd door een fiscalist van Sagor.**

---

## 4. Wat er nog niet is

- Geen echte OCR/AI, geen backend, geen accounts, geen echte opslag of versleuteling, geen betalingen, geen pushberichten, geen koppeling met Sagor.
- De bestaande fase 1-scaffold (Next.js, Prisma, Auth.js, enz.) is **niet gebruikt**, zoals gevraagd. Let op: in deze repository (`TulaGroup-expoinvoice`) staat alleen `expoinvoice_vercel_ready/` (een ExpoInvoice-project met Pages Router). De ExpoLife-scaffold die je noemt heb ik hier niet gevonden.
- Geen DPIA of privacyverklaring. Brieven bevatten vaak een **BSN**: dat vraagt extra maatregelen zodra er echte brieven binnenkomen.
- De 12 modules uit het toekomstconcept (Geld, Gezin, Wonen, Gezondheid, …) zitten alleen als *toestemmingsdomeinen* in de demo, niet als aparte modules.

---

## 5. Voorstel voor stap 2: valideren vóór doorbouwen (± 4–6 weken)

1. **Vertaal- en inhoudscheck (week 1).** Moedertaalspreker SQ + MK met kennis van NL-belastingtermen; fiscalist Sagor controleert de 3 uitleggen + bronlinks. Woordenlijst (NL ↔ SQ ↔ MK) vastleggen voor alle volgende teksten.
2. **Gebruikerstest met de demo (week 1–3).** 10–15 mensen uit de doelgroep, bij voorkeur bestaande Sagor-klanten. Meten: begrijpen ze de uitleg, welke brieven krijgen ze het vaakst, zouden ze €4,99/€9,99 betalen, vertrouwen ze de kluis, willen ze het "Laat Sagor dit regelen"-verzoek.
3. **Werving meten (week 2–5).** Eenvoudige landingspagina in 4 talen met wachtlijst; kleine advertentietest (bijv. €300–500) om de echte kosten per aanmelding te meten. Dit vervangt de belangrijkste aanname in het model (CAC). *Vraagt advertentieaccount/externe dienst → eerst jouw akkoord.*
4. **Technische proef AI-uitleg (week 3–5).** 20 geanonimiseerde echte brieven door OCR + taalmodel, met de kennisbank van AI – Accountant Sagor als bron. Meten: juistheid, kosten per brief (vervangt "AI-kosten per gebruiker"), en hoe vaak de AI moet zeggen "dit weet ik niet zeker → Sagor". *Vraagt een API-sleutel → eerst jouw akkoord.*
5. **Besluitmoment.** Model bijwerken met gemeten conversie, CAC en AI-kosten. Pas dan kiezen: doorbouwen op de fase 1-scaffold (eerst lokaal laten draaien en testen) als PWA of native app, en of je via de app store of via het web verkoopt.

Parallel: DPIA starten (BSN, gezondheid als bijzonder persoonsgegeven), bepalen wie verwerkingsverantwoordelijke is (Tula Group of Sagor), en een verwerkersovereenkomst voor het delen met Sagor.
