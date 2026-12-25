// ---- where the pages of the graph go (39b-lore-graph.js): pure calculation, no document, tested in Node.
// Links pull like springs, pages push each other away, a light pull to the middle keeps lonely ones in sight.
// A page is only compared with those of its neighbourhood (a grid of cells), so a few hundred pages cost about a
// millisecond a step; the layout cools down and stops: nothing is computed once it is still.
const PUSH = 210; // beyond this distance two pages ignore each other
const LINK = 62;

// nodes: [{ id }], links: [[a, b]] by place in nodes; at: positions kept from before, Map id → [x, y];
// wide: width / height of the frame, so that the picture spreads the way the screen does
export function graphLayout(nodes, links, at = new Map(), wide = 1) {
  const n = nodes.length,
    x = new Float64Array(n),
    y = new Float64Array(n),
    vx = new Float64Array(n),
    vy = new Float64Array(n),
    deg = new Uint16Array(n),
    near = Array.from({ length: n }, () => []),
    ok = links.filter(
      l => Array.isArray(l) && l[0] !== l[1] && l.every(i => Number.isInteger(i) && i >= 0 && i < n) && l.length === 2,
    );
  for (const [a, b] of ok) {
    deg[a]++;
    deg[b]++;
    near[a].push(b);
    near[b].push(a);
  }
  // a sunflower for the first places: even, always the same, never two pages on one point
  let known = 0;
  for (let i = 0; i < n; i++) {
    const p = at.get(nodes[i].id),
      r = 26 * Math.sqrt(i + 0.6),
      t = i * 2.399963;
    if (p) known++;
    x[i] = p ? p[0] : r * Math.cos(t);
    y[i] = p ? p[1] : r * Math.sin(t);
  }
  const g = { n, x, y, deg, near, links: ok, held: -1, heat: n > 1 ? (known === n ? 0 : known > n / 2 ? 0.35 : 1) : 0 };
  const cells = new Map();
  g.step = () => {
    if (g.heat <= 0) return false;
    const h = g.heat;
    cells.clear();
    for (let i = 0; i < n; i++) {
      const c = Math.floor(x[i] / PUSH) * 65536 + Math.floor(y[i] / PUSH);
      const l = cells.get(c);
      if (l) l.push(i);
      else cells.set(c, [i]);
    }
    const push = (i, j) => {
      let dx = x[i] - x[j],
        dy = y[i] - y[j],
        d2 = dx * dx + dy * dy;
      if (d2 > PUSH * PUSH) return;
      if (d2 < 1) {
        dx = (i - j) % 2 ? 0.7 : -0.7;
        dy = 0.7;
        d2 = 1;
      }
      const f = (h * 2100 * (1 - d2 / (PUSH * PUSH))) / (d2 + 60);
      dx *= f / 8;
      dy *= f / 8;
      vx[i] += dx;
      vy[i] += dy;
      vx[j] -= dx;
      vy[j] -= dy;
    };
    for (const [c, l] of cells) {
      for (let p = 0; p < l.length; p++) for (let q = p + 1; q < l.length; q++) push(l[p], l[q]);
      for (const o of [65536, 1, 65537, 65535]) {
        const m = cells.get(c + o);
        if (m) for (const i of l) for (const j of m) push(i, j);
      }
    }
    for (const [a, b] of ok) {
      const dx = x[b] - x[a],
        dy = y[b] - y[a],
        d = Math.hypot(dx, dy) || 1,
        f = (h * 0.22 * (d - LINK - 3 * Math.sqrt(Math.min(deg[a], deg[b])))) / d,
        s = deg[a] / (deg[a] + deg[b]); // the page with fewer links moves more
      vx[a] += dx * f * (1 - s);
      vy[a] += dy * f * (1 - s);
      vx[b] -= dx * f * s;
      vy[b] -= dy * f * s;
    }
    for (let i = 0; i < n; i++) {
      vx[i] -= (x[i] * 0.012 * h) / wide;
      vy[i] -= y[i] * 0.012 * h * Math.min(wide, 2);
      vx[i] *= 0.62;
      vy[i] *= 0.62;
      if (i === g.held) {
        vx[i] = vy[i] = 0;
        continue;
      }
      const v = Math.hypot(vx[i], vy[i]),
        k = v > 28 ? 28 / v : 1;
      x[i] += vx[i] * k;
      y[i] += vy[i] * k;
    }
    g.heat = h * 0.978 < 0.012 ? 0 : h * 0.978;
    return g.heat > 0;
  };
  return g;
}
// the frame around the pages given (all of them by default): { x, y, w, h }
export function graphBox(g, only) {
  let a = Infinity,
    b = Infinity,
    c = -Infinity,
    d = -Infinity;
  for (let i = 0; i < g.n; i++) {
    if (only && !only(i)) continue;
    a = Math.min(a, g.x[i]);
    b = Math.min(b, g.y[i]);
    c = Math.max(c, g.x[i]);
    d = Math.max(d, g.y[i]);
  }
  return a > c ? { x: 0, y: 0, w: 0, h: 0 } : { x: a, y: b, w: c - a, h: d - b };
}
