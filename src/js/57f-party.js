// ---- Scene view: « The party » (GM only, brainstorm of 5 December, Combat preset priority 2).
// One line per hero at the table: boxes left, thresholds, Evasion, Stamina, Mana and conditions, read from the
// GM's copy of each sheet (players send their sheet to the host). Seeing, not managing: a click selects the hero's
// token on the map, nothing here changes a sheet. Heroes = characters claimed by connected players, plus the
// characters that have a token on the open map. Players and spectators never get this panel.
function tableHeroes() {
  if (MP.role === 'player') return [];
  const ids = [];
  const add = id => {
    if (id && !ids.includes(id)) ids.push(id);
  };
  if (MP.role === 'host') for (const c of MP.conns) if (c.prole === 'player' && (c.open || MP.local)) add(c.me);
  for (const k of tokens) if (k.t === 'pj') add(k.cid);
  return ids.map(id => CH.list.find(c => c.id === id)).filter(Boolean);
}
// the numbers shown for one hero: current / maximum, never below 0
function partyStats(c) {
  const d = derived(c),
    u = c.used || {},
    left = (max, used) => Math.max(0, max - (+used || 0));
  return {
    d,
    hp: left(d.hp, u.hp),
    st: left(d.st, u.st),
    mana: left(d.mana, u.mana),
    cond: typeof condLine === 'function' ? condLine(c) : '',
  };
}
function renderParty() {
  const L = $('pa_list');
  if (!L) return;
  if (MP.role === 'player') {
    L.innerHTML = '';
    return;
  }
  const heroes = tableHeroes();
  if (!heroes.length) {
    L.innerHTML = `<li class="mos-empty">${L2('No hero at the table yet: players join the game, or place a character’s token.', 'Aucun héros à la table : les joueurs rejoignent la partie, ou pose le pion d’un personnage.')}</li>`;
    return;
  }
  const turn = INI && INI.o && INI.o[INI.cur] ? tokens.find(k => k.id === INI.o[INI.cur].id) : null;
  const res = (lab, v, max) =>
    max > 0 ? `<span class="pa-r${v === 0 ? ' pa-out' : ''}">${lab} <b>${v}</b>/${max}</span>` : '';
  L.innerHTML = heroes
    .map(c => {
      const s = partyStats(c),
        tok = tokens.find(k => k.t === 'pj' && k.cid === c.id),
        pct = s.d.hp ? Math.round((100 * s.hp) / s.d.hp) : 0,
        cur = turn && turn.cid === c.id;
      return `<li${cur ? ' class="cur"' : ''}><button type="button" class="mo pa" data-pa="${esc(c.id)}"${tok ? '' : ' aria-disabled="true"'}${tok && selTok === tok.id ? ' aria-pressed="true"' : ''} title="${tok ? L2('Select this hero’s token', 'Sélectionner le pion de ce héros') : L2('No token on this map', 'Pas de pion sur cette carte')}"><span class="pa-top"><span class="mo-nm">${esc(c.name || '?')}</span><span class="small">${L2('Lvl', 'Niv.')} ${s.d.L}</span><span class="mo-hp" title="${L2('Boxes', 'Cases')} ${s.hp}/${s.d.hp}"><i style="width:${pct}%"></i></span><span class="pa-hp">${s.hp}/${s.d.hp}${s.hp === 0 ? ' · ' + L2('down', 'à terre') : ''}</span></span><span class="pa-line"><span class="pa-r">${L2('Evasion', 'Esquive')} <b>${s.d.eva}</b></span><span class="pa-r">${L2('Thresholds', 'Seuils')} <b>${s.d.minor}</b>/<b>${s.d.major}</b></span>${res(L2('Stamina', 'Souffle'), s.st, s.d.st)}${res('Mana', s.mana, s.d.mana)}</span>${s.cond ? `<span class="pa-cond">${esc(s.cond)}</span>` : ''}</button></li>`;
    })
    .join('');
}
// redraw after anything that can change a hero: sheets (saveC, players' updates), the turn order, connections
let partyQ = 0;
function partySoon() {
  if (partyQ) return;
  partyQ = 1;
  queueMicrotask(() => {
    partyQ = 0;
    renderParty();
  });
}
{
  const _ini = renderIni;
  renderIni = function () {
    const r = _ini.apply(this, arguments);
    partySoon();
    return r;
  };
  const _sc = saveC;
  saveC = function () {
    const r = _sc.apply(this, arguments);
    partySoon();
    return r;
  };
  const _mr = mpRender;
  mpRender = function () {
    const r = _mr.apply(this, arguments);
    partySoon();
    return r;
  };
  const _tk = renderTok;
  renderTok = function () {
    const r = _tk.apply(this, arguments);
    partySoon();
    return r;
  };
  document.addEventListener('play-labels', partySoon);
  $('pa_list').addEventListener('click', e => {
    const b = e.target.closest('button.pa[data-pa]');
    if (!b) return;
    const k = tokens.find(x => x.t === 'pj' && x.cid === b.dataset.pa);
    if (!k) return;
    uiSet({ selTok: k.id });
    renderTok();
    draw();
  });
}
