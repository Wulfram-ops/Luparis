import {
  intentions,
  schools,
  domains,
  deriveHero,
  matrix,
  resolveHit,
  resolveDamage,
  damageCount,
  formula,
  intercept,
  validateRules,
} from './engine.mjs';
import { syncCompendium } from './compendium.mjs';
import { bestiarySnapshot, checkFeeds, supportedMonsters } from './feed.mjs';

const ID = 'luparis-playtest',
  ROOT = `systems/${ID}`,
  MARK = 'moulin-v0';
const tr = (fr, en) => (game.i18n.lang === 'fr' ? fr : en);
const t = key => game.i18n.localize(`LUPARIS.${key}`);
const fmt = (key, data) => game.i18n.format(`LUPARIS.${key}`, data);
const num = (initial, min, max) =>
  new foundry.data.fields.NumberField({ required: true, nullable: false, integer: true, initial, min, max });
let active, localMonsters, pending, checking;
const esc = value =>
  String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const gm = () => {
  if (!game.user.isGM) throw new Error(t('GMOnly'));
};
const warn = error => ui.notifications.warn(error instanceof Error ? error.message : String(error));
let seedInProgress = false;

class Hero extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...Object.fromEntries([...intentions, ...domains].map(k => [k, num(0, -1, 20)])),
      level: num(3, 1, 20),
      hitDie: num(8, 6, 12),
      armor: num(0, 0, 20),
      armorCap: num(5, 0, 20),
      shield: num(0, 0, 3),
      shieldCap: num(20, 0, 20),
      tier: num(2, 1, 5),
      weaponDie: num(8, 4, 12),
      vitality: num(3, 0, 99),
      stamina: num(3, 0, 99),
    };
  }
  prepareDerivedData() {
    // Site rule: initiative = d20 + Physical Finesse (same cell as the site's character sheet).
    this.init = matrix(this, 'finesse', 'physical');
  }
}
class Creature extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      attackBonus: num(2, -20, 20),
      tier: num(1, 1, 5),
      weaponDie: num(6, 4, 12),
      evasion: num(15, 1, 40),
      minor: num(0, 0, 99),
      major: num(7, 1, 99),
      severe: num(14, 2, 198),
      vitality: num(2, 0, 99),
      stamina: num(0, 0, 99),
      init: num(0, -10, 20),
    };
  }
}
const { api, sheets, apps } = foundry.applications;
const current = () => {
  if (!active) throw new Error(t('RulesLoading'));
  return active;
};

