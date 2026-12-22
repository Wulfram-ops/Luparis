// ---- "Lavis & Aquarelle" battle map: the whole static map (paper, washes, ink, hatching, stamps) is painted once
// into an offscreen canvas, in view coordinates; drawNow only lays it under the tokens, zones and tools.
// Rebuilt when the terrain, the objects, the biome, the size or the rotation change.
let wcBuild, wcStampAt;
{
  // Luparis — "Lavis & Aquarelle" battle map mock-up.
  // Static layer (paper, washes, ink, hatching, stamps) is drawn once into an offscreen canvas;
  // the live layer (tokens, fog, pencil) is redrawn only when something moves.
  let S = 34; // pixels per cell, chosen at each build
  const PAL = {
    paper: '#f2e8d3',
    ink: '#2f261d',
    water: '#5f8fa8',
    floor: '#c9a46c',
    stone: '#b7ab97',
    path: '#d2aa7c',
    grass: '#8faa63',
    forest: '#5f7f43',
    rock: '#8d877b',
    snow: '#e9eef2',
    sand: '#dcc48e',
    mud: '#7d6847',
    ice: '#a9cbd8',
    wood: '#a8794a',
  };
  const BIO = {
    gen: '#b5ba92',
    foret: '#9db36f',
    prairie: '#b2bf78',
    montagne: '#b3ad97',
    volcan: '#8e7c6c',
    donjon: '#b9b0a2',
    neige: '#e6ebee',
    desert: '#dcc690',
    marais: '#8f9a6a',
  };
  // colours of the blooms over the land, per biome ('A' is replaced by the alpha)
  const BLOOM = {
    gen: ['rgba(214,176,110,A)', 'rgba(120,150,80,A)', 'rgba(160,170,110,A)'],
    foret: ['rgba(214,176,110,A)', 'rgba(90,130,60,A)', 'rgba(70,110,55,A)', 'rgba(190,190,100,A)'],
    prairie: ['rgba(225,190,110,A)', 'rgba(130,165,80,A)', 'rgba(200,200,110,A)'],
    montagne: ['rgba(180,160,130,A)', 'rgba(130,140,110,A)', 'rgba(150,140,125,A)'],
    volcan: ['rgba(150,90,60,A)', 'rgba(90,80,75,A)', 'rgba(190,120,70,A)'],
    desert: ['rgba(225,180,110,A)', 'rgba(200,150,90,A)', 'rgba(230,205,150,A)'],
    neige: ['rgba(170,190,210,A)', 'rgba(200,210,220,A)'],
    marais: ['rgba(120,130,80,A)', 'rgba(150,140,90,A)', 'rgba(90,110,70,A)'],
  };
  // what fills the hollows: water, or lava on a volcano
  const LIQ = { volcan: '#c4552a', marais: '#6f8a5e' };

  function rng(a) {
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- procedural paper: white cold-pressed watercolour paper, no image to download
  function paper(w, h) {
    const c = new OffscreenCanvas(w, h),
      g = c.getContext('2d'),
      R = rng(7);
    g.fillStyle = '#fbf9f3';
    g.fillRect(0, 0, w, h);
    // the grain: thousands of tiny pits and bumps
    for (let i = 0; i < w * h * 0.02; i++) {
      const x = R() * w,
        y = R() * h,
        v = R();
      g.fillStyle = v < 0.5 ? `rgba(120,110,95,${0.04 + R() * 0.05})` : `rgba(255,255,255,${0.3 + R() * 0.4})`;
      g.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 1.5);
    }
    for (let i = 0; i < 25; i++) {
      const x = R() * w,
        y = R() * h,
        r = 60 + R() * 200,
        gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(190,175,150,${0.03 + R() * 0.03})`);
      gr.addColorStop(1, 'rgba(190,175,150,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return c;
  }
  // a noise field for pigment granulation and blooms
  let NOISE = null;
  function noise(w, h) {
    if (NOISE && NOISE.width === w && NOISE.height === h && NOISE.s === S) return NOISE;
    const c = new OffscreenCanvas(w, h),
      g = c.getContext('2d'),
      R = rng(99);
    // granulation in proportion to the cell (it used to be fixed in pixels: once the picture was
    // scaled up on screen, cell-sized soft blotches made the ground look blurred)
    const n = Math.round(((w * h) / (S * S)) * 2.2);
    for (let i = 0; i < n; i++) {
      const x = R() * w,
        y = R() * h,
        r = S * (0.08 + R() * 0.32),
        gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${0.2 + R() * 0.35})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < w * h * 0.03; i++) {
      g.fillStyle = `rgba(0,0,0,${R() * 0.5})`;
      g.fillRect(R() * w, R() * h, 1.5, 1.5);
    }
    c.s = S;
    return (NOISE = c);
  }

  // ---- classify each cell
  function cls(m, x, y) {
    const h = m.H[x][y],
      f = m.F[x][y];
    if (f === 4 && h > 0) return 'wall';
    if (h < 0) return 'water';
    // raised natural cells take the biome's decor: trees, pines, bushes, reeds… or rocks
    if (h > 0 && !f && m.D) {
      const d = m.D[x][y];
      return d === 'rock' ? 'outcrop' : d ? 'veg' : 'mound';
    }
    if (h > 0 && (f === 0 || f === 6 || f === 13 || f === 7))
      return (m.bio === 'foret' || m.bio === 'marais' || m.bio === 'prairie' || m.bio === 'gen') &&
        f !== 13 &&
        f !== 7 &&
        h === 1
        ? 'tree'
        : 'outcrop';
    if (f === 2 || f === 4 || f === 7) return m.bio === 'donjon' ? 'stone' : f === 2 ? 'stone' : 'rockfloor';
    if (f === 3 || f === 5) return 'wood';
    if (f === 1 || f === 11) return 'path';
    if (f === 6) return 'grass';
    if (f === 8) return 'snow';
    if (f === 9) return 'sand';
    if (f === 10) return 'mud';
    if (f === 12) return 'ice';
    if (f === 13) return 'rockfloor';
    return 'ground';
  }
  const WASH = {
    water: PAL.water,
    stone: PAL.stone,
    rockfloor: PAL.rock,
    wood: PAL.wood,
    path: PAL.path,
    grass: PAL.grass,
    snow: PAL.snow,
    sand: PAL.sand,
    mud: PAL.mud,
    ice: PAL.ice,
    tree: PAL.grass,
    outcrop: PAL.grass,
  };

  // one wash: the region's cells, softened, with uneven pigment (granulation, blooms) and a darker dried edge.
  // spread > 0 lets the colour bleed past the cells like a loose brush.
  function wash(g, cells, color, alpha, seed, rim = true, spread = 0.18, crisp = false) {
    if (!cells.length) return;
    // work only on the cells' bounding box (plus a margin for the bleed): much faster on big maps
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1,
      y1 = -1;
    for (const [x, y] of cells) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
    const W0 = g.canvas.width,
      H0 = g.canvas.height,
      pad = Math.ceil(S * (Math.max(0, spread) + 0.4)),
      ox = Math.max(0, x0 * S - pad),
      oy = Math.max(0, y0 * S - pad),
      w = Math.min(W0, (x1 + 1) * S + pad) - ox,
      h = Math.min(H0, (y1 + 1) * S + pad) - oy,
      R = rng(seed),
      M = new OffscreenCanvas(w, h),
      m = M.getContext('2d');
    // mask: the region's organic outline (no more squares), grown by the bleed (or shrunk when spread < 0),
    // then softened a little (a crisp edge reads as a dried wash; a wide blur read as an out-of-focus ground)
    m.translate(-ox, -oy);
    m.fillStyle = '#000';
    m.strokeStyle = '#000';
    m.lineJoin = 'round';
    // built things (roofs) keep their straight edges
    const path = crisp
      ? cells.reduce((p, [x, y]) => (p.rect(x * S, y * S, S, S), p), new Path2D())
      : loopPath(organic(cells, Math.round(W0 / S), seed));
    m.fill(path);
    if (spread) {
      m.lineWidth = Math.abs(spread) * 2 * S;
      if (spread < 0) m.globalCompositeOperation = 'destination-out';
      m.stroke(path);
      m.globalCompositeOperation = 'source-over';
    }
    const P = new OffscreenCanvas(w, h),
      p = P.getContext('2d');
    p.filter = `blur(${Math.max(1, Math.round(S * 0.06))}px)`;
    p.drawImage(M, 0, 0);
    p.drawImage(M, 0, 0);
    p.filter = 'none';
    p.globalCompositeOperation = 'source-in';
    p.fillStyle = color;
    p.fillRect(0, 0, w, h);
    // granulation: lift some pigment off in soft patches
    p.globalCompositeOperation = 'destination-out';
    p.globalAlpha = 0.35;
    p.drawImage(noise(W0, H0), -ox + (R() - 0.5) * 4 * S, -oy + (R() - 0.5) * 4 * S);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = alpha;
    g.drawImage(P, ox, oy);
    g.restore();
    if (!rim || cells.length < 4) return;
    // dried edge: the crisp mask minus a shrunken, softer copy leaves a band along the border
    const E = new OffscreenCanvas(w, h),
      e = E.getContext('2d');
    e.filter = `blur(${Math.max(0.6, S * 0.012)}px)`;
    e.drawImage(M, 0, 0);
    e.filter = `blur(${Math.max(2, S * 0.05)}px)`;
    e.globalCompositeOperation = 'destination-out';
    e.drawImage(M, 0, 0);
    e.drawImage(M, 0, 0);
    e.filter = 'none';
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = color;
    e.fillRect(0, 0, w, h);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = alpha * 0.55;
    g.drawImage(E, ox, oy);
    g.restore();
  }

  // outline loops of a set of cells, smoothed (Chaikin) so banks and shores read as curves
  function contours(cells, N, smooth = 4) {
    const inSet = new Set(cells.map(([x, y]) => x + ',' + y)),
      has = (x, y) => inSet.has(x + ',' + y),
      edges = new Map(),
      key = (x, y) => x + ',' + y;
    // a vertex can start two edges (cells touching by a corner): keep both, or a loop breaks and the fill inverts
    const add = (a, b) => {
      const k = key(...a);
      edges.has(k) ? edges.get(k).push(b) : edges.set(k, [b]);
    };
    const take = k => {
      const l = edges.get(k);
      if (!l) return null;
      const v = l.pop();
      if (!l.length) edges.delete(k);
      return v;
    };
    for (const [x, y] of cells) {
      if (!has(x, y - 1)) add([x, y], [x + 1, y]);
      if (!has(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!has(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!has(x - 1, y)) add([x, y + 1], [x, y]);
    }
    const loops = [];
    while (edges.size) {
      const k0 = edges.keys().next().value,
        v0 = take(k0);
      const loop = [k0.split(',').map(Number), v0];
      let cur = v0;
      for (let i = 0; i < 100000; i++) {
        const nx = take(key(...cur));
        if (!nx) break;
        loop.push(nx);
        cur = nx;
      }
      // drop the map edge itself: a river leaving the map has no bank there
      loops.push(loop);
    }
    const chaikin = pts => {
      const o = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[i + 1];
        o.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
      }
      return o;
    };
    if (!smooth) return loops;
    return loops.map(l =>
      chaikin(chaikin(chaikin(chaikin(l)))).map(([x, y]) => [
        x,
        y,
        x <= 0.01 || y <= 0.01 || x >= N - 0.01 || y >= N - 0.01,
      ]),
    );
  }

  // organic outline of a set of cells (WEB-024): the cell edges, relaxed so that staircases become slopes and
  // corners curves, then pushed along their normal by a smooth, seeded noise. A region reads as a brushed
  // patch, not as squares; the same seed gives the same outline (the wash and its ink bank agree).
  // Points on the map border stay there. Returns loops of [x, y, onBorder] in cell units.
  function organic(cells, N, seed, amp = 0.2) {
    const R = rng(seed * 7919 + cells.length),
      edge = (x, y) => x <= 0.01 || y <= 0.01 || x >= N - 0.01 || y >= N - 0.01,
      out = [];
    for (const raw of contours(cells, N, 0)) {
      // the raw loop repeats its first point at the end; add the edge midpoints for a finer curve
      const L = raw[0][0] === raw[raw.length - 1][0] && raw[0][1] === raw[raw.length - 1][1] ? raw.slice(0, -1) : raw;
      if (L.length < 3) continue;
      let P = [];
      for (let i = 0; i < L.length; i++) {
        const a = L[i],
          b = L[(i + 1) % L.length];
        P.push([a[0], a[1]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
      const n = P.length,
        pin = P.map(([x, y]) => edge(x, y));
      for (let it = 0; it < 4; it++)
        P = P.map((p, i) =>
          pin[i]
            ? p
            : [
                p[0] * 0.5 + (P[(i + n - 1) % n][0] + P[(i + 1) % n][0]) * 0.25,
                p[1] * 0.5 + (P[(i + n - 1) % n][1] + P[(i + 1) % n][1]) * 0.25,
              ],
        );
      // smooth noise along the outline: two slow waves and a little tremble
      const f1 = 0.6 + R() * 0.5,
        f2 = 1.7 + R() * 0.9,
        p1 = R() * 6.3,
        p2 = R() * 6.3;
      let len = 0;
      const Q = [];
      for (let i = 0; i < n; i++) {
        const a = P[(i + n - 1) % n],
          b = P[(i + 1) % n],
          p = P[i];
        if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
        let nx = b[1] - a[1],
          ny = a[0] - b[0];
        const nl = Math.hypot(nx, ny) || 1,
          d = pin[i] ? 0 : amp * (Math.sin(len * f1 + p1) * 0.6 + Math.sin(len * f2 + p2) * 0.3 + (R() - 0.5) * 0.25);
        nx /= nl;
        ny /= nl;
        Q.push([p[0] + nx * d, p[1] + ny * d, pin[i]]);
      }
      out.push(Q);
    }
    return out;
  }
  // a closed path through the loops, in pixels, with curves through the midpoints
  function loopPath(loops) {
    const p = new Path2D();
    for (const L of loops) {
      const n = L.length,
        m = i => [((L[i][0] + L[(i + 1) % n][0]) / 2) * S, ((L[i][1] + L[(i + 1) % n][1]) / 2) * S];
      p.moveTo(...m(n - 1));
      for (let i = 0; i < n; i++) p.quadraticCurveTo(L[i][0] * S, L[i][1] * S, ...m(i));
      p.closePath();
    }
    return p;
  }

  // a slightly trembling ink line
  function inkLine(g, x1, y1, x2, y2, R, wd = 1.2) {
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 8));
    g.lineWidth = wd * (0.8 + R() * 0.5);
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        jx = (R() - 0.5) * 0.9,
        jy = (R() - 0.5) * 0.9;
      const px = x1 + (x2 - x1) * t + jx,
        py = y1 + (y2 - y1) * t + jy;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
  }

  // ---- object stamps (Path2D-like drawing in cell units, ink + a touch of wash)
  function stamp(g, o, R) {
    const cx = (o.x + 0.5) * S,
      cy = (o.y + 0.5) * S,
      k = o.k;
    g.save();
    g.translate(cx, cy);
    g.rotate(((o.r || 0) * Math.PI) / 2);
    g.strokeStyle = PAL.ink;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const ink = (path, fill) => {
      if (fill) {
        g.globalAlpha = 0.55;
        g.fillStyle = fill;
        g.fill(path);
        g.globalAlpha = 1;
      }
      g.lineWidth = 1.4;
      g.stroke(path);
    };
    const P = () => new Path2D(),
      s = S;
    let p = P();
    if (asset(g, o, s, ink)) {
      g.restore();
      return;
    }
    switch (k) {
      case 'door':
        p.rect(-s * 0.5, -s * 0.12, s, s * 0.24);
        ink(p, o.o ? null : PAL.wood);
        if (o.o) {
          const q = P();
          q.moveTo(-s * 0.5, -s * 0.1);
          q.lineTo(-s * 0.5, s * 0.45);
          g.lineWidth = 2;
          g.stroke(q);
        }
        break;
      case 'chest': {
        const a = k === 'chest' ? 0.3 : 0.32;
        p.rect(-s * a, -s * (k === 'chest' ? 0.2 : a), s * a * 2, s * (k === 'chest' ? 0.4 : a * 2));
        ink(p, PAL.wood);
        const q = P();
        if (k === 'crate') {
          q.moveTo(-s * a, -s * a);
          q.lineTo(s * a, s * a);
          q.moveTo(s * a, -s * a);
          q.lineTo(-s * a, s * a);
        } else {
          q.moveTo(-s * a, 0);
          q.lineTo(s * a, 0);
        }
        g.lineWidth = 0.9;
        g.stroke(q);
        break;
      }
      case 'table':
      case 'counter':
      case 'bench':
      case 'bed':
      case 'shelf':
      case 'rack': {
        const dims = {
          table: [0.42, 0.3],
          counter: [0.48, 0.2],
          bench: [0.42, 0.12],
          bed: [0.3, 0.45],
          shelf: [0.48, 0.16],
          rack: [0.45, 0.1],
        }[k];
        p.rect(-s * dims[0], -s * dims[1], s * dims[0] * 2, s * dims[1] * 2);
        ink(p, k === 'bed' ? '#b89a7a' : PAL.wood);
        if (k === 'bed') {
          const q = P();
          q.rect(-s * 0.24, -s * 0.4, s * 0.48, s * 0.16);
          ink(q, '#efe6d4');
        }
        if (k === 'shelf' || k === 'rack') {
          const q = P();
          for (let i = -2; i <= 2; i++) {
            q.moveTo(i * s * 0.18, -s * dims[1]);
            q.lineTo(i * s * 0.18, s * dims[1]);
          }
          g.lineWidth = 0.7;
          g.stroke(q);
        }
        break;
      }
      case 'chair':
      case 'throne':
        p.rect(-s * 0.18, -s * 0.18, s * 0.36, s * 0.36);
        ink(p, k === 'throne' ? '#a6463a' : PAL.wood);
        p = P();
        p.moveTo(-s * 0.2, -s * 0.24);
        p.lineTo(s * 0.2, -s * 0.24);
        g.lineWidth = 2.4;
        g.stroke(p);
        break;
      case 'altar':
        p.rect(-s * 0.4, -s * 0.24, s * 0.8, s * 0.48);
        ink(p, '#d9d2c5');
        p = P();
        p.rect(-s * 0.3, -s * 0.14, s * 0.6, s * 0.28);
        g.lineWidth = 0.8;
        g.stroke(p);
        break;
      case 'statue':
        p.arc(0, 0, s * 0.34, 0, 7);
        ink(p, '#d9d2c5');
        p = P();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * s * 0.22, Math.sin(a) * s * 0.22);
        }
        p.closePath();
        g.lineWidth = 0.9;
        g.stroke(p);
        break;
      case 'brazier':
      case 'hearth': {
        const r = k === 'campfire' ? 0.3 : 0.24;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2,
            q = P();
          q.arc(Math.cos(a) * s * r, Math.sin(a) * s * r, s * 0.07, 0, 7);
          ink(q, '#9b958a');
        }
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.6);
        gr.addColorStop(0, 'rgba(236,140,40,.75)');
        gr.addColorStop(1, 'rgba(236,140,40,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, s * 0.6, 0, 7);
        g.fill();
        break;
      }
      case 'sarco':
        p.roundRect(-s * 0.26, -s * 0.44, s * 0.52, s * 0.88, s * 0.18);
        ink(p, '#cfc6b6');
        p = P();
        p.moveTo(0, -s * 0.28);
        p.lineTo(0, s * 0.22);
        p.moveTo(-s * 0.13, -s * 0.1);
        p.lineTo(s * 0.13, -s * 0.1);
        g.lineWidth = 1;
        g.stroke(p);
        break;
      case 'bones':
        g.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const a = R() * Math.PI,
            x = (R() - 0.5) * s * 0.4,
            y = (R() - 0.5) * s * 0.4;
          inkLine(
            g,
            x - Math.cos(a) * s * 0.16,
            y - Math.sin(a) * s * 0.16,
            x + Math.cos(a) * s * 0.16,
            y + Math.sin(a) * s * 0.16,
            R,
            1.6,
          );
        }
        p.arc(s * 0.12, -s * 0.1, s * 0.09, 0, 7);
        ink(p, '#efe6d4');
        break;
      case 'trap':
        g.setLineDash([3, 3]);
        p.rect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
        ink(p, o.o ? '#2f261d' : null);
        g.setLineDash([]);
        break;
      case 'well':
        p.arc(0, 0, s * 0.36, 0, 7);
        ink(p, '#9b958a');
        p = P();
        p.arc(0, 0, s * 0.22, 0, 7);
        ink(p, PAL.water);
        break;
      case 'cart':
        p.rect(-s * 0.36, -s * 0.24, s * 0.72, s * 0.48);
        ink(p, PAL.wood);
        g.lineWidth = 3;
        inkLine(g, -s * 0.2, -s * 0.32, s * 0.2, -s * 0.32, R, 3);
        inkLine(g, -s * 0.2, s * 0.32, s * 0.2, s * 0.32, R, 3);
        break;
      case 'crystal':
        for (let i = 0; i < 3; i++) {
          const q = P(),
            x = (i - 1) * s * 0.18,
            hgt = s * (0.25 + R() * 0.15);
          q.moveTo(x, -hgt);
          q.lineTo(x + s * 0.08, 0);
          q.lineTo(x, hgt * 0.4);
          q.lineTo(x - s * 0.08, 0);
          q.closePath();
          ink(q, '#8fb8d4');
        }
        break;
      case 'cage':
        p.rect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
        ink(p, null);
        p = P();
        for (let i = -2; i <= 2; i++) {
          p.moveTo(i * s * 0.14, -s * 0.36);
          p.lineTo(i * s * 0.14, s * 0.36);
        }
        g.lineWidth = 0.8;
        g.stroke(p);
        break;
      case 'lever':
        p.rect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
        ink(p, '#9b958a');
        inkLine(g, 0, 0, s * 0.2, o.o ? s * 0.25 : -s * 0.25, R, 2);
        break;
      case 'stall':
        p.rect(-s * 0.42, -s * 0.3, s * 0.84, s * 0.6);
        ink(p, '#c9675a');
        p = P();
        for (let i = -3; i <= 3; i++) {
          p.moveTo(i * s * 0.12, -s * 0.3);
          p.lineTo(i * s * 0.12, s * 0.3);
        }
        g.lineWidth = 0.6;
        g.stroke(p);
        break;
      case 'tree':
        canopy(g, 0, 0, s * 0.5, R);
        break;
      default:
        p.arc(0, 0, s * 0.25, 0, 7);
        ink(p, '#cfc6b6');
    }
    g.restore();
  }

  // ---- WEB-024 asset pack v1: hand-drawn assets with variants. Each object gets its own seeded randomness
  // (from its square and kind), so adding an object never redraws the others differently.
  // Variants: shape, small turn, size, tint and wash strength. Returns false for kinds drawn by stamp().
  function asset(g, o, s, ink) {
    const k = o.k;
    let h = 2166136261;
    for (const c of k + ':' + o.x + ':' + o.y) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const V = rng(h >>> 0),
      // a variant can be chosen (o.v: a palisade is all stakes), otherwise it comes from the seed
      vr = Number.isInteger(o.v) ? o.v & 3 : Math.floor(V() * 4),
      blob = (r, n, jag, fill, a = 0.6) => {
        // an irregular stone or patch: n points around a circle, pushed in and out
        const q = new Path2D();
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2,
            rr = r * (1 - jag + V() * jag * 2);
          q[i ? 'lineTo' : 'moveTo'](Math.cos(t) * rr, Math.sin(t) * rr * (0.8 + V() * 0.3));
        }
        q.closePath();
        g.globalAlpha = a;
        g.fillStyle = fill;
        g.fill(q);
        g.globalAlpha = 1;
        g.lineWidth = 1.1;
        g.stroke(q);
        return q;
      },
      lavis = (x, y, r, col) => {
        // a soft round wash (shade under a thing, glow of a flame)
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, col);
        // fade to the same colour, transparent (fading to transparent black left a dark ring)
        gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      },
      tint = (base, d) => {
        // the same colour a little lighter or darker, for variety
        const n = parseInt(base.slice(1), 16),
          f = v => Math.max(0, Math.min(255, Math.round(v * (1 + d))));
        return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
      },
      STONE = '#b7ab97';
    // natural things turn a little and change size; built things stay square to the grid
    if (['rubble', 'rocks', 'stump', 'bush', 'tree', 'campfire', 'barrel', 'crystal'].includes(k)) {
      g.rotate((V() - 0.5) * 1.2);
      const sc = 0.9 + V() * 0.2;
      g.scale(sc, sc);
    }
    switch (k) {
      case 'pillar': {
        // a round column seen from above: square plinth, shaft, a ring of flutes on some variants
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(s * 0.1, s * 0.12, s * 0.5, 'rgba(70,60,50,.35)');
        g.restore();
        // half the variants stand on a square plinth, the others are a bare drum with a long cast shadow
        if (vr < 2) {
          const b = new Path2D();
          b.rect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
          ink(b, tint(STONE, (V() - 0.5) * 0.15));
        } else {
          g.save();
          g.globalCompositeOperation = 'multiply';
          g.fillStyle = 'rgba(70,60,50,.28)';
          g.beginPath();
          g.ellipse(s * 0.28, s * 0.3, s * 0.36, s * 0.22, 0.8, 0, 7);
          g.fill();
          g.restore();
        }
        const c = new Path2D();
        c.arc(0, 0, s * 0.34, 0, 7);
        ink(c, '#d9d3c6');
        g.lineWidth = 0.7;
        if (vr % 2) {
          for (let i = 0; i < 12; i++) {
            const t = (i / 12) * Math.PI * 2;
            inkLine(
              g,
              Math.cos(t) * s * 0.2,
              Math.sin(t) * s * 0.2,
              Math.cos(t) * s * 0.28,
              Math.sin(t) * s * 0.28,
              V,
              0.6,
            );
          }
        } else {
          g.beginPath();
          g.arc(0, 0, s * 0.2, 0, 7);
          g.stroke();
        }
        // light from the top left: a pale crescent
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, s * 0.24, Math.PI * 1.05, Math.PI * 1.5);
        g.stroke();
        return true;
      }
      case 'pillar_broken': {
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(s * 0.08, s * 0.1, s * 0.45, 'rgba(70,60,50,.3)');
        g.restore();
        // the stump of the shaft with a jagged top, and a fallen drum beside it
        const c = new Path2D(),
          n = 14;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2,
            r = s * (i % 3 ? 0.28 : 0.2 + V() * 0.06);
          c[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r);
        }
        c.closePath();
        ink(c, '#d4cdbf');
        g.lineWidth = 0.7;
        inkLine(g, -s * 0.12, -s * 0.05, s * 0.1, s * 0.08, V, 0.7);
        const a = V() * Math.PI * 2;
        g.save();
        g.translate(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36);
        g.rotate(a);
        const d = new Path2D();
        d.roundRect(-s * 0.1, -s * 0.13, s * 0.2, s * 0.26, s * 0.04);
        ink(d, '#cfc6b6');
        g.restore();
        return true;
      }
      case 'rubble': {
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(0, 0, s * 0.55, 'rgba(120,110,95,.3)');
        g.restore();
        const n = 4 + vr;
        for (let i = 0; i < n; i++) {
          g.save();
          g.translate((V() - 0.5) * s * 0.7, (V() - 0.5) * s * 0.7);
          blob(s * (0.07 + V() * 0.09), 5 + Math.floor(V() * 3), 0.35, tint(STONE, (V() - 0.5) * 0.25));
          g.restore();
        }
        // grit: a few dots
        g.fillStyle = 'rgba(60,50,40,.6)';
        for (let i = 0; i < 8; i++) g.fillRect((V() - 0.5) * s * 0.8, (V() - 0.5) * s * 0.8, 1.4, 1.4);
        return true;
      }
      case 'rocks': {
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(s * 0.1, s * 0.12, s * 0.6, 'rgba(60,55,45,.35)');
        g.restore();
        const n = 1 + (vr % 3);
        for (let i = 0; i < n; i++) {
          g.save();
          g.translate(n > 1 ? (V() - 0.5) * s * 0.4 : 0, n > 1 ? (V() - 0.5) * s * 0.4 : 0);
          blob(s * (n > 1 ? 0.22 : 0.36) * (0.8 + V() * 0.3), 7, 0.22, tint('#a39d90', (V() - 0.5) * 0.2), 0.75);
          // a facet and hatching on the shaded side
          g.lineWidth = 0.7;
          inkLine(g, -s * 0.08, -s * 0.02, s * 0.04, -s * 0.12, V, 0.7);
          for (let j = 0; j < 3; j++)
            inkLine(g, s * (0.02 + j * 0.06), s * 0.12, s * (0.08 + j * 0.06), s * 0.04, V, 0.5);
          g.restore();
        }
        return true;
      }
      case 'stump': {
        const r = s * 0.24;
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(s * 0.06, s * 0.08, s * 0.4, 'rgba(60,50,35,.3)');
        g.restore();
        // roots, then the cut with its rings
        g.lineWidth = 1.3;
        for (let i = 0; i < 4 + vr; i++) {
          const t = V() * Math.PI * 2;
          inkLine(
            g,
            Math.cos(t) * r * 0.8,
            Math.sin(t) * r * 0.8,
            Math.cos(t) * r * 1.6,
            Math.sin(t) * r * 1.6,
            V,
            1.2,
          );
        }
        const c = blob(r, 9, 0.12, '#a8794a', 0.7);
        g.fillStyle = 'rgba(230,205,160,.8)';
        g.fill(c);
        g.lineWidth = 0.6;
        for (let i = 1; i <= 2; i++) {
          g.beginPath();
          g.arc(V() - 0.5, V() - 0.5, (r * i) / 3, 0, 7);
          g.stroke();
        }
        g.lineWidth = 1.1;
        g.stroke(c);
        return true;
      }
      case 'log': {
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(s * 0.08, s * 0.1, s * 0.6, 'rgba(60,50,35,.3)');
        g.restore();
        const L = s * (0.85 + V() * 0.1),
          w = s * (0.17 + V() * 0.05),
          b = new Path2D();
        b.roundRect(-L / 2, -w, L, w * 2, w);
        ink(b, tint(PAL.wood, (V() - 0.5) * 0.2));
        g.lineWidth = 0.6;
        for (let i = 0; i < 4; i++)
          inkLine(g, -L * 0.4 + V() * L * 0.2, (V() - 0.5) * w, L * 0.1 + V() * L * 0.3, (V() - 0.5) * w, V, 0.6);
        const e = new Path2D();
        e.ellipse(L / 2 - w * 0.4, 0, w * 0.45, w * 0.9, 0, 0, 7);
        ink(e, '#e6cda0');
        return true;
      }
      case 'bush':
        canopy(g, 0, 0, s * (0.3 + V() * 0.08), V);
        if (vr === 3) {
          // berries or flowers on one variant in four
          g.fillStyle = 'rgba(180,60,70,.8)';
          for (let i = 0; i < 6; i++) g.fillRect((V() - 0.5) * s * 0.4, (V() - 0.5) * s * 0.4, 2, 2);
        }
        return true;
      case 'tree':
        canopy(g, 0, 0, s * (0.62 + V() * 0.16), V);
        return true;
      case 'bridge': {
        // planks across the square, two rails; turned with the object
        const w = s * 0.42,
          b = new Path2D();
        b.rect(-w, -s * 0.52, w * 2, s * 1.04);
        ink(b, tint(PAL.wood, (V() - 0.5) * 0.15));
        g.lineWidth = 0.7;
        for (let i = 1; i < 5; i++)
          inkLine(g, -w, -s * 0.52 + (i * s * 1.04) / 5, w, -s * 0.52 + (i * s * 1.04) / 5, V, 0.7);
        g.lineWidth = 2.2;
        inkLine(g, -w, -s * 0.52, -w, s * 0.52, V, 2.2);
        inkLine(g, w, -s * 0.52, w, s * 0.52, V, 2.2);
        return true;
      }
      case 'torch':
      case 'lantern': {
        lavis(0, 0, s * 0.7, k === 'torch' ? 'rgba(240,150,50,.45)' : 'rgba(245,200,90,.45)');
        const b = new Path2D();
        if (k === 'torch') b.arc(0, 0, s * 0.09, 0, 7);
        else b.rect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
        ink(b, k === 'torch' ? '#7a4f2c' : '#d9b45a');
        g.fillStyle = 'rgba(250,210,90,.9)';
        g.beginPath();
        g.arc(0, 0, s * 0.05, 0, 7);
        g.fill();
        return true;
      }
      case 'barricade': {
        // a row of sharpened stakes, or crossed planks, along the square
        const n = 4 + (vr % 2);
        if (vr < 2)
          for (let i = 0; i < n; i++) {
            const x = -s * 0.42 + (i * s * 0.84) / (n - 1),
              q = new Path2D();
            q.moveTo(x - s * 0.06, s * 0.1);
            q.lineTo(x, -s * 0.22);
            q.lineTo(x + s * 0.06, s * 0.1);
            q.closePath();
            ink(q, tint(PAL.wood, (V() - 0.5) * 0.2));
          }
        else {
          for (const a of [-0.35, 0.35]) {
            g.save();
            g.rotate(a);
            const q = new Path2D();
            q.rect(-s * 0.46, -s * 0.06, s * 0.92, s * 0.12);
            ink(q, tint(PAL.wood, (V() - 0.5) * 0.2));
            g.restore();
          }
        }
        g.lineWidth = 1.6;
        inkLine(g, -s * 0.46, s * 0.12, s * 0.46, s * 0.12, V, 1.6);
        return true;
      }
      case 'stairs': {
        // steps going down towards the bottom of the square: lines closer and darker
        const b = new Path2D();
        b.rect(-s * 0.42, -s * 0.46, s * 0.84, s * 0.92);
        ink(b, '#cfc6b6');
        for (let i = 1; i < 6; i++) {
          g.lineWidth = 0.6 + i * 0.15;
          inkLine(
            g,
            -s * 0.42,
            -s * 0.46 + (i * s * 0.92) / 6,
            s * 0.42,
            -s * 0.46 + (i * s * 0.92) / 6,
            V,
            0.6 + i * 0.15,
          );
        }
        g.save();
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = 'rgba(60,50,40,.25)';
        g.fillRect(-s * 0.42, s * 0.1, s * 0.84, s * 0.36);
        g.restore();
        return true;
      }
      case 'tent': {
        // seen from above: two canvas slopes meeting at the ridge, guy ropes and pegs; a lit and a shaded side
        const w = s * 0.42,
          l = s * 0.46,
          base = ['#c9b37f', '#b9a98a', '#a8946a', '#c2a37a'][vr],
          d = (V() - 0.5) * 0.1,
          cloth = tint(base, d);
        g.lineWidth = 0.6;
        for (const [x, y] of [
          [-w, -l],
          [w, -l],
          [-w, l],
          [w, l],
        ])
          inkLine(g, x * 0.8, y * 0.8, x * 1.2, y * 1.12, V, 0.6);
        const a = new Path2D();
        a.moveTo(-w, -l);
        a.lineTo(0, -l);
        a.lineTo(0, l);
        a.lineTo(-w, l);
        a.closePath();
        ink(a, cloth);
        const b = new Path2D();
        b.moveTo(0, -l);
        b.lineTo(w, -l);
        b.lineTo(w, l);
        b.lineTo(0, l);
        b.closePath();
        ink(b, tint(base, d - 0.25));
        g.lineWidth = 1.8;
        inkLine(g, 0, -l - s * 0.04, 0, l + s * 0.04, V, 1.8);
        return true;
      }
      case 'campfire': {
        g.save();
        g.globalCompositeOperation = 'multiply';
        lavis(0, 0, s * 0.55, 'rgba(90,70,50,.25)');
        g.restore();
        // glow, a ring of stones, crossed logs, the flame
        lavis(0, 0, s * 1.7, 'rgba(250,150,60,.5)');
        lavis(0, 0, s * 0.8, 'rgba(250,130,40,.45)');
        const n = 7 + (vr % 3);
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2 + V() * 0.3;
          g.save();
          g.translate(Math.cos(t) * s * 0.4, Math.sin(t) * s * 0.4);
          blob(s * 0.09, 6, 0.3, tint('#9b958a', (V() - 0.5) * 0.25), 0.8);
          g.restore();
        }
        for (let i = 0; i < 3; i++) {
          g.save();
          g.rotate((i * Math.PI) / 3 + V() * 0.4);
          const q = new Path2D();
          q.roundRect(-s * 0.2, -s * 0.035, s * 0.4, s * 0.07, s * 0.03);
          ink(q, '#6b4428');
          g.restore();
        }
        const f = new Path2D();
        for (let i = 0; i < 10; i++) {
          const t = (i / 10) * Math.PI * 2,
            r = s * (i % 2 ? 0.07 : 0.15 + V() * 0.04);
          f[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r);
        }
        f.closePath();
        g.fillStyle = 'rgba(236,120,40,.9)';
        g.fill(f);
        g.fillStyle = 'rgba(250,215,100,.95)';
        g.beginPath();
        g.arc(0, 0, s * 0.06, 0, 7);
        g.fill();
        g.lineWidth = 0.8;
        g.stroke(f);
        return true;
      }
      case 'crate': {
        const a = s * (0.28 + V() * 0.05),
          b = new Path2D();
        b.rect(-a, -a, a * 2, a * 2);
        ink(b, tint(PAL.wood, (V() - 0.5) * 0.2));
        g.lineWidth = 0.7;
        if (vr % 2) {
          inkLine(g, -a, -a, a, a, V, 0.8);
          inkLine(g, a, -a, -a, a, V, 0.8);
        } else for (let i = 1; i < 3; i++) inkLine(g, -a, -a + (i * 2 * a) / 3, a, -a + (i * 2 * a) / 3, V, 0.7);
        const r = new Path2D();
        r.rect(-a + 2, -a + 2, a * 2 - 4, a * 2 - 4);
        g.lineWidth = 0.5;
        g.stroke(r);
        return true;
      }
      case 'barrel': {
        const r = s * (0.27 + V() * 0.04),
          b = new Path2D();
        b.arc(0, 0, r, 0, 7);
        ink(b, tint(PAL.wood, (V() - 0.5) * 0.2));
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(0, 0, r * 0.82, 0, 7);
        g.stroke();
        g.lineWidth = 0.6;
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI + V() * 0.1;
          inkLine(
            g,
            Math.cos(t) * r * 0.7,
            Math.sin(t) * r * 0.7,
            -Math.cos(t) * r * 0.7,
            -Math.sin(t) * r * 0.7,
            V,
            0.5,
          );
        }
        g.strokeStyle = 'rgba(255,255,255,.6)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(0, 0, r * 0.55, Math.PI * 1.1, Math.PI * 1.45);
        g.stroke();
        return true;
      }
    }
    return false;
  }

  // a tree seen from above: cast shadow, shaded canopy (light from the top left), scalloped ink edge
  function canopy(g, x, y, r, R) {
    const n = 10,
      p = new Path2D();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        rr = r * (0.8 + R() * 0.25),
        px = x + Math.cos(a) * rr,
        py = y + Math.sin(a) * rr;
      if (!i) p.moveTo(px, py);
      else {
        const am = a - Math.PI / n,
          cr = rr * 1.2;
        p.quadraticCurveTo(x + Math.cos(am) * cr, y + Math.sin(am) * cr, px, py);
      }
    }
    g.save();
    g.globalCompositeOperation = 'multiply';
    // canopy: mid green, dark lower right, light upper left
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    gr.addColorStop(0, 'rgba(170,195,120,.9)');
    gr.addColorStop(0.55, 'rgba(105,140,75,.85)');
    gr.addColorStop(1, 'rgba(55,85,45,.9)');
    g.fillStyle = gr;
    g.fill(p);
    g.globalCompositeOperation = 'source-over';
    // a few leaf clusters
    g.strokeStyle = 'rgba(40,55,30,.5)';
    g.lineWidth = 0.8;
    for (let i = 0; i < 5; i++) {
      const a = R() * Math.PI * 2,
        d = r * (0.2 + R() * 0.45);
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.18, Math.PI * 0.1, Math.PI * 1.1);
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,35,28,.85)';
    g.lineWidth = 1;
    g.stroke(p);
    g.restore();
  }

  // the biome's decor on raised ground, seen from above
  function veg(g, k, x, y, R) {
    const s = S;
    if (k === 'tree') return canopy(g, x, y, s * 0.6, R);
    if (k === 'bush') return canopy(g, x, y, s * 0.36, R);
    g.save();
    g.strokeStyle = 'rgba(40,35,28,.85)';
    g.lineCap = 'round';
    if (k === 'pine' || k === 'pinesnow') {
      // a conifer from above (WEB-024 phase 2): a shaded, ragged crown of needles with ink strokes from the
      // top to the tips, larger than its square, instead of a flat star
      const r = s * (0.5 + R() * 0.12),
        n = 11,
        p = new Path2D();
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * Math.PI * 2,
          rr = i % 2 ? r * (0.62 + R() * 0.1) : r * (0.92 + R() * 0.1);
        p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      p.closePath();
      g.save();
      g.globalCompositeOperation = 'multiply';
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      gr.addColorStop(0, 'rgba(120,160,95,.9)');
      gr.addColorStop(0.6, 'rgba(70,110,70,.9)');
      gr.addColorStop(1, 'rgba(40,70,50,.95)');
      g.fillStyle = gr;
      g.fill(p);
      g.restore();
      g.strokeStyle = 'rgba(30,45,30,.6)';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + R() * 0.2;
        inkLine(g, x, y, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, R, 0.6);
      }
      g.strokeStyle = 'rgba(40,35,28,.85)';
      g.lineWidth = 0.9;
      g.stroke(p);
      if (k === 'pinesnow') {
        g.fillStyle = 'rgba(255,255,255,.75)';
        g.beginPath();
        g.arc(x - s * 0.1, y - s * 0.1, s * 0.22, 0, 7);
        g.fill();
      }
    } else if (k === 'dead') {
      for (let i = 0; i < 6; i++) {
        const a = R() * Math.PI * 2,
          l = s * (0.25 + R() * 0.2);
        inkLine(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, R, 1.1);
      }
    } else if (k === 'reed') {
      for (let i = 0; i < 7; i++) {
        const px = x + (R() - 0.5) * s * 0.6,
          py = y + (R() - 0.3) * s * 0.4;
        g.strokeStyle = 'rgba(70,90,50,.85)';
        inkLine(g, px, py, px + (R() - 0.5) * 4, py - s * (0.25 + R() * 0.2), R, 1);
      }
    } else if (k === 'hay' || k === 'cactus') {
      g.fillStyle = k === 'hay' ? 'rgba(214,180,90,.9)' : 'rgba(95,140,80,.9)';
      g.beginPath();
      g.arc(x, y, s * (k === 'hay' ? 0.32 : 0.2), 0, 7);
      g.fill();
      g.lineWidth = 1;
      g.stroke();
      if (k === 'hay') {
        g.beginPath();
        g.arc(x, y, s * 0.18, 0, 7);
        g.stroke();
      } else
        for (const a of [0, 2.1, 4.2])
          inkLine(
            g,
            x + Math.cos(a) * s * 0.2,
            y + Math.sin(a) * s * 0.2,
            x + Math.cos(a) * s * 0.36,
            y + Math.sin(a) * s * 0.36,
            R,
            2,
          );
    } else if (k === 'crate') stamp(g, { x: x / s - 0.5, y: y / s - 0.5, k: 'crate' }, R);
    else if (k === 'pillar') {
      g.fillStyle = '#d9d3c6';
      g.beginPath();
      g.arc(x, y, s * 0.32, 0, 7);
      g.fill();
      g.lineWidth = 1.2;
      g.stroke();
      g.beginPath();
      g.arc(x, y, s * 0.22, 0, 7);
      g.lineWidth = 0.7;
      g.stroke();
    } else canopy(g, x, y, s * 0.4, R);
    g.restore();
  }
  // a stone block wall cell: grey wash, cast shadow, two courses of irregular ink stones
  function stones(g, x, y, R, open) {
    const X = x * S,
      Y = y * S;
    g.save();
    g.fillStyle = '#d8d3c8';
    g.fillRect(X, Y, S, S);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgba(150,145,135,${0.35 + R() * 0.25})`;
    g.fillRect(X, Y, S, S);
    g.globalCompositeOperation = 'source-over';
    // dry stone (WEB-024 phase 2): stones of uneven size and shape, some lighter, some darker, never a grid
    g.strokeStyle = 'rgba(40,35,28,.85)';
    g.lineWidth = 1;
    const rows = 2 + (R() < 0.35 ? 1 : 0);
    for (let r = 0; r < rows; r++) {
      const y0 = Y + (r * S) / rows,
        hh = S / rows;
      let cx = X - R() * S * 0.3;
      while (cx < X + S) {
        const bw = S * (0.3 + R() * 0.35),
          x0 = Math.max(X, cx),
          x1 = Math.min(X + S, cx + bw);
        if (x1 - x0 > 4) {
          const q = new Path2D(),
            j = () => (R() - 0.5) * 2.2;
          q.moveTo(x0 + 1.5 + j(), y0 + 1.5 + j());
          q.lineTo(x1 - 1.5 + j(), y0 + 1.5 + j());
          q.lineTo(x1 - 1.5 + j(), y0 + hh - 1.5 + j());
          q.lineTo(x0 + 1.5 + j(), y0 + hh - 1.5 + j());
          q.closePath();
          const t = R();
          g.fillStyle = t < 0.25 ? 'rgba(255,255,255,.35)' : t > 0.8 ? 'rgba(110,100,85,.25)' : 'rgba(0,0,0,0)';
          g.fill(q);
          g.stroke(q);
        }
        cx += bw;
      }
    }
    // the face towards the open side gets a firmer line
    g.lineWidth = 1.8;
    for (const [a, b, x1, y1, x2, y2] of open) inkLine(g, x1 * S, y1 * S, x2 * S, y2 * S, R, 1.8);
    g.restore();
  }

  // ink hatching in the shade of an outdoor wall (south and east faces), as on a hand-drawn map
  function hatch(g, open, R) {
    g.save();
    g.strokeStyle = 'rgba(40,35,28,.55)';
    for (const [a, b, x1, y1, x2, y2] of open) {
      if (a < 0 || b < 0) continue;
      const n = 3 + Math.floor(R() * 2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.3 + R() * 0.4) / n,
          px = (x1 + (x2 - x1) * t) * S,
          py = (y1 + (y2 - y1) * t) * S,
          l = S * (0.14 + R() * 0.12);
        inkLine(g, px, py, px + a * l + b * l * 0.5, py + b * l + a * l * 0.5, R, 0.6);
      }
    }
    g.restore();
  }

  // split floor cells into those of walled rooms (most of the region's border is wall) and the rest
  function roomSplit(cells, at) {
    const set = new Set(cells.map(([x, y]) => x + ',' + y)),
      seen = new Set(),
      room = [],
      open = [];
    for (const [sx, sy] of cells) {
      if (seen.has(sx + ',' + sy)) continue;
      const comp = [],
        st = [[sx, sy]];
      seen.add(sx + ',' + sy);
      let wall = 0,
        edge = 0;
      while (st.length) {
        const [x, y] = st.pop();
        comp.push([x, y]);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const k = x + a + ',' + (y + b);
          if (set.has(k)) {
            if (!seen.has(k)) (seen.add(k), st.push([x + a, y + b]));
          } else {
            edge++;
            if (at(x + a, y + b) === 'wall') wall++;
          }
        }
      }
      (wall >= edge * 0.5 ? room : open).push(...comp);
    }
    return [room, open];
  }

  // ---- the static layer, built once per map
  function buildStatic(m) {
    const N = m.N,
      W = N * S,
      C = new OffscreenCanvas(W, W),
      g = C.getContext('2d'),
      R = rng(N * 31 + m.OBJS.length),
      K = [];
    for (let x = 0; x < N; x++) {
      K[x] = [];
      for (let y = 0; y < N; y++) K[x][y] = cls(m, x, y);
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 'out' : K[x][y]),
      cellsOf = (...c) => {
        const a = [];
        for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (c.includes(K[x][y])) a.push([x, y]);
        return a;
      },
      dung = m.bio === 'donjon';
    g.drawImage(paper(W, W), 0, 0);
    // the land: a loose biome wash with a lighter, bleeding edge
    if (!dung)
      wash(
        g,
        cellsOf('ground', 'grass', 'tree', 'veg', 'mound', 'outcrop', 'wall', 'path', 'mud', 'sand', 'snow'),
        BIO[m.bio] || BIO.prairie,
        0.55,
        3,
        false,
        0.3,
      );
    // WEB-024 phase 2: the colour is never flat on a painted map: large soft blooms of ochre, deeper green and
    // a little paper left bare, laid over the land wash (multiply), seeded by the map so they stay put
    if (!dung) {
      const BR = rng(N * 977 + 13),
        tones = BLOOM[m.bio] || BLOOM.gen,
        n = Math.round((N * N) / 18);
      // painted on a layer of their own, then taken off the water: a pond keeps its blue
      const BL = new OffscreenCanvas(W, W),
        bl = BL.getContext('2d');
      for (let i = 0; i < n; i++) {
        const x = BR() * W,
          y = BR() * W,
          r = S * (1.2 + BR() * 3.2),
          gr = g.createRadialGradient(x, y, 0, x, y, r),
          c = tones[Math.floor(BR() * tones.length)];
        gr.addColorStop(0, c.replace('A', (0.18 + BR() * 0.16).toFixed(2)));
        gr.addColorStop(0.7, c.replace('A', (0.07 + BR() * 0.06).toFixed(2)));
        gr.addColorStop(1, c.replace('A', '0'));
        bl.fillStyle = gr;
        bl.beginPath();
        bl.ellipse(x, y, r, r * (0.55 + BR() * 0.45), BR() * 3, 0, 7);
        bl.fill();
      }
      const wet = cellsOf('water');
      if (wet.length) {
        bl.globalCompositeOperation = 'destination-out';
        bl.fillStyle = '#000';
        bl.fill(loopPath(organic(wet, N, 5)));
      }
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.drawImage(BL, 0, 0);
      g.restore();
      // a few spots where the paper shows through, as a brush skips
      g.save();
      g.globalCompositeOperation = 'screen';
      for (let i = 0; i < n / 4; i++) {
        const x = BR() * W,
          y = BR() * W,
          r = S * (0.3 + BR() * 0.7),
          gr = g.createRadialGradient(x, y, 0, x, y, r);
        if (at(Math.floor(x / S), Math.floor(y / S)) === 'water') continue;
        gr.addColorStop(0, 'rgba(255,252,240,.35)');
        gr.addColorStop(1, 'rgba(255,252,240,0)');
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      g.restore();
    }
    // the undergrowth under the biome's plants: a deeper green, so no bare paper is left around a tree
    const PLANT = ['tree', 'bush', 'pine', 'pinesnow', 'reed', 'dead'];
    if (!dung)
      wash(
        g,
        cellsOf('veg').filter(([x, y]) => PLANT.includes(m.D[x][y])),
        m.bio === 'neige' ? '#c9d3cf' : PAL.forest,
        0.3,
        9,
        true,
        0.12,
      );
    let seed = 11,
      wseed = 0;
    for (const [c, a] of [
      ['grass', 0.45],
      ['tree', 0.35],
      ['path', 0.45],
      ['sand', 0.5],
      ['mud', 0.5],
      ['snow', 0.4],
      ['ice', 0.5],
      ['rockfloor', 0.45],
      ['stone', 0.4],
      ['wood', 0.5],
      ['water', 0.8],
    ]) {
      if (c === 'water') wseed = seed;
      if (c === 'stone' || c === 'wood') {
        // floors inside walls keep square corners (rounded ones showed the grass in the room's corners);
        // a paved square in the open stays organic
        const [inRoom, open] = roomSplit(cellsOf(c), at);
        if (inRoom.length) wash(g, inRoom, WASH[c], a, seed, true, 0.05, true);
        wash(g, open, WASH[c], a, seed++, true, 0.22);
        continue;
      }
      wash(
        g,
        cellsOf(c),
        c === 'water' ? LIQ[m.bio] || WASH.water : WASH[c],
        a,
        seed++,
        true,
        c === 'water' ? 0.05 : 0.22,
      );
    }
    // water: bluer middle, ink banks, a few ripples
    const water = cellsOf('water');
    if (water.length) {
      wash(
        g,
        water.filter(([x, y]) =>
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].every(([a, b]) => at(x + a, y + b) === 'water' || at(x + a, y + b) === 'out'),
        ),
        m.bio === 'volcan' ? '#e0782e' : '#3f7fa0',
        0.35,
        71,
        false,
        -0.1,
      );
      g.strokeStyle = 'rgba(35,45,55,.85)';
      // the bank follows the same organic outline as the wash (same seed); no bank along the map edge
      for (const loop of organic(water, N, wseed)) {
        const k = loop.findIndex(p => p[2]),
          L = k > 0 ? [...loop.slice(k), ...loop.slice(0, k)] : loop;
        g.lineWidth = 1.4;
        g.beginPath();
        let pen = false;
        for (const [x, y, edge] of [...L, L[0]]) {
          if (edge) {
            pen = false;
            continue;
          }
          const px = x * S + (R() - 0.5) * 1.2,
            py = y * S + (R() - 0.5) * 1.2;
          pen ? g.lineTo(px, py) : g.moveTo(px, py);
          pen = true;
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(30,60,80,.45)';
      for (const [x, y] of water)
        if (R() < 0.3) {
          const px = (x + 0.2 + R() * 0.6) * S,
            py = (y + 0.3 + R() * 0.5) * S;
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(px - 7, py);
          g.quadraticCurveTo(px, py - 3, px + 7, py);
          g.stroke();
        }
    }
    // floors: boards and flagstones in fine ink
    g.strokeStyle = 'rgba(80,50,25,.3)';
    for (const [x, y] of cellsOf('wood'))
      for (let i = 1; i < 3; i++) inkLine(g, x * S, (y + i / 3) * S, (x + 1) * S, (y + i / 3) * S, R, 0.7);
    g.strokeStyle = 'rgba(60,50,40,.3)';
    for (const [x, y] of cellsOf('stone')) {
      if (R() < 0.55) continue; // worn flagstones: only some joints still show
      g.lineWidth = 0.7;
      const w = S * (0.35 + R() * 0.4),
        h = S * (0.3 + R() * 0.4);
      g.beginPath();
      g.roundRect(x * S + R() * (S - w), y * S + R() * (S - h), w, h, 3);
      g.stroke();
    }
    // ground details: pebbles and grass tufts, sparse
    g.strokeStyle = 'rgba(55,60,40,.55)';
    for (const [x, y] of cellsOf('ground', 'grass', 'path')) {
      // ink stippling at the foot of walls and rocks, as on a hand-drawn map
      if (
        !dung &&
        ['wall', 'outcrop'].some(
          k => at(x + 1, y) === k || at(x - 1, y) === k || at(x, y + 1) === k || at(x, y - 1) === k,
        )
      ) {
        g.fillStyle = 'rgba(45,40,30,.55)';
        for (let i = 0; i < 7; i++) g.fillRect((x + R()) * S, (y + R()) * S, 1.2, 1.2);
      }
      if (R() < 0.22) {
        const px = (x + R()) * S,
          py = (y + R()) * S;
        g.lineWidth = 0.8;
        for (let i = -1; i <= 1; i++) inkLine(g, px + i * 2, py, px + i * 3.2, py - 4 - R() * 3, R, 0.7);
      }
      if (R() < 0.08) {
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse((x + R()) * S, (y + R()) * S, 1.6 + R() * 1.6, 1.2 + R(), R() * 3, 0, 7);
        g.stroke();
      }
    }
    // rock mass underground: hatching near the rooms, a pale grey further in
    const near = (x, y, d) => {
      for (let a = -d; a <= d; a++)
        for (let b = -d; b <= d; b++) if (at(x + a, y + b) !== 'wall' && at(x + a, y + b) !== 'out') return true;
      return false;
    };
    const sides = (x, y) =>
      [
        [1, 0, x + 1, y, x + 1, y + 1],
        [-1, 0, x, y, x, y + 1],
        [0, 1, x, y + 1, x + 1, y + 1],
        [0, -1, x, y, x + 1, y],
      ].filter(([a, b]) => {
        const n = at(x + a, y + b);
        return n !== 'wall' && n !== 'out';
      });
    if (dung) {
      g.strokeStyle = 'rgba(40,35,28,.8)';
      for (const [x, y] of cellsOf('wall'))
        if (!near(x, y, 1) && near(x, y, 2))
          for (let i = 0; i < 3; i++) {
            const a = R() * Math.PI,
              ox = (x + 0.15 + R() * 0.7) * S,
              oy = (y + 0.15 + R() * 0.7) * S;
            for (let j = -1; j <= 1; j++) {
              const dx = Math.cos(a + Math.PI / 2) * j * 3.2,
                dy = Math.sin(a + Math.PI / 2) * j * 3.2;
              inkLine(
                g,
                ox + dx - Math.cos(a) * 7,
                oy + dy - Math.sin(a) * 7,
                ox + dx + Math.cos(a) * 7,
                oy + dy + Math.sin(a) * 7,
                R,
                0.8,
              );
            }
          }
    }
    {
      const SH = new OffscreenCanvas(g.canvas.width, g.canvas.height),
        sh = SH.getContext('2d'),
        dot = (x, y, r) => (sh.beginPath(), sh.arc(x, y, r, 0, 7), sh.fill());
      sh.fillStyle = '#000';
      for (const [x, y] of cellsOf('wall'))
        if (!dung || near(x, y, 1)) sh.fillRect(x * S + S * 0.14, y * S + S * 0.18, S, S);
      for (const [x, y] of cellsOf('outcrop')) dot((x + 0.62) * S, (y + 0.66) * S, S * 0.36);
      for (const [x, y] of cellsOf('tree', 'veg')) dot((x + 0.64) * S, (y + 0.68) * S, S * 0.48);
      for (const o of m.OBJS) dot((o.x + 0.6) * S, (o.y + 0.64) * S, S * 0.3);
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.22;
      g.filter = `blur(${Math.max(2, Math.round(S * 0.09))}px)`;
      g.drawImage(SH, 0, 0);
      g.restore();
    }
    // walls: stone blocks (underground, only the courses facing the rooms); outdoor house blocks become roofs
    const done = new Set(),
      houses = [];
    for (const [sx, sy] of cellsOf('wall')) {
      if (done.has(sx + ',' + sy)) continue;
      const comp = [],
        st = [[sx, sy]];
      done.add(sx + ',' + sy);
      while (st.length) {
        const [x, y] = st.pop();
        comp.push([x, y]);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = x + a,
            ny = y + b;
          if (at(nx, ny) === 'wall' && !done.has(nx + ',' + ny)) (done.add(nx + ',' + ny), st.push([nx, ny]));
        }
      }
      const xs = comp.map(c => c[0]),
        ys = comp.map(c => c[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs) + 1,
        y0 = Math.min(...ys),
        y1 = Math.max(...ys) + 1,
        inner = comp.filter(([x, y]) => !sides(x, y).length);
      const house =
        !dung && (inner.length >= 1 || (x1 - x0 >= 2 && y1 - y0 >= 2 && comp.length >= (x1 - x0) * (y1 - y0) * 0.8));
      if (house) houses.push({ comp, x0, x1, y0, y1 });
      else
        for (const [x, y] of comp)
          if (!dung || near(x, y, 1)) {
            stones(g, x, y, R, sides(x, y));
            if (!dung) hatch(g, sides(x, y), R);
          }
    }
    // all the roofs in one wash: fast, and the colour varies across the village
    if (houses.length) {
      g.fillStyle = '#efe7da';
      for (const { comp } of houses) for (const [x, y] of comp) g.fillRect(x * S, y * S, S, S);
      wash(
        g,
        houses.flatMap(h => h.comp),
        '#b4643f',
        0.6,
        5,
        true,
        0,
        true,
      );
    }
    for (const { comp, x0, x1, y0, y1 } of houses) {
      {
        g.strokeStyle = 'rgba(70,35,20,.45)';
        for (const [x, y] of comp)
          for (let i = 1; i < 4; i++)
            x1 - x0 >= y1 - y0
              ? inkLine(g, x * S, (y + i / 4) * S, (x + 1) * S, (y + i / 4) * S, R, 0.6)
              : inkLine(g, (x + i / 4) * S, y * S, (x + i / 4) * S, (y + 1) * S, R, 0.6);
        g.strokeStyle = 'rgba(40,30,22,.9)';
        if (x1 - x0 >= y1 - y0)
          inkLine(g, (x0 + 0.5) * S, ((y0 + y1) / 2) * S, (x1 - 0.5) * S, ((y0 + y1) / 2) * S, R, 1.4);
        else inkLine(g, ((x0 + x1) / 2) * S, (y0 + 0.5) * S, ((x0 + x1) / 2) * S, (y1 - 0.5) * S, R, 1.4);
        for (const [x, y] of comp)
          for (const [, , ax, ay, bx, by] of sides(x, y)) inkLine(g, ax * S, ay * S, bx * S, by * S, R, 1.6);
      }
    }
    // relief: rocky outcrops and tree canopies
    for (const [x, y] of cellsOf('outcrop')) {
      const p = new Path2D(),
        cx = (x + 0.5) * S,
        cy = (y + 0.5) * S,
        n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + R() * 0.5,
          r = S * (0.3 + R() * 0.14);
        p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      p.closePath();
      g.save();
      g.fillStyle = 'rgba(165,160,150,.8)';
      g.fill(p);
      g.restore();
      g.strokeStyle = 'rgba(40,35,28,.85)';
      g.lineWidth = 1.2;
      g.stroke(p);
      inkLine(g, cx - 5, cy + 2, cx + 2, cy - 5, R, 0.7);
    }
    for (const [x, y] of cellsOf('tree')) canopy(g, (x + 0.5) * S, (y + 0.5) * S, S * 0.6, R);
    for (const [x, y] of cellsOf('veg')) veg(g, m.D[x][y], (x + 0.5) * S, (y + 0.5) * S, R);
    // low mounds: one organic shaded wash over the whole rise (single cells made a chequerboard)
    wash(g, cellsOf('mound'), '#8f8670', 0.2, 13, true, 0.1);
    // objects, each with a small shadow
    // (a door lies in the line of its walls, whatever its own turn: as in doorAxis and in the tactical geometry)
    const wall = (x, y) => x >= 0 && y >= 0 && x < N && y < N && (m.F[x][y] === 4 || m.H[x][y] > 1);
    for (const o of m.OBJS) {
      const ax = wall(o.x - 1, o.y) || wall(o.x + 1, o.y) ? 0 : wall(o.x, o.y - 1) || wall(o.x, o.y + 1) ? 1 : -1;
      stamp(g, o.k === 'door' && ax >= 0 && (o.r || 0) % 2 !== ax ? { ...o, r: ax } : o, R);
    }
    if (m.nogrid) return C; // for another program, which draws its own (57o-uvtt.js)
    // the grid comes last, over everything, thin and light: a layer of its own that the painting never hides
    const GR = rng(N * 17 + 5);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.strokeStyle = 'rgba(40,35,30,.42)';
    for (let i = 0; i <= N; i++) {
      inkLine(g, i * S, 0, i * S, W, GR, 0.7);
      inkLine(g, 0, i * S, W, i * S, GR, 0.7);
    }
    g.restore();
    return C;
  }

  // one asset drawn alone at a given place (imported battle maps keep their picture; the new assets still
  // need a drawing there): (px, py) is the top left corner of the square, cell its size in pixels
  wcStampAt = (g, o, px, py, cell) => {
    const S0 = S;
    S = cell;
    g.save();
    g.translate(px - o.x * cell, py - o.y * cell);
    stamp(g, o, rng(1));
    g.restore();
    S = S0;
  };
  wcBuild = (m, cell) => {
    S = cell;
    return buildStatic(m);
  };
}
// the cached picture of the current map, rebuilt when it changes (a little later while the GM paints)
const WC_STEPS = [24, 32, 48, 64, 80, 96],
  WC_BUDGET = 2400;
let WC = { s: 0, zq: 0, k: '', c: null, t: 0, q: 0, busy: false, H: null, F: null, stale: false };
// while a button is held on the map (painting terrain, dragging), the picture waits: changed cells get a quick flat preview
document.addEventListener('pointerdown', e => {
  if (e.target && e.target.id === 'cv') WC.busy = true;
});
document.addEventListener('pointerup', () => {
  if (!WC.busy) return;
  WC.busy = false;
  if (WC.stale) setTimeout(draw, 30);
});
function wcSig() {
  let h = 2166136261 ^ N ^ (rot << 8);
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      h = Math.imul(h ^ (H[x][y] + 8), 16777619);
      h = Math.imul(h ^ F[x][y], 16777619);
    }
  let o = '';
  for (const b of OBJS) o += b.x + ',' + b.y + b.k + (b.o ? 1 : 0) + (b.r || 0) + (b.v ?? '') + ';';
  return bio + ':' + N + ':' + rot + ':' + (h >>> 0) + ':' + o;
}
function wcGet() {
  // paint at the resolution the board is shown at (a cell is TW CSS px × the screen's pixel ratio),
  // in steps, within a size budget: the old fixed 40 px per cell was blown up, hence a blurred ground.
  // Zooming in repaints sharper once the zoom has settled; zooming out keeps the sharper picture.
  const dpr = Math.min(2, window.devicePixelRatio || 1),
    want = WC_STEPS.find(v => v >= TW * dpr) || WC_STEPS[WC_STEPS.length - 1],
    S = Math.max(14, Math.min(want, Math.floor(WC_BUDGET / N))),
    k = wcSig();
  if (k === WC.k && WC.c) {
    WC.stale = false;
    if (S <= WC.s) return WC.c;
    clearTimeout(WC.zq);
    WC.zq = setTimeout(() => {
      WC.k = '';
      draw();
    }, 300);
    return WC.c;
  }
  // while the map is being painted, wait for the button to be released (or a short pause) before repainting
  if (WC.c && WC.busy && WC.H && WC.H.length === N) {
    WC.stale = true;
    return WC.c;
  }
  WC.fresh = true;
  WC.stale = false;
  WC.H = H.map(r => r.slice());
  WC.F = F.map(r => r.slice());
  const Hv = [],
    Fv = [],
    Dv = [],
    dec = (B[bio] || B.gen).deco || [];
  for (let vx = 0; vx < N; vx++) {
    Hv[vx] = [];
    Fv[vx] = [];
    Dv[vx] = [];
    for (let vy = 0; vy < N; vy++) {
      const [x, y] = unview(vx, vy);
      Hv[vx][vy] = H[x][y];
      Fv[vx][vy] = F[x][y];
      Dv[vx][vy] = H[x][y] > 0 ? dec[Math.min(H[x][y], dec.length) - 1] || 0 : 0;
    }
  }
  const O = OBJS.map(b => {
    const [vx, vy] = view(b.x, b.y);
    return { ...b, x: vx, y: vy, r: ((b.r || 0) + rot) % 4 };
  });
  try {
    WC.c = wcBuild({ N, H: Hv, F: Fv, D: Dv, OBJS: O, bio }, S);
    WC.s = S;
  } catch (e) {
    WC.c = null;
  }
  WC.k = k;
  WC.t = performance.now();
  return WC.c;
}
