// ---- Play tab: player modules asked for in the 5 December brainstorm (Fred): Favourites, Conditions, Dice.
// Each is a character card (`.hc`), so it becomes a module of the grid like the others (moved, resized,
// hidden per preset). The hero header stays the Resources module (Vitality, Mana, Breath, Evasion…).
// No top-level const here: renderHand may run before this file has been evaluated.

// ---- Favourites: one-click actions picked by the player. Personal (this browser, per character),
// kept in `luparis-favs` { charId: [fav] }. A favourite only replays an existing button of the sheet:
//   { t: 'atk' | 'dmg', i }      weapon attack / damage
//   { t: 'cast', k, fx: [i] }    a school with a set of effects ; { t: 'sdmg', k } its damage
//   { t: 'man', fx: [i] }        a set of maneuvers
//   { t: 'cell', k }             a check on a cell of the matrix
//   { t: 'ini' }                 initiative
function favAll() {
  const o = lsGet('luparis-favs', {});
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  if (!lsGet('luparis-favs-v2', 0)) {
    // Pressed hit left the lists (9 December): spell effect 1 and maneuver 0. Shift the saved indices once
    // and drop a favourite that used it.
    const gone = { cast: 1, man: 0 };
    for (const id of Object.keys(o))
      if (Array.isArray(o[id]))
        o[id] = o[id]
          .filter(f => !(f && f.t in gone && Array.isArray(f.fx) && f.fx.includes(gone[f.t])))
          .map(f =>
            f && f.t in gone && Array.isArray(f.fx) ? { ...f, fx: f.fx.map(i => (i > gone[f.t] ? i - 1 : i)) } : f,
          );
    lsSet('luparis-favs', o);
    lsSet('luparis-favs-v2', 1);
  }
  return o;
}
function favOf(c) {
  const l = favAll()[c.id];
  return Array.isArray(l) ? l.filter(f => favLabel(c, f)).slice(0, 24) : [];
}
function favSet(c, l) {
  const o = favAll();
  if (l.length) o[c.id] = l.slice(0, 24);
  else delete o[c.id];
  lsSet('luparis-favs', o);
}
// the text of a favourite, or '' when it no longer fits the character (weapon sold, school lost…)
function favLabel(c, f) {
  if (!f || typeof f !== 'object') return '';
  const fxs = (list, ids, max) =>
    Array.isArray(ids) && ids.every(i => Number.isInteger(i) && list[i] && list[i][0] <= max)
      ? ids.map(i => tr(list[i][1])).join(', ')
      : null;
  if (f.t === 'atk' || f.t === 'dmg') {
    const w = (c.weapons || [])[f.i];
    return w ? `${w.n} · ${f.t === 'atk' ? t('sk_attack') : t('sk_damage')}` : '';
  }
  if (f.t === 'cast' || f.t === 'sdmg') {
    const tier = (c.sch || {})[f.k] || 0;
    if (!tier || !SCH[f.k]) return '';
    if (f.t === 'sdmg') return `${tr(SCH[f.k])} · ${t('sk_damage')}`;
    const x = fxs(fxFor(f.k), f.fx || [], tier);
    return x == null ? '' : `${tr(SCH[f.k])} ${tier}${x ? ' · ' + x : ''}`;
  }
  if (f.t === 'man') {
    const mt = Math.max(1, ...Object.values(c.fam || {}));
    const x = fxs(MAN, f.fx, mt);
    return x ? x : '';
  }
  if (f.t === 'cell') return CELLS.includes(f.k) ? `${cellName(f.k)} ${sgn((c.cells || {})[f.k] || 0)}` : '';
  if (f.t === 'ini') return L2('Initiative', 'Initiative');
  return '';
}
// what the "Add" list offers: the sheet's actions, with the effects and maneuvers selected right now
function favChoices(c) {
  const out = [];
  (c.weapons || []).forEach((w, i) => {
    out.push({ t: 'atk', i }, { t: 'dmg', i });
  });
  for (const k of Object.keys(SCH))
    if ((c.sch || {})[k]) {
      const st = handSel[c.id + k];
      out.push({ t: 'cast', k, fx: st ? [...st].sort((a, b) => a - b) : [] }, { t: 'sdmg', k });
    }
  {
    const st = handSel[c.id + '_m'];
    if (st && st.size) out.push({ t: 'man', fx: [...st].sort((a, b) => a - b) });
  }
  out.push({ t: 'ini' });
  for (const k of CELLS) out.push({ t: 'cell', k });
  return out.filter(f => favLabel(c, f));
}
// the button a favourite replays: the same data attributes as on its card, read by the sheet's handler
function favButton(f, n) {
  const a =
    f.t === 'atk' || f.t === 'dmg'
      ? `data-ha="${f.t}" data-i="${f.i}"`
      : f.t === 'cast' || f.t === 'sdmg'
        ? `data-ha="${f.t}" data-k="${esc(f.k)}"`
        : f.t === 'man'
          ? 'data-ha="man"'
          : f.t === 'cell'
            ? `data-pfr="${esc(f.k)}"`
            : 'data-pfi="1"';
  return `<button type="button" class="${f.t === 'atk' || f.t === 'cast' || f.t === 'cell' ? 'go' : ''}" ${a} data-favi="${n}">`;
}
function favCard(c) {
  const l = favOf(c),
    ch = favChoices(c),
    have = new Set(l.map(f => JSON.stringify(f)));
  const rows = l
    .map(
      (f, n) =>
        `<li>${favButton(f, n)}${esc(favLabel(c, f))}</button><button type="button" class="favx" data-favdel="${n}" aria-label="${L2('Remove', 'Retirer')} ${esc(favLabel(c, f))}">×</button></li>`,
    )
    .join('');
  const opts = ch
    .map((f, n) => [f, n])
    .filter(([f]) => !have.has(JSON.stringify(f)))
    .map(([f, n]) => `<option value="${n}">${esc(favLabel(c, f))}</option>`)
    .join('');
  return `<div class="hc k-fav"><div class="ht">${L2('Table', 'Table')}</div><div class="hn">${L2('Favourites', 'Favoris')}</div>${
    rows
      ? `<ul class="favl">${rows}</ul>`
      : `<p class="small">${L2('Pin the actions you use most: one click plays them.', 'Épingle les actions que tu utilises le plus : un clic les joue.')}</p>`
  }<label class="favadd"><span class="vh">${L2('Add a favourite', 'Ajouter un favori')}</span><select data-favadd="1"><option value="">${L2('+ Add a favourite…', '+ Ajouter un favori…')}</option>${opts}</select></label></div>`;
}

