// Acceptatieproef 6 – financiële juistheid (referentieniveau)
import test from "node:test"; import assert from "node:assert/strict";
import { toCents, monthlyOverview, yearTotal, convert } from "../src/money.mjs";
import { eigenRisico } from "../src/eigenrisico.mjs";

const acc = [{ id: "BETAAL", currency: "EUR" }, { id: "SPAAR", currency: "EUR" }, { id: "CC", currency: "EUR" }];
const base = (extra = []) => [
  { id: "t1", account: "BETAAL", date: "2027-01-25", amountCents: 250000, currency: "EUR", description: "Salaris", bankId: "b1" },
  { id: "t2", account: "BETAAL", date: "2027-01-03", amountCents: -95000, currency: "EUR", category: "wonen", description: "Huur", bankId: "b2" },
  { id: "t3", account: "BETAAL", counterAccount: "SPAAR", date: "2027-01-05", amountCents: -20000, currency: "EUR", description: "Naar spaar", bankId: "b3" },
  { id: "t4", account: "SPAAR", counterAccount: "BETAAL", date: "2027-01-06", amountCents: 20000, currency: "EUR", description: "Van betaal", bankId: "s1" },
  { id: "t5", account: "CC", date: "2027-01-10", amountCents: -6000, currency: "EUR", category: "boodschappen", description: "Supermarkt", bankId: "c1" },
  { id: "t6", account: "BETAAL", date: "2027-01-28", amountCents: -6000, currency: "EUR", kind: "creditcard_afrekening", description: "CC afrekening", bankId: "b4" },
  { id: "t7", account: "BETAAL", date: "2027-01-15", amountCents: 1500, currency: "EUR", kind: "terugbetaling", category: "boodschappen", description: "Retour", bankId: "b5" },
  ...extra
];
const cov = { BETAAL: ["2027-01"], SPAAR: ["2027-01"], CC: ["2027-01"] };

