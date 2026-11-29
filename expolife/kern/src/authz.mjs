// Serverzijdige autorisatie per verzoek EN per object. Rol of betaalstatus geeft nooit inhoudsrechten.
// subject: { userId, kind: 'gebruiker'|'werkgever'|'hq'|'support'|'platform'|'kantoor', households?: [householdId], officeId? }
// object : { id, ownerId, scope: 'persoonlijk'|'huishouden', householdId?, sharedWith?: [{subjectId, rights:[...], snapshotId?}] , deleted?, quarantined? }
const CONTENT_DENIED_KINDS = new Set(["werkgever", "hq", "support", "platform", "kantoor"]);

export function can(subject, action, object) {
  if (!subject || !object) return deny("geen subject of object");
  if (object.deleted || object.quarantined) return deny("object verwijderd of in quarantaine");
  if (CONTENT_DENIED_KINDS.has(subject.kind)) return deny(`rol ${subject.kind} heeft geen inzage in ExpoLife-inhoud`);
  if (object.ownerId === subject.userId) return allow("eigenaar");
  if (object.scope === "huishouden" && object.householdId && (subject.households || []).includes(object.householdId)
      && (object.householdRights || ["lezen"]).includes(action)) return allow("expliciet gedeeld huishoudonderdeel");
  return deny("geen eigenaar en niet gedeeld");
}
const allow = (r) => ({ ok: true, reden: r });
const deny = (r) => ({ ok: false, reden: r });

/** Alle lijst-, zoek- en telroutes gaan door hetzelfde filter: tellingen lekken niets. */
export function visible(subject, action, objects) { return objects.filter((o) => can(subject, action, o).ok); }
export function count(subject, objects) { return visible(subject, "lezen", objects).length; }
/** De eigenaar komt uit de sessie op de server, nooit uit de request-body. */
export function ownerFromRequest(session, body) {
  if (!session?.userId) throw new Error("niet ingelogd");
  if (body && "ownerId" in body && body.ownerId !== session.userId) throw new Error("ownerId uit browser genegeerd/afgewezen");
  return session.userId;
}
