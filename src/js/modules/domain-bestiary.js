// ---- bestiary validation (WEB-027, docs/architecture-mcp.md §4). Pure: no page, no storage.
// ES module (WEB-014): it uses nothing from app.js.

// a list of monsters as it may be kept: each with an id, a name and a type
export function bestiaryClean(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(
      m =>
        m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        m.id &&
        (typeof m.n === 'string' || Array.isArray(m.n)) &&
        typeof m.type === 'string',
    )
    .map(m => ({ ...m, hab: Array.isArray(m.hab) ? m.hab.filter(h => typeof h === 'string') : [] }));
}
