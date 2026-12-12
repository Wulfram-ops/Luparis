// Rules v2 in Foundry (Fred, 10-12 December 2026). Every number of the character sheet comes from the site:
// site-rules.mjs is cut out of src/js/35-character.js by foundry/build_rules.py, and rules.json › hero is the
// same feed the site builds into app.js. This file only adds what Foundry needs around them (checks of the
// feed, dice formulas, the outcome of an attack on a sheet).
import { CELLS, FAM, HERO_DEFAULT, HERO_LIMITS, SCH, SZ, derived, hitGray, weaponOutcome } from './site-rules.mjs';

export const schools = Object.keys(SCH);
// the schools of the shared dice feed (tools/build_site.py SHARED_SCHOOLS); Prisme rolls d8 until the feed has it
export const sharedSchools = ['afflux', 'creuset', 'mirage', 'horizon', 'eidolon', 'egide', 'harmonie'];
export const families = Object.keys(FAM);
export const cells = CELLS.slice();
export const dieSizes = [4, 6, 8, 10, 12];
const versionRE = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

export function validateRules(input) {
  if (
    !input ||
    input.schema !== 1 ||
    typeof input.version !== 'string' ||
    !versionRE.test(input.version) ||
    typeof input.base !== 'string' ||
    !/^[a-f0-9]{7,40}$/.test(input.base) ||
    ![1, 2, 3].includes(input.critMultiplier) ||
    ![1, 2, 3].includes(input.wearStamina) ||
    input.feetPerCell !== 5
  )
    throw new Error('Unsupported Luparis rules');
  const { schema, version, base, critMultiplier, wearStamina, feetPerCell } = input;
  const spellDice = input.spellDice ?? Object.fromEntries(sharedSchools.map(school => [school, 8]));
  const keys = typeof spellDice === 'object' && spellDice ? Object.keys(spellDice) : [];
  if (
    !keys.length ||
    sharedSchools.some(school => !Object.hasOwn(spellDice, school)) ||
    keys.some(school => !schools.includes(school) || !dieSizes.includes(spellDice[school]))
  )
    throw new Error('Unsupported Luparis spell dice');
  // rules.json › hero: the character numbers shared with the site (same limits as tools/build_site.py)
  const hero = input.hero ?? {};
  if (
    typeof hero !== 'object' ||
    Array.isArray(hero) ||
    Object.entries(hero).some(
      ([k, v]) =>
        !Object.hasOwn(HERO_LIMITS, k) || !Number.isInteger(v) || v < HERO_LIMITS[k][0] || v > HERO_LIMITS[k][1],
    )
  )
    throw new Error('Unsupported Luparis hero rules');
  return {
    schema,
    version,
    base,
    critMultiplier,
    wearStamina,
    feetPerCell,
    spellDice: { ...spellDice },
    hero: { ...HERO_DEFAULT, ...hero },
  };
}

export function newerVersion(a, b) {
  if (!versionRE.test(a) || !versionRE.test(b)) return false;
  const left = a.split('.').map(Number),
    right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] > right[i];
  return false;
}

export const spellDie = (rules, school) => rules.spellDice[school] ?? 8;

// A Foundry hero, read as the site's character (the same fields: level kept as xp = level × 100, cells, rob,
// mai, paths, ranks, armor, shield), so that the site's `derived` gives its numbers unchanged.
export function siteChar(s) {
  return {
    xp: (s.level || 1) * 100,
    rob: s.rob,
    cells: { ...s.cells },
    mai: s.mai,
    voieS: s.voieS,
    voieM: s.voieM,
    sch: { ...s.sch },
    fam: { ...s.fam },
    apex: s.apex || 0,
    prof: { arm: s.profArm || 0, shd: s.profShd || 0 },
    armor: s.armor || 'none',
    shield: s.shield || 'none',
    tal: {},
    used: {},
  };
}
export function heroStats(s) {
  return derived(siteChar(s));
}

