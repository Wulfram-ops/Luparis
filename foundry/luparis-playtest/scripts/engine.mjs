import { HERO } from './xp-rules.mjs';
export const intentions = ['power', 'finesse', 'resist'];
export const domains = ['physical', 'mental', 'social'];
export const dieSizes = [4, 6, 8, 10, 12];
export const schools = ['afflux', 'creuset', 'mirage', 'horizon', 'eidolon', 'egide', 'harmonie'];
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
  const spellDice = input.spellDice ?? Object.fromEntries(schools.map(school => [school, 8]));
  if (
    typeof spellDice !== 'object' ||
    Object.keys(spellDice).length !== schools.length ||
    schools.some(school => !Object.hasOwn(spellDice, school) || !dieSizes.includes(spellDice[school]))
  ) {
    throw new Error('Unsupported Luparis spell dice');
  }
  return { schema, version, base, critMultiplier, wearStamina, feetPerCell, spellDice: { ...spellDice } };
}

export function newerVersion(a, b) {
  if (!versionRE.test(a) || !versionRE.test(b)) return false;
  const left = a.split('.').map(Number),
    right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] > right[i];
  return false;
}
export function matrix(stats, intention, domain) {
  if (!intentions.includes(intention) || !domains.includes(domain)) throw new Error('Invalid matrix cell');
  return Number(stats[intention]) + Number(stats[domain]);
}
export function deriveHero(s) {
  const cap = Math.min(s.armorCap, s.shieldCap);
  // Fred, 9 Dec. 2026 (site rules, rules.json hero): no hit die, two thresholds only. Minor = 6 + Physical
  // Resistance + armor, Major = 1.5 × Minor (down), boxes = 2 + Physical Resistance + level / 3.
  const rphy = matrix(s, 'resist', 'physical'),
    minor = Math.max(1, HERO.minorBase + rphy + s.armor),
    major = Math.max(minor + 1, Math.floor((minor * HERO.majorPct) / 100));
  return {
    evasion: 10 + Math.min(matrix(s, 'finesse', 'physical'), cap) + s.shield,
    minor,
    major,
    maxVitality: Math.max(1, HERO.boxesBase + rphy + Math.floor(s.level / HERO.boxesLevelDiv)),
  };
}
export function formula(count, die, mod) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 15 ||
    (!dieSizes.includes(die) && die !== 20) ||
    !Number.isInteger(mod) ||
    Math.abs(mod) > 40
  )
    throw new Error('Invalid dice');
  return `${count}d${die}${mod < 0 ? '-' : '+'}${Math.abs(mod)}`;
}
export function resolveHit({ face, total, evasion }) {
  return face === 20 || (face !== 1 && total >= evasion);
}
export function damageCount(tier, natural, rules) {
  return tier * (natural === 20 ? rules.critMultiplier : 1);
}
// Wear (Fred, 9 Dec. 2026): damage stopped by armor adds up; each time the track reaches Major, 1 box.
// Stamina no longer pays for wear; `rules` stays in the signature for older callers.
// Two thresholds only (Fred, 9 Dec. 2026): a hit at or above Major costs 2 boxes at most.
export function resolveDamage(
  { amount, minor, major, vitality, stamina, wear = 0, multiplier = 1, pierce = 0 },
  rules,
) {
  if (
    ![0.5, 1, 2].includes(multiplier) ||
    !Number.isInteger(pierce) ||
    pierce < 0 ||
    pierce > 20 ||
    ![amount, minor, major, vitality, stamina, wear].every(Number.isFinite) ||
    wear < 0 ||
    major < 1
  )
    throw new Error('Invalid damage');
  const damage = Math.max(0, Math.floor(amount * multiplier));
  const reduction = Math.min(minor, pierce);
  let boxes = 0,
    track = wear,
    worn = 0;
  if (damage >= major - reduction) boxes = 2;
  else if (damage >= minor - reduction) boxes = 1;
  else {
    track += damage;
    while (track >= major) {
      track -= major;
      worn++;
    }
    boxes = worn;
  }
  return {
    damage,
    boxes: Math.min(vitality, boxes),
    worn,
    wear: track,
    vitality: Math.max(0, vitality - boxes),
    stamina,
  };
}
export function intercept(stamina, alreadyUsed) {
  return alreadyUsed ? { allowed: stamina >= 1, stamina: Math.max(0, stamina - 1) } : { allowed: true, stamina };
}
export function monsterStat(row, detail) {
  const a = detail?.atk?.[0];
  const cr =
    { 0: 0, '1/8': 0.125, '1/4': 0.25, '1/2': 0.5 }[row?.fp] ?? (/^[1-9]\d?$/.test(row?.fp) ? Number(row.fp) : NaN);
  if (
    !Number.isFinite(cr) ||
    cr > 30 ||
    !Array.isArray(row?.n) ||
    row.n.length !== 2 ||
    !row.n.every(x => typeof x === 'string' && x.length > 0 && x.length <= 80) ||
    !Number.isInteger(row.ca) ||
    row.ca < 1 ||
    row.ca > 40 ||
    !Number.isInteger(row.pv) ||
    row.pv < 1 ||
    row.pv > 1500 ||
    !Array.isArray(a?.n) ||
    a.n.length !== 2 ||
    !a.n.every(x => typeof x === 'string' && x.length > 0 && x.length <= 80) ||
    !Number.isInteger(a.mod) ||
    Math.abs(a.mod) > 20 ||
    !Number.isInteger(a.nd) ||
    a.nd < 1 ||
    a.nd > 5 ||
    !dieSizes.includes(a.dd)
  )
    throw new Error('Invalid public monster');
  const major = Math.round(7 + cr);
  return {
    names: row.n.slice(),
    attackNames: a.n.slice(),
    attackBonus: a.mod,
    tier: a.nd,
    weaponDie: a.dd,
    evasion: row.ca,
    minor: 0,
    major,
    vitality: Math.min(99, Math.max(1, Math.round(row.pv / (4 + cr)))),
    init: Number.isInteger(row.init) ? Math.max(-10, Math.min(20, row.init)) : 0,
  };
}
