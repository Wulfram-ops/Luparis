// ---- the tactical geometry of a battle map (WEB-029, docs/etude-grimoire-uvtt.md): walls, doors and lights as lines
// and points, what a hero sees. ES module, pure functions: no page, no storage, nothing of the map on screen.
// Unit: the square; (0, 0) is the corner of the first one, (0.5, 0.5) its middle. Never pixels.
// The squares and objects of a map stay the truth: their geometry is deduced (geoDerive) and never saved. What is saved
// with the map (GEO in map-state.js, `geo` in a map state) is only what cannot be deduced, or null:
//   lines  [{ id, k, p: [[x, y], …], sight, light, move, side, h, src }]
//   doors  [{ id, k, a, b, st, secret, obj }]
//   lights [{ id, x, y, r, core, c, i, shadow, on, fx, obj }]
//   amb { l, c, baked } · cut ['x,y', …] squares whose deduced geometry the GM removed · moveRule · ext
// sight / light / move: 1 blocks, 0 does not, 'half' hinders without blocking. `move` is information: nothing here ever
// refuses a move (Fred's rule), the map's moveRule decides and it is 'off' unless the GM chooses otherwise.
// All of it is the GM's: mpView never sends `geo` to the players (a secret door would show in it).
export const GEO_LINES = ['wall', 'low', 'fence', 'rock', 'veg', 'object'],
  GEO_DOORS = ['door', 'gate', 'window', 'curtain'],
  GEO_STATES = ['shut', 'open', 'locked', 'broken'];
const MAX = { lines: 5000, points: 60000, doors: 2000, lights: 1000, ext: 20000 };

const round = v => Math.round(v * 1e4) / 1e4,
  list = v => (Array.isArray(v) ? v : []),
  oneOf = (v, l) => (l.includes(v) ? v : l[0]),
  colour = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d),
  block = (v, d) => (v === 'half' ? 'half' : v === undefined ? d : v ? 1 : 0),
  within = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, round(v))) : d),
  point = p =>
    Array.isArray(p) && p.length >= 2 && [p[0], p[1]].every(v => Number.isFinite(v) && Math.abs(v) <= 512)
      ? [round(p[0]), round(p[1])]
      : null,
  ident = id => (typeof id === 'string' && /^[\w-]{1,40}$/.test(id) ? id : crypto.randomUUID()),
  square = c => (typeof c === 'string' && /^\d{1,3},\d{1,3}$/.test(c) ? c : null);

export function geoEmpty() {
  return { v: 1, lines: [], doors: [], lights: [], amb: null, cut: [], moveRule: 'off', ext: null };
}
// what a map file, a saved map or an import brings, cleaned; null when nothing is left to keep
export function geoClean(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
  const o = geoEmpty();
  let left = MAX.points;
  for (const l of list(g.lines).slice(0, MAX.lines)) {
    const p = list(l && l.p)
      .map(point)
      .filter((q, i, a) => q && !(i && a[i - 1] && a[i - 1][0] === q[0] && a[i - 1][1] === q[1]));
    if (p.length < 2 || p.length > left) continue;
    left -= p.length;
    o.lines.push({
      id: ident(l.id),
      k: oneOf(l.k, GEO_LINES),
      p,
      sight: block(l.sight, 1),
      light: block(l.light, 1),
      move: block(l.move, 1),
      side: l.side === 1 || l.side === -1 ? l.side : 0,
      h: within(l.h, 0, 100, null),
      src: l.src === 'uvtt' ? 'uvtt' : 'hand',
    });
  }
  for (const d of list(g.doors).slice(0, MAX.doors)) {
    const a = point(d && d.a),
      b = point(d && d.b);
    if (!a || !b || (a[0] === b[0] && a[1] === b[1])) continue;
    o.doors.push({
      id: ident(d.id),
      k: oneOf(d.k, GEO_DOORS),
      a,
      b,
      st: oneOf(d.st, GEO_STATES),
      secret: d.secret ? 1 : 0,
      obj: square(d.obj),
    });
  }
  for (const l of list(g.lights).slice(0, MAX.lights)) {
    const p = l && point([l.x, l.y]),
      r = p ? within(l.r, 0, 256, 0) : 0;
    if (!r) continue;
    o.lights.push({
      id: ident(l.id),
      x: p[0],
      y: p[1],
      r,
      core: within(l.core, 0, r, round(r / 2)),
      c: colour(l.c, '#ffb060'),
      i: within(l.i, 0, 10, 1),
      shadow: l.shadow === undefined || l.shadow ? 1 : 0,
      on: l.on === undefined || l.on ? 1 : 0,
      fx: oneOf(l.fx, ['none', 'fire', 'pulse']),
      obj: square(l.obj),
    });
  }
  if (g.amb && typeof g.amb === 'object')
    o.amb = { l: within(g.amb.l, 0, 1, 1), c: colour(g.amb.c, '#ffffff'), baked: g.amb.baked ? 1 : 0 };
  o.cut = [...new Set(list(g.cut).map(square).filter(Boolean))].slice(0, 16384);
  o.moveRule = oneOf(g.moveRule, ['off', 'hint', 'block']);
  if (g.ext && typeof g.ext === 'object' && !Array.isArray(g.ext) && JSON.stringify(g.ext).length <= MAX.ext)
    o.ext = g.ext;
  const kept =
    o.lines.length || o.doors.length || o.lights.length || o.cut.length || o.amb || o.ext || o.moveRule !== 'off';
  return kept ? o : null;
}
// the board becomes n × n squares: what lies wholly outside goes, like the objects and the markers
export function geoCrop(g, n) {
  if (!g) return null;
  const inside = ([x, y]) => x <= n && y <= n;
  return geoClean({
    ...g,
    lines: g.lines.filter(l => l.p.some(inside)),
    doors: g.doors.filter(d => inside(d.a) && inside(d.b)),
    lights: g.lights.filter(l => inside([l.x, l.y])),
    cut: g.cut.filter(c => c.split(',').every(v => +v < n)),
  });
}

