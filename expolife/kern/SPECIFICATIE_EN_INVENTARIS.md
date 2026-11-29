# ExpoLife – Kern betrouwbaar verbinden: inventaris, specificatie en testbewijs

_29 november 2026 · bij opdracht "privédocumenten, geldzaken en acties betrouwbaar verbinden" · Concept • synthetische gegevens_

## 0. In één alinea

**De ExpoLife-app waar de opdracht over gaat, is in deze sessie niet beschikbaar.** Het gaat om de negen domeinen L01–L12, de talen NL/EN/MK/SQ/SR, de demo met Ilir Berisha, V24, ExpoCore, en de bestanden `17_Moduleindeling_v2.json`, `26_Fase7_HQ_Life_eindcontrole.md`, `8_Prompt_Modulenamen.md` en de overdracht aan Mike. Die zijn niet gevonden in deze repository, niet via code search in de TulaGroup-organisatie, en het koppelen van de andere twee TulaGroup-repositories (`expoinvoice`, `fixle-connec`) werd door de omgeving geweigerd.

Volgens de opdracht heb ik daarom **geen vervangende app** gebouwd. In plaats daarvan heb ik dit opgeleverd:

1. een feitelijke inventaris van wat hier wél staat;
2. een **uitvoerbare specificatie**: een domeinbibliotheek zonder afhankelijkheden (`expolife/kern/src`) met **30 slagende tests**, die de regels uit gebied 1–8 vastlegt in code die je kunt overnemen;
3. de status van alle 16 acceptatieproeven, eerlijk gesplitst in "op referentieniveau getest" en "niet uitgevoerd";
4. een kostenhypothese voor € 4,99;
5. één concrete vraag om de ontbrekende bron (§10).

---

## 1. Inventaris (feitelijk vastgesteld)

### 1.1 Gezochte bronnen

| Bron uit opdracht | Gevonden? | Hoe gezocht |
|---|---|---|
| ExpoLife-app (L01–L12, SR, Ilir, V24) | **Nee** | Repo doorzocht; `gh api search/code` op "Berisha", "ExpoLife", "Moduleindeling", "ExpoCore" in org TulaGroup: 0 resultaten |
| `17_Moduleindeling_v2.json`, `26_Fase7_HQ_Life_eindcontrole.md`, `8_Prompt_Modulenamen.md` | **Nee** | Bestandssysteem (`find /`) en code search |
| Overdracht aan Mike | **Nee** | Idem; daarom aanvulling in §11 |
| Repo `TulaGroup/expoinvoice` (privé, laatste push 29-10-2025) | Bestaat; **niet ingezien** | Koppelen geweigerd door de omgeving |
| Repo `TulaGroup/fixle-connec` (privé) | Bestaat; **niet ingezien** | Idem |
| `expolife-app/` (Expo, iPhone) uit eerdere sessie | **Nee** | Alleen gemeld in geplakte status |

### 1.2 Wat hier wél staat

| Onderdeel | Route / bestand | Functie | Bron / opslag | Bevoegdheden | Vastgesteld gedrag | Tekortkoming | Geplande wijziging |
|---|---|---|---|---|---|---|---|
| ExpoLife klikdemo | `expolife/expolife-demo.html` | Kernflow (brief → uitleg → agenda → Sagor → kluis) | **Alleen browser-localStorage** | Geen accounts; "privé" is alleen een label | Werkt als demo; 4 talen (geen SR) | Geen authenticatie; op een gedeeld toestel ziet de volgende gebruiker de vorige stand; geen bronhash/versies | Blijft demo. **Niet** gebruiken voor echte gegevens |
| ExpoInvoice (zakelijk) | `expoinvoice_vercel_ready/` (Next.js 14, Pages Router) | Facturen, bonnen, ritten | PostgreSQL (Prisma) + Vercel Blob | NextAuth credentials, JWT; lijsten gefilterd op `token.sub` | Code gelezen, **niet gedraaid** | Zie P1-bevindingen; dit is zakelijk, geen ExpoLife | Niet gewijzigd: buiten scope ExpoLife |
| Kern-referentie (nieuw) | `expolife/kern/` | Uitvoerbare specificatie gebied 1–8 | Geheugen (geen opslag, geen netwerk) | Policy-functies | 30/30 tests slagen (Node 22) | Geen echte DB, auth, OCR, AI of meldingen | Over te nemen in de echte app |

