// Acceptatieproeven 7 (deels), 8, 10, 11
import test from "node:test"; import assert from "node:assert/strict";
import { can, visible, count, ownerFromRequest } from "../src/authz.mjs";
import { ShareService, scanShareContent } from "../src/sharing.mjs";

const doc = { id: "d1", ownerId: "ilir", scope: "persoonlijk" };
const hh = { id: "d2", ownerId: "ilir", scope: "huishouden", householdId: "h1", householdRights: ["lezen"] };

test("8: andere gebruiker, gezinslid zonder delen, werkgever, HQ, support, kantoor: geen inhoud en geen tellingen", () => {
  const subjects = [{ userId: "ander", kind: "gebruiker" }, { userId: "partner", kind: "gebruiker", households: ["h1"] },
    { userId: "baas", kind: "werkgever" }, { userId: "hq", kind: "hq" }, { userId: "sup", kind: "support" }, { userId: "kantoor2", kind: "kantoor" }];
  for (const s of subjects) assert.equal(can(s, "lezen", doc).ok, false, s.kind);
  assert.equal(count({ userId: "baas", kind: "werkgever" }, [doc, hh]), 0);
  assert.equal(can({ userId: "partner", kind: "gebruiker", households: ["h1"] }, "lezen", hh).ok, true, "alleen expliciet gedeeld huishoudonderdeel");
  assert.equal(can({ userId: "partner", kind: "gebruiker", households: ["h1"] }, "wijzigen", hh).ok, false);
  assert.equal(can({ userId: "ilir", kind: "werkgever" }, "lezen", doc).ok, false, "rol overstijgt eigenaarschap niet in zakelijke context");
});
test("8b: eigenaar uit browser wordt niet vertrouwd", () => {
  assert.throws(() => ownerFromRequest({ userId: "ilir" }, { ownerId: "ander" }));
  assert.equal(ownerFromRequest({ userId: "ilir" }, {}), "ilir");
  assert.throws(() => ownerFromRequest(null, {}));
});
test("10: deelinhoud wordt vooraf gescand op BSN, medische details en andere gezinsleden", () => {
  const rows = [{ omschrijving: "Huur januari" }, { omschrijving: "Eigen bijdrage behandeling fysiotherapie" }, { omschrijving: "Kosten 111222333" }, { omschrijving: "Schoolgeld Arta" }];
  const issues = scanShareContent(rows, { otherHouseholdNames: ["Arta"] });
  assert.deepEqual(issues.map((i) => i.soort).sort(), ["gegevens van ander gezinslid", "identiteitsnummer (BSN)", "mogelijk medisch detail"]);
});
test("7/10/11: vaste momentopname delen met Sagor, latere wijziging niet zichtbaar, intrekken en verlopen", () => {
  let now = Date.parse("2026-11-29T10:00:00Z"); const svc = new ShareService(() => now);
  const inhoud = { totaalInkomstenCents: 3000000, regels: [{ omschrijving: "Salaris" }] };
  const sid = svc.createSnapshot("ilir", { overzichtId: "jo2026", periode: "2026", inhoud, bronVersies: ["tx@v7"] });
  const hash = svc.snapshots.get(sid).hash;
  assert.throws(() => svc.share("ilir", { snapshotId: sid, ontvanger: "sagor:medewerker1", rechten: ["lezen"], eindTijd: null, bevestigdeHash: hash }), /einddatum/);
  assert.throws(() => svc.share("ilir", { snapshotId: sid, ontvanger: "sagor:medewerker1", rechten: ["lezen"], eindTijd: now + 1e9, bevestigdeHash: "anders" }));
  const sh = svc.share("ilir", { snapshotId: sid, ontvanger: "sagor:medewerker1", rechten: ["lezen", "downloaden"], eindTijd: now + 7 * 864e5, bevestigdeHash: hash });
  inhoud.regels.push({ omschrijving: "later toegevoegd" });
  const r = svc.access({ userId: "sagor:medewerker1" }, sh, "lezen");
  assert.equal(r.ok, true); assert.equal(r.inhoud.regels.length, 1, "latere aanvulling valt buiten de momentopname");
  assert.equal(svc.access({ userId: "sagor:medewerker2" }, sh, "lezen").ok, false, "andere Sagor-medewerker");
  const dl = svc.access({ userId: "sagor:medewerker1" }, sh, "downloaden").downloadToken;
  svc.revoke("ilir", sh);
  assert.equal(svc.access({ userId: "sagor:medewerker1" }, sh, "lezen").ok, false);
  assert.equal(svc.redeem({ userId: "sagor:medewerker1" }, dl).ok, false, "eerder uitgegeven downloadtoken werkt niet na intrekken");
  const sh2 = svc.share("ilir", { snapshotId: sid, ontvanger: "sagor:medewerker1", rechten: ["lezen"], eindTijd: now + 1000, bevestigdeHash: hash });
  now += 2000;
  assert.equal(svc.access({ userId: "sagor:medewerker1" }, sh2, "lezen", Date.parse("2020-01-01")).reden, "verlopen", "apparaatklok genegeerd");
  assert.deepEqual(svc.ownerView("ilir").map((s) => s.status).sort(), ["ingetrokken", "verlopen"]);
  assert.ok(svc.history.every((h) => !("inhoud" in h)), "geen inhoud in deelhistorie");
});
test("11b: oud deelrecht zonder einddatum geeft geen toegang", () => {
  const svc = new ShareService(() => 0);
  svc.importLegacy([{ id: "old", ownerId: "ilir", snapshotId: "x", ontvanger: "sagor:1", rechten: ["lezen"], status: "actief" }]);
  assert.equal(svc.access({ userId: "sagor:1" }, "old", "lezen").ok, false);
});