function action(fn) {
  return async function (_event, target) {
    try {
      await fn.call(this, target);
    } catch (e) {
      warn(e);
    }
  };
}
class PlaytestSheet extends api.HandlebarsApplicationMixin(sheets.ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID],
    position: { width: 520, height: 'auto' },
    actions: {
      attack: action(async function () {
        await this.attack();
      }),
      damage: action(async function () {
        await this.receive();
      }),
      intercept: action(async function () {
        await this.intercept();
      }),
      saveProfile: action(async function () {
        await this.saveProfile();
      }),
    },
  };
  static PARTS = { main: { template: `${ROOT}/templates/actor.hbs` } };
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const hero = this.actor.type === 'hero',
      profile = this.actor.system;
    const limits = hero ? deriveHero(profile) : profile;
    const keys = hero
      ? [
          ...intentions,
          ...domains,
          'level',
          'hitDie',
          'armor',
          'armorCap',
          'shield',
          'shieldCap',
          'tier',
          'weaponDie',
          'vitality',
          'stamina',
        ]
      : ['attackBonus', 'tier', 'weaponDie', 'evasion', 'minor', 'major', 'severe', 'vitality', 'stamina', 'init'];
    return {
      ...context,
      hero,
      version: active?.version ?? '…',
      limits,
      statFields: keys.map(key => ({ key, label: t(key), value: profile[key] })),
      cells: hero
        ? intentions.flatMap(i =>
            domains.map(d => ({ i, d, label: tr(`${t(i)} ${t(d)}`, `${t(d)} ${t(i)}`), value: matrix(profile, i, d) })),
          )
        : [],
      spellOptions:
        hero && active ? schools.map(key => ({ key, label: t('School_' + key), die: active.spellDice[key] })) : [],
      profile,
      editable: this.isEditable,
    };
  }
  async saveProfile() {
    if (!this.isEditable) return;
    const changes = {};
    for (const input of this.element.querySelectorAll('input[data-stat]')) {
      if (!input.checkValidity() || !Number.isInteger(input.valueAsNumber)) throw new Error(t('BadStats'));
      changes[input.dataset.stat] = input.valueAsNumber;
    }
    const candidate = { ...this.actor.system.toObject(), ...changes };
    if (
      ![4, 6, 8, 10, 12].includes(candidate.weaponDie) ||
      (candidate.hitDie != null && ![6, 8, 10, 12].includes(candidate.hitDie)) ||
      (this.actor.type === 'creature' && !(candidate.minor <= candidate.major && candidate.major < candidate.severe))
    )
      throw new Error(t('BadStats'));
    if (this.actor.type === 'hero') changes.vitality = Math.min(changes.vitality, deriveHero(candidate).maxVitality);
    await this.actor.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`system.${k}`, v])));
  }
  async attack() {
    if (!this.isEditable) return;
    const rules = current(),
      s = this.actor.system;
    const [i, d] = (this.element.querySelector('[data-matrix]')?.value ?? 'power:physical').split(':');
    const school = this.actor.type === 'hero' ? this.element.querySelector('[data-school]')?.value : undefined;
    if (school && !schools.includes(school)) throw new Error(t('BadStats'));
    const mod = this.actor.type === 'hero' ? matrix(s, i, d) : s.attackBonus;
    const die = school ? rules.spellDice[school] : s.weaponDie;
    const Roll = foundry.dice.Roll;
    const style = this.element.querySelector('[data-roll-style]')?.value;
    const toHit = await new Roll(
      style === 'adv'
        ? `2d20kh${mod < 0 ? '-' : '+'}${Math.abs(mod)}`
        : style === 'dis'
          ? `2d20kl${mod < 0 ? '-' : '+'}${Math.abs(mod)}`
          : formula(1, 20, mod),
    ).evaluate();
    const face = toHit.dice[0].results.find(x => x.active !== false && !x.discarded)?.result;
    const damageFormula = formula(damageCount(s.tier, face, rules), die, mod);
    const damage = await new Roll(damageFormula).evaluate();
    await toHit.toMessage({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      flavor: esc(
        fmt('AttackResult', {
          version: rules.version,
          face,
          formula: damageFormula,
          damage: Math.max(0, damage.total),
        }),
      ),
    });
  }
  async receive() {
    if (!this.isEditable) return;
    const data = await api.DialogV2.input({
      window: { title: t('Damage') },
      content: `<label>${t('AttackTotal')} <input type="number" name="total" min="-20" max="60" required value="10"></label>
        <label>${t('NaturalDie')} <input type="number" name="natural" min="1" max="20" required value="10"></label>
        <label>${t('RawDamage')} <input type="number" name="raw" min="0" max="500" required value="0"></label>
        <label>${t('EvasionAdjustment')} <input type="number" name="adjustment" min="-10" max="20" required value="0"></label>
        <label>${t('Pierce')} <input type="number" name="pierce" min="0" max="2" required value="0"></label>
        <label>${t('Multiplier')} <select name="multi"><option value="1">×1</option><option value="0.5">×½</option><option value="2">×2</option></select></label>`,
      rejectClose: false,
    });
    if (!data) return;
    const v = Object.fromEntries(
      ['total', 'natural', 'raw', 'adjustment', 'multi', 'pierce'].map(k => [k, Number(data[k])]),
    );
    if (
      ![v.total, v.natural, v.raw, v.adjustment, v.pierce].every(Number.isInteger) ||
      v.pierce < 0 ||
      v.pierce > 2 ||
      v.natural < 1 ||
      v.natural > 20 ||
      v.raw < 0 ||
      v.raw > 500 ||
      v.adjustment < -10 ||
      v.adjustment > 20
    )
      throw new Error(t('BadStats'));
    const s = this.actor.system,
      def = this.actor.type === 'hero' ? deriveHero(s) : s;
    if (!resolveHit({ face: v.natural, total: v.total, evasion: def.evasion + v.adjustment }))
      return ui.notifications.info(t('Miss'));
    const hit = resolveDamage(
      {
        amount: v.raw,
        minor: def.minor,
        major: def.major,
        severe: def.severe,
        vitality: s.vitality,
        stamina: s.stamina,
        multiplier: v.multi,
        pierce: v.pierce,
      },
      current(),
    );
    await this.actor.update({ 'system.vitality': hit.vitality, 'system.stamina': hit.stamina });
    ui.notifications.info(fmt(hit.vitality === 0 ? 'Down' : 'DamageResult', hit));
  }
  async intercept() {
    if (!this.isEditable || this.actor.type !== 'hero') return;
    // Site rule: only a large shield or a pavise (+3) allows Intercept.
    if (this.actor.system.shield < 3) return ui.notifications.warn(t('NeedLargeShield'));
    const data = await api.DialogV2.input({
      window: { title: t('Intercept') },
      content: `<p>${t('InterceptHelp')}</p><label><input type="checkbox" name="used"> ${t('InterceptUsed')}</label>`,
      rejectClose: false,
    });
    if (!data) return;
    const result = intercept(this.actor.system.stamina, data.used === true || data.used === 'on');
    if (!result.allowed) return ui.notifications.warn(t('NoStamina'));
    if (result.stamina !== this.actor.system.stamina) await this.actor.update({ 'system.stamina': result.stamina });
    ui.notifications.info(fmt('InterceptResult', { evasion: deriveHero(this.actor.system).evasion }));
  }
}

