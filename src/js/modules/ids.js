// ---- persistent ids (WEB-027, docs/architecture-mcp.md §5): every new entity gets a UUID, the same kind
// of id as the rows of the online database, so that it keeps its id when it goes online.
// ES module (WEB-014): it uses nothing from app.js. Old short ids ('m' + time, 't' + random…) stay valid.
export function newId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  // older browsers: a version 4 UUID from the same random source
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export function isUuid(s) {
  return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}
// an id that may be kept or received: an old short id (letters and digits) or a UUID
export function idOk(s) {
  return typeof s === 'string' && (/^[a-z0-9]{2,20}$/i.test(s) || isUuid(s));
}
