// ---- "Lavis & Aquarelle" battle map: the whole static map (paper, washes, ink, hatching, stamps) is painted once
// into an offscreen canvas, in view coordinates; drawNow only lays it under the tokens, zones and tools.
// Rebuilt when the terrain, the objects, the biome, the size or the rotation change.
let wcBuild, wcAsset;
{
  // Luparis — "Lavis & Aquarelle" battle map mock-up.
  // Static layer (paper, washes, ink, hatching, stamps) is drawn once into an offscreen canvas;
  // the live layer (tokens, fog, pencil) is redrawn only when something moves.
  let S = 34; // pixels per cell, chosen at each build
  const PAL = {
    paper: '#f2e8d3',
    ink: '#2f261d',
    water: '#78a6aa',
    floor: '#c9a46c',
    stone: '#b7ab97',
    path: '#c0985d',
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
    foret: '#aab378',
    prairie: '#b2bf78',
    montagne: '#b3ad97',
    volcan: '#8e7c6c',
    donjon: '#b9b0a2',
    neige: '#e6ebee',
    desert: '#dcc690',
    marais: '#8f9a6a',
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

  wcAsset = (g, o, cx, cy, size) => {
    const R = rng(o.x * 463 + o.y * 173 + 11);
    g.save();
    g.translate(cx, cy);
    g.scale(size, size);
    g.rotate(((o.r || 0) * Math.PI) / 2);
    g.lineWidth = 0.026;
    g.lineJoin = g.lineCap = 'round';
    const shape = (path, pigment) => {
      const p = new Path2D(path);
      g.fillStyle = pigment;
      g.fill(p);
      g.strokeStyle = '#40362b';
      g.stroke(p);
    };
    const ellipse = (x, y, rx, ry, pigment) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, -0.15, 0, Math.PI * 2);
      g.fillStyle = pigment;
      g.fill();
    };
    const detail = (path, color) => {
      g.strokeStyle = color;
      g.stroke(new Path2D(path));
    };
    if (o.k === 'reeds') {
      ellipse(0, 0.26, 0.4, 0.16, '#6d70485c');
      for (let i = 0; i < 9; i++) {
        const x = (R() - 0.5) * 0.78,
          y = -0.17 - R() * 0.31,
          base = x * 0.38;
        shape(`M${base} .34 Q${x} .08 ${x} ${y} Q${x + 0.11} .03 ${base} .34Z`, '#8d944fbf');
        if (i % 3 === 0) ellipse(x, y + 0.03, 0.037, 0.075, '#855431');
      }
    } else if (o.k === 'pillar') {
      ellipse(0.1, 0.3, 0.36, 0.16, '#63574156');
      shape('M-.34 .19 Q0 .05 .32 .18 L.33 .31 Q0 .47 -.34 .32Z', '#a69a82');
      shape('M-.23 -.27 L-.21 .22 Q0 .36 .22 .2 L.23 -.28Z', '#d2c4a8');
      shape('M-.24 -.27 Q-.25 -.43 .04 -.44 Q.27 -.43 .23 -.28 Q.11 -.14 -.24 -.27Z', '#efe2c8');
      detail('M-.12 -.24 L-.09 .2 M.01 -.22 L.04 .21 M.13 -.24 L.15 .16 M-.07 -.4 L.02 -.34 L-.02 -.29', '#77644c');
    } else if (o.k === 'fallenlog') {
      ellipse(0.05, 0.13, 0.44, 0.22, '#55583b4f');
      shape(
        'M-.43 -.15 L-.16 -.22 L.03 -.17 L.24 -.31 L.31 -.27 L.26 -.12 L.39 -.1 Q.56 .02 .42 .19 L.04 .25 L-.15 .2 L-.41 .23Z',
        '#9d7049',
      );
      shape('M.42 -.12 Q.57 -.04 .49 .12 Q.41 .26 .33 .14 Q.25 .01 .42 -.12Z', '#d6ae77');
      detail(
        'M-.38 -.06 Q-.17 -.11 .16 -.04 M-.39 .06 L.22 .04 M-.28 .14 L.18 .13 M.43 -.06 Q.32 .08 .43 .13 Q.49 .06 .45 .02',
        '#624833',
      );
      detail('M-.31 -.1 L-.2 -.12 M-.3 .13 L-.19 .11', '#aca66d');
    } else if (o.k === 'pine') {
      ellipse(0.06, 0.13, 0.36, 0.31, '#4d624260');
      const crown = Array.from({ length: 28 }, (_, i) => {
        const a = (i * Math.PI) / 14,
          r = i % 2 ? 0.19 + R() * 0.05 : 0.35 + R() * 0.1;
        return [Math.cos(a) * r, Math.sin(a) * r];
      });
      shape('M' + crown.map(p => p.join(' ')).join('L') + 'Z', '#647747');
      for (let i = 0; i < crown.length; i += 4) {
        const [x, y] = crown[i];
        detail(`M${x * 0.18} ${y * 0.18} L${x * 0.86} ${y * 0.86}`, '#b8bc7d');
      }
    } else if (o.k === 'bush') {
      ellipse(0.08, 0.16, 0.37, 0.24, '#52644147');
      shape(
        'M-.34 .16 Q-.46 .04 -.34 -.05 Q-.34 -.2 -.21 -.2 Q-.19 -.37 -.04 -.29 Q.11 -.38 .2 -.24 Q.37 -.26 .37 -.1 Q.49 .02 .35 .11 Q.3 .29 .14 .24 Q0 .41 -.12 .27 Q-.3 .32 -.34 .16Z',
        '#939d61',
      );
      detail('M-.25 .06 Q-.2 -.1 -.11 -.01 M-.08 -.1 Q0 -.23 .1 -.13 M.05 .16 Q.14 .02 .25 .09', '#5a6542');
    } else if (o.k === 'boulder') {
      ellipse(0.11, 0.19, 0.4, 0.25, '#58544261');
      shape('M-.45 .17 L-.34 -.19 L-.14 -.35 L.14 -.39 L.36 -.23 L.43 .07 L.27 .28 L-.09 .35 L-.34 .29Z', '#b4ad99');
      shape('M-.41 .19 L-.2 .11 L.03 .2 L.36 .09 L.27 .28 L-.09 .35 L-.34 .29Z', '#8e897b');
      detail('M-.33 -.1 L-.15 -.24 L.12 -.29 M.23 -.22 L.33 -.09 M-.13 -.15 L-.2 .11', '#e6dcc3');
    } else if (o.k === 'wallfragment') {
      ellipse(0.02, 0.13, 0.48, 0.19, '#6556405c');
      shape(
        'M-.5 -.14 L-.32 -.25 L-.1 -.21 L.07 -.25 L.28 -.19 L.5 -.19 L.5 .16 L.31 .2 L.11 .16 L-.13 .22 L-.34 .2 L-.5 .14Z',
        '#c4b8a0',
      );
      detail(
        'M-.48 .03 L-.24 -.01 L.02 .03 L.23 -.02 L.49 .01 M-.28 -.22 L-.24 -.01 M.07 -.24 L.02 .03 M.32 -.17 L.3 -.02 M-.36 .02 L-.35 .18 M-.1 .02 L-.13 .2 M.22 -.01 L.19 .17',
        '#6f6150',
      );
      for (let i = -3; i <= 3; i++) detail(`M${i * 0.13} .17 l.07 .14`, '#78695089');
    } else {
      const broken = o.k === 'rubble';
      for (const [x, y, s] of [
        [-0.18, 0.16, 0.23],
        [0.12, -0.12, 0.29],
        [0.3, 0.24, 0.12],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate((R() - 0.5) * 1.4);
        g.scale(s, s);
        g.lineWidth = 0.085;
        ellipse(0.14, 0.34, 0.97, 0.48, '#58605843');
        if (broken) shape('M-.95 .23 L-.51 -.72 L.33 -.85 L.85 -.33 L.76 .52 L-.02 .77Z', '#b6a58d');
        else shape('M-.95 .22 Q-.92 -.63 -.24 -.71 Q.34 -.92 .72 -.39 Q1 .08 .74 .5 Q.02 .86 -.69 .54Z', '#a2a59c');
        detail('M-.65 .08 Q-.45 -.39 .14 -.48 M.21 .44 L.55 .25', '#f3e7d0');
        if (broken) detail('M.32 -.66 L.05 -.13 L-.39 .11 M.36 .39 L.58 .2', '#746350');
        g.restore();
      }
    }
    g.restore();
  };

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
      gr.addColorStop(1, 'rgba(0,0,0,0)');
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
    // Broader pools make the pigment vary across several adjacent cells.
    for (let i = 0; i < n / 7; i++) {
      const x = R() * w,
        y = R() * h,
        r = S * (0.45 + R() * 1.15),
        gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, '#000b');
      gr.addColorStop(0.5, '#0006');
      gr.addColorStop(1, '#0000');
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
    if (f === 1) return 'path';
    if (f === 11) return 'earth';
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
  function wash(g, cells, color, alpha, seed, rim = true, spread = 0.18, outline) {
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
    // mask: each cell a slightly wobbly square, a bit larger than the cell, then softened a little
    // (a crisp edge reads as a dried wash; a wide blur read as an out-of-focus ground)
    m.translate(-ox, -oy);
    m.fillStyle = '#000';
    if (outline) m.fill(outline, 'evenodd');
    else
      for (const [x, y] of cells) {
        const e = S * spread;
        m.beginPath();
        m.moveTo(x * S - e * R(), y * S - e * R());
        m.lineTo((x + 1) * S + e * R(), y * S - e * R());
        m.lineTo((x + 1) * S + e * R(), (y + 1) * S + e * R());
        m.lineTo(x * S - e * R(), (y + 1) * S + e * R());
        m.fill();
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
    p.globalAlpha = 0.53;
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

  // Follow the cell edges, average out stair steps, then round the remaining corners.
  function contours(cells, N) {
    const key = (x, y) => y * (N + 1) + x,
      occupied = new Set(cells.map(([x, y]) => key(x, y))),
      has = (x, y) => x >= 0 && x < N && occupied.has(key(x, y)),
      edges = new Map();
    const add = (x, y, d) => {
      const k = key(x, y);
      if (!edges.has(k)) edges.set(k, new Set());
      edges.get(k).add(d);
    };
    for (const [x, y] of cells) {
      if (!has(x, y - 1)) add(x, y, 0);
      if (!has(x + 1, y)) add(x + 1, y, 1);
      if (!has(x, y + 1)) add(x + 1, y + 1, 2);
      if (!has(x - 1, y)) add(x, y + 1, 3);
    }
    const loops = [],
      step = [1, N + 1, -1, -N - 1];
    while (edges.size) {
      const [start, choices] = edges.entries().next().value,
        loop = [];
      let k = start,
        d = choices.values().next().value;
      do {
        const next = edges.get(k);
        next.delete(d);
        if (!next.size) edges.delete(k);
        loop.push([k % (N + 1), Math.floor(k / (N + 1))]);
        k += step[d];
        const exits = edges.get(k);
        // A right turn keeps corner-touching islands on separate contours.
        d = [(d + 1) % 4, d, (d + 3) % 4].find(turn => exits?.has(turn));
      } while (k !== start && d !== undefined);
      loops.push(loop);
    }
    const chaikin = pts => {
      const o = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[(i + 1) % pts.length];
        o.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
      }
      return o;
    };
    return loops.map(loop => {
      const reach = Math.min(3, Math.floor(loop.length / 7));
      const softened = loop.map(([x, y], i) => {
        let ax = 0,
          ay = 0,
          mass = 0;
        for (let d = -reach; d <= reach; d++) {
          const [u, v] = loop[(i + d + loop.length) % loop.length],
            weight = reach + 1 - Math.abs(d);
          ax += u * weight;
          ay += v * weight;
          mass += weight;
        }
        return [
          x === 0 || x === N ? x : ax / mass + Math.sin(x * 1.4 + y * 0.9) * 0.13,
          y === 0 || y === N ? y : ay / mass + Math.sin(y * 1.3 - x * 0.95) * 0.13,
        ];
      });
      return chaikin(chaikin(softened)).map(([x, y]) => [
        x,
        y,
        x <= 0.01 || y <= 0.01 || x >= N - 0.01 || y >= N - 0.01,
      ]);
    });
  }

  function contourPath(loops, banksOnly = false) {
    const path = new Path2D();
    for (const loop of loops) {
      let pen = false;
      for (const [x, y, edge] of banksOnly ? [...loop, loop[0]] : loop) {
        if (edge && banksOnly) {
          pen = false;
          continue;
        }
        if (pen) path.lineTo(x * S, y * S);
        else path.moveTo(x * S, y * S);
        pen = true;
      }
      if (!banksOnly) path.closePath();
    }
    return path;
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
    if (OBJT[k]?.lavis) return wcAsset(g, o, cx, cy, S);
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
      case 'chest':
      case 'crate': {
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
      case 'barrel':
        p.arc(0, 0, s * 0.3, 0, 7);
        ink(p, PAL.wood);
        p = P();
        p.arc(0, 0, s * 0.18, 0, 7);
        g.lineWidth = 0.8;
        g.stroke(p);
        break;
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
      case 'campfire':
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
        if (k === 'campfire') {
          g.strokeStyle = PAL.ink;
          g.lineWidth = s * 0.045;
          g.beginPath();
          g.moveTo(-s * 0.19, s * 0.14);
          g.lineTo(s * 0.18, -s * 0.05);
          g.moveTo(s * 0.19, s * 0.14);
          g.lineTo(-s * 0.18, -s * 0.05);
          g.stroke();
          const flame = P();
          flame.moveTo(-s * 0.13, s * 0.1);
          flame.quadraticCurveTo(-s * 0.23, -s * 0.03, -s * 0.11, -s * 0.15);
          flame.quadraticCurveTo(-s * 0.11, -s * 0.04, -s * 0.04, -s * 0.11);
          flame.quadraticCurveTo(s * 0.06, -s * 0.19, s * 0.015, -s * 0.32);
          flame.quadraticCurveTo(s * 0.24, -s * 0.15, s * 0.13, s * 0.1);
          flame.closePath();
          ink(flame, '#efac43');
        }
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
      case 'tent':
        p.moveTo(-s * 0.45, s * 0.4);
        p.lineTo(0, -s * 0.45);
        p.lineTo(s * 0.45, s * 0.4);
        p.closePath();
        ink(p, '#c9b37f');
        p = P();
        p.moveTo(0, -s * 0.45);
        p.lineTo(0, s * 0.4);
        g.lineWidth = 0.9;
        g.stroke(p);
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
        canopy(g, 0, -s * 0.09, s * (0.48 + R() * 0.19), R);
        break;
      default:
        p.arc(0, 0, s * 0.25, 0, 7);
        ink(p, '#cfc6b6');
    }
    g.restore();
  }

  // a tree seen from above: cast shadow, shaded canopy (light from the top left), scalloped ink edge
  function canopy(g, x, y, r, R) {
    const n = 14,
      p = new Path2D();
    const radii = Array.from({ length: n }, () => r * (0.69 + R() * 0.36));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        rr = radii[i % n],
        px = x + Math.cos(a) * rr,
        py = y + Math.sin(a) * rr;
      if (!i) p.moveTo(px, py);
      else {
        const am = a - Math.PI / n,
          cr = rr * 1.2;
        p.quadraticCurveTo(x + Math.cos(am) * cr, y + Math.sin(am) * cr, px, py);
      }
    }
    p.closePath();
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    const roots = new Path2D(
      'M-.08 .1 Q.1 .59 -.04 .83 L-.27 1.01 L-.08 .93 L-.01 1.09 L.07 .91 L.32 1.01 L.16 .84 Q.2 .63 .25 .34Z',
    );
    g.fillStyle = '#937651';
    g.fill(roots);
    g.strokeStyle = '#59452f';
    g.lineWidth = 0.04;
    g.stroke(roots);
    g.restore();
    g.save();
    g.globalCompositeOperation = 'multiply';
    // canopy: mid green, dark lower right, light upper left
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    gr.addColorStop(0, '#aeb46ac9');
    gr.addColorStop(0.55, '#748344d9');
    gr.addColorStop(1, '#47563be9');
    g.fillStyle = gr;
    g.fill(p);
    g.globalCompositeOperation = 'source-over';
    g.save();
    g.clip(p);
    g.strokeStyle = '#3e452c96';
    g.lineWidth = Math.max(0.55, r * 0.039);
    for (let i = 0; i < 12; i++) {
      const a = R() * Math.PI * 2,
        d = r * (0.2 + R() * 0.62),
        cx = x + Math.cos(a) * d,
        cy = y + Math.sin(a) * d,
        leaf = r * (0.1 + R() * 0.24);
      g.beginPath();
      g.arc(cx, cy, leaf, a, a + Math.PI * (i % 3 ? 1.3 : 2));
      g.fillStyle = i % 3 ? '#dbc17e55' : '#364b303c';
      g.fill();
      if (i % 2) g.stroke();
    }
    g.restore();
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
      // a star of needles, darker green; snow on the upper side
      const p = new Path2D(),
        n = 9;
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * Math.PI * 2,
          r = i % 2 ? s * 0.2 : s * (0.44 + R() * 0.06);
        p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      p.closePath();
      g.fillStyle = 'rgba(52,88,62,.9)';
      g.fill(p);
      g.lineWidth = 1;
      g.stroke(p);
      if (k === 'pinesnow') {
        g.fillStyle = 'rgba(255,255,255,.8)';
        g.beginPath();
        g.arc(x - s * 0.08, y - s * 0.08, s * 0.2, 0, 7);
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
    g.strokeStyle = 'rgba(40,35,28,.85)';
    g.lineWidth = 1;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? 0.5 : 0,
        y0 = Y + (r * S) / rows;
      let cx = X - off * (S / 2);
      while (cx < X + S) {
        const bw = S * (0.42 + R() * 0.2),
          x0 = Math.max(X, cx),
          x1 = Math.min(X + S, cx + bw);
        if (x1 - x0 > 4) {
          g.beginPath();
          g.roundRect(x0 + 1 + R(), y0 + 1 + R(), x1 - x0 - 2 - R(), S / rows - 2 - R(), 3);
          g.stroke();
        }
        cx += bw;
      }
    }
    // the face towards the open side gets a firmer line
    g.lineWidth = 1.8;
    for (const [a, b, x1, y1, x2, y2] of open) inkLine(g, x1 * S, y1 * S, x2 * S, y2 * S, R, 1.8);
    g.restore();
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
        cellsOf('ground', 'grass', 'tree', 'outcrop', 'wall', 'path', 'earth', 'mud', 'sand', 'snow'),
        BIO[m.bio] || BIO.prairie,
        0.47,
        3,
        false,
        0.3,
      );
    let seed = 11;
    for (const [c, a] of [
      ['tree', 0.35],
      ['sand', 0.5],
      ['mud', 0.5],
      ['snow', 0.4],
      ['ice', 0.5],
      ['rockfloor', 0.45],
      ['stone', 0.4],
      ['wood', 0.5],
    ])
      wash(g, cellsOf(c), WASH[c], a, seed++, true, 0.22);
    const grass = cellsOf('grass'),
      road = cellsOf('path'),
      earth = cellsOf('earth');
    wash(g, grass, PAL.grass, 0.48, 47, true, 0, contourPath(contours(grass, N)));
    wash(g, earth, PAL.floor, 0.29, 49, false, 0, contourPath(contours(earth, N)));
    wash(g, road, PAL.path, 0.61, 53, true, 0, contourPath(contours(road, N)));
    // Let the sandy bank bleed behind the water, then put the deeper pigment under the current.
    const water = cellsOf('water');
    if (water.length) {
      const loops = contours(water, N),
        surface = contourPath(loops),
        banks = contourPath(loops, true),
        deep = water.filter(([x, y]) => m.H[x][y] < -1),
        volcanic = m.bio === 'volcan',
        color = LIQ[m.bio] || PAL.water;
      g.lineJoin = g.lineCap = 'round';
      g.save();
      g.filter = `blur(${Math.max(1, S * 0.09)}px)`;
      g.lineWidth = S * 0.58;
      g.strokeStyle = volcanic ? '#9a624166' : '#b18a5983';
      g.stroke(banks);
      g.restore();
      wash(g, water, color, 0.67, 59, true, 0, surface);
      g.save();
      g.clip(surface, 'evenodd');
      wash(
        g,
        deep,
        volcanic ? '#a13124' : m.bio === 'marais' ? '#385b42' : '#245969',
        0.72,
        71,
        true,
        0,
        contourPath(contours(deep, N)),
      );
      g.strokeStyle = volcanic ? '#ffb0605c' : '#f8f2d865';
      g.lineWidth = S * 0.12;
      g.stroke(banks);
      for (const [x, y] of water) {
        const shallow = m.H[x][y] === -1;
        if (shallow && !volcanic && (m.F[x][y] === 1 || R() < 0.36)) {
          for (let i = 0; i < (m.F[x][y] === 1 ? 4 : 2); i++) {
            const r = (0.03 + R() * 0.09) * S;
            g.beginPath();
            g.ellipse((x + R()) * S, (y + R()) * S, r, r * 0.65, R() * 3, 0, Math.PI * 2);
            g.fillStyle = i % 2 ? '#f5e8c19c' : '#9281679c';
            g.fill();
            g.strokeStyle = '#554f403d';
            g.lineWidth = Math.max(0.5, S * 0.019);
            g.stroke();
          }
        }
        if (R() < (shallow ? 0.42 : 0.26)) {
          const px = (x + 0.2 + R() * 0.6) * S,
            py = (y + 0.3 + R() * 0.5) * S,
            turn = [-3, -2, -1, 1, 2, 3].some(dx => m.H[x + dx]?.[y] >= 0),
            length = S * (0.17 + R() * 0.65);
          g.save();
          g.translate(px, py);
          if (turn) g.rotate(Math.PI / 2);
          g.strokeStyle = volcanic ? '#ffda9280' : shallow ? '#fff7dfac' : '#b9dbcf91';
          g.lineWidth = Math.max(0.55, S * 0.024);
          g.beginPath();
          g.moveTo(-length, 0);
          g.bezierCurveTo(-length * 0.4, -S * 0.19, length * 0.38, S * 0.1, length, -S * 0.05);
          g.stroke();
          g.restore();
        }
      }
      g.restore();
      g.strokeStyle = volcanic ? '#6d413bbb' : '#384f4a91';
      g.lineWidth = Math.max(0.6, S * 0.032);
      g.stroke(banks);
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
    g.strokeStyle = '#795b377d';
    for (const [x, y] of road) {
      if (R() > 0.4) continue;
      const vertical = at(x, y - 1) === 'path' && at(x, y + 1) === 'path' && at(x + 1, y) !== 'path',
        px = (x + 0.22 + R() * 0.5) * S,
        py = (y + 0.22 + R() * 0.5) * S,
        length = (0.12 + R() * 0.42) * S;
      inkLine(g, px, py, px + (vertical ? 0 : length), py + (vertical ? length : 0), R, Math.max(0.5, S * 0.027));
    }
    // ground details: pebbles and grass tufts, sparse
    g.strokeStyle = 'rgba(55,60,40,.55)';
    for (const [x, y] of cellsOf('ground', 'grass', 'path', 'earth')) {
      if (R() < 0.12) {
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
    // the grid: hand-drawn ink, a little uneven
    g.save();
    g.strokeStyle = 'rgba(45,40,35,.44)';
    for (let i = 0; i <= N; i++) {
      inkLine(g, i * S, 0, i * S, W, R, S * 0.023);
      inkLine(g, 0, i * S, W, i * S, R, S * 0.023);
    }
    g.restore();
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
      for (const o of m.OBJS) if (!OBJT[o.k]?.lavis) dot((o.x + 0.6) * S, (o.y + 0.64) * S, S * 0.3);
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
        for (const [x, y] of comp) {
          const faces = sides(x, y);
          if (!dung) {
            g.strokeStyle = '#64584871';
            for (const [a, b, x1, y1, x2, y2] of faces)
              for (let i = 1; i < 7; i++) {
                const px = (x1 + ((x2 - x1) * i) / 7) * S,
                  py = (y1 + ((y2 - y1) * i) / 7) * S,
                  len = (0.08 + R() * 0.23) * S;
                inkLine(g, px, py, px + a * len + b * S * 0.13, py + b * len + a * S * 0.13, R, S * 0.024);
              }
          }
          if (faces.length || !dung) stones(g, x, y, R, faces);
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
    // low mounds: a soft shadow on the lower right side
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(90,85,60,.18)';
    g.filter = `blur(${Math.max(2, (4 * S) / 40)}px)`;
    for (const [x, y] of cellsOf('mound')) g.fillRect(x * S + S * 0.3, y * S + S * 0.35, S * 0.8, S * 0.8);
    g.restore();
    // objects, each with a small shadow
    for (const o of m.OBJS) stamp(g, o, R);
    return C;
  }

  wcBuild = (m, cell, turn = 0) => {
    S = cell;
    const deco = (B[m.bio] || B.gen).deco || [];
    if (turn) {
      const { N, H, F, OBJS } = m,
        Hv = blank(N),
        Fv = blank(N);
      for (let x = 0; x < N; x++)
        for (let y = 0; y < N; y++) {
          const [vx, vy] = view(x, y, turn, N);
          Hv[vx][vy] = H[x][y];
          Fv[vx][vy] = F[x][y];
        }
      m = {
        ...m,
        H: Hv,
        F: Fv,
        OBJS: OBJS.map(o => {
          const [x, y] = view(o.x, o.y, turn, N);
          return { ...o, x, y, r: ((o.r || 0) + turn) % 4 };
        }),
      };
    }
    return buildStatic({
      ...m,
      D: m.H.map(row => row.map(h => (h > 0 ? deco[Math.min(h, deco.length) - 1] || 0 : 0))),
    });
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
  for (const b of OBJS) o += b.x + ',' + b.y + b.k + (b.o ? 1 : 0) + (b.r || 0) + ';';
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
  try {
    WC.c = wcBuild({ N, H, F, OBJS, bio }, S, rot);
    WC.s = S;
  } catch (e) {
    WC.c = null;
  }
  WC.k = k;
  WC.t = performance.now();
  return WC.c;
}
