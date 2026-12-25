window.addEventListener('hashchange', route);
Object.assign(T.en, {
  tab_sheet: 'Character',
  sk_name: 'Name',
  sk_people: 'People',
  sk_xp: 'Level (1 to 30)',
  sk_level: 'Level',
  sk_tier: 'Tier',
  sk_don: 'Talents',
  sk_matrix: 'Matrix of Intents',
  sk_schools: 'Schools of magic',
  sk_fams: 'Weapon families and Apex',
  sk_def: 'Defense',
  sk_armor: 'Armor',
  sk_shield: 'Shield',
  sk_eva: 'Evasion',
  sk_armv: 'Armor, per damage die',
  sk_init: 'Initiative',
  sk_res: 'Hit points and resources',
  sk_vit: 'Vitality',
  sk_hp: 'Hit points',
  sk_st: 'Stamina',
  sk_short: 'Short rest',
  sk_long: 'Long rest',
  sk_atk: 'Attacks and spells',
  sk_target: 'Target Evasion',
  sk_attack: 'Attack',
  sk_damage: 'Damage',
  sk_addw: 'Add a weapon',
  sk_wname: 'Weapon name',
  sk_fam: 'Family',
  sk_size: 'Size',
  sk_add: 'Add',
  sk_remove: 'Remove',
  sk_spell: 'basic spell',
  sk_dc: 'DC',
  sk_nospell: 'Take a rank in a school to get its spells.',
  sk_log: 'Rolls',
  sk_nolog: 'Your rolls will show up here.',
  sk_hit: 'Hit',
  sk_miss: 'Miss',
  sk_crit: 'Critical!',
  sk_notes: 'Notes',
  sk_io: 'Save or share the sheet',
  sk_copy: 'Copy the sheet',
  sk_import: 'Import pasted sheet',
  sk_new: 'New character',
  sk_copied: 'Sheet copied.',
  sk_bad: 'This text is not a valid sheet.',
  sk_done: 'Sheet imported.',
  sk_demo: 'Example character: change anything, the sheet recalculates.',
  sk_costs:
    'Rules v2 (10 December 2026, to playtest): no XP to spend. The GM announces each new level; at each level the hit points rise and you make one choice: +1 rank (school, weapon or martial gesture), +1 Mastery (one more damage die), a talent or +1 in an ability. Hit points = Toughness × 10, + Toughness × 2 at each new tier (levels 7, 13, 19, 25). Evasion = 10 + Dexterity + Wisdom; medium armor caps Dexterity at +2, heavy armor removes it. Armor takes off a fixed amount per damage die: light 0, medium 1, heavy 2, large shield +1.',
  sk_fx: n => `effects up to ${n}`,
  sk_unm: 'not mastered',
  sz: {
    one: 'One-handed (d6)',
    poly1: 'Versatile, one hand (d8)',
    poly2: 'Versatile, two hands (d10)',
    two: 'Two-handed (d12)',
  },
  it: ['Power', 'Finesse', 'Resilience'],
  dm: ['Physical', 'Mental', 'Social'],
  hint: {
    P_phy: 'Strength',
    F_phy: 'Dexterity, Evasion',
    R_phy: 'Poison, fatigue, grapple',
    P_men: 'Intelligence, lore',
    F_men: 'Wisdom, Evasion',
    R_men: 'Magic, fear',
    P_soc: 'Intimidation',
    F_soc: 'Persuasion',
    R_soc: 'Influence, charm',
  },
});
Object.assign(T.fr, {
  tab_sheet: 'Personnage',
  sk_name: 'Nom',
  sk_people: 'Peuple',
  sk_xp: 'Niveau (1 à 30)',
  sk_level: 'Niveau',
  sk_tier: 'Palier',
  sk_don: 'Talents',
  sk_matrix: 'Matrice des intentions',
  sk_schools: 'Écoles de magie',
  sk_fams: "Familles d'armes et Apex",
  sk_def: 'Défense',
  sk_armor: 'Armure',
  sk_shield: 'Bouclier',
  sk_eva: 'Esquive',
  sk_armv: 'Armure, par dé de dégâts',
  sk_init: 'Initiative',
  sk_res: 'Points de vie et ressources',
  sk_vit: 'Vitalité',
  sk_hp: 'PV',
  sk_st: 'Souffle',
  sk_short: 'Repos court',
  sk_long: 'Repos long',
  sk_atk: 'Attaques et sorts',
  sk_target: 'Esquive de la cible',
  sk_attack: 'Attaque',
  sk_damage: 'Dégâts',
  sk_addw: 'Ajouter une arme',
  sk_wname: "Nom de l'arme",
  sk_fam: 'Famille',
  sk_size: 'Gabarit',
  sk_add: 'Ajouter',
  sk_remove: 'Retirer',
  sk_spell: 'sort de base',
  sk_dc: 'DD',
  sk_nospell: 'Prends un rang dans une école pour obtenir ses sorts.',
  sk_log: 'Jets',
  sk_nolog: "Tes jets s'afficheront ici.",
  sk_hit: 'Touché',
  sk_miss: 'Raté',
  sk_crit: 'Critique !',
  sk_notes: 'Notes',
  sk_io: 'Sauvegarder ou partager la fiche',
  sk_copy: 'Copier la fiche',
  sk_import: 'Importer la fiche collée',
  sk_new: 'Nouveau personnage',
  sk_copied: 'Fiche copiée.',
  sk_bad: "Ce texte n'est pas une fiche valide.",
  sk_done: 'Fiche importée.',
  sk_demo: "Personnage d'exemple : change ce que tu veux, la fiche recalcule tout.",
  sk_costs:
    "Règles v2 (10 décembre 2026, à playtester) : plus d'XP à dépenser. Le MJ annonce chaque nouveau niveau ; à chaque niveau, les PV montent et on fait un choix : +1 rang (école, arme ou geste martial), +1 Maîtrise (un dé de dégâts de plus), un talent ou +1 dans une caractéristique. PV = Robustesse × 10, + Robustesse × 2 à chaque nouveau palier (niveaux 7, 13, 19, 25). Esquive = 10 + Dextérité + Sagesse ; l'armure intermédiaire plafonne la Dextérité à +2, la lourde la retire. L'armure retire un montant fixe par dé de dégâts : légère 0, intermédiaire 1, lourde 2, grand bouclier +1.",
  sk_fx: n => `effets jusqu'à ${n}`,
  sk_unm: 'non maîtrisée',
  sz: {
    one: 'À une main (d6)',
    poly1: 'Polyvalente, une main (d8)',
    poly2: 'Polyvalente, deux mains (d10)',
    two: 'À deux mains (d12)',
  },
  it: ['Puissance', 'Finesse', 'Résistance'],
  dm: ['physique', 'mentale', 'sociale'],
  dmH: ['Physique', 'Mental', 'Social'],
  hint: {
    P_phy: 'Force',
    F_phy: 'Dextérité, Esquive',
    R_phy: 'Poison, fatigue, étreinte',
    P_men: 'Intelligence, savoir',
    F_men: 'Sagesse, Esquive',
    R_men: 'Magie, peur',
    P_soc: 'Intimidation',
    F_soc: 'Persuasion',
    R_soc: 'Influence, charme',
  },
});
// Rules v2 (Fred, 10–11 December 2026, rules/*.html): no XP to spend any more. Mana and Breath keep the site's
// tables (Fred, 12 December: « le Souffle et le mana restent les mêmes »), read from the ranks.
const MANA = [0, 2, 6, 14, 24, 36],
  STAM = [0, 1, 3, 7, 12, 18];
const INT = ['P', 'F', 'R'],
  DOM = ['phy', 'men', 'soc'];
function talReq(T, c) {
  const q = T.rq;
  if (!q) return true;
  if (q.st) return ((c.st || {})[q.st] || 0) >= q.v;
  if (q.fam) return ((c.fam || {})[q.fam] || 0) >= q.v;
  if (q.sch) return Object.values(c.sch || {}).some(v => v >= q.sch);
  return true;
}
const favMax = c => ((c.tal || {}).pact || 0) + 1,
  debtMax = c => {
    const r = (c.tal || {}).pact || 0;
    return 3 * r + (r >= 3 ? 2 : 0);
  };
// The old sheets kept six stats (rows and columns) and summed them into the cells; v2 keeps the nine cells.
function cellsFromSt(S) {
  return Object.fromEntries(INT.flatMap(i => DOM.map(d => [i + '_' + d, (+S[i] || 0) + (+S[d] || 0)])));
}
function stFromCells(cl) {
  const g = k => +(cl && cl[k]) || 0,
    all = INT.flatMap(i => DOM.map(d => g(i + '_' + d))),
    m = all.reduce((a, b) => a + b, 0) / 9,
    cl3 = v => Math.max(-1, Math.min(3, Math.round(v))),
    S = {};
  for (const i of INT) S[i] = cl3(DOM.reduce((a, d) => a + g(i + '_' + d), 0) / 3 - m / 2);
  for (const d of DOM) S[d] = cl3(INT.reduce((a, i) => a + g(i + '_' + d), 0) / 3 - m / 2);
  return S;
}
// SDIE is generated from the shared Foundry playtest rules by tools/build_site.py.
const SCH = {
  afflux: ['Surge', 'Afflux'],
  // Prisme, the elemental school split from Afflux (Fred, 10 December 2026); its die is d8 until rules.json has it
  prisme: ['Prism', 'Prisme'],
  // the school is named Creuset again (Fred, 10 December 2026, back from Alchimie); its id never changed
  creuset: ['Crucible', 'Creuset'],
  mirage: ['Mirage', 'Mirage'],
  horizon: ['Horizon', 'Horizon'],
  eidolon: ['Eidolon', 'Eidolon'],
  egide: ['Aegis', 'Égide'],
  harmonie: ['Harmony', 'Harmonie'],
};
const FAM = {
  taille: { n: ['Cutting', 'Taille'], c: 'P_phy' },
  estoc: { n: ['Thrusting', 'Estoc'], c: 'F_phy' },
  cont: { n: ['Blunt', 'Contondantes'], c: 'P_phy' },
  hast: { n: ['Polearms', 'Hast'], c: 'P_phy' },
  tir: { n: ['Ranged and thrown', 'Tir et jet'], c: 'F_phy' },
  // Martial arts and natural weapons set no Matrix cell (Fred, 9 December): the gesture chooses it
  martial: {
    n: ['Martial arts', 'Arts martiaux'],
    c: null,
    sz: { one: ['One hand busy', 'Une main occupée'], poly1: ['Both hands free', 'Mains libres'] },
  },
  nat: {
    n: ['Natural weapons', 'Armes naturelles'],
    c: null,
    sz: {
      one: ['Small (claws, beak)', 'Petite (griffes, bec)'],
      poly1: ['Medium (fangs, horns)', 'Moyenne (crocs, cornes)'],
      poly2: ['Large (tail, tusks)', 'Grande (queue, défenses)'],
      two: ['Huge (crushing jaws)', 'Énorme (mâchoire broyante)'],
    },
  },
};
// Weapon-family passives. Target values are optional table inputs, never hidden monster stats.
const WP = {
  taille: ['Sweep', 'Balayage'],
  estoc: ['Weak point', 'Point faible'],
  cont: ['Armor break', 'Fracassement'],
};
const weaponInputs = new Map(),
  weaponStrikes = new Map(),
  sweepUsed = new Map();