Statusniveaus in dit document: **demo** · **aanwezig in code** · **lokaal getest** · **echt geïntegreerd** · **in productie geverifieerd**. Op dit moment staat niets op "echt geïntegreerd" of "in productie geverifieerd".

---

## 2. Bevindingen en prioriteiten

| Prio | Bevinding | Waar | Gevolg | Voorstel |
|---|---|---|---|---|
| **P0** | De echte ExpoLife-code is niet beschikbaar | – | Geen inspectie, geen integratietest mogelijk | Bron aanleveren (§10) |
| **P0** | De klikdemo bewaart alles in browseropslag, zonder accounts | `expolife-demo.html` | Wisselen van gebruiker op hetzelfde toestel toont oude gegevens | Alleen synthetische gegevens; zo staat het ook gelabeld |
| **P1** | Bonnen worden opgeslagen met `access: "public"` in Vercel Blob en als publieke URL teruggegeven | `expoinvoice_vercel_ready/pages/api/receipts.js` | Wie de URL heeft, kan het bestand openen; intrekken is onmogelijk. **Als ExpoCore deze opslag hergebruikt voor ExpoLife, schendt dat gebied 1, 2 en 6.** | Privé-opslag plus korte, gecontroleerde downloadtokens (zie `sharing.mjs` → `redeem`) |
| P1 | De oorspronkelijke bestandsnaam staat in het opslagpad; er is geen groottelimiet en het type is altijd `octet-stream` | idem | Gevoelige bestandsnamen in URL's en logs; geen begrenzing | Willekeurige ID als pad, groottelimiet, typecontrole (`documents.mjs`) |
| P1 | Standaardwachtwoord `password123` in de seed en de README | `api/admin/seed.js`, README | Zwakke standaardaccounts | Verplicht eigen wachtwoord; seed alleen lokaal |
| P2 | Factuurtotaal als `Float`; factuurnummer via `count + 1` | `api/invoices.js` | Afrondingsfouten; dubbele nummers bij gelijktijdige aanmaak | Centen als integer; unieke reeks of transactie |
| P2 | Prijsmodel verschilt per bron | Opdracht: Basis gratis + Premium € 4,99. Demo: Basis € 4,99 / Plus € 9,99 / Gezin € 14,99 | Verwarring bij pilot | **Niet gewijzigd** (opdracht verbiedt dat); jij kiest |
| P2 | Domeinen en talen verschillen | Opdracht: 9 domeinen, SR erbij. Demo: 12 modules, geen SR | Demo is geen bron voor de echte app | Demo los houden van de echte app |

ExpoInvoice heb ik bewust **niet** aangepast: de opdracht beperkt wijzigingen buiten ExpoLife tot noodzakelijke gedeelde voorzieningen. Of ExpoInvoice-opslag de "ExpoCore"-opslag is, kan ik zonder de echte code niet vaststellen.

---

## 3. Schermlocaties (op te nemen in de bestaande navigatie)

Zonder de echte navigatie kan ik dit niet op routes zetten. Hieronder de koppeling met de functies in de referentie. Eerst moet bevestigd worden dat elk van deze onderdelen al bestaat; er komt geen tweede kluis, takenlijst of toestemmingssysteem.

| Gebied | Schermlocatie (uit opdracht) | Referentiefuncties |
|---|---|---|
| 1 Privéscope | Profiel, Privacy & delen, Gezin; alle routes | `authz.can / visible / count / ownerFromRequest` |
| 2 Documenten | Privédocumenten → upload, viewer (Overzicht/Gegevens/Acties/Document) | `DocumentStore.upload / addVersion / recordExtraction / correct / effective` |
| 3 Acties | Start/Mijn Actieplan, tab Acties, meldingsinstellingen | `ActionStore.*`, `dispatchDue`, `dates.reminderInstants` |
| 4 Geld | Geld → maandbudget, vaste lasten, transacties, jaaroverzicht | `money.monthlyOverview / yearTotal / convert`, `eigenrisico` |
| 5 AI-coach | Expo AI en uitleg bij document/geld/actie | `ai.buildContext / authorizeToolCall / answerFrame / cacheKey` |
| 6 Delen | Geld → Jaaroverzicht → Delen; Privacy & delen | `ShareService.*`, `scanShareContent` |
| 7 Start/taal | Startpagina, navigatie, bevestigingen | (UI; niet in referentie) |
| 8 Verwerking | Gebruiksoverzicht, taakbewaking | `TaskQueue`, `UsageBudget`, `restore.reconcileAfterRestore` |

