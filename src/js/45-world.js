Object.assign(T.en, {
  w_lmtree: 'Tree city',
  w_lmpyr: 'Pyramid city',
  w_pop: 'pop.',
  w_lore: 'Lore',
  w_lore_ph: 'History, rulers, rumors, what the party saw here…',
  w_link: 'Link (LegendKeeper, Docs…)',
  w_citymap: 'Watabou plan',
  w_battle: 'Open the playable map',
  w_openlink: 'Open the link',
  w_citynote:
    "The playable map opens in the Scene (64×64 for a town, 128×128 for a city), always built the same way from this town's data; your edits, tokens and landmarks stay saved for it.",
  w_pk: {
    place: 'Place',
    temple: 'Temple, monastery',
    quest: 'Quest',
    dungeon: 'Dungeon',
    inn: 'Inn',
    ruin: 'Ruin',
    portal: 'Portal',
    danger: 'Danger',
    camp: 'Camp',
    bmap: 'Saved map',
  },
  tab_world: 'World',
  w_party: 'Place the party',
  w_pin: 'Add a place',
  w_meas: 'Measure a trip',
  w_edit: 'Edit towns',
  w_v_world: 'World map',
  w_v_scene: 'Active scene',
  sc_show: 'Set as active scene',
  sc_back: 'Backstage',
  sc_go: 'Go to active scene',
  sc_pl: 'The GM chooses this scene',
  f_v_play: 'Character sheet',
  opt_backup: 'Backup',
  f_v_sheet: 'Edit',
  w_l_routes: 'Routes',
  w_l_rivers: 'Rivers',
  w_l_markers: 'Places of interest',
  w_find: 'Find',
  w_find_hint: 'A town, a country or a place',
  w_find_ph: 'Ex: Lagooncairn',
  w_pins: 'Places',
  w_pins_hint: 'Add a place on the map, then pick its type and name it as your sessions go.',
  w_nopins: 'No place yet.',
  w_party_l: 'The party',
  w_pin_l: 'Pin',
  w_hover: 'Right-drag to pan. Wheel to zoom.',
  w_touch: 'Swipe to pan. Pinch to zoom.',
  w_keyboard: 'Keyboard: arrows, +/−, Home, Escape.',
  w_trip: (mi, km, d) => `${mi} miles · ${km} km · about ${d} day${d > 1 ? 's' : ''} on foot (24 miles a day)`,
  w_state: 'Country',
  w_note:
    'Simplified map drawn from the Azgaar export of Luparis (24 Nov 2026): one map pixel = 3 miles. The party position, pins and town edits are kept in your browser.',
  w_load: 'Loading the map…',
  w_fail: 'The map could not be loaded.',
  w_center: 'Center',
  w_rm: 'Remove',
  w_edit_hint: 'Click a town to rename or delete it, drag it to move it.',
  w_new: 'New town here',
  w_newname: 'New town',
  w_name: 'Name',
  w_kind: 'Size',
  w_k: { cap: 'Capital', city: 'City', town: 'Town' },
  w_del: 'Delete this town',
  w_revert: 'Undo my changes to this town',
  w_resetall: 'Undo all town changes',
  w_click_new: 'Click the map where the new town goes.',
  w_miles: 'miles',
});
Object.assign(T.fr, {
  w_lmtree: 'Ville-arbre',
  w_lmpyr: 'Cité-pyramide',
  w_pop: 'pop.',
  w_lore: 'Lore',
  w_lore_ph: 'Histoire, dirigeants, rumeurs, ce que le groupe y a vu…',
  w_link: 'Lien (LegendKeeper, Docs…)',
  w_citymap: 'Plan Watabou',
  w_battle: 'Ouvrir la carte jouable',
  w_openlink: 'Ouvrir le lien',
  w_citynote:
    "La carte jouable s'ouvre dans la Scène (64×64 pour un bourg, 128×128 pour une cité), toujours construite de la même façon d'après les données de la ville ; tes modifications, pions et repères restent enregistrés pour elle.",
  w_pk: {
    place: 'Lieu',
    temple: 'Temple, monastère',
    quest: 'Quête',
    dungeon: 'Donjon',
    inn: 'Auberge',
    ruin: 'Ruine',
    portal: 'Portail',
    danger: 'Danger',
    camp: 'Camp',
    bmap: 'Carte enregistrée',
  },
  tab_world: 'Monde',
  w_party: 'Placer le groupe',
  w_pin: 'Ajouter un lieu',
  w_meas: 'Mesurer un trajet',
  w_edit: 'Éditer les villes',
  w_v_world: 'Carte du monde',
  w_v_scene: 'Scène active',
  sc_show: 'Définir comme scène active',
  sc_back: 'En coulisse',
  sc_go: 'Rejoindre la scène active',
  sc_pl: 'Scène choisie par le MJ',
  f_v_play: 'Fiche perso',
  opt_backup: 'Sauvegarde',
  f_v_sheet: 'Édition',
  w_l_routes: 'Routes',
  w_l_rivers: 'Rivières',
  w_l_markers: 'Lieux',
  w_find: 'Rechercher',
  w_find_hint: 'Une ville, un pays ou un lieu',
  w_find_ph: 'Ex : Lagooncairn',
  w_pins: 'Lieux',
  w_pins_hint: 'Ajoute un lieu sur la carte, puis choisis son type et nomme-le au fil des sessions.',
  w_nopins: "Aucun lieu pour l'instant.",
  w_party_l: 'Le groupe',
  w_pin_l: 'Épingle',
  w_hover: 'Clic droit glissé pour déplacer. Molette pour zoomer.',
  w_touch: 'Glisse pour déplacer. Pince pour zoomer.',
  w_keyboard: 'Clavier : flèches, +/−, Début, Échap.',
  w_trip: (mi, km, d) => `${mi} miles · ${km} km · environ ${d} jour${d > 1 ? 's' : ''} de marche (24 miles par jour)`,
  w_state: 'Pays',
  w_note:
    "Carte simplifiée tirée de l'export Azgaar de Luparis (24 nov. 2026) : un pixel de carte = 3 miles. La position du groupe, les épingles et les modifications de villes sont gardées dans ton navigateur.",
  w_load: 'Chargement de la carte…',
  w_fail: "La carte n'a pas pu être chargée.",
  w_center: 'Centrer',
  w_rm: 'Retirer',
  w_edit_hint: 'Clique sur une ville pour la renommer ou la supprimer, fais-la glisser pour la déplacer.',
  w_new: 'Nouvelle ville ici',
  w_newname: 'Nouvelle ville',
  w_name: 'Nom',
  w_kind: 'Taille',
  w_k: { cap: 'Capitale', city: 'Cité', town: 'Bourg' },
  w_del: 'Supprimer cette ville',
  w_revert: 'Annuler mes modifications sur cette ville',
  w_resetall: 'Annuler toutes les modifications de villes',
  w_click_new: "Clique sur la carte à l'endroit de la nouvelle ville.",
  w_miles: 'miles',
});
const MI_PX = 3;
// the party on the world map: one flag per group (Fred, 5 December: a split party places several representatives).
// WST.party is a list of { id, n (name, '' = default), x, y }; an old save holds one { x, y } and becomes one group.
const W_GRP_MAX = 8,
  W_GRP_COL = ['#b2523e', '#3e6fb2', '#4f8a3c', '#8a4fb2', '#b2913e', '#3e9aa0', '#a03e6f', '#5c5c5c'];
