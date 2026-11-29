// Herstel uit back-up: verwijderingen en intrekkingen uit het (apart bewaarde) journaal opnieuw toepassen.
export function reconcileAfterRestore(restored, journal, { journalCompleteSince }) {
  const tomb = new Map(journal.filter((j) => j.type === "verwijderd").map((j) => [j.objectId, j.tijd]));
  const revoked = new Set(journal.filter((j) => j.type === "ingetrokken").map((j) => j.shareId));
  const objects = restored.objects.map((o) => {
    if (tomb.has(o.id)) return { ...o, deleted: true };
    if (o.backupTijd < journalCompleteSince) return { ...o, quarantined: true, reden: "verwijderstatus niet betrouwbaar vast te stellen" };
    return o;
  });
  const shares = restored.shares.map((s) => revoked.has(s.id) ? { ...s, status: "ingetrokken" }
    : { ...s, status: s.status === "actief" ? "herbevestiging_nodig" : s.status, reden: "na herstel geblokkeerd tot toestemmingsversie is gecontroleerd" });
  return { objects, shares };
}
