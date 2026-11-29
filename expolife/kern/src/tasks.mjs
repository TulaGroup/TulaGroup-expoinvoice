// Taakverwerking: atomaire claim, lease + heartbeat, fencing (late oude poging verworpen), idempotentie,
// rechtencheck vóór externe verwerking en vóór vrijgave, "uitkomst onbekend" na externe timeout, budget vooraf reserveren.
export class TaskQueue {
  constructor(clock, { leaseMs = 30_000, maxAttempts = 3 } = {}) { this.now = clock; this.leaseMs = leaseMs; this.maxAttempts = maxAttempts; this.tasks = new Map(); this.byKey = new Map(); this.seq = 0; }
  enqueue({ idempotencyKey, ownerId, soort, invoerVersie, extern = false }) {
    if (this.byKey.has(idempotencyKey)) return this.tasks.get(this.byKey.get(idempotencyKey));
    const t = { id: `task_${++this.seq}`, idempotencyKey, ownerId, soort, invoerVersie, extern, status: "wachtend", poging: 0, leaseTot: 0, resultaat: null, log: [] };
    this.tasks.set(t.id, t); this.byKey.set(idempotencyKey, t.id); return t;
  }
  /** Atomaire claim (in een DB: UPDATE ... WHERE status='wachtend' OR leaseTot<now RETURNING). */
  claim(workerId) {
    for (const t of this.tasks.values()) {
      const expired = t.status === "bezig" && t.leaseTot < this.now();
      if (t.status === "wachtend" || expired) {
        if (expired && t.extern) { t.status = "uitkomst_onbekend"; t.log.push("lease verlopen tijdens externe aanroep: eerst uitkomst nagaan"); continue; }
        if (t.poging >= this.maxAttempts) { t.status = "mislukt"; continue; }
        t.status = "bezig"; t.poging += 1; t.worker = workerId; t.leaseTot = this.now() + this.leaseMs;
        return { taskId: t.id, fencing: t.poging };
      }
    }
    return null;
  }
  heartbeat(taskId, fencing) { const t = this.tasks.get(taskId); if (t.poging !== fencing || t.status !== "bezig") return false; t.leaseTot = this.now() + this.leaseMs; return true; }
  /** Resultaat alleen geaccepteerd van de actuele poging, en alleen als het recht nog bestaat. */
  complete(taskId, fencing, resultaat, stillAuthorized) {
    const t = this.tasks.get(taskId);
    if (t.poging !== fencing) return { ok: false, reden: "late resultaat van oude poging verworpen" };
    if (t.status !== "bezig") return { ok: false, reden: `taak is ${t.status}` };
    if (!stillAuthorized(t)) { t.status = "geblokkeerd"; t.log.push("recht ingetrokken: resultaat niet vrijgegeven"); return { ok: false, reden: "recht ingetrokken" }; }
    t.status = "klaar"; t.resultaat = resultaat; return { ok: true };
  }
  externalTimeout(taskId, fencing, lookup) {
    const t = this.tasks.get(taskId); if (t.poging !== fencing) return;
    const found = lookup?.(t);
    if (found === undefined) { t.status = "uitkomst_onbekend"; t.log.push("externe timeout; uitkomst niet terug te vinden, niet blind herhaald"); }
    else { t.status = "klaar"; t.resultaat = found; }
  }
  cancelForRevocation(ownerId, predicate) {
    for (const t of this.tasks.values()) if (t.ownerId === ownerId && predicate(t) && ["wachtend", "bezig"].includes(t.status)) {
      t.status = t.extern && t.status === "bezig" ? "annulering_gevraagd" : "geannuleerd"; t.log.push("geannuleerd na intrekken/verwijderen");
    }
  }
}

/** Budget: reserveer vóór start (ook bij gelijktijdige taken). Bestaande herinneringen vallen erbuiten. */
export class UsageBudget {
  constructor(limitUnits) { this.limit = limitUnits; this.used = 0; this.reserved = 0; }
  reserve(units) { if (this.used + this.reserved + units > this.limit) return { ok: false, reden: "AI-budget bereikt; geen betaalde uitbreiding gestart" }; this.reserved += units; return { ok: true }; }
  settle(reservedUnits, actualUnits) { this.reserved -= reservedUnits; this.used += actualUnits; }
  release(units) { this.reserved -= units; }
}