// ---- geometry of the squares
const closed = p => p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1];
// the obstacle an asset makes: a disc or a box of the size the catalogue gives, turned with the object
function shape(a, x, y, r) {
  const [w, h] = a.body || a.size || [0.7, 0.7];
  if (a.round) return ring(x, y, w / 2);
  const [i, j] = r % 2 ? [h / 2, w / 2] : [w / 2, h / 2];
  return [
    [x - i, y - j],
    [x + i, y - j],
    [x + i, y + j],
    [x - i, y + j],
    [x - i, y - j],
  ].map(p => p.map(round));
}
const ring = (x, y, r) =>
  Array.from({ length: 9 }, (_, i) => [
    round(x + r * Math.cos((i * Math.PI) / 4)),
    round(y + r * Math.sin((i * Math.PI) / 4)),
  ]);
// closed outlines of the squares where has(x, y), drawn a little inside them so that their edge stays visible.
// The inside is on their right (y goes down), as for ring(): with side −1 they stop who looks from outside, and someone
// standing in the wood or on the rock looks out of it
function outlines(n, has, inset) {
  const from = new Map(),
    out = [],
    add = (x, y, dx, dy) => {
      const k = x + ',' + y;
      if (!from.has(k)) from.set(k, []);
      from.get(k).push({ x, y, dx, dy });
    };
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      if (!has(x, y)) continue;
      if (!has(x, y - 1)) add(x, y, 1, 0);
      if (!has(x + 1, y)) add(x + 1, y, 0, 1);
      if (!has(x, y + 1)) add(x + 1, y + 1, -1, 0);
      if (!has(x - 1, y)) add(x, y + 1, 0, -1);
    }
  for (const l of from.values())
    while (l.length) {
      const loop = [];
      let e = l.pop();
      while (e) {
        loop.push(e);
        const next = from.get(e.x + e.dx + ',' + (e.y + e.dy)) || [];
        // two squares touching by a corner stay two outlines: turn towards the inside first
        const i = next.findIndex(f => f.dx === -e.dy && f.dy === e.dx);
        e = next.splice(i < 0 ? 0 : i, 1)[0];
      }
      const p = [];
      loop.forEach((f, i) => {
        const b = loop[(i || loop.length) - 1];
        if (b.dx === f.dx && b.dy === f.dy) return;
        // the inside is on the right of each edge
        p.push([round(f.x + inset * (-b.dy - f.dy)), round(f.y + inset * (b.dx + f.dx))]);
      });
      p.push(p[0]);
      out.push(p);
    }
  return out;
}
const DECO_LOW = ['bush', 'reed', 'dead', 'hay', 'cactus', 'crate'];
// what stands on a raised square that is not a wall, as the watercolour paints it (cls in 11-watercolor.js)
function relief(m, x, y) {
  const h = m.H[x][y],
    f = m.F[x][y],
    d = !f && m.deco ? m.deco[Math.min(h, m.deco.length) - 1] : 0;
  if (!f && m.deco) {
    if (!d) return h > 1 ? 'rock' : '';
    return d === 'rock' || d === 'pillar' ? 'rock' : DECO_LOW.includes(d) ? 'low' : 'tree';
  }
  if (h === 1 && (!f || f === 6)) return ['foret', 'marais', 'prairie', 'gen'].includes(m.bio) ? 'tree' : 'rock';
  // a paved or wooden step is only a floor one square higher
  return h > 1 || f === 7 || f === 13 ? 'rock' : '';
}
// m: { N, H, F, objs, bio, deco (what the biome grows on heights 1, 2, 3), assets (the catalogue) }, cut: squares left out
export function geoDerive(m, cut = []) {
  const n = m.N,
    out = { lines: [], doors: [], lights: [] },
    off = new Set(cut),
    key = (x, y) => x + ',' + y,
    on = (x, y) => x >= 0 && y >= 0 && x < n && y < n,
    doors = new Map(),
    line = (k, p, o) =>
      out.lines.push({
        id: 'd:' + k + ':' + p[0] + ':' + p.at(-1),
        k,
        p,
        sight: 1,
        light: 1,
        move: 1,
        side: closed(p) ? -1 : 0,
        h: null,
        src: 'map',
        ...o,
      });
  for (const o of m.objs) if (o.k === 'door' && on(o.x, o.y)) doors.set(key(o.x, o.y), o);
  const stone = (x, y) => on(x, y) && m.F[x][y] === 4 && m.H[x][y] > 0 && !doors.has(key(x, y)),
    wall = (x, y) => stone(x, y) && !off.has(key(x, y)),
    door = (x, y) => doors.has(key(x, y)) && !off.has(key(x, y)),
    high = (x, y) => on(x, y) && !stone(x, y) && m.H[x][y] > 1;
  // the rim of the walls: a massive block keeps only the squares that touch something else
  const rim = [];
  for (let x = 0; x < n; x++) {
    rim[x] = [];
    for (let y = 0; y < n; y++) {
      let e = 0;
      if (wall(x, y))
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (on(x + i, y + j) && !wall(x + i, y + j)) e = 1;
      rim[x][y] = e && (m.H[x][y] > 1 ? 2 : 1); // 2: a full wall, 1: a low one
    }
  }
  const at = (x, y) => (on(x, y) ? rim[x][y] : 0),
    how = t => (t === 2 ? {} : { sight: 'half', light: 0 });
  // lines through the middle of the wall squares, along x then along y
  for (const flip of [0, 1]) {
    const r = (i, j) => (flip ? at(j, i) : at(i, j)),
      isDoor = (i, j) => (flip ? door(j, i) : door(i, j)),
      // where a line stops: at the edge beside a door or at a free end, in the middle where another wall crosses
      end = (i, j, s) => {
        if (isDoor(i + s, j) || r(i + s, j)) return 0.5;
        if (r(i, j - 1) || r(i, j + 1)) return 0;
        return (flip ? high(j, i + s) : high(i + s, j)) ? 0.75 : 0.5;
      };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const t = r(i, j);
        if (!t || r(i - 1, j) === t) continue;
        let e = i;
        while (r(e + 1, j) === t) e++;
        if (e === i && !r(i - 1, j) && !r(i + 1, j) && !isDoor(i - 1, j) && !isDoor(i + 1, j)) continue;
        // a wall two squares thick has two lines: no rungs between them
        if (e === i + 1 && [-1, 1].every(d => r(i, j + d) && r(e, j + d))) continue;
        const a = i + 0.5 - end(i, j, -1),
          b = e + 0.5 + end(e, j, 1);
        let h = 9;
        for (let q = i; q <= e; q++) h = Math.min(h, flip ? m.H[j][q] : m.H[q][j]);
        if (b > a)
          line(
            t === 2 ? 'wall' : 'low',
            flip
              ? [
                  [j + 0.5, a],
                  [j + 0.5, b],
                ]
              : [
                  [a, j + 0.5],
                  [b, j + 0.5],
                ],
            { ...how(t), h },
          );
      }
  }
  // wall squares that touch only by a corner, and lone ones
  for (let x = 0; x < n; x++)
    for (let y = 0; y < n; y++) {
      const t = at(x, y);
      if (!t) continue;
      for (const d of [-1, 1])
        if (at(x + 1, y + d) && !at(x + 1, y) && !at(x, y + d))
          line(
            t === 2 && at(x + 1, y + d) === 2 ? 'wall' : 'low',
            [
              [x + 0.5, y + 0.5],
              [x + 1.5, y + d + 0.5],
            ],
            { ...how(Math.min(t, at(x + 1, y + d))), h: Math.min(m.H[x][y], m.H[x + 1][y + d]) },
          );
      let alone = 1;
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++) if ((i || j) && (at(x + i, y + j) || (!(i && j) && door(x + i, y + j)))) alone = 0;
      if (alone) line(t === 2 ? 'wall' : 'low', ring(x + 0.5, y + 0.5, 0.4), { ...how(t), h: m.H[x][y] });
    }
  // trees, bushes, rocks and cliffs of the land
  const land = [];
  for (let x = 0; x < n; x++) {
    land[x] = [];
    for (let y = 0; y < n; y++)
      land[x][y] =
        m.H[x][y] > 0 && m.F[x][y] !== 4 && !off.has(key(x, y)) && !doors.has(key(x, y)) ? relief(m, x, y) : '';
  }
  const is = (x, y, k) => on(x, y) && land[x][y] === k;
  for (const p of outlines(n, (x, y) => is(x, y, 'tree'), 0.15)) line('veg', p, {});
  for (const p of outlines(n, (x, y) => is(x, y, 'low'), 0.15))
    line('veg', p, { sight: 'half', light: 0, move: 0, h: 1 });
  for (const p of outlines(n, (x, y) => is(x, y, 'rock') && m.H[x][y] === 1, 0.15))
    line('rock', p, { sight: 'half', light: 0, h: 1 });
  for (const h of [2, 3])
    for (const p of outlines(n, (x, y) => is(x, y, 'rock') && m.H[x][y] >= h, 0.15)) line('rock', p, { h });
  // the objects and what the catalogue says of them
  for (const o of m.objs) {
    const b = m.assets[o.k],
      a = b && o.o && b.states ? { ...b, ...b.states.open } : b;
    if (!a || !on(o.x, o.y) || off.has(key(o.x, o.y))) continue;
    const cell = key(o.x, o.y),
      x = o.x + 0.5,
      y = o.y + 0.5;
    if (o.k === 'door') {
      // same axis as its drawing (doorAxis in 10-render.js)
      const w = (i, j) => on(i, j) && (m.F[i][j] === 4 || m.H[i][j] > 1),
        alongX = w(o.x - 1, o.y) || w(o.x + 1, o.y) || !(w(o.x, o.y - 1) || w(o.x, o.y + 1));
      out.doors.push({
        id: 'd:door:' + cell,
        k: 'door',
        a: alongX ? [o.x, y] : [x, o.y],
        b: alongX ? [o.x + 1, y] : [x, o.y + 1],
        st: o.o ? 'open' : 'shut',
        secret: o.hid ? 1 : 0,
        obj: cell,
      });
      continue;
    }
    if (a.vis === 1 || a.move === 1) {
      const sight = a.vis !== 1 ? 0 : a.cover === 'half' ? 'half' : 1;
      line('object', shape(a, x, y, o.r || 0), { sight, light: sight === 1 ? 1 : 0, move: a.move === 1 ? 1 : 0 });
    }
    if (a.light)
      out.lights.push({
        id: 'd:light:' + cell,
        x,
        y,
        r: a.light.r,
        core: a.light.core,
        c: a.light.c,
        i: 1,
        shadow: 1,
        on: 1,
        fx: a.light.fx,
        obj: cell,
      });
  }
  return out;
}
// the whole geometry of a map: what its squares say, minus what the GM removed, plus what is saved with it
export function geoAll(m, geo) {
  const g = geo || geoEmpty(),
    d = geoDerive(m, g.cut);
  return {
    ...g,
    lines: [...d.lines, ...g.lines],
    doors: [...d.doors, ...g.doors],
    lights: [...d.lights, ...g.lights],
    amb: g.amb || { l: 1, c: '#ffffff', baked: 0 },
  };
}

