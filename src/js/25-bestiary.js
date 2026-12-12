ro.observe(stage);
const FPS = ['0', '1/8', '1/4', '1/2', ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
const DEFSZ = {
  Kobold: 'S',
  Goblin: 'S',
  Imp: 'T',
  'Giant Spider': 'L',
  'Dire Wolf': 'L',
  Ogre: 'L',
  'Ochre Jelly': 'L',
  'Gelatinous Cube': 'L',
  Owlbear: 'L',
  Manticore: 'L',
  Troll: 'L',
  'Fire Elemental': 'L',
  'Earth Elemental': 'L',
  'Hill Giant': 'H',
  Unicorn: 'L',
  'Shambling Mound': 'L',
  Chimera: 'L',
  Wyvern: 'L',
  'Frost Giant': 'H',
  Hydra: 'H',
  Treant: 'H',
  'Stone Golem': 'L',
  'Young Red Dragon': 'L',
  'Adult Red Dragon': 'H',
  Balor: 'H',
  Tarrasque: 'G',
};
const SZK = ['T', 'S', 'M', 'L', 'H', 'G'];
function noT(m) {
  return lang === 'en' && m.noen ? m.noen : m.no || '';
}
function monSz(m) {
  return SZK.includes(m.sz) ? m.sz : DEFSZ[Array.isArray(m.n) ? m.n[0] : m.n] || 'M';
}
const fpNum = f => (f.includes('/') ? 1 / +f.split('/')[1] : +f);
// Monsters on rules v2 (WEB-001, Fred 10-12 December 2026). Every number here is the PROPOSAL of the rules book,
// chapter 10: Fred left the balance of monsters and defences « à finir ». Same numbers in tools/monster_v2.py
// (srd-monsters.json, srd-luparis.json); tests/smoke.py checks that both agree.
const MON2 = {
  hit: [3, 3, 4, 4, 5], // to hit of a normal monster, by tier (+1 for a mini-boss or a boss), added to its damage
  esq: [13, 14, 16, 17, 19], // Evasion of a normal monster, by tier
  ratio: [1, 0.75, 0.5, 0.5, 0.5], // breaths, spells and healing: D&D dice × this
  pa: { n: 2, m: 3, b: 4 },
  rea: { n: 1, m: 1, b: 2 },
};
const MROLES = ['n', 'm', 'b'];
// role: the GM's choice, else boss for a creature with legendary actions (its note says so), else normal
function monRole(m) {
  return MROLES.includes(m.role) ? m.role : /Legendary\.|Légendaire\./.test((m.noen || '') + (m.no || '')) ? 'b' : 'n';
}
const monLv = f => Math.max(1, Math.min(30, Math.round(1.5 * f)));
const monPal = lv => Math.ceil(lv / 6);
// armour per damage die: the GM's number, else D&D AC − 10 − Dex (init holds the Dex modifier): 0-2 none, 3-5 one, 6+ two
function monArm(m) {
  if (Number.isInteger(m.arm) && m.arm >= 0 && m.arm <= 3) return m.arm;
  const x = (+m.ca || 10) - 10 - (+m.init || 0);
  return x <= 2 ? 0 : x <= 5 ? 1 : 2;
}
function conv(m) {
  const lv = monLv(fpNum(String(m.fp || '1'))),
    pal = monPal(lv),
    role = monRole(m),
    arm = monArm(m);
  return {
    lv,
    pal,
    role,
    arm,
    esq: MON2.esq[pal - 1] + (role === 'n' ? 0 : role === 'm' ? 1 : arm >= 2 ? 1 : 3),
    att: MON2.hit[pal - 1] + (role === 'n' ? 0 : 1),
    pv: Math.max(1, Math.round(+m.pv || 1)),
    pa: MON2.pa[role],
    rea: MON2.rea[role],
  };
}
const roleName = r => ({ n: L2('normal', 'normal'), m: L2('mini-boss', 'mini-boss'), b: L2('boss', 'boss') })[r] || '';
function abbr(n) {
  n = String(n);
  const w = n
    .replace(/[^A-Za-zÀ-ÿ ]/g, '')
    .split(' ')
    .filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}
const DEF = [
  [['Kobold', 'Kobold'], 'humanoid', '1/8', 12, 5, 'montagne donjon'],
  [['Bandit', 'Bandit'], 'humanoid', '1/8', 12, 11, 'prairie foret desert'],
  [['Goblin', 'Gobelin'], 'humanoid', '1/4', 15, 7, 'foret montagne donjon'],
  [['Skeleton', 'Squelette'], 'undead', '1/4', 13, 13, 'donjon'],
  [['Zombie', 'Zombi'], 'undead', '1/4', 8, 22, 'donjon marais'],
  [['Wolf', 'Loup'], 'beast', '1/4', 13, 11, 'foret neige prairie'],
  [['Hobgoblin', 'Hobgobelin'], 'humanoid', '1/2', 18, 11, 'prairie foret'],
  [['Orc', 'Orc'], 'humanoid', '1/2', 13, 15, 'montagne prairie'],
  [['Gnoll', 'Gnoll'], 'humanoid', '1/2', 15, 22, 'prairie desert'],
  [['Imp', 'Diablotin'], 'fiend', '1', 13, 10, 'volcan donjon'],
  [['Ghoul', 'Goule'], 'undead', '1', 12, 22, 'donjon marais'],
  [['Giant Spider', 'Araignée géante'], 'beast', '1', 14, 26, 'foret donjon'],
  [['Dire Wolf', 'Loup sanguinaire'], 'beast', '1', 14, 37, 'foret neige'],
  [['Bugbear', 'Gobelours'], 'humanoid', '1', 16, 27, 'foret donjon'],
  [['Dryad', 'Dryade'], 'fey', '1', 11, 22, 'foret'],
  [['Ogre', 'Ogre'], 'giant', '2', 11, 59, 'montagne foret marais'],
  [['Ochre Jelly', 'Gelée ocre'], 'ooze', '2', 8, 45, 'donjon'],
  [['Gelatinous Cube', 'Cube gélatineux'], 'ooze', '2', 6, 84, 'donjon'],
  [['Owlbear', 'Ours-hibou'], 'monstrosity', '3', 13, 59, 'foret'],
  [['Wight', 'Nécrophage'], 'undead', '3', 14, 45, 'donjon marais'],
  [['Manticore', 'Manticore'], 'monstrosity', '3', 14, 68, 'montagne desert'],
  [['Hell Hound', 'Molosse infernal'], 'fiend', '3', 15, 45, 'volcan'],
  [['Banshee', 'Banshee'], 'undead', '4', 12, 58, 'marais donjon'],
  [['Troll', 'Troll'], 'giant', '5', 15, 84, 'marais montagne foret'],
  [['Fire Elemental', 'Élémentaire de feu'], 'elemental', '5', 13, 102, 'volcan'],
  [['Earth Elemental', 'Élémentaire de terre'], 'elemental', '5', 17, 126, 'montagne donjon'],
  [['Hill Giant', 'Géant des collines'], 'giant', '5', 13, 105, 'prairie montagne'],
  [['Unicorn', 'Licorne'], 'celestial', '5', 12, 67, 'foret'],
  [['Shambling Mound', 'Tertre errant'], 'plant', '5', 15, 136, 'marais foret'],
  [['Chimera', 'Chimère'], 'monstrosity', '6', 14, 114, 'montagne volcan'],
  [['Wyvern', 'Wyverne'], 'dragon', '6', 13, 110, 'montagne'],
  [['Frost Giant', 'Géant du givre'], 'giant', '8', 15, 138, 'neige'],
  [['Hydra', 'Hydre'], 'monstrosity', '8', 15, 172, 'marais'],
  [['Treant', 'Sylvanien'], 'plant', '9', 16, 138, 'foret'],
  [['Stone Golem', 'Golem de pierre'], 'construct', '10', 17, 178, 'donjon'],
  [['Young Red Dragon', 'Jeune dragon rouge'], 'dragon', '10', 18, 178, 'volcan montagne'],
  [['Vampire', 'Vampire'], 'undead', '13', 16, 144, 'donjon'],
  [['Adult Red Dragon', 'Dragon rouge adulte'], 'dragon', '17', 19, 256, 'volcan montagne'],
  [['Balor', 'Balor'], 'fiend', '19', 19, 262, 'volcan'],
  [['Lich', 'Liche'], 'undead', '21', 17, 135, 'donjon'],
  [['Tarrasque', 'Tarasque'], 'monstrosity', '30', 25, 676, 'prairie montagne'],
].map((r, i) => ({
  id: 'd' + i,
  n: r[0],
  type: r[1],
  fp: r[2],
  ca: r[3],
  pv: r[4],
  hab: r[5].split(' '),
  no: '',
  init: [
    2, 1, 2, 2, -2, 2, 1, 1, 1, 3, 2, 3, 2, 2, 1, -1, -2, -4, 1, 2, 3, 1, 2, 1, 3, -1, -1, 2, -1, 0, 0, -1, 1, -1, -1,
    0, 4, 0, 2, 3, 0,
  ][i],
}));
let MON;
// A monster token saved before rules v2 (Major threshold, Vitality boxes) gets the v2 numbers of its monster:
// Evasion, armour per die and hit points, the share of boxes lost kept as a share of hit points.
// Called by applyState (05-state.js), which can run before this file: MON is then not ready yet and it waits.
function tokV2(k) {
  if (!k || !k.mid || !('maj' in k)) return;
  const m = MON.find(x => x.id === k.mid);
  delete k.maj;
  delete k.sev;
  if (!m) return;
  const v = conv(m),
    share = k.hpMax > 0 ? Math.max(0, Math.min(1, (+k.hp || 0) / k.hpMax)) : 1;
  Object.assign(k, { esq: v.esq, arm: v.arm, hpMax: v.pv, hp: Math.round(v.pv * share) });
}
function tokensV2() {
  try {
    if (!MON) return;
  } catch (e) {
    return;
  }
  for (const k of tokens) tokV2(k);
}
// monsters the GM chose to show in the players' bestiary
const REV = new Set(lsGet('luparis-best-rev', []) || []);
function revToggle(id) {
  if (REV.has(id)) REV.delete(id);
  else REV.add(id);
  lsSet('luparis-best-rev', [...REV]);
  if (typeof mpPush === 'function') mpPush();
  renderB();
}
// what the players receive: only revealed monsters, without the GM's notes
function revList() {
  return MON.filter(m => REV.has(m.id)).map(m => {
    const o = { ...m };
    delete o.no;
    delete o.noFr;
    delete o.noEn;
    return o;
  });
}
let PBEST = [];
function renderPBest() {
  const el = document.getElementById('pbest');
  if (!el) return;
  el.hidden = MP.role !== 'player';
  if (el.hidden) return;
  el.innerHTML = `<div class="bhead"><h2>${L2('Bestiary', 'Bestiaire')}</h2><span class="small">${PBEST.length ? t('count')(PBEST.length, PBEST.length) : ''}</span></div>${
    PBEST.length
      ? `<div class="pbl">${PBEST.map(
          m =>
            `<button type="button" class="pbc" data-pbs="${esc(m.id)}"><b>${esc(tr(m.n))}</b><span class="small">${esc(tyName(m.type))} · ${lang === 'fr' ? 'FP' : 'CR'} ${esc(m.fp)}</span></button>`,
        ).join('')}</div>`
      : `<p class="small">${L2('The game master has not shown any creature yet.', "Le MJ n'a encore montré aucune créature.")}</p>`
  }`;
}
document.getElementById('pbest').addEventListener('click', e => {
  const b = e.target.closest('[data-pbs]'),
    m = b && PBEST.find(x => x.id === b.dataset.pbs);
  if (m) monSheet(m);
});
// keeps the monsters the bestiary can draw: an id, a name and a type; habitats always a list
function bestiaryClean(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(
      m =>
        m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        m.id &&
        (typeof m.n === 'string' || Array.isArray(m.n)) &&
        typeof m.type === 'string',
    )
    .map(m => ({ ...m, hab: Array.isArray(m.hab) ? m.hab.filter(h => typeof h === 'string') : [] }));
}

function loadMon() {
  try {
    const d = lsGet('luparis-bestiary-v2', null);
    if (Array.isArray(d)) return bestiaryClean(d);
  } catch (e) {}
  return DEF.map(m => ({ ...m, hab: [...m.hab] }));
}
MON = loadMon();
tokensV2();
let SRD = [];
function mergeSrd(force) {
  if (!SRD.length) return 0;
  let n = 0;
  for (const x of SRD) {
    const en = x.n[0],
      d = MON.find(m => m.id === x.id || (Array.isArray(m.n) ? m.n[0] : m.n) === en);
    if (d) {
      if (String(d.id).startsWith('d') && !d.noen) {
        d.sz = x.sz;
        d.noen = x.noen;
        if (!d.no) d.no = x.no;
      }
      continue;
    }
    MON.push({ ...x, hab: [...x.hab] });
    n++;
  }
  return n;
}
// rules v2 (12 December): the SRD copies kept in the browser get the new notes (attacks in v2 terms) once.
// A monster the GM edited (it has its own attack list) keeps its text.
function srdRefresh() {
  let n = 0;
  for (const d of MON) {
    if ('atk' in d) continue;
    const en = Array.isArray(d.n) ? d.n[0] : d.n,
      x = SRD.find(s => s.id === d.id || s.n[0] === en);
    if (!x) continue;
    d.no = x.no;
    d.noen = x.noen;
    n++;
  }
  return n;
}
fetch('srd-monsters.json')
  .then(r => (r.ok ? r.json() : []))
  .then(d => {
    if (!Array.isArray(d)) return;
    SRD = d;
    let done = null;
    try {
      done = localStorage.getItem('luparis-srd');
    } catch (e) {}
    if (done !== '2') {
      // '1' = merged before rules v2: the copies get the new notes once; otherwise a first merge
      if (done === '1') srdRefresh();
      else mergeSrd();
      try {
        localStorage.setItem('luparis-srd', '2');
      } catch (e) {}
      saveMon();
    }
    if (typeof fillSel === 'function') {
      fillSel();
      renderB();
    }
  })
  .catch(() => {});
function saveMon() {
  lsSet('luparis-bestiary-v2', MON);
  if (typeof renderPlace === 'function') renderPlace();
}
const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
function fillSel() {
  const types = [...new Set(MON.map(m => m.type))].sort((a, b) => tyName(a).localeCompare(tyName(b), lang));
  const ft = $('ft').value,
    fh = $('fh').value,
    fs = $('fs').value || 'fp';
  $('ft').innerHTML = opt('', t('all')) + types.map(x => opt(x, tyName(x), x === ft)).join('');
  $('types').innerHTML = types.map(x => opt(tyName(x), tyName(x))).join('');
  $('fh').innerHTML =
    opt('', t('all')) +
    ORDER.filter(k => k !== 'gen')
      .map(k => opt(k, tr(B[k].n), k === fh))
      .join('');
  $('fs').innerHTML = ['fp', 'n', 'type', 'pv'].map(k => opt(k, t('s_' + k), k === fs)).join('');
  const hc = [...$('mhab').querySelectorAll('input:checked')].map(c => c.value);
  $('mhab').innerHTML = ORDER.filter(k => k !== 'gen')
    .map(
      k => `<label><input type="checkbox" value="${k}"${hc.includes(k) ? ' checked' : ''}>${esc(tr(B[k].n))}</label>`,
    )
    .join('');
}
$('fmin').innerHTML = FPS.map(f => opt(f, f, f === '0')).join('');
$('fmax').innerHTML = FPS.map(f => opt(f, f, f === '30')).join('');
$('mfp').innerHTML = FPS.map(f => opt(f, f, f === '1')).join('');
function fillSz() {
  const v = $('msz').value || 'M';
  if (!t('szn')) return;
  $('msz').innerHTML = SZK.map(k => opt(k, t('szn')[k], k === v)).join('');
}
fillSz();

var BDIRTY = false;
function renderB() {
  if ($('v-bestiaire').hidden) {
    BDIRTY = true;
    return;
  }
  BDIRTY = false;
  const q = $('q').value.trim().toLowerCase(),
    ft = $('ft').value,
    fh = $('fh').value,
    lo = fpNum($('fmin').value),
    hi = fpNum($('fmax').value),
    s = $('fs').value;
  let L = MON.filter(
    m =>
      (!ft || m.type === ft) &&
      (!fh || m.hab.includes(fh)) &&
      fpNum(m.fp) >= lo &&
      fpNum(m.fp) <= hi &&
      (!q || ([].concat(m.n).join(' ') + ' ' + tyName(m.type) + ' ' + noT(m)).toLowerCase().includes(q)),
  );
  const nm = m => tr(m.n);
  L.sort(
    s === 'n'
      ? (a, b) => nm(a).localeCompare(nm(b), lang)
      : s === 'type'
        ? (a, b) => tyName(a.type).localeCompare(tyName(b.type), lang) || fpNum(a.fp) - fpNum(b.fp)
        : s === 'pv'
          ? (a, b) => a.pv - b.pv
          : (a, b) => fpNum(a.fp) - fpNum(b.fp) || nm(a).localeCompare(nm(b), lang),
  );
  $('bcount').textContent = t('count')(L.length, MON.length);
  $('bt').tBodies[0].innerHTML = L.length
    ? L.map(m => {
        const v = conv(m);
        return `<tr><td><b>${esc(nm(m))}</b>${noT(m) ? `<div class="small">${esc(noT(m))}</div>` : ''}</td><td>${esc(tyName(m.type))}<div class="small">${esc(t('szn')[monSz(m)] || '')}</div></td><td class="r">${esc(m.fp)}<div class="small" title="${esc(L2('Level and tier (rules v2, proposal)', 'Niveau et palier (règles v2, proposition)'))}">${L2('lv', 'niv.')} ${v.lv} · ${esc(tr(TIERS[v.pal - 1]))}${v.role !== 'n' ? ' · ' + esc(roleName(v.role)) : ''}</div></td><td>${m.hab.map(h => (B[h] ? `<span class="tag">${esc(tr(B[h].n))}</span>` : '')).join('')}</td><td class="r">${v.esq}</td><td class="r">${v.arm}</td><td class="r">${v.pv}</td><td class="r"><div class="acts"><button class="go" data-place="${esc(m.id)}">${t('place')}</button><button data-sheet="${esc(m.id)}">${L2('Sheet', 'Fiche')}</button><button data-rev="${esc(m.id)}" class="ico${REV.has(m.id) ? ' on' : ''}" title="${REV.has(m.id) ? L2("Shown in the players' bestiary", 'Montré dans le bestiaire des joueurs') : L2("Show in the players' bestiary", 'Montrer dans le bestiaire des joueurs')}" aria-label="${L2('Show to players', 'Montrer aux joueurs')}" aria-pressed="${REV.has(m.id)}">👁</button><button data-edit="${esc(m.id)}" class="ico" title="${esc(t('edit'))}" aria-label="${esc(t('edit'))}">✎</button><button data-del="${esc(m.id)}" class="ico" title="${esc(t('del'))}" aria-label="${esc(t('del'))}">🗑</button></div></td></tr>`;
      }).join('')
    : `<tr><td colspan="8" class="empty">${t('none')}</td></tr>`;
}
for (const id of ['q', 'ft', 'fh', 'fmin', 'fmax', 'fs']) $(id).addEventListener('input', renderB);
$('bt').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.dataset.place || b.dataset.edit || b.dataset.del || b.dataset.sheet || b.dataset.rev,
    m = MON.find(x => x.id === id);
  if (!m) return;
  if (b.dataset.rev) {
    revToggle(m.id);
    return;
  }
  if (b.dataset.sheet) {
    monSheet(m);
    return;
  }
  if (b.dataset.place) {
    uiSet({ placing: m });
    location.hash = '#carte';
    setTool('place');
  } else if (b.dataset.edit) {
    $('mid').value = m.id;
    $('mn').value = nm0(m);
    $('mty').value = tyName(m.type);
    $('mfp').value = m.fp;
    $('msz').value = monSz(m);
    $('mca').value = m.ca;
    $('marm').value = Number.isInteger(m.arm) ? String(m.arm) : '';
    $('mrole').value = MROLES.includes(m.role) ? m.role : '';
    $('mpv').value = m.pv;
    $('min').value = m.init || 0;
    $('mno').value = noT(m);
    $('mdesc').value = m.desc || '';
    $('mtr').value = (m.tr || []).map(x => x[0] + ' : ' + x[1]).join('\n');
    atkFill(monAtk(m));
    for (const c of $('mhab').querySelectorAll('input')) c.checked = m.hab.includes(c.value);
    $('addsum').textContent = t('editing') + tr(m.n);
    $('addbox').open = true;
    prev();
    $('mn').focus();
  } else if (b.dataset.del) {
    if (b.dataset.armed) {
      MON = MON.filter(x => x.id !== id);
      saveMon();
      fillSel();
      renderB();
    } else {
      b.dataset.armed = '1';
      b.textContent = t('confirm');
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.armed;
          b.textContent = t('del');
        }
      }, 3000);
    }
  }
});
// the form's armour and role: empty = automatic (armour from the D&D AC and Dex, role boss for a legendary creature)
function fillArmRole() {
  const a = $('marm').value,
    r = $('mrole').value;
  $('marm').innerHTML =
    opt('', L2('auto (from AC)', 'auto (depuis la CA)'), a === '') +
    [0, 1, 2, 3].map(n => opt(String(n), String(n), a === String(n))).join('');
  $('mrole').innerHTML = opt('', L2('auto', 'auto'), r === '') + MROLES.map(k => opt(k, roleName(k), r === k)).join('');
}
fillArmRole();
function formMon() {
  const old = MON.find(x => x.id === $('mid').value);
  return {
    fp: $('mfp').value,
    ca: +$('mca').value || 0,
    pv: +$('mpv').value || 1,
    init: +$('min').value || 0,
    arm: $('marm').value === '' ? undefined : +$('marm').value,
    role: $('mrole').value || undefined,
    noen: old && !$('mrole').value ? old.noen : '',
    no: old && !$('mrole').value ? old.no : '',
  };
}
function prev() {
  $('mprev').textContent = t('prev')(conv(formMon()));
}
for (const id of ['mfp', 'mca', 'mpv', 'min', 'marm', 'mrole']) $(id).addEventListener('input', prev);
function resetForm() {
  $('mf').reset();
  fillSz();
  fillArmRole();
  atkFill([]);
  $('mid').value = '';
  $('addsum').textContent = t('add');
  prev();
}
$('mcancel').onclick = resetForm;
function atkRow(a) {
  a = a || { n: '', k: 1, ab: 3, nd: 1, dd: 8, mod: 3 }; // rules v2: a Novice's value, to hit and on the damage
  const sel = (cls, vals, v, fmt) =>
      `<select class="${cls}" aria-label="${cls}">${vals.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${fmt(x)}</option>`).join('')}</select>`,
    rg = (a2, b2) => Array.from({ length: b2 - a2 + 1 }, (_, i) => a2 + i);
  return `<div class="arow"><input class="an" value="${esc(a.n)}" placeholder="${L2('Attack name', "Nom de l'attaque")}" aria-label="${L2('Attack name', "Nom de l'attaque")}">${sel('ak', rg(1, 4), a.k, x => '×' + x)}${sel('ab', rg(-2, 20), a.ab, x => L2('hit ', 'att. ') + sgn(x))}${sel('nd', rg(1, 10), a.nd, x => x)}${sel('dd', [4, 6, 8, 10, 12], a.dd, x => 'd' + x)}${sel('mod', rg(-5, 15), a.mod, x => (x ? sgn(x) : '+0'))}<button type="button" class="adel" aria-label="${L2('Remove', 'Retirer')}">×</button></div>`;
}
function atkFill(list) {
  $('matk').innerHTML =
    `<span class="small">${L2('Attacks (clickable on the map)', 'Attaques (cliquables sur la carte)')}</span><div class="arows">${(list || []).map(atkRow).join('')}</div><button type="button" id="matk_add">${L2('Add an attack', 'Ajouter une attaque')}</button>`;
}
function atkRead() {
  return [...$('matk').querySelectorAll('.arow')]
    .map(r => ({
      n: r.querySelector('.an').value.trim().slice(0, 40),
      k: +r.querySelector('.ak').value,
      ab: +r.querySelector('.ab').value,
      nd: +r.querySelector('.nd').value,
      dd: +r.querySelector('.dd').value,
      mod: +r.querySelector('.mod').value,
    }))
    .filter(a => a.n);
}
$('matk').addEventListener('click', e => {
  if (e.target.id === 'matk_add') {
    $('matk').querySelector('.arows').insertAdjacentHTML('beforeend', atkRow());
    const ins = $('matk').querySelectorAll('.an');
    ins[ins.length - 1].focus();
  } else if (e.target.classList.contains('adel')) e.target.closest('.arow').remove();
});
function monAtk(m) {
  return m && Array.isArray(m.atk) && m.atk.length ? m.atk : parseAtk((m ? noT(m) : '') || '');
}
atkFill([]);

$('mf').addEventListener('submit', e => {
  e.preventDefault();
  const tyIn = $('mty').value.trim(),
    tyKey = Object.keys(TY).find(k => TY[k].some(x => x.toLowerCase() === tyIn.toLowerCase())) || tyIn;
  const old = MON.find(x => x.id === $('mid').value),
    nIn = $('mn').value.trim(),
    nVal = old && Array.isArray(old.n) && nIn === tr(old.n) ? old.n : nIn;
  const m = {
    id: $('mid').value || 'u' + Date.now().toString(36),
    n: nVal,
    type: tyKey,
    fp: $('mfp').value,
    sz: $('msz').value || 'M',
    ca: +$('mca').value,
    pv: +$('mpv').value,
    init: Math.max(-5, Math.min(15, +$('min').value || 0)),
    arm: $('marm').value === '' ? undefined : Math.max(0, Math.min(3, +$('marm').value | 0)),
    role: MROLES.includes($('mrole').value) ? $('mrole').value : undefined,
    hab: [...$('mhab').querySelectorAll('input:checked')].map(c => c.value),
    no: $('mno').value.trim(),
    atk: atkRead(),
    desc: $('mdesc').value.trim().slice(0, 2000),
    tr: trParse($('mtr').value),
  };
  if (!m.n || !m.type) return;
  const i = MON.findIndex(x => x.id === m.id);
  if (i >= 0) MON[i] = Object.assign({}, MON[i], m);
  else MON.push(m);
  saveMon();
  fillSel();
  renderB();
  resetForm();
  $('impmsg').textContent = '';
});
$('exp').onclick = () => {
  const txt = JSON.stringify(MON);
  navigator.clipboard.writeText(txt).then(
    () => {
      $('impmsg').textContent = T[lang].copied;
    },
    () => {
      $('imp').value = txt;
      $('imp').select();
      $('impmsg').textContent = T[lang].copy_no;
    },
  );
};
$('impb').onclick = () => {
  try {
    const d = JSON.parse($('imp').value);
    if (!Array.isArray(d)) throw 0;
    const L = d
      .filter(m => m && m.n && m.type)
      .map((m, i) => ({
        id: String(m.id || 'i' + i + Date.now().toString(36)),
        n: Array.isArray(m.n) ? m.n.map(String).slice(0, 2) : String(m.n),
        type: String(m.type),
        fp: FPS.includes(String(m.fp)) ? String(m.fp) : '1',
        ca: +m.ca || 10,
        pv: +m.pv || 1,
        init: Math.max(-5, Math.min(15, +m.init || 0)),
        ...(Number.isInteger(m.arm) && m.arm >= 0 && m.arm <= 3 ? { arm: m.arm } : {}),
        ...(MROLES.includes(m.role) ? { role: m.role } : {}),
        hab: Array.isArray(m.hab) ? m.hab.filter(h => B[h]) : [],
        no: String(m.no || ''),
      }));
    if (!L.length) throw 0;
    MON = L;
    saveMon();
    fillSel();
    renderB();
    $('impmsg').textContent = T[lang].imported(L.length);
  } catch (e) {
    $('impmsg').textContent = T[lang].bad;
  }
};
$('reset').onclick = e => {
  const b = e.currentTarget;
  if (b.dataset.armed) {
    MON = DEF.map(m => ({ ...m, hab: [...m.hab] }));
    mergeSrd();
    saveMon();
    fillSel();
    renderB();
    b.textContent = t('reset');
    delete b.dataset.armed;
    $('impmsg').textContent = T[lang].restored;
  } else {
    b.dataset.armed = '1';
    b.textContent = t('reset_c');
  }
};
// Fred, 5 December: the Compendium tab holds the rules and the bestiary, the Options tab the preferences and the game
// the players' journal became the Wiki (Fred, 10 December), which lives in the World view since 12 December
// (Fred: « Monde » like LegendKeeper, the lore beside the map): #wiki and the old #journal open it there
const VIEW_ALIAS = { compendium: 'regles', options: 'multijoueur', journal: 'monde', wiki: 'monde' };
function activeView() {
  const h = location.hash.slice(1),
    key = VIEW_ALIAS[h] || h;
  // no tab in the address: the world map (WEB-016); a table display window always shows the board
  return $('v-' + key)?.classList.contains('view') ? key : TABLE_DISPLAY ? 'carte' : 'monde';
}
function route() {
  const v = activeView();
  if (v === 'monde') initWorld();
  for (const view of document.querySelectorAll('section.view')) view.hidden = view.id !== 'v-' + v;
  if (v === 'bestiaire' && BDIRTY) renderB();
  if (v === 'regles') rules();
  // the scene (#carte) is a view of the World tab (Fred, 5 December: no Play tab)
  const tab = v === 'carte' ? 'monde' : v === 'bestiaire' ? 'regles' : v;
  for (const a of document.querySelectorAll('.cswitch a')) a.classList.toggle('on', a.dataset.cv === v);
  for (const a of document.querySelectorAll('.tabs a'))
    (a.toggleAttribute('aria-current', a.dataset.v === tab),
      a.dataset.v === tab && a.setAttribute('aria-current', 'page'));
  if (v === 'carte') {
    requestAnimationFrame(layout);
    if (placing) requestAnimationFrame(() => stage.scrollIntoView({ block: 'center' }));
    else window.scrollTo(0, 0);
  } else window.scrollTo(0, 0);
}
