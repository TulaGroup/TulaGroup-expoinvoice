# ExpoLife – PROJECT_STATUS

_Laatst bijgewerkt: 29-11-2026 · Stap 1 klaar (samengevoegde versie) + iconenset + voorbereiding stap 2 · Concept • Demogegevens_

## Nieuw: kern betrouwbaar verbinden (opdracht 29-11-2026)
- **De echte ExpoLife-app (L01–L12, SR, Ilir-demo, V24, ExpoCore, overdracht Mike) staat niet in deze repository** en kon niet gekoppeld worden. Er is daarom geen vervangende app gebouwd.
- Opgeleverd: `kern/` = uitvoerbare specificatie (domeinregels geld, termijnen, acties, documenten met bronbewijs, rechten, delen met Sagor, taken, AI-context, eigen risico, herstel), **30/30 tests geslaagd** op referentieniveau. Plus `kern/SPECIFICATIE_EN_INVENTARIS.md` met inventaris, bevindingen (o.a. publieke blob-URL's in ExpoInvoice), status van de 16 acceptatieproeven en kostenhypothese € 4,99.
- Niets is echt geïntegreerd of in productie geverifieerd. Benodigd: de repository van de echte app (zie §10 van de specificatie).


## Nieuw: iconenset v1 (29-11-2026)
- **25 diensticonen in eigen ontwerp** (geen iconenbibliotheek, geen licentie nodig): de 12 modules, werk, zzp, Belastingdienst, Toeslagen, gemeente, CJIB, btw, "Sagor regelt het", Expo AI, kluis, agenda, scannen en privacy. Ook de interface-iconen zijn in dezelfde stijl opnieuw getekend.
- Stijl: 24px-raster, lijndikte 1,8, ronde uiteinden, **duotone** (lijn + vlak op 16%), op een zachte kleurtegel met verloop. Kleuren volgen je ontwerpbeeld (groen, roze, blauw, paars, oranje, cyaan, navy).
- In de demo vervangen: modules, toestemmingsdomeinen, profielen, brieven (per afzender een eigen icoon), kluis, Sagor-knop en de onderste balk.
- Losse bestanden voor de app en Figma: `iconen/tegel/*.svg` (48×48 met kleurtegel) en `iconen/lijn/*.svg` (24×24, neemt de tekstkleur over). Overzicht: `iconen/iconen.html`. Eén bron: `iconen/maak-iconen.py` maakt de SVG's en de iconen in de demo.
- Status: GEBOUWD; gecontroleerd op 64 px en 150 px en in de demo (alle tests groen). **Nog niet getest** op echte schermen en niet door een ontwerper beoordeeld. Een app-icoon (voor de App Store) is nog niet gemaakt.


Status-labels: **GEBOUWD** = bestaat en werkt · **GETEST** = automatisch of handmatig gecontroleerd · **ONTWERP** = alleen bedacht of nagebootst · **GEMELD** = staat in een andere sessie, niet in deze repository, niet door mij gecontroleerd.

---

## 0. Samenvoeging (29-11-2026)

Er waren twee versies van stap 1: deze (repo `expolife/`) en een versie uit een andere Claude-sessie (met daarnaast een iPhone-app). Op jouw verzoek zijn ze samengevoegd in **deze** demo, met informele aanspreekvorm in alle talen (je / ti / ти).

Overgenomen uit de andere versie:
- Modulesoverzicht met 12 modules (zoals in je ontwerpbeeld). Alleen Documenten werkt (opent de kluis); Gezondheid toont "Toestemming uit" zolang dat domein uit staat.
- Expo AI-paneel met voorbeeldgesprek (vooraf geschreven), knop "Naar zakelijke omgeving" (concept) en een plek voor partners (concept: partners krijgen nooit gegevens).
- Sagor-verzoek: versturen pas na **2** vinkjes (delen van deze ene brief + "Sagor stuurt eerst een voorstel met prijs").
- Voorbehoud "Uitleg, geen advies" **boven én onder** elke uitleg.
- 2 voorbeelddocumenten in de kluis (huurcontract, loonstrook), zonder uitleg.
- Vertaalcontrole: knop **Lijst** in de gele balk toont alle ⚑-zinnen met de NL-bron ernaast.
- **Algemene termijnenwet**: bezwaar- en beroepstermijnen die op een zaterdag, zondag of feestdag eindigen, schuiven op naar de eerstvolgende werkdag. De app zegt dat erbij. (De andere versie koos demodata waarbij dit niet voorkwam; hier is het echt in de logica gebouwd.)

Behouden uit deze versie: 5 voorbeeldbrieven, profiel → "Voor jou", delen met ExpoInvoice alleen per document, .ics-export, woordenlijst, testscript, rekenmodel.

**Niet samengevoegd: de iPhone-app (`expolife-app/`).** Die bestaat alleen in de andere sessie en staat niet in deze repository. Zie §5.

---

## 1. Wat er staat (in `expolife/`)

| Bestand | Wat | Status |
|---|---|---|
| `expolife-demo.html` | Klikbare demo, één bestand, inline CSS/JS, geen CDN's, geen netwerkverkeer | GEBOUWD, GETEST |
| `expolife-rekenmodel.xlsx` | Rekenmodel: aannames (geel), uitkomsten 250/1.000/5.000, gevoeligheid | GEBOUWD, formules GETEST |
| `expolife-woordenlijst.xlsx` | 33 vaktermen NL/EN/SQ/MK met kolommen voor de controleur | GEBOUWD, NIET gecontroleerd |
| `GEBRUIKERSTEST.md` | Script gebruikerstest met scorekaart en beslisregels | ONTWERP |
| `kern/` | Uitvoerbare specificatie + 30 tests + specificatiedocument | Lokaal getest (referentie) |
| `iconen/` | Iconenset v1: 25 SVG-tegels, 25 lijniconen, overzichtspagina, generator | GEBOUWD |
| `PROJECT_STATUS.md` | Dit bestand | – |

### Kernflow in de demo

| # | Stap | Werkt in de demo | ONTWERP |
|---|---|---|---|
| 1 | Onboarding | Taal SQ/MK/NL/EN; profiel (werknemer/zzp/gezin/huurder); toestemming per domein, gezondheid standaard UIT | – |
| 2 | Brief scannen | 5 voorbeeldbrieven: voorlopige aanslag IB, terugvordering zorgtoeslag, gemeentebelastingen + WOZ, CJIB-verkeersboete, btw-herinnering (zzp). Passende brieven bovenaan met "Voor jou" | Camera/bestand: alleen melding, geen OCR |
| 3 | Uitleg | Wat is dit / wat moet ik doen / vóór welke datum / wat als ik niets doe; bronnen; voorbehoud boven en onder; originele NL-brief | Vooraf geschreven, geen AI |
| 4 | Agenda | Deadline + herinnering 1/3/7 dagen; **.ics-export naar telefoonagenda werkt echt**; termijnenwet in de datums | Geen pushmeldingen |
| 5 | Laat Sagor dit regelen | Wat wel/niet gedeeld wordt; 2 vinkjes; komt in toegangslog | Er wordt niets verstuurd |
| 6 | Paywall | 1e uitleg gratis; daarna Basis €4,99 / Plus €9,99 / Gezin €14,99 | Geen betaling |
| 7 | Mijn kluis | Standaard privé; delen per document (Sagor / partner / ExpoInvoice) met vinkje; stoppen; toegangslog; voorbeelddocumenten | Geen versleuteling; opslag in de browser |
| + | Modules | 12 modules, Expo AI-voorbeeld, zakelijke omgeving, partners | Alles behalve Documenten is concept |
| + | Privacy | Toestemmingen en profiel wijzigen, vertaalcontrole, demo resetten | – |

### Vertalingen
- Alle teksten in SQ, MK, NL en EN, **informeel** (je / ti / ти).
- ⚑-markering (vlaggetje rechtsboven) + **Lijst** met NL-bron: nu **28 zinnen in SQ, 26 in MK, 1 in EN**. Vooral fiscale termen en mannelijk/vrouwelijk vormen.
- Nederlandse vaktermen (Belastingdienst, toeslag, WOZ, zzp, bezwaar) staan in de tekst of tussen haakjes, zodat je ze in de brief herkent.

---

## 2. Rekenmodel

Uitkomsten met de standaard-**aannames** van dit model (geen metingen):

| | 250 | 1.000 | 5.000 betalers |
|---|---|---|---|
| Maandmarge vóór marketing | −€ 1.353 | € 2.088 | € 20.442 |
| Maandmarge na marketing (alleen opzeggers vervangen) | −€ 3.436 | −€ 6.245 | −€ 21.225 |
| Extra Sagor-omzet per maand (apart) | € 143 | € 570 | € 2.850 |

LTV € 45,88 · CAC € 83,33 · LTV/CAC 0,55 · terugverdientijd 18,2 maanden.

**Verschil met de andere versie.** Die kwam uit op LTV ± € 50, CAC € 38,75, LTV/CAC 1,3 en quitte na marketing rond 1.100 betalers. Het verschil zit in de aannames, vooral de wervingskosten (marketing per download × conversie). Beide zijn schattingen. Het model rekent alles door; zet in tabblad *Aannames* de getallen die jij gelooft, en meet ze in stap 2 (zie `GEBRUIKERSTEST.md`).

Gezamenlijke conclusie van beide versies: **betaalde advertenties zijn bij deze prijzen het risico.** De app moet het hebben van goedkope werving (Sagor-klanten, community, mond-tot-mond), een lange abonnementsduur en een goede conversie.

---

## 3. Wat er getest is

**GETEST – automatisch (Playwright, Chromium, 390×844), in alle 4 talen:**
onboarding → brief → uitleg → agenda + herinnering → .ics-export → Sagor-verzoek (knop uit met 0 en met 1 vinkje, aan met 2) → paywall → pakket → CJIB- en btw-brief (incl. zakelijke melding) → delen met ExpoInvoice/partner, stoppen → modules (Expo AI-voorbeeld, Documenten opent kluis, voorbeelddocumenten aanwezig) → privacy, domein uit blokkeert brief → ⚑-lijst.
Daarnaast: geen ontbrekende vertaalsleutels, geen JS-fouten, **geen netwerkverzoeken**, geen horizontale scroll, `<a>` alleen voor bronlinks. Termijnenwet: in de testdata eindigt de bezwaartermijn zorgtoeslag op 1 januari 2027 → schuift correct op naar maandag 4 januari 2027; Pasen 2027 correct berekend (28 maart).
Rekenmodel: 91 formules, 0 fouten (LibreOffice).

**NIET GETEST:** echte telefoon; schermlezer; moedertaalcontrole SQ/MK; fiscale inhoud door Sagor; bronlinks (wetten.overheid.nl en belastingdienst.nl waren vanuit de bouwomgeving geblokkeerd; BWBR-nummers komen uit mijn eigen kennis). Termijnenwet: Goede Vrijdag zit er bewust niet in, en betaaltermijnen (aanslag, CJIB-vervaldatum) schuiven niet mee. Beide nog te controleren.

---

## 4. Wat er nog niet is
Geen echte OCR/AI, backend, accounts, versleutelde opslag, betalingen, pushmeldingen, Sagor-koppeling of consent-log op een server. Geen DPIA. Let op: brieven bevatten vaak een **BSN**. De fase 1-scaffold is niet aangeraakt (en staat ook niet in deze repository).

---

## 5. iPhone-app uit de andere sessie (GEMELD, niet in deze repo)

Volgens de status van de andere sessie bestaat er een map `expolife-app/` met een Expo-app (React Native + TypeScript + Expo Router) met dezelfde flow, echte lokale meldingen, kluis met camera/foto/pdf en een webexport die headless getest is. **Die code staat niet in deze repository, dus ik kan hem niet controleren of samenvoegen.** Om hem toe te voegen: laat die sessie de map pushen (naar deze repo of een eigen branch), of stuur de bestanden hierheen. Daarna haal ik de teksten en de flow gelijk met deze demo (5 brieven, 2 vinkjes, termijnenwet, informeel).

Wat jij volgens die sessie zelf moet regelen voor TestFlight: Apple Developer Program (€ 99/jaar, liefst als organisatie met D-U-N-S), een Expo-account of een Mac, bundle-id en app-naam, privacybeleid- en support-URL, en de afspraken in App Store Connect voor abonnementen. Later voor Android: Google Play Console.

---

## 6. Voorstel stap 2 (valideren vóór doorbouwen, ± 4–6 weken)
1. **Vertaal- en inhoudscheck:** moedertaalspreker SQ + MK (met `expolife-woordenlijst.xlsx` en de ⚑-lijst); fiscalist Sagor controleert de 5 uitleggen en de bronlinks.
2. **Gebruikerstest:** 10–15 mensen uit de doelgroep met `GEBRUIKERSTEST.md`; uitkomsten in het rekenmodel.
3. **Werving meten:** landingspagina in 4 talen + kleine advertentietest om de echte CAC te meten. *Externe dienst → eerst jouw akkoord.*
4. **Proef AI-uitleg:** 20 geanonimiseerde brieven door OCR + taalmodel met de kennisbank van AI – Accountant Sagor; meet juistheid en kosten per brief. *API-sleutel → eerst jouw akkoord.*
5. **Besluit:** model bijwerken; dan kiezen tussen doorbouwen op de iPhone-app (Expo) en/of de fase 1-scaffold. Parallel: DPIA, verwerkingsverantwoordelijke en verwerkersovereenkomst met Sagor.

Modules blijven concept tot bewezen is dat de brievenflow betaald wordt.

---

## 7. Open vragen aan Agim (max. 5)
1. **Vertaling:** wie controleert de ⚑-zinnen in SQ en MK? (Aanspreekvorm is nu informeel, zoals je koos.)
2. **Sagor:** wat kost een IB-aangifte nu, hoeveel korting krijgen Plus en Gezin, en kan Sagor beloven binnen 2 werkdagen te reageren en de kosten vooraf te noemen?
3. **Gezin:** voor hoeveel personen (demo zegt nu 5), en krijgt elk gezinslid een eigen kluis, ook afgeschermd van de partner?
4. **Gratis laag:** één gratis uitleg voor altijd, of bijvoorbeeld één per maand?
5. **Verkoop en privacy:** alleen via App Store/Google Play of ook via het web (scheelt 15% commissie), en wie wordt verwerkingsverantwoordelijke: Tula Group of Sagor?
