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

import { ARM, FAM, PATR, SCH, SHD, SZ, TAL, blank, statMap, updateFor, validate, view } from './progression.mjs';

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
      ...Object.fromEntries([...intentions, ...domains].map(k => [k, num(0, -1, 99)])),
      level: num(3, 1, 99),
      hitDie: num(8, 6, 12),
      armor: num(0, 0, 20),
      armorCap: num(5, 0, 20),
      shield: num(0, 0, 3),
      shieldCap: num(20, 0, 20),
      tier: num(2, 1, 5),
      weaponDie: num(8, 4, 12),
      vitality: num(3, 0, 999),
      stamina: num(3, 0, 999),
      mana: num(0, 0, 999),
      wear: num(0, 0, 999),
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
      wear: num(0, 0, 999),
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
      editBuild: action(async function () {
        await this.editBuild();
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
    const build = hero ? this.actor.getFlag(ID, 'xpBuild') : null;
    const limits = build ? view(build) : hero ? deriveHero(profile) : profile;
    const keys = build
      ? ['vitality', 'stamina', 'mana', 'wear']
      : hero
        ? [
            ...intentions,
            ...domains,
            'level',
            'armor',
            'armorCap',
            'shield',
            'shieldCap',
            'tier',
            'weaponDie',
            'vitality',
            'stamina',
            'wear',
          ]
        : [
            'attackBonus',
            'tier',
            'weaponDie',
            'evasion',
            'minor',
            'major',
            'severe',
            'vitality',
            'stamina',
            'wear',
            'init',
          ];
    return {
      ...context,
      hero,
      build,
      buildEditable: hero && (game.user.isGM || !!build),
      acquiredTalents: build
        ? Object.entries(TAL)
            .filter(([k]) => build.tal[k])
            .map(([k, v]) => ({
              label: tr(v.n[1], v.n[0]),
              rank: build.tal[k],
              texts: v.r.slice(0, build.tal[k]).map(a => tr(a[1], a[0])),
            }))
        : [],
      acquiredExpertise: build?.sf.map(x => ({ name: x.n, bonus: 2 * x.r })) ?? [],
      chosenWeapon: build?.weapon ? tr(FAM[build.weapon].n[1], FAM[build.weapon].n[0]) : null,
      version: active?.version ?? '…',
      limits,
      statFields: keys.map(key => ({ key, label: t(key), value: profile[key] })),
      cells: hero
        ? intentions.flatMap(i =>
            domains.map(d => ({ i, d, label: tr(`${t(i)} ${t(d)}`, `${t(d)} ${t(i)}`), value: matrix(profile, i, d) })),
          )
        : [],
      spellOptions:
        hero && active
          ? schools
              .filter(k => !build || build.sch[k] > 0)
              .map(key => ({ key, label: t('School_' + key), die: active.spellDice[key] }))
          : [],
      profile,
      editable: this.isEditable,
    };
  }
  async editBuild() {
    if (!this.isEditable || this.actor.type !== 'hero') return;
    if (game.combat?.started || game.combats?.some(c => c.started)) throw new Error(t('XPCombat'));
    const previous = this.actor.getFlag(ID, 'xpBuild');
    if (!previous && !game.user.isGM) return;
    const draft = previous ?? blank();
    const label = a => tr(a[1], a[0]);
    const input = (name, title, value, min, max) =>
      `<label>${esc(title)} <input type="number" required name="${name}" value="${value}" min="${min}" max="${max}" step="1"></label>`;
    const select = (name, title, value, entries) =>
      `<label>${esc(title)} <select name="${name}">${entries.map(([key, text]) => `<option value="${esc(key)}"${String(key) === String(value) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
    const group = (title, body) => `<fieldset><legend>${esc(title)}</legend>${body}</fieldset>`;
    const options = (obj, namer) => Object.entries(obj).map(([k, v]) => [k, namer(v)]);
    const none = tr('Aucun', 'None');
    const slots = [...draft.sf, { n: '', r: 0 }].slice(0, 40);
    const content =
      `<p>${esc(t(previous ? 'XPExisting' : 'XPNew'))}</p>` +
      (game.user.isGM
        ? input('xp', t('XPBudgetLabel'), draft.xp, 0, 9999)
        : `<p>${esc(t('XPBudgetLabel'))} : ${draft.xp}</p>`) +
      group(
        t('Matrix'),
        Object.entries(statMap)
          .map(([k, v]) => input('stat_' + k, t(v), draft.st[k], -1, 99))
          .join(''),
      ) +
      group(
        t('XPMagic'),
        Object.entries(SCH)
          .map(([k, v]) => input('sch_' + k, label(v), draft.sch[k], 0, 5))
          .join(''),
      ) +
      group(
        t('XPMartial'),
        Object.entries(FAM)
          .map(([k, v]) => input('fam_' + k, label(v.n), draft.fam[k], 0, 5))
          .join('') + input('apex', 'Apex', draft.apex, 0, 5),
      ) +
      group(
        t('XPEquip'),
        select('profarm', t('XPArmTraining'), draft.prof.arm, [
          [0, none],
          [1, tr('Légère', 'Light')],
          [2, tr('Intermédiaire', 'Medium')],
          [3, tr('Lourde', 'Heavy')],
        ]) +
          select('profshd', t('XPShieldTraining'), draft.prof.shd, [
            [0, tr('Non', 'No')],
            [1, tr('Oui', 'Yes')],
          ]) +
          select(
            'armor',
            t('armor'),
            draft.armor,
            options(ARM, a => label(a[0])),
          ) +
          select(
            'shield',
            t('shield'),
            draft.shield,
            options(SHD, a => label(a[0])),
          ) +
          select('weapon', t('Weapon'), draft.weapon, [['', none], ...options(FAM, a => label(a.n))]) +
          select(
            'size',
            t('weaponDie'),
            draft.size,
            options(SZ, d => 'd' + d),
          ),
      ) +
      group(
        t('XPTalents'),
        Object.entries(TAL)
          .map(([k, v]) => input('tal_' + k, label(v.n), draft.tal[k], 0, v.c.length))
          .join('') + select('patron', t('XPPatron'), draft.patron, [['', none], ...options(PATR, v => label(v.n))]),
      ) +
      group(
        t('XPExpertise'),
        slots
          .map(
            ({ n, r }, i) =>
              `<div><input name="name_${i}" value="${esc(n)}" maxlength="60" aria-label="${esc(t('XPExpertise'))}">${input('rank_' + i, t('XPRank'), r, 0, 3)}</div>`,
          )
          .join(''),
      );
    const data = await api.DialogV2.input({ window: { title: t('XPBuild') }, content, rejectClose: false });
    if (!data || !this.isEditable) return;
    if (game.combat?.started || game.combats?.some(c => c.started)) throw new Error(t('XPCombat'));
    const now = this.actor.getFlag(ID, 'xpBuild');
    if (JSON.stringify(now ?? null) !== JSON.stringify(previous ?? null)) throw new Error(t('XPStale'));
    const nums = (keys, prefix) => Object.fromEntries(Object.keys(keys).map(k => [k, Number(data[prefix + k])]));
    let candidate;
    try {
      candidate = validate({
        xp: game.user.isGM ? Number(data.xp) : previous.xp,
        st: nums(statMap, 'stat_'),
        sch: nums(SCH, 'sch_'),
        fam: nums(FAM, 'fam_'),
        tal: nums(TAL, 'tal_'),
        apex: Number(data.apex),
        // hit dice are gone (Fred, 9 Dec. 2026): every build keeps the d6 value, which costs nothing
        dv: 6,
        prof: { arm: Number(data.profarm), shd: Number(data.profshd) },
        patron: data.patron,
        armor: data.armor,
        shield: data.shield,
        weapon: data.weapon,
        size: data.size,
        sf: slots.map((_, i) => ({ n: data['name_' + i], r: Number(data['rank_' + i]) })).filter(f => f.r !== 0),
      });
    } catch (e) {
      throw new Error(t(e.message));
    }
    const estimate = view(candidate);
    const ok = await api.DialogV2.confirm({
      window: { title: t('XPBuild') },
      content:
        '<p>' +
        esc(t('XPSpent')) +
        ' : ' +
        estimate.spent +
        ' / ' +
        candidate.xp +
        ' · ' +
        esc(t('XPRemaining')) +
        ' : ' +
        estimate.remaining +
        '</p>',
      rejectClose: false,
    });
    if (!ok || !this.isEditable) return;
    if (game.combat?.started || game.combats?.some(c => c.started)) throw new Error(t('XPCombat'));
    if (JSON.stringify(this.actor.getFlag(ID, 'xpBuild') ?? null) !== JSON.stringify(previous ?? null))
      throw new Error(t('XPStale'));
    await this.actor.update({
      ...updateFor(candidate, previous, this.actor.system),
      [`flags.${ID}.xpBuild`]: candidate,
    });
    this.render();
  }
  async saveProfile() {
    if (!this.isEditable) return;
    const build = this.actor.type === 'hero' ? this.actor.getFlag(ID, 'xpBuild') : null;
    const changes = {};
    for (const input of this.element.querySelectorAll('input[data-stat]')) {
      if (!input.checkValidity() || !Number.isInteger(input.valueAsNumber)) throw new Error(t('BadStats'));
      if (!build || ['vitality', 'stamina', 'mana', 'wear'].includes(input.dataset.stat))
        changes[input.dataset.stat] = input.valueAsNumber;
    }
    const candidate = { ...this.actor.system.toObject(), ...changes };
    if (
      ![4, 6, 8, 10, 12].includes(candidate.weaponDie) ||
      (candidate.hitDie != null && ![6, 8, 10, 12].includes(candidate.hitDie)) ||
      (this.actor.type === 'creature' && !(candidate.minor <= candidate.major && candidate.major < candidate.severe))
    )
      throw new Error(t('BadStats'));
    if (build) {
      const maxima = view(build);
      for (const [k, v] of Object.entries({ vitality: maxima.hp, stamina: maxima.st, mana: maxima.mana })) {
        if (changes[k] !== undefined) changes[k] = Math.max(0, Math.min(v, changes[k]));
      }
    } else if (this.actor.type === 'hero')
      changes.vitality = Math.min(changes.vitality, deriveHero(candidate).maxVitality);
    await this.actor.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`system.${k}`, v])));
  }
  async attack() {
    if (!this.isEditable) return;
    const rules = current(),
      s = this.actor.system;
    let [i, d] = (this.element.querySelector('[data-matrix]')?.value ?? 'power:physical').split(':');
    const school = this.actor.type === 'hero' ? this.element.querySelector('[data-school]')?.value : undefined;
    if (school && !schools.includes(school)) throw new Error(t('BadStats'));
    const build = this.actor.type === 'hero' ? this.actor.getFlag(ID, 'xpBuild') : null;
    if (build && school && !build.sch[school]) throw new Error(t('BadStats'));
    if (build && school) [i, d] = ['power', 'mental'];
    // Martial arts and natural weapons set no cell (Fred, 9 Dec. 2026): the better physical cell
    if (build && !school && build.weapon)
      [i, d] = [
        (
          FAM[build.weapon].c ?? (matrix(s, 'finesse', 'physical') > matrix(s, 'power', 'physical') ? 'F_' : 'P_')
        ).startsWith('F_')
          ? 'finesse'
          : 'power',
        'physical',
      ];
    const tier = build && school ? build.sch[school] : s.tier;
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
    const damageFormula = formula(damageCount(tier, face, rules), die, mod);
    const damage = await new Roll(damageFormula).evaluate();
    // Weak point (thrusting weapons, Fred 9 Dec. 2026): +Tier if the attack beats Evasion by 5, never doubled
    const weak = build && !school && build.weapon === 'estoc' && build.fam.estoc > 0;
    await toHit.toMessage({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      flavor:
        esc(
          fmt('AttackResult', {
            version: rules.version,
            face,
            formula: damageFormula,
            damage: Math.max(0, damage.total),
          }),
        ) + (weak ? ' ' + esc(fmt('WeakPoint', { tier: build.fam.estoc })) : ''),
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
      build = this.actor.type === 'hero' ? this.actor.getFlag(ID, 'xpBuild') : null,
      def = build ? view(build) : this.actor.type === 'hero' ? deriveHero(s) : s;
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
        wear: s.wear ?? 0,
        multiplier: v.multi,
        pierce: v.pierce,
      },
      current(),
    );
    await this.actor.update({ 'system.vitality': hit.vitality, 'system.wear': hit.wear });
    ui.notifications.info(fmt(hit.vitality === 0 ? 'Down' : 'DamageResult', hit));
  }
  async intercept() {
    if (!this.isEditable || this.actor.type !== 'hero') return;
    // Site rule: only a large shield or a pavise (heavy shields) allows Intercept.
    const xpBuild = this.actor.getFlag(ID, 'xpBuild');
    const largeShield = xpBuild
      ? ['grand', 'pavois'].includes(xpBuild.shield) && xpBuild.prof?.shd > 0
      : this.actor.system.shieldCap <= 2; // heavy shields cap Finesse (and add armor, not Evasion)
    if (!largeShield) return ui.notifications.warn(t('NeedLargeShield'));
    const data = await api.DialogV2.input({
      window: { title: t('Intercept') },
      content: `<p>${t('InterceptHelp')}</p><label><input type="checkbox" name="used"> ${t('InterceptUsed')}</label>`,
      rejectClose: false,
    });
    if (!data) return;
    const result = intercept(this.actor.system.stamina, data.used === true || data.used === 'on');
    if (!result.allowed) return ui.notifications.warn(t('NoStamina'));
    if (result.stamina !== this.actor.system.stamina) await this.actor.update({ 'system.stamina': result.stamina });
    ui.notifications.info(
      fmt('InterceptResult', {
        evasion: (this.actor.getFlag(ID, 'xpBuild')
          ? view(this.actor.getFlag(ID, 'xpBuild'))
          : deriveHero(this.actor.system)
        ).evasion,
      }),
    );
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
          // Chain shirt 3 + large shield +2 armor (heavy shields add armor, not Evasion; Fred, 9 Dec. 2026).
          armor: 5,
          armorCap: 2,
          // Large shield: Finesse capped at +2, allows Intercept.
          shield: 0,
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
      if (p.type === 'hero')
        p.system.vitality = deriveHero({
          shieldCap: 20,
          armorCap: 5,
          shield: 0,
          armor: 0,
          ...Object.fromEntries([...intentions, ...domains].map(k => [k, 0])),
          ...p.system,
        }).maxVitality;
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