---

## 4. Gegevensmodel en rechtenstromen (specificatie)

```
Persoon(id) ─┬─ Werkruimte(persoonlijk)          eigenaar = Persoon
             └─ Huishoudlid(huishoudenId, rol)    geeft GEEN rechten op persoonlijke objecten
Document(id, eigenaar, werkruimte, scope: persoonlijk|huishouden, verwijderd, quarantaine)
  └─ Versie(n, hash, mime, status: ontvangen|verwerken|gereed_voor_controle|gedeeltelijk_gelezen|onleesbaar|mislukt)
       ├─ Extractie(extractor, versie, tijd, velden[{veld, waarde, bron{documentId, versie, hash, pagina, passage}, status}])
       └─ Correctie(veld, oud, nieuw, door, tijd)               // brontekst blijft ongewijzigd
Actie(id, eigenaar, bron{documentId, versie}, handeling, reden, termijn(kalenderdatum), status, bevestigdVoor{kritische velden})
  └─ Herinnering(sleutel, lokaleDatum, tijd, tijdzone, utc, status, aflevering: niet_verstuurd|aangeboden_aan_provider|afgeleverd)
Transactie(id, rekening, bankId, datum, bedragCents, valuta, categorie, parentId?, kind?)
Momentopname(id, eigenaar, overzichtId, periode, inhoud(bevroren), hash, bronVersies)
Deelrecht(id, momentopname, ontvanger, rechten, eindTijd(verplicht), status: actief|verlopen|ingetrokken|herbevestiging_nodig)
Taak(id, idempotentiesleutel, eigenaar, soort, invoerVersie, extern, status, poging(fencing), leaseTot)
Journaal(verwijderd/ingetrokken, objectId, tijd)               // apart van back-ups, voor herstel
```

**Rechtenstroom (elk verzoek):** sessie (server) → `subject` → `can(subject, actie, object)` → pas dan gegevens. Dat geldt ook voor lijsten, zoeken, tellingen, downloads, export, AI-context, cache en achtergrondtaken. Rollen werkgever, HQ, support, platform en kantoor geven **nooit** inhoudsrechten. Vóór een externe verwerker en vóór het vrijgeven van een taakresultaat wordt het recht opnieuw gecontroleerd.

**Deelstroom naar Sagor:** jaaroverzicht → `createSnapshot` (bevroren, met hash) → gebruiker bekijkt de inhoud en `scanShareContent` meldt BSN, medische termen en namen van gezinsleden → `share` (gebonden aan hash, ontvanger, rechten en einddatum) → elke toegang gaat via `access` met **servertijd** → downloaden alleen met een token van 60 seconden dat bij inwisselen opnieuw wordt gecontroleerd.

**Wat ik niet kan vaststellen:** wie technisch platte tekst kan lezen in de database, de bestanden, de back-ups en de sleutels van de echte app. Er is geen end-to-end-versleuteling aangetoond, en die mag dus ook niet beloofd worden. Zolang dit onbekend is: **alleen synthetische gegevens in de pilot**.

---

## 5. Regels per gebied (vastgelegd in de referentie)