function wGroups(v) {
  const a = Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : [];
  const out = [];
  for (const g of a.slice(0, W_GRP_MAX)) {
    if (!g || !isFinite(g.x) || !isFinite(g.y)) continue;
    let id = typeof g.id === 'string' && /^[\w-]{1,16}$/.test(g.id) ? g.id : 'g' + (out.length + 1);
    while (out.some(o => o.id === id)) id += 'x';
    out.push({ id, n: typeof g.n === 'string' ? g.n.trim().slice(0, 30) : '', x: +g.x, y: +g.y });
  }
  return out;
}
const wGrpName = (g, i) => g.n || (i ? `${t('w_party_l')} ${i + 1}` : t('w_party_l'));
let WS = null,
  WV = { x: 0, y: 0, w: 1920, h: 945 },
  WT = 'pan',
  WST = { v: 2, party: [], pins: [], ed: {}, add: [], lore: {} },
  wGrp = '',
  wMeas = null,
  wSel = null,
  wNew = false;
try {
  const o = lsGet('luparis-world', null);
  if (o) {
    WST.party = wGroups(o.party);
    WST.pins = Array.isArray(o.pins) ? o.pins : [];
    WST.ed = o.ed && typeof o.ed === 'object' ? o.ed : {};
    WST.add = Array.isArray(o.add) ? o.add : [];
    WST.lore = o.lore && typeof o.lore === 'object' ? o.lore : {};
    WST.v = o.v || 1;
  }
} catch (e) {}
// Vingeland and Batheolia swapped places on 27 November 2026 (tools/world_data.py): the burgs took
// the names of their new country. A place sheet belongs to the name, so it follows it: old id → new id.
// Applied once (WST.v), the four burgs that kept their place and Tlanoxa are not in the list.
const W_SWAP_2611 = [
  'b12',
  'b204',
  'b29',
  'b261',
  'b31',
  'b63',
  'b39',
  'b250',
  'b44',
  'b56',
  'b45',
  'b297',
  'b53',
  'b44',
  'b56',
  'b31',
  'b63',
  'b176',
  'b66',
  'b253',
  'b74',
  'b285',
  'b76',
  'b199',
  'b77',
  'b112',
  'b86',
  'b101',
  'b101',
  'b138',
  'b112',
  'b76',
  'b114',
  'b292',
  'b116',
  'b66',
  'b126',
  'b287',
  'b130',
  'b266',
  'b138',
  'b53',
  'b144',
  'b216',
  'b151',
  'b276',
  'b163',
  'b280',
  'b165',
  'b244',
  'b176',
  'b165',
  'b187',
  'b45',
  'b193',
  'b126',
  'b194',
  'b86',
  'b197',
  'b223',
  'b199',
  'b286',
  'b204',
  'b187',
  'b211',
  'b130',
  'b216',
  'b193',
  'b218',
  'b246',
  'b223',
  'b248',
  'b225',
  'b29',
  'b231',
  'b218',
  'b236',
  'b211',
  'b244',
  'b77',
  'b246',
  'b225',
  'b247',
  'b144',
  'b248',
  'b247',
  'b250',
  'b116',
  'b253',
  'b163',
  'b254',
  'b194',
  'b261',
  'b254',
  'b266',
  'b290',
  'b276',
  'b74',
  'b280',
  'b151',
  'b286',
  'b236',
  'b287',
  'b114',
  'b290',
  'b197',
  'b292',
  'b39',
  'b297',
  'b231',
];
if (!(WST.v >= 2)) {
  const old = WST.lore,
    moved = {};
  for (let i = 0; i < W_SWAP_2611.length; i += 2)
    if (old[W_SWAP_2611[i]]) moved[W_SWAP_2611[i + 1]] = old[W_SWAP_2611[i]];
  for (let i = 0; i < W_SWAP_2611.length; i += 2)
    if (old[W_SWAP_2611[i]] && !moved[W_SWAP_2611[i]]) delete old[W_SWAP_2611[i]];
  Object.assign(old, moved);
  WST.v = 2;
  try {
    lsSet('luparis-world', WST);
  } catch (e) {}
}
const wPid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
for (const p of WST.pins) if (!p.id) p.id = wPid();
const wSave = () => {
  lsSet('luparis-world', WST);
};
const SVGNS = 'http://www.w3.org/2000/svg',
  wEl = (n, a) => {
    const e = document.createElementNS(SVGNS, n);
    for (const k in a) e.setAttribute(k, a[k]);
    return e;
  };
let wPats = [],
  wHalo = [],
  BASEB = [],
  wBurgs = [],
  wMarks = [],
  wStates = [],
  wOv = null,
  wBG = null,
  wStarted = false;
async function initWorld() {
  if (wStarted) return;
  wStarted = true;
  $('w_info').textContent = t('w_load');
  try {
    const [r1, r2] = await Promise.all([fetch('world.svg'), fetch('world-burgs.json')]);
    if (!r1.ok || !r2.ok) throw 0;
    const doc = new DOMParser().parseFromString(await r1.text(), 'image/svg+xml');
    WS = document.importNode(doc.documentElement, true);
    if (WS.nodeName !== 'svg') throw 0;
    BASEB = await r2.json();
    if (!Array.isArray(BASEB)) throw 0;
  } catch (e) {
    $('w_info').textContent = t('w_fail');
    WS = null;
    wStarted = false;
    return;
  }
  WS.removeAttribute('viewBox');
  $('w_svg').append(WS);
  {
    const lo = $('w_lo');
    lo.onload = () => wApply();
    lo.src = 'world-lo.webp';
    const hi = $('w_hi');
    hi.onload = () => {
      hi.dataset.ok = '1';
      wApply();
    };
    hi.dataset.src = 'world-hi.webp';
  }
  wPats = [...WS.querySelectorAll('pattern')];
  wHalo = [...WS.querySelectorAll('.halo1,.halo2')].map(e => [e, +e.getAttribute('stroke-width')]);
  WV = { x: 0, y: 0, w: 1920, h: 945 };
  for (const g of WS.querySelectorAll('.mk')) {
    const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(g.getAttribute('transform'));
    wMarks.push({ g, x: +m[1], y: +m[2], n: g.dataset.n, note: g.dataset.note });
  }
  for (const e of WS.querySelectorAll('.sl'))
    wStates.push({ e, x: +e.getAttribute('x'), y: +e.getAttribute('y'), n: e.textContent, a: +e.dataset.area });
  wBG = WS.querySelector('#w-burgs');
  wOv = wEl('g', { id: 'w-ov' });
  WS.append(wOv);
  wBuild();
  wFit();
  $('w_info').textContent = wNavigationHint();
}
function wBuild() {
  wBG.replaceChildren();
  wBurgs = [];
  const all = BASEB.map(b => ({ ...b, id: 'b' + b.i })).concat(WST.add.map(a => ({ ...a })));
  for (const b0 of all) {
    const e = WST.ed[b0.id] || {};
    if (e.del) continue;
    const b = { ...b0, ...e };
    const g = wEl('g', { class: 'bg ' + b.c });
    g.dataset.id = b.id;
    if (b.lm) {
      g.append(wEl('circle', { r: 16, cy: -12, fill: 'transparent' }));
      const tx = wEl('text', { y: -30 });
      tx.textContent = b.n;
      g.append(tx);
      wBG.append(g);
      wBurgs.push({ g, tx, id: b.id, x: b.x, y: b.y, n: b.n, s: b.s || '', c: b.c, lm: b.lm, lh: b.lh, d: b });
      continue;
    }
    if (b.c === 'cap') {
      g.append(wEl('circle', { r: 4.2, fill: '#fbf6e6', stroke: '#14110e', 'stroke-width': 1.3 }));
      g.append(wEl('circle', { r: 2, fill: '#14110e' }));
    } else
      g.append(
        wEl('circle', { r: b.c === 'city' ? 2.6 : 1.8, fill: '#14110e', stroke: '#fbf6e6', 'stroke-width': 0.8 }),
      );
    const tx = wEl('text', { y: b.c === 'cap' ? -7 : b.c === 'city' ? -5.5 : -4 });
    tx.textContent = b.n;
    g.append(tx);
    wBG.append(g);
    wBurgs.push({ g, id: b.id, x: b.x, y: b.y, n: b.n, s: b.s || '', c: b.c, d: b });
  }
  wApply();
}
function wPx() {
  const r = $('w_stage').getBoundingClientRect();
  return { r, k: Math.min(r.width / WV.w, r.height / WV.h) };
}
let wPQ = 0,
  wAQ = 0;
