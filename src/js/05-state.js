const cv = document.getElementById('cv');
let ctx = cv.getContext('2d');
const stage = document.getElementById('stage'),
  info = document.getElementById('info');
const B = {
  gen: {
    n: ['Generic', 'Générique'],
    g: ['#a9b28f', '#a2ab88'],
    top: ['#b9b4a8', '#9a958a', '#7d786f'],
    side: ['#b9b4a8', '#9a958a', '#7d786f'],
    pit: 'chasm',
    sp: { c: ['#8d9775', '#b7bf9c'], k: 'tuft', d: 0.5 },
    deco: [0, 0, 'rock'],
    bg: ['#f3f4ec', '#d7dccb'],
    L: {
      1: ['Low wall', 'Muret'],
      2: ['Boulder', 'Rocher'],
      3: ['Wall', 'Mur'],
      m1: ['Ditch', 'Fossé'],
      m2: ['Chasm', 'Gouffre'],
    },
    gen: { walls: 1, scatter: 0.02, pits: 1 },
  },
  prairie: {
    n: ['Plains', 'Prairie'],
    g: ['#93c26a', '#8bbb62'],
    top: ['#9a7b4f', '#8a8f86', '#6f9f55'],
    side: ['#7a5f3b', '#7b7f77', '#7a6a4f'],
    pit: 'water',
    sp: { c: ['#f4e36b', '#ffffff', '#e78bb0', '#74a84e'], k: 'flower', d: 0.55 },
    deco: ['hay', 'rock', 'bush'],
    bg: ['#eef8e2', '#c6e3a8'],
    L: {
      1: ['Hay bale', 'Botte de foin'],
      2: ['Boulder', 'Rocher'],
      3: ['Thick hedge', 'Haie épaisse'],
      m1: ['Pond', 'Mare'],
      m2: ['Deep pond', 'Étang profond'],
    },
    gen: { walls: 0.6, scatter: 0.05, pits: 1, water: true },
  },
  foret: {
    n: ['Forest', 'Forêt'],
    g: ['#5f8a4a', '#588343'],
    top: ['#4f7a3c', '#4a6f37', '#3f6531'],
    side: ['#5b4630', '#54412c', '#4c3a27'],
    pit: 'water',
    sp: { c: ['#3f6531', '#7b5a3a', '#a7c36b'], k: 'leaf', d: 0.6 },
    deco: ['bush', 'tree', 'pine'],
    bg: ['#e3eedb', '#9fbd8c'],
    L: {
      1: ['Bushes', 'Buissons'],
      2: ['Thicket', 'Bosquet'],
      3: ['Tall trees', 'Grands arbres'],
      m1: ['Stream', 'Ruisseau'],
      m2: ['Ravine', 'Ravin'],
    },
    gen: { walls: 0.3, scatter: 0.16, pits: 0, river: true },
  },
  montagne: {
    n: ['Mountain', 'Montagne'],
    g: ['#9aa08f', '#939986'],
    top: ['#8c8a84', '#77756f', '#eef1f4'],
    side: ['#7c7a74', '#66645e', '#57554f'],
    pit: 'chasm',
    sp: { c: ['#6f706a', '#b9bbb2', '#7d8a5f'], k: 'pebble', d: 0.6 },
    deco: ['rock', 'rock', 0],
    bg: ['#eef1f3', '#b9c0c6'],
    L: {
      1: ['Scree', 'Éboulis'],
      2: ['Boulder', 'Rocher'],
      3: ['Snowy peak', 'Pic enneigé'],
      m1: ['Crevasse', 'Crevasse'],
      m2: ['Sheer drop', 'Précipice'],
    },
    gen: { walls: 1.6, scatter: 0.05, pits: 1.4, ridge: true },
  },
  volcan: {
    n: ['Volcano', 'Volcan'],
    g: ['#3b3533', '#35302e'],
    top: ['#4a3f3a', '#3a302c', '#2b2321'],
    side: ['#2e2624', '#251e1c', '#1c1615'],
    pit: 'lava',
    sp: { c: ['#ff7a2a', '#5a514c', '#ffb15a'], k: 'ember', d: 0.35 },
    deco: ['rock', 'dead', 'rock'],
    bg: ['#3a2622', '#120c0b'],
    L: {
      1: ['Slag', 'Scories'],
      2: ['Basalt block', 'Bloc de basalte'],
      3: ['Cooled flow', 'Coulée figée'],
      m1: ['Surface lava', 'Lave affleurante'],
      m2: ['Lava lake', 'Lac de lave'],
    },
    gen: { walls: 1, scatter: 0.05, pits: 1.8 },
  },
  desert: {
    n: ['Desert', 'Désert'],
    g: ['#e3c68c', '#dcbf84'],
    top: ['#d8b779', '#c99e62', '#b9824f'],
    side: ['#c9a56a', '#b08453', '#9a6d43'],
    pit: 'sand',
    sp: { c: ['#c9a66b', '#f2dca6', '#b79058'], k: 'ripple', d: 0.5 },
    deco: [0, 'cactus', 'rock'],
    bg: ['#fbf1dc', '#e8cf9c'],
    L: {
      1: ['Dune', 'Dune'],
      2: ['Sandstone rock', 'Rocher de grès'],
      3: ['Cliff', 'Falaise'],
      m1: ['Quicksand', 'Sable mouvant'],
      m2: ['Sand sinkhole', 'Gouffre de sable'],
    },
    gen: { walls: 0.7, scatter: 0.06, pits: 0.8 },
  },
  neige: {
    n: ['Snow', 'Neige'],
    g: ['#eef3f7', '#e7eef3'],
    top: ['#dfe8ee', '#c9d6df', '#f7fafc'],
    side: ['#b7c7d3', '#9fb2c0', '#8aa0b0'],
    pit: 'ice',
    sp: { c: ['#c9d6df', '#ffffff', '#9fb2c0'], k: 'pebble', d: 0.3 },
    deco: ['bush', 'pinesnow', 'rock'],
    bg: ['#f7fafc', '#c9d8e3'],
    L: {
      1: ['Snowdrift', 'Congère'],
      2: ['Fir trees', 'Sapins'],
      3: ['Ice block', 'Bloc de glace'],
      m1: ['Thin ice', 'Glace fine'],
      m2: ['Icy water', 'Eau glacée'],
    },
    gen: { walls: 0.6, scatter: 0.1, pits: 1 },
  },
  marais: {
    n: ['Swamp', 'Marais'],
    g: ['#6f7d4f', '#687648'],
    top: ['#5d6b3f', '#4f5d36', '#465230'],
    side: ['#4a4430', '#3f3a29', '#353123'],
    pit: 'swamp',
    sp: { c: ['#8fa05e', '#4f5d36', '#a7b46d'], k: 'tuft', d: 0.6 },
    deco: ['reed', 'dead', 'tree'],
    bg: ['#e5e8d6', '#9aa37a'],
    L: {
      1: ['Reeds', 'Roseaux'],
      2: ['Stump', 'Souche'],
      3: ['Willow', 'Saule'],
      m1: ['Mud', 'Vase'],
      m2: ['Stagnant water', 'Eau stagnante'],
    },
    gen: { walls: 0.2, scatter: 0.12, pits: 2.4 },
  },
  donjon: {
    n: ['Dungeon', 'Donjon'],
    g: ['#8b8680', '#837e78'],
    top: ['#77726b', '#6a655f', '#5d5953'],
    side: ['#6a655f', '#5b5751', '#4d4944'],
    pit: 'chasm',
    sp: { c: ['#6f6a64', '#9a958e'], k: 'crack', d: 0.35 },
    deco: ['crate', 'pillar', 0],
    bg: ['#3a3633', '#1b1918'],
    brick: true,
    L: {
      1: ['Crates', 'Caisses'],
      2: ['Pillar', 'Pilier'],
      3: ['Stone wall', 'Mur de pierre'],
      m1: ['Pit', 'Fosse'],
      m2: ['Abyss', 'Abîme'],
    },
    gen: { rooms: true, pits: 0.6 },
  },
};
const ORDER = ['gen', 'prairie', 'foret', 'montagne', 'volcan', 'desert', 'neige', 'marais', 'donjon'];
let placing = null,
  meas = null,
  selTok = null;