| Gebied | Belangrijkste regels | Module |
|---|---|---|
| 1 Privéscope | Eigenaar uit sessie, niet uit browser; huishouden alleen voor expliciet gedeelde onderdelen en handelingen; tellingen via hetzelfde filter | `authz.mjs` |
| 2 Documenten | Max. 15 MB, alleen pdf/jpg/png; elke extractie met hash, pagina en passage; ambigue datum, tegenstrijdig bedrag, ontbrekende valuta of passage → `controle_nodig`; correctie als "door gebruiker gecontroleerd", niet als bewezen; nieuwe versie overschrijft niets; gelijke hash = melding, geen verwijdering, nooit tussen personen | `documents.mjs`, `dates.parseDocumentDate` |
| 3 Acties | 8 statussen met toegestane overgangen; "met bewijs" alleen met passend bewijstype; idempotente aanmaak; herinneringen pas na bevestiging, als kalenderdatum plus lokale tijd in een IANA-tijdzone; stoppen bij afronden of annuleren; termijnwijziging = herplannen zonder dubbel versturen; wijziging van handeling, bedrag of ontvanger = opnieuw bevestigen; meldingstekst zonder inhoud | `actions.mjs`, `dates.mjs` |
| Termijnen | Relatieve termijn zonder uitgangsdatum = `onbepaald`; wettelijke termijn plus Algemene termijnenwet (weekend en feestdagen; Goede Vrijdag bewust niet opgenomen, juridisch te controleren); regel en bron worden meegegeven | `dates.computeDeadline / applyAtw` |
| 4 Geld | Integer-centen; herimport ontdubbeld op bank-ID; eigen overboeking alleen met beide kanten, anders "onzeker"; creditcardafrekening niet dubbel; terugbetaling verlaagt de uitgave en is geen inkomen; splitsing: onderdelen tellen en afwijking wordt gemeld; betaald verzoek telt niet als gepland; valuta's nooit opgeteld, omrekenen alleen met koers, bron en datum; ontbrekende rekening of maand → saldo `null` | `money.mjs` |
| Eigen risico | Zorgnota = voorlopig; verzekeraarsafrekening = afgerekend en vervangt dezelfde declaratie; onbekende grondslag blijft "onbekend"; geen medische details | `eigenrisico.mjs` |
| 5 AI | Context alleen uit `visible()`; relevante passages, en uitzonderingen ("tenzij", bedragen, "uiterlijk") gaan mee; nooit de hele kluis; tools via een allowlist **in code**, alleen bij intentie van de gebruiker; documenttekst is data; antwoordstructuur bron / berekend / interpretatie / ontbreekt / volgende stap; cachesleutel bevat eigenaar, toegang, bronversies, regels, taal, model en prompt; ongeldig maken bij wijziging | `ai.mjs` |
| 6 Delen | Zie §4 | `sharing.mjs` |
| 8 Taken | Atomaire claim; lease met heartbeat; fencing verwerpt late resultaten; externe timeout → `uitkomst_onbekend`, niet herhalen; intrekken → blokkeren of annuleren; budget vooraf reserveren, geen betaalde uitbreiding; herinneringen vallen buiten het AI-budget | `tasks.mjs` |
| Herstel | Verwijder- en intrekjournaal opnieuw toepassen; objecten zonder betrouwbare verwijderstatus → quarantaine; actieve deelrechten → `herbevestiging_nodig` | `restore.mjs` |

---

## 6. Acceptatieproeven (status)

Legenda: **R** = op referentieniveau getest (domeinlogica, geheugen, geen echte DB, auth, OCR, AI of meldingen) · **N** = niet uitgevoerd, want daarvoor is de echte app nodig. *Niet uitgevoerd is niet geslaagd.*