function wApplyRaf() {
  if (wAQ) return;
  wAQ = requestAnimationFrame(() => {
    wAQ = 0;
    wApply();
  });
}
function wPan() {
  if (wPQ || wAQ) return;
  wPQ = requestAnimationFrame(() => {
    wPQ = 0;
    if (!WS) return;
    const { r, k } = wPx();
    const vw = r.width / k,
      vh = r.height / k,
      cx = WV.x + WV.w / 2,
      cy = WV.y + WV.h / 2;
    WS.setAttribute('viewBox', `${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`);
    wImg(cx - vw / 2, cy - vh / 2, k);
  });
}
function wImg(x0, y0, k) {
  const lo = $('w_lo'),
    hi = $('w_hi');
  if (k > 2.1 && !hi.src && hi.dataset.src) hi.src = hi.dataset.src;
  const useHi = k > 2.1 && hi.dataset.ok;
  lo.style.transform = `translate(${-x0 * k}px,${-y0 * k}px) scale(${k / 2})`;
  if (useHi) hi.style.transform = `translate(${-x0 * k}px,${-y0 * k}px) scale(${k / 4})`;
  hi.hidden = !useHi;
}
function wApply() {
  if (!WS) return;
  const { r, k } = wPx();
  const vw = r.width / k,
    vh = r.height / k,
    cx = WV.x + WV.w / 2,
    cy = WV.y + WV.h / 2;
  WS.setAttribute('viewBox', `${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`);
  wImg(cx - vw / 2, cy - vh / 2, k);
  const s = 1 / k;
  for (const b of wBurgs) {
    b.g.setAttribute('transform', `translate(${b.x},${b.y}) scale(${s})`);
    if (b.lm) {
      b.tx.setAttribute('y', -(b.lh * k + 6));
      b.g.firstChild.setAttribute('r', Math.max(10, b.lh * k * 0.5));
      b.g.firstChild.setAttribute('cy', -b.lh * k * 0.5);
    }
  }
  for (const m of wMarks) m.g.setAttribute('transform', `translate(${m.x},${m.y}) scale(${s * 1.6})`);

  const z = (k * 1920) / r.width;
  WS.style.setProperty('--bfs', (1 + Math.min(0.6, Math.max(0, (z - 1.4) * 0.1))).toFixed(3));
  WS.classList.toggle('hide-towns', z < 3);
  WS.classList.toggle('hide-cities', z < 1.6);
  WS.classList.toggle('hide-caps', z < 1.4);
  WS.classList.toggle('hide-townicons', z < 1.8);
  WS.classList.toggle('hide-cityicons', z < 1.15);
  for (const st of wStates) {
    const fs = Math.max(14, Math.min(36, Math.sqrt(st.a) * 1.9)) * (z > 4 ? 0 : 1);
    st.e.setAttribute('y', st.y);
    st.e.setAttribute('font-size', fs * s);
    st.e.setAttribute('stroke-width', fs * s * 0.22);
    st.e.style.display = fs ? '' : 'none';
  }
  clearTimeout(window._wLT);
  window._wLT = setTimeout(wLabels, 140);
  const mi = Math.max(1, Math.round((120 / k) * MI_PX)),
    nice = [5, 10, 20, 25, 50, 100, 150, 200, 250, 300, 500, 750, 1000, 1500, 2000].reduce((a, b) =>
      Math.abs(b - mi) < Math.abs(a - mi) ? b : a,
    ),
    px = (nice / MI_PX) * k;
  $('w_scale').innerHTML = `<div class="sb" style="width:${px}px"></div><span>${nice} ${t('w_miles')}</span>`;
  wRender();
}
function wLabels() {
  if (!WS) return;
  const { k } = wPx(),
    s = 1 / k;
  {
    const kept = [];
    for (const st of [...wStates].sort((p, q) => q.a - p.a)) {
      if (st.e.style.display === 'none') continue;
      const pad = 1 * s,
        hit = bb =>
          kept.some(
            o =>
              bb.x - pad < o.x + o.width &&
              bb.x + bb.width + pad > o.x &&
              bb.y - pad < o.y + o.height &&
              bb.y + bb.height + pad > o.y,
          );
      let bb;
      try {
        bb = st.e.getBBox();
      } catch (e) {
        continue;
      }
      st.e.setAttribute('y', st.y);
      if (hit(bb)) {
        const f0 = +st.e.getAttribute('font-size');
        outer: for (const k2 of [1, 0.8, 0.65])
          for (const dy of [0, -1, 1, -1.8, 1.8]) {
            st.e.setAttribute('font-size', f0 * k2);
            st.e.setAttribute('stroke-width', f0 * k2 * 0.22);
            st.e.setAttribute('y', st.y + dy * f0 * k2);
            bb = st.e.getBBox();
            if (!hit(bb)) break outer;
          }
      }
      if (hit(bb)) {
        st.e.style.display = 'none';
        st.e.setAttribute('y', st.y);
      } else kept.push(bb);
    }
  }
}
function wFit() {
  WV = { x: 0, y: 0, w: 1920, h: 945 };
  wApply();
}
function wZoom(f, px, py) {
  const { r, k } = wPx(),
    mx = WV.x + WV.w / 2 + (px - r.width / 2) / k,
    my = WV.y + WV.h / 2 + (py - r.height / 2) / k,
    nw = Math.max(40, Math.min(1920 * 1.2, WV.w / f)),
    nh = (nw * WV.h) / WV.w,
    sc = nw / WV.w;
  const cx = mx - (mx - (WV.x + WV.w / 2)) * sc,
    cy = my - (my - (WV.y + WV.h / 2)) * sc;
  WV = { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
  wApplyRaf();
}
function wCenter(x, y, w) {
  const nw = w || Math.min(WV.w, 300),
    nh = (nw * 945) / 1920;
  WV = { x: x - nw / 2, y: y - nh / 2, w: nw, h: nh };
  wApply();
}
function wToMap(e) {
  const { r, k } = wPx();
  return [
    WV.x + WV.w / 2 + (e.clientX - r.left - r.width / 2) / k,
    WV.y + WV.h / 2 + (e.clientY - r.top - r.height / 2) / k,
  ];
}
function wNavigationHint() {
  const touch = matchMedia('(pointer: coarse)').matches;
  $('w_stage').title = touch ? '' : t('w_keyboard');
  return t(touch ? 'w_touch' : 'w_hover');
}
function wRender() {
  if (!wOv) return;
  if (!wMeas)
    $('w_info').textContent = WT === 'edit' ? (wNew ? t('w_click_new') : t('w_edit_hint')) : wNavigationHint();
  const { k } = wPx(),
    s = 1 / k;
  wOv.replaceChildren();
  const flag = (x, y, col, lab) => {
    const g = wEl('g', { transform: `translate(${x},${y}) scale(${s})` });
    g.append(
      wEl('path', { d: 'M0,0 L0,-26', stroke: '#2a211a', 'stroke-width': 2 }),
      wEl('path', { d: 'M0,-26 L16,-21 L0,-15Z', fill: col, stroke: '#f6efdc', 'stroke-width': 1 }),
      wEl('circle', { r: 3.5, fill: col, stroke: '#f6efdc', 'stroke-width': 1.2 }),
    );
    if (lab) {
      const tx = wEl('text', { x: 20, y: -17, 'font-size': 14, 'font-weight': 700 });
      tx.textContent = lab;
      g.append(tx);
    }
    wOv.append(g);
  };
  const badge = p => {
    const k = PIN[p.k] ? p.k : 'place',
      g = wEl('g', { transform: `translate(${p.x},${p.y}) scale(${s})`, class: 'wpin', 'data-pid': p.id || '' });
    g.append(
      wEl('path', { d: 'M0,0 L-5,-9 A10,10 0 1 1 5,-9Z', fill: PIN[k].c, stroke: '#f6efdc', 'stroke-width': 1.4 }),
    );
    const gl = wEl('g', {
      transform: 'translate(0,-16)',
      fill: '#f6efdc',
      stroke: '#f6efdc',
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    for (const d of PIN[k].d) {
      const f = d[0] === '~';
      gl.append(wEl('path', { d: f ? d.slice(1) : d, fill: f ? 'none' : '#f6efdc' }));
    }
    g.append(gl);
    const tx = wEl('text', { x: 13, y: -12, 'font-size': 14, 'font-weight': 700 });
    tx.textContent = p.l || t('w_pk')[k];
    g.append(tx);
    wOv.append(g);
  };
  WST.pins.forEach(badge);
  WST.party.forEach((g, i) => flag(g.x, g.y, W_GRP_COL[i % W_GRP_COL.length], wGrpName(g, i)));
  const sb = wSel && wBurgs.find(b => b.id === wSel);
  if (sb && WT === 'edit')
    wOv.append(
      wEl('circle', {
        cx: sb.x,
        cy: sb.y,
        r: 9 * s,
        fill: 'none',
        stroke: '#c0703a',
        'stroke-width': 2,
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  if (wMeas) {
    const a = wMeas.a,
      b = wMeas.b;
    wOv.append(
      wEl('path', {
        d: `M${a[0]},${a[1]}L${b[0]},${b[1]}`,
        stroke: '#b2523e',
        'stroke-width': 3,
        'stroke-dasharray': '8 6',
        'vector-effect': 'non-scaling-stroke',
        fill: 'none',
      }),
    );
    const mi = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * MI_PX);
    $('w_info').textContent = t('w_trip')(mi, Math.round(mi * 1.609), Math.max(1, Math.ceil(mi / 24)));
  }
  const L = $('w_pins');
  if (L.contains(document.activeElement)) return;
  L.innerHTML = WST.pins.length
    ? WST.pins
        .map(
          (p, i) =>
            `<li><select data-pk="${i}" aria-label="${esc(t('w_kind'))}">${Object.keys(PIN)
              .map(k => opt(k, t('w_pk')[k], k === (p.k || 'place')))
              .join(
                '',
              )}</select><input data-pl="${i}" value="${esc(p.l || '')}" placeholder="${esc(t('w_pk')[p.k || 'place'])}" aria-label="${esc(t('w_name'))} ${i + 1}">${p.mid ? `<button type="button" class="go" data-pmo="${esc(p.mid)}">${L2('Open', 'Ouvrir')}</button>` : ''}<button type="button" data-pc="${i}">${t('w_center')}</button><button type="button" data-pr="${i}" aria-label="${esc(t('w_rm'))}">×</button></li>`,
        )
        .join('')
    : `<li class="small">${t('w_nopins')}</li>`;
}
const PIN = {
  place: { c: '#2e5f96', d: ['M-2.5,0 A2.5,2.5 0 1 1 2.5,0 A2.5,2.5 0 1 1 -2.5,0'] },
  quest: {
    c: '#c0703a',
    d: ['M-1.2,-5 L1.2,-5 L.7,1.5 L-.7,1.5Z', 'M-1.2,3.2 A1.2,1.2 0 1 1 1.2,3.2 A1.2,1.2 0 1 1 -1.2,3.2'],
  },
  dungeon: { c: '#3a3128', d: ['M-4,-.5 A4,4 0 1 1 4,-.5 L2.6,1.5 L2.6,3.6 L-2.6,3.6 L-2.6,1.5Z'] },
  inn: { c: '#8a5a2b', d: ['M-3.5,-4 L2.5,-4 L2.5,4 L-3.5,4Z', '~M2.5,-2 Q5.5,-2 5.5,0.5 Q5.5,2.5 2.5,2.5'] },
  ruin: { c: '#6b6258', d: ['M-4,4.5 L4,4.5 L4,3 L-4,3Z', 'M-2.6,3 L-2.6,-3 L-1,-5 L.6,-3.5 L2.6,-4.5 L2.6,3Z'] },
  portal: { c: '#7b2a7a', d: ['~M-3,4 L-3,-1 Q0,-6.5 3,-1 L3,4'] },
  danger: { c: '#9c2f25', d: ['~M-4,4 L4,-4 M4,4 L-4,-4', '~M-4.5,-1.5 L-1.5,-4.5 M4.5,-1.5 L1.5,-4.5'] },
  camp: { c: '#3f6e45', d: ['M-5,4 L0,-4.5 L5,4Z'] },
  temple: {
    c: '#b08a2a',
    d: ['M-1,-5 L1,-5 L1,-2.5 L3.5,-2.5 L3.5,-.5 L1,-.5 L1,4.5 L-1,4.5 L-1,-.5 L-3.5,-.5 L-3.5,-2.5 L-1,-2.5Z'],
  },
  bmap: { c: '#7a5a1e', d: ['M-4.5,-3.5 L-1.5,-4.5 L1.5,-3.5 L4.5,-4.5 L4.5,3.5 L1.5,4.5 L-1.5,3.5 L-4.5,4.5Z'] },
};
let memPlace = null;
function memItem(m, world) {
  const open = CTX === 'mem:' + m.id ? ' · ' + L2('open', 'ouverte') : '';
  return `<li>${m.th && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(m.th) ? `<img src="${m.th}" alt="">` : ''}<div><b>${esc(m.n)}</b><div class="small">${new Date(m.d).toLocaleDateString(lang)} · ${m.st.N}×${m.st.N}${WST.pins.some(p => p.mid === m.id) ? ' · ' + L2('on the map', 'sur la carte') : ''}${open}</div><div class="row"><button type="button" class="go" data-mo="${esc(m.id)}">${L2('Open', 'Ouvrir')}</button><button type="button" data-mp="${esc(m.id)}"${world && memPlace === m.id ? ' aria-pressed="true"' : ''}>${L2('Place on the world', 'Placer sur le monde')}</button>${world || CTX === 'mem:' + m.id ? '' : `<button type="button" data-ml="${esc(m.id)}" title="${L2('Put a link to this map on the open map', 'Poser un lien vers cette carte sur la carte ouverte')}">${L2('Place on this map', 'Poser sur cette carte')}</button>`}<button type="button" data-mx="${esc(m.id)}" title="${L2('Download this map as a file', 'Télécharger cette carte dans un fichier')}">${L2('File', 'Fichier')}</button><button type="button" data-md="${esc(m.id)}" aria-label="${L2('Delete', 'Supprimer')}">×</button></div></div></li>`;
}
function renderMem() {
  const w = $('w_mem');
  if (w)
    w.innerHTML = memList().length
      ? memList()
          .map(m => memItem(m, true))
          .join('')
      : `<li class="small">${L2('No saved map yet. In the Scene, use “Save the map”.', 'Aucune carte enregistrée. Dans la Scène, utilise « Enregistrer la carte ».')}</li>`;
  const ml = $('mem_list');
  if (ml)
    ml.innerHTML = memList().length
      ? memList()
          .map(m => memItem(m, false))
          .join('')
      : `<li class="small">${L2('No saved map yet. Use “Save the map”.', 'Aucune carte enregistrée. Utilise « Enregistrer la carte ».')}</li>`;
  const hint = $('w_memhint');
  if (hint)
    hint.textContent = memPlace
      ? L2('Click on the world map to place it.', 'Clique sur la carte du monde pour la placer.')
      : '';
}
function memDropPic(id) {
  if (!id) return;
  const tac = () => {
    try {
      return JSON.parse(localStorage.getItem('luparis-tac') || 'null')?.img?.id === id;
    } catch (e) {
      return true;
    }
  };
  if (
    memList().some(x => x.st && x.st.img && x.st.img.id === id) ||
    Object.values(towns() || {}).some(o => o && o.img && o.img.id === id) ||
    (MIMG && MIMG.id === id) ||
    tac() ||
    hist.some(s => typeof s === 'string' && s.includes('"id":"' + id + '"'))
  )
    return;
  imgTx('readwrite', s => s.delete(id));
}
function memClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const ds = b.dataset;
  if (ds.mx) memExport(ds.mx);
  else if (ds.ml) memLinkArm(ds.ml);
  else if (ds.mo) {
    const d = $('mem_dialog');
    if (d && d.open) d.close();
    openMem(ds.mo);
  } else if (ds.mp) {
    const d = $('mem_dialog');
    if (d && d.contains(b)) {
      // from the Play tab: go to the world map, the next click there places the pin
      d.close();
      memPlace = ds.mp;
      location.hash = '#monde';
    } else memPlace = memPlace === ds.mp ? null : ds.mp;
    renderMem();
  } else if (ds.md) {
    if (b.dataset.armed) {
      const pic = (memList().find(x => x.id === ds.md) || {}).st?.img?.id;
      memSave(memList().filter(x => x.id !== ds.md));
      // a battle-map marker goes with its map; a place that had its map generated stays, without the link
      WST.pins = WST.pins.filter(p => p.mid !== ds.md || p.k !== 'bmap');
      for (const p of WST.pins) if (p.mid === ds.md) delete p.mid;
      try {
        const o = towns();
        delete o['mem:' + ds.md];
        localStorage.setItem('luparis-towns', JSON.stringify(o));
      } catch (x) {}
      wSave();
      wRender();
      renderMem();
      memDropPic(pic);
    } else {
      b.dataset.armed = '1';
      b.textContent = t('confirm');
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.armed;
          b.textContent = '×';
        }
      }, 3000);
    }
  }
}
$('w_mem').addEventListener('click', memClick);
$('mem_list').addEventListener('click', memClick);
function memLabels() {
  const s = (id, en, fr) => {
    const e = $(id);
    if (e) e.textContent = L2(en, fr);
  };
  s('mem_open', 'My maps', 'Mes cartes');
  s('mem_title', 'My maps', 'Mes cartes');
  s('mem_close', 'Close', 'Fermer');
  s('mem_import', 'Import a map file', 'Importer un fichier de carte');
  s('w_mem_import', 'Import a map file', 'Importer un fichier de carte');
}
$('mem_open').onclick = () => {
  renderMem();
  $('mem_dialog').showModal();
};
document.addEventListener('play-labels', memLabels);
memLabels();

let wP = new Map(),
  wDrag = null,
  wPinch = null;
const wst = $('w_stage');
wst.addEventListener(
  'wheel',
  e => {
    if (!WS) return;
    e.preventDefault();
    const r = wst.getBoundingClientRect();
    wZoom(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - r.left, e.clientY - r.top);
  },
  { passive: false },
);
wst.addEventListener('contextmenu', e => {
  if (e.button === 2) e.preventDefault();
});
wst.addEventListener('keydown', e => {
  if (!WS || e.target !== wst || e.ctrlKey || e.metaKey || e.altKey) return;
  const { r, k } = wPx();
  const steps = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };
  if (Object.hasOwn(steps, e.key)) {
    const [dx, dy] = steps[e.key];
    WV.x += dx / k;
    WV.y += dy / k;
    wPan();
  } else if (['+', '=', '-', '−'].includes(e.key)) {
    wZoom(e.key === '+' || e.key === '=' ? 1.4 : 1 / 1.4, r.width / 2, r.height / 2);
  } else if (e.key === 'Home') wFit();
  else if (e.key === 'Escape' && WT !== 'pan') wSelectTool('pan');
  else return;
  e.preventDefault();
});
wst.addEventListener('pointerdown', e => {
  if (!WS || (e.button !== 0 && !(e.pointerType === 'mouse' && e.button === 2))) return;
  wst.setPointerCapture(e.pointerId);
  wP.set(e.pointerId, [e.clientX, e.clientY]);
  if (wP.size === 2) {
    const [a, b] = [...wP.values()];
    wPinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) };
    wDrag = null;
    return;
  }
  const drag = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: WV.x, vy: WV.y, moved: false, t: e.target };
  // Right drag is navigation even while a placement or measurement tool is selected.
  if (e.button === 2) {
    wDrag = { ...drag, pan: true, navigationOnly: true };
    return;
  }
  const m = wToMap(e);
  if (WT === 'meas') {
    wMeas = { a: m, b: m };
    wDrag = { id: e.pointerId, meas: true };
    return;
  }
  const g = e.target.closest && e.target.closest('.bg');
  if (WT === 'edit' && g) {
    wSel = g.dataset.id;
    wDrag = { ...drag, burg: g.dataset.id };
    wEdit();
    wRender();
    return;
  }
  wDrag = { ...drag, pan: e.pointerType === 'touch' };
});
wst.addEventListener('pointermove', e => {
  if (!wP.has(e.pointerId)) return;
  wP.set(e.pointerId, [e.clientX, e.clientY]);
  if (wPinch && wP.size === 2) {
    const [a, b] = [...wP.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      r = wst.getBoundingClientRect();
    wZoom(d / wPinch.d, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    wPinch.d = d;
    return;
  }
  if (!wDrag || wDrag.id !== e.pointerId) return;
  if (wDrag.meas) {
    wMeas.b = wToMap(e);
    wRender();
    return;
  }
  if (wDrag.burg) {
    if (Math.abs(e.clientX - wDrag.x) + Math.abs(e.clientY - wDrag.y) > 4) wDrag.moved = true;
    if (wDrag.moved) {
      const b = wBurgs.find(x => x.id === wDrag.burg),
        m = wToMap(e);
      b.x = m[0];
      b.y = m[1];
      wApply();
    }
    return;
  }
  const { k } = wPx(),
    dx = e.clientX - wDrag.x,
    dy = e.clientY - wDrag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) wDrag.moved = true;
  if (wDrag.pan && wDrag.moved) {
    WV.x = wDrag.vx - dx / k;
    WV.y = wDrag.vy - dy / k;
    wPan();
  }
});
function wPut(id, patch) {
  if (id.startsWith('b')) {
    WST.ed[id] = { ...(WST.ed[id] || {}), ...patch };
  } else {
    const a = WST.add.find(x => x.id === id);
    if (a) {
      if (patch.del) WST.add = WST.add.filter(x => x.id !== id);
      else Object.assign(a, patch);
    }
  }
  wSave();
}
function wUp(e) {
  wP.delete(e.pointerId);
  if (wP.size < 2) wPinch = null;
  if (!wDrag || wDrag.id !== e.pointerId) return;
  const d = wDrag;
  wDrag = null;
  if (d.navigationOnly) return;
  if (d.burg) {
    if (d.moved) {
      const b = wBurgs.find(x => x.id === d.burg);
      wPut(d.burg, { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10 });
    }
    return;
  }
  if (d.meas || d.moved) return;
  const m = wToMap(e);
  if (WT === 'edit' && wNew) {
    const id = 'a' + Date.now().toString(36);
    WST.add.push({
      id,
      n: t('w_newname'),
      x: Math.round(m[0] * 10) / 10,
      y: Math.round(m[1] * 10) / 10,
      c: 'town',
      s: '',
    });
    wSave();
    wNew = false;
    wSel = id;
    wBuild();
    wEdit();
    const i = $('w_ename');
    if (i) {
      i.focus();
      i.select();
    }
    return;
  }
  if (WT === 'party') {
    wPlaceGroup(m[0], m[1]);
    return;
  }
  if (memPlace) {
    const mm = memList().find(x => x.id === memPlace);
    if (mm) {
      WST.pins = WST.pins.filter(p => p.mid !== mm.id || p.k !== 'bmap');
      WST.pins.push({ id: wPid(), x: m[0], y: m[1], l: mm.n.slice(0, 40), k: 'bmap', mid: mm.id });
      wSave();
      wRender();
    }
    memPlace = null;
    renderMem();
    return;
  }
  if (WT === 'pin') {
    WST.pins.push({ id: wPid(), x: m[0], y: m[1], l: '', k: 'place' });
    wSave();
    if (document.activeElement) document.activeElement.blur();
    wRender();
    const ins = $('w_pins').querySelectorAll('input');
    if (ins.length) ins[ins.length - 1].focus();
    return;
  }
  const pg = d.t && d.t.closest && d.t.closest('.wpin');
  if (pg) return wShowPin(pg.dataset.pid);
  const g = d.t && d.t.closest && d.t.closest('.bg,.mk');
  if (g) wShow(g, true);
}
wst.addEventListener('pointerup', wUp);
wst.addEventListener('pointercancel', e => {
  wP.delete(e.pointerId);
  if (wDrag?.id === e.pointerId) wDrag = null;
  if (wP.size < 2) wPinch = null;
});
function wShow(g, tryAtlas = false) {
  const S = $('w_sel');
  S.hidden = false;
  const b = wBurgs.find(x => x.g === g),
    m = wMarks.find(x => x.g === g);
  if (!b) {
    if (m) S.innerHTML = `<h3>${esc(m.n)}</h3><p class="small">${esc(m.note || '')}</p>`;
    return;
  }
  const L = WST.lore[b.id] || {},
    kind =
      b.lm === 'tree'
        ? t('w_lmtree')
        : b.lm === 'pyr'
          ? t('w_lmpyr')
          : b.lm === 'silver'
            ? L2('Silver-mining city', "Cité minière d'argent")
            : b.lm === 'cath'
              ? L2('Flying cathedral, chained to the ground', 'Cathédrale volante, enchaînée au sol')
              : t('w_k')[b.c] || '',
    pop = b.d && b.d.pop ? ` · ${t('w_pop')} ${(+b.d.pop).toLocaleString(lang)}` : '';
  S.innerHTML = `<h3>${esc(b.n)}</h3><p class="small">${esc(kind)}${b.s ? ' · ' + esc(b.s) : ''}${pop}</p>
 ${wLoreHTML(b.id, b.n)}
 ${studioTownFields(b)}
 <div class="row" style="margin-top:8px"><button type="button" class="go" data-town="${esc(b.id)}">${t('w_battle')}</button></div>
 ${atlasOpts().length ? `<button type="button" data-atlas-town="${esc(b.id)}">${L2('Town atlas', 'Atlas de la ville')}</button>` : ''}
 <p class="small w-gm">${t('w_citynote')}</p>`;
  wLoreImg(b.id);
  if (tryAtlas) atlasOpen(b);
}
// the sheet of a place (town or pin): description, a link, and an illustration kept in the image gallery
function wLoreHTML(id, name) {
  const L = WST.lore[id] || {},
    url = (L.u || '').trim(),
    safe = /^https:\/\//.test(url);
  return `<figure class="wfig" data-lid="${esc(id)}" hidden><img alt="${esc(name)}" data-wzoom="${esc(id)}"><figcaption class="row"><button type="button" class="go" data-wshow="${esc(id)}">${L2('Show to the players', 'Montrer aux joueurs')}</button><button type="button" class="studio-world-edit" data-wimgdel="${esc(id)}">${L2('Remove the picture', "Retirer l'illustration")}</button></figcaption></figure>
 <label class="imgadd wimgadd studio-world-edit"><input type="file" accept="image/*" data-wimg="${esc(id)}" data-wname="${esc(name)}" hidden><span>${L.img ? L2('Change the picture', "Changer l'illustration") : L2('Add a picture', 'Ajouter une illustration')}</span></label>
 <p class="studio-world-read">${esc(L.t || '')}</p>
 <label><span>${t('w_lore')}</span><textarea id="w_lore" rows="6" class="studio-world-edit" data-id="${esc(id)}" placeholder="${esc(t('w_lore_ph'))}">${esc(L.t || '')}</textarea></label>
 <label><span>${t('w_link')}</span><input id="w_link" class="studio-world-edit" data-id="${esc(id)}" value="${esc(url)}" placeholder="https://…"></label>
 ${safe ? `<div class="row"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${t('w_openlink')}</a></div>` : ''}`;
}
async function wLoreImg(id) {
  const L = WST.lore[id] || {},
    f = document.querySelector(`.wfig[data-lid="${CSS.escape(id)}"]`);
  if (!f || !L.img) return;
  const x = await imgTx('readonly', st => st.get(L.img));
  if (x && imgOk(x.d) && f.isConnected) {
    f.querySelector('img').src = x.d;
    f.hidden = false;
  }
}
function wShowPin(pid) {
  const p = WST.pins.find(x => x.id === pid);
  if (!p) return;
  const S = $('w_sel'),
    k = PIN[p.k] ? p.k : 'place',
    id = 'pin:' + p.id,
    name = p.l || t('w_pk')[k];
  S.hidden = false;
  S.innerHTML = `<h3>${esc(name)}</h3><p class="small">${esc(t('w_pk')[k])}</p>${wLoreHTML(id, name)}${p.mid ? `<div class="row" style="margin-top:8px"><button type="button" class="go" data-pmo="${esc(p.mid)}">${L2('Open the battle map', 'Ouvrir la carte de bataille')}</button></div>` : MP.role !== 'player' && k !== 'bmap' ? `<div class="row" style="margin-top:8px"><button type="button" data-pgen="${esc(p.id)}" title="${L2('Generate a battle map from this place: its kind and description are used', 'Générer une carte de bataille à partir de ce lieu : son type et sa description sont repris')}">${L2('Generate its battle map', 'Générer sa carte de bataille')}</button></div>` : ''}`;
  wLoreImg(id);
}
$('w_sel').addEventListener('change', async e => {
  const inp = e.target.closest('[data-wimg]');
  if (!inp || !inp.files || !inp.files[0]) return;
  const id = inp.dataset.wimg,
    f = inp.files[0];
  if (!/^image\//.test(f.type)) return;
  try {
    const d = await imgFit(f),
      iid = tid();
    await imgTx('readwrite', st =>
      st.put({ id: iid, k: 'lieu', n: (inp.dataset.wname || f.name).slice(0, 80), d, t: Date.now() }),
    );
    WST.lore[id] = { ...(WST.lore[id] || {}), img: iid };
    wSave();
    imgLoad();
    if (id.startsWith('pin:')) wShowPin(id.slice(4));
    else {
      const b = wBurgs.find(x => x.id === id);
      if (b) wShow(b.g);
    }
  } catch (x) {}
});
$('w_sel').addEventListener('click', async e => {
  const b = e.target.closest('[data-wshow],[data-wimgdel],[data-wzoom],[data-pmo],[data-pgen]');
  if (!b) return;
  if (b.dataset.pmo) return openMem(b.dataset.pmo);
  if (b.dataset.pgen) return mgFromPin(b.dataset.pgen);
  const id = b.dataset.wshow || b.dataset.wimgdel || b.dataset.wzoom,
    L = WST.lore[id] || {},
    x = L.img ? await imgTx('readonly', st => st.get(L.img)) : null;
  if (b.dataset.wzoom && x) imgZoom(x);
  else if (b.dataset.wshow && x) imgShow(x);
  else if (b.dataset.wimgdel) {
    // the picture stays in the gallery of the Play tab; only the link to this place goes
    delete WST.lore[id].img;
    wSave();
    const f = b.closest('.wfig');
    if (f) f.hidden = true;
  }
});
$('w_sel').addEventListener('input', e => {
  const id = e.target.dataset.id;
  if (!id) return;
  if (e.target.id === 'w_lore') {
    WST.lore[id] = { ...(WST.lore[id] || {}), t: e.target.value.slice(0, 4000) };
    wSave();
  } else if (e.target.id === 'w_link') {
    WST.lore[id] = { ...(WST.lore[id] || {}), u: e.target.value.slice(0, 500) };
    wSave();
  }
});
$('w_sel').addEventListener('click', e => {
  const bt = e.target.closest('[data-town]');
  if (!bt) return;
  const b = wBurgs.find(x => String(x.id) === bt.dataset.town);
  if (b) openTown(b.id, b.n, { ...(b.d || {}), c: b.c });
});
$('w_sel').addEventListener('change', e => {
  if (e.target.id === 'w_link') {
    const b = wBurgs.find(x => x.id === e.target.dataset.id);
    if (b) wShow(b.g);
  }
});
function wEdit() {
  const S = $('w_sel');
  if (WT !== 'edit') {
    return;
  }
  S.hidden = false;
  const b = wSel && wBurgs.find(x => x.id === wSel);
  let h = `<h3>${t('w_edit')}</h3><div class="row"><button type="button" class="go" id="w_newb">${t('w_new')}</button></div>`;
  if (b)
    h += `<label style="margin-top:10px"><span>${t('w_name')}</span><input id="w_ename" value="${esc(b.n)}" maxlength="40"></label>
 <label><span>${t('w_kind')}</span><select id="w_ekind">${['cap', 'city', 'town'].map(c => opt(c, t('w_k')[c], c === b.c)).join('')}</select></label>
 <div class="row" style="margin-top:8px"><button type="button" id="w_edel">${t('w_del')}</button>${b.id.startsWith('b') && WST.ed[b.id] ? `<button type="button" id="w_erev">${t('w_revert')}</button>` : ''}</div>`;
  if (Object.keys(WST.ed).length || WST.add.length)
    h += `<div class="row" style="margin-top:8px"><button type="button" id="w_eall">${t('w_resetall')}</button></div>`;
  S.innerHTML = h;
}
$('w_sel').addEventListener('input', e => {
  if (e.target.id === 'w_ename' && wSel) {
    const v = e.target.value.slice(0, 40);
    wPut(wSel, { n: v });
    const b = wBurgs.find(x => x.id === wSel);
    if (b) {
      b.n = v;
      b.g.querySelector('text').textContent = v;
    }
  }
});
$('w_sel').addEventListener('change', e => {
  if (e.target.id === 'w_ekind' && wSel) {
    wPut(wSel, { c: e.target.value });
    wBuild();
    wEdit();
  }
});
$('w_sel').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'w_newb') {
    wNew = true;
    wRender();
  } else if (b.id === 'w_edel' && wSel) {
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = t('confirm');
      return;
    }
    wPut(wSel, { del: true });
    wSel = null;
    wBuild();
    wEdit();
  } else if (b.id === 'w_erev' && wSel) {
    delete WST.ed[wSel];
    wSave();
    wBuild();
    wEdit();
  } else if (b.id === 'w_eall') {
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = t('confirm');
      return;
    }
    WST.ed = {};
    WST.add = [];
    wSel = null;
    wSave();
    wBuild();
    wEdit();
  }
});
function wSelectTool(mode) {
  if ((mode === 'edit' || mode === 'pin') && studioOwner() && !studioIsActive()) return;
  WT = mode;
  wMeas = null;
  wNew = false;
  for (const x of $('w_tools').querySelectorAll('button')) x.setAttribute('aria-pressed', x.dataset.w === WT);
  wst.classList.toggle('tool', WT !== 'pan' && WT !== 'edit');
  wGroupsBar();
  if (WT === 'edit') wEdit();
  else {
    wSel = null;
    $('w_sel').hidden = true;
  }
  wRender();
}
$('w_tools').addEventListener('click', e => {
  const b = e.target.closest('button[data-w]');
  if (b) wSelectTool(WT === b.dataset.w ? 'pan' : b.dataset.w);
});
// the « Place the party » tool: a click moves the selected group, or lays the new one
function wPlaceGroup(px, py) {
  let g = WST.party.find(x => x.id === wGrp);
  if (!g && wGrp !== 'new') g = WST.party[0];
  if (!g) {
    if (WST.party.length >= W_GRP_MAX) return;
    let n = WST.party.length + 1;
    while (WST.party.some(x => x.id === 'g' + n)) n++;
    g = { id: 'g' + n, n: '', x: 0, y: 0 };
    WST.party.push(g);
  }
  g.x = px;
  g.y = py;
  wGrp = g.id;
  wSave();
  wGroupsBar();
  wRender();
  mpPush();
}
// the GM's group bar, shown with the « Place the party » tool: pick the group a click moves, add, rename, remove
function wGroupsBar() {
  const B = $('w_groups');
  if (!B) return;
  B.hidden = WT !== 'party' || MP.role === 'player';
  if (B.hidden) return;
  if (wGrp !== 'new' && !WST.party.some(g => g.id === wGrp)) wGrp = WST.party[0] ? WST.party[0].id : '';
  const sel = WST.party.find(g => g.id === wGrp);
  B.innerHTML =
    WST.party
      .map(
        (g, i) =>
          `<button type="button" data-wg="${esc(g.id)}" aria-pressed="${g.id === wGrp}"><i class="wg-dot" style="background:${W_GRP_COL[i % W_GRP_COL.length]}"></i>${esc(wGrpName(g, i))}</button>`,
      )
      .join('') +
    (WST.party.length < W_GRP_MAX
      ? `<button type="button" data-wg="new" aria-pressed="${wGrp === 'new'}">${L2('+ Group', '+ Groupe')}</button>`
      : '') +
    (sel
      ? `<label><span class="vh">${L2('Group name', 'Nom du groupe')}</span><input id="w_gname" maxlength="30" size="14" value="${esc(sel.n)}" placeholder="${esc(wGrpName(sel, WST.party.indexOf(sel)))}"></label><button type="button" id="w_gdel" aria-label="${L2('Remove this group', 'Retirer ce groupe')}" title="${L2('Remove this group', 'Retirer ce groupe')}">×</button>`
      : '') +
    `<span class="small">${wGrp === 'new' ? L2('Click the map to place the new group.', 'Clique sur la carte pour poser le nouveau groupe.') : L2('Click the map to move this group.', 'Clique sur la carte pour déplacer ce groupe.')}</span>`;
}
$('w_groups').addEventListener('click', e => {
  const b = e.target.closest('[data-wg]');
  if (b) {
    wGrp = b.dataset.wg;
    wGroupsBar();
    return;
  }
  if (e.target.closest('#w_gdel')) {
    WST.party = WST.party.filter(g => g.id !== wGrp);
    wGrp = '';
    wSave();
    wRender();
    wGroupsBar();
    mpPush();
  }
});
$('w_groups').addEventListener('change', e => {
  if (e.target.id !== 'w_gname') return;
  const g = WST.party.find(x => x.id === wGrp);
  if (!g) return;
  g.n = e.target.value.trim().slice(0, 30);
  wSave();
  wRender();
  wGroupsBar();
  mpPush();
});
setTimeout(() => renderMem());
window.addEventListener('hashchange', () => {
  if (location.hash === '#monde') renderMem();
});
$('w_pins').addEventListener('input', e => {
  const i = e.target.dataset.pl;
  if (i == null) return;
  WST.pins[+i].l = e.target.value.slice(0, 40);
  wSave();
  wRender();
});
$('w_pins').addEventListener('change', e => {
  const i = e.target.dataset.pk;
  if (i == null) return;
  WST.pins[+i].k = e.target.value;
  wSave();
  e.target.blur();
  wRender();
});
$('w_pins').addEventListener('focusout', () =>
  setTimeout(() => {
    if (!$('w_pins').contains(document.activeElement)) wRender();
  }, 0),
);
$('w_pins').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.pmo) {
    openMem(b.dataset.pmo);
    return;
  }
  if (b.dataset.pc != null) {
    const p = WST.pins[+b.dataset.pc];
    wCenter(p.x, p.y, 260);
  } else if (b.dataset.pr != null) {
    WST.pins.splice(+b.dataset.pr, 1);
    wSave();
    wRender();
  }
});
function wFind() {
  const q = $('w_q').value.trim().toLowerCase(),
    R = $('w_res');
  if (!q || !WS) {
    R.innerHTML = '';
    return;
  }
  const hits = [
    ...wStates.filter(x => x.n.toLowerCase().includes(q)).map(x => ({ k: 's', x })),
    ...wBurgs.filter(x => x.n.toLowerCase().includes(q)).map(x => ({ k: 'b', x })),
    ...wMarks.filter(x => x.n.toLowerCase().includes(q)).map(x => ({ k: 'm', x })),
  ].slice(0, 10);
  R.innerHTML =
    hits
      .map(
        (h, i) =>
          `<button type="button" data-wi="${i}"><span>${esc(h.x.n)}</span><small>${h.k === 's' ? esc(t('w_state')) : h.k === 'b' ? esc(h.x.s || '') : ''}</small></button>`,
      )
      .join('') || `<p class="small">${t('pl_none')}</p>`;
  R._hits = hits;
}
$('w_q').addEventListener('input', wFind);
$('w_q').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const b = $('w_res').querySelector('button');
    if (b) b.click();
  }
});
$('w_res').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const h = $('w_res')._hits[+b.dataset.wi];
  if (!h) return;
  wCenter(h.x.x, h.x.y, h.k === 's' ? 500 : 200);
  if (h.k !== 's') {
    if (WT === 'edit' && h.k === 'b') {
      wSel = h.x.id;
      wEdit();
      wRender();
    } else wShow(h.x.g);
  }
});
new ResizeObserver(() => {
  if (WS && !$('v-monde').hidden) wApply();
}).observe(wst);