const weaponKey = (c, i) => JSON.stringify([c.id, i]);
// the Matrix cell used to attack depends on the situation; by default the family's own
const CELLS = ['P_phy', 'F_phy', 'R_phy', 'P_men', 'F_men', 'R_men', 'P_soc', 'F_soc', 'R_soc'];
// rules v2: every weapon attacks with the character's martial path (a cell chosen at creation), unless the
// player picks another cell for the situation in play
function famCell(c) {
  return CELLS.includes(c.voieM) ? c.voieM : 'P_phy';
}
function weaponCell(c, i) {
  const w = c.weapons[i],
    k = typeof handSel !== 'undefined' && handSel[c.id + '_cell' + i];
  return w && CELLS.includes(k) ? k : famCell(c);
}
function weaponInput(c, i) {
  const key = weaponKey(c, i);
  if (!weaponInputs.has(key)) weaponInputs.set(key, {});
  return weaponInputs.get(key);
}
function weaponNumber(v) {
  if (v == null || String(v).trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
function weaponPassiveText(f) {
  if (f === 'taille')
    return L2(
      'Once per turn: half weapon damage to a second enemy adjacent to the target and within reach, if the same attack meets its Evasion.',
      'Une fois par tour : moitié des dégâts de l’arme à un second ennemi adjacent à la cible et à portée, si le même jet atteint son Esquive.',
    );
  if (f === 'estoc')
    return L2(
      '+rank damage when your attack exceeds the target’s Evasion by at least 5.',
      '+rang aux dégâts si ton jet dépasse l’Esquive de la cible d’au moins 5.',
    );
  if (f === 'cont')
    return L2(
      'Ignore up to 2 of the target’s armor (old system, to review with rules v2).',
      'Ignore jusqu’à 2 points de l’armure de la cible (ancien système, à revoir avec les règles v2).',
    );
  return '';
}
function sweepTurn() {
  const o = INI.o[INI.cur];
  return o ? JSON.stringify([INI.round, o.id]) : 'manual';
}
function weaponPassiveHTML(c, i, w, tier, hand = false) {
  if (!tier || !WP[w.f]) return '';
  const q = weaponInput(c, i),
    key = esc(weaponKey(c, i));
  const field = (k, label) =>
    `<label><span>${label}</span><input type="number" min="0" step="1" style="width:4.5em" data-wp-key="${key}" data-wp-field="${k}" value="${esc(q[k] ?? '')}" placeholder="—"></label>`;
  return `<div class="small"><b>${tr(WP[w.f])}</b> · ${weaponPassiveText(w.f)}</div><div class="row" style="flex-wrap:wrap">${!hand && w.f !== 'cont' ? field('target', L2('Target Evasion', 'Esquive cible')) : ''}${!hand && w.f === 'taille' ? field('second', L2('Second enemy Evasion (adjacent, in reach)', 'Esquive du second ennemi (adjacent, à portée)')) : ''}${w.f === 'cont' ? field('armor', L2('Target armor', 'Armure cible')) : ''}${!hand && w.f === 'taille' && !INI.o.length ? `<button type="button" data-wp-reset="${esc(c.id)}">${L2('New turn', 'Nouveau tour')}</button>` : ''}</div>`;
}
document.addEventListener('input', e => {
  const { wpKey, wpField } = e.target.dataset || {};
  if (wpKey && ['target', 'second', 'armor'].includes(wpField) && weaponInputs.has(wpKey))
    weaponInputs.get(wpKey)[wpField] = e.target.value;
});
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-wp-reset]');
  if (!b || INI.o.length) return;
  sweepUsed.delete(b.dataset.wpReset);
});
// A natural 1 misses; a natural 20 hits, but the secondary target still needs a sufficient total.
// Rules v2: 1 to 3 under the target's Evasion is a gray hit, for half damage.
function hitGray(r, total, target) {
  return r !== 1 && r !== 20 && target != null && total < target && total >= target - 3;
}
function weaponOutcome(f, tier, r, total, target, second) {
  const gray = hitGray(r, total, target);
  const hit = r !== 1 && (r === 20 || (target != null && total >= target) || gray);
  const missed = r === 1 || (r !== 20 && target != null && total < target - 3);
  return {
    hit,
    missed,
    gray,
    crit: r === 20,
    weak: !!(tier && f === 'estoc' && hit && !gray && target != null && total - target >= 5),
    // the passives need a clean hit: a gray hit only does half damage
    sweep: !!(tier && f === 'taille' && hit && !gray && second != null && total >= second),
  };
}
function weaponAttack(c, i, target) {
  const w = c.weapons[i],
    tier = c.fam[w.f] || 0,
    q = weaponInput(c, i),
    cell = weaponCell(c, i),
    ab = c.cells[cell] || 0,
    r = dRoll(20),
    total = r + ab,
    result = weaponOutcome(w.f, tier, r, total, weaponNumber(target), weaponNumber(q.second));
  weaponStrikes.set(weaponKey(c, i), { ...result, f: w.f, n: w.n, s: w.s, turn: sweepTurn(), cell });
  const status = result.crit
    ? ` <span class="cr">${t('sk_crit')}</span>`
    : result.missed
      ? ` <span class="ko">${t('sk_miss')}</span>`
      : result.gray
        ? ` · ${L2('Gray hit, half damage', 'Touche grise, moitié des dégâts')}`
        : result.hit
          ? ` · ${t('sk_hit')}`
          : '';
  const bonus = result.weak
    ? ` · ${tr(WP.estoc)} +${tier}`
    : result.sweep && sweepUsed.get(c.id) !== sweepTurn()
      ? ` · ${tr(WP.taille)}`
      : '';
  return `${esc(w.n)} · ${esc(cellName(cell))} · d20 (${r}) ${sgn(ab)} = <b>${total}</b>${status}${bonus}`;
}
function weaponArmorReduction(armor) {
  return armor == null ? null : Math.min(2, Math.max(0, armor));
}
function weaponDamage(c, i) {
  const w = c.weapons[i],
    tier = c.fam[w.f] || 0,
    key = weaponKey(c, i),
    previous = weaponStrikes.get(key),
    strike = previous && previous.f === w.f && previous.n === w.n && previous.s === w.s ? previous : null;
  weaponStrikes.delete(key);
  // rules v2: damage = Mastery dice (the character's, not the weapon's rank) + the cell rolled for the attack;
  // a natural 20 doubles the dice, a gray hit halves the total
  const d = SZ[w.s] || 6,
    mod = c.cells[strike && strike.cell ? strike.cell : weaponCell(c, i)] || 0,
    n = maiOf(c) * (strike && strike.crit ? 2 : 1),
    rs = Array.from({ length: n }, () => dRoll(d)),
    // Point faible adds a flat bonus equal to the rank, never doubled (Fred, 9 December: was one more die)
    weak = tier && strike && strike.weak ? tier : 0,
    full = Math.max(0, rs.reduce((a, b) => a + b, 0) + mod + weak),
    gray = !!(strike && strike.gray),
    total = gray ? Math.floor(full / 2) : full;
  let h = `${esc(w.n)} · ${n}d${d}${mod ? sgn(mod) : ''}${weak ? '+' + weak : ''} [${rs.join(', ')}] = <b>${total}</b>${gray ? ` (${L2('gray hit, half of', 'touche grise, moitié de')} ${full})` : ''}`;
  if (strike && strike.missed) return h + ` · ${t('sk_miss')}`;
  if (weak) h += ` · ${tr(WP.estoc)} (+${weak})`;
  else if (tier && w.f === 'estoc')
    h += ` · ${tr(WP.estoc)} ${L2('if the roll beat Evasion by 5', "si le jet dépassait l'Esquive de 5")} : +${tier}`;
  if (tier && w.f === 'taille' && !(strike && strike.sweep))
    h += ` · ${tr(WP.taille)} : <b>${Math.max(0, Math.floor(total / 2))}</b> ${L2('to a second adjacent enemy the roll reaches', 'à un second ennemi adjacent que le jet atteint')}`;
  if (tier && strike && strike.sweep && strike.turn === sweepTurn() && sweepUsed.get(c.id) !== strike.turn) {
    sweepUsed.set(c.id, strike.turn);
    h += ` · ${tr(WP.taille)}: <b>${Math.max(0, Math.floor(total / 2))}</b> ${L2('damage to the second enemy', 'dégâts au second ennemi')}`;
  }
  if (tier && w.f === 'cont') {
    const reduction = weaponArmorReduction(weaponNumber(weaponInput(c, i).armor));
    h += ` · ${tr(WP.cont)}: ${reduction == null ? L2('ignore up to 2 armor', 'ignore jusqu’à 2 d’armure') : L2('armor', 'armure') + ' −' + reduction}`;
  }
  return h;
}
function szLabel(f, k) {
  const o = FAM[f] && FAM[f].sz;
  return o ? (o[k] ? tr(o[k]) : '') : T[lang].sz[k];
}
function szKeys(f) {
  const o = FAM[f] && FAM[f].sz;
  return o ? Object.keys(o) : Object.keys(SZ);
}
const SZ = { one: 6, poly1: 8, poly2: 10, two: 12 };
// Versatile weapons are added once and get two lines, one hand and two hands (Fred, 9 December).
// The two lines stay ordinary entries (poly1 then poly2, same name and family), so saves and the
// multiplayer copy keep working; removing one removes its twin.
function addKeys(f) {
  return FAM[f] && FAM[f].sz ? szKeys(f) : ['one', 'poly', 'two'];
}
function addLabel(f, k) {
  return k === 'poly'
    ? L2('Versatile (d8 one hand, d10 two hands)', 'Polyvalente (d8 à une main, d10 à deux mains)')
    : szLabel(f, k) + ` (d${SZ[k]})`;
}
function polyTwin(list, i) {
  const w = list[i],
    j = w && w.s === 'poly1' ? i + 1 : w && w.s === 'poly2' ? i - 1 : -1,
    o = list[j];
  return o && o.n === w.n && o.f === w.f && o.s === (w.s === 'poly1' ? 'poly2' : 'poly1') && !(FAM[w.f] || {}).sz
    ? j
    : -1;
}
// [name, old armor value (kept for the order of the list), weight: l light, m medium, h heavy]
const ARM = {
  none: [['None', 'Aucune'], 0, 'l'],
  cuir: [['Leather', 'Cuir'], 1, 'l'],
  clou: [['Studded leather', 'Cuir clouté'], 2, 'l'],
  chem: [['Chain shirt', 'Chemise de mailles'], 3, 'm'],
  cuira: [['Breastplate, scale', 'Cuirasse, écailles'], 4, 'm'],
  demi: [['Half plate', 'Demi-plate'], 5, 'm'],
  cotte: [['Chain mail', 'Cotte de mailles'], 6, 'h'],
  clib: [['Splint', 'Clibanion'], 7, 'h'],
  harn: [['Plate', 'Harnois'], 8, 'h'],
};
const ARMW = { l: ['light', 'légère'], m: ['medium', 'intermédiaire'], h: ['heavy', 'lourde'] };
// [name, Evasion bonus, armor per damage die]. Rules v2: the large shield adds 1 per die; the small shields give
// Evasion (Fred, 12 December; numbers provisional: buckler and round +1, heater +2); the tower shield counts as a
// large one.
const SHD = {
  none: [['None', 'Aucun'], 0, 0],
  bocle: [['Buckler', 'Bocle'], 1, 0],
  rond: [['Small shield', 'Rondache'], 1, 0],
  ecu: [['Heater shield', 'Écu'], 2, 0],
  grand: [['Large shield', 'Grand bouclier'], 0, 1],
  pavois: [['Tower shield', 'Pavois'], 0, 1],
};
// "+2 Evasion" or "+1 armor per die": what a shield adds
function shdBonus(sh) {
  return sh[2]
    ? `+${sh[2] * HERO.shieldPerDie} ${L2('armor per die', 'armure par dé')}`
    : sh[1]
      ? `+${sh[1]} ${L2('Evasion', 'Esquive')}`
      : '';
}
// ---- Rules v2 of the sheet (Fred, 10–11 December 2026; numbers in rules.json › hero, shared with Foundry) ----
// Level 1 to 30 in five tiers of six; the GM announces it. It is still kept as c.xp = level × 100, so that the
// campaign XP of the GM, the online rows and the old sheets keep working (level = XP ÷ 100, as before).
const LVL_MAX = 30,
  RV = 2,
  ROB = [2, 3, 4],
  TIERS = [
    ['Novice', 'Novice'],
    ['Adept', 'Adepte'],
    ['Master', 'Maître'],
    ['Legend', 'Légende'],
    ['Myth', 'Mythe'],
  ];
