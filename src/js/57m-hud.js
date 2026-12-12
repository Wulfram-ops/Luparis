// ---- Player HUD on the scene (WEB-026, Fred 12 December 2026, brief and mock-up of Ulf): the actions a player
// uses most, at one click over the battle map, so that the full sheet on a second screen becomes optional.
// The battle map stays in the middle. Modules float over it, apart from one another. Nothing is copied: every
// number is read from the character's sheet (`derived`, `c.used`, `invOf`) and every button is one of the sheet's
// own buttons, played by `handClick` (40-table.js), so the rules, the rolls and the multiplayer sync are the sheet's.
// Fred, 12 December, after a first look: « on garde l'idée »; every module can be hidden (players who prefer their
// separate sheet); an edit mode like World of Warcraft's to rearrange it (move anything, size, hide, reset, a click
// never plays an action meanwhile); the map fits the screen (and « Enlarge » gives it the whole screen); the action
// bar is customisable (its shortcuts are the character's favourites, `luparis-favs`, shared with the Favourites card).
// All the layout is this browser's only: positions `luparis-hud-v1` (fractions of the map), sizes `luparis-hud-size`,
// hidden modules `luparis-hud-hide`, never sent to anyone.
// Who sees it: a player in a game, on the Scenes view, with their character; the GM only while a hero's token is
// selected (never the list's character), never a spectator nor the table display. « HUD on the scene » in
// Options turns it off (`luparis-hud-off`).
Object.assign(T.en, {
  hud_opt: 'HUD on the scene',
  hud_on: 'Shown',
  hud_off: 'Hidden',
});
Object.assign(T.fr, {
  hud_opt: 'HUD sur la scène',
  hud_on: 'Affiché',
  hud_off: 'Masqué',
});
var HUD_KEY = 'luparis-hud-v1',
  HUD_SIZE_KEY = 'luparis-hud-size',
  HUD_HIDE_KEY = 'luparis-hud-hide',
  HUD_OFF_KEY = 'luparis-hud-off',
  // open panels (Matrix, Bags), the edit mode, the enlarged map; the module being moved: a render never breaks a move
  HUDO = { pf: false, bags: false, edit: false, big: false },
  hudDrag = null;