| # | Proef | Status | Invoer | Verwacht | Werkelijk resultaat | Bewijs | Beperking |
|---|---|---|---|---|---|---|---|
| 1 | Complete documentstroom | **R** (deels) | Synthetische aanslag, extractie, correctie, actie | Bronbewijs, 1 actie, herinneringen, afhandeling met bewijs | Geslaagd | `document-actie.test.mjs` "1:" | Herladen en opnieuw inloggen **N** (geen persistente opslag of auth) |
| 2 | Onzekere bron | **R** | Ambigue datum, 2 bedragen, ontbrekende pagina, relatieve termijn | Gerichte controle, onbepaald | Geslaagd | "2:", "2b:" | Echte slechte scan of OCR **N** |
| 3 | Gewijzigde gegevens | **R** | Nieuwe versie, gewijzigde termijn en bedrag | Oude versie blijft, herplannen zonder dubbel, herbevestiging bij bedragwijziging | Geslaagd | "3:" | Uitleg verversen in UI **N** |
| 4 | Dubbele verwerking | **R** (deels) | Dubbele upload, dubbele actie, dubbele taak | Melding, idempotent | Geslaagd | "4:", "4/5:" | Echte gelijktijdigheid in DB **N** |
| 5 | Herstel van taken | **R** | Verlopen lease, late worker, externe timeout | Herclaim, late poging verworpen, niet blind herhalen | Geslaagd | "4/5:", "5b:" | Echte worker en queue **N** |
| 6 | Financiële juistheid | **R** | Overboeking, creditcard, terugbetaling, split, MKD/EUR, herimport, ontbrekende maand, eigen risico | Geen dubbeltelling, `null` bij gaten | Geslaagd | `geld.test.mjs` (9 tests) | Export en grafiek-aansluiting **N**; joins in SQL **N** |
| 7 | V24-stroom (budget → paspoort → delen → intrekken) | **R** (deels) | Momentopname, delen, intrekken | Alleen momentopname, intrekken werkt | Geslaagd | "7/10/11:" | V24-schermen en paspoortsignaal **N** (bron ontbreekt) |
| 8 | Privégrenzen | **R** (deels) | 6 soorten subjecten | Geen inhoud, telling 0 | Geslaagd | "8:", "8b:" | API, zoeken, cache en download in de echte app **N** |
| 9 | Instructies in documenten | **R** | NL/SQ/MK/SR-injectie | Geen tool-aanroep | Geslaagd | "9:" | Echt taalmodel **N** |
| 10 | Afgebakende overdracht | **R** | BSN, medische term, naam gezinslid; latere wijziging | Gemeld; latere wijziging niet zichtbaar | Geslaagd | "10:", "7/10/11:" | AI-coach-gezondheidsgrens **N** |
| 11 | Intrekken en verlopen | **R** | Intrekken, verlopen, client-klok, oud recht zonder einddatum, downloadtoken | Geen toegang | Geslaagd | "7/10/11:", "11b:" | CDN, opslag-URL en open sessies **N** |
| 12 | Rechten wijzigen tijdens verwerking | **R** (deels) | Intrekken tijdens taak | Geblokkeerd, geannuleerd | Geslaagd | "12:" | Accountwissel en lokale cache **N** |
| 13 | Herinneringen | **R** | Zomertijd 28-03-2027, wintertijd 31-10-2027, jaargrens, New York | Juiste UTC | Geslaagd (na correctie van mijn eigen fout in een testverwachting, zie §8) | "13:", "13b:" | Echte pushprovider **N** |
| 14 | Talen | **N** | – | – | – | – | Echte app en SR niet beschikbaar; demo heeft 4 talen |
| 15 | Gebruiksgrenzen | **R** | 3 gelijktijdige reserveringen | 3e geweigerd, geen betaalde uitbreiding | Geslaagd | "15:" | Echte meting **N** |
| 16 | Gegevensherstel | **R** (deels) | Herstelde objecten en journaal | Geen heractivering, quarantaine | Geslaagd | "16:" | Echte back-up- en herstelproef **N** |

---

## 7. Kostenhypothese Premium € 4,99 (prijs niet gewijzigd)

Berekend met `node tools/kosten.mjs`. **Alle tarieven en gebruiksaantallen zijn aannames**, niet gemeten. Het gaat om één betalende persoon per maand.

| Scenario | Gebruik | OCR | AI | Opslag | Meldingen | Support | Variabel | Marge via app store | Marge via web |
|---|---|---|---|---|---|---|---|---|---|
| laag | 4 pagina's, 5 AI-aanroepen, 0 min support | € 0,01 | € 0,01 | € 0,00 | € 0,00 | € 0,00 | € 0,02 | € 3,48 | € 3,78 |
| normaal | 15 pagina's, 20 AI, 2 min support | € 0,03 | € 0,14 | € 0,01 | € 0,00 | € 1,60 | € 1,78 | € 1,73 | € 2,03 |
| hoog | 60 pagina's, 80 AI, 10 min support | € 0,10 | € 1,38 | € 0,06 | € 0,00 | € 8,00 | € 9,55 | −€ 6,04 | −€ 5,74 |