function lvl(c = C) {
  return Math.min(LVL_MAX, Math.max(1, Math.floor((+c.xp || 0) / 100)));
}
function tierOf(L) {
  return Math.min(5, Math.max(1, Math.ceil(L / 6)));
}
// proposal of 10 December, not decided: a cell up to +3 (Novice, Adept), +4 (Master, Legend), +5 (Myth)
function cellCap(c = C) {
  return [3, 3, 4, 4, 5][tierOf(lvl(c)) - 1];
}
// Mastery = number of damage dice, at least 1 (proposal: at most tier + 1)
function maiOf(c) {
  return Math.max(1, Math.round(+c.mai || 0));
}
// Toughness 2, 3 or 4, paid from the 5 creation points (Fred, 12 December: 3 costs 1, 4 costs 2); an old sheet
// that has none counts 3 and asks for it
function robOf(c) {
  return ROB.includes(+c.rob) ? +c.rob : 3;
}
// An old sheet (thresholds, boxes, XP purchases) becomes a v2 sheet without losing anything it can keep:
// the same nine cells (Fred, 12 December: « la matrice reste la même »), the same ranks, weapons, armor, talents
// and gear. Mastery = its best old Tier (its damage dice), the martial path = the cell its best weapon used,
// the spell path = Mental Power (the old spell cell). Wounds were counted in boxes: they are healed. The whole
// list as it was is kept once in luparis-chars-v1 (Options › backup) before any change.
function charV2(c) {
  if (!c || c.rv === RV) return false;
  c.cells = c.st && typeof c.st === 'object' ? cellsFromSt(c.st) : Object.assign({}, c.cells);
  for (const k of CELLS) c.cells[k] = Math.round(+c.cells[k] || 0);
  c.sch = Object.assign(Object.fromEntries(Object.keys(SCH).map(k => [k, 0])), c.sch || {});
  c.fam = Object.assign(Object.fromEntries(Object.keys(FAM).map(k => [k, 0])), c.fam || {});
  const tiers = [...Object.values(c.sch), ...Object.values(c.fam), c.apex || 0].map(v => +v || 0);
  c.mai = Math.max(1, ...tiers);
  const best = Object.keys(FAM)
    .filter(k => c.fam[k] > 0 && FAM[k].c)
    .sort((a, b) => c.fam[b] - c.fam[a])[0];
  c.voieM = best ? FAM[best].c : (c.cells.F_phy || 0) > (c.cells.P_phy || 0) ? 'F_phy' : 'P_phy';
  c.voieS = 'P_men';
  if (c.used) c.used.hp = 0;
  // an old sheet never chose its Toughness: it spent its points on the cells already, so it is asked again
  delete c.rob;
  delete c.st;
  delete c.dv;
  c.rv = RV;
  return true;
}
const blankC = () => ({
  id: tid(),
  rv: RV,
  camp: '',
  name: '',
  people: '',
  xp: 150,
  rob: 2,
  cells: Object.fromEntries(CELLS.map(k => [k, 0])),
  mai: 1,
  voieS: 'P_men',
  voieM: 'P_phy',
  tal: {},
  sf: [],
  stances: [],
  sch: Object.fromEntries(Object.keys(SCH).map(k => [k, 0])),
  apex: 0,
  prof: { arm: 0, shd: 0 },
  fam: Object.fromEntries(Object.keys(FAM).map(k => [k, 0])),
  armor: 'none',
  shield: 'none',
  weapons: [],
  used: { hp: 0, mana: 0, st: 0 },
  notes: '',
  demo: false,
});
function demoC() {
  const c = blankC();
  Object.assign(c, {
    camp: lang === 'fr' ? 'Exemple' : 'Example',
    name: 'Kael',
    people: lang === 'fr' ? 'Humain' : 'Human',
    xp: 300,
    rob: 4,
    prof: { arm: 2, shd: 0 },
    armor: 'chem',
    shield: 'none',
    demo: true,
  });
  Object.assign(c.cells, { P_phy: 2, F_phy: 1, R_phy: 1, F_men: 1 });
  c.fam.taille = 1;
  c.weapons = [
    { n: lang === 'fr' ? 'Épée longue' : 'Longsword', f: 'taille', s: 'poly1' },
    { n: lang === 'fr' ? 'Épée longue' : 'Longsword', f: 'taille', s: 'poly2' },
    { n: lang === 'fr' ? 'Dague' : 'Dagger', f: 'estoc', s: 'one' },
  ];
  return c;
}
// the checks every sheet goes through when it is loaded, imported or received (then the v2 migration)
function charFix(c) {
  if (!c.prof) c.prof = { arm: armNeed(c.armor || 'none'), shd: c.shield && c.shield !== 'none' ? 1 : 0 };
  if (c.sch && c.sch.apex != null) {
    if (c.sch.apex > 0 && !c.apex) c.apex = c.sch.apex;
    delete c.sch.apex;
  }
  if (c.apex == null) c.apex = 0;
  if (!c.fam) c.fam = {};
  for (const k of Object.keys(FAM)) if (c.fam[k] == null) c.fam[k] = 0;
  if (!c.sch) c.sch = {};
  for (const k of Object.keys(SCH)) if (c.sch[k] == null) c.sch[k] = 0;
  if (!c.id) c.id = tid();
  if (c.camp == null) c.camp = c.demo ? (lang === 'fr' ? 'Exemple' : 'Example') : '';
  if (c.people == null) c.people = '';
  if (c.name == null) c.name = '';
  if (!c.used) c.used = { hp: 0, mana: 0, st: 0 };
  if (!c.st && !c.cells) c.cells = {};
  if (!c.tal || typeof c.tal !== 'object') c.tal = {};
  for (const k in c.tal) if (!TAL[k]) delete c.tal[k];
  if (c.pas) {
    c.tal.pas = Math.max(c.tal.pas || 0, c.pas);
  }
  delete c.pas;
  if (!Array.isArray(c.sf)) c.sf = [];
  if (!Array.isArray(c.stances)) c.stances = [];
  if (!Array.isArray(c.weapons)) c.weapons = [];
  charV2(c);
  for (const k of CELLS) c.cells[k] = Math.round(+c.cells[k] || 0);
  if (!CELLS.includes(c.voieS)) c.voieS = 'P_men';
  if (!CELLS.includes(c.voieM)) c.voieM = 'P_phy';
  return c;
}
let CH;
try {
  CH = lsGet('luparis-chars', null);
} catch (e) {}
if (!CH || !Array.isArray(CH.list) || !CH.list.length) {
  let old;
  try {
    old = lsGet('luparis-sheet', null);
  } catch (e) {}
  CH = { list: [old && old.cells ? old : demoC()], active: null };
}
// Campaign folders live alongside the character list (also included in backups).
CH.folders = [
  ...new Set([...(Array.isArray(CH.folders) ? CH.folders : []), ...CH.list.map(c => c.camp)].filter(validCampaignName)),
];
// campaign folders start folded (Fred, 10 December): only the ones opened by hand are remembered as open
const openCampaignFolders = new Set(lsGet('luparis-camp-folders-open', []) || []);
// rules v2: before the first old sheet changes, the whole list as it was is kept once (backups include it)
if (CH.list.some(c => c.rv !== RV) && lsGet('luparis-chars-v1', null) == null)
  lsSet('luparis-chars-v1', { at: new Date().toISOString(), chars: JSON.parse(JSON.stringify(CH)) });
for (const c of CH.list) charFix(c);
let C = CH.list.find(c => c.id === CH.active) || CH.list[0];
campSync();
if (!CH.list.some(c => c.id === CH.active)) CH.active = null;
var saveCT = 0,
  handQ = 0,
  handGen = 0;
