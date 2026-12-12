import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { SITE } from '../luparis-playtest/scripts/feed.mjs';

const pkg = new URL('../luparis-playtest/', import.meta.url);
const read = file => fs.readFile(new URL(file, pkg), 'utf8');

test('Parcours MJ en règles v2 : démarrage, moulin, jets, dégâts, flux de règles et migration', async () => {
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
  const doc = ({ flags = {}, ...other }) => {
    const d = {
      ...other,
      flags,
      getFlag: (scope, key) => flags[scope]?.[key],
      update: async changes => {
        for (const [k, v] of Object.entries(changes)) {
          if (k === 'system') d.system = v;
          else if (k.startsWith('flags.')) {
            const [, scope, key] = k.split('.');
            (flags[scope] ??= {})[key] = v;
          } else if (k.startsWith('system.')) {
            const path = k.slice(7).split('.');
            let o = d.system;
            for (const p of path.slice(0, -1)) o = o[p] ??= {};
            o[path.at(-1)] = v;
          }
        }
      },
    };
    return d;
  };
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
  class Field {
    constructor(o) {
      Object.assign(this, o);
    }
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
      abstract: {
        TypeDataModel: class {
          static migrateData(source) {
            return source;
          }
        },
      },
      data: {
        fields: {
          NumberField: Field,
          StringField: Field,
          BooleanField: Field,
          SchemaField: class {
            constructor(fields) {
              this.fields = fields;
              this.initial = Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.initial]));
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
  const mod = await import('../luparis-playtest/scripts/foundry.mjs');
  hooks.init();
  await hooks.ready();
  const options = menu.constructor.DEFAULT_OPTIONS.actions;
  await options.check.call(menu);
  await options.seed.call(menu);
  await options.seed.call(menu);
  const { hero: Hero, creature: Creature } = CONFIG.Actor.dataModels;
  assert.deepEqual(Object.keys(CONFIG.Actor.dataModels), ['hero', 'creature']);
  assert.deepEqual(CONFIG.Actor.trackableAttributes.hero.bar, ['hp', 'mana', 'stamina']);
  assert.equal(actors.length, 7);
  assert.equal(scenes.length, 1);
  assert.equal(scenes[0].tokens.length, 7);
  assert.equal(scenes[0].grid.diagonals, 3);
  assert.ok(actors.every(a => a.getFlag('luparis-playtest', 'rv') === 2));
  // Manhattan on every new scene, unless the creation data already chose a rule.
  const sceneSource = {};
  hooks.preCreateScene({ updateSource: x => Object.assign(sceneSource, x) }, { name: 'Autre carte' });
  assert.equal(sceneSource['grid.diagonals'], 3);
  const keptSource = {};
  hooks.preCreateScene({ updateSource: x => Object.assign(keptSource, x) }, { grid: { diagonals: 0 } });
  assert.deepEqual(keptSource, {});
  assert.equal(CONFIG.Combat.initiative.formula, '1d20 + @init');
  assert.equal(scenes[0].background.src, 'systems/luparis-playtest/assets/moulin.webp');
  // the monsters are the site's v2 conversion, at full hit points
  assert.deepEqual(
    [actors[3].system.evasion, actors[3].system.armor, actors[3].system.hp.max, actors[3].system.init],
    [13, 2, 11, 1],
  );
  assert.deepEqual([actors[4].system.attackBonus, actors[4].system.damageBonus, actors[4].system.hp.value], [3, 3, 7]);
  // A sheet works on the prepared data model, like Foundry's.
  const model = (Model, source) => {
    const initial = Object.fromEntries(
      Object.entries(Model.defineSchema()).map(([k, f]) => [k, structuredClone(f.initial)]),
    );
    const m = Object.assign(new Model(), initial, structuredClone({ ...source }));
    m.prepareDerivedData?.();
    return m;
  };
  let dom = {};
  const sheet = actor => {
    const s = new Sheet();
    s.isEditable = true;
    s.actor = actor;
    s.element = { querySelector: key => dom[key] ?? null, querySelectorAll: key => dom[key] ?? [] };
    return s;
  };
  const tank = actors[0];
  const refresh = a => (a.system = model(Hero, a.system));
  refresh(tank);
  assert.deepEqual(
    [tank.system.hp.max, tank.system.evasion, tank.system.armorPerDie, tank.system.init],
    [40, 11, 2, 0],
  );
  const player = sheet(tank);
  const ctx = await player._prepareContext({});
  assert.equal(ctx.cellOptions.length, 9);
  assert.deepEqual(
    ctx.sources.map(x => x.value),
    ['weapon'],
  );
  assert.ok(ctx.summary.some(([k, v]) => k === 'Esquive' && v === 11));
  // weapon attack with the martial path (Physical Power +2), natural 20: Mastery dice doubled
  await player.attack();
  assert.equal(sent[0].formula, '1d20+2');
  assert.match(sent[0].flavor, /d20 naturel 20.*2d8\+2 = 19/);
  assert.match(sent[0].flavor, /Touche grise.*9/);
  assert.match(sent[0].flavor, /Balayage/);
  dom = { '[data-second]': { checked: true } };
  await player.attack();
  assert.match(sent.at(-1).flavor, /2d8-3/);
  dom = {};
  // damage taken: hit (armor 2 per die), gray hit (half, then armor), miss
  dialog = { total: 12, natural: 10, raw: 12, dice: 1, adjustment: 0, multi: 1 };
  await player.receive();
  assert.equal(tank.system.hp.value, 30);
  refresh(tank);
  dialog = { ...dialog, total: 9 };
  await player.receive();
  assert.equal(tank.system.hp.value, 26);
  refresh(tank);
  dialog = { ...dialog, total: 7 };
  await player.receive();
  assert.equal(tank.system.hp.value, 26);
  assert.equal(info.at(-1), fr.Miss);
  // a check against a DC: the range of success
  dom = { '[data-check]': { value: 'R_phy' }, '[data-dc]': { value: '15' } };
  await player.check();
  assert.equal(sent.at(-1).formula, '1d20+0');
  assert.match(sent.at(-1).flavor, /exploit/);
  // the mage casts Surge with its spellcasting path
  const mage = actors[2];
  refresh(mage);
  assert.deepEqual([mage.system.hp.max, mage.system.evasion, mage.system.mana.max], [20, 12, 2]);
  const caster = sheet(mage);
  assert.deepEqual(
    (await caster._prepareContext({})).sources.map(x => x.value),
    ['weapon', 'afflux'],
  );
  dom = { '[data-source]': { value: 'afflux' } };
  await caster.attack();
  assert.equal(sent.at(-1).formula, '1d20+2');
  assert.match(sent.at(-1).flavor, /Afflux.*2d8\+2/);
  dom = { '[data-source]': { value: 'egide' } };
  await assert.rejects(caster.attack(), /invalides/);
  // a creature attacks with its to-hit, its dice and its value
  const chief = sheet(actors[3]);
  dom = {};
  await chief.attack();
  assert.equal(sent.at(-1).formula, '1d20+3');
  assert.match(sent.at(-1).flavor, /2d8\+3/);
  // the profile: a player cannot change the level (the GM's)
  game.user.isGM = false;
  const field = (key, value) => ({ dataset: { field: key }, valueAsNumber: value, checkValidity: () => true });
  dom = {
    'input[data-field]': [field('level', 9), field('cells.F_phy', 1)],
    'select[data-field]': [{ dataset: { field: 'armor' }, value: 'cuir' }],
  };
  await player.saveProfile();
  assert.deepEqual([tank.system.level, tank.system.cells.F_phy, tank.system.armor], [3, 1, 'cuir']);
  dom['select[data-field]'] = [{ dataset: { field: 'armor' }, value: 'mithril' }];
  await assert.rejects(player.saveProfile(), /invalides/);
  assert.equal(tank.system.armor, 'cuir');
  game.user.isGM = true;
  dom = {};
  // a newer rules feed, taken between sessions: new dice and new hero numbers, from the same source as the site
  remoteRules = {
    ...base,
    version: '0.9.0',
    spellDice: { ...base.spellDice, afflux: 10 },
    hero: { ...base.hero, hpPerToughness: 12 },
  };
  await options.check.call(menu);
  assert.equal((await menu._prepareContext({})).next, '0.9.0');
  game.users.push({ id: 'player', active: true });
  await options.accept.call(menu);
  assert.equal(reloaded, false);
  assert.equal(warnings.length, 1);
  game.users.pop();
  await options.accept.call(menu);
  assert.equal(stored.get('pinned').version, '0.9.0');
  assert.equal(reloaded, true);
  await hooks.ready();
  refresh(mage);
  assert.equal(mage.system.hp.max, 24);
  dom = { '[data-source]': { value: 'afflux' } };
  await caster.attack();
  assert.match(sent.at(-1).flavor, /2d10\+2/);
  remoteRules = { ...base, version: '0.10.0', spellDice: { ...base.spellDice, afflux: 12 } };
  game.combat = { started: true };
  await hooks.ready();
  assert.equal(stored.get('pinned').version, '0.9.0');
  game.combat = { started: false };
  await hooks.ready();
  assert.equal(stored.get('pinned').version, '0.10.0');
  await caster.attack();
  assert.match(sent.at(-1).flavor, /2d12/);
  // Old sheets: six stats, thresholds and boxes become v2 like on the site (same cells, Mastery = Tier)
  const old = Hero.migrateData({
    level: 4,
    power: 2,
    finesse: 0,
    resist: 1,
    physical: 1,
    mental: 0,
    social: 0,
    tier: 2,
    weaponDie: 8,
    vitality: 3,
    stamina: 5,
    mana: 1,
    wear: 2,
  });
  assert.deepEqual(
    [old.cells.P_phy, old.cells.R_phy, old.cells.F_men, old.mai, old.rob, old.size, old.level, old.voieS],
    [3, 2, 0, 2, 3, 'poly1', 4, 'P_men'],
  );
  assert.deepEqual(
    [old.hp, old.stamina, old.mana, old.power],
    [{ value: null }, { value: 5 }, { value: 1 }, undefined],
  );
  assert.equal(model(Hero, old).hp.value, model(Hero, old).hp.max);
  const oldBeast = Creature.migrateData({
    attackBonus: 4,
    tier: 2,
    weaponDie: 6,
    evasion: 15,
    minor: 0,
    major: 8,
    vitality: 3,
  });
  assert.deepEqual([oldBeast.mastery, oldBeast.damageBonus, oldBeast.hp.max, oldBeast.legacy], [2, 4, 3, true]);
  // ... and what needs the actor's flags: an XP-built hero (0.1.5-0.1.8) and the old mill's goblins
  const flags = extra => ({ 'luparis-playtest': extra });
  actors.push(
    doc({
      id: 'xp',
      type: 'hero',
      system: old,
      flags: flags({
        xpBuild: {
          xp: 450,
          st: { P: 2, F: 0, R: 1, phy: 1, men: 0, soc: 0 },
          sch: { afflux: 1 },
          fam: { estoc: 2 },
          apex: 0,
          prof: { arm: 1, shd: 0 },
          armor: 'cuir',
          shield: 'none',
          weapon: 'estoc',
          size: 'one',
        },
      }),
    }),
    doc({ id: 'old-goblin', type: 'creature', system: oldBeast, flags: flags({ demo: 'moulin-v0:goblin-2' }) }),
    doc({ id: 'homebrew', type: 'creature', system: { ...oldBeast }, flags: {} }),
  );
  game.users.push({ id: 'player', active: true });
  assert.equal(await mod.migrateWorld(), 0);
  game.users.pop();
  assert.equal(await mod.migrateWorld(), 3);
  const [xp, gob] = actors.slice(-3);
  assert.deepEqual(
    [
      xp.system.level,
      xp.system.mai,
      xp.system.sch.afflux,
      xp.system.fam.estoc,
      xp.system.voieM,
      xp.system.armor,
      xp.system.weapon,
    ],
    [4, 2, 1, 2, 'F_phy', 'cuir', 'estoc'],
  );
  assert.ok(xp.getFlag('luparis-playtest', 'xpBuild'), 'the old build stays in the flags');
  assert.deepEqual([gob.system.evasion, gob.system.hp.max, gob.system.legacy], [13, 7, false]);
  assert.match(warnings.at(-1), /1 créature/);
  assert.equal(await mod.migrateWorld(), 0);
});