// the movable modules and where they sit by default (CSS classes .hud-at-*); 'top' (edit, search, options) stays
var HUD_MODS = ['res', 'act', 'bagbtn', 'bags', 'pf', 'world'];
// what a player can hide: the Bags button and its panel go together, the Matrix with the resources
var HUD_HIDEABLE = ['res', 'act', 'bags', 'world'];
// line icons drawn in SVG (no picture file, no emoji that changes from one device to another)
var HUD_IC = {
  atk: 'M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2',
  cast: 'M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2zM18 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  man: 'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  pot: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9',
  ini: 'M5 21V4M5 4h12l-2.5 4 2.5 4H5',
  cell: 'M12 3 21 12 12 21 3 12zM12 8l4 4-4 4-4-4z',
  bag: 'M8 7V6a4 4 0 0 1 8 0v1M5 7h14l-1.2 12.2A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-2-1.8zM9 12h6',
  item: 'M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l3 16M15 4l-3 16',
};
function hudIcon(k) {
  return `<svg class="hud-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HUD_IC[k] || HUD_IC.item}"/></svg>`;
}
function hudObj(key) {
  const o = lsGet(key, {});
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
function hudPos() {
  return hudObj(HUD_KEY);
}
function hudSize(k) {
  const s = +hudObj(HUD_SIZE_KEY)[k];
  return s >= 0.7 && s <= 1.5 ? s : 1;
}
function hudHidden() {
  const l = lsGet(HUD_HIDE_KEY, []);
  return new Set(Array.isArray(l) ? l.filter(k => HUD_HIDEABLE.includes(k)) : []);
}
function hudModName(k) {
  return {
    res: L2('Resources and Matrix', 'Ressources et Matrice'),
    act: L2('Action bar', 'Barre d’actions'),
    bags: L2('Bags', 'Sacs'),
    bagbtn: L2('Bags button', 'Bouton Sacs'),
    pf: L2('Matrix (open)', 'Matrice (ouverte)'),
    world: L2('World', 'Monde'),
  }[k];
}
function hudOff() {
  return lsGet(HUD_OFF_KEY, false) === true;
}
// the character the HUD shows: the player's own, or the hero whose token the GM selected
function hudChar() {
  if (TABLE_DISPLAY || hudOff() || activeView() !== 'carte') return null;
  if (MP.role === 'player') return MP.prole === 'spec' ? null : CH.list.find(c => c.id === MP.me) || null;
  const k = tokens.find(x => x.id === selTok && x.cid);
  return k ? CH.list.find(c => c.id === k.cid) || null : null;
}
function hudBar(cls, label, left, max) {
  const pc = max > 0 ? Math.max(0, Math.min(100, (100 * left) / max)) : 0;
  return `<div class="hud-bar ${cls}"><div class="hud-bl"><span>${label}</span><b>${left} / ${max}</b></div><div class="hud-track" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${left}"><i style="width:${pc}%"></i></div></div>`;
}
// the handle of a module: shown in edit mode only, for the keyboard (arrows move the module)
function hudGrip(k, label) {
  return `<button type="button" class="hud-grip" data-hudgrip="${k}" data-he="1" tabindex="${HUDO.edit ? 0 : -1}" aria-label="${L2('Move with the arrow keys', 'Déplacer avec les flèches')} : ${esc(label)}"><svg viewBox="0 0 10 16" aria-hidden="true"><circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/><circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/></svg></button>`;
}
// the action bar: the character's favourites, or, while they pinned none, the sheet's main actions
function hudDefaults(c) {
  const out = (c.weapons || []).map((w, i) => ({ t: 'atk', i }));
  for (const k of Object.keys(SCH)) if ((c.sch || {})[k]) out.push({ t: 'cast', k, fx: [] });
  const v = invOf(c),
    pot = POTS.find(p => (v.pot[p[0]] || 0) > 0);
  if (pot) out.push({ t: 'pot', k: pot[0] });
  out.push({ t: 'ini' });
  return out.filter(f => favLabel(c, f));
}
function hudBarList(c) {
  const l = favOf(c);
  return l.length ? { l, fav: true } : { l: hudDefaults(c), fav: false };
}
function hudCardName(c, f) {
  if (f.t === 'atk' || f.t === 'dmg') {
    const w = (c.weapons || [])[f.i];
    return (w ? w.n || '?' : '?') + (f.t === 'dmg' ? ' · ' + t('sk_damage') : '');
  }
  if (f.t === 'cast') return tr(SCH[f.k]);
  if (f.t === 'sdmg') return `${tr(SCH[f.k])} · ${t('sk_damage')}`;
  return favLabel(c, f);
}
function hudAttrs(f, n, fav) {
  const a = favButton(f, n)
    .replace(/^<button type="button" class="[^"]*" /, '')
    .replace(/>$/, '');
  return fav ? a : a.replace(/ data-favi="\d+"/, '');
}
function hudCards(c, D) {
  const u = c.used,
    v = invOf(c),
    { l, fav } = hudBarList(c),
    edit = HUDO.edit;
  const cards = l.map((f, n) => {
    const icon = f.t === 'cast' || f.t === 'sdmg' ? 'cast' : f.t === 'dmg' ? 'atk' : f.t,
      name = hudCardName(c, f);
    let sub = '',
      dis = false;
    if (f.t === 'atk')
      sub = `<button type="button" class="hud-sub" data-ha="dmg" data-i="${f.i}">${t('sk_damage')}</button>`;
    if (f.t === 'cast') {
      sub = `<button type="button" class="hud-sub" data-ha="sdmg" data-k="${esc(f.k)}">${t('sk_damage')}</button>`;
      const list = fxFor(f.k),
        st = fav && f.fx ? new Set(f.fx) : handSel[c.id + f.k] || new Set();
      dis = [...st].reduce((s, i) => s + (list[i] ? list[i][0] : 0), 0) > D.mana - u.mana;
    }
    if (f.t === 'man') dis = (f.fx || []).reduce((s, i) => s + (MAN[i] ? MAN[i][0] : 0), 0) > D.st - u.st;
    if (f.t === 'pot') {
      const q = v.pot[f.k] || 0;
      sub = `<b class="hud-q">${q}</b>`;
      dis = !q;
    }
    const tools = edit
      ? `<div class="hud-ctl" data-he="1"><button type="button" data-hudfav="left" data-n="${n}" aria-label="${L2('Move left', 'Vers la gauche')} : ${esc(name)}"${n ? '' : ' disabled'}>◀</button><button type="button" data-hudfav="del" data-n="${n}" aria-label="${L2('Remove', 'Retirer')} : ${esc(name)}">×</button><button type="button" data-hudfav="right" data-n="${n}" aria-label="${L2('Move right', 'Vers la droite')} : ${esc(name)}"${n < l.length - 1 ? '' : ' disabled'}>▶</button></div>`
      : '';
    return `<div class="hud-card hud-c-${f.t}">${tools}<button type="button" class="hud-cb" ${hudAttrs(f, n, fav)}${dis ? ' disabled' : ''} title="${esc(name)}">${hudIcon(icon)}<span class="hud-cn">${esc(name)}</span></button>${sub}</div>`;
  });
  if (edit) {
    const have = new Set(l.map(f => JSON.stringify(f))),
      ch = favChoices(c)
        .map((f, i) => [f, i])
        .filter(([f]) => !have.has(JSON.stringify(f)));
    cards.push(
      `<label class="hud-card hud-add" data-he="1"><span>${L2('+ Shortcut', '+ Raccourci')}</span><select data-hudfavadd="1" aria-label="${L2('Add a shortcut to the bar', 'Ajouter un raccourci à la barre')}"><option value="">…</option>${ch.map(([f, i]) => `<option value="${i}">${esc(favLabel(c, f))}</option>`).join('')}</select></label>`,
    );
  }
  return cards;
}
// a change of the bar in edit mode: the bar shown becomes the character's favourites, then changes
function hudBarEdit(c, op, n, add) {
  const l = [...hudBarList(c).l];
  if (op === 'left' && n > 0) [l[n - 1], l[n]] = [l[n], l[n - 1]];
  else if (op === 'right' && n < l.length - 1) [l[n + 1], l[n]] = [l[n], l[n + 1]];
  else if (op === 'del') l.splice(n, 1);
  else if (op === 'add' && add) l.push(add);
  // an emptied bar keeps an empty list of favourites… which would bring the defaults back: keep initiative
  favSet(c, l.length ? l : [{ t: 'ini' }]);
  renderHand();
}
function hudBags(c) {
  const v = invOf(c),
    pots = POTS.filter(p => (v.pot[p[0]] || 0) > 0),
    items = v.items.map((x, i) => [x, i]).filter(([x]) => x.n || x.q);
  const cells = [
    ...pots.map(
      p =>
        `<li class="hud-slot hud-s-pot" title="${esc(tr(p[1]))} · ${esc(tr(p[2]))}"><button type="button" data-hinv="1" data-drink="${p[0]}" aria-label="${L2('Use', 'Boire')} : ${esc(tr(p[1]))}">${hudIcon('pot')}<span class="hud-sn">${esc(tr(p[1]))}</span></button><b>${v.pot[p[0]]}</b></li>`,
    ),
    ...items.map(
      ([x, i]) =>
        `<li class="hud-slot" title="${esc(x.n || '?')}${x.no ? ' · ' + esc(x.no) : ''}">${hudIcon('item')}<span class="hud-sn">${esc(x.n || '?')}</span><b>${esc(x.q)}</b></li>`,
    ),
  ];
  return `<div class="hud-head">${hudGrip('bags', L2('Bags', 'Sacs'))}<b>${L2('Bags', 'Sacs')}</b><span class="hud-purse">${moneyHtml(v.cu)}</span><button type="button" class="hud-x" data-hudclose="bags" aria-label="${L2('Close the bags', 'Fermer les sacs')}">×</button></div>
  ${cells.length ? `<ul class="hud-slots">${cells.join('')}</ul>` : `<p class="small">${L2('The bags are empty.', 'Les sacs sont vides.')}</p>`}
  <p class="hud-foot"><button type="button" data-ha="sheet">${L2('Manage on the full sheet', 'Gérer sur la fiche complète')}</button></p>`;
}
// the world in a corner: the atlas around the party's flag, only what every player already sees (the world map
// and WST.party, never the GM's pins or notes); a click opens the World view on the party
function hudWorld() {
  const g = typeof WST !== 'undefined' && WST && Array.isArray(WST.party) ? WST.party[0] : null,
    // world units: 1920 × 945, the picture is twice as large
    x = g ? g.x : 960,
    y = g ? g.y : 472,
    span = 240,
    bs = (1920 / span) * 100;
  const pos = `${Math.max(0, Math.min(100, ((x - span / 2) / (1920 - span)) * 100))}% ${Math.max(0, Math.min(100, ((y - (span * 0.6) / 2) / (945 - span * 0.6)) * 100))}%`;
  return `<div class="hud-head">${hudGrip('world', L2('World', 'Monde'))}<b>${L2('World', 'Monde')}</b><button type="button" class="hud-x hud-open" data-hudworld="1" aria-label="${L2('Open the world map', 'Ouvrir la carte du monde')}" title="${L2('Open the world map', 'Ouvrir la carte du monde')}">↗</button></div>
  <button type="button" class="hud-mini" data-hudworld="1" style="background-size:${bs}% auto;background-position:${pos}" aria-label="${L2('Open the world map on the party', 'Ouvrir la carte du monde sur le groupe')}">${g ? `<span class="hud-flag" aria-hidden="true"></span><span class="hud-wn">${esc(wGrpName(g, 0))}</span>` : `<span class="hud-wn">${L2('Party not placed', 'Groupe non placé')}</span>`}</button>`;
}
function hudEnsure() {
  let H = document.getElementById('hud');
  if (H) return H;
  H = document.createElement('div');
  H.id = 'hud';
  H.className = 'hud';
  H.hidden = true;
  H.innerHTML = `<div class="hud-top" data-hud="top"></div>${HUD_MODS.map(k => `<section class="hud-mod hud-at-${k}" data-hud="${k}"></section>`).join('')}<div class="hud-editp" data-hud="editp" hidden></div>`;
  stage.append(H);
  H.addEventListener('click', hudClick);
  H.addEventListener('pointerdown', hudDown);
  H.addEventListener('keydown', hudKey);
  H.addEventListener('change', hudChange);
  return H;
}
// the edit mode's own tools on a module: its name, smaller, larger, back to its place
function hudEtb(k) {
  return `<div class="hud-etb" data-he="1"><b>${esc(hudModName(k))}</b><button type="button" data-hudsize="-1" data-k="${k}" aria-label="${L2('Smaller', 'Plus petit')} : ${esc(hudModName(k))}">−</button><span>${Math.round(hudSize(k) * 100)} %</span><button type="button" data-hudsize="1" data-k="${k}" aria-label="${L2('Larger', 'Plus grand')} : ${esc(hudModName(k))}">+</button><button type="button" data-hudreset1="${k}" aria-label="${L2('Back to its place', 'Remettre à sa place')} : ${esc(hudModName(k))}" title="${L2('Back to its place', 'Remettre à sa place')}">⟲</button></div>`;
}
function hudEditPanel() {
  const hid = hudHidden();
  return `<div class="hud-head"><b>${L2('Edit mode', 'Mode édition')}</b><button type="button" class="go" data-hudedit="1" data-he="1">${L2('Done', 'Terminer')}</button></div>
  <p class="small">${L2('Drag a module to move it; − and + change its size; on the action bar, ◀ ▶ order the shortcuts, × removes one, « + Shortcut » adds one. Actions do nothing until you are done.', 'Glisse un module pour le déplacer ; − et + changent sa taille ; sur la barre d’actions, ◀ ▶ rangent les raccourcis, × en retire un, « + Raccourci » en ajoute. Les actions ne jouent rien tant que tu n’as pas terminé.')}</p>
  <div class="hud-shows" role="group" aria-label="${L2('Modules shown', 'Modules affichés')}">${HUD_HIDEABLE.map(k => `<label><input type="checkbox" data-hudshow="${k}"${hid.has(k) ? '' : ' checked'}><span>${esc(hudModName(k))}</span></label>`).join('')}</div>
  <div class="hud-mrow" data-he="1"><button type="button" data-hudreset="1">${L2('Reset everything', 'Tout rétablir')}</button><button type="button" data-ha="sheet">${L2('Full sheet', 'Fiche complète')}</button><button type="button" data-hudalloff="1">${L2('Hide the whole HUD', 'Masquer tout le HUD')}</button></div>
  <p class="small">${L2('Your layout stays in this browser. The whole HUD comes back from Options › HUD on the scene.', 'Ta disposition reste dans ce navigateur. Le HUD entier se réaffiche dans Options › HUD sur la scène.')}</p>`;
}
var HUD_SVG = {
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  big: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  small: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
};
function hudSvg(k) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${HUD_SVG[k]}</svg>`;
}
function hudRender() {
  if (hudDrag) return;
  const c = hudChar(),
    H = hudEnsure();
  stage.classList.toggle('hud-on', !!c);
  H.hidden = !c;
  if (!c) {
    stage.classList.remove('hud-compact');
    if (HUDO.big) hudBig(false);
    hudFit();
    return;
  }
  const D = derived(c),
    u = c.used || (c.used = { hp: 0, mana: 0, st: 0 }),
    m = k => H.querySelector(`[data-hud="${k}"]`),
    hid = hudHidden(),
    edit = HUDO.edit,
    compact = stage.clientWidth < 760;
  H.classList.toggle('hud-compact', compact);
  H.classList.toggle('hud-edit', edit);
  stage.classList.toggle('hud-compact', compact);
  if (hid.has('bags')) HUDO.bags = false;
  if (hid.has('res')) HUDO.pf = false;
  m('top').innerHTML =
    `<button type="button" class="hud-tb" data-hudedit="1" data-he="1" aria-pressed="${edit}" title="${L2('Rearrange the HUD', 'Réorganiser le HUD')}">${hudSvg('edit')}<span>${L2('Edit', 'Modifier')}</span></button><button type="button" class="hud-tb" data-hudsearch="1" aria-keyshortcuts="Control+K">${hudSvg('search')}<span>${L2('Search', 'Rechercher')}</span><kbd>Ctrl K</kbd></button><button type="button" class="hud-tb" data-hudbig="1" data-he="1" aria-pressed="${HUDO.big}" title="${HUDO.big ? L2('Back to the page', 'Revenir à la page') : L2('Enlarge the map to the whole screen', 'Agrandir la carte à tout l’écran')}" aria-label="${HUDO.big ? L2('Back to the page', 'Revenir à la page') : L2('Enlarge the map', 'Agrandir la carte')}">${hudSvg(HUDO.big ? 'small' : 'big')}</button><a class="hud-tb" href="#options" title="${t('tab_opts')}" aria-label="${t('tab_opts')}">${hudSvg('gear')}</a>`;
  const show = {
    res: !hid.has('res'),
    act: !hid.has('act'),
    bagbtn: !hid.has('bags'),
    bags: !hid.has('bags') && (HUDO.bags || edit),
    pf: !hid.has('res') && (HUDO.pf || edit),
    world: !hid.has('world'),
  };
  for (const k of HUD_MODS) m(k).hidden = !show[k];
  const etb = k => (edit ? hudEtb(k) : '');
  m('res').innerHTML = show.res
    ? `${etb('res')}<div class="hud-head">${hudGrip('res', c.name || '?')}<b class="hud-name">${esc(c.name || '?')}</b><span class="hud-lv">${t('sk_level')} ${D.L}</span></div>
  ${hudBar('hud-hp', t('sk_hp'), Math.max(0, D.hp - (u.hp || 0)), D.hp)}
  ${D.st ? hudBar('hud-st', L2('Breath', 'Souffle'), Math.max(0, D.st - (u.st || 0)), D.st) : ''}
  ${D.mana ? hudBar('hud-mana', 'Mana', Math.max(0, D.mana - (u.mana || 0)), D.mana) : ''}
  <div class="hud-row"><span class="hud-stat" title="${t('sk_eva')}">${t('sk_eva')} <b>${D.eva}</b></span><button type="button" class="hud-btn" data-hudopen="pf" aria-pressed="${HUDO.pf}">${L2('Matrix', 'Matrice')}</button><button type="button" class="hud-btn" data-ha="sheet">${L2('Sheet', 'Fiche')}</button></div>`
    : '';
  m('act').innerHTML = show.act
    ? `${etb('act')}${hudGrip('act', hudModName('act'))}<div class="hud-cards">${hudCards(c, D).join('')}</div>`
    : '';
  const nb = POTS.reduce((s, p) => s + (invOf(c).pot[p[0]] || 0), 0) + invOf(c).items.filter(x => x.n).length;
  m('bagbtn').innerHTML = show.bagbtn
    ? `${etb('bagbtn')}${hudGrip('bagbtn', hudModName('bagbtn'))}<button type="button" class="hud-bagb" data-hudopen="bags" aria-pressed="${HUDO.bags}">${hudIcon('bag')}${L2('Bags', 'Sacs')}${nb ? ` <small>${nb}</small>` : ''}</button>`
    : '';
  m('bags').innerHTML = show.bags ? etb('bags') + hudBags(c) : '';
  m('pf').innerHTML = show.pf
    ? `${etb('pf')}<div class="hud-head">${hudGrip('pf', hudModName('pf'))}<b>${L2('Matrix', 'Matrice')}</b><button type="button" class="hud-x" data-hudclose="pf" aria-label="${L2('Close the matrix', 'Fermer la matrice')}">×</button></div>${pfSheet(c)}`
    : '';
  m('world').innerHTML = show.world ? etb('world') + hudWorld() : '';
  const ep = m('editp');
  ep.hidden = !edit;
  ep.innerHTML = edit ? hudEditPanel() : '';
  hudFit();
  hudPlace();
}
// the map fits the screen (Fred, 12 December): while the HUD is shown, the scene takes the height left under the
// bars, the turn order still showing below it (Fred, 10 December); « Enlarge » gives it the whole screen
function hudFit() {
  const on = !!stage.offsetParent && stage.classList.contains('hud-on') && !HUDO.big;
  if (!on) {
    if (stage.style.getPropertyValue('height')) stage.style.removeProperty('height');
    return;
  }
  const ini = $('play_pane_in'),
    below = ini && ini.offsetParent ? ini.offsetHeight + 8 : 0,
    top = stage.getBoundingClientRect().top + window.scrollY,
    h = Math.max(360, Math.round(window.innerHeight - top - below - 12));
  if (Math.abs(stage.offsetHeight - h) > 2) stage.style.setProperty('height', h + 'px', 'important');
}
function hudBig(on) {
  HUDO.big = !!on;
  document.body.classList.toggle('hud-big', HUDO.big);
  try {
    if (HUDO.big && !document.fullscreenElement && document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => {});
    if (!HUDO.big && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) {}
}
// where a module is: its saved place (a fraction of the map), kept inside the map at its size; or its default
// corner (CSS), scaled from that corner
function hudPlace() {
  const H = document.getElementById('hud');
  if (!H || H.hidden) return;
  const P = hudPos(),
    W = stage.clientWidth,
    Hh = stage.clientHeight;
  for (const k of HUD_MODS) {
    const e = H.querySelector(`[data-hud="${k}"]`),
      p = P[k],
      s = hudSize(k);
    if (!e || e.hidden) continue;
    if (!Array.isArray(p)) {
      e.style.cssText = `--hs:${s}`;
      continue;
    }
    e.style.cssText = `left:0;top:0;right:auto;bottom:auto;transform:scale(${s});transform-origin:0 0`;
    const r = e.getBoundingClientRect(),
      x = Math.max(0, Math.min(W - r.width, p[0] * W)),
      y = Math.max(0, Math.min(Hh - r.height, p[1] * Hh));
    e.style.left = x + 'px';
    e.style.top = y + 'px';
  }
}
function hudSave(k, x, y) {
  const P = hudPos();
  P[k] = [+(x / stage.clientWidth).toFixed(4), +(y / stage.clientHeight).toFixed(4)];
  lsSet(HUD_KEY, P);
}
// in edit mode, a module moves from anywhere on it but its own tools; squares of 8 px
function hudDown(e) {
  if (!HUDO.edit || e.button !== 0) return;
  const el = e.target.closest('.hud-mod');
  if (!el || e.target.closest('[data-he],input,select,label')) return;
  e.preventDefault();
  const k = el.dataset.hud,
    R = stage.getBoundingClientRect(),
    r = el.getBoundingClientRect(),
    s = hudSize(k);
  el.style.cssText = `left:${r.left - R.left}px;top:${r.top - R.top}px;right:auto;bottom:auto;transform:scale(${s});transform-origin:0 0`;
  hudDrag = {
    k,
    dx: e.clientX - r.left,
    dy: e.clientY - r.top,
    w: r.width,
    h: r.height,
    x: r.left - R.left,
    y: r.top - R.top,
    moved: false,
  };
  el.classList.add('hud-moving');
  el.setPointerCapture(e.pointerId);
  const move = ev => {
    const R2 = stage.getBoundingClientRect(),
      sn = v => Math.round(v / 8) * 8;
    hudDrag.x = Math.max(0, Math.min(R2.width - hudDrag.w, sn(ev.clientX - R2.left - hudDrag.dx)));
    hudDrag.y = Math.max(0, Math.min(R2.height - hudDrag.h, sn(ev.clientY - R2.top - hudDrag.dy)));
    el.style.left = hudDrag.x + 'px';
    el.style.top = hudDrag.y + 'px';
    hudDrag.moved = true;
  };
  const end = ev => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    el.classList.remove('hud-moving');
    const d = hudDrag;
    hudDrag = null;
    if (ev.type === 'pointerup' && d.moved) hudSave(k, d.x, d.y);
    hudRender();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
// in edit mode, the module's handle also moves with the arrow keys (8 px, 40 with Shift)
function hudKey(e) {
  const g = e.target.closest('[data-hudgrip]');
  if (!g || !HUDO.edit || !/^Arrow/.test(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  const el = g.closest('[data-hud]'),
    k = el.dataset.hud,
    R = stage.getBoundingClientRect(),
    r = el.getBoundingClientRect(),
    st = e.shiftKey ? 40 : 8,
    x = Math.max(
      0,
      Math.min(R.width - r.width, r.left - R.left + (e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0)),
    ),
    y = Math.max(
      0,
      Math.min(R.height - r.height, r.top - R.top + (e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0)),
    );
  hudSave(k, x, y);
  hudRender();
  document.querySelector(`#hud [data-hudgrip="${k}"]`)?.focus();
}
function hudClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const ds = b.dataset;
  if (ds.hudedit) {
    HUDO.edit = !HUDO.edit;
    hudRender();
    return;
  }
  if (ds.hudbig) {
    hudBig(!HUDO.big);
    hudRender();
    return;
  }
  if (ds.hudsearch) {
    $('us_open').click();
    return;
  }
  if (ds.hudalloff) {
    lsSet(HUD_OFF_KEY, true);
    HUDO.edit = false;
    hudOpt();
    hudRender();
    return;
  }
  if (ds.hudreset) {
    lsSet(HUD_KEY, {});
    lsSet(HUD_SIZE_KEY, {});
    lsSet(HUD_HIDE_KEY, []);
    HUDO.pf = HUDO.bags = false;
    hudRender();
    return;
  }
  if (ds.hudreset1) {
    const P = hudPos(),
      S = hudObj(HUD_SIZE_KEY);
    delete P[ds.hudreset1];
    delete S[ds.hudreset1];
    lsSet(HUD_KEY, P);
    lsSet(HUD_SIZE_KEY, S);
    hudRender();
    return;
  }
  if (ds.hudsize) {
    const S = hudObj(HUD_SIZE_KEY);
    S[ds.k] = Math.max(0.7, Math.min(1.5, Math.round((hudSize(ds.k) + 0.1 * +ds.hudsize) * 10) / 10));
    lsSet(HUD_SIZE_KEY, S);
    hudRender();
    document.querySelector(`#hud [data-hudsize="${ds.hudsize}"][data-k="${ds.k}"]`)?.focus();
    return;
  }
  const c = hudChar();
  if (!c) return;
  if (ds.hudfav) {
    hudBarEdit(c, ds.hudfav, +ds.n);
    document
      .querySelector(
        `#hud [data-hudfav="${ds.hudfav}"][data-n="${ds.hudfav === 'left' ? Math.max(0, +ds.n - 1) : ds.hudfav === 'right' ? +ds.n + 1 : ds.n}"]`,
      )
      ?.focus();
    return;
  }
  // in edit mode nothing is played: a click on a card or a button only belongs to the layout
  if (HUDO.edit) return;
  if (ds.hudopen) {
    HUDO[ds.hudopen] = !HUDO[ds.hudopen];
    hudRender();
    return;
  }
  if (ds.hudclose) {
    HUDO[ds.hudclose] = false;
    hudRender();
    return;
  }
  if (ds.hudworld) {
    const g = typeof WST !== 'undefined' && WST && WST.party ? WST.party[0] : null;
    if (HUDO.big) hudBig(false);
    location.hash = '#monde';
    if (g)
      setTimeout(() => {
        if (typeof WS !== 'undefined' && WS) wCenter(g.x, g.y);
      }, 60);
    return;
  }
  // a favourite restores its effects or maneuvers first, as on the Favourites card
  if (ds.favi != null) {
    const f = favOf(c)[+ds.favi];
    if (f && f.t === 'cast') handSel[c.id + f.k] = new Set(f.fx);
    if (f && f.t === 'man') handSel[c.id + '_m'] = new Set(f.fx);
  }
  if (ds.ha === 'sheet' && HUDO.big) hudBig(false);
  handClick(e);
}
function hudChange(e) {
  const x = e.target,
    ds = x.dataset || {};
  if (ds.hudshow) {
    const hid = hudHidden();
    if (x.checked) hid.delete(ds.hudshow);
    else hid.add(ds.hudshow);
    lsSet(HUD_HIDE_KEY, [...hid]);
    hudRender();
    document.querySelector(`#hud [data-hudshow="${ds.hudshow}"]`)?.focus();
    return;
  }
  if (ds.hudfavadd && x.value !== '') {
    const c = hudChar(),
      f = c && favChoices(c)[+x.value];
    if (f) hudBarEdit(c, 'add', 0, f);
    document.querySelector('#hud [data-hudfavadd]')?.focus();
  }
}
// the Options row: HUD shown or hidden on the scene
function hudOpt() {
  const g = $('hud_opt');
  if (!g) return;
  for (const b of g.querySelectorAll('[data-hudoff]'))
    b.classList.toggle('on', (b.dataset.hudoff === '1') === hudOff());
}
{
  const original = renderHand;
  renderHand = function () {
    original.apply(this, arguments);
    hudRender();
  };
  const g = $('hud_opt');
  if (g)
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-hudoff]');
      if (!b) return;
      lsSet(HUD_OFF_KEY, b.dataset.hudoff === '1');
      hudOpt();
      hudRender();
    });
  hudOpt();
  window.addEventListener('hashchange', () => {
    if (HUDO.big && activeView() !== 'carte') hudBig(false);
    hudRender();
  });
  window.addEventListener('resize', () => {
    clearTimeout(window._hudT);
    window._hudT = setTimeout(hudRender, 120);
  });
  // leaving the browser's full screen (Esc) gives the page back
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && HUDO.big) {
      hudBig(false);
      hudRender();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && HUDO.big && !document.querySelector('dialog[open]')) {
      hudBig(false);
      hudRender();
    }
  });
  hudRender();
}