// saveCNow runs through the wrappers other files add with wrap('saveCNow', …) (modules/hooks.js)
function saveCNow(...args) {
  return hooked('saveCNow', saveCNowBase, this, args);
}
function saveCNowBase() {
  clearTimeout(saveCT);
  saveCT = 0;
  // at a GM's table the list on screen is the GM's: it never replaces the characters of this browser
  if (MP.role === 'player') return;
  lsSet('luparis-chars', CH);
}
// saveC runs through the wrappers other files add with wrap('saveC', …) (modules/hooks.js)
function saveC(...args) {
  return hooked('saveC', saveCBase, this, args);
}
function saveCBase() {
  if (MP.role === 'player') {
    if (typeof mpSendChar === 'function') mpSendChar();
  } else {
    clearTimeout(saveCT);
    saveCT = setTimeout(saveCNow, 250);
    if (MP.role === 'host' && typeof mpPush === 'function') mpPush();
  }
  if (typeof renderPlace === 'function') renderPlace();
  if (typeof renderHand === 'function' && !handQ) {
    const g = handGen;
    handQ = requestAnimationFrame(() => {
      handQ = 0;
      if (handGen === g) renderHand();
    });
  }
}
const sgn = v => (v >= 0 ? '+' : '') + v;
function armNeed(k) {
  return k === 'none' ? 0 : { l: 1, m: 2, h: 3 }[(ARM[k] || ARM.none)[2]];
}
function derived(c = C) {
  const L = lvl(c),
    P = tierOf(L),
    a = ARM[c.armor] || ARM.none,
    cl = c.cells,
    pr = c.prof || { arm: 0, shd: 0 },
    armOk = armNeed(c.armor) <= (pr.arm || 0),
    shdOk = c.shield === 'none' || !!pr.shd,
    sh = shdOk ? SHD[c.shield] || SHD.none : SHD.none,
    rob = robOf(c),
    dex = cl.F_phy || 0,
    // Evasion = 10 + Dexterity + Wisdom (Fred, 11 December, numbers provisional): medium armor caps Dexterity,
    // heavy armor removes it, Wisdom always counts. Untrained armor still protects but costs Evasion (Fred,
    // 12 December; −2 is provisional, HERO.untrainedEvasion).
    dexPart = a[2] === 'm' ? Math.min(dex, HERO.mediumDexCap) : a[2] === 'h' ? Math.min(dex, 0) : dex,
    eva = HERO.evasionBase + dexPart + (cl.F_men || 0) + (sh[1] || 0) - (armOk ? 0 : HERO.untrainedEvasion),
    // armor takes a fixed amount off each damage die (Fred, 10 December): light 0, medium 1, heavy 2, large shield +1
    red =
      { l: HERO.armorLightPerDie, m: HERO.armorMediumPerDie, h: HERO.armorHeavyPerDie }[a[2]] +
      (sh[2] || 0) * HERO.shieldPerDie,
    ts = Object.values(c.sch),
    maxT = Math.max(0, ...ts);
  return {
    L,
    P,
    rob,
    robSet: ROB.includes(+c.rob),
    eva,
    red,
    armOk,
    shdOk,
    // hit points = Toughness × 10, + Toughness × 2 at each new tier (Fred, 10 December)
    hp: rob * HERO.hpPerToughness + rob * HERO.hpPerTier * (P - 1),
    mana: ts.reduce((s, x) => s + MANA[x], 0) + (cl.R_men || 0) * Math.floor(maxT / 2),
    st: Math.max(0, Object.values(c.fam).reduce((s, x) => s + STAM[x], 0) + STAM[c.apex || 0] + (cl.R_phy || 0)),
    mai: maiOf(c),
    init: dex,
    mv: 6 + 2 * ((c.tal || {}).pas || 0) - (armOk && a[2] === 'h' ? 2 : 0),
  };
}
function cellName(k) {
  const [i, d] = k.split('_');
  const ii = INT.indexOf(i),
    di = DOM.indexOf(d);
  return lang === 'fr' ? `${T.fr.it[ii]} ${T.fr.dm[di]}` : `${T.en.dm[di]} ${T.en.it[ii]}`;
}
function syncCharacterVitality(c, max) {
  const hp = Math.max(0, max - (c.used.hp || 0));
  const changed = tokens.filter(k => k.cid === c.id && k.hp !== hp);
  if (!changed.length) return;
  for (const k of changed) k.hp = hp;
  save();
  draw();
}
function restCharacter(c, long) {
  if (long) {
    c.used = { hp: 0, mana: 0, st: 0 };
    // rules §9: a long rest removes one level of exhaustion
    if (c.exh > 0) c.exh = Math.max(0, Math.round(+c.exh) - 1);
  } else {
    // rules v2, until Fred writes rest: a short rest gives back all the Breath, never hit points or Mana
    c.used.st = 0;
  }
  syncCharacterVitality(c, derived(c).hp);
}
const DIFF = [
  ['trivial', 0, ['Trivial', 'Trivial']],
  ['easy', 5, ['Easy', 'Facile']],
  ['medium', 10, ['Medium', 'Moyen']],
  ['hard', 15, ['Hard', 'Difficile']],
  ['deadly', 25, ['Deadly', 'Mortel']],
  ['impossible', 50, ['Impossible', 'Impossible']],
];
function campsGet() {
  try {
    return lsGet('luparis-camps', null) || {};
  } catch (e) {
    return {};
  }
}
function campsPut(o) {
  lsSet('luparis-camps', o);
}
function campRec(o, name) {
  if (!o[name]) {
    const xs = CH.list.filter(c => (c.camp || '') === name).map(c => +c.xp || 0);
    o[name] = { xp: xs.length ? Math.max(...xs) : 150, log: [] };
  }
  return o[name];
}
function campSync() {
  const o = campsGet();
  let ch = false;
  for (const c of CH.list) {
    const r = c.camp && o[c.camp];
    if (r && c.xp !== r.xp) {
      c.xp = r.xp;
      ch = true;
    }
  }
  if (ch) lsSet('luparis-chars', CH);
}
function campAward(name, x, label) {
  if (!name || MP.role === 'player') return;
  const o = campsGet(),
    r = campRec(o, name);
  r.xp = Math.max(0, r.xp + x);
  r.log.unshift({ d: Date.now(), l: String(label || '').slice(0, 80), x });
  r.log = r.log.slice(0, 60);
  campsPut(o);
  campSync();
  if (MP.role === 'host') saveC();
  if (CH.active) renderSheet();
  else renderList();
  if (typeof renderHand === 'function') renderHand();
}
// campaign XP, shown at the top of each campaign folder, for the GM only
function campXP(n) {
  if (MP.role === 'player' || !n) return '';
  const o = campsGet(),
    ti = lang === 'fr' ? 1 : 0;
  return [n]
    .map(n => {
      const r = o[n] || { xp: Math.max(150, ...CH.list.filter(c => c.camp === n).map(c => +c.xp || 0)), log: [] };
      return `<div class="campx"><div class="cxh"><b>${L2('Campaign XP', 'XP de campagne')}</b> <span class="pill">${L2('GM', 'MJ')}</span> <span class="pill">${r.xp} XP · ${L2('level', 'niveau')} ${Math.max(1, Math.floor(r.xp / 100))}</span></div>
  <div class="chips">${DIFF.map(d => `<button type="button" class="chip" data-cxa="${esc(n)}" data-x="${d[1]}" data-l="${d[0]}">${esc(d[2][ti])} +${d[1]}</button>`).join('')}</div>
  <form class="row cxf" data-cxf="${esc(n)}"><input type="number" step="1" placeholder="±XP" aria-label="${L2('XP to add or remove', 'XP à ajouter ou retirer')}"><input placeholder="${L2('Reason (quest, session…)', 'Raison (quête, séance…)')}" maxlength="80"><button type="submit">${L2('Apply', 'Appliquer')}</button></form>
  ${
    r.log.length
      ? `<ul class="cxlog">${r.log
          .slice(0, 5)
          .map(
            e =>
              `<li><span>${new Date(e.d).toLocaleDateString(lang)}</span> ${esc(DIFF.find(d => d[0] === e.l) ? DIFF.find(d => d[0] === e.l)[2][ti] : e.l)} <b>${e.x >= 0 ? '+' : ''}${e.x}</b></li>`,
          )
          .join('')}</ul>`
      : ''
  }</div>`;
    })
    .join('');
}
function camps() {
  return [...new Set(CH.list.map(c => c.camp || ''))].filter(Boolean).sort((a, b) => a.localeCompare(b, lang));
}
function validCampaignName(name) {
  return typeof name === 'string' && !!name.trim() && !Object.hasOwn(Object.prototype, name) && name !== 'prototype';
}
function campaignFolders() {
  return [...new Set([...(CH.folders || []), ...camps()].filter(validCampaignName))].sort((a, b) =>
    a.localeCompare(b, lang),
  );
}
function rememberCampaignFolder(name) {
  if (validCampaignName(name)) {
    CH.folders = CH.folders || [];
    if (!CH.folders.includes(name)) CH.folders.push(name);
  }
}
function moveCharacterCampaign(c, name) {
  if (!c || MP.role === 'player' || (name && !validCampaignName(name))) return;
  rememberCampaignFolder(c.camp);
  rememberCampaignFolder(name);
  c.camp = name;
  // Preserve earned XP unless the destination already has a GM-defined campaign budget.
  const records = campsGet(),
    record = name && Object.hasOwn(records, name) ? records[name] : null;
  if (record && Number.isFinite(record.xp)) c.xp = record.xp;
  saveC();
  renderSheet();
}
// delete a campaign: its characters stay, without campaign; its XP record goes
function deleteCampaign(name) {
  if (!name || MP.role === 'player') return;
  if (!journalRemoveCampaign(name)) return;
  for (const c of CH.list) if ((c.camp || '') === name) c.camp = '';
  CH.folders = (CH.folders || []).filter(n => n !== name);
  const o = campsGet();
  if (Object.hasOwn(o, name)) {
    delete o[name];
    campsPut(o);
  }
  openCampaignFolders.delete(name);
  lsSet('luparis-camp-folders-open', [...openCampaignFolders]);
  saveC();
  renderSheet();
}
function renameCampaign(from, to) {
  to = String(to || '')
    .trim()
    .slice(0, 60);
  if (!from || !validCampaignName(to) || to === from || campaignFolders().includes(to) || MP.role === 'player')
    return false;
  if (!journalRename(from, to)) return false;
  for (const c of CH.list) if ((c.camp || '') === from) c.camp = to;
  CH.folders = (CH.folders || []).map(n => (n === from ? to : n));
  const o = campsGet();
  if (Object.hasOwn(o, from)) {
    o[to] = o[from];
    delete o[from];
    campsPut(o);
  }
  if (openCampaignFolders.delete(from)) openCampaignFolders.add(to);
  lsSet('luparis-camp-folders-open', [...openCampaignFolders]);
  saveC();
  renderSheet();
  return true;
}
function campaignFolderOptions(current) {
  return (
    opt('', t('sk_nocamp'), !current) +
    campaignFolders()
      .map(n => opt(n, n, n === current))
      .join('')
  );
}
function renderList() {
  // keep what is open or closed on screen right now: the toggle event may not have fired yet
  for (const d of document.querySelectorAll('details[data-campfolder]')) {
    if (d.open) openCampaignFolders.add(d.dataset.campfolder);
    else openCampaignFolders.delete(d.dataset.campfolder);
  }
  // each folder ends with its own « New character » form (Fred, 10 December): keep what is being typed in it
  const typed = {};
  for (const f of document.querySelectorAll('form[data-newc]')) typed[f.dataset.newc] = f.elements.n.value;
  const groups = [...campaignFolders(), ''],
    folderName = $('c_folder_name') ? $('c_folder_name').value : '',
    pending = MP.role === 'player' ? MP.createPending : null,
    blocked = MP.role === 'player' && (!MP.got || MP.prole === 'spec' || !!pending);
  if (pending) {
    typed[pending.c.camp || ''] = pending.c.name;
    openCampaignFolders.add(pending.c.camp || '');
  }
  $('c_camps').innerHTML = campaignFolders()
    .map(x => opt(x, x))
    .join('');
  $('c_listv').innerHTML =
    `<div class="bhead"><h2>${t('sk_chars')}</h2><span class="small">${t('sk_nchars')(CH.list.length)}</span></div>${CLOUD.user && MP.role !== 'player' ? `<p class="small cloud-status">☁ ${L2('Signed in', 'Connecté')} · ${CH.list.filter(c => c.cloud && c.cloud.owner === CLOUD.user.id).length}/${CH.list.filter(c => !c.demo).length} ${L2('characters saved online', 'personnages enregistrés en ligne')}</p>` : ''}
 <p class="small" id="c_create_msg" aria-live="polite">${MP.role === 'player' ? esc(pending ? L2('Registering the character with the GM…', 'Enregistrement du personnage auprès du MJ…') : MP.createMessage || '') : ''}</p>` +
    (MP.role !== 'player'
      ? `<form class="row campfolderform" id="c_folder_form"><label>${L2('New campaign folder', 'Nouveau dossier de campagne')} <input id="c_folder_name" maxlength="60" required></label><button type="submit">+ ${L2('Create folder', 'Créer le dossier')}</button><span class="small">${L2('Moving to a campaign with a recorded XP total adopts that total.', 'Déplacer vers une campagne ayant un total XP enregistré applique ce total.')}</span><span id="c_folder_msg" class="small" aria-live="polite"></span></form>`
      : '') +
    '<div class="campfolders">' +
    groups
      .map(g => {
        const members = CH.list
          .filter(c => (c.camp || '') === g)
          .sort((a, b) => (a.name || '').localeCompare(b.name || '', lang));
        return (
          `<details class="campfolder" data-campfolder="${esc(g)}"${openCampaignFolders.has(g) ? ' open' : ''}><summary><span class="cf-title">${esc(g || t('sk_nocamp'))}</span><span class="pill">${t('sk_nchars')(members.length)}</span>${g && MP.role !== 'player' ? `<button type="button" class="cf-del" data-campdel="${esc(g)}" title="${L2('Delete this campaign (its characters are kept, without campaign)', 'Supprimer cette campagne (ses personnages sont gardés, sans campagne)')}" aria-label="${L2('Delete the campaign', 'Supprimer la campagne')} ${esc(g)}">🗑</button>` : ''}</summary>${
            g && journalAvailable()
              ? `<button type="button" class="cj-open" data-journal-open="${esc(g)}">${L2('Campaign journal', 'Journal de campagne')}</button>`
              : ''
          }${campXP(g)}<div class="ccards">` +
          members
            .map(c => {
              const D = derived(c);
              return `<div class="cc"><div class="cn">${esc(c.name || '?')}${charOwner(c.id) ? ` <span class="small cown" title="${L2('Player', 'Joueur')}">· ${esc(charOwner(c.id))}</span>` : ''}${c.cloud && CLOUD.user && c.cloud.owner === CLOUD.user.id ? ` <span class="cloud-dot" title="${L2('Saved online', 'Enregistré en ligne')}">☁</span>` : ''}</div><div class="cs">${esc(c.people || '')}${c.people ? ' · ' : ''}${t('sk_level')} ${D.L} · ${t('sk_eva')} ${D.eva} · ${t('sk_hp')} ${D.hp}</div><button type="button" data-open="${esc(c.id)}">${t('sk_open')}</button>${MP.role !== 'player' ? `<label class="cf-move"><span>${L2('Move to', 'Déplacer vers')}</span><select data-campmove="${esc(c.id)}">${campaignFolderOptions(g)}</select></label>` : ''}</div>`;
            })
            .join('') +
          (members.length ? '' : `<p class="small">${L2('Empty folder', 'Dossier vide')}</p>`) +
          `</div><form class="newc cf-new" data-newc="${esc(g)}"><label>${L2('New character', 'Nouveau personnage')}<input name="n" maxlength="60" required value="${esc(typed[g] || '')}" placeholder="${esc(t('sk_name'))}"></label><button class="go" type="submit"${blocked ? ' disabled' : ''}>+ ${L2('Create a character', 'Créer un personnage')}</button></form></details>`
        );
      })
      .join('') +
    '</div>';
  if ($('c_folder_name')) $('c_folder_name').value = folderName;
}
// renderSheet runs through the wrappers other files add with wrap('renderSheet', …) (modules/hooks.js)
function renderSheet(...args) {
  return hooked('renderSheet', renderSheetBase, this, args);
}
function renderSheetBase() {
  $('c_camps').innerHTML = campaignFolders()
    .map(x => opt(x, x))
    .join('');
  if (!CH.active || !C) {
    $('c_sheetv').hidden = true;
    $('c_listv').hidden = false;
    renderList();
    return;
  }
  $('c_sheetv').hidden = false;
  $('c_listv').hidden = true;
  const D = derived();
  for (const [id, v] of [
    ['c_name', C.name],
    ['c_people', C.people],
    ['c_camp', C.camp || ''],
    ['c_xp', D.L],
    ['c_notes', C.notes],
  ]) {
    const e = $(id);
    if (document.activeElement !== e) e.value = v;
  }
  // a player sees the other characters' sheets read-only: only the host's copy counts, and it refuses their changes
  const ro = MP.role === 'player' && (MP.prole === 'spec' || MP.me !== C.id);
  for (const e of document.querySelectorAll('#c_sheetv .shead, #c_mods')) e.inert = ro;
  $('c_sheetv').classList.toggle('c-ro', ro);
  $('c_demo').textContent = ro
    ? charOwner(C.id)
      ? L2(`Sheet of ${charOwner(C.id)}, read only.`, `Fiche de ${charOwner(C.id)}, en lecture seule.`)
      : L2(
          'Read only: choose this character in Options to play it.',
          'Lecture seule : choisis ce personnage dans Options pour le jouer.',
        )
    : C.demo
      ? t('sk_demo')
      : '';
  {
    const cr = C.camp && campsGet()[C.camp],
      e = $('c_xp');
    $('c_camp').readOnly = MP.role === 'player';
    e.readOnly = MP.role === 'player' || !!cr;
    e.title = e.readOnly
      ? L2(
          'Level of the campaign, given by the GM in the character list.',
          'Niveau de la campagne, donné par le MJ dans la liste des personnages.',
        )
      : '';
  }
  const tooHigh = [...Object.values(C.sch), ...Object.values(C.fam), C.apex || 0].some(v => v > D.P);
  $('c_sum').innerHTML =
    `<span class="pill">${t('sk_level')} <b>${D.L}</b></span><span class="pill">${t('sk_tier')} <b>${esc(tr(TIERS[D.P - 1]))}</b> (${D.P})</span>` +
    (D.robSet ? '' : `<span class="pill bad">${L2('Toughness to choose', 'Robustesse à choisir')}</span>`) +
    (tooHigh
      ? `<span class="pill bad" title="${L2('Proposal, not decided: a rank at most equal to the tier', 'Proposition, pas encore décidée : un rang au plus égal au palier')}">${L2('Rank above the tier', 'Rang au-dessus du palier')}</span>`
      : '');
  const hd = lang === 'fr' ? T.fr.dmH : T.en.dm,
    cap = cellCap(),
    // Toughness is paid from the same points (Fred, 12 December): 2 free, 3 costs 1, 4 costs 2
    robCost = D.robSet ? D.rob - 2 : 0,
    sum = CELLS.reduce((s2, k) => s2 + (C.cells[k] || 0), 0) + robCost,
    cellSel = (id, v, label) =>
      `<label><span>${label}</span><select id="${id}">${CELLS.map(k => opt(k, cellName(k), k === v)).join('')}</select></label>`;
  $('c_mx').innerHTML =
    `<p class="small">${L2(`Nine abilities, one per cell. 5 points to share at creation (Toughness 3 takes 1 of them, Toughness 4 takes 2), then +1 each time a level is spent on an ability. Proposal: at most +${cap} in this tier (+3 Novice and Adept, +4 Master and Legend, +5 Myth).`, `Neuf caractéristiques, une par case. 5 points à répartir à la création (Robustesse 3 en prend 1, Robustesse 4 en prend 2), puis +1 chaque fois qu'un niveau est pris en caractéristique. Proposition : +${cap} au plus à ce palier (+3 Novice et Adepte, +4 Maître et Légende, +5 Mythe).`)} ${L2('Points placed', 'Points placés')} : <b>${sum}</b>${robCost ? ` (${L2('Toughness', 'Robustesse')} ${robCost})` : ''}.</p><div class="mx"><span></span>${DOM.map((d, di) => `<div class="sth"><b>${esc(hd[di])}</b></div>`).join('')}` +
    INT.map(
      (i, ii) =>
        `<div class="sth"><b>${esc(T[lang].it[ii])}</b></div>` +
        DOM.map(d => {
          const k = i + '_' + d,
            v = C.cells[k],
            nm = cellName(k);
          return `<div class="cell" title="${esc(nm)}"><div class="v${v > cap ? ' bad' : ''}">${sgn(v)}</div><div class="c">${esc(T[lang].hint[k])}</div><div class="stp"><button type="button" data-cell="${k}" data-d="-1" aria-label="${esc(nm)} −"${v <= -1 ? ' disabled' : ''}>−</button><button type="button" data-cell="${k}" data-d="1" aria-label="${esc(nm)} +">+</button></div></div>`;
        }).join(''),
    ).join('') +
    '</div>' +
    (CELLS.some(k => C.cells[k] > cap)
      ? `<p class="warn">${L2('An ability is above the proposed cap of this tier.', 'Une caractéristique dépasse le plafond proposé pour ce palier.')}</p>`
      : '') +
    `<div class="row c-build">` +
    `<label><span>${L2('Toughness', 'Robustesse')}</span><select id="c_rob">${D.robSet ? '' : `<option value="" selected>${L2('to choose', 'à choisir')}</option>`}${ROB.map(r => opt(String(r), `${r} · ${[L2('free', 'gratuite'), L2('1 ability point', '1 point de carac'), L2('2 ability points', '2 points de carac')][r - 2]}`, D.robSet && r === D.rob)).join('')}</select></label>` +
    `<div class="sth"><b>${L2('Mastery (damage dice)', 'Maîtrise (dés de dégâts)')}</b><div class="stp"><button type="button" data-mai="-1" aria-label="${L2('Mastery', 'Maîtrise')} −"${D.mai <= 1 ? ' disabled' : ''}>−</button><span class="sv${D.mai > D.P + 1 ? ' bad' : ''}">${D.mai}</span><button type="button" data-mai="1" aria-label="${L2('Mastery', 'Maîtrise')} +">+</button></div><small>${L2(`proposal: at most ${D.P + 1}`, `proposition : ${D.P + 1} au plus`)}</small></div>` +
    cellSel('c_voies', C.voieS, L2('Spellcasting path', "Voie d'incantation")) +
    cellSel('c_voiem', C.voieM, L2('Martial path', 'Voie martiale')) +
    `</div><p class="small">${D.robSet ? '' : L2('Choose the Toughness: until then, the sheet counts 3. ', 'Choisis la Robustesse : en attendant, la fiche compte 3. ')}${L2('The paths are chosen at creation: the cell used for all your spells, and the one used with your weapons.', 'Les voies se choisissent à la création : la case de tous tes sorts, et celle de tes armes.')}</p>`;
  const tierRow = (grp, k, name, v) =>
    `<div class="tr"><div><div class="tn">${esc(name)}</div><div class="ti">${v ? `${L2('Rank', 'Rang')} ${v}` + (grp === 'sch' ? ' · ' + esc(t('sk_fx')(v)) + ' · Mana ' + MANA[v] : ` · ${t('sk_st')} ${STAM[v]}`) : '—'}</div></div>
  <div class="pips">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-${grp}="${k}" data-t="${n}" aria-pressed="${n <= v}" aria-label="${esc(name)} ${L2('rank', 'rang')} ${n}"${n > D.P && n > v ? ' class="over"' : ''}>${n}</button>`).join('')}</div></div>`;
  const ln = '';
  $('c_sch').innerHTML =
    ln +
    Object.keys(SCH)
      .map(k => tierRow('sch', k, tr(SCH[k]), C.sch[k]))
      .join('');
  // the Apex sits with the weapon families (Fred, 9 December): martial, paid in Breath
  $('c_fam').innerHTML =
    ln +
    Object.keys(FAM)
      .map(k => tierRow('fam', k, tr(FAM[k].n), C.fam[k]))
      .join('') +
    tierRow('apx', 'apex', 'Apex', C.apex || 0) +
    `<p class="small" id="c_apxn">${esc(
      L2(
        'Apex: abnormal physical power. Each rank adds Breath like a weapon family; it is paid in Breath, never in Mana, and costs no action point. Its natural armor of the old system is still to be written for rules v2 (« à finir »)',
        "Apex : puissance physique anormale. Chaque rang ajoute du Souffle comme une famille d'armes ; il se paie en Souffle, jamais en mana, et ne coûte pas de PA. Son armure naturelle de l'ancien système reste à écrire pour les règles v2 (« à finir »)",
      ) + '.',
    )}</p>`;
  $('c_armor').innerHTML = Object.keys(ARM)
    .map(k => opt(k, k === 'none' ? tr(ARM[k][0]) : `${tr(ARM[k][0])} (${tr(ARMW[ARM[k][2]])})`, k === C.armor))
    .join('');
  $('c_shield').innerHTML = Object.keys(SHD)
    .map(k => opt(k, `${tr(SHD[k][0])}${shdBonus(SHD[k]) ? ' (' + shdBonus(SHD[k]) + ')' : ''}`, k === C.shield))
    .join('');
  const st = (k, v) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  {
    const pr = C.prof || (C.prof = { arm: 0, shd: 0 }),
      lv = [L2('None', 'Aucun'), L2('Light', 'Légères'), L2('Medium', 'Intermédiaires'), L2('Heavy', 'Lourdes')];
    $('c_prof').innerHTML =
      `<div class="prof"><span class="small">${L2('Armor training (heavy armor: a talent, never at creation)', 'Formation aux armures (lourde : un talent, jamais à la création)')}</span><div class="seg">${lv.map((n, i) => `<button type="button" data-prof="arm" data-v="${i}" aria-pressed="${(pr.arm || 0) === i}">${n}</button>`).join('')}</div><label class="ck"><input type="checkbox" data-prof="shd"${pr.shd ? ' checked' : ''}> ${L2('Shield training', 'Formation aux boucliers')}</label>${D.armOk ? '' : `<p class="warn">${L2(`Not trained for this armor: −${HERO.untrainedEvasion} Evasion (provisional number).`, `Pas de formation pour cette armure : −${HERO.untrainedEvasion} à l'Esquive (chiffre provisoire).`)}</p>`}${D.shdOk ? '' : `<p class="warn">${L2('Not trained for shields: no bonus.', 'Pas de formation aux boucliers : aucun bonus.')}</p>`}</div>`;
  }
  $('c_def').innerHTML =
    st(t('sk_hp'), D.hp) +
    st(t('sk_eva'), D.eva) +
    st(t('sk_armv'), D.red) +
    st(t('sk_init'), sgn(D.init)) +
    st(L2('Speed', 'Déplacement'), `${D.mv} ${L2('tiles', 'cases')}`);
  {
    const TGL = [0, 1, 5, 11],
      ti = lang === 'fr' ? 1 : 0,
      TT = C.tal || (C.tal = {});
    let h = `<p class="small">${L2('The talents below belong to the old system: the common list of rules v2 is still to be written (« à finir »). They no longer cost XP.', "Les talents ci-dessous viennent de l'ancien système : la liste commune des règles v2 reste à écrire (« à finir »). Ils ne coûtent plus d'XP.")}</p>`;
    for (const g in TALG) {
      h += `<h4 class="tg">${esc(TALG[g][ti])}</h4>`;
      for (const k in TAL) {
        const T = TAL[k];
        if (T.g !== g) continue;
        const v = TT[k] || 0,
          txt = (v ? T.r.slice(0, v) : T.r.slice(0, 1)).map(x => x[ti]).join(' ');
        const rok = talReq(T, C);
        h += `<div class="tr"><div><div class="tn">${esc(T.n[ti])}${T.q ? ` <span class="small${rok ? '' : ' bad'}">(${L2('requires', 'prérequis')} : ${esc(T.q[ti])})</span>` : ''}</div><div class="ti${v ? '' : ' off'}">${esc(txt)}</div>`;
        if (k === 'stance' && v) {
          const kn = C.stances || [];
          h += `<div class="chips">${STANCES.map((st, n) => `<button type="button" class="chip${kn.includes(n) ? ' on' : ''}" data-stc="${n}" title="${esc(st[2 + ti])}" aria-pressed="${kn.includes(n)}"${!kn.includes(n) && kn.length >= v ? ' disabled' : ''}>${esc(st[ti])}</button>`).join('')}</div><div class="ti small">${kn.length}/${v} ${L2('known', 'connues')}${kn.length ? ' · ' + kn.map(n => esc(STANCES[n][ti]) + ' : ' + esc(STANCES[n][2 + ti])).join(' · ') : ''}</div>`;
        }
        h += `</div><div class="pips">${T.c.map((c, n) => `<button type="button" data-tal="${k}" data-t="${n + 1}" aria-pressed="${n < v}" aria-label="${esc(T.n[ti])} ${n + 1}"${D.L < TGL[n + 1] || (!rok && n >= v) ? ' disabled' : ''}>${n + 1}</button>`).join('')}</div></div>`;
        if (k === 'pact' && v) {
          const P = PATR[C.patron],
            U = C.used || (C.used = { hp: 0, mana: 0, st: 0 }),
            fm = favMax(C),
            fl = Math.max(0, fm - (U.fav || 0)),
            dm = debtMax(C),
            db = C.debt || 0,
            due = db >= dm;
          h +=
            `<div class="pact"><div class="sfrow"><select data-patr="1" aria-label="${L2('Entity', 'Entité')}"><option value="">${L2('— choose the entity —', "— choisir l'entité —")}</option>${Object.keys(
              PATR,
            )
              .map(p => `<option value="${p}"${p === C.patron ? ' selected' : ''}>${esc(PATR[p].n[ti])}</option>`)
              .join(
                '',
              )}</select><input data-patn="1" value="${esc(C.patronN || '')}" placeholder="${L2('Its name', 'Son nom')}" aria-label="${L2('Its name', 'Son nom')}"></div>` +
            (P
              ? `<p class="small"><i>${esc(P.d[ti])}</i></p><ul class="gifts">${P.g
                  .slice(0, v)
                  .map((g, n) => `<li><b>${L2('Rank', 'Rang')} ${n + 1}</b> · ${esc(g[ti])}</li>`)
                  .join('')}</ul>`
              : '') +
            `<div class="trk"><div><b>${L2('Favors', 'Faveurs')}</b><div class="small">${L2('each one spent: +1 Debt', 'chacune dépensée : +1 Dette')}</div></div><div class="ctl"><button type="button" data-fav="1" aria-label="${L2('Spend a Favor', 'Dépenser une Faveur')}"${!fl || due ? ' disabled' : ''}>−</button><span class="num">${due ? 0 : fl} / ${fm}</span><button type="button" data-fav="-1" aria-label="${L2('Regain a Favor', 'Rendre une Faveur')}">+</button></div></div>` +
            `<div class="trk"><div><b>${L2('Debt', 'Dette')}</b><div class="bar2"><i style="width:${Math.min(100, Math.round((100 * db) / dm))}%;background:#7a2a4a"></i></div></div><div class="ctl"><button type="button" data-debt="-1" aria-label="${L2('Debt', 'Dette')} −">−</button><span class="num">${db} / ${dm}</span><button type="button" data-debt="1" aria-label="${L2('Debt', 'Dette')} +">+</button></div></div>` +
            (due
              ? `<p class="warn">${L2('The entity calls in its due: a service to perform. No Favors until it is done.', "L'entité réclame son dû : un service à rendre. Plus de Faveurs tant qu'il n'est pas rendu.")}</p><button type="button" class="go" data-paid="1">${L2('Service done', 'Service rendu')}</button>`
              : '') +
            `</div>`;
        }
      }
    }
    h +=
      `<h4 class="tg">${L2('Expertise', 'Savoir-faire')}</h4><p class="small">${L2('A precise field (lockpicking, tracking, history…): +2, +4, +6 to its checks. Ability + expertise: +10 at most.', 'Un domaine précis (crochetage, pistage, histoire…) : +2, +4, +6 à ses tests. Carac + savoir-faire : +10 au plus.')}</p>` +
      (C.sf || [])
        .map(
          (f, i) =>
            `<div class="tr"><div class="sfrow"><input data-sfn="${i}" value="${esc(f.n || '')}" placeholder="${L2('Field', 'Domaine')}" aria-label="${L2('Field', 'Domaine')}"><b>+${2 * (f.r || 0)}</b></div><div class="pips">${[1, 2, 3].map(n => `<button type="button" data-sf="${i}" data-t="${n}" aria-pressed="${n <= (f.r || 0)}"${D.L < TGL[n] ? ' disabled' : ''}>${n}</button>`).join('')}<button type="button" data-sfdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></div></div>`,
        )
        .join('') +
      `<button type="button" data-sfadd="1">+ ${L2('Add a field', 'Ajouter un domaine')}</button>`;
    $('c_don').innerHTML = h;
  }
  if (!C.used) C.used = { hp: 0, mana: 0, st: 0 };
  const U = C.used,
    cur = {};
  for (const [k, m] of [
    ['hp', D.hp],
    ['mana', D.mana],
    ['st', D.st],
  ]) {
    U[k] = Math.max(0, Math.min(m, +U[k] || 0));
    cur[k] = m - U[k];
  }
  const trk = (k, lab, m, cls) =>
    `<div class="trk"><div><b>${lab}</b><div class="bar2 ${cls}"><i style="width:${m ? Math.round((100 * cur[k]) / m) : 0}%"></i></div></div><div class="ctl"><button type="button" data-trk="${k}" data-d="-1" aria-label="${lab} −">−</button><span class="num">${cur[k]} / ${m}</span><button type="button" data-trk="${k}" data-d="1" aria-label="${lab} +">+</button></div></div>`;
  $('c_trk').innerHTML =
    trk('hp', t('sk_hp'), D.hp, 'hp') + trk('mana', 'Mana', D.mana, 'mn') + trk('st', t('sk_st'), D.st, '');
  $('c_wfam').innerHTML = Object.keys(FAM)
    .map(k => opt(k, tr(FAM[k].n), k === $('c_wfam').value))
    .join('');
  {
    const f = $('c_wfam').value || 'taille',
      ks = addKeys(f),
      cur = ks.includes($('c_wsz').value)
        ? $('c_wsz').value
        : ks.includes('poly')
          ? 'poly'
          : ks.includes('poly1')
            ? 'poly1'
            : ks[0];
    $('c_wsz').innerHTML = ks.map(k => opt(k, addLabel(f, k), k === cur)).join('');
  }
  const w = C.weapons
    .map((x, i) => {
      const tier = C.fam[x.f] || 0,
        ab = C.cells[weaponCell(C, i)] || 0,
        mod = ab,
        nd = D.mai,
        dd = SZ[x.s];
      return `<div class="atk"><div><div class="an">${esc(x.n)}</div><div class="ad">${esc(tr(FAM[x.f].n))} · ${esc(szLabel(x.f, x.s))} · ${tier ? L2('Rank', 'Rang') + ' ' + tier : esc(t('sk_unm'))}<br>${t('sk_attack')} ${sgn(ab)} · ${t('sk_damage')} ${nd}d${dd}${mod ? sgn(mod) : ''}</div>${weaponPassiveHTML(C, i, x, tier)}</div>
  <div class="ab"><button type="button" class="go" data-roll="atk" data-i="${i}">${t('sk_attack')}</button><button type="button" data-roll="dmg" data-i="${i}">${t('sk_damage')}</button><button type="button" data-wdel="${i}" aria-label="${t('sk_remove')} ${esc(x.n)}">×</button></div></div>`;
    })
    .join('');
  // rules v2: spells use the spellcasting path; damage = Mastery dice of the school; DC = 8 + cell + tier
  const sMod = C.cells[C.voieS] || 0,
    s = Object.keys(SCH)
      .filter(k => C.sch[k] > 0)
      .map(k => {
        const tier = C.sch[k],
          ab = sMod;
        return `<div class="atk"><div><div class="an">${esc(tr(SCH[k]))} — ${t('sk_spell')}</div><div class="ad">${L2('Rank', 'Rang')} ${tier} · ${esc(t('sk_fx')(tier))} · ${t('sk_dc')} ${8 + ab + D.P}<br>${t('sk_attack')} ${sgn(ab)} · ${t('sk_damage')} ${D.mai}d${SDIE[k] || 8}${sgn(ab)}</div></div>
  <div class="ab"><button type="button" class="go" data-roll="satk" data-k="${k}">${t('sk_attack')}</button><button type="button" data-roll="sdmg" data-k="${k}">${t('sk_damage')}</button></div></div>`;
      })
      .join('');
  $('c_atk').innerHTML = w + (s || `<p class="small">${t('sk_nospell')}</p>`);
  if (typeof renderInv === 'function') renderInv();
}
const LOG = [];
let lastCrit = {},
  lastGray = {};
