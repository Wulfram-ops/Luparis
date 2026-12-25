// ---- the encyclopedia as a graph (Fred, 25 December 2026: « comme Obsidian, sympa à regarder, y compris pour les
// joueurs ») ----
// The pages this account may read and the links between them, as ink and watercolour spots. What is drawn is exactly
// what lore_graph() returns (supabase/migrations/20261225220000_wiki_graphe.sql): the database leaves out every hidden
// page and every link that touches one. This screen adds nothing: no stub for a missing page, no count of what is not
// shown; when the answer fails or has an unexpected shape, nothing is drawn at all.
// One request when the graph opens or the list is read again, never a poll. Drawn only when something moves: the layout
// (modules/domain-graph.js) cools down and stops.
const lgCanvas = document.createElement('canvas'),
  lgCtx = lgCanvas.getContext('2d');
lgCanvas.id = 'lg_canvas';
lgCanvas.tabIndex = 0;
// kind of page → colour: the muted inks already used on the site; the kind is always written too
const LG_INK = {
  lieu: '#6b7a3c',
  personnage: '#ae5849',
  faction: '#8a5a34',
  peuple: '#b98a3e',
  divinite: '#8864af',
  evenement: '#5b7f91',
  ecole: '#4c8273',
  creature: '#8c4a5c',
  objet: '#a89058',
  regle: '#77808a',
  autre: '#8f8878',
};
const lgNew = () => ({
  sig: '', // what the layout was made from
  camp: '',
  nodes: [],
  g: null,
  err: false,
  q: '',
  nature: '',
  review: '',
  off: new Set(), // kinds hidden by the person
  show: [], // node by node: does it pass the filters
  pick: -1, // chosen by the search or the keyboard
  hot: -1, // under the pointer
  view: { x: 0, y: 0, k: 1 },
  moved: false, // the person framed it: do not frame it again
  fly: null,
});
let LG = lgNew(),
  lgFrame = 0,
  lgSize = [0, 0],
  lgHue = null;
const lgSprites = new Map(),
  lgPtr = new Map(); // fingers or mouse on the canvas
let lgDrag = null;

const lgOn = () => LO.view === 'graph' && !LO.edit && !LO.imp && !!LO.me;
function lgForget() {
  cancelAnimationFrame(lgFrame);
  lgFrame = 0;
  LG = lgNew();
  lgPtr.clear();
  lgDrag = null;
  lgCanvas.width = lgCanvas.height = 0; // the picture goes too
  lgCanvas.removeAttribute('aria-label');
}
// the shape of the frame to come (the canvas may not be on the page yet)
const lgWide = () => Math.min(2.4, Math.max(0.6, (loBox.clientWidth || 1000) / Math.min(680, innerHeight * 0.65)));
// the graph as the database gives it; anything unexpected is refused whole
async function lgLoad() {
  const mine = LO,
    camp = LO.camp,
    r = await loRpc('lore_graph', { p_campaign: camp || null });
  if (LO !== mine || LO.camp !== camp || LO.view !== 'graph') return;
  const good =
    r &&
    Array.isArray(r.nodes) &&
    Array.isArray(r.links) &&
    r.nodes.every(n => n && typeof n.id === 'string' && typeof n.title === 'string');
  if (!good) {
    lgForget();
    LG.err = true;
    LG.camp = camp;
    return;
  }
  const sig = JSON.stringify([r.nodes, r.links]);
  if (!LG.err && LG.camp === camp && LG.sig === sig && LG.g) return; // nothing new: the picture stays as it is
  // from one reading to the next the pages keep their place; another campaign starts afresh
  const at = new Map(),
    kept = LG.camp === camp && LG.g ? LG : null;
  if (kept) kept.nodes.forEach((n, i) => at.set(n.id, [kept.g.x[i], kept.g.y[i]]));
  const pick = kept && kept.pick >= 0 ? kept.nodes[kept.pick].id : '';
  LG = {
    ...lgNew(),
    ...(kept
      ? { q: kept.q, nature: kept.nature, review: kept.review, off: kept.off, view: kept.view, moved: kept.moved }
      : {}),
    sig,
    camp,
    nodes: r.nodes,
  };
  LG.g = graphLayout(LG.nodes, r.links, at, lgWide());
  LG.pick = pick ? LG.nodes.findIndex(n => n.id === pick) : -1;
  // most of the way before the first picture; the end of the movement is the part worth watching
  const t = performance.now(),
    part = reduce ? 0 : 0.3;
  while (LG.g.heat > part && performance.now() - t < (reduce ? 1500 : 120)) LG.g.step();
  if (reduce) LG.g.heat = 0;
  lgFilter();
}
// the nature is known only to those the database tells (lore_list)
function lgFilter() {
  const by = new Map(LO.list.map(a => [a.id, a]));
  for (const n of LG.nodes) n.nature = (by.get(n.id) || {}).nature || '';
  LG.show = LG.nodes.map(
    n => !LG.off.has(n.kind) && (!LG.review || n.review === LG.review) && (!LG.nature || n.nature === LG.nature),
  );
  if (LG.pick >= 0 && !LG.show[LG.pick]) LG.pick = -1;
  LG.hot = -1;
}
const lgFound = () => {
  const q = loreKey(LG.q);
  if (!q) return [];
  return LG.nodes
    .map((n, i) => [i, loreKey(n.title).indexOf(q)])
    .filter(([i, p]) => p >= 0 && LG.show[i])
    .sort((a, b) => a[1] - b[1] || LG.nodes[a[0]].title.localeCompare(LG.nodes[b[0]].title, lang))
    .map(([i]) => i);
};

