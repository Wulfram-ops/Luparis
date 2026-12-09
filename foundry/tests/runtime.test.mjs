import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { SITE } from '../luparis-playtest/scripts/feed.mjs';

const pkg = new URL('../luparis-playtest/', import.meta.url);
const read = file => fs.readFile(new URL(file, pkg), 'utf8');

test('Parcours MJ : démarrage, moulin, jet, dégâts et changement de version gardé hors séance', async () => {
  const hooks = {},
    stored = new Map(),
    info = [],
    warnings = [],
    actors = [],
    scenes = [],
    sent = [];
  const base = JSON.parse(await read('rules.json'));
  const fr = JSON.parse(await read('lang/fr.json')).LUPARIS;
  const en = JSON.parse(await read('lang/en.json')).LUPARIS;
  const manifest = JSON.parse(await read('system.json'));
  assert.deepEqual(Object.keys(fr), Object.keys(en));
  for (const path of [...manifest.esmodules, ...manifest.styles, ...manifest.languages.map(x => x.path)])
    await read(path);
  const localize = k => fr[k.split('.').at(-1)] ?? k;
  const doc = ({ flags = {}, ...other }) => ({ ...other, getFlag: (scope, key) => flags[scope]?.[key] });
  let storedBuild,
    updateCount = 0;
  let menu,
    Sheet,
    dialog,
    reloaded = false,
    remoteRules = null;
  class App {
    async _prepareContext() {
      return { actor: this.actor };
    }
    render() {}
  }
  class Dice {
    constructor(formula) {
      this.formula = formula;
    }
    async evaluate() {
      this.dice = [{ results: [{ result: 20, active: true }] }];
      this.total = this.formula.startsWith('1d20') ? 23 : 19;
      return this;
    }
    async toMessage(message) {
      sent.push({ formula: this.formula, ...message });
    }
  }
  Object.assign(globalThis, {
    Hooks: { once: (key, handler) => (hooks[key] = handler), on: (key, handler) => (hooks[key] = handler) },
    CONFIG: { Actor: {}, Combat: {} },
    CONST: { GRID_TYPES: { SQUARE: 1 }, GRID_DIAGONALS: { RECTILINEAR: 3 } },
    location: {
      reload() {
        reloaded = true;
      },
    },
    ui: { notifications: { warn: x => warnings.push(x), info: x => info.push(x) } },
    Actor: {
      create: async x => {
        const a = doc({ id: `a${actors.length}`, ...x });
        actors.push(a);
        return a;
      },
    },
    Scene: {
      create: async x => {
        const a = doc(x);
        scenes.push(a);
        return a;
      },
    },
    ChatMessage: { getSpeaker: () => ({ alias: 'test' }) },
    game: {
      i18n: {
        lang: 'fr',
        localize,
        format: (key, data) => localize(key).replace(/\{(\w+)\}/g, (_, k) => String(data[k])),
      },
      user: { id: 'gm', isGM: true },
      users: [{ id: 'gm', active: true }],
      actors,
      scenes,
      settings: {
        register: (_id, k, option) => stored.set(k, option.default),
        registerMenu: (_id, _k, option) => (menu = new option.type()),
        get: (_id, k) => stored.get(k),
        set: async (_id, k, v) => {
          stored.set(k, v);
        },
      },
    },
    foundry: {
      abstract: { TypeDataModel: class {} },
      data: {
        fields: {
          NumberField: class {
            constructor(o) {
              this.initial = o.initial;
            }
          },
        },
      },
      documents: { Actor: class {} },
      dice: { Roll: Dice },
      applications: {
        api: {
          ApplicationV2: App,
          HandlebarsApplicationMixin: x => x,
          DialogV2: { input: async () => dialog, confirm: async () => true },
        },
        sheets: { ActorSheetV2: App },
        apps: { DocumentSheetConfig: { registerSheet: (_a, _id, c) => (Sheet = c) } },
      },
    },
    fetch: async path => {
      if (path === SITE.rules)
        return remoteRules
          ? new Response(JSON.stringify(remoteRules), { headers: { 'content-type': 'application/json' } })
          : new Response('', { status: 404 });
      if (path === SITE.catalogue || path === SITE.bestiary) throw new Error('offline');
      if (path.endsWith('assets/moulin.webp')) return new Response(null, { headers: { 'content-type': 'image/webp' } });
      return new Response(await read(path.split('luparis-playtest/').at(-1)));
    },
  });
  await import('../luparis-playtest/scripts/foundry.mjs');
  hooks.init();
  await hooks.ready();
  const options = menu.constructor.DEFAULT_OPTIONS.actions;
  await options.check.call(menu);
  await options.seed.call(menu);
  await options.seed.call(menu);
  assert.deepEqual(Object.keys(CONFIG.Actor.dataModels), ['hero', 'creature']);
  assert.equal(actors.length, 7);
  assert.equal(scenes.length, 1);
  assert.equal(scenes[0].tokens.length, 7);
  assert.equal(scenes[0].grid.diagonals, 3);
  // Manhattan on every new scene, unless the creation data already chose a rule.
  const sceneSource = {};
  hooks.preCreateScene({ updateSource: x => Object.assign(sceneSource, x) }, { name: 'Autre carte' });
  assert.equal(sceneSource['grid.diagonals'], 3);
  const keptSource = {};
  hooks.preCreateScene({ updateSource: x => Object.assign(keptSource, x) }, { grid: { diagonals: 0 } });
  assert.deepEqual(keptSource, {});
  assert.equal(CONFIG.Combat.initiative.formula, '1d20 + @init');
  // heavy shield: no Evasion bonus, +2 armor (chain shirt 3 + large shield 2), Finesse capped at +2
  assert.deepEqual([actors[0].system.shield, actors[0].system.armor, actors[0].system.shieldCap], [0, 5, 2]);
  assert.equal(actors[3].system.init, 1); // hobgoblin
  assert.equal(actors[4].system.init, 2); // goblin
  assert.equal(scenes[0].background.src, 'systems/luparis-playtest/assets/moulin.webp');
  const player = new Sheet();
  player.isEditable = true;
  const hero = actors[0];
  const saved = Object.fromEntries(
    Object.entries(CONFIG.Actor.dataModels.hero.defineSchema()).map(([k, v]) => [k, v.initial]),
  );
  player.actor = {
    ...hero,
    system: { ...saved, ...hero.system },
    getFlag: (_id, key) => (key === 'xpBuild' ? storedBuild : undefined),
    update: async fields => {
      updateCount++;
      for (const [k, v] of Object.entries(fields)) {
        if (k.startsWith('system.')) player.actor.system[k.slice(7)] = v;
        if (k.endsWith('.xpBuild')) storedBuild = v;
      }
    },
  };
  player.element = { querySelector: key => (key === '[data-matrix]' ? { value: 'power:physical' } : null) };
  assert.equal((await player._prepareContext({})).cells.length, 9);
  await player.attack();
  assert.equal(sent[0].formula, '1d20+3');
  assert.match(sent[0].flavor, /d20 naturel 20.*19/);
  dialog = { total: 19, natural: 14, raw: 15, adjustment: 0, multi: 1, pierce: 0 };
  await player.receive();
  assert.equal(player.actor.system.vitality, 4); // 1 box on a 5-box sentinel (Minor 13, Major 19).
  dialog = { used: true };
  await player.intercept();
  assert.equal(player.actor.system.stamina, 4);
  player.actor.system.shieldCap = 20; // a light shield (no Finesse cap) does not allow Intercept
  await player.intercept();
  assert.equal(player.actor.system.stamina, 4);
  assert.equal(warnings.length, 1);
  warnings.length = 0;
  player.actor.system.shieldCap = 2;
  remoteRules = { ...base, version: '0.2.0', spellDice: { ...base.spellDice, afflux: 10 } };
  await options.check.call(menu);
  assert.equal((await menu._prepareContext({})).next, '0.2.0');
  game.users.push({ id: 'player', active: true });
  await options.accept.call(menu);
  assert.equal(reloaded, false);
  assert.equal(warnings.length, 1);
  game.users.pop();
  await options.accept.call(menu);
  assert.equal(stored.get('pinned').version, '0.2.0');
  assert.equal(reloaded, true);
  await hooks.ready();
  player.element = {
    querySelector: key =>
      key === '[data-matrix]' ? { value: 'power:mental' } : key === '[data-school]' ? { value: 'afflux' } : null,
  };
  await player.attack();
  assert.match(sent.at(-1).flavor, /4d10\+2/);
  assert.equal((await player._prepareContext({})).spellOptions.find(s => s.key === 'afflux').die, 10);
  remoteRules = { ...base, version: '0.3.0', spellDice: { ...base.spellDice, afflux: 12 } };
  game.combat = { started: true };
  await hooks.ready();
  assert.equal(stored.get('pinned').version, '0.2.0');
  game.combat = { started: false };
  await hooks.ready();
  assert.equal(stored.get('pinned').version, '0.3.0');
  await player.attack();
  assert.match(sent.at(-1).flavor, /4d12/);
  assert.equal(storedBuild, undefined); // Existing heroes were not migrated.
  const { blank } = await import('../luparis-playtest/scripts/progression.mjs');
  const draft = blank();
  const values = (o, prefix) => Object.fromEntries(Object.keys(o).map(k => [prefix + k, o[k]]));
  dialog = {
    xp: 150,
    ...values(draft.st, 'stat_'),
    ...values(draft.sch, 'sch_'),
    ...values(draft.fam, 'fam_'),
    ...values(draft.tal, 'tal_'),
    apex: 0,
    dv: 6,
    profarm: 0,
    profshd: 0,
    patron: '',
    armor: 'none',
    shield: 'none',
    weapon: '',
    size: 'one',
    rank_0: 0,
    name_0: '',
  };
  const before = updateCount;
  dialog.sch_afflux = 2;
  await assert.rejects(player.editBuild(), /rang/);
  assert.equal(updateCount, before);
  dialog.sch_afflux = 1;
  await player.editBuild();
  assert.equal(storedBuild.xp, 150);
  assert.equal((await player._prepareContext({})).limits.remaining, 110);
  assert.deepEqual(
    (await player._prepareContext({})).spellOptions.map(x => x.key),
    ['afflux'],
  );
  await player.attack();
  assert.match(sent.at(-1).flavor, /2d12\+0/); // Last feed (experimental only), rank 1 crit.
  game.user.isGM = false;
  dialog.xp = 10000;
  dialog.sch_afflux = 0;
  dialog.fam_taille = 1;
  await player.editBuild();
  assert.equal(storedBuild.xp, 150);
  assert.equal(storedBuild.fam.taille, 1);
  assert.equal((await player._prepareContext({})).spellOptions.length, 0);
  // An XP hero without a trained large shield cannot Intercept, whatever its old test value.
  warnings.length = 0;
  const staminaBefore = player.actor.system.stamina;
  await player.intercept();
  assert.equal(warnings.length, 1);
  assert.equal(player.actor.system.stamina, staminaBefore);
  game.combat.started = true;
  await assert.rejects(player.editBuild(), /combat/);
});
