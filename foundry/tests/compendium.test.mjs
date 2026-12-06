import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planCompendium, syncCompendium, PACK_NAME } from '../luparis-playtest/scripts/compendium.mjs';
import { supportedMonsters } from '../luparis-playtest/scripts/feed.mjs';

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
  assert.equal(creates, 2);
  assert.equal(updates, 0);
  assert.equal(packDocs[0].name, 'Gobelin');
  assert.ok(packs.get(collection).locked);
  const remote = { ...input, 's-goblin': { ...input['s-goblin'], attackBonus: 3 } };
  allow = false;
  await syncCompendium({ ...args, input: remote });
  assert.equal(updates, 0);
  allow = true;
  await syncCompendium({ ...args, input: remote });
  assert.equal(updates, 1);
  assert.equal(packDocs[0].system.attackBonus, 3);
  assert.equal(sceneActor.system.attackBonus, 2);
  assert.equal(sceneActor.system.vitality, 1);
});
test('Un document local non synchronisé n’est ni modifié ni supprimé', () => {
  const local = doc({ name: 'Gobelin local', system: { vitality: 1 } }, 'local');
  const result = planCompendium(input, [local], id, 1);
  assert.equal(result.create.length, 2);
  assert.deepEqual(result.update, []);
  assert.throws(() => planCompendium({}, [local], id, 1));
});
