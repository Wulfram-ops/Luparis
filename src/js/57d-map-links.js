// ---- WEB-018: saved maps placed on other saved maps (a shop in a town, ruins in a region). The link is a marker
// (MARKS) carrying `mid`, the id of a saved map: GM only (players never get `mid`, see mpView), hidden from players
// when it is laid. Opening a linked map remembers where it came from, so the context bar can go back up.
var MEMUP = []; // [{ ctx, n }] the maps opened on the way down, last one on top
let memLinkPlace = null;
function memLinkMsg(txt) {
  const e = $('save_msg');
  if (!e) return;
  e.textContent = txt;
  clearTimeout(memLinkMsg.t);
  memLinkMsg.t = setTimeout(() => (e.textContent = ''), 5000);
}
function memLinkArm(id) {
  if (MP.role === 'player') return;
  const m = memList().find(x => x.id === id);
  if (!m) return;
  if (CTX === 'mem:' + id) return;
  const d = $('mem_dialog');
  if (d && d.open) d.close();
  memLinkPlace = id;
  memLinkMsg(
    L2(
      'Click on the map where “' + m.n + '” should be (Esc cancels).',
      'Clique sur la carte là où doit être « ' + m.n + ' » (Échap annule).',
    ),
  );
}
// the GM's click on the board lays the link, before any tool sees the click
cv.addEventListener(
  'pointerdown',
  e => {
    if (!memLinkPlace || e.button !== 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const [mx, my] = pos(e),
      c = pick(mx, my),
      m = memList().find(x => x.id === memLinkPlace);
    memLinkPlace = null;
    if (!c || !m) {
      memLinkMsg('');
      return;
    }
    snap();
    const old = MARKS.find(k => k.x === c.x && k.y === c.y);
    if (old) {
      old.mid = m.id;
      old.l = m.n.slice(0, 200);
    } else MARKS.push({ id: tid(), x: c.x, y: c.y, l: m.n.slice(0, 200), mid: m.id, hid: 1 });
    save();
    draw();
    if (typeof renderMarks === 'function') renderMarks();
    memLinkMsg(
      L2(
        'Link laid (hidden from players). Double-click it to open the map.',
        'Lien posé (caché aux joueurs). Double-clique dessus pour ouvrir la carte.',
      ),
    );
  },
  true,
);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && memLinkPlace) {
    memLinkPlace = null;
    memLinkMsg('');
  }
});
function memOpenLink(mk) {
  if (!mk || !mk.mid || MP.role === 'player') return;
  const m = memList().find(x => x.id === mk.mid);
  if (!m) {
    memLinkMsg(L2('This map is no longer in My maps.', "Cette carte n'est plus dans Mes cartes."));
    return;
  }
  if (CTX === 'mem:' + m.id) return;
  MEMUP.push({ ctx: CTX, n: CTXN });
  if (MEMUP.length > 20) MEMUP.shift();
  memNav = true;
  openMem(m.id);
}
// double-click on a linked marker (no token on it) opens its map
cv.addEventListener('dblclick', e => {
  if (MP.role === 'player') return;
  const [mx, my] = pos(e),
    c = pick(mx, my);
  if (!c || tokAt(c) >= 0) return;
  const mk = MARKS.find(k => k.x === c.x && k.y === c.y && k.mid);
  if (mk) memOpenLink(mk);
});
function memGoUp() {
  const u = MEMUP.pop();
  if (!u) return;
  if (!u.ctx) return leaveTown();
  memNav = true;
  if (u.ctx.startsWith('mem:')) openMem(u.ctx.slice(4));
  else if (u.ctx.startsWith('town:')) openTown(u.ctx.slice(5), u.n, null);
  memNav = false;
}
const _memCtxBar = ctxBar;
ctxBar = () => {
  _memCtxBar();
  const el = $('ctxbar'),
    u = MEMUP[MEMUP.length - 1];
  if (!el || el.hidden || !u) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.id = 'ctx_up';
  b.textContent = '← ' + (u.n || L2('Free table', 'Table libre'));
  b.title = L2('Back to the map this one was opened from', 'Revenir à la carte d’où celle-ci a été ouverte');
  el.querySelector('b').after(b);
};
$('ctxbar').addEventListener('click', e => {
  if (e.target.id === 'ctx_up') memGoUp();
});
const _memLeave = leaveTown;
leaveTown = () => {
  MEMUP.length = 0;
  _memLeave();
};
// any other way of opening a map (My maps, the world map) starts a new path
let memNav = false;
const _memOpen = openMem,
  _memTown = openTown;
openMem = id => {
  if (!memNav) MEMUP.length = 0;
  memNav = false;
  _memOpen(id);
};
openTown = (id, name, d) => {
  if (!memNav) MEMUP.length = 0;
  memNav = false;
  _memTown(id, name, d);
};
window.lupOpenTown = openTown;
