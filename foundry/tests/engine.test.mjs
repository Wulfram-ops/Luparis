import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {
  validateRules,
  newerVersion,
  heroStats,
  formula,
  d20,
  damageCount,
  attackOutcome,
  spectrum,
  damageTaken,
  monsterStat,
  schools,
  spellDie,
} from '../luparis-playtest/scripts/engine.mjs';
import { setHero } from '../luparis-playtest/scripts/site-rules.mjs';
import { checkFeeds, supportedMonsters, SITE } from '../luparis-playtest/scripts/feed.mjs';

const pkg = new URL('../luparis-playtest/', import.meta.url);
const read = async file => JSON.parse(await fs.readFile(new URL(file, pkg)));
const base = validateRules(await read('rules.json'));
const rows = await read('data/monsters.json'),
  bestiary = await read('data/bestiary.json');
const zeros = keys => Object.fromEntries(keys.map(k => [k, 0]));
const CELLS = ['P_phy', 'F_phy', 'R_phy', 'P_men', 'F_men', 'R_men', 'P_soc', 'F_soc', 'R_soc'];
const hero = ({ cells = {}, sch = {}, fam = {}, ...rest }) => ({
  level: 3,
  rob: 2,
  mai: 1,
  voieS: 'P_men',
  voieM: 'P_phy',
  apex: 0,
  profArm: 0,
  profShd: 0,
  armor: 'none',
  shield: 'none',
  ...rest,
  cells: { ...zeros(CELLS), ...cells },
  sch: { ...zeros(schools), ...sch },
  fam: { taille: 0, estoc: 0, cont: 0, hast: 0, tir: 0, martial: 0, nat: 0, ...fam },
});

test('Le flux de règles porte les chiffres des héros du site ; Prisme facultatif en d8', () => {
  assert.equal(base.hero.hpPerToughness, 10);
  assert.equal(base.hero.evasionBase, 10);
  assert.equal(base.hero.armorHeavyPerDie, 2);
  assert.equal(spellDie(base, 'prisme'), 8);
  assert.equal(validateRules({ ...base, spellDice: { ...base.spellDice, prisme: 10 } }).spellDice.prisme, 10);
  assert.throws(() => validateRules({ ...base, hero: { hpPerToughness: 99 } }), /hero/);
  assert.throws(() => validateRules({ ...base, hero: { unknown: 1 } }), /hero/);
  assert.throws(() => validateRules({ ...base, spellDice: { afflux: 8 } }), /spell/);
  assert.throws(() => validateRules({ ...base, critMultiplier: 100 }));
  // an old pinned feed without hero gets the site's defaults
  const { hero: _h, ...old } = base;
  assert.equal(validateRules(old).hero.hpPerToughness, 10);
});

test('Fiche v2 calculée par les formules du site : PV, Esquive, armure par dé, Maîtrise', () => {
  setHero(base.hero);
  // the mill's tank: Toughness 4, chain shirt (medium, 1 per die) and large shield (+1 per die)
  const tank = heroStats(
    hero({ rob: 4, cells: { P_phy: 2, F_men: 1 }, profArm: 2, profShd: 1, armor: 'chem', shield: 'grand' }),
  );
  assert.deepEqual([tank.hp, tank.eva, tank.red, tank.P, tank.mai], [40, 11, 2, 1, 1]);
  // Evasion = 10 + Dexterity + Wisdom; medium armor caps Dexterity at +2, heavy removes it
  assert.equal(heroStats(hero({ cells: { F_phy: 3, F_men: 1 } })).eva, 14);
  assert.equal(heroStats(hero({ cells: { F_phy: 3, F_men: 1 }, profArm: 2, armor: 'chem' })).eva, 13);
  assert.equal(heroStats(hero({ cells: { F_phy: 3, F_men: 1 }, profArm: 3, armor: 'harn' })).eva, 11);
  // untrained armor still protects but costs 2 Evasion (provisional)
  const untrained = heroStats(hero({ cells: { F_phy: 1 }, armor: 'chem' }));
  assert.deepEqual([untrained.eva, untrained.red, untrained.armOk], [9, 1, false]);
  // small shields give Evasion, only with training
  assert.equal(heroStats(hero({ profShd: 1, shield: 'ecu' })).eva, 12);
  assert.equal(heroStats(hero({ shield: 'ecu' })).eva, 10);
  // hit points: Toughness × 10, + Toughness × 2 at each new tier (levels 7, 13, 19, 25)
  assert.deepEqual(
    [1, 6, 7, 13, 25, 30].map(level => heroStats(hero({ rob: 4, level })).hp),
    [40, 40, 48, 56, 72, 72],
  );
  assert.equal(heroStats(hero({ mai: 3 })).mai, 3);
  // Mana and Breath: the site's tables
  assert.equal(heroStats(hero({ sch: { afflux: 2 } })).mana, 6);
  assert.equal(heroStats(hero({ fam: { taille: 1 }, cells: { R_phy: 2 } })).st, 3);
  // the feed chosen by the GM changes the numbers (one source)
  setHero({ ...base.hero, hpPerToughness: 12 });
  assert.equal(heroStats(hero({ rob: 2 })).hp, 24);
  setHero(base.hero);
});

