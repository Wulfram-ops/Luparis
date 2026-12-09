import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {
  validateRules,
  newerVersion,
  matrix,
  deriveHero,
  formula,
  damageCount,
  resolveHit,
  resolveDamage,
  intercept,
} from '../luparis-playtest/scripts/engine.mjs';
import { checkFeeds, supportedMonsters, SITE } from '../luparis-playtest/scripts/feed.mjs';

const pkg = new URL('../luparis-playtest/', import.meta.url);
const read = async file => JSON.parse(await fs.readFile(new URL(file, pkg)));
const base = validateRules(await read('rules.json'));
const rows = await read('data/monsters.json'),
  bestiary = await read('data/bestiary.json');

test('Matrice, maîtrise, Esquive, critique et armure sans bonus de Tier au d20', () => {
  const h = {
    power: 2,
    finesse: 3,
    resist: 1,
    physical: 1,
    mental: 2,
    social: 0,
    armor: 3,
    armorCap: 2,
    shield: 2,
    shieldCap: 20,
    hitDie: 8,
    level: 3,
  };
  const bonus = matrix(h, 'power', 'physical');
  assert.equal(formula(1, 20, bonus), '1d20+3');
  assert.equal(formula(damageCount(2, 20, base), 8, bonus), '4d8+3');
  assert.equal(formula(damageCount(2, 10, base), 8, -1), '2d8-1');
  // Fred, 9 Dec. 2026 (after the playtest): Minor = 6 + Physical Resistance + armor, Major = 1.5 × Minor,
  // boxes = 2 + Physical Resistance + level / 3
  assert.deepEqual(deriveHero(h), { evasion: 14, minor: 11, major: 16, maxVitality: 5 });
  assert.equal(deriveHero({ ...h, level: 9 }).maxVitality, 7);
  assert.equal(resolveHit({ face: 10, total: 14, evasion: 14 }), true);
  assert.equal(resolveHit({ face: 1, total: 16, evasion: 12 }), false);
  assert.equal(resolveHit({ face: 20, total: 21, evasion: 25 }), true);
  assert.throws(() => formula(1, 7, 0));
});
test('Seuils exacts, résistance, usure et interception', () => {
  const profile = { minor: 3, major: 12, vitality: 4, stamina: 2 };
  const apply = (amount, mods = {}) => resolveDamage({ ...profile, amount, ...mods }, base);
  // wear adds up below Minor; each time the track reaches Major, 1 box (stamina untouched)
  assert.deepEqual(
    (({ boxes, wear, stamina }) => ({ boxes, wear, stamina }))(apply(2)),
    { boxes: 0, wear: 2, stamina: 2 },
  );
  assert.deepEqual(
    (({ boxes, worn, wear }) => ({ boxes, worn, wear }))(apply(2, { wear: 11 })),
    { boxes: 1, worn: 1, wear: 1 },
  );
  assert.equal(apply(2, { stamina: 0 }).boxes, 0);
  assert.equal(apply(3).boxes, 1);
  assert.equal(apply(12).boxes, 2);
  // no Severe any more: a huge hit still costs 2 boxes
  assert.equal(apply(40).boxes, 2);
  assert.equal(apply(21, { multiplier: 0.5 }).boxes, 1);
  assert.equal(apply(26, { vitality: 1 }).vitality, 0);
  assert.deepEqual(intercept(0, false), { allowed: true, stamina: 0 });
  assert.deepEqual(intercept(0, true), { allowed: false, stamina: 0 });
  assert.deepEqual(intercept(2, true), { allowed: true, stamina: 1 });
});
test('Le bestiaire public est filtré et une recharge de règles ne remplace jamais l’objet actif', async () => {
  const good = { ...base, version: '0.2.0', notes: '<script>not loaded</script>' };
  const json = x => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } });
  const result = await checkFeeds(base, async (url, opts) => {
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.redirect, 'error');
    return json(url === SITE.rules ? good : url === SITE.catalogue ? rows : bestiary);
  });
  assert.equal(result.rules.version, '0.2.0');
  assert.equal(result.rules.notes, undefined);
  assert.equal(base.version, (await read('rules.json')).version);
  assert.deepEqual(Object.keys(result.monsters), ['s-goblin', 's-hobgoblin']);
  assert.equal(result.monsters['s-goblin'].attackBonus, 2);
  assert.equal(result.monsters['s-goblin'].vitality, 2);
  assert.equal(newerVersion('0.12.0', '0.2.0'), true);
  assert.equal(newerVersion('0.2.0', '0.2.0'), false);
  assert.throws(() => validateRules({ ...base, critMultiplier: 100 }));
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