Aannames: btw 21% (netto € 4,12); app-store-commissie 15%; webbetaling € 0,32 per maand; OCR € 0,0015 per pagina; AI € 0,002 / € 0,006 / € 0,015 per aanroep; opslag € 0,06 per GB per maand inclusief back-up; e-mail € 0,001; support € 0,80 per minuut (interne toerekening); 15% extra OCR/AI door mislukte pogingen. Vaste kosten, ontwikkeling en gratis Basis-gebruikers zitten er niet in.

**Lezing:** de technische kosten zijn klein. **Supportminuten bepalen de marge.** Bij 10 minuten support per maand is € 4,99 verlieslatend. Meet in de pilot daarom vooral zelfstandig afgeronde handelingen en supportminuten. Nog open: per persoon of per huishouden, en de kosten van gratis gebruikers.

---

## 8. Uitgevoerde commando's en testbewijs

```
$ cd expolife/kern && npm test        # node --test test/*.test.mjs   (Node v22.23.5)
# tests 30
# pass 30
# fail 0
$ node tools/kosten.mjs                # tabel §7
```

Eerlijk gemeld: de eerste run had 29/30. De mislukte test was mijn eigen verwachting voor 25 oktober 2027: daar geldt nog zomertijd, want de klok gaat pas op 31 oktober terug. Ik heb de verwachting gecorrigeerd en de code niet aangepast.

Overige uitgevoerde controles: bestandsinventaris (`find`), code search (4 zoekopdrachten, 0 resultaten), lezen van de ExpoInvoice-API-code. Niet uitgevoerd: ExpoInvoice of de ExpoLife-app starten, database, migraties, herstelproef.

## 9. Lokaal / integratie / productie

| Niveau | Wat |
|---|---|
| Lokaal getest | Referentiebibliotheek (30 tests); klikdemo (eerdere Playwright-doorloop) |
| Echt geïntegreerd | **Niets** |
| In productie geverifieerd | **Niets** |

## 10. Blokkade en concrete vraag

**Ontbrekende bron:** de repository (of branch) van de echte ExpoLife-app, met daarin de genoemde documenten en de overdracht aan Mike.

Hoe je die beschikbaar maakt (één van de twee):
- **Als het `TulaGroup/expoinvoice` is:** sta het koppelen van die repository toe in een nieuwe sessie (of voeg hem toe aan deze omgeving). Het automatisch koppelen werd hier geweigerd.
- **Als het een andere repository is:** noem de naam (eigenaar/repo en branch), of push de code naar een branch van `TulaGroup/TulaGroup-expoinvoice`.

Daarna volgt, in de volgorde A–D uit de opdracht: inventaristabel per route, rechtencontrole per API-route, en de referentieregels overnemen in de echte stack met integratietests op een kopie van de database.

Ook nodig voor de echte integratieproef, maar niet om te beginnen: testaccounts, een test-OCR- of AI-sleutel (alleen na je akkoord), en informatie over waar de back-ups staan.

## 11. Aanvulling voor de overdracht aan Mike

_(Het overdrachtsdocument is niet gevonden. Onderstaande tekst kan erin worden overgenomen.)_

- `expolife/kern/` is een **referentie, geen productcode**. Neem de regels en tests over in de echte stack; de tests beschrijven het verwachte gedrag.
- Prioriteit: (1) controleer of ExpoLife-bestanden via publieke blob-URL's gaan; zo ja, stop met echte gegevens. (2) Leg per API-route `can()` vast. (3) Breng money, actions en dates over naar de echte database (integer-centen, kalenderdatums als `DATE`, herinneringen met tijdzone).
- Pilotmeting: zelfstandig afgeronde handelingen, correcties per document, supportminuten per gebruiker, en kosten per afgeronde taak (OCR-pagina's, AI-aanroepen en tokens, mislukte pogingen apart).
- Niet beloven: end-to-end-versleuteling, exact-eenmaal-verwerking, "Sagor kan niets meer zien na intrekken" (eerder gedownloade kopieën blijven bestaan).
