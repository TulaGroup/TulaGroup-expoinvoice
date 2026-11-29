// Delen met Sagor: alleen een bewust gekozen, vaste momentopname van het jaaroverzicht.
import { createHash } from "node:crypto";

const BSN_RE = /\b\d{9}\b/g;
function elfproef(n) { const d = n.split("").map(Number); const s = d.slice(0, 8).reduce((a, x, i) => a + x * (9 - i), 0) - d[8]; return s % 11 === 0 && n !== "000000000"; }
const MEDICAL = /\b(diagnose|behandeling|medicij|therapie|ziekenhuisopname|psycholoog|operatie|zwanger)/i;

/** Controleer vrije omschrijvingen vóór delen: BSN, medische details, namen van andere gezinsleden. */
export function scanShareContent(rows, { otherHouseholdNames = [] } = {}) {
  const issues = [];
  rows.forEach((r, i) => {
    const t = String(r.omschrijving || "");
    for (const m of t.match(BSN_RE) || []) if (elfproef(m)) issues.push({ rij: i, soort: "identiteitsnummer (BSN)" });
    if (MEDICAL.test(t)) issues.push({ rij: i, soort: "mogelijk medisch detail" });
    for (const n of otherHouseholdNames) if (n && t.toLowerCase().includes(n.toLowerCase())) issues.push({ rij: i, soort: "gegevens van ander gezinslid" });
  });
  return issues;
}

export class ShareService {
  constructor(clock) { this.now = clock; this.snapshots = new Map(); this.shares = new Map(); this.seq = 0; this.history = []; }
  /** Bevroren kopie met hash en bronversies; latere wijzigingen raken deze niet. */
  createSnapshot(ownerId, { overzichtId, periode, inhoud, bronVersies }) {
    const frozen = JSON.parse(JSON.stringify(inhoud));
    const hash = createHash("sha256").update(JSON.stringify(frozen)).digest("hex");
    const id = `snap_${++this.seq}`;
    this.snapshots.set(id, Object.freeze({ id, ownerId, overzichtId, periode, inhoud: frozen, hash, bronVersies }));
    return id;
  }
  /** Bevestiging is gebonden aan exact deze snapshot-hash, ontvanger, rechten en einddatum. */
  share(ownerId, { snapshotId, ontvanger, rechten, eindTijd, bevestigdeHash, issuesGezien = true }) {
    const s = this.snapshots.get(snapshotId);
    if (!s || s.ownerId !== ownerId) throw new Error("snapshot niet gevonden");
    if (bevestigdeHash !== s.hash) throw new Error("bevestiging hoort bij andere inhoud");
    if (!eindTijd) throw new Error("einddatum verplicht");
    if (!issuesGezien) throw new Error("gevoelige inhoud eerst bekijken");
    if (!rechten.every((r) => ["lezen", "downloaden"].includes(r))) throw new Error("onbekend recht");
    const id = `share_${++this.seq}`;
    this.shares.set(id, { id, ownerId, snapshotId, ontvanger, rechten, eindTijd, status: "actief", bevestigdOp: this.now() });
    this.history.push({ id, gebeurtenis: "gedeeld", tijd: this.now() }); // geen inhoud in historie
    return id;
  }
  revoke(ownerId, id) { const sh = this.shares.get(id); if (!sh || sh.ownerId !== ownerId) throw new Error("niet gevonden"); sh.status = "ingetrokken"; sh.ingetrokkenOp = this.now(); this.history.push({ id, gebeurtenis: "ingetrokken", tijd: this.now() }); }
  /** Elke toegang opnieuw controleren met SERVERtijd; client-klok wordt genegeerd. */
  access(requester, shareId, recht, _clientClock) {
    const sh = this.shares.get(shareId);
    if (!sh) return { ok: false, reden: "onbekend" };
    if (requester.userId !== sh.ontvanger) return { ok: false, reden: "niet de ontvanger" };
    if (sh.status !== "actief") return { ok: false, reden: sh.status };
    if (!sh.eindTijd) return { ok: false, reden: "oud deelrecht zonder einddatum: opnieuw bevestigen" };
    if (this.now() >= sh.eindTijd) { sh.status = "verlopen"; return { ok: false, reden: "verlopen" }; }
    if (!sh.rechten.includes(recht)) return { ok: false, reden: "recht niet toegekend" };
    // Korte, eenmalige downloadtoken i.p.v. publieke/langdurige URL
    return { ok: true, inhoud: this.snapshots.get(sh.snapshotId).inhoud, downloadToken: recht === "downloaden" ? { geldigTot: this.now() + 60_000, shareId } : null };
  }
  /** Downloadtoken wordt bij gebruik opnieuw tegen de actuele deelstatus gecontroleerd. */
  redeem(requester, token) { if (this.now() > token.geldigTot) return { ok: false, reden: "token verlopen" }; return this.access(requester, token.shareId, "downloaden"); }
  ownerView(ownerId) { return [...this.shares.values()].filter((s) => s.ownerId === ownerId).map((s) => ({ id: s.id, ontvanger: s.ontvanger, status: this.now() >= s.eindTijd && s.status === "actief" ? "verlopen" : s.status, eindTijd: s.eindTijd })); }
  /** Legacy-import: deelrechten zonder einddatum blijven inactief tot hernieuwde bevestiging. */
  importLegacy(rows) { for (const r of rows) this.shares.set(r.id, { ...r, status: r.eindTijd ? r.status : "herbevestiging_nodig" }); }
}
