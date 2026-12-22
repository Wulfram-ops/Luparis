// ---- map validation (WEB-027, docs/architecture-mcp.md §4: one set of rules for the site, the tests and,
// later, the server). Pure functions: no page, no storage. ES module (WEB-014): it uses nothing from app.js.
import { idOk } from './ids.js';

// a board of N×N cells (N up to 128: the slider sizes, and a battle map fitted to an imported picture)
export function stateGrid(G, n) {
  return (
    Array.isArray(G) && G.length === n && G.every(r => (typeof r === 'string' || Array.isArray(r)) && r.length === n)
  );
}
// a map state that can be applied: checked without changing anything
export function stateOk(d) {
  const n = d && d.N;
  return Number.isInteger(n) && n >= 1 && n <= 128 && stateGrid(d.H, n);
}
// the battle map picture of a map: its id and its size in squares
export function mimgValid(m) {
  if (!m || typeof m !== 'object' || !idOk(m.id)) return null;
  const c = Math.round(+m.c),
    r = Math.round(+m.r);
  if (!(c >= 1 && c <= 128 && r >= 1 && r <= 128)) return null;
  return { id: m.id, c, r, g: m.g ? 1 : 0, n: typeof m.n === 'string' ? m.n.slice(0, 80) : '' };
}
export function propR(v) {
  return Math.round(v * 100) / 100;
}
// objects laid on the map: at most 200 with a valid picture id and sizes
export function propsValid(l) {
  if (!Array.isArray(l)) return [];
  const out = [];
  for (const p of l.slice(0, 200)) {
    if (!p || typeof p !== 'object' || !idOk(p.id)) continue;
    const x = +p.x,
      y = +p.y,
      w = +p.w,
      h = +p.h,
      a = +p.a || 0;
    if (![x, y, w, h, a].every(Number.isFinite)) continue;
    if (w < 0.1 || h < 0.1 || w > 128 || h > 128 || Math.abs(x) > 256 || Math.abs(y) > 256) continue;
    out.push({ id: p.id, x: propR(x), y: propR(y), w: propR(w), h: propR(h), a: propR(((a % 360) + 360) % 360) });
  }
  return out;
}
