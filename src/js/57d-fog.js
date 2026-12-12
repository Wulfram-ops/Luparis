// ---- fog of war (WEB-008): the GM covers parts of the battle map and reveals them as the heroes explore.
// FOG is null (no fog) or N×N of 0/1, indexed like H ([x][y]); 1 = hidden from players.
// The host never sends players what lies under the fog (fogView, called by mpView): terrain is flattened,
// monsters, objects, markers, hazards and zones are left out. Players' own tokens always stay visible.
// The fog is saved with the map (luparis-tac, luparis-towns, saved maps) and undone with it.
function fogOn() {
  return !!(FOG && FOG.length === N && FOG[0] && FOG[0].length === N);
}
function fogAt(x, y) {
  return fogOn() && x >= 0 && y >= 0 && x < N && y < N && FOG[x][y] === 1;
}
function fogEnc() {
  return fogOn() && FOG.some(r => r.includes(1)) ? FOG.map(r => r.join('')) : null;
}
// a received or saved fog is checked whole: N strings of N '0'/'1', anything else means no fog
function fogDec(g, n) {
  if (!Array.isArray(g) || g.length !== n) return null;
  const out = [];
  for (const r of g) {
    if (typeof r !== 'string' || r.length !== n || /[^01]/.test(r)) return null;
    out.push([...r].map(Number));
  }
  return out;
}
function fogMode() {
  const e = document.getElementById('fogm');
  return e && e.value === 'cover' ? 1 : 0;
}
// brush size in squares (1, 3, 5), or 0 for the rectangle
function fogBrush() {
  const e = document.getElementById('fogb');
  const v = e ? +e.value : 0;
  return v > 0 ? v : 0;
}
function fogRect(x0, y0, x1, y1, v) {
  if (MP.role === 'player') return;
  if (!fogOn()) {
    if (!v) return;
    mapSet({ FOG: blank(N) });
  }
  for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++)
    for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) FOG[x][y] = v;
}
function fogPaint(c) {
  const r = (fogBrush() - 1) >> 1;
  fogRect(c.x - r, c.y - r, c.x + r, c.y + r, fogMode());
}
// "Cover all" / "Reveal all"
function fogAll(v) {
  if (MP.role === 'player') return;
  snap();
  mapSet({ FOG: v ? Array.from({ length: N }, () => Array(N).fill(1)) : null });
  save();
  draw();
  fogUi();
}
// what the players receive (st is the encoded map state: H and F as strings)
function fogView(st) {
  const g = st.fog;
  if (!Array.isArray(g) || g.length !== st.N) return st;
  const hid = (x, y) => !(g[x] && g[x][y] === '0'),
    allHid = cs => cs.length > 0 && cs.every(([x, y]) => hid(x, y)),
    foot = k => {
      const n = tfp(k),
        cs = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cs.push([k.x + i, k.y + j]);
      return cs;
    },
    mask = (G, z) =>
      G.map((r, x) => (typeof r === 'string' ? [...r].map((ch, y) => (hid(x, y) ? z : ch)).join('') : r)),
    // hiding works like the GM's 👁: mpView then leaves the element out, and out of the initiative
    hide = x => ({ ...x, hid: 1 }),
    env = {};
  for (const e in st.env || {}) {
    const v = st.env[e],
      [x, y] = e.split(',').map(Number);
    env[e] = hid(x, y) ? (v && typeof v === 'object' ? hide(v) : { k: v, hid: 1 }) : v;
  }
  return {
    ...st,
    H: mask(st.H, 'c'), // 'c' = height 0 in the signed encoding (encG)
    F: mask(st.F, '0'),
    tokens: (st.tokens || []).map(k => (k.t === 'pj' || k.cid || !allHid(foot(k)) ? k : hide(k))),
    objs: (st.objs || []).map(o => (hid(o.x, o.y) ? hide(o) : o)),
    // a dropped picture is hidden when the square under its middle is
    props: (st.props || []).map(p => (hid(Math.floor(p.x), Math.floor(p.y)) ? hide(p) : p)),
    marks: (st.marks || []).map(m => (hid(m.x, m.y) ? hide(m) : m)),
    tpls: (st.tpls || []).map(t => {
      let cs = [];
      try {
        cs = tplCells(t);
      } catch (e) {}
      return allHid(cs.length ? cs : [[t.x, t.y]]) ? hide(t) : t;
    }),
    env,
  };
}
// ---- drawing: the mask is a tiny N×N picture in view order, stretched over the map
// (FOGC is declared in 05-state.js: a map with fog may be drawn before this file has run)
function fogCanvas(rgb) {
  if (!FOGC) uiSet({ FOGC: document.createElement('canvas') });
  if (FOGC.width !== N) {
    FOGC.width = N;
    FOGC.height = N;
  }
  const g = FOGC.getContext('2d'),
    im = g.createImageData(N, N),
    d = im.data;
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      if (FOG[x][y] !== 1) continue;
      const [vx, vy] = view(x, y),
        i = (vy * N + vx) * 4;
      d[i] = rgb[0];
      d[i + 1] = rgb[1];
      d[i + 2] = rgb[2];
      d[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return FOGC;
}
function fogBlind() {
  return MP.role === 'player' || FOGPV;
}
function drawFog() {
  if (!fogOn()) return;
  const blind = fogBlind(),
    c = fogCanvas(blind ? [46, 40, 34] : [58, 66, 92]),
    w = N * TW;
  ctx.save();
  if (blind) {
    // opaque ink over the hidden squares, with a soft wash spilling onto the edge of the explored part
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.6;
    ctx.drawImage(c, ox, oy, w, w);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.drawImage(c, ox, oy, w, w);
  } else {
    // the GM still sees the map: a cool veil, so the fog is clear without hiding anything
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.42;
    ctx.drawImage(c, ox, oy, w, w);
  }
  ctx.restore();
  // the heroes stay in sight even when they walk into the fog
  if (blind) for (const k of tokens) if ((k.t === 'pj' || k.cid) && fogAt(k.x, k.y)) drawTokAt(k);
}
// ---- toolbar: mode, brush, cover all, reveal all, players' view
function fogUi() {
  const pv = document.getElementById('fog_pv');
  if (pv) pv.checked = FOGPV;
}
function fogFill() {
  const m = document.getElementById('fogm'),
    b = document.getElementById('fogb');
  if (m) {
    const v = m.value || 'reveal';
    m.innerHTML = [
      ['reveal', L2('Reveal', 'Révéler')],
      ['cover', L2('Hide', 'Cacher')],
    ]
      .map(([k, n]) => `<option value="${k}">${esc(n)}</option>`)
      .join('');
    m.value = v;
  }
  if (b) {
    const v = b.value || '0';
    b.innerHTML = [
      ['0', L2('Rectangle', 'Rectangle')],
      ['1', L2('Brush 1 square', 'Pinceau 1 case')],
      ['3', L2('Brush 3 squares', 'Pinceau 3 cases')],
      ['5', L2('Brush 5 squares', 'Pinceau 5 cases')],
    ]
      .map(([k, n]) => `<option value="${k}">${esc(n)}</option>`)
      .join('');
    b.value = v;
  }
  const a = document.getElementById('fog_all'),
    n = document.getElementById('fog_none'),
    pl = document.getElementById('fog_pv_l');
  if (a) a.textContent = L2('Cover all', 'Tout couvrir');
  if (n) n.textContent = L2('Reveal all', 'Tout révéler');
  if (pl) pl.textContent = L2("Players' view", 'Vue des joueurs');
  fogUi();
}
document.getElementById('fog_all').addEventListener('click', () => fogAll(1));
document.getElementById('fog_none').addEventListener('click', () => fogAll(0));
document.getElementById('fog_pv').addEventListener('change', e => {
  uiSet({ FOGPV: e.target.checked });
  draw();
});
fogFill();