test('Jets : d20, touche grise à moitié, critique, spectre de réussite, dégâts subis', () => {
  assert.equal(d20(3), '1d20+3');
  assert.equal(d20(-1, 'adv'), '2d20kh-1');
  assert.equal(formula(damageCount(2, 20, base), 8, 3), '4d8+3');
  assert.equal(formula(damageCount(2, 12, base), 8, -2), '2d8-2');
  assert.throws(() => formula(1, 7, 0));
  const at = (face, total) => attackOutcome({ face, total, evasion: 14 });
  assert.deepEqual(
    [at(1, 30), at(20, 5), at(10, 14), at(10, 13), at(10, 11), at(10, 10)],
    ['miss', 'crit', 'hit', 'gray', 'gray', 'miss'],
  );
  const sp = (face, total) => spectrum({ face, total, dc: 15 });
  assert.deepEqual(
    [sp(1, 25), sp(20, 3), sp(10, 20), sp(10, 15), sp(10, 12), sp(10, 11)],
    ['critFail', 'exploit', 'brilliant', 'clean', 'gray', 'fail'],
  );
  // gray hit halves, then the armor takes its amount off each die, then resistance
  assert.deepEqual(damageTaken({ raw: 13, dice: 2, perDie: 2, gray: true, hp: 40 }), {
    halved: 6,
    armor: 4,
    damage: 2,
    hp: 38,
  });
  assert.equal(damageTaken({ raw: 3, dice: 2, perDie: 2, hp: 40 }).damage, 0);
  assert.equal(damageTaken({ raw: 20, dice: 1, perDie: 0, multiplier: 0.5, hp: 5 }).hp, 0);
  assert.throws(() => damageTaken({ raw: 1, dice: 1, perDie: 0, multiplier: 3, hp: 5 }));
});

test('Monstres : Foundry lit la conversion v2 du site sans la recalculer', () => {
  const goblin = monsterStat(
    rows.find(r => r.id === 's-goblin'),
    bestiary['s-goblin'],
  );
  assert.deepEqual(
    [goblin.level, goblin.tier, goblin.role, goblin.evasion, goblin.armor, goblin.attackBonus, goblin.hp, goblin.dc],
    [1, 1, 'n', 13, 1, 3, 7, 11],
  );
  assert.deepEqual([goblin.mastery, goblin.weaponDie, goblin.damageBonus], [1, 6, 3]);
  assert.throws(() => monsterStat(rows[0], { ...bestiary[rows[0].id], role: 'x' }));
  assert.throws(() => monsterStat({ ...rows[0], pv: 0 }, bestiary[rows[0].id]));
});

test('Le bestiaire public est filtré et une recharge de règles ne remplace jamais l’objet actif', async () => {
  const good = { ...base, version: '0.9.0', notes: '<script>not loaded</script>' };
  const json = x => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } });
  const result = await checkFeeds(base, async (url, opts) => {
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.redirect, 'error');
    return json(url === SITE.rules ? good : url === SITE.catalogue ? rows : bestiary);
  });
  assert.equal(result.rules.version, '0.9.0');
  assert.equal(result.rules.notes, undefined);
  assert.equal(base.version, (await read('rules.json')).version);
  assert.ok(Object.keys(result.monsters).length > 150);
  assert.equal(result.monsters['s-goblin'].attackBonus, 3);
  assert.equal(result.monsters['s-goblin'].hp, 7);
  assert.equal(newerVersion('0.12.0', '0.2.0'), true);
  assert.equal(newerVersion('0.2.0', '0.2.0'), false);
  assert.throws(() => supportedMonsters([], {}));
});
test('Règles 404 et bestiaire réseau indisponible ne cassent pas le démarrage', async () => {
  const result = await checkFeeds(base, async url => {
    if (url === SITE.rules) return new Response('404', { status: 404 });
    throw new Error('offline');
  });
  assert.deepEqual(result, { rules: null, monsters: null, rulesReachable: false });
  assert.ok(supportedMonsters(rows, bestiary)['s-hobgoblin']);
});