// ---- Conditions (rules §8 « Les états »): toggled on the character, synced like the rest of the sheet.
// c.cond: list of condition ids ; c.exh: exhaustion level 0 to 6 (a long rest removes one).
function condList() {
  return [
    [
      'grappled',
      'Grappled',
      'Agrippé',
      'Speed 0. Disadvantage on attacks against anyone but the grappler.',
      'Vitesse 0. Désavantage aux attaques contre d’autres cibles que celle qui l’agrippe.',
    ],
    [
      'prone',
      'Prone',
      'À terre',
      'Standing up costs half the movement. Disadvantage on its attacks.',
      'Se relever coûte la moitié du déplacement. Désavantage à ses attaques.',
    ],
    ['deafened', 'Deafened', 'Assourdi', 'Can’t hear.', 'N’entend plus.'],
    [
      'blinded',
      'Blinded',
      'Aveuglé',
      'Disadvantage on its attacks, advantage on attacks against it.',
      'Désavantage à ses attaques, avantage aux attaques contre lui.',
    ],
    ['charmed', 'Charmed', 'Charmé', 'Can’t attack the charmer.', 'Ne peut pas attaquer celui qui l’a charmé.'],
    [
      'frightened',
      'Frightened',
      'Effrayé',
      'Disadvantage on its rolls while it sees the source.',
      'Désavantage à ses jets tant qu’il voit la source.',
    ],
    [
      'poisoned',
      'Poisoned',
      'Empoisonné',
      'Disadvantage on attack rolls and checks.',
      'Désavantage aux jets d’attaque et aux tests.',
    ],
    [
      'restrained',
      'Restrained',
      'Entravé',
      'Speed 0. Disadvantage on its attacks and Physical saves.',
      'Vitesse 0. Désavantage à ses attaques et sauvegardes physiques.',
    ],
    [
      'stunned',
      'Stunned',
      'Étourdi',
      'Incapacitated. Fails Physical saves.',
      'Neutralisé. Échoue à ses sauvegardes physiques.',
    ],
    [
      'unconscious',
      'Unconscious',
      'Inconscient',
      'Incapacitated and prone. A melee hit is a critical.',
      'Neutralisé et à terre. Un coup au contact est critique.',
    ],
    [
      'invisible',
      'Invisible',
      'Invisible',
      'Advantage on its attacks, disadvantage against it.',
      'Avantage à ses attaques, désavantage contre lui.',
    ],
    [
      'incapacitated',
      'Incapacitated',
      'Neutralisé',
      'No action, bonus action or reaction.',
      'Aucune action, action bonus ni réaction.',
    ],
    [
      'paralyzed',
      'Paralyzed',
      'Paralysé',
      'Incapacitated, speed 0. A melee hit is a critical.',
      'Neutralisé, vitesse 0. Un coup au contact est critique.',
    ],
    [
      'petrified',
      'Petrified',
      'Pétrifié',
      'Incapacitated; resistance to all damage.',
      'Neutralisé ; résistance à tous les dégâts.',
    ],
  ];
}
function condClean(c) {
  const ids = new Set(condList().map(x => x[0]));
  return {
    cond: (Array.isArray(c.cond) ? c.cond : []).filter(x => ids.has(x)).slice(0, 20),
    exh: Math.max(0, Math.min(6, Math.round(+c.exh) || 0)),
  };
}
// a short line for the token panel and the GM: "Prone, Poisoned · Exhaustion 2"
function condLine(c) {
  const v = condClean(c),
    n = condList()
      .filter(x => v.cond.includes(x[0]))
      .map(x => L2(x[1], x[2]));
  if (v.exh) n.push(`${L2('Exhaustion', 'Épuisement')} ${v.exh}`);
  return n.join(', ');
}
function condCard(c) {
  const v = condClean(c);
  const chips = condList()
    .map(
      ([id, en, fr, ten, tfr]) =>
        `<button type="button" class="chip${v.cond.includes(id) ? ' on' : ''}" data-cond="${id}" aria-pressed="${v.cond.includes(id)}" title="${esc(L2(ten, tfr))}">${esc(L2(en, fr))}</button>`,
    )
    .join('');
  return `<div class="hc k-cond"><div class="ht">${L2('Combat', 'Combat')}</div><div class="hn">${L2('Conditions', 'États')}</div><div class="fx">${chips}</div><div class="trk"><div><b>${L2('Exhaustion', 'Épuisement')}</b> <span class="small">${L2('−2 to every d20 per level', '−2 à tous les d20 par niveau')}</span></div><div class="ctl"><button type="button" data-exh="-1" aria-label="${L2('Exhaustion', 'Épuisement')} −">−</button><span class="num">${v.exh} / 6</span><button type="button" data-exh="1" aria-label="${L2('Exhaustion', 'Épuisement')} +">+</button></div></div></div>`;
}

