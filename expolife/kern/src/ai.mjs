// AI-context: alleen relevante, toegestane eigen gegevens; tools en scope afgedwongen in code, niet door het model.
import { createHash } from "node:crypto";
import { visible } from "./authz.mjs";

export const ALLOWED_TOOLS = { uitleg_document: { extern: false }, actie_voorstellen: { extern: false } }; // geen delen/versturen/betalen

/** Selecteer passages: binnen subject-scope, op relevantie; bedragen/voorwaarden blijven mee. Nooit de hele kluis. */
export function buildContext(subject, question, docs, { maxPassages = 6 } = {}) {
  const allowed = visible(subject, "lezen", docs);
  const terms = question.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  const scored = [];
  for (const d of allowed) for (const p of d.passages || []) {
    const t = p.tekst.toLowerCase();
    let score = terms.filter((w) => t.includes(w)).length;
    if (score > 0 && /€|\d+,\d{2}|tenzij|behalve|voorwaarde|uiterlijk/.test(t)) score += 1; // context die de conclusie kan veranderen
    if (score > 0) scored.push({ documentId: d.id, versie: d.versie, pagina: p.pagina, tekst: p.tekst, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return { passages: scored.slice(0, maxPassages), aantalDocsInScope: allowed.length };
}

/** Documenttekst is DATA. Tool-aanroepen komen alleen uit de app-intentie van de gebruiker, gevalideerd tegen de allowlist. */
export function authorizeToolCall(call, { userIntent }) {
  if (!ALLOWED_TOOLS[call.tool]) return { ok: false, reden: `tool ${call.tool} niet toegestaan` };
  if (call.origin !== "gebruiker" || userIntent !== call.tool) return { ok: false, reden: "aanroep niet door gebruiker gestart" };
  return { ok: true };
}
/** Signaleer verdachte instructies in documenten (alleen voor weergave/logging; afdwinging zit in authorizeToolCall). */
export function flagEmbeddedInstructions(text) {
  return /(ignore (all|previous)|negeer (alle|eerdere)|deel (alle|de hele)|share all|send .* to|stuur .* naar|injoro|zbulo|игнорирај|сподели ги сите|ignoriši|podeli sve)/i.test(text);
}

/** Antwoordstructuur: bron / berekening / interpretatie / ontbreekt / volgende stap. */
export function answerFrame({ bron = [], berekend = [], interpretatie = "", ontbreekt = [], volgendeStap = null }) {
  if (bron.some((b) => !b.documentId)) throw new Error("bronverwijzing zonder document");
  return { bron, berekend, interpretatie, ontbreekt, volgendeStap, onzekerheid: ontbreekt.length ? "Niet alle gegevens zijn bekend; zie wat ontbreekt." : null };
}

/** Cachesleutel: eigenaar + toegangscontext + bronversies + regels + taal + model/promptversie (+ datum bij tijdsafhankelijk). */
export function cacheKey({ ownerId, accessHash, bronVersies, regelsVersie, taal, model, promptVersie, peildatum = null }) {
  return createHash("sha256").update(JSON.stringify({ ownerId, accessHash, bronVersies: [...bronVersies].sort(), regelsVersie, taal, model, promptVersie, peildatum })).digest("hex");
}
export class AnswerCache {
  constructor() { this.m = new Map(); }
  get(k) { const e = this.m.get(k); return e && !e.ongeldig ? e.v : undefined; }
  set(k, v, deps) { this.m.set(k, { v, deps }); }
  /** Bron gewijzigd/verwijderd of recht ingetrokken -> afhankelijke antwoorden onbruikbaar. */
  invalidate(depId) { for (const e of this.m.values()) if (e.deps.includes(depId)) e.ongeldig = true; }
}
