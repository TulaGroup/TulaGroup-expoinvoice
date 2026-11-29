// Acceptatieproeven 1 (deels), 2, 3, 4 (deels), 13
import test from "node:test"; import assert from "node:assert/strict";
import { DocumentStore } from "../src/documents.mjs";
import { ActionStore, dispatchDue } from "../src/actions.mjs";
import { computeDeadline, reminderInstants, applyAtw } from "../src/dates.mjs";

const pdf = (s) => Buffer.from("%PDF-" + s);

test("1: brief -> extractie met bronbewijs -> correctie -> één bevestigde actie -> herinnering -> afhandeling", () => {
  const ds = new DocumentStore(); const as = new ActionStore();
  const up = ds.upload("ilir", { filename: "aanslag.pdf", bytes: pdf("A"), mime: "application/pdf" });
  const ex = ds.recordExtraction("ilir", up.id, 1, { extractor: "ocr-x", extractorVersie: "1.2", tijd: "2026-11-29T10:00:00Z", fields: [
    { veld: "afzender", waarde: "Belastingdienst", pagina: 1, passage: "Belastingdienst" },
    { veld: "dagtekeningdatum", waarde: "20 november 2026", pagina: 1, passage: "Dagtekening: 20 november 2026" },
    { veld: "teBetalenbedrag", waarde: "640,00", valuta: "EUR", pagina: 1, passage: "Te betalen: € 640,00" }] });
  assert.ok(ex.velden.every((f) => f.bron.hash && f.bron.pagina));
  ds.correct("ilir", up.id, 1, "teBetalenbedrag", 64000, "ilir", "2026-11-29T10:05:00Z");
  const eff = ds.effective("ilir", up.id, 1);
  assert.equal(eff.teBetalenbedrag.status, "door_gebruiker_bevestigd");
  const a1 = as.propose("ilir", { idempotencyKey: `${up.id}:v1:betalen`, documentId: up.id, versie: 1, handeling: "betalen", reden: "voorlopige aanslag", termijn: "2026-12-31", bedragCents: 64000, volgendeStap: "betalen of incasso regelen" });
  const a2 = as.propose("ilir", { idempotencyKey: `${up.id}:v1:betalen`, documentId: up.id, versie: 1, handeling: "betalen" });
  assert.equal(a1.id, a2.id, "dubbelklik maakt geen tweede actie");
  as.transition("ilir", a1.id, "bevestigd", { tijd: "t" });
  const rem = as.schedule("ilir", a1.id, { dagenVooraf: [7, 1], tijd: "09:00", tijdzone: "Europe/Amsterdam" });
  assert.equal(rem.length, 2);
  as.transition("ilir", a1.id, "afgehandeld_volgens_gebruiker", { tijd: "t" });
  assert.ok(a1.herinneringen.every((r) => r.status !== "gepland"), "toekomstige herinneringen gestopt");
  assert.throws(() => as.transition("ilir", a1.id, "afgehandeld_met_bewijs", { bewijs: { type: "screenshot" } }), /bewijs/);
  as.transition("ilir", a1.id, "afgehandeld_met_bewijs", { bewijs: { type: "bankafschrift" } });
  assert.equal(a1.status, "afgehandeld_met_bewijs");
});
test("2: onzekere bron – ambigue datum, tegenstrijdige bedragen, ontbrekende pagina, relatieve termijn", () => {
  const ds = new DocumentStore(); const up = ds.upload("ilir", { filename: "scan.jpg", bytes: Buffer.from("x"), mime: "image/jpeg" });
  const ex = ds.recordExtraction("ilir", up.id, 1, { extractor: "ocr", extractorVersie: "1", tijd: "t", ontbrekendePaginas: [2], fields: [
    { veld: "vervaldatum", waarde: "03/04/2027", pagina: 1, passage: "uiterlijk 03/04/2027" },
    { veld: "bedrag", waarde: "120,00", valuta: "EUR", pagina: 1, passage: "€ 120,00" },
    { veld: "bedrag", waarde: "210,00", valuta: "EUR", pagina: 1, passage: "totaal € 210,00" },
    { veld: "kenmerk", waarde: "123", pagina: null, passage: null }] });
  assert.equal(ex.velden[0].status, "controle_nodig"); assert.equal(ex.velden[0].opties.length, 2);
  assert.ok(ex.velden.filter((f) => f.veld === "bedrag").every((f) => f.status === "controle_nodig"));
  assert.equal(ex.velden[3].status, "controle_nodig");
  assert.equal(ds.current("ilir", up.id).status, "gedeeltelijk_gelezen");
  const d = computeDeadline({ basis: "ontvangst", weken: 6, bron: "brief: binnen 6 weken na ontvangst" });
  assert.equal(d.status, "onbepaald");
});
test("2b: berekende termijn noemt bron en regel; Atw schuift 1 jan 2027 naar 4 jan", () => {
  const d = computeDeadline({ basis: "dagtekening", basisDatum: "2026-11-20", weken: 6, wettelijk: true, bron: "Awb 6:7" });
  assert.equal(d.datum, "2027-01-04"); assert.match(d.regel, /Algemene termijnenwet/);
  assert.equal(applyAtw("2027-03-29").datum, "2027-03-30", "2e paasdag 2027");
});
test("3: gewijzigde termijn ververst planning zonder dubbele herinneringen; wezenlijke wijziging vraagt herbevestiging", () => {
  const ds = new DocumentStore(); const as = new ActionStore();
  const up = ds.upload("ilir", { filename: "a.pdf", bytes: pdf("1"), mime: "application/pdf" });
  const a = as.propose("ilir", { idempotencyKey: "k", documentId: up.id, versie: 1, handeling: "bezwaar", termijn: "2027-01-04", bedragCents: 48600 });
  as.transition("ilir", a.id, "bevestigd"); as.schedule("ilir", a.id, { dagenVooraf: [3], tijd: "09:00", tijdzone: "Europe/Amsterdam" });
  const v2 = ds.addVersion("ilir", up.id, { bytes: pdf("2"), mime: "application/pdf" });
  assert.equal(ds.get("ilir", up.id).versions.length, 2, "oude versie blijft");
  const ch = as.sourceChanged("ilir", a.id, { versie: v2, wijzigingen: { termijn: "2027-01-11" } });
  assert.equal(ch.herbevestigingNodig, false);
  as.schedule("ilir", a.id, { dagenVooraf: [3], tijd: "09:00", tijdzone: "Europe/Amsterdam" });
  assert.equal(a.herinneringen.filter((r) => r.status === "gepland").length, 1);
  const sent = new Set(); const now = "2027-01-09T00:00:00Z";
  assert.equal(dispatchDue([a], now, sent).length, 1); assert.equal(dispatchDue([a], now, sent).length, 0, "niet dubbel verstuurd");
  const ch2 = as.sourceChanged("ilir", a.id, { versie: v2, wijzigingen: { bedragCents: 99900 } });
  assert.equal(ch2.herbevestigingNodig, true); assert.equal(a.status, "voorgesteld");
});
test("4: dubbele upload wordt gemeld als mogelijk duplicaat, niet verwijderd", () => {
  const ds = new DocumentStore();
  const a = ds.upload("ilir", { filename: "a.pdf", bytes: pdf("same"), mime: "application/pdf" });
  const b = ds.upload("ilir", { filename: "a (1).pdf", bytes: pdf("same"), mime: "application/pdf" });
  assert.deepEqual(b.mogelijkDuplicaatVan, [a.id]); assert.equal(ds.docs.size, 2);
  const other = ds.upload("ander", { filename: "a.pdf", bytes: pdf("same"), mime: "application/pdf" });
  assert.deepEqual(other.mogelijkDuplicaatVan, [], "geen duplicaatkoppeling tussen personen");
});
test("4b: uploadgrenzen en bestandstype met herstelstap", () => {
  const ds = new DocumentStore();
  assert.equal(ds.upload("i", { filename: "x.exe", bytes: Buffer.from("x"), mime: "application/x-msdownload" }).ok, false);
  const big = ds.upload("i", { filename: "big.pdf", bytes: Buffer.alloc(16 * 1024 * 1024), mime: "application/pdf" });
  assert.equal(big.ok, false); assert.match(big.herstel, /maximaal/);
});
test("13: herinneringen – zomertijd, wintertijd, jaargrens, andere tijdzone", () => {
  const ams = reminderInstants("2027-03-30", [3, 1], "09:00", "Europe/Amsterdam");
  assert.equal(ams[0].utc, "2027-03-27T08:00:00.000Z"); assert.equal(ams[1].utc, "2027-03-29T07:00:00.000Z");
  const oct = reminderInstants("2027-11-01", [7, 1], "09:00", "Europe/Amsterdam");
  assert.equal(oct[0].utc, "2027-10-25T07:00:00.000Z", "nog zomertijd (CEST)"); assert.equal(oct[1].utc, "2027-10-31T08:00:00.000Z", "na terugzetten klok (CET)");
  const nye = reminderInstants("2027-01-02", [3], "09:00", "Europe/Skopje");
  assert.equal(nye[0].lokaleDatum, "2026-12-30");
  const tz = reminderInstants("2027-06-10", [1], "09:00", "America/New_York");
  assert.equal(tz[0].utc, "2027-06-09T13:00:00.000Z");
});
test("13b: externe meldingstekst bevat geen gevoelige inhoud", () => {
  const as = new ActionStore();
  const a = as.propose("ilir", { idempotencyKey: "z", documentId: "d", versie: 1, handeling: "betalen", reden: "CJIB boete €123 kenteken XX-11-YY", termijn: "2027-01-19", bedragCents: 12300 });
  as.transition("ilir", a.id, "bevestigd"); as.schedule("ilir", a.id, { dagenVooraf: [1], tijd: "09:00", tijdzone: "Europe/Amsterdam" });
  const [m] = dispatchDue([a], "2027-02-01T00:00:00Z");
  assert.doesNotMatch(m.tekst, /CJIB|123|XX-11/);
});
