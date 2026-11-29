// Kalenderdatums als 'YYYY-MM-DD' strings: geen UTC-verschuiving mogelijk.
const re = /^\d{4}-\d{2}-\d{2}$/;
export function assertDate(d) { if (!re.test(d)) throw new Error(`geen kalenderdatum: ${d}`); return d; }
function toParts(d) { const [y, m, dd] = assertDate(d).split("-").map(Number); return { y, m, d: dd }; }
function fromUTC(ms) { const x = new Date(ms); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}-${String(x.getUTCDate()).padStart(2, "0")}`; }
export function addDays(d, n) { const p = toParts(d); return fromUTC(Date.UTC(p.y, p.m - 1, p.d + n)); }
export function weekday(d) { const p = toParts(d); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); }
export function compare(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`;
}
/** Algemeen erkende feestdagen (Algemene termijnenwet art. 3; Goede Vrijdag NIET opgenomen – juridisch te controleren). */
export function nlHolidays(y) {
  const e = easter(y);
  let king = `${y}-04-27`; if (weekday(king) === 0) king = `${y}-04-26`;
  return new Set([`${y}-01-01`, addDays(e, 1), addDays(e, 39), addDays(e, 50), king, `${y}-05-05`, `${y}-12-25`, `${y}-12-26`]);
}
/** Termijn eindigt op za/zo/feestdag -> eerstvolgende werkdag. Geeft ook de regel terug. */
export function applyAtw(d) {
  let x = d; const reasons = [];
  while (weekday(x) === 0 || weekday(x) === 6 || nlHolidays(Number(x.slice(0, 4))).has(x)) { reasons.push(x); x = addDays(x, 1); }
  return { datum: x, verschoven: reasons.length > 0, regel: reasons.length ? "Algemene termijnenwet: verschoven naar eerstvolgende werkdag" : null };
}

/**
 * Bereken een termijn. Zonder betrouwbare uitgangsdatum blijft hij ONBEPAALD.
 * spec: { basis: 'dagtekening'|'ontvangst'|..., basisDatum?: 'YYYY-MM-DD', dagen?:n, weken?:n, wettelijk?: bool, bron: '...' }
 */
export function computeDeadline(spec) {
  if (!spec.basisDatum) return { status: "onbepaald", reden: `uitgangsdatum (${spec.basis}) ontbreekt`, bron: spec.bron };
  const days = (spec.dagen || 0) + 7 * (spec.weken || 0);
  const raw = addDays(spec.basisDatum, days);
  const regel = `${spec.basis} ${spec.basisDatum} + ${days} dagen`;
  if (!spec.wettelijk) return { status: "berekend", datum: raw, regel, bron: spec.bron };
  const a = applyAtw(raw);
  return { status: "berekend", datum: a.datum, ruweDatum: raw, regel: a.verschoven ? `${regel}; ${a.regel}` : regel, bron: spec.bron };
}

/** Herken ambigue datums zoals 03/04/2027 (3 april of 4 maart?). Alleen ISO of uitgeschreven maand is eenduidig. */
export function parseDocumentDate(text) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) return { status: "zeker", datum: text };
  const months = { januari: 1, februari: 2, maart: 3, april: 4, mei: 5, juni: 6, juli: 7, augustus: 8, september: 9, oktober: 10, november: 11, december: 12 };
  const w = /^(\d{1,2}) ([a-z]+) (\d{4})$/i.exec(text.trim());
  if (w && months[w[2].toLowerCase()]) return { status: "zeker", datum: `${w[3]}-${String(months[w[2].toLowerCase()]).padStart(2, "0")}-${w[1].padStart(2, "0")}` };
  const n = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text.trim());
  if (n) {
    const a = Number(n[1]), b = Number(n[2]), y = n[3];
    const fmt = (d, m) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (a > 12 && b <= 12) return { status: "zeker", datum: fmt(a, b) };
    if (b > 12 && a <= 12) return { status: "zeker", datum: fmt(b, a) };
    if (a === b) return { status: "zeker", datum: fmt(a, b) };
    if (a > 12 && b > 12) return { status: "onleesbaar", reden: "geen geldige datum" };
    return { status: "controle_nodig", opties: [fmt(a, b), fmt(b, a)], reden: "dag en maand zijn uitwisselbaar" };
  }
  return { status: "onleesbaar", reden: "geen herkenbaar datumformaat" };
}

/** UTC-moment voor lokale tijd hh:mm op een kalenderdatum in een IANA-tijdzone (DST-veilig). */
export function zonedInstant(date, time, timeZone) {
  const p = toParts(date); const [hh, mm] = time.split(":").map(Number);
  let guess = Date.UTC(p.y, p.m - 1, p.d, hh, mm);
  for (let i = 0; i < 3; i++) {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(guess));
    const g = Object.fromEntries(f.map((x) => [x.type, x.value]));
    const asUTC = Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour, +g.minute);
    const want = Date.UTC(p.y, p.m - 1, p.d, hh, mm);
    if (asUTC === want) break;
    guess += want - asUTC;
  }
  return new Date(guess).toISOString();
}
/** Herinneringen x dagen vóór een kalenderdatum, om hh:mm lokale tijd. */
export function reminderInstants(deadline, daysBefore, time, timeZone) {
  return daysBefore.map((n) => ({ dagenVooraf: n, lokaleDatum: addDays(deadline, -n), tijd: time, tijdzone: timeZone, utc: zonedInstant(addDays(deadline, -n), time, timeZone) }));
}