// ---- the panel around the picture
function lgFoundHtml() {
  if (!LG.q.trim()) return '';
  const l = lgFound();
  return l.length
    ? l
        .slice(0, 8)
        .map(i => `<button type="button" data-lggo="${i}">${esc(loName(LG.nodes[i]))}</button>`)
        .join('')
    : `<span class="small">${L2('No page matches.', 'Aucune page ne correspond.')}</span>`;
}
function lgCardHtml() {
  const n = LG.nodes[LG.pick];
  if (!n) return '';
  const near = LG.g.near[LG.pick].filter(i => LG.show[i]),
    sum = (LO.list.find(a => a.id === n.id) || {}).summary || '';
  return `<div><b>${esc(loName(n))}</b> <span class="small muted">${esc(loL(LORE_KINDS, n.kind))}</span>${sum ? `<br><span class="small">${esc(sum.slice(0, 220))}</span>` : ''}</div><button type="button" class="go" data-losel="${esc(n.id)}">${L2('Open the page', 'Ouvrir la page')}</button>${
    near.length
      ? `<p class="small lg-near">${L2('Linked to: ', 'Liée à : ')}${near
          .slice(0, 12)
          .map(i => `<button type="button" class="linkish" data-lggo="${i}">${esc(loName(LG.nodes[i]))}</button>`)
          .join(', ')}${near.length > 12 ? '…' : ''}</p>`
      : ''
  }`;
}
function lgHtml() {
  if (LG.err || !LG.g)
    return `<p>${LG.err ? L2('The graph cannot be shown right now.', 'Le graphe ne peut pas être affiché pour le moment.') : L2('Drawing the graph…', 'Le graphe se dessine…')}</p>`;
  if (!LG.nodes.length)
    return `<p>${loCanWrite() ? L2('No page yet: the graph grows with them.', 'Aucune page pour l’instant : le graphe grandira avec elles.') : L2('Nothing has been revealed to you yet.', 'Rien ne t’a encore été révélé.')}</p>`;
  const kinds = Object.keys(LORE_KINDS).filter(k => LG.nodes.some(n => n.kind === k)),
    natures = Object.keys(LORE_NATURES).filter(k => LG.nodes.some(n => n.nature === k)),
    reviews = Object.keys(LORE_REVIEWS).filter(k => LG.nodes.some(n => n.review === k)),
    pick = (id, all, table, keys, v) =>
      keys.length > 1 || v
        ? `<label><span class="vh">${all}</span><select id="${id}"><option value="">${all}</option>${keys.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(loL(table, k))}</option>`).join('')}</select></label>`
        : '';
  return `<div class="lg-bar"><label class="lg-q"><span class="vh">${L2('Find a page in the graph', 'Trouver une page dans le graphe')}</span><input id="lg_q" type="search" maxlength="200" autocomplete="off" value="${esc(LG.q)}" placeholder="${L2('Find a page…', 'Trouver une page…')}"></label>${pick('lg_nature', L2('Any nature', 'Toutes les natures'), LORE_NATURES, natures, LG.nature)}${pick('lg_review', L2('Any state', 'Tous les états'), LORE_REVIEWS, reviews, LG.review)}<span class="lg-zoom"><button type="button" data-lg="out" aria-label="${L2('Zoom out', 'Dézoomer')}">−</button><button type="button" data-lg="in" aria-label="${L2('Zoom in', 'Zoomer')}">+</button><button type="button" data-lg="fit">${L2('See all', 'Tout voir')}</button></span></div><div id="lg_found" class="lg-found" role="status">${lgFoundHtml()}</div><div id="lg_hold" class="lg-hold"></div>${
    kinds.length > 1
      ? `<div class="lg-kinds" role="group" aria-label="${L2('Kinds of pages shown', 'Types de pages affichés')}">${kinds.map(k => `<button type="button" data-lgkind="${k}" aria-pressed="${!LG.off.has(k)}"><i style="background:${LG_INK[k] || LG_INK.autre}"></i>${esc(loL(LORE_KINDS, k))}</button>`).join('')}</div>`
      : ''
  }<div id="lg_card" class="lg-card" aria-live="polite">${lgCardHtml()}</div>`;
}
// called after each drawing of the box: the canvas itself is kept, only put back in its place
function lgMount() {
  if (!lgOn()) {
    cancelAnimationFrame(lgFrame);
    lgFrame = 0;
    return;
  }
  const hold = $('lg_hold');
  if (!hold) return;
  hold.append(lgCanvas);
  lgCanvas.setAttribute('role', 'img');
  lgCanvas.setAttribute(
    'aria-label',
    L2(
      `Graph of ${LG.nodes.length} pages and ${LG.g.links.length} links. Arrows move it, + and − zoom, 0 shows everything. The search above finds a page.`,
      `Graphe de ${LG.nodes.length} pages et ${LG.g.links.length} liens. Les flèches le déplacent, + et − zooment, 0 montre tout. La recherche au-dessus trouve une page.`,
    ),
  );
  lgFit(false);
  lgWake();
}
const lgSoft = sel => {
  const e = $(sel);
  if (e) e.innerHTML = sel === 'lg_card' ? lgCardHtml() : lgFoundHtml();
};

// ---- the frame: what part of the picture is on screen
const lgR = i => 4.5 + Math.min(11, 2.3 * Math.sqrt(LG.g.deg[i]));
function lgFit(force) {
  const w = lgCanvas.clientWidth,
    h = lgCanvas.clientHeight;
  if (!w || !h || !LG.g || (LG.moved && !force)) return;
  const b = graphBox(LG.g, i => LG.show[i]),
    m = 46;
  const to = {
    x: b.x + b.w / 2,
    y: b.y + b.h / 2,
    k: Math.min(1.7, Math.max(0.12, Math.min((w - 2 * m) / Math.max(b.w, 1), (h - 2 * m) / Math.max(b.h, 1)))),
  };
  if (force) lgFly(to);
  else LG.view = to;
}
function lgFly(to) {
  if (reduce) LG.view = to;
  else LG.fly = { from: { ...LG.view }, to, t: performance.now() };
  lgWake();
}
function lgGo(i) {
  if (!LG.nodes[i] || !LG.show[i]) return;
  LG.pick = i;
  LG.moved = true;
  lgFly({ x: LG.g.x[i], y: LG.g.y[i], k: Math.max(LG.view.k, 1.15) });
  lgSoft('lg_card');
}
function lgZoom(f, px = lgCanvas.clientWidth / 2, py = lgCanvas.clientHeight / 2) {
  const v = LG.view,
    k = Math.min(4, Math.max(0.1, v.k * f)),
    dx = px - lgCanvas.clientWidth / 2,
    dy = py - lgCanvas.clientHeight / 2;
  LG.fly = null;
  LG.moved = true;
  LG.view = { x: v.x + dx / v.k - dx / k, y: v.y + dy / v.k - dy / k, k };
  lgWake();
}
const lgPan = (dx, dy) => {
  LG.fly = null;
  LG.moved = true;
  LG.view = { ...LG.view, x: LG.view.x - dx / LG.view.k, y: LG.view.y - dy / LG.view.k };
  lgWake();
};
const lgToScreen = i => [
  (LG.g.x[i] - LG.view.x) * LG.view.k + lgCanvas.clientWidth / 2,
  (LG.g.y[i] - LG.view.y) * LG.view.k + lgCanvas.clientHeight / 2,
];
const lgScale = () => Math.min(1.5, Math.max(0.55, Math.sqrt(LG.view.k))); // the spots grow less than the distances
function lgHit(px, py, slack) {
  let best = -1,
    d = Infinity;
  for (let i = 0; i < LG.nodes.length; i++) {
    if (!LG.show[i]) continue;
    const [x, y] = lgToScreen(i),
      e = Math.hypot(px - x, py - y) - lgR(i) * lgScale();
    if (e < slack && e < d) [best, d] = [i, e];
  }
  return best;
}

// ---- drawing
// a watercolour spot, painted once per colour then stamped
function lgSpot(c) {
  if (!lgSprites.has(c)) {
    const s = document.createElement('canvas'),
      x = s.getContext('2d');
    s.width = s.height = 96;
    for (const [dx, dy, r, a] of [
      [0, 0, 44, 0.16],
      [-6, 4, 33, 0.2],
      [5, -5, 30, 0.2],
    ]) {
      const g = x.createRadialGradient(48 + dx, 48 + dy, r * 0.2, 48 + dx, 48 + dy, r);
      g.addColorStop(0, c);
      g.addColorStop(0.72, c);
      g.addColorStop(1, c + '00');
      x.globalAlpha = a;
      x.fillStyle = g;
      x.fillRect(0, 0, 96, 96);
    }
    lgSprites.set(c, s);
  }
  return lgSprites.get(c);
}
// the inks of the current theme, read from the canvas's own style (light-dark() is resolved there)
function lgInks() {
  if (lgHue) return lgHue;
  const s = getComputedStyle(lgCanvas);
  return (lgHue = {
    ink: s.color,
    paper: s.backgroundColor,
    line: s.columnRuleColor,
    acc: s.caretColor,
    font: s.fontFamily,
  });
}
function lgDraw() {
  const w = lgCanvas.clientWidth,
    h = lgCanvas.clientHeight,
    dpr = Math.min(2, devicePixelRatio || 1);
  if (!w || !h || !LG.g) return;
  if (lgCanvas.width !== Math.round(w * dpr) || lgCanvas.height !== Math.round(h * dpr)) {
    lgCanvas.width = Math.round(w * dpr);
    lgCanvas.height = Math.round(h * dpr);
  }
  const c = lgCtx,
    ink = lgInks(),
    N = LG.nodes.length,
    z = lgScale(),
    X = new Float64Array(N),
    Y = new Float64Array(N);
  for (let i = 0; i < N; i++) [X[i], Y[i]] = lgToScreen(i);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const at = LG.hot >= 0 ? LG.hot : LG.pick,
    q = loreKey(LG.q),
    lit = at >= 0 ? new Set([at, ...LG.g.near[at]]) : q ? new Set(lgFound()) : null,
    out = i => X[i] < -60 || Y[i] < -60 || X[i] > w + 60 || Y[i] > h + 60;
  // links: two strokes for the whole picture, the quiet ones and those of the page looked at
  c.lineCap = 'round';
  for (const strong of [false, true]) {
    if (strong && at < 0) break;
    c.beginPath();
    for (const [a, b] of LG.g.links) {
      if (!LG.show[a] || !LG.show[b] || (a === at || b === at) !== strong || (out(a) && out(b))) continue;
      // a hand's curve, always the same for the same two pages
      const bend = ((a * 7 + b * 13) % 5) / 40 - 0.05;
      c.moveTo(X[a], Y[a]);
      c.quadraticCurveTo(
        (X[a] + X[b]) / 2 - (Y[b] - Y[a]) * bend,
        (Y[a] + Y[b]) / 2 + (X[b] - X[a]) * bend,
        X[b],
        Y[b],
      );
    }
    c.strokeStyle = strong ? ink.acc : ink.line;
    c.lineWidth = strong ? 1.8 : 1;
    c.globalAlpha = strong ? 0.95 : lit ? 0.35 : 0.85;
    c.stroke();
  }
  const order = [];
  for (let i = 0; i < N; i++) {
    if (!LG.show[i] || out(i)) continue;
    order.push(i);
    const r = lgR(i) * z,
      col = LG_INK[LG.nodes[i].kind] || LG_INK.autre,
      dim = lit && !lit.has(i);
    c.globalAlpha = dim ? 0.22 : 1;
    c.drawImage(lgSpot(col), X[i] - r * 2.5, Y[i] - r * 2.5, r * 5, r * 5);
    c.beginPath();
    c.arc(X[i], Y[i], r, 0, 7);
    const sure = LG.nodes[i].review === 'valide';
    c.fillStyle = sure ? col : ink.paper;
    c.fill();
    // a page that is not validated is only an outline (nobody but its writers has any here)
    c.lineWidth = sure ? 1 : 1.6;
    c.setLineDash(sure ? [] : [3, 2.5]);
    c.strokeStyle = sure ? ink.paper : col;
    c.stroke();
    c.setLineDash([]);
    if (i === LG.pick || i === at) {
      c.beginPath();
      c.arc(X[i], Y[i], r + 4, 0, 7);
      c.lineWidth = 2;
      c.strokeStyle = ink.acc;
      c.stroke();
    }
  }
  // names: the page looked at and its neighbours first, then the most linked, as long as they do not overlap
  const rank = i => (i === at ? 4e6 : 0) + (lit && lit.has(i) ? 2e6 : 0) + LG.g.deg[i],
    boxes = [];
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.lineJoin = 'round';
  order.sort((a, b) => rank(b) - rank(a) || a - b);
  const room = Math.min(order.length, 160);
  for (let o = 0; o < room; o++) {
    const i = order[o],
      big = i === at;
    if (lit && !lit.has(i)) break;
    const size = big ? 14 : 12,
      name = loName(LG.nodes[i]),
      t = name.length > 34 && !big ? name.slice(0, 32) + '…' : name;
    c.font = `${big ? '600 ' : ''}${size}px ${ink.font}`;
    const tw = c.measureText(t).width / 2 + 3,
      gap = lgR(i) * z + 4,
      free = b => !boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]),
      place = y => [X[i] - tw, y - 1, X[i] + tw, y + size + 2];
    // under the spot, else above it, else not at all: zooming in makes room
    let ty = Y[i] + gap;
    if (!big && !free(place(ty))) {
      ty = Y[i] - gap - size;
      if (!free(place(ty))) continue;
    }
    boxes.push(place(ty));
    c.globalAlpha = 1;
    c.lineWidth = 3.5;
    c.strokeStyle = ink.paper;
    c.strokeText(t, X[i], ty);
    c.fillStyle = ink.ink;
    c.fillText(t, X[i], ty);
  }
  c.globalAlpha = 1;
}
// one picture at the next frame, and the following ones only while something moves
function lgWake() {
  if (!lgFrame) lgFrame = requestAnimationFrame(lgTick);
}
function lgTick(now) {
  lgFrame = 0;
  if (!lgOn() || !LG.g || !lgCanvas.isConnected || !lgCanvas.clientWidth) return;
  let more = false;
  if (LG.g.heat > 0) {
    more = LG.g.step();
    if (!LG.fly && !lgDrag) lgFit(false);
  }
  if (LG.fly) {
    const p = Math.min(1, (now - LG.fly.t) / 420),
      e = 1 - (1 - p) ** 3,
      { from, to } = LG.fly;
    LG.view = {
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      k: from.k * (to.k / from.k) ** e,
    };
    if (p < 1) more = true;
    else LG.fly = null;
  }
  lgDraw();
  if (more) lgWake();
}

// ---- hands: mouse, fingers, keyboard
const lgXY = ev => {
  const r = lgCanvas.getBoundingClientRect();
  return [ev.clientX - r.left, ev.clientY - r.top];
};
lgCanvas.addEventListener('pointerdown', ev => {
  if (!LG.g || ev.button > 0) return;
  const p = lgXY(ev);
  lgPtr.set(ev.pointerId, p);
  try {
    lgCanvas.setPointerCapture(ev.pointerId);
  } catch (e) {}
  const touch = ev.pointerType === 'touch',
    i = lgPtr.size === 1 ? lgHit(p[0], p[1], touch ? 14 : 5) : -1;
  // two fingers: neither a click nor a page being moved
  if (lgDrag && lgPtr.size > 1) LG.g.held = -1;
  lgDrag = { at: p, i, hold: !touch && i >= 0, far: lgPtr.size > 1 };
});
lgCanvas.addEventListener('pointermove', ev => {
  if (!LG.g) return;
  const p = lgXY(ev),
    was = lgPtr.get(ev.pointerId);
  if (!was) {
    if (ev.pointerType === 'touch') return;
    const i = lgHit(p[0], p[1], 5);
    if (i !== LG.hot) {
      LG.hot = i;
      lgCanvas.style.cursor = i >= 0 ? 'pointer' : '';
      lgWake();
    }
    return;
  }
  if (lgPtr.size === 2) {
    const other = [...lgPtr].find(([id]) => id !== ev.pointerId)[1],
      a = Math.hypot(was[0] - other[0], was[1] - other[1]),
      b = Math.hypot(p[0] - other[0], p[1] - other[1]);
    lgPtr.set(ev.pointerId, p);
    lgPan((p[0] - was[0]) / 2, (p[1] - was[1]) / 2);
    if (a > 8 && b > 8) lgZoom(b / a, (p[0] + other[0]) / 2, (p[1] + other[1]) / 2);
    return;
  }
  if (!lgDrag) return;
  if (!lgDrag.far && Math.hypot(p[0] - lgDrag.at[0], p[1] - lgDrag.at[1]) < 6) return;
  lgDrag.far = true;
  lgPtr.set(ev.pointerId, p);
  if (lgDrag.hold) {
    const i = lgDrag.i;
    LG.moved = true;
    LG.g.held = i;
    LG.g.x[i] = (p[0] - lgCanvas.clientWidth / 2) / LG.view.k + LG.view.x;
    LG.g.y[i] = (p[1] - lgCanvas.clientHeight / 2) / LG.view.k + LG.view.y;
    if (!reduce) LG.g.heat = Math.max(LG.g.heat, 0.25);
    lgWake();
  } else lgPan(p[0] - was[0], p[1] - was[1]);
});
const lgUp = ev => {
  if (!lgPtr.delete(ev.pointerId)) return;
  const d = lgDrag;
  if (LG.g) LG.g.held = -1;
  if (lgPtr.size) {
    if (d) Object.assign(d, { far: true, hold: false });
    return;
  }
  lgDrag = null;
  if (ev.type !== 'pointerup' || !d || d.far) return;
  const n = LG.nodes[d.i];
  if (n)
    loDo(() => loOpen(n.id)); // the page is read through lore_get, which checks the right again
  else if (LG.pick >= 0) {
    LG.pick = -1;
    lgSoft('lg_card');
    lgWake();
  }
};
lgCanvas.addEventListener('pointerup', lgUp);
lgCanvas.addEventListener('pointercancel', lgUp);
lgCanvas.addEventListener('pointerleave', () => {
  if (LG.hot < 0) return;
  LG.hot = -1;
  lgWake();
});
lgCanvas.addEventListener(
  'wheel',
  ev => {
    if (!LG.g) return;
    ev.preventDefault();
    const d = ev.deltaY * (ev.deltaMode === 1 ? 16 : 1);
    lgZoom(Math.exp(-Math.max(-160, Math.min(160, d)) * 0.0022), ...lgXY(ev));
  },
  { passive: false },
);
lgCanvas.addEventListener('keydown', ev => {
  if (!LG.g || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const go = {
    ArrowLeft: () => lgPan(60, 0),
    ArrowRight: () => lgPan(-60, 0),
    ArrowUp: () => lgPan(0, 60),
    ArrowDown: () => lgPan(0, -60),
    '+': () => lgZoom(1.25),
    '=': () => lgZoom(1.25),
    '-': () => lgZoom(0.8),
    0: () => lgFit(true),
    Enter: () => LG.nodes[LG.pick] && loDo(() => loOpen(LG.nodes[LG.pick].id)),
  }[ev.key];
  if (!go) return;
  ev.preventDefault();
  ev.stopPropagation();
  go();
});
loBox.addEventListener('click', ev => {
  const t = ev.target.closest('[data-lg],[data-lggo],[data-lgkind]');
  if (!t || !LG.g) return;
  if (t.dataset.lggo) return lgGo(Number(t.dataset.lggo));
  if (t.dataset.lgkind) {
    const k = t.dataset.lgkind;
    LG.off[LG.off.has(k) ? 'delete' : 'add'](k);
    t.setAttribute('aria-pressed', !LG.off.has(k));
    lgFilter();
    lgSoft('lg_card');
    lgSoft('lg_found');
    return lgWake();
  }
  if (t.dataset.lg === 'fit') {
    LG.moved = false;
    lgFit(true);
  } else lgZoom(t.dataset.lg === 'in' ? 1.35 : 1 / 1.35);
});
loBox.addEventListener('input', ev => {
  if (ev.target.id !== 'lg_q') return;
  LG.q = ev.target.value;
  LG.pick = -1;
  lgSoft('lg_found');
  lgSoft('lg_card');
  lgWake();
});
loBox.addEventListener('keydown', ev => {
  if (ev.target.id !== 'lg_q' || ev.key !== 'Enter') return;
  ev.preventDefault();
  const l = lgFound();
  if (l.length) lgGo(l[0]);
});
loBox.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id !== 'lg_nature' && t.id !== 'lg_review') return;
  LG[t.id.slice(3)] = t.value;
  lgFilter();
  lgSoft('lg_card');
  lgSoft('lg_found');
  lgWake();
});
// another size, another theme, back on the World view: one new picture
new ResizeObserver(() => {
  const s = [lgCanvas.clientWidth, lgCanvas.clientHeight];
  if (!s[0] || (s[0] === lgSize[0] && s[1] === lgSize[1])) return;
  lgSize = s;
  lgFit(false);
  lgWake();
}).observe(lgCanvas);
const lgTheme = () => {
  lgHue = null;
  lgWake();
};
new MutationObserver(lgTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', lgTheme);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(lgTheme);