const dRoll = n => 1 + Math.floor(Math.random() * n);
let RL = [],
  rlOpen = false;
try {
  RL = lsGet('luparis-rolls', null) || [];
  RL = Array.isArray(RL)
    ? RL.slice(0, 40).map(r => ({
        ...(r?.gm ? { gm: 1 } : {}),
        h: safeRoll((r && r.h) || ''),
        s: String((r && r.s) || ''),
        t: +(r && r.t) || Date.now(),
      }))
    : [];
  const o = localStorage.getItem('luparis-rolls-open');
  if (o != null) rlOpen = JSON.parse(o);
} catch (e) {}
function rlRender() {
  const el = document.getElementById('rl_list');
  if (!el) return;
  const P = document.getElementById('rolls');
  P.classList.toggle('min', !rlOpen);
  P.setAttribute('aria-label', L2('Rolls', 'Jets'));
  document.getElementById('rl_tog').setAttribute('aria-expanded', rlOpen);
  document.getElementById('rl_ttl').textContent = L2('Rolls', 'Jets');
  document.getElementById('rl_cnt').textContent = RL.length ? '(' + RL.length + ')' : '';
  document.getElementById('rl_clr').textContent = L2('Clear', 'Effacer');
  document.getElementById('rl_clr').hidden = !RL.length || !rlOpen;
  // oldest at the top, newest at the bottom, like a chat
  el.innerHTML = RL.length
    ? [...RL]
        .reverse()
        .map(
          (r, i, A) =>
            `<li class="${i === A.length - 1 ? 'new' : ''}${MP.role && r.by && r.by === MP.uid ? ' mine' : ''}"><span class="rlw">${new Date(r.t).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}${r.s ? ' · ' + esc(r.s) : ''}${r.gm ? ' · 🔒' : ''}</span>${r.h}</li>`,
        )
        .join('')
    : `<li class="small">${t('sk_nolog')}</li>`;
  el.scrollTop = el.scrollHeight;
}
// roll lines are HTML; anything that came from another computer keeps only b/i/br and span.cr|ko|small, as text
function safeRoll(h) {
  const t = document.createElement('template');
  t.innerHTML = String(h).slice(0, 2000);
  const out = document.createElement('div');
  (function walk(src, dst) {
    for (const n of src.childNodes) {
      if (n.nodeType === 3) {
        dst.append(n.textContent);
        continue;
      }
      if (n.nodeType !== 1) continue;
      const tg = n.tagName.toLowerCase();
      let e = null;
      if (tg === 'b' || tg === 'i' || tg === 'br') e = document.createElement(tg);
      else if (tg === 'span') {
        e = document.createElement('span');
        const c = (n.getAttribute('class') || '').split(/\s+/).filter(x => x === 'cr' || x === 'ko' || x === 'small');
        if (c.length) e.className = c.join(' ');
      }
      if (e) {
        dst.append(e);
        walk(n, e);
      } else walk(n, dst);
    }
  })(t.content, out);
  return out.innerHTML;
}
// pushRoll runs through the wrappers other files add with wrap('pushRoll', …) (modules/hooks.js)
function pushRoll(...args) {
  return hooked('pushRoll', pushRollBase, this, args);
}
function pushRollBase(h, src, remote, by) {
  if (remote) h = safeRoll(h);
  RL.unshift({
    h,
    s: src || '',
    t: Date.now(),
    by: remote ? String(by || '').slice(0, 20) : MP.uid,
    ...(MP.role === 'host' && MP.secret && !remote ? { gm: 1 } : {}),
  });
  if (RL.length > 40) RL.length = 40;
  if (MP.role === 'player' && MP.prole !== 'spec' && !remote && typeof mpSend === 'function')
    mpSend({ type: 'roll', h, s: src || '', by: MP.uid });
  if (MP.role !== 'player') lsSet('luparis-rolls', RL);
  if (MP.role === 'host' && typeof mpPush === 'function') mpPush();
  if (!rlOpen) {
    rlOpen = true;
    try {
      localStorage.setItem('luparis-rolls-open', 'true');
    } catch (e) {}
  }
  rlRender();
}
document.getElementById('rl_tog').addEventListener('click', () => {
  rlOpen = !rlOpen;
  lsSet('luparis-rolls-open', rlOpen);
  rlRender();
});
document.getElementById('rl_clr').addEventListener('click', () => {
  RL = [];
  try {
    localStorage.removeItem('luparis-rolls');
  } catch (e) {}
  rlRender();
});
rlRender();
function logIt(h) {
  pushRoll(h, (C && C.name) || '');
  renderSheet();
}
function rollAtk(name, ab, key) {
  const r = dRoll(20),
    tot = r + ab,
    tg = $('c_tgt').value !== '' ? +$('c_tgt').value : null,
    crit = r === 20,
    gray = hitGray(r, tot, tg);
  lastCrit[key] = crit;
  lastGray[key] = gray;
  const res = crit
    ? `<span class="cr">${t('sk_crit')}</span>`
    : r === 1
      ? `<span class="ko">${t('sk_miss')}</span>`
      : tg != null
        ? tot >= tg
          ? `<span class="ok">${t('sk_hit')}</span>`
          : gray
            ? `<span class="ok">${L2('Gray hit, half damage', 'Touche grise, moitié des dégâts')}</span>`
            : `<span class="ko">${t('sk_miss')}</span>`
        : '';
  logIt(`${esc(name)} · ${t('sk_attack')}${lang === 'fr' ? ' :' : ':'} d20 (${r}) ${sgn(ab)} = <b>${tot}</b> ${res}`);
}
function rollDmg(name, nd, dd, mod, key) {
  const n = lastCrit[key] ? nd * 2 : nd,
    rs = Array.from({ length: n }, () => dRoll(dd)),
    full = Math.max(0, rs.reduce((a, b) => a + b, 0) + mod),
    gray = !!lastGray[key],
    tot = gray ? Math.floor(full / 2) : full;
  lastCrit[key] = false;
  lastGray[key] = false;
  logIt(
    `${esc(name)} · ${t('sk_damage')}${lang === 'fr' ? ' :' : ':'} ${n}d${dd}${mod ? sgn(mod) : ''} [${rs.join(', ')}] = <b>${tot}</b>${gray ? ` (${L2('gray hit, half of', 'touche grise, moitié de')} ${full})` : ''}`,
  );
}
const fiche = $('v-fiche');
fiche.addEventListener(
  'toggle',
  e => {
    const folder = e.target;
    if (!folder.isConnected || !folder.matches('details[data-campfolder]')) return;
    if (folder.open) openCampaignFolders.add(folder.dataset.campfolder);
    else openCampaignFolders.delete(folder.dataset.campfolder);
    lsSet('luparis-camp-folders-open', [...openCampaignFolders]);
  },
  true,
);
fiche.addEventListener('change', e => {
  if (MP.role === 'player') return;
  const id = e.target.dataset.campmove;
  if (id != null)
    moveCharacterCampaign(
      CH.list.find(c => c.id === id),
      e.target.value,
    );
  if (e.target.id === 'c_camp' && C) {
    const name = e.target.value.trim();
    if (name && !validCampaignName(name)) {
      e.target.value = C.camp || '';
      return;
    }
    moveCharacterCampaign(C, name);
  }
});
fiche.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const ds = b.dataset;
  if (ds.cxa != null) {
    campAward(ds.cxa, +ds.x, ds.l);
    return;
  }
  if (ds.cell) {
    // rules v2: each of the nine cells is its own ability; going under 0 is « à finir », −1 stays the floor
    if (!CELLS.includes(ds.cell)) return;
    const v = (C.cells[ds.cell] || 0) + +ds.d;
    if (v < -1 || v > 10) return;
    C.cells[ds.cell] = v;
    C.demo = false;
  } else if (ds.mai) {
    C.mai = Math.max(1, Math.min(10, maiOf(C) + +ds.mai));
    C.demo = false;
  } else if (ds.tal) {
    const n = +ds.t,
      k = ds.tal,
      TT = C.tal || (C.tal = {}),
      cur = TT[k] || 0;
    TT[k] = cur === n ? n - 1 : n;
    if (!TT[k]) delete TT[k];
    if (k === 'stance') C.stances = (C.stances || []).slice(0, TT.stance || 0);
    C.demo = false;
  } else if (ds.stc != null) {
    const i = +ds.stc,
      a = C.stances || (C.stances = []),
      j = a.indexOf(i);
    if (j >= 0) a.splice(j, 1);
    else if (a.length < ((C.tal || {}).stance || 0)) a.push(i);
    else return;
  } else if (ds.fav) {
    const U = C.used;
    if (+ds.fav > 0) {
      if (debtMax(C) <= (C.debt || 0) || (U.fav || 0) >= favMax(C)) return;
      U.fav = (U.fav || 0) + 1;
      C.debt = (C.debt || 0) + 1;
    } else U.fav = Math.max(0, (U.fav || 0) - 1);
  } else if (ds.debt) {
    C.debt = Math.max(0, (C.debt || 0) + +ds.debt);
  } else if (ds.paid) {
    C.debt = 0;
  } else if (ds.sfadd) {
    (C.sf || (C.sf = [])).push({ n: '', r: 1 });
    C.demo = false;
  } else if (ds.sfdel != null) {
    C.sf.splice(+ds.sfdel, 1);
  } else if (ds.sf != null) {
    const f = C.sf[+ds.sf],
      n = +ds.t;
    if (!f) return;
    f.r = f.r === n ? n - 1 : n;
    C.demo = false;
  } else if (ds.apx) {
    const n = +ds.t;
    C.apex = (C.apex || 0) === n ? n - 1 : n;
    C.demo = false;
  } else if (ds.sch || ds.fam) {
    const g = ds.sch ? 'sch' : 'fam',
      k = ds.sch || ds.fam,
      n = +ds.t;
    C[g][k] = C[g][k] === n ? n - 1 : n;
    C.demo = false;
  } else if (ds.trk) {
    C.used[ds.trk] -= +ds.d;
  } else if (ds.wdel) {
    const i = +ds.wdel,
      j = polyTwin(C.weapons, i);
    C.weapons.splice(Math.max(i, j), 1);
    if (j >= 0) C.weapons.splice(Math.min(i, j), 1);
  } else if (ds.roll) {
    if (ds.roll === 'atk' || ds.roll === 'dmg') {
      const i = +ds.i;
      if (ds.roll === 'atk') logIt(weaponAttack(C, i, $('c_tgt').value));
      else logIt(weaponDamage(C, i));
    } else {
      const k = ds.k,
        tier = C.sch[k],
        nm = tr(SCH[k]);
      if (!tier) return;
      if (ds.roll === 'satk') rollAtk(nm, C.cells[C.voieS] || 0, 's' + k);
      else rollDmg(nm, maiOf(C), SDIE[k] || 8, C.cells[C.voieS] || 0, 's' + k);
    }
    return;
  } else if (b.id === 'c_short' || b.id === 'c_long') {
    restCharacter(C, b.id === 'c_long');
  } else if (b.id === 'c_copy') {
    const txt = JSON.stringify(C);
    navigator.clipboard.writeText(txt).then(
      () => {
        $('c_msg').textContent = t('sk_copied');
      },
      () => {
        $('c_paste').value = txt;
        $('c_paste').select();
      },
    );
    return;
  } else if (b.id === 'c_imp') {
    try {
      const o = JSON.parse($('c_paste').value);
      if (!o || !(o.cells || o.st) || !o.sch || !o.fam) throw 0;
      const c = blankC();
      // an old sheet (six stats) gets the same nine cells as on its own site, then the v2 migration
      const v2 = o.rv === RV && o.cells && typeof o.cells === 'object';
      if (v2) for (const k of CELLS) c.cells[k] = Math.max(-1, Math.min(10, Math.round(+o.cells[k] || 0)));
      else {
        const S = o.st && typeof o.st === 'object' ? o.st : stFromCells(o.cells);
        c.cells = cellsFromSt(
          Object.fromEntries([...INT, ...DOM].map(k => [k, Math.max(-1, Math.min(20, Math.round(+S[k] || 0)))])),
        );
      }
      if (o.tal && typeof o.tal === 'object')
        for (const k in o.tal)
          if (TAL[k]) c.tal[k] = Math.max(0, Math.min(TAL[k].c.length, Math.round(+o.tal[k] || 0)));
      if (o.pas) c.tal.pas = Math.min(2, +o.pas || 0);
      c.sf = (Array.isArray(o.sf) ? o.sf : []).map(f => ({
        n: String((f && f.n) || '').slice(0, 60),
        r: Math.max(0, Math.min(3, Math.round(+(f && f.r) || 0))),
      }));
      c.patron = PATR[o.patron] ? o.patron : '';
      c.patronN = String(o.patronN || '').slice(0, 60);
      c.debt = Math.max(0, Math.round(+o.debt || 0));
      c.corder = Array.isArray(o.corder) ? o.corder.map(String).slice(0, 80) : [];
      c.stances = (Array.isArray(o.stances) ? o.stances : []).filter(n => STANCES[n]).slice(0, c.tal.stance || 0);
      for (const k in c.sch) c.sch[k] = Math.max(0, Math.min(5, +o.sch[k] || 0));
      for (const k in c.fam) c.fam[k] = Math.max(0, Math.min(5, +o.fam[k] || 0));
      c.name = String(o.name || '');
      c.people = String(o.people || '');
      c.xp = Math.max(0, Math.min(LVL_MAX * 100, +o.xp || 0));
      c.armor = ARM[o.armor] ? o.armor : 'none';
      c.shield = SHD[o.shield] ? o.shield : 'none';
      c.notes = String(o.notes || '');
      c.used = {
        hp: Math.max(0, +(o.used && o.used.hp) || 0),
        mana: Math.max(0, +(o.used && o.used.mana) || 0),
        st: Math.max(0, +(o.used && o.used.st) || 0),
      };
      c.weapons = (Array.isArray(o.weapons) ? o.weapons : [])
        .filter(w => w && FAM[w.f] && SZ[w.s])
        .map(w => ({ n: String(w.n || '?'), f: w.f, s: w.s }));
      c.camp = String(o.camp || '');
      c.apex = Math.max(0, Math.min(5, Math.round(+o.apex || 0)));
      if (v2) {
        c.mai = Math.max(1, Math.min(10, Math.round(+o.mai || 1)));
        if (ROB.includes(+o.rob)) c.rob = +o.rob;
        if (CELLS.includes(o.voieS)) c.voieS = o.voieS;
        if (CELLS.includes(o.voieM)) c.voieM = o.voieM;
      } else {
        c.rv = 0;
        charV2(c);
      }
      if (MP.role === 'player') {
        mpCreateCharacter(c, true);
        return;
      }
      rememberCampaignFolder(c.camp);
      CH.list.push(c);
      CH.active = c.id;
      C = c;
      $('c_msg').textContent = t('sk_done');
    } catch (err) {
      $('c_msg').textContent = t('sk_bad');
    }
  } else if (ds.campdel) {
    e.preventDefault();
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = L2('Delete?', 'Supprimer ?');
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.armed;
          b.textContent = '🗑';
        }
      }, 3000);
      return;
    }
    deleteCampaign(ds.campdel);
    return;
  } else if (b.id === 'c_del') {
    if (MP.role === 'player') return;
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = t('sk_confirm2');
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.armed;
          b.textContent = t('sk_del');
        }
      }, 3000);
      return;
    }
    delete b.dataset.armed;
    b.textContent = t('sk_del');
    if (typeof ccDelete === 'function') ccDelete(C);
    CH.list = CH.list.filter(x => x.id !== C.id);
    mapSet({ tokens: tokens.filter(k => k.cid !== C.id) });
    save();
    CH.active = null;
    C = CH.list[0] || null;
  } else if (ds.open) {
    CH.active = ds.open;
    C = CH.list.find(x => x.id === ds.open);
    LOG.length = 0;
    window.scrollTo(0, 0);
  } else if (b.id === 'c_back') {
    CH.active = null;
    window.scrollTo(0, 0);
  } else return;
  saveC();
  renderSheet();
});
for (const [id, key] of [
  ['c_name', 'name'],
  ['c_people', 'people'],
  ['c_notes', 'notes'],
])
  $(id).addEventListener('input', e => {
    if (C) {
      if (MP.role === 'player' && (MP.me !== C.id || MP.prole === 'spec')) return;
      C[key] = e.target.value;
      saveC();
    }
  });