const CAM = { z: 1, px: 0, py: 0 };
const MAX_ELEVATION = 3;
let N = 16,
  H = [],
  F = [],
  scene = 'forest_road',
  MARKS = [],
  OBJS = [],
  TPLS = [],
  TPLA = null,
  HOLD = new Map(), // WEB-005: tokens being dragged by someone (57g-hold.js)
  INK = [], // WEB-008: shared annotations (57h-ink.js)
  inkLive = null,
  CURS = new Map(), // WEB-005: the others' cursors (57i-cursors.js)
  ENV = {},
  CTX = null,
  CTXN = '',
  selMark = null,
  tokens = [],
  rot = 0,
  tool = 'move',
  hist = [],
  drag = null,
  painting = null,
  hover = null,
  lastPainted = '',
  bio = 'gen',
  MIMG = null, // imported battle map picture { id, c, r, g } (57b-battlemap-import.js)
  FOG = null, // fog of war: null, or N×N of 0/1 (1 = hidden from players), 57d-fog.js
  FOGPV = false, // the GM looks at the map as the players see it (57d-fog.js)
  FOGC = null, // the fog mask, one pixel per square (57d-fog.js)
  t0 = performance.now();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function blank(n) {
  return Array.from({ length: n }, () => Array(n).fill(0));
}
let INI = { o: [], cur: 0, round: 0 };
function encG(G, neg) {
  return G.map(r => r.map(v => String.fromCharCode(neg ? 99 + v : 48 + v)).join(''));
}
function decG(G, neg) {
  return G.map(r => (typeof r === 'string' ? [...r].map(c => c.charCodeAt(0) - (neg ? 99 : 48)) : r));
}
function towns() {
  if (saveT) saveNow();
  try {
    return lsGet('luparis-towns', null) || {};
  } catch (e) {
    return {};
  }
}
function save() {
  if (MP.role === 'player') {
    if (typeof mpPlayerSave === 'function') mpPlayerSave();
    if (typeof renderIni === 'function') renderIni();
    if (typeof renderMarks === 'function') renderMarks();
    return;
  }
  if (MP.role === 'host' && typeof mpPush === 'function') mpPush();
  if (saveT && saveCtx !== CTX) saveNow();
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 250);
  saveCtx = CTX;
  saveCtxN = CTXN;
  panelsSoon();
}
let saveT = 0,
  saveCtx = null,
  saveCtxN = '',
  panQ = false;
