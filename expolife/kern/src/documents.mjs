// Documenten, versies en extracties met bronbewijs. Een samenvatting vervangt het origineel niet.
import { createHash } from "node:crypto";
import { parseDocumentDate } from "./dates.mjs";
import { toCents } from "./money.mjs";

export const MAX_BYTES = 15 * 1024 * 1024;
export const STATUSES = ["ontvangen", "verwerken", "gereed_voor_controle", "gedeeltelijk_gelezen", "onleesbaar", "mislukt"];
export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

export class DocumentStore {
  constructor() { this.docs = new Map(); this.seq = 0; }
  /** Upload maakt altijd een nieuwe logische instantie; gelijke hash => melding mogelijk duplicaat (niet verwijderen). */
  upload(ownerId, { filename, bytes, mime }) {
    if (bytes.length > MAX_BYTES) return { ok: false, fout: "bestand te groot", herstel: `maximaal ${MAX_BYTES / 1048576} MB` };
    if (!["application/pdf", "image/jpeg", "image/png"].includes(mime)) return { ok: false, fout: "bestandstype niet toegestaan", herstel: "upload pdf, jpg of png" };
    const hash = sha256(bytes);
    const dups = [...this.docs.values()].filter((d) => d.ownerId === ownerId && d.versions.some((v) => v.hash === hash)).map((d) => d.id);
    const id = `doc_${++this.seq}`;
    this.docs.set(id, { id, ownerId, filename, versions: [{ versie: 1, hash, mime, status: "ontvangen", extracties: [], correcties: [] }] });
    return { ok: true, id, mogelijkDuplicaatVan: dups };
  }
  /** Vervangende versie: eerdere versie + bronbewijs blijven bestaan. */
  addVersion(ownerId, id, { bytes, mime }) {
    const d = this.get(ownerId, id);
    const v = { versie: d.versions.length + 1, hash: sha256(bytes), mime, status: "ontvangen", extracties: [], correcties: [] };
    d.versions.push(v); return v.versie;
  }
  get(ownerId, id) { const d = this.docs.get(id); if (!d || d.ownerId !== ownerId) throw new Error("niet gevonden"); return d; }
  current(ownerId, id) { const d = this.get(ownerId, id); return d.versions[d.versions.length - 1]; }
  setStatus(ownerId, id, versie, status) { if (!STATUSES.includes(status)) throw new Error("onbekende status"); this.get(ownerId, id).versions[versie - 1].status = status; }

  /**
   * Leg extractie vast. fields: [{veld, waarde, pagina, passage}] (ruwe tekst uit OCR/tekstextractie).
   * Geeft per veld een controle-status; niets wordt stilzwijgend ingevuld.
   */
  recordExtraction(ownerId, id, versie, { extractor, extractorVersie, tijd, fields, ontbrekendePaginas = [] }) {
    const v = this.get(ownerId, id).versions[versie - 1];
    const out = [];
    const amounts = {};
    for (const f of fields) {
      const base = { veld: f.veld, bron: { documentId: id, versie, hash: v.hash, pagina: f.pagina ?? null, passage: f.passage ?? null } };
      if (!f.pagina || !f.passage) { out.push({ ...base, status: "controle_nodig", reden: "geen bronpassage" }); continue; }
      if (/datum$/i.test(f.veld)) {
        const p = parseDocumentDate(f.waarde);
        out.push(p.status === "zeker" ? { ...base, waarde: p.datum, status: "gelezen" } : { ...base, opties: p.opties, status: "controle_nodig", reden: p.reden });
      } else if (/bedrag$/i.test(f.veld)) {
        try { const c = toCents(f.waarde); (amounts[f.veld] ||= new Set()).add(c); out.push({ ...base, waardeCents: c, valuta: f.valuta || null, status: f.valuta ? "gelezen" : "controle_nodig", reden: f.valuta ? undefined : "valuta onbekend" }); }
        catch { out.push({ ...base, status: "controle_nodig", reden: "bedrag onleesbaar" }); }
      } else out.push({ ...base, waarde: f.waarde, status: "gelezen" });
    }
    for (const [veld, set] of Object.entries(amounts)) if (set.size > 1)
      for (const o of out) if (o.veld === veld) { o.status = "controle_nodig"; o.reden = "tegenstrijdige bedragen in document"; }
    const rec = { extractor, extractorVersie, tijd, velden: out, ownerId };
    v.extracties.push(rec);
    v.status = out.length === 0 ? "onleesbaar" : ontbrekendePaginas.length ? "gedeeltelijk_gelezen" : "gereed_voor_controle";
    rec.ontbrekendePaginas = ontbrekendePaginas;
    return rec;
  }
  /** Correctie door gebruiker: zichtbaar wie, wanneer, oud/nieuw. Brontekst blijft ongewijzigd. */
  correct(ownerId, id, versie, veld, nieuw, door, tijd) {
    const v = this.get(ownerId, id).versions[versie - 1];
    const last = v.extracties[v.extracties.length - 1];
    const f = last.velden.find((x) => x.veld === veld);
    v.correcties.push({ veld, oud: f?.waarde ?? f?.waardeCents ?? null, nieuw, door, tijd, betekenis: "door gebruiker gecontroleerd, niet onafhankelijk bewezen" });
  }
  effective(ownerId, id, versie) {
    const v = this.get(ownerId, id).versions[versie - 1];
    const last = v.extracties[v.extracties.length - 1]; if (!last) return {};
    const r = {};
    for (const f of last.velden) r[f.veld] = { waarde: f.waarde ?? f.waardeCents ?? null, status: f.status, herkomst: "extractie", bron: f.bron };
    for (const c of v.correcties) r[c.veld] = { ...r[c.veld], waarde: c.nieuw, status: "door_gebruiker_bevestigd", herkomst: `correctie door ${c.door}` };
    return r;
  }
}
