// ---- seeded randomness: the same seed always paints and generates the same map.
// ES module (WEB-014, docs/plan-modules-es.md): it uses nothing from app.js.

// noise in [0, 1) for a cell (x, y) and a channel k
export function rnd(x, y, k) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(k + 3, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// a seeded generator: mulberry(seed)() gives the next number in [0, 1)
export function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedOf(id, d) {
  if (d && +d.seed) return +d.seed;
  let h = 2166136261;
  for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
