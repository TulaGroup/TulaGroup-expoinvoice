// Kostenhypothese Premium €4,99 per maand. ALLE tarieven zijn AANNAMES tot ze gemeten zijn. Prijs wordt niet gewijzigd.
const A = {
  prijsInclBtw: 4.99, btw: 0.21,
  appStoreCommissie: 0.15,           // aanname: Apple/Google kleine-ontwikkelaarstarief
  webBetaalKostenPerMaand: 0.32,     // aanname: iDEAL/incasso via betaalprovider, per transactie
  ocrPerPagina: 0.0015,              // aanname
  aiPerAanroep: { laag: 0.002, normaal: 0.006, hoog: 0.015 }, // aanname: per uitleg/vraag incl. context
  opslagPerGBMaand: 0.03 * 2,        // aanname: primair + back-up
  emailPerMelding: 0.001, pushPerMelding: 0,
  supportPerMinuut: 0.80,            // aanname: interne toerekening (€48/uur)
  mislukteOpslag: 0.15               // 15% extra OCR/AI door mislukte pogingen/retries
};
const S = {
  laag:    { paginas: 4,  ai: 5,  gb: 0.05, push: 6,  email: 1, supportMin: 0 },
  normaal: { paginas: 15, ai: 20, gb: 0.2,  push: 20, email: 2, supportMin: 2 },
  hoog:    { paginas: 60, ai: 80, gb: 1.0,  push: 60, email: 4, supportMin: 10 }
};
const netto = A.prijsInclBtw / (1 + A.btw);
const rows = [];
for (const [naam, s] of Object.entries(S)) {
  const ocr = s.paginas * A.ocrPerPagina * (1 + A.mislukteOpslag);
  const ai = s.ai * A.aiPerAanroep[naam] * (1 + A.mislukteOpslag);
  const opslag = s.gb * A.opslagPerGBMaand;
  const meld = s.push * A.pushPerMelding + s.email * A.emailPerMelding;
  const support = s.supportMin * A.supportPerMinuut;
  const variabel = ocr + ai + opslag + meld + support;
  rows.push({ naam, ocr, ai, opslag, meld, support, variabel,
    margeAppStore: netto * (1 - A.appStoreCommissie) - variabel,
    margeWeb: netto - A.webBetaalKostenPerMaand - variabel });
}
const e = (x) => (x < 0 ? "−€ " : "€ ") + Math.abs(x).toFixed(2).replace(".", ",");
console.log(`Netto na btw: ${e(netto)} | na app-store-commissie: ${e(netto * (1 - A.appStoreCommissie))}\n`);
console.log("| Scenario | OCR | AI | Opslag | Meldingen | Support | Variabel totaal | Marge via app store | Marge via web |");
console.log("|---|---|---|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.naam} | ${e(r.ocr)} | ${e(r.ai)} | ${e(r.opslag)} | ${e(r.meld)} | ${e(r.support)} | ${e(r.variabel)} | ${e(r.margeAppStore)} | ${e(r.margeWeb)} |`);
