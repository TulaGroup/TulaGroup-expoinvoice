// Geldberekeningen: deterministisch, in hele centen (integers). Het taalmodel rekent nooit.
// Een ontbrekende maand of rekening is ONBEKEND (null), nooit 0.

export function toCents(input) {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new Error("ongeldig bedrag");
    return Math.round(input * 100);
  }
  const s = String(input).trim().replace(/\s|€/g, "");
  // NL-notatie 1.234,56 of 1234,56; ook 1234.56
  let norm = s;
  if (/,\d{1,2}$/.test(s)) norm = s.replace(/\./g, "").replace(",", ".");
  if (!/^-?\d+(\.\d{1,2})?$/.test(norm)) throw new Error(`ongeldig bedrag: ${input}`);
  const neg = norm.startsWith("-");
  const [eu, ce = ""] = norm.replace("-", "").split(".");
  const cents = Number(eu) * 100 + Number((ce + "00").slice(0, 2));
  return neg ? -cents : cents;
}

export function formatCents(cents, currency, locale = "nl-NL") {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

const monthOf = (d) => d.slice(0, 7);

/** Dedupliceer herimports: dezelfde bank-transactie-ID (of bronhash) telt één keer. */
export function dedupe(transactions) {
  const seen = new Map();
  const duplicates = [];
  for (const t of transactions) {
    const key = t.bankId ? `${t.account}|${t.bankId}` : `${t.account}|${t.date}|${t.amountCents}|${t.description}`;
    if (seen.has(key)) duplicates.push(t.id); else seen.set(key, t);
  }
  return { unique: [...seen.values()], duplicates };
}

/**
 * Markeer eigen overboekingen: tegengestelde bedragen tussen twee EIGEN rekeningen, zelfde valuta,
 * binnen maxDays. Bewijs = beide kanten gevonden. Eén kant zonder tegenboeking = onzeker.
 */
export function matchInternalTransfers(transactions, ownAccounts, maxDays = 3) {
  const own = new Set(ownAccounts);
  const used = new Set();
  const result = new Map(); // id -> 'eigen_overboeking' | 'onzeker_overboeking'
  const cands = transactions.filter((t) => t.counterAccount && own.has(t.counterAccount) && own.has(t.account));
  for (const a of cands) {
    if (used.has(a.id) || a.amountCents >= 0) continue;
    const b = cands.find((x) => !used.has(x.id) && x.id !== a.id && x.account === a.counterAccount &&
      x.counterAccount === a.account && x.amountCents === -a.amountCents && x.currency === a.currency &&
      Math.abs((Date.parse(x.date) - Date.parse(a.date)) / 86400000) <= maxDays);
    if (b) { used.add(a.id); used.add(b.id); result.set(a.id, "eigen_overboeking"); result.set(b.id, "eigen_overboeking"); }
  }
  for (const t of cands) if (!result.has(t.id)) result.set(t.id, "onzeker_overboeking");
  return result;
}

/**
 * Bereken een maandoverzicht. Elk getal draagt periode, valuta, definitie, bron en dekking.
 * opts: { month:'2027-01', ownAccounts:[], accounts:[{id, currency}], coverage:{ [account]: ['2027-01', ...] },
 *         creditCardAccounts:[], budgets:{ [category]: cents }, obligations:[{id, dueDate, amountCents, currency, paidByTxId?}] }
 */
export function monthlyOverview(transactions, opts) {
  const { month, ownAccounts = [], accounts = [], coverage = {}, creditCardAccounts = [], budgets = {}, obligations = [] } = opts;
  const { unique, duplicates } = dedupe(transactions);
  const transfers = matchInternalTransfers(unique, ownAccounts);
  const cc = new Set(creditCardAccounts);
  const inMonth = unique.filter((t) => monthOf(t.date) === month);

  const missingAccounts = accounts.filter((a) => !(coverage[a.id] || []).includes(month)).map((a) => a.id);
  const byCurrency = {};
  const excluded = [];
  const uncertain = [];
  const splitParents = new Set(inMonth.filter((t) => t.parentId).map((t) => t.parentId));

  for (const t of inMonth) {
    const why =
      splitParents.has(t.id) ? "gesplitst (onderdelen tellen)" :
      transfers.get(t.id) === "eigen_overboeking" ? "eigen overboeking" :
      t.kind === "creditcard_afrekening" && cc.size > 0 ? "creditcardafrekening (losse aankopen al meegeteld)" : null;
    if (why) { excluded.push({ id: t.id, reden: why }); continue; }
    if (transfers.get(t.id) === "onzeker_overboeking") uncertain.push({ id: t.id, reden: "mogelijk eigen overboeking, tegenboeking niet gevonden" });
    const c = (byCurrency[t.currency] ||= { inkomstenCents: 0, uitgavenCents: 0, perCategorie: {} });
    if (t.amountCents >= 0 && t.kind !== "terugbetaling") c.inkomstenCents += t.amountCents;
    else {
      // terugbetaling verlaagt uitgaven in de categorie, is geen inkomen
      c.uitgavenCents += -t.amountCents;
      const cat = t.category || "onbekend";
      c.perCategorie[cat] = (c.perCategorie[cat] || 0) + -t.amountCents;
    }
  }
  // Split-controle: onderdelen moeten optellen tot het origineel
  const splitErrors = [];
  for (const pid of splitParents) {
    const parent = unique.find((t) => t.id === pid);
    const sum = inMonth.filter((t) => t.parentId === pid).reduce((s, t) => s + t.amountCents, 0);
    if (parent && sum !== parent.amountCents) splitErrors.push({ id: pid, verschilCents: parent.amountCents - sum });
  }
  // Geplande verplichtingen: een betaalverzoek dat aantoonbaar betaald is, telt niet nog eens als gepland
  const planned = {};
  for (const o of obligations) {
    if (monthOf(o.dueDate) !== month || o.paidByTxId) continue;
    planned[o.currency] = (planned[o.currency] || 0) + o.amountCents;
  }
  const complete = missingAccounts.length === 0;
  const valutas = Object.keys(byCurrency);
  const perValuta = {};
  for (const cur of new Set([...valutas, ...Object.keys(planned)])) {
    const c = byCurrency[cur] || { inkomstenCents: 0, uitgavenCents: 0, perCategorie: {} };
    perValuta[cur] = {
      ...c,
      geplandCents: planned[cur] || 0,
      // Alleen bij volledige dekking een saldo; anders onbekend (geen schijnzekerheid)
      resterendNaGeplandCents: complete ? c.inkomstenCents - c.uitgavenCents - (planned[cur] || 0) : null,
      budgetVsWerkelijk: Object.fromEntries(Object.entries(budgets).map(([cat, b]) => [cat, { budgetCents: b, werkelijkCents: c.perCategorie[cat] || 0 }]))
    };
  }
  return {
    periode: month,
    definitie: "werkelijk = geboekte transacties excl. eigen overboekingen, gesplitste originelen en creditcardafrekeningen; terugbetalingen verlagen uitgaven",
    dekking: { volledig: complete, ontbrekendeRekeningen: missingAccounts },
    perValuta,            // valuta's worden NOOIT bij elkaar opgeteld
    uitgesloten: excluded,
    onzeker: uncertain,
    dubbeleImports: duplicates,
    splitFouten: splitErrors
  };
}

/** Omrekenen mag alleen met expliciete koers, bron en datum. */
export function convert(cents, from, to, rate) {
  if (from === to) return cents;
  if (!rate || rate.from !== from || rate.to !== to || !rate.source || !rate.date || !(rate.value > 0))
    throw new Error("omrekening vereist koers met bron en datum");
  return Math.round(cents * rate.value);
}

/** Jaartotaal: ontbrekende maand => totaal onbekend, met lijst van ontbrekende maanden. */
export function yearTotal(monthTotals, year) {
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const missing = months.filter((m) => monthTotals[m] === undefined || monthTotals[m] === null);
  const known = months.filter((m) => !missing.includes(m)).reduce((s, m) => s + monthTotals[m], 0);
  return { jaar: year, bekendeMaandenCents: known, totaalCents: missing.length ? null : known, ontbrekendeMaanden: missing };
}
