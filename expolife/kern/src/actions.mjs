// Acties met eigenaar, bronversie, reden, termijn, volgende stap en status. Afvinken = gebruikersverklaring.
import { reminderInstants } from "./dates.mjs";

export const STATUS = ["voorgesteld", "bevestigd", "gepland", "bezig", "afgehandeld_volgens_gebruiker", "afgehandeld_met_bewijs", "geannuleerd", "uitkomst_onbekend"];
const NEXT = {
  voorgesteld: ["bevestigd", "geannuleerd"],
  bevestigd: ["gepland", "bezig", "afgehandeld_volgens_gebruiker", "geannuleerd"],
  gepland: ["bezig", "afgehandeld_volgens_gebruiker", "afgehandeld_met_bewijs", "geannuleerd", "uitkomst_onbekend"],
  bezig: ["afgehandeld_volgens_gebruiker", "afgehandeld_met_bewijs", "geannuleerd", "uitkomst_onbekend"],
  afgehandeld_volgens_gebruiker: ["afgehandeld_met_bewijs", "bezig"],
  uitkomst_onbekend: ["afgehandeld_met_bewijs", "bezig", "geannuleerd"],
  afgehandeld_met_bewijs: [], geannuleerd: []
};
const EVIDENCE_TYPES = { betalen: ["bankafschrift", "betaalbevestiging_bank"], versturen: ["verzendbewijs", "ontvangstbevestiging"], bezwaar: ["ontvangstbevestiging"] };
const CRITICAL = ["termijn", "bedragCents", "handeling", "ontvanger"];

export class ActionStore {
  constructor() { this.items = new Map(); this.byKey = new Map(); this.seq = 0; this.log = []; }
  /** Idempotent: dezelfde idempotencyKey levert dezelfde actie (dubbelklik/retry). */
  propose(ownerId, { idempotencyKey, documentId, versie, handeling, reden, termijn = null, bedragCents = null, ontvanger = null, volgendeStap }) {
    const k = `${ownerId}|${idempotencyKey}`;
    if (this.byKey.has(k)) return this.items.get(this.byKey.get(k));
    const a = { id: `act_${++this.seq}`, ownerId, bron: { documentId, versie }, handeling, reden, termijn, bedragCents, ontvanger, volgendeStap,
      status: "voorgesteld", bevestigdVoor: null, herinneringen: [], historie: [] };
    this.items.set(a.id, a); this.byKey.set(k, a.id); return a;
  }
  get(ownerId, id) { const a = this.items.get(id); if (!a || a.ownerId !== ownerId) throw new Error("niet gevonden"); return a; }
  transition(ownerId, id, to, { bewijs, tijd } = {}) {
    const a = this.get(ownerId, id);
    if (!NEXT[a.status].includes(to)) throw new Error(`overgang ${a.status} -> ${to} niet toegestaan`);
    if (to === "afgehandeld_met_bewijs") {
      const ok = (EVIDENCE_TYPES[a.handeling] || []).includes(bewijs?.type);
      if (!ok) throw new Error("passend extern bewijs vereist");
    }
    a.historie.push({ van: a.status, naar: to, tijd, bewijs: bewijs?.type || null });
    a.status = to;
    if (to === "bevestigd") a.bevestigdVoor = snapshotCritical(a);
    if (["afgehandeld_volgens_gebruiker", "afgehandeld_met_bewijs", "geannuleerd"].includes(to))
      for (const r of a.herinneringen) if (r.status === "gepland") r.status = "gestopt";
    return a;
  }
  /** Pas na bevestiging: interne herinneringen plannen in gebruikerstijdzone (kalenderdatum blijft kalenderdatum). */
  schedule(ownerId, id, { dagenVooraf, tijd, tijdzone }) {
    const a = this.get(ownerId, id);
    if (!["bevestigd", "gepland"].includes(a.status)) throw new Error("eerst bevestigen");
    if (!a.termijn) throw new Error("geen termijn");
    for (const r of a.herinneringen) if (r.status === "gepland") r.status = "vervangen";
    for (const r of reminderInstants(a.termijn, dagenVooraf, tijd, tijdzone))
      a.herinneringen.push({ ...r, status: "gepland", sleutel: `${a.id}|${a.termijn}|${r.dagenVooraf}`, aflevering: "niet_verstuurd" });
    if (a.status === "bevestigd") this.transition(ownerId, id, "gepland");
    return a.herinneringen.filter((r) => r.status === "gepland");
  }
  /** Bron of termijn gewijzigd: toon verschil; herbevestiging alleen als de handeling inhoudelijk verandert. */
  sourceChanged(ownerId, id, { versie, wijzigingen }) {
    const a = this.get(ownerId, id);
    const diff = {};
    for (const [k, v] of Object.entries(wijzigingen)) if (CRITICAL.includes(k) && a[k] !== v) diff[k] = { oud: a[k], nieuw: v };
    Object.assign(a, wijzigingen); a.bron = { ...a.bron, versie };
    const herbevestigen = ["handeling", "bedragCents", "ontvanger"].some((k) => k in diff);
    if (herbevestigen && !["afgehandeld_met_bewijs", "geannuleerd"].includes(a.status)) {
      a.historie.push({ van: a.status, naar: "voorgesteld", reden: "wezenlijke wijziging: toestemming voor oude versie geldt niet" });
      a.status = "voorgesteld";
      for (const r of a.herinneringen) if (r.status === "gepland") r.status = "gestopt";
    }
    return { verschil: diff, herbevestigingNodig: herbevestigen };
  }
}
function snapshotCritical(a) { return Object.fromEntries(CRITICAL.map((k) => [k, a[k]])); }

/** Verzenden van herinneringen: idempotent per sleutel; meldingstekst zonder gevoelige inhoud. */
export function dispatchDue(actions, nowISO, sent = new Set()) {
  const out = [];
  for (const a of actions) for (const r of a.herinneringen) {
    if (r.status !== "gepland" || r.utc > nowISO || sent.has(r.sleutel)) continue;
    sent.add(r.sleutel); r.aflevering = "aangeboden_aan_provider";
    out.push({ sleutel: r.sleutel, tekst: "Je hebt een herinnering in ExpoLife.", diepeLink: `/acties/${a.id}` });
  }
  return out;
}