// writing the whole map to storage is the costly part: done once the gesture settles, and flushed when the page is left
function saveNow() {
  clearTimeout(saveT);
  saveT = 0;
  if (MP.role === 'player') return;
  const st = {
    v: 2,
    grid: 'square',
    N,
    H: encG(H, 1),
    F: encG(F, 0),
    scene,
    tokens,
    rot,
    bio,
    ini: INI,
    marks: MARKS,
    env: ENV,
    objs: OBJS,
    tpls: TPLS,
    img: MIMG,
    fog: fogEnc(),
  };
  try {
    if (saveCtx) {
      const o = towns();
      o[saveCtx] = { ...st, name: saveCtxN };
      localStorage.setItem('luparis-towns', JSON.stringify(o));
    } else localStorage.setItem('luparis-tac', JSON.stringify(st));
    localStorage.setItem('luparis-ctx', JSON.stringify(saveCtx ? { id: saveCtx, n: saveCtxN } : null));
  } catch (e) {}
}
function panelsSoon() {
  if (panQ) return;
  panQ = true;
  requestAnimationFrame(() => {
    panQ = false;
    if (typeof renderIni === 'function') renderIni();
    if (typeof renderMarks === 'function') renderMarks();
  });
}
addEventListener('pagehide', () => {
  if (saveT) saveNow();
  if (saveCT) saveCNow();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (saveT) saveNow();
    if (saveCT) saveCNow();
  }
});
// a board of N×N cells (N up to 128: the slider sizes, and a battle map fitted to an imported picture)
function stateGrid(G, n) {
  return (
    Array.isArray(G) && G.length === n && G.every(r => (typeof r === 'string' || Array.isArray(r)) && r.length === n)
  );
}
// a map state that can be applied: checked without changing anything
function stateOk(d) {
  const n = d && d.N;
  return Number.isInteger(n) && n >= 1 && n <= 128 && stateGrid(d.H, n);
}
function applyState(d) {
  // a broken map (saved, imported or received) is refused whole, before anything is replaced.
  if (!stateOk(d)) return false;
  const n = d.N,
    grid = G => stateGrid(G, n);
  N = n;
  H = decG(d.H, 1);
  F = grid(d.F) ? decG(d.F, 0) : blank(n);
  if (d.scene) scene = d.scene;
  tokens = Array.isArray(d.tokens) ? d.tokens.filter(k => k && typeof k === 'object') : [];
  // Maps from the short-lived hex renderer use the same array indices.
  // Only the camera bearing needs conversion; preserve every cell and entity.
  const hex = d.grid === 'hex' || d.grid === 'hex-offset';
  const bearing = Math.round(Number(d.rot) || 0);
  rot = ((Math.round(hex ? (bearing * 2) / 3 : bearing) % 4) + 4) % 4;
  bio = B[d.bio] ? d.bio : 'gen';
  MIMG = mimgValid(d.img);
  FOG = fogDec(d.fog, n);
  INI = d.ini && Array.isArray(d.ini.o) ? d.ini : { o: [], cur: 0, round: 0 };
  MARKS = Array.isArray(d.marks) ? d.marks : [];
  ENV = d.env && typeof d.env === 'object' ? d.env : {};
  OBJS = Array.isArray(d.objs) ? d.objs.filter(o => o && OBJT[o.k]) : [];
  TPLS = Array.isArray(d.tpls)
    ? d.tpls.map(t => {
        if (!hex || !t || !Number.isFinite(t.a)) return t;
        // Hex aiming used a 60-degree axial basis. Convert back to square axes.
        const dy = (2 * Math.sin(t.a)) / Math.sqrt(3),
          dx = Math.cos(t.a) - dy / 2;
        return { ...t, a: Math.atan2(dy, dx) };
      })
    : [];
  return true;
}
function load() {
  try {
    const c = lsGet('luparis-ctx', null);
    if (c && c.id) {
      const o = towns()[c.id];
      if (o && applyState(o)) {
        CTX = c.id;
        CTXN = c.n || o.name || '';
        return true;
      }
    }
  } catch (e) {}
  try {
    return applyState(lsGet('luparis-tac', null));
  } catch (e) {}
  return false;
}
function tid() {
  return 't' + Math.random().toString(36).slice(2, 9);
}
function snap() {
  hist.push(JSON.stringify({ H, F, tokens, marks: MARKS, env: ENV, objs: OBJS, tpls: TPLS, fog: FOG }));
  if (hist.length > 60) hist.shift();
}
const SIZES = [8, 16, 24, 32, 64, 128];
function sizeIdx(n) {
  let i = SIZES.findIndex(s => s >= n);
  return i < 0 ? SIZES.length - 1 : i;
}
function showSize() {
  document.getElementById('size').value = sizeIdx(N);
  document.getElementById('sv').textContent = N + '×' + N;
}
function resizeTo(n) {
  const nh = blank(n),
    nf = blank(n);
  for (let x = 0; x < Math.min(n, N); x++)
    for (let y = 0; y < Math.min(n, N); y++) {
      nh[x][y] = H[x][y];
      nf[x][y] = F[x][y];
    }
  if (fogOn()) {
    const g = blank(n);
    for (let x = 0; x < Math.min(n, N); x++) for (let y = 0; y < Math.min(n, N); y++) g[x][y] = FOG[x][y];
    FOG = g;
  }
  N = n;
  H = nh;
  F = nf;
  CAM.z = 1;
  CAM.px = 0;
  CAM.py = 0;
  tokens = tokens.filter(k => k.x < n && k.y < n);
  MARKS = MARKS.filter(m => m.x < n && m.y < n);
  OBJS = OBJS.filter(o => o.x < n && o.y < n);
  TPLS = TPLS.filter(o => o.x < n && o.y < n);
  for (const key of Object.keys(ENV)) {
    const [a, b] = key.split(',').map(Number);
    if (a >= n || b >= n) delete ENV[key];
  }
}
if (!load()) {
  H = blank(N);
  F = blank(N);
} else if (!SIZES.includes(N) && !MIMG) resizeTo(SIZES[sizeIdx(N)]);