class Setup extends api.HandlebarsApplicationMixin(api.ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${ID}-setup`,
    window: { title: 'Luparis • Playtest' },
    position: { width: 540, height: 'auto' },
    actions: {
      check: action(async function () {
        await check();
        this.render();
      }),
      accept: action(async function () {
        gm();
        if (!pending) return;
        if (!beforePlay()) throw new Error(t('SoloUpdate'));
        const confirmed = await api.DialogV2.confirm({
          window: { title: t('ApplyNext') },
          content: `<p>${t('ReloadAll')}</p>`,
          rejectClose: false,
        });
        if (!confirmed) return;
        if (!beforePlay()) throw new Error(t('SoloUpdate'));
        await game.settings.set(ID, 'pinned', validateRules(pending));
        pending = null;
        globalThis.location.reload();
      }),
      seed: action(async function () {
        gm();
        await seed();
        this.render();
      }),
    },
  };
  static PARTS = { main: { template: `${ROOT}/templates/setup.hbs` } };
  async _prepareContext(options) {
    return {
      ...(await super._prepareContext(options)),
      version: active?.version ?? '…',
      pinned: game.settings.get(ID, 'pinned')?.version,
      next: pending?.version,
      bestiary: game.settings.get(ID, 'bestiary')?.when,
      seeded: game.scenes.some(x => x.getFlag(ID, 'demo') === MARK),
    };
  }
}
async function json(path) {
  const response = await fetch(`${ROOT}/${path}`, { credentials: 'same-origin', redirect: 'error' });
  if (!response.ok) throw new Error(t('PackageMissing'));
  return response.json();
}
function beforePlay() {
  return (
    game.user.isGM &&
    (!game.users.activeGM || game.users.activeGM.id === game.user.id) &&
    !game.users.some(u => u.active && u.id !== game.user.id) &&
    !game.combat?.started
  );
}
async function check({ opening = false } = {}) {
  gm();
  if (checking) return checking;
  checking = (async () => {
    const result = await checkFeeds(current());
    pending = result.rules;
    if (opening && pending && beforePlay()) {
      const next = validateRules(pending);
      await game.settings.set(ID, 'pinned', next);
      active = next;
      pending = null;
      ui.notifications.info(fmt('AppliedAutomatically', { version: next.version }));
    }
    const cache = game.settings.get(ID, 'bestiary')?.data;
    const monsters = bestiarySnapshot(localMonsters, cache, result.monsters);
    if (result.monsters) {
      if (beforePlay() && JSON.stringify(monsters) !== JSON.stringify(cache))
        await game.settings.set(ID, 'bestiary', { when: new Date().toISOString(), data: monsters });
      ui.notifications.info(t('BestiaryReady'));
    } else ui.notifications.info(t('Offline'));
    if (beforePlay() && foundry.documents.collections?.CompendiumCollection) {
      await syncCompendium({
        game,
        Actor,
        Collection: foundry.documents.collections.CompendiumCollection,
        id: ID,
        input: monsters,
        fr: game.i18n.lang === 'fr',
        mayWrite: beforePlay,
      });
    }
    if (pending) ui.notifications.info(fmt('VersionReady', { version: pending.version }));
    return result;
  })().finally(() => {
    checking = null;
  });
  return checking;
}
async function seed() {
  gm();
  if (seedInProgress) return;
  if (game.scenes.some(s => s.getFlag(ID, 'demo') === MARK)) return ui.notifications.info(t('AlreadySeeded'));
  seedInProgress = true;
  try {
    current();
    const cache = game.settings.get(ID, 'bestiary')?.data;
    const monsters = bestiarySnapshot(localMonsters, cache);
    const profiles = [
      {
        key: 'shield',
        type: 'hero',
        name: tr('Sentinelle (test)', 'Sentinel (test)'),
        system: {
          level: 3,
          hitDie: 10,
          power: 2,
          resist: 1,
          physical: 1,
          armor: 3,
          armorCap: 2,
          // Grand bouclier: +3 Evasion, Finesse capped at +2, allows Intercept.
          shield: 3,
          shieldCap: 2,
          tier: 2,
          weaponDie: 8,
          // Stamina = 3 (weapon family at Tier 2) + Physical Resilience 2.
          stamina: 5,
        },
      },
      {
        key: 'blade',
        type: 'hero',
        name: tr('Éclaireur (test)', 'Scout (test)'),
        system: { level: 3, hitDie: 8, finesse: 2, physical: 1, armor: 1, tier: 2, weaponDie: 6, stamina: 4 },
      },
      {
        key: 'mage',
        type: 'hero',
        name: tr('Tisseur (test)', 'Weaver (test)'),
        system: { level: 3, hitDie: 6, power: 1, mental: 2, armor: 0, tier: 2, weaponDie: 8, stamina: 2 },
      },
      ...['s-hobgoblin', 's-goblin', 's-goblin', 's-goblin'].map((id, i) => {
        const m = monsters[id];
        const { attackBonus, tier, weaponDie, evasion, minor, major, severe, vitality, init = 0 } = m;
        return {
          key: `goblin-${i}`,
          type: 'creature',
          name:
            i === 0
              ? tr('Chef du moulin (profil hobgobelin)', 'Mill chief (hobgoblin profile)')
              : `${tr('Gobelin', 'Goblin')} ${i}`,
          system: { attackBonus, tier, weaponDie, evasion, minor, major, severe, vitality, init },
        };
      }),
    ];
    const positions = [
      [3, 9],
      [3, 11],
      [3, 13],
      [20, 9],
      [8, 6],
      [17, 13],
      [24, 15],
    ];
    const tokens = [];
    for (const [i, p] of profiles.entries()) {
      if (p.type === 'hero') p.system.vitality = 1 + Math.ceil((p.system.level * p.system.hitDie) / 12);
      const flag = `${MARK}:${p.key}`;
      const actor =
        game.actors.find(x => x.getFlag(ID, 'demo') === flag) ??
        (await Actor.create({
          name: p.name,
          type: p.type,
          system: p.system,
          img: p.type === 'hero' ? 'icons/svg/mystery-man.svg' : 'icons/svg/monster.svg',
          flags: { [ID]: { demo: flag } },
          ownership: { default: 0 },
        }));
      const [x, y] = positions[i];
      tokens.push({
        name: actor.name,
        actorId: actor.id,
        actorLink: true,
        x: x * 51,
        y: y * 51,
        texture: { src: actor.img },
      });
    }
    const image = `${ROOT}/assets/moulin.webp`;
    const embedded = await fetch(image, { method: 'HEAD', redirect: 'error' })
      .then(x => x.ok && x.headers.get('content-type')?.startsWith('image/'))
      .catch(() => false);
    await Scene.create({
      name: tr('Le moulin des gobelins (playtest)', 'Goblin mill (playtest)'),
      width: 1536,
      height: 1024,
      padding: 0,
      ...(embedded ? { background: { src: image } } : {}),
      grid: {
        type: CONST.GRID_TYPES.SQUARE,
        size: 51,
        distance: active.feetPerCell,
        units: 'ft',
        alpha: embedded ? 0 : 0.25,
        diagonals: CONST.GRID_DIAGONALS?.RECTILINEAR ?? 3,
      },
      tokenVision: false,
      flags: { [ID]: { demo: MARK } },
      tokens,
    });
    ui.notifications.info(t(embedded ? 'SeedReady' : 'SeedNoMap'));
  } finally {
    seedInProgress = false;
  }
}
Hooks.once('init', () => {
  CONFIG.Actor.dataModels = { hero: Hero, creature: Creature };
  CONFIG.Combat.initiative = { formula: '1d20 + @init', decimals: 0 };
  apps.DocumentSheetConfig.registerSheet(foundry.documents.Actor, ID, PlaytestSheet, {
    types: ['hero', 'creature'],
    makeDefault: true,
  });
  game.settings.register(ID, 'pinned', { scope: 'world', config: false, type: Object, default: {} });
  game.settings.register(ID, 'bestiary', { scope: 'world', config: false, type: Object, default: {} });
  game.settings.register(ID, 'syncedPack', { scope: 'world', config: false, type: String, default: '' });
  game.settings.registerMenu(ID, 'setup', {
    name: 'LUPARIS.Setup',
    label: 'LUPARIS.Open',
    hint: 'LUPARIS.SetupHint',
    icon: 'fa-solid fa-flask',
    type: Setup,
    restricted: true,
  });
});
// Manhattan everywhere (Fred, 6 Dec. 2026): a diagonal costs 2 cells, 10 ft, on every new scene,
// not only on the mill. A GM who picks another rule in the creation data keeps it.
Hooks.on('preCreateScene', (scene, data) => {
  if (data?.grid?.diagonals === undefined)
    scene.updateSource({ 'grid.diagonals': CONST.GRID_DIAGONALS?.RECTILINEAR ?? 3 });
});
Hooks.once('ready', async () => {
  try {
    const base = validateRules(await json('rules.json'));
    const saved = game.settings.get(ID, 'pinned');
    active = saved?.version ? validateRules(saved) : base;
    if (game.user.isGM) {
      localMonsters = supportedMonsters(await json('data/monsters.json'), await json('data/bestiary.json'));
      if (!game.users.activeGM || game.users.activeGM.id === game.user.id) await check({ opening: true }).catch(warn);
    }
  } catch (e) {
    warn(e);
  }
});