$('c_don').addEventListener('change', e => {
  if (e.target.dataset.patr && C) {
    C.patron = e.target.value;
    saveC();
    renderSheet();
  }
});
$('c_don').addEventListener('input', e => {
  if (e.target.dataset.patn && C) {
    C.patronN = e.target.value.slice(0, 60);
    saveC();
    return;
  }
  const i = e.target.dataset.sfn;
  if (i == null || !C || !C.sf[+i]) return;
  C.sf[+i].n = e.target.value.slice(0, 60);
  saveC();
});
const POTS = [
  // healing until Fred writes it (rules v2, « à finir »): the SRD potion, in hit points
  ['soin', ['Healing potion', 'Potion de soins'], ['+2d4+2 HP', '+2d4+2 PV'], 'hp', [2, 4, 2]],
  ['soin2', ['Greater healing potion', 'Potion de soins supérieure'], ['+4d4+4 HP', '+4d4+4 PV'], 'hp', [4, 4, 4]],
  ['soin3', ['Major healing potion', 'Potion de soins majeure'], ['+8d4+8 HP', '+8d4+8 PV'], 'hp', [8, 4, 8]],
  ['soin5', ['Supreme healing potion', 'Potion de soins suprême'], ['+10d4+20 HP', '+10d4+20 PV'], 'hp', [10, 4, 20]],
  ['vig', ['Vigor tonic', 'Tonique de vigueur'], ['+3 Breath', '+3 Souffle'], 'st', 3],
  ['el1', ['Minor Mana elixir', 'Élixir de Mana mineur'], ['+2 Mana', '+2 Mana'], 'mana', 2],
  ['el2', ['Mana elixir', 'Élixir de Mana'], ['+6 Mana', '+6 Mana'], 'mana', 6],
  ['el3', ['Greater Mana elixir', 'Élixir de Mana supérieur'], ['+14 Mana', '+14 Mana'], 'mana', 14],
];
function invOf(c) {
  if (!c.inv) c.inv = {};
  const v = c.inv;
  // the old handfuls/bags/chests went back to zero with the new coins (Fred, 9 December 2026)
  if (v.gold) delete v.gold;
  v.cu = Math.max(0, Math.min(MONEY_MAX, Math.floor(+v.cu || 0)));
  v.pot = v.pot || {};
  v.items = v.items || [];
  return v;
}
function renderInv() {
  const P = $('c_inv');
  if (!P || !C) return;
  const v = invOf(C);
  const [c0, c1, c2, c3] = CUR.coins.map(x => coinLabel(x)[0]);
  P.innerHTML = `<h3>${L2('Inventory', 'Inventaire')}</h3>
 <h4>${L2('Purse', 'Bourse')}</h4><div class="purse">${moneyHtml(v.cu)}${moneyForm(C)}</div>
 <p class="small">${L2(`100 ${c0} = 1 ${c1}, 100 ${c1} = 1 ${c2}, 100 ${c2} = 1 ${c3}. Type an amount (a bare number counts in ${c2}), then + or −.`, `100 ${c0} = 1 ${c1}, 100 ${c1} = 1 ${c2}, 100 ${c2} = 1 ${c3}. Tape un montant (un nombre seul compte en ${c2}), puis + ou −.`)}</p>
 <h4>${L2('Potions and consumables', 'Potions et consommables')}</h4><div class="pots">${POTS.map(([k, n, e]) => {
   const q = v.pot[k] || 0;
   return `<div class="pot${q ? '' : ' empty'}"><div><b>${esc(tr(n))}</b><div class="small">${esc(tr(e))}</div></div><div class="pq"><button type="button" data-pot="${k}" data-d="-1" aria-label="${esc(tr(n))} −">−</button><b>${q}</b><button type="button" data-pot="${k}" data-d="1" aria-label="${esc(tr(n))} +">+</button><button type="button" class="go" data-drink="${k}"${q ? '' : ' disabled'}>${L2('Use', 'Boire')}</button></div></div>`;
 }).join('')}</div>
 <h4>${L2('Items found', 'Objets trouvés')}</h4><ul class="items">${v.items.map((x, i) => `<li><input data-it="${i}" data-f="n" value="${esc(x.n)}" aria-label="${L2('Item', 'Objet')}" placeholder="${L2('Item', 'Objet')}"><input data-it="${i}" data-f="q" type="number" min="0" value="${esc(x.q)}" aria-label="${L2('Quantity', 'Quantité')}"><input data-it="${i}" data-f="no" value="${esc(x.no || '')}" placeholder="${L2('Notes (effect, origin, value…)', 'Notes (effet, origine, valeur…)')}" aria-label="Notes"><button type="button" data-itdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`).join('')}</ul>
 <div class="row"><button type="button" data-itadd="1">${L2('Add an item', 'Ajouter un objet')}</button></div>`;
}
function invAct(c, ds) {
  const v = invOf(c);
  if (ds.pot) {
    v.pot[ds.pot] = Math.max(0, (v.pot[ds.pot] || 0) + +ds.d);
  } else if (ds.drink) {
    const p = POTS.find(x => x[0] === ds.drink);
    if (!p || !(v.pot[p[0]] > 0)) return false;
    v.pot[p[0]]--;
    const u = c.used,
      rs = Array.isArray(p[4]) ? Array.from({ length: p[4][0] }, () => dRoll(p[4][1])) : null,
      gain = rs ? rs.reduce((a, b) => a + b, 0) + p[4][2] : p[4];
    u[p[3]] = Math.max(0, u[p[3]] - gain);
    if (p[3] === 'hp') {
      const D = derived(c);
      for (const k of tokens) if (k.cid === c.id) k.hp = D.hp - u.hp;
      save();
      draw();
    }
    pushRoll(`${esc(tr(p[1]))} : ${esc(tr(p[2]))}${rs ? ` [${rs.join(', ')}] = <b>${gain}</b>` : ''}`, c.name || '');
  } else if (ds.itq != null) {
    const it = v.items[+ds.itq];
    if (!it) return false;
    it.q = Math.max(0, (+it.q || 0) + +ds.d);
  } else if (ds.itdel != null) {
    v.items.splice(+ds.itdel, 1);
  } else return false;
  saveC();
  if (c === C && CH.active) renderSheet();
  return true;
}
$('c_inv').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !C) return;
  const v = invOf(C),
    ds = b.dataset;
  if (ds.itadd) {
    v.items.push({ n: '', q: 1, no: '' });
    saveC();
    renderInv();
    const ins = $('c_inv').querySelectorAll('.items input[data-f="n"]');
    if (ins.length) ins[ins.length - 1].focus();
    return;
  }
  invAct(C, ds);
});
$('c_inv').addEventListener('input', e => {
  const t2 = e.target;
  if (t2.dataset.it == null || !C) return;
  const it = invOf(C).items[+t2.dataset.it];
  if (!it) return;
  it[t2.dataset.f] = t2.dataset.f === 'q' ? Math.max(0, +t2.value || 0) : t2.value.slice(0, 200);
  clearTimeout(window._invT);
  window._invT = setTimeout(saveC, 300);
});
function invCards(c) {
  const v = invOf(c),
    ti = lang === 'fr' ? 1 : 0,
    a = ARM[c.armor] || ARM.none,
    sh = SHD[c.shield] || SHD.none,
    D = derived(c),
    pr = c.prof || {},
    lv = [L2('none', 'aucun'), L2('light', 'légères'), L2('medium', 'intermédiaires'), L2('heavy', 'lourdes')];
  const eq = `<div class="hc k-eq"><div class="ht">${L2('Gear', 'Objets')}</div><div class="hn">${L2('Equipment', 'Équipement')}</div><ul class="eql"><li><span>${L2('Armor', 'Armure')}</span> ${esc(tr(a[0]))}${c.armor !== 'none' ? ` <b>${esc(tr(ARMW[a[2]]))}</b>` : ''}${D.armOk ? '' : ` <span class="ko">⚠ ${L2('untrained', 'sans entraînement')}</span>`}</li><li><span>${L2('Shield', 'Bouclier')}</span> ${c.shield !== 'none' ? esc(tr(sh[0])) + (shdBonus(sh) ? ` <b>${shdBonus(sh)}</b>` : '') + (D.shdOk ? '' : ` <span class="ko">⚠</span>`) : '—'}</li>${(c.weapons || []).map(w => `<li><span>${esc(tr(FAM[w.f] ? FAM[w.f].n : ['', '']))}</span> ${esc(w.n)} <b>d${SZ[w.s] || 6}</b></li>`).join('')}<li><span>${L2('Training', 'Entraînement')}</span> ${pr.arm ? `${L2('armor', 'armures')} ${lv[pr.arm]}` : L2('no armor', 'aucune armure')}${pr.shd ? ' · ' + L2('shields', 'boucliers') : ''}</li></ul></div>`;
  const pots = POTS.filter(p => (v.pot[p[0]] || 0) > 0);
  const inv = `<div class="hc k-inv"><div class="ht">${L2('Gear', 'Objets')}</div><div class="hn">${L2('Inventory', 'Inventaire')}</div><div class="igold">${moneyHtml(v.cu)}${moneyForm(c)}</div>
  <ul class="ipl">${pots.map(p => `<li title="${esc(tr(p[2]))}"><span>${esc(tr(p[1]))}</span><button type="button" data-hinv="1" data-pot="${p[0]}" data-d="-1" aria-label="−">−</button><b>${v.pot[p[0]]}</b><button type="button" data-hinv="1" data-pot="${p[0]}" data-d="1" aria-label="+">+</button><button type="button" class="go" data-hinv="1" data-drink="${p[0]}">${L2('Use', 'Boire')}</button></li>`).join('')}
  ${v.items.map((x, i) => `<li title="${esc(x.no || '')}"><span>${esc(x.n || '?')}</span><button type="button" data-hinv="1" data-itq="${i}" data-d="-1" aria-label="−">−</button><b>${esc(x.q)}</b><button type="button" data-hinv="1" data-itq="${i}" data-d="1" aria-label="+">+</button><button type="button" data-hinv="1" data-itdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`).join('')}</ul>
  <form class="iadd" data-hadd="1"><select aria-label="${L2('Add', 'Ajouter')}"><option value="">${L2('+ potion…', '+ potion…')}</option>${POTS.map(p => `<option value="${p[0]}">${esc(tr(p[1]))}</option>`).join('')}</select><input maxlength="60" placeholder="${L2('New item', 'Nouvel objet')}" aria-label="${L2('New item', 'Nouvel objet')}"><button type="submit">${L2('Add', 'Ajouter')}</button></form></div>`;
  return [eq, inv];
}