test("toCents: NL-notatie en exacte centen (geen floatfout)", () => {
  assert.equal(toCents("1.234,56"), 123456); assert.equal(toCents("0,10") + toCents("0,20"), 30); assert.equal(toCents("-12.5"), -1250);
  assert.throws(() => toCents("12,345"));
});
test("eigen overboeking, creditcardafrekening en terugbetaling tellen niet dubbel", () => {
  const r = monthlyOverview(base(), { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: cov, creditCardAccounts: ["CC"] });
  const e = r.perValuta.EUR;
  assert.equal(e.inkomstenCents, 250000);
  assert.equal(e.uitgavenCents, 95000 + 6000 - 1500);
  assert.equal(e.perCategorie.boodschappen, 4500);
  assert.deepEqual(r.uitgesloten.map((x) => x.id).sort(), ["t3", "t4", "t6"]);
  assert.equal(r.dekking.volledig, true);
});
test("herimport van dezelfde bankregels telt één keer", () => {
  const dup = { ...base()[1], id: "t2b" };
  const r = monthlyOverview(base([dup]), { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: cov, creditCardAccounts: ["CC"] });
  assert.deepEqual(r.dubbeleImports, ["t2b"]); assert.equal(r.perValuta.EUR.uitgavenCents, 99500);
});
test("transactiesplitsing: onderdelen tellen, origineel niet; afwijking wordt gemeld", () => {
  const split = [
    { id: "p", account: "BETAAL", date: "2027-01-12", amountCents: -10000, currency: "EUR", description: "Winkel", bankId: "b9" },
    { id: "p1", parentId: "p", account: "BETAAL", date: "2027-01-12", amountCents: -7000, currency: "EUR", category: "boodschappen", description: "deel 1" },
    { id: "p2", parentId: "p", account: "BETAAL", date: "2027-01-12", amountCents: -2500, currency: "EUR", category: "huishouden", description: "deel 2" }];
  const r = monthlyOverview(base(split), { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: cov, creditCardAccounts: ["CC"] });
  assert.ok(r.uitgesloten.find((x) => x.id === "p"));
  assert.deepEqual(r.splitFouten, [{ id: "p", verschilCents: -500 }]);
});
test("ontbrekende rekening/maand: geen saldo-belofte (null), wel melding", () => {
  const r = monthlyOverview(base(), { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: { BETAAL: ["2027-01"] }, creditCardAccounts: ["CC"] });
  assert.equal(r.dekking.volledig, false); assert.deepEqual(r.dekking.ontbrekendeRekeningen, ["SPAAR", "CC"]);
  assert.equal(r.perValuta.EUR.resterendNaGeplandCents, null);
  const y = yearTotal({ "2027-01": 100, "2027-02": 200 }, 2027);
  assert.equal(y.totaalCents, null); assert.equal(y.ontbrekendeMaanden.length, 10);
});
test("onzekere overboeking (één kant) wordt gemarkeerd, niet weggestreept", () => {
  const t = [{ id: "x", account: "BETAAL", counterAccount: "SPAAR", date: "2027-01-05", amountCents: -5000, currency: "EUR", description: "?", bankId: "z" }];
  const r = monthlyOverview(t, { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR"], accounts: acc.slice(0, 2), coverage: cov });
  assert.equal(r.onzeker[0].id, "x"); assert.equal(r.perValuta.EUR.uitgavenCents, 5000);
});
test("valuta's worden nooit opgeteld; omrekenen alleen met koersbron en datum", () => {
  const t = [...base(), { id: "mkd", account: "BETAAL", date: "2027-01-20", amountCents: -300000, currency: "MKD", category: "familie", description: "Skopje", bankId: "m1" }];
  const r = monthlyOverview(t, { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: cov, creditCardAccounts: ["CC"] });
  assert.ok(r.perValuta.EUR && r.perValuta.MKD); assert.equal(r.perValuta.MKD.uitgavenCents, 300000);
  assert.throws(() => convert(300000, "MKD", "EUR", { from: "MKD", to: "EUR", value: 0.0163 }));
  assert.equal(convert(300000, "MKD", "EUR", { from: "MKD", to: "EUR", value: 0.0163, source: "test", date: "2027-01-20" }), 4890);
});
test("betaald betaalverzoek telt niet nog eens als geplande verplichting", () => {
  const r = monthlyOverview(base(), { month: "2027-01", ownAccounts: ["BETAAL", "SPAAR", "CC"], accounts: acc, coverage: cov, creditCardAccounts: ["CC"],
    obligations: [{ id: "o1", dueDate: "2027-01-31", amountCents: 12300, currency: "EUR", paidByTxId: "tX" }, { id: "o2", dueDate: "2027-01-31", amountCents: 4000, currency: "EUR" }] });
  assert.equal(r.perValuta.EUR.geplandCents, 4000);
});
test("eigen risico: zorgnota = voorlopig; latere afrekening vervangt zonder dubbeltelling; grondslag onbekend blijft onbekend", () => {
  const e = [{ jaar: 2027, soort: "zorgnota", declaratieRef: "D1", mogelijkEigenRisicoCents: 12000, bron: "nota apotheek" }];
  let r = eigenRisico(e, { jaar: 2027 });
  assert.equal(r.afgerekendCents, 0); assert.equal(r.voorlopigCents, 12000); assert.equal(r.restantAfgerekendCents, null); assert.equal(r.grondslag, "onbekend");
  e.push({ jaar: 2027, soort: "afrekening_verzekeraar", declaratieRef: "D1", verrekendEigenRisicoCents: 9500, bron: "afrekening verzekeraar" });
  r = eigenRisico(e, { jaar: 2027, verplichtEigenRisicoCents: 38500 });
  assert.equal(r.afgerekendCents, 9500); assert.equal(r.voorlopigCents, 0); assert.equal(r.restantAfgerekendCents, 29000);
});