// ---- Dice: any roll, to the shared Rolls panel (no rule applied: the table decides what it means)
function diceCard(c) {
  const Q = handSel[c.id + '_dice'] || (handSel[c.id + '_dice'] = { n: 1, m: 0 });
  return `<div class="hc k-dice"><div class="ht">${L2('Table', 'Table')}</div><div class="hn">${L2('Dice', 'Dés')}</div><div class="dicew"><label><span>${L2('Number', 'Nombre')}</span><input type="number" min="1" max="20" value="${Q.n}" data-dicen="1"></label><label><span>${L2('Modifier', 'Modificateur')}</span><input type="number" min="-50" max="50" value="${Q.m}" data-dicem="1"></label></div><div class="fx">${[
    4, 6, 8, 10, 12, 20, 100,
  ]
    .map(d => `<button type="button" class="chip${d === 20 ? ' go' : ''}" data-dice="${d}">d${d}</button>`)
    .join('')}</div></div>`;
}
function diceRoll(c, d) {
  const Q = handSel[c.id + '_dice'] || { n: 1, m: 0 },
    n = Math.max(1, Math.min(20, Math.round(+Q.n) || 1)),
    m = Math.max(-50, Math.min(50, Math.round(+Q.m) || 0)),
    rs = Array.from({ length: n }, () => dRoll(d)),
    s = rs.reduce((a, b) => a + b, 0) + m;
  hRoll(`${n}d${d}${m ? sgn(m) : ''} · (${rs.join(', ')})${m ? ' ' + sgn(m) : ''} = <b>${s}</b>`);
}
function playCards(c) {
  return [favCard(c), condCard(c), diceCard(c)];
}

// ---- events (the sheet's own click handler plays the favourites' buttons)
document.getElementById('hand').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    if (!b) return;
    const c = handChar();
    if (!c) return;
    const ds = b.dataset;
    // a favourite first restores its effects or maneuvers, then lets the sheet's handler cast them
    if (ds.favi != null) {
      const f = favOf(c)[+ds.favi];
      if (f && f.t === 'cast') handSel[c.id + f.k] = new Set(f.fx);
      if (f && f.t === 'man') handSel[c.id + '_m'] = new Set(f.fx);
      return;
    }
    if (ds.favdel != null) {
      e.stopPropagation();
      const l = favOf(c);
      l.splice(+ds.favdel, 1);
      favSet(c, l);
      renderHand();
      return;
    }
    if (ds.cond) {
      e.stopPropagation();
      const v = condClean(c),
        i = v.cond.indexOf(ds.cond);
      if (i >= 0) v.cond.splice(i, 1);
      else v.cond.push(ds.cond);
      c.cond = v.cond;
      saveC();
      renderHand();
      return;
    }
    if (ds.exh) {
      e.stopPropagation();
      c.exh = condClean({ exh: (+c.exh || 0) + +ds.exh }).exh;
      saveC();
      renderHand();
      return;
    }
    if (ds.dice) {
      e.stopPropagation();
      diceRoll(c, +ds.dice);
    }
  },
  true,
);
document.getElementById('hand').addEventListener('change', e => {
  const x = e.target,
    c = handChar();
  if (!c || !x.dataset) return;
  if (x.dataset.favadd && x.value !== '') {
    const f = favChoices(c)[+x.value];
    if (f) favSet(c, [...favOf(c), f]);
    renderHand();
    return;
  }
  if (x.dataset.dicen || x.dataset.dicem) {
    const Q = handSel[c.id + '_dice'] || (handSel[c.id + '_dice'] = { n: 1, m: 0 });
    if (x.dataset.dicen) Q.n = Math.max(1, Math.min(20, Math.round(+x.value) || 1));
    else Q.m = Math.max(-50, Math.min(50, Math.round(+x.value) || 0));
  }
});