$('c_wfam').addEventListener('change', renderSheet);
function layApply() {
  document.querySelectorAll('#c_mods .scolh').forEach(h => {
    h.textContent = lang === 'fr' ? h.dataset.fr : h.dataset.en;
  });
}
layApply();

fiche.addEventListener('submit', e => {
  if (e.target.id === 'c_folder_form') {
    e.preventDefault();
    if (MP.role === 'player') return;
    const name = $('c_folder_name').value.trim();
    if (!validCampaignName(name) || campaignFolders().includes(name)) {
      $('c_folder_msg').textContent = L2(
        'Invalid or existing folder name.',
        'Nom de dossier invalide ou déjà utilisé.',
      );
      return;
    }
    rememberCampaignFolder(name);
    $('c_folder_name').value = '';
    saveC();
    renderList();
    return;
  }
  if (e.target.dataset && e.target.dataset.cxf != null) {
    e.preventDefault();
    const [a, b] = e.target.querySelectorAll('input'),
      x = Math.round(+a.value || 0);
    if (x) campAward(e.target.dataset.cxf, x, b.value.trim() || L2('Manual', 'Manuel'));
    return;
  }
  if (!e.target.matches('form[data-newc]')) return;
  e.preventDefault();
  const n = e.target.elements.n.value.trim();
  if (!n) return;
  const c = blankC();
  c.name = n;
  c.camp = e.target.dataset.newc;
  if (c.camp && !validCampaignName(c.camp)) return;
  if (MP.role === 'player') {
    mpCreateCharacter(c);
    return;
  }
  rememberCampaignFolder(c.camp);
  {
    const r = c.camp && campsGet()[c.camp];
    if (r) c.xp = r.xp;
  }
  CH.list.push(c);
  CH.active = c.id;
  C = c;
  saveC();
  renderSheet();
  window.scrollTo(0, 0);
});
// the level is kept as XP = level × 100 (see lvl); the field shows and takes the level
$('c_xp').addEventListener('change', e => {
  if (MP.role === 'player' || e.target.readOnly) return;
  const L = Math.round(+e.target.value);
  if (!(L >= 1 && L <= LVL_MAX)) {
    e.target.value = lvl(C);
    return;
  }
  C.xp = L * 100;
  saveC();
  renderSheet();
});
// Toughness and the two paths (rules v2): chosen on the full sheet
fiche.addEventListener('change', e => {
  if (!C) return;
  const id = e.target.id;
  if (id === 'c_rob' && ROB.includes(+e.target.value)) C.rob = +e.target.value;
  else if ((id === 'c_voies' || id === 'c_voiem') && CELLS.includes(e.target.value))
    C[id === 'c_voies' ? 'voieS' : 'voieM'] = e.target.value;
  else return;
  C.demo = false;
  saveC();
  renderSheet();
});
$('c_prof').addEventListener('click', e => {
  const b = e.target.closest('button[data-prof]');
  if (!b || !C) return;
  C.prof = C.prof || { arm: 0, shd: 0 };
  C.prof.arm = +b.dataset.v;
  C.demo = false;
  saveC();
  renderSheet();
});
$('c_prof').addEventListener('change', e => {
  if (e.target.dataset.prof !== 'shd' || !C) return;
  C.prof = C.prof || { arm: 0, shd: 0 };
  C.prof.shd = e.target.checked ? 1 : 0;
  C.demo = false;
  saveC();
  renderSheet();
});
$('c_armor').addEventListener('change', e => {
  C.armor = e.target.value;
  C.demo = false;
  saveC();
  renderSheet();
});
$('c_shield').addEventListener('change', e => {
  C.shield = e.target.value;
  C.demo = false;
  saveC();
  renderSheet();
});
$('c_wf').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('c_wn').value.trim();
  if (!n) return;
  const f = $('c_wfam').value,
    sz = $('c_wsz').value;
  if (sz === 'poly') C.weapons.push({ n, f, s: 'poly1' }, { n, f, s: 'poly2' });
  else C.weapons.push({ n, f, s: sz });
  $('c_wn').value = '';
  saveC();
  renderSheet();
});
T.en.sk_confirm2 = 'Confirm: erase the sheet?';
T.fr.sk_confirm2 = 'Confirmer : effacer la fiche ?';
