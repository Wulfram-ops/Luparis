import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planCompendium, syncCompendium, PACK_NAME } from '../luparis-playtest/scripts/compendium.mjs';
import { bestiarySnapshot, supportedMonsters } from '../luparis-playtest/scripts/feed.mjs';

const read = async name => JSON.parse(await readFile(new URL('../luparis-playtest/data/' + name, import.meta.url)));
const input = supportedMonsters(await read('monsters.json'), await read('bestiary.json'));
const id = 'luparis-playtest';
const collection = 'world.' + PACK_NAME;
const doc = (x, n) => ({ ...x, id: n, getFlag: (scope, key) => x.flags?.[scope]?.[key] });

test('Le compendium dédié se met à jour sans doublon et sans toucher aux acteurs déjà placés', async () => {
  let allow = true,
    updates = 0,
    creates = 0;
  const settings = new Map(),
    packDocs = [],
    packs = new Map();
  const sceneActor = { id: 'previously-placed', system: { vitality: 1, attackBonus: 2 } };
  const game = {
    settings: { get: (_i, k) => settings.get(k), set: async (_i, k, v) => settings.set(k, v) },
    actors: [sceneActor],
    packs: { get: k => packs.get(k), some: f => [...packs.values()].some(f) },
  };
  const Actor = {
    createDocuments: async (rows, opts) => {
      assert.equal(opts.pack, collection);
      creates += rows.length;
      for (const row of rows) packDocs.push(doc(row, String(packDocs.length)));
    },
    updateDocuments: async (rows, opts) => {
      assert.equal(opts.pack, collection);
      updates += rows.length;
      for (const v of rows)
        Object.assign(
          packDocs.find(d => d.id === v._id),
          v,
        );
    },
  };
  const Collection = {
    createCompendium: async meta => {
      assert.equal(meta.type, 'Actor');
      assert.equal(meta.system, id);
      const pack = {
        collection,
        documentName: 'Actor',
        locked: true,
        getDocuments: async () => packDocs,
        configure: async ({ locked }) => {
          pack.locked = locked;
        },
      };
      packs.set(collection, pack);
      return pack;
    },
  };
  const args = { game, Actor, Collection, id, input, fr: true, mayWrite: () => allow };
  await syncCompendium(args);
  await syncCompendium(args);
  const total = Object.keys(input).length,
    goblin = () => packDocs.find(d => d.getFlag(id, 'catalogueSource') === 's-goblin');
  assert.equal(creates, total);
  assert.equal(updates, 0);
  assert.equal(goblin().name, 'Gobelin');
  assert.deepEqual(goblin().system.hp, { value: 7, max: 7 });
  assert.ok(packs.get(collection).locked);
  const remote = { ...input, 's-goblin': { ...input['s-goblin'], attackBonus: 4 } };
  allow = false;
  await syncCompendium({ ...args, input: remote });
  assert.equal(updates, 0);
  allow = true;
  await syncCompendium({ ...args, input: remote });
  assert.equal(updates, 1);
  assert.equal(goblin().system.attackBonus, 4);
  assert.equal(sceneActor.system.attackBonus, 2);
  assert.equal(sceneActor.system.vitality, 1);
});
test('Un document local non synchronisé n’est ni modifié ni supprimé', () => {
  const local = doc({ name: 'Gobelin local', system: { vitality: 1 } }, 'local');
  const result = planCompendium(input, [local], id, 1);
  assert.equal(result.create.length, Object.keys(input).length);
  assert.deepEqual(result.update, []);
  assert.throws(() => planCompendium({}, [local], id, 1));
});

test('Le catalogue public fournit des profils compatibles au-delà des deux acteurs de démonstration', async () => {
  const fixtures = new URL('../../', import.meta.url);
  const rows = JSON.parse(await readFile(new URL('srd-monsters.json', fixtures)));
  const details = JSON.parse(await readFile(new URL('srd-luparis.json', fixtures)));
  const all = supportedMonsters(rows, details);
  assert.ok(Object.keys(all).length > 150);
  for (const key of ['s-goblin', 's-hobgoblin', 's-wolf', 's-skeleton', 's-zombie', 's-ogre']) assert.ok(all[key], key);
  assert.ok(Object.values(all).every(x => x.hp >= 1 && x.evasion >= 1 && x.level >= 1 && x.level <= 30));
  const retained = bestiarySnapshot(all, input, { 's-wolf': { ...all['s-wolf'], attackBonus: 4 } });
  assert.equal(Object.keys(retained).length, Object.keys(all).length);
  assert.equal(retained['s-wolf'].attackBonus, 4);
  assert.ok(retained['s-zombie']);
  assert.throws(() => supportedMonsters([...rows, rows.find(x => x.id === 's-goblin')], details), /Duplicate/);
});
test('Un monstre hors limites et une entrée hors SRD ne bloquent pas le catalogue', async () => {
  const rows = await read('monsters.json');
  const details = await read('bestiary.json');
  const goblin = rows.find(x => x.id === 's-goblin');
  const sample = details[goblin.id];
  const more = [
    { ...goblin, id: 's-invalid', pv: 0 },
    { ...goblin, id: 's-not-public', src: 'custom' },
    { ...goblin, id: 's-second-attack' },
  ];
  const all = supportedMonsters([...rows, ...more], {
    ...details,
    's-invalid': sample,
    's-not-public': sample,
    's-second-attack': { ...sample, atk: [{ ...sample.atk[0], nd: 99 }, sample.atk[0]] },
  });
  assert.ok(all['s-second-attack']);
  assert.equal(all['s-second-attack'].mastery, 1);
  assert.ok(!all['s-invalid'] && !all['s-not-public']);
  assert.equal(Object.keys(all).length, Object.keys(supportedMonsters(rows, details)).length + 1);
});