// ---- what is seen from a point
// the segments that stop `what` ('sight' or 'light') for someone at eye: { x, y, z } (z: height of their square).
// They look over what is not higher than where they stand.
export function geoSegs(g, what, eye) {
  const S = [],
    { x, y, z = 0 } = eye;
  for (const l of g.lines) {
    if (l[what] !== 1 || (l.h !== null && l.h <= z)) continue;
    const p = l.p;
    // the outline of an imported piece of furniture: who stands on it is not blind
    if (l.k === 'object' && !l.side && closed(p)) {
      let inside = false;
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1],
          [bx, by] = p[i];
        if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) inside = !inside;
      }
      if (inside) continue;
    }
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1],
        [bx, by] = p[i];
      // one way: side 1 stops those on the right of the line as it was drawn (y goes down), -1 those on its left
      if (l.side && Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax)) !== l.side) continue;
      S.push([ax, ay, bx, by]);
    }
  }
  for (const d of g.doors)
    if ((d.k === 'door' || d.k === 'curtain') && (d.st === 'shut' || d.st === 'locked')) S.push([...d.a, ...d.b]);
  return S;
}
// the polygon seen from (x, y) up to R squares away, as points in turning order. Rays go to every end of a segment in
// range; each ray only meets the segments of the squares it crosses, so a big map with thousands of walls stays quick.
export function geoSee(x, y, segs, R = 200) {
  const grid = new Map(),
    near = [],
    angles = [],
    cell = (i, j) => i * 4096 + j;
  let x0 = x,
    x1 = x,
    y0 = y,
    y1 = y;
  for (const s of segs) {
    const [a, b, c, d] = s,
      t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
    if (Math.hypot(a + t * (c - a) - x, b + t * (d - b) - y) > R) continue;
    const id = near.push(s) - 1;
    x0 = Math.min(x0, a, c);
    x1 = Math.max(x1, a, c);
    y0 = Math.min(y0, b, d);
    y1 = Math.max(y1, b, d);
    for (const v of [Math.atan2(b - y, a - x), Math.atan2(d - y, c - x)]) angles.push(v - 1e-5, v, v + 1e-5);
    // the squares under the segment, column by column, with a hair of margin
    const [l, r] = a < c ? [s, [c, d]] : [[c, d], s];
    for (let i = Math.floor(l[0] - 1e-6); i <= Math.floor(r[0] + 1e-6); i++) {
      const w = r[0] - l[0],
        q = u => (w < 1e-9 ? null : l[1] + ((Math.max(l[0], Math.min(r[0], u)) - l[0]) / w) * (r[1] - l[1])),
        v0 = q(i) ?? b,
        v1 = q(i + 1) ?? d;
      for (let j = Math.floor(Math.min(v0, v1) - 1e-6); j <= Math.floor(Math.max(v0, v1) + 1e-6); j++) {
        const k = cell(i + 1024, j + 1024);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(id);
      }
    }
  }
  for (let i = 0; i < 72; i++) angles.push(-Math.PI + (i * Math.PI) / 36);
  angles.sort((p, q) => p - q);
  const out = [];
  let prev = null;
  for (const an of angles) {
    if (an === prev) continue;
    prev = an;
    const u = Math.cos(an),
      v = Math.sin(an),
      su = u < 0 ? -1 : 1,
      sv = v < 0 ? -1 : 1,
      du = Math.abs(u) < 1e-12 ? Infinity : 1 / Math.abs(u),
      dv = Math.abs(v) < 1e-12 ? Infinity : 1 / Math.abs(v);
    let i = Math.floor(x),
      j = Math.floor(y),
      tu = du === Infinity ? Infinity : (su > 0 ? i + 1 - x : x - i) * du,
      tv = dv === Infinity ? Infinity : (sv > 0 ? j + 1 - y : y - j) * dv,
      m = R;
    for (let t = 0; t < m && i >= x0 - 1 && i <= x1 + 1 && j >= y0 - 1 && j <= y1 + 1; ) {
      for (const id of grid.get(cell(i + 1024, j + 1024)) || []) {
        const [a, b, c, d] = near[id],
          e = c - a,
          f = d - b,
          k = u * f - v * e;
        if (Math.abs(k) < 1e-12) continue;
        const r = ((a - x) * f - (b - y) * e) / k,
          w = ((a - x) * v - (b - y) * u) / k;
        if (r > 1e-9 && w >= -1e-9 && w <= 1 + 1e-9 && r < m) m = r;
      }
      t = Math.min(tu, tv);
      if (tu < tv) ((i += su), (tu += du));
      else ((j += sv), (tv += dv));
    }
    out.push([x + u * m, y + v * m]);
  }
  return out;
}