export function formula(count, die, mod) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 40 ||
    (!dieSizes.includes(die) && die !== 20) ||
    !Number.isInteger(mod) ||
    Math.abs(mod) > 40
  )
    throw new Error('Invalid dice');
  return `${count}d${die}${mod < 0 ? '-' : '+'}${Math.abs(mod)}`;
}
export function d20(mod, style = 'normal') {
  if (!Number.isInteger(mod) || Math.abs(mod) > 40) throw new Error('Invalid dice');
  const m = `${mod < 0 ? '-' : '+'}${Math.abs(mod)}`;
  return style === 'adv' ? `2d20kh${m}` : style === 'dis' ? `2d20kl${m}` : `1d20${m}`;
}
// a natural 20 doubles the damage dice (rules › critMultiplier)
export function damageCount(mastery, natural, rules) {
  return mastery * (natural === 20 ? rules.critMultiplier : 1);
}
// Against Evasion: a natural 1 misses, a natural 20 hits (critical), 1 to 3 under Evasion is a gray hit for half
// damage (the site's weaponOutcome).
export function attackOutcome({ face, total, evasion }) {
  const o = weaponOutcome('', 0, face, total, evasion, null);
  return o.crit ? 'crit' : o.gray ? 'gray' : o.hit ? 'hit' : 'miss';
}
// The range of success of a check against a DC (rules, chapter 2): a natural 1 always fails, a natural 20 is
// an exploit, DC − 3 to DC − 1 is a gray success, DC + 5 a brilliant one.
export function spectrum({ face, total, dc }) {
  if (face === 1) return 'critFail';
  if (face === 20) return 'exploit';
  if (total >= dc + 5) return 'brilliant';
  if (total >= dc) return 'clean';
  return hitGray(face, total, dc) ? 'gray' : 'fail';
}
// Damage taken on a sheet. Order (written for Foundry, not decided in the rules): a gray hit halves the damage
// rolled, the armor takes its amount off each damage die of the attack, then resistance or vulnerability.
export function damageTaken({ raw, dice, perDie, gray = false, multiplier = 1, hp }) {
  if (
    ![raw, dice, perDie, hp].every(Number.isInteger) ||
    raw < 0 ||
    dice < 0 ||
    dice > 40 ||
    perDie < 0 ||
    ![0.5, 1, 2].includes(multiplier)
  )
    throw new Error('Invalid damage');
  const halved = gray ? Math.floor(raw / 2) : raw,
    armor = Math.min(halved, perDie * dice),
    damage = Math.floor((halved - armor) * multiplier);
  return { halved, armor, damage, hp: Math.max(0, hp - damage) };
}

// A public SRD monster, as the site converts it (tools/monster_v2.py, srd-luparis.json: the PROPOSAL of the
// rules, chapter 10; Fred left monster balance « à finir »). Foundry reads the values, it computes none.
export function monsterStat(row, detail) {
  const a = detail?.atk?.[0];
  const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const names = x =>
    Array.isArray(x) && x.length === 2 && x.every(n => typeof n === 'string' && n.length > 0 && n.length <= 80);
  if (
    !names(row?.n) ||
    !int(row.pv, 1, 1500) ||
    !int(detail?.lv, 1, 30) ||
    !int(detail.pal, 1, 5) ||
    !['n', 'm', 'b'].includes(detail.role) ||
    !int(detail.arm, 0, 5) ||
    !int(detail.esq, 1, 40) ||
    !int(detail.dc, 1, 40) ||
    !int(detail.pa, 1, 6) ||
    !Array.isArray(detail.v) ||
    detail.v.length !== 3 ||
    !detail.v.every(v => int(v, -10, 30)) ||
    !names(a?.n) ||
    !int(a.ab, -10, 30) ||
    !int(a.mod, -10, 30) ||
    !int(a.nd, 1, 20) ||
    !dieSizes.includes(a.dd)
  )
    throw new Error('Invalid public monster');
  return {
    names: row.n.slice(),
    attackNames: a.n.slice(),
    level: detail.lv,
    tier: detail.pal,
    role: detail.role,
    attackBonus: a.ab,
    mastery: a.nd,
    weaponDie: a.dd,
    damageBonus: a.mod,
    evasion: detail.esq,
    armor: detail.arm,
    physical: detail.v[0],
    mental: detail.v[1],
    social: detail.v[2],
    dc: detail.dc,
    ap: detail.pa,
    hp: row.pv,
    init: int(row.init, -10, 20) ? row.init : 0,
  };
}
export { SZ };
