// Administratieve eigen-risicoteller: voorlopig (zorgnota) vs afgerekend (verzekeraar). Geen medische details.
export function eigenRisico(entries, { jaar, verplichtEigenRisicoCents = null }) {
  const own = entries.filter((e) => e.jaar === jaar);
  const settledRefs = new Set(own.filter((e) => e.soort === "afrekening_verzekeraar").map((e) => e.declaratieRef));
  let afgerekend = 0, voorlopig = 0; const bronnen = [];
  for (const e of own) {
    if (e.soort === "afrekening_verzekeraar") { afgerekend += e.verrekendEigenRisicoCents; bronnen.push({ ref: e.declaratieRef, status: "afgerekend", bron: e.bron }); }
    else if (e.soort === "zorgnota" || (e.soort === "handmatig" && e.bevestigdDoorGebruiker)) {
      if (settledRefs.has(e.declaratieRef)) continue; // latere afrekening vervangt, geen dubbeltelling
      voorlopig += e.mogelijkEigenRisicoCents; bronnen.push({ ref: e.declaratieRef, status: "voorlopig", bron: e.bron });
    }
  }
  return {
    jaar, afgerekendCents: afgerekend, voorlopigCents: voorlopig,
    restantAfgerekendCents: verplichtEigenRisicoCents == null ? null : Math.max(0, verplichtEigenRisicoCents - afgerekend),
    grondslag: verplichtEigenRisicoCents == null ? "onbekend" : "door gebruiker/polis opgegeven", bronnen
  };
}
