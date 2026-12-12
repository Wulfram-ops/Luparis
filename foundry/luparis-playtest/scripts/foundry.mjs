// Luparis • Playtest for Foundry v14, on rules v2 (Fred, 10-12 December 2026): hit points, Evasion = 10 + Dexterity
// + Wisdom, armor per damage die, Mastery = number of damage dice, gray hits for half damage, levels 1-30 in five
// tiers, eight schools. The numbers are the site's (site-rules.mjs, generated); nothing is sent to the site.
import {
  attackOutcome,
  cells,
  d20,
  damageCount,
  damageTaken,
  families,
  formula,
  heroStats,
  newerVersion,
  schools,
  spectrum,
  spellDie,
  validateRules,
} from './engine.mjs';
import { syncCompendium, creatureSystem } from './compendium.mjs';
import { bestiarySnapshot, checkFeeds, supportedMonsters } from './feed.mjs';
import { ARM, FAM, LVL_MAX, ROB, SCH, SHD, SZ, TIERS, cellsFromSt, charV2, lvl, setHero } from './site-rules.mjs';

const ID = 'luparis-playtest',
  ROOT = `systems/${ID}`,
  MARK = 'moulin-v0',
  RV = 2;
const tr = (fr, en) => (game.i18n.lang === 'fr' ? fr : en);
const tr2 = pair => tr(pair[1], pair[0]);
const t = key => game.i18n.localize(`LUPARIS.${key}`);
const fmt = (key, data) => game.i18n.format(`LUPARIS.${key}`, data);
const fields = () => foundry.data.fields;
const num = (initial, min, max, nullable = false) =>
  new (fields().NumberField)({ required: true, nullable, integer: true, initial, min, max });
const str = (initial, choices) =>
  new (fields().StringField)({ required: true, blank: choices.includes(''), initial, choices });
const group = (keys, make) => new (fields().SchemaField)(Object.fromEntries(keys.map(k => [k, make(k)])));
let active, localMonsters, pending, checking;
const esc = value =>
  String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const gm = () => {
  if (!game.user.isGM) throw new Error(t('GMOnly'));
};
const warn = error => ui.notifications.warn(error instanceof Error ? error.message : String(error));
let seedInProgress = false;
const sgn = v => (v < 0 ? '−' + Math.abs(v) : '+' + v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const SIZES = Object.keys(SZ);

class Hero extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      // the level is the GM's (rules v2: the GM announces it); 1 to 30, five tiers of six
      level: num(1, 1, LVL_MAX),
      // Toughness 2, 3 or 4 (hit points = Toughness × 10, + Toughness × 2 per new tier)
      rob: num(2, 2, 4),
      cells: group(cells, () => num(0, -1, 10)),
      // Mastery = number of damage dice
      mai: num(1, 1, 10),
      voieS: str('P_men', cells),
      voieM: str('P_phy', cells),
      sch: group(schools, () => num(0, 0, 5)),
      fam: group(families, () => num(0, 0, 5)),
      apex: num(0, 0, 5),
      profArm: num(0, 0, 3),
      profShd: num(0, 0, 1),
      armor: str('none', Object.keys(ARM)),
      shield: str('none', Object.keys(SHD)),
      weapon: str('', ['', ...families]),
      size: str('one', SIZES),
      // what is left; empty = full
      hp: group(['value'], () => num(null, 0, 9999, true)),
      mana: group(['value'], () => num(null, 0, 999, true)),
      stamina: group(['value'], () => num(null, 0, 999, true)),
    };
  }
  // A sheet of the old system (six stats, thresholds and boxes) becomes a v2 sheet like on the site (charV2): the
  // same nine cells, Mastery = its Tier, the paths, Toughness 3 « to choose », wounds healed.
  static migrateData(source) {
    const old = ['power', 'finesse', 'resist', 'physical', 'mental', 'social'];
    if (source && !source.cells && old.some(k => k in source)) {
      const c = {
        xp: clamp(Math.round(+source.level || 1), 1, LVL_MAX) * 100,
        st: {
          P: source.power,
          F: source.finesse,
          R: source.resist,
          phy: source.physical,
          men: source.mental,
          soc: source.social,
        },
        sch: {},
        fam: {},
        apex: 0,
      };
      charV2(c);
      Object.assign(source, {
        level: lvl(c),
        rob: 3,
        cells: c.cells,
        mai: clamp(Math.max(c.mai, +source.tier || 1), 1, 10),
        voieS: c.voieS,
        voieM: c.voieM,
        size: { 4: 'one', 6: 'one', 8: 'poly1', 10: 'poly2', 12: 'two' }[source.weaponDie] ?? 'one',
        hp: { value: null },
      });
      for (const k of old) delete source[k];
    }
    for (const k of ['hp', 'mana', 'stamina'])
      if (typeof source?.[k] === 'number') source[k] = { value: k === 'hp' ? null : source[k] };
    return super.migrateData(source);
  }
  prepareDerivedData() {
    const d = heroStats(this);
    Object.assign(this, { derived: d, evasion: d.eva, armorPerDie: d.red, tierValue: d.P, init: d.init });
    for (const [k, max] of [
      ['hp', d.hp],
      ['mana', Math.max(0, d.mana)],
      ['stamina', d.st],
    ]) {
      this[k].max = max;
      this[k].value = this[k].value == null ? max : Math.min(this[k].value, max);
    }
  }
}
class Creature extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      level: num(1, 1, 30),
      tier: num(1, 1, 5),
      role: str('n', ['n', 'm', 'b']),
      attackBonus: num(3, -10, 30),
      mastery: num(1, 1, 20),
      weaponDie: num(6, 4, 12),
      damageBonus: num(3, -10, 30),
      evasion: num(13, 1, 40),
      armor: num(0, 0, 5),
      physical: num(0, -10, 30),
      mental: num(0, -10, 30),
      social: num(0, -10, 30),
      dc: num(10, 1, 40),
      ap: num(2, 1, 6),
      init: num(0, -10, 20),
      hp: new (fields().SchemaField)({ value: num(10, 0, 9999), max: num(10, 1, 9999) }),
      // a creature of the old system that the GM has to look at again (no public source to refresh it from)
      legacy: new (fields().BooleanField)({ initial: false }),
    };
  }
  static migrateData(source) {
    if (source && !source.hp && ('minor' in source || 'vitality' in source)) {
      const boxes = Math.max(1, Math.round(+source.vitality || 1));
      Object.assign(source, {
        mastery: clamp(Math.round(+source.tier || 1), 1, 20),
        damageBonus: source.attackBonus ?? 0,
        hp: { value: boxes, max: boxes },
        legacy: true,
      });
      for (const k of ['tier', 'minor', 'major', 'vitality', 'stamina', 'wear']) delete source[k];
    }
    return super.migrateData(source);
  }
}
const { api, sheets, apps } = foundry.applications;
const current = () => {
  if (!active) throw new Error(t('RulesLoading'));
  return active;
};
function useRules(rules) {
  active = rules;
  setHero(rules.hero);
  for (const a of game.actors ?? []) a.prepareData?.();
}

function action(fn) {
  return async function (_event, target) {
    try {
      await fn.call(this, target);
    } catch (e) {
      warn(e);
    }
  };
}
const cellLabel = k => t('cell_' + k);
class PlaytestSheet extends api.HandlebarsApplicationMixin(sheets.ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID],
    position: { width: 560, height: 'auto' },
    actions: {
      attack: action(async function () {
        await this.attack();
      }),
      check: action(async function () {
        await this.check();
      }),
      damage: action(async function () {
        await this.receive();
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
      s = this.actor.system,
      d = hero ? heroStats(s) : null,
      gmUser = game.user.isGM;
    const opt = (value, label, chosen) => ({ value, label, selected: String(value) === String(chosen) });
    const n = (key, value, min, max, extra = {}) => ({
      key,
      label: t(key.replace(/\./g, '_')),
      value,
      min,
      max,
      ...extra,
    });
    const numbers = hero
      ? [
          n('level', s.level, 1, LVL_MAX, { locked: !gmUser }),
          n('rob', s.rob, ROB[0], ROB.at(-1)),
          n('mai', s.mai, 1, 10),
          ...cells.map(k => ({ ...n('cells.' + k, s.cells[k], -1, 10), label: cellLabel(k) })),
          ...schools.map(k => ({ ...n('sch.' + k, s.sch[k], 0, 5), label: tr2(SCH[k]) })),
          ...families.map(k => ({ ...n('fam.' + k, s.fam[k], 0, 5), label: tr2(FAM[k].n) })),
          n('apex', s.apex, 0, 5),
          n('hp.value', s.hp.value, 0, s.hp.max),
          n('mana.value', s.mana.value, 0, s.mana.max),
          n('stamina.value', s.stamina.value, 0, s.stamina.max),
        ]
      : [
          n('level', s.level, 1, 30),
          n('tier', s.tier, 1, 5),
          n('attackBonus', s.attackBonus, -10, 30),
          n('mastery', s.mastery, 1, 20),
          n('weaponDie', s.weaponDie, 4, 12),
          n('damageBonus', s.damageBonus, -10, 30),
          n('evasion', s.evasion, 1, 40),
          { ...n('armor', s.armor, 0, 5), label: t('armorPerDie') },
          n('physical', s.physical, -10, 30),
          n('mental', s.mental, -10, 30),
          n('social', s.social, -10, 30),
          n('dc', s.dc, 1, 40),
          n('ap', s.ap, 1, 6),
          n('init', s.init, -10, 20),
          n('hp.value', s.hp.value, 0, 9999),
          n('hp.max', s.hp.max, 1, 9999),
        ];
    const selects = hero
      ? [
          { key: 'voieS', options: cells.map(k => opt(k, cellLabel(k), s.voieS)) },
          { key: 'voieM', options: cells.map(k => opt(k, cellLabel(k), s.voieM)) },
          { key: 'profArm', options: [0, 1, 2, 3].map(v => opt(v, t('profArm_' + v), s.profArm)) },
          { key: 'profShd', options: [0, 1].map(v => opt(v, t(v ? 'Yes' : 'No'), s.profShd)) },
          { key: 'armor', options: Object.entries(ARM).map(([k, a]) => opt(k, tr2(a[0]), s.armor)) },
          { key: 'shield', options: Object.entries(SHD).map(([k, a]) => opt(k, tr2(a[0]), s.shield)) },
          {
            key: 'weapon',
            options: [opt('', t('None'), s.weapon), ...families.map(k => opt(k, tr2(FAM[k].n), s.weapon))],
          },
          { key: 'size', options: SIZES.map(k => opt(k, `d${SZ[k]} · ${t('size_' + k)}`, s.size)) },
        ].map(x => ({ ...x, label: t(x.key) }))
      : [{ key: 'role', label: t('role'), options: ['n', 'm', 'b'].map(v => opt(v, t('role_' + v), s.role)) }];
    const weaponName = s.weapon ? tr2(FAM[s.weapon].n) : t('Weapon');
    return {
      ...context,
      hero,
      version: active?.version ?? '…',
      summary: hero
        ? [
            [t('level'), `${s.level} · ${tr2(TIERS[d.P - 1])}`],
            [t('hp'), `${s.hp.value} / ${s.hp.max}`],
            [t('evasion'), d.eva],
            [t('armorPerDie'), d.red],
            [t('mai'), d.mai],
            [t('mana'), `${s.mana.value} / ${s.mana.max}`],
            [t('stamina'), `${s.stamina.value} / ${s.stamina.max}`],
            [t('init'), sgn(d.init)],
          ]
        : [
            [t('level'), `${s.level} · ${tr2(TIERS[s.tier - 1])} · ${t('role_' + s.role)}`],
            [t('hp'), `${s.hp.value} / ${s.hp.max}`],
            [t('evasion'), s.evasion],
            [t('armorPerDie'), s.armor],
            [t('Attack'), `${sgn(s.attackBonus)} · ${s.mastery}d${s.weaponDie}${sgn(s.damageBonus)}`],
            [t('Values'), `${sgn(s.physical)} / ${sgn(s.mental)} / ${sgn(s.social)}`],
            [t('dc'), s.dc],
            [t('ap'), s.ap],
          ],
      warnings: hero
        ? [
            ...(d.armOk ? [] : [fmt('Untrained', { n: active?.hero?.untrainedEvasion ?? '' })]),
            ...(d.shdOk ? [] : [t('NoShieldTraining')]),
          ]
        : s.legacy
          ? [t('LegacyCreature')]
          : [],
      sources: hero
        ? [
            { value: 'weapon', label: `${weaponName} · d${SZ[s.size]}` },
            ...schools
              .filter(k => s.sch[k] > 0)
              .map(k => ({ value: k, label: `${tr2(SCH[k])} · d${active ? spellDie(active, k) : 8}` })),
          ]
        : [],
      cellOptions: hero ? cells.map(k => ({ value: k, label: `${cellLabel(k)} (${sgn(s.cells[k])})` })) : [],
      checkOptions: hero
        ? cells.map(k => ({ value: k, label: `${cellLabel(k)} (${sgn(s.cells[k])})`, selected: k === 'R_phy' }))
        : ['physical', 'mental', 'social'].map(k => ({ value: k, label: `${t(k)} (${sgn(s[k])})` })),
      numbers,
      selects,
      profile: s,
      editable: this.isEditable,
    };
  }
  async saveProfile() {
    if (!this.isEditable) return;
    const hero = this.actor.type === 'hero',
      changes = {};
    for (const input of this.element.querySelectorAll('input[data-field]')) {
      const key = input.dataset.field;
      if (key === 'level' && hero && !game.user.isGM) continue;
      if (!input.checkValidity() || !Number.isInteger(input.valueAsNumber)) throw new Error(t('BadStats'));
      changes[key] = input.valueAsNumber;
    }
    for (const select of this.element.querySelectorAll('select[data-field]')) {
      const key = select.dataset.field,
        allowed = {
          voieS: cells,
          voieM: cells,
          armor: Object.keys(ARM),
          shield: Object.keys(SHD),
          weapon: ['', ...families],
          size: SIZES,
          role: ['n', 'm', 'b'],
          profArm: ['0', '1', '2', '3'],
          profShd: ['0', '1'],
        }[key];
      if (!allowed?.includes(select.value)) throw new Error(t('BadStats'));
      changes[key] = ['profArm', 'profShd'].includes(key) ? Number(select.value) : select.value;
    }
    if (!hero && changes['hp.max'] !== undefined && changes['hp.value'] > changes['hp.max'])
      changes['hp.value'] = changes['hp.max'];
    if (
      hero &&
      changes.weapon &&
      FAM[changes.weapon]?.sz &&
      !Object.hasOwn(FAM[changes.weapon].sz, changes.size ?? this.actor.system.size)
    )
      changes.size = Object.keys(FAM[changes.weapon].sz)[0];
    await this.actor.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`system.${k}`, v])));
  }
  async roll(f) {
    return new foundry.dice.Roll(f).evaluate();
  }
  async attack() {
    if (!this.isEditable) return;
    const rules = current(),
      s = this.actor.system,
      hero = this.actor.type === 'hero',
      q = key => this.element.querySelector(key);
    const src = hero ? (q('[data-source]')?.value ?? 'weapon') : null;
    let mod, die, mastery, bonus, source, cell;
    if (hero) {
      const school = schools.includes(src) ? src : null;
      if (src !== 'weapon' && (!school || !(s.sch[school] > 0))) throw new Error(t('BadStats'));
      const chosen = q('[data-cell]')?.value;
      cell = cells.includes(chosen) ? chosen : school ? s.voieS : s.voieM;
      mod = bonus = s.cells[cell] || 0;
      die = school ? spellDie(rules, school) : (SZ[s.size] ?? 6);
      mastery = heroStats(s).mai;
      source = school ? tr2(SCH[school]) : s.weapon ? tr2(FAM[s.weapon].n) : t('Weapon');
    } else {
      [mod, die, mastery, bonus] = [s.attackBonus, s.weaponDie, s.mastery, s.damageBonus];
      source = t('Attack');
    }
    // a second attack in the same turn: −5 damage, not to hit (Fred; « half damage » is still a proposal)
    const second = !!q('[data-second]')?.checked;
    const toHit = await this.roll(d20(mod, q('[data-roll-style]')?.value));
    const face = toHit.dice[0].results.find(x => x.active !== false && !x.discarded)?.result;
    const count = damageCount(mastery, face, rules);
    const damageFormula = formula(count, die, bonus - (second ? 5 : 0));
    const damage = Math.max(0, (await this.roll(damageFormula)).total);
    const notes = [fmt('GrayNote', { half: Math.floor(damage / 2) })];
    if (second) notes.push(t('SecondNote'));
    // the weapon families' passives (site, 9 December): told, never applied for the GM
    if (src === 'weapon' && s.weapon === 'estoc' && s.fam.estoc > 0)
      notes.push(fmt('WeakPoint', { rank: s.fam.estoc }));
    if (src === 'weapon' && s.weapon === 'taille' && s.fam.taille > 0)
      notes.push(fmt('Sweep', { half: Math.floor(damage / 2) }));
    await toHit.toMessage({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      flavor: [
        fmt('AttackResult', {
          version: rules.version,
          source,
          cell: hero ? cellLabel(cell) : '',
          face,
          total: toHit.total,
          formula: damageFormula,
          damage,
          dice: count,
        }),
        ...notes,
      ]
        .map(esc)
        .join('<br>'),
    });
  }
  async check() {
    if (!this.isEditable) return;
    const s = this.actor.system,
      hero = this.actor.type === 'hero',
      q = key => this.element.querySelector(key);
    const k = q('[data-check]')?.value;
    if (hero ? !cells.includes(k) : !['physical', 'mental', 'social'].includes(k)) throw new Error(t('BadStats'));
    const mod = hero ? s.cells[k] || 0 : s[k];
    const raw = q('[data-dc]')?.value,
      dc = raw === '' || raw == null ? null : Number(raw);
    if (dc !== null && !(Number.isInteger(dc) && dc >= 1 && dc <= 40)) throw new Error(t('BadStats'));
    const r = await this.roll(d20(mod, q('[data-roll-style]')?.value));
    const face = r.dice[0].results.find(x => x.active !== false && !x.discarded)?.result;
    const label = hero ? cellLabel(k) : t(k);
    await r.toMessage({
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      flavor: esc(
        fmt('CheckResult', { label, face, total: r.total }) +
          (dc === null
            ? ''
            : ` · ${fmt('Against', { dc })} : ${t('spectrum_' + spectrum({ face, total: r.total, dc }))}`),
      ),
    });
  }
  async receive() {
    if (!this.isEditable) return;
    const data = await api.DialogV2.input({
      window: { title: t('Damage') },
      content: `<label>${t('AttackTotal')} <input type="number" name="total" min="-20" max="70" required value="10"></label>
        <label>${t('NaturalDie')} <input type="number" name="natural" min="1" max="20" required value="10"></label>
        <label>${t('RawDamage')} <input type="number" name="raw" min="0" max="999" required value="0"></label>
        <label>${t('DamageDice')} <input type="number" name="dice" min="0" max="40" required value="1"></label>
        <label>${t('EvasionAdjustment')} <input type="number" name="adjustment" min="-10" max="20" required value="0"></label>
        <label>${t('Multiplier')} <select name="multi"><option value="1">×1</option><option value="0.5">×½</option><option value="2">×2</option></select></label>`,
      rejectClose: false,
    });
    if (!data) return;
    const v = Object.fromEntries(
      ['total', 'natural', 'raw', 'dice', 'adjustment', 'multi'].map(k => [k, Number(data[k])]),
    );
    if (
      ![v.total, v.natural, v.raw, v.dice, v.adjustment].every(Number.isInteger) ||
      v.natural < 1 ||
      v.natural > 20 ||
      v.raw < 0 ||
      v.raw > 999 ||
      v.dice < 0 ||
      v.dice > 40 ||
      v.adjustment < -10 ||
      v.adjustment > 20
    )
      throw new Error(t('BadStats'));
    const s = this.actor.system,
      hero = this.actor.type === 'hero',
      d = hero ? heroStats(s) : null,
      evasion = (hero ? d.eva : s.evasion) + v.adjustment,
      perDie = hero ? d.red : s.armor;
    const outcome = attackOutcome({ face: v.natural, total: v.total, evasion });
    if (outcome === 'miss') return ui.notifications.info(t('Miss'));
    const hpNow = s.hp.value ?? (hero ? d.hp : s.hp.max);
    const hit = damageTaken({
      raw: v.raw,
      dice: v.dice,
      perDie,
      gray: outcome === 'gray',
      multiplier: v.multi,
      hp: hpNow,
    });
    await this.actor.update({ 'system.hp.value': hit.hp });
    ui.notifications.info(fmt(hit.hp === 0 ? 'Down' : 'DamageResult', { ...hit, outcome: t('outcome_' + outcome) }));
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
const bestiaryNow = () => bestiarySnapshot(localMonsters, game.settings.get(ID, 'bestiary')?.data);
async function check({ opening = false } = {}) {
  gm();
  if (checking) return checking;
  checking = (async () => {
    const result = await checkFeeds(current());
    pending = result.rules;
    if (opening && pending && beforePlay()) {
      const next = validateRules(pending);
      await game.settings.set(ID, 'pinned', next);
      useRules(next);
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
// The three test heroes of the mill on rules v2, level 3 (Novice): 5 creation points between Toughness (3 costs
// 1, 4 costs 2) and the cells.
const zeros = keys => Object.fromEntries(keys.map(k => [k, 0]));
const heroSystem = ({ cells: c = {}, sch = {}, fam = {}, ...rest }) => ({
  level: 3,
  mai: 1,
  voieS: 'P_men',
  voieM: 'P_phy',
  ...rest,
  cells: { ...zeros(cells), ...c },
  sch: { ...zeros(schools), ...sch },
  fam: { ...zeros(families), ...fam },
});
const DEMO_HEROES = {
  // the tank: Toughness 4, chain shirt and large shield (2 per die), Evasion 11
  shield: () =>
    heroSystem({
      rob: 4,
      cells: { P_phy: 2, F_men: 1 },
      fam: { taille: 1 },
      profArm: 2,
      profShd: 1,
      armor: 'chem',
      shield: 'grand',
      weapon: 'taille',
      size: 'poly1',
    }),
  // the agile one: Toughness 3, leather, a thrusting weapon, Evasion 13
  blade: () =>
    heroSystem({
      rob: 3,
      cells: { F_phy: 2, R_phy: 1, F_men: 1 },
      voieM: 'F_phy',
      fam: { estoc: 1 },
      profArm: 1,
      armor: 'cuir',
      weapon: 'estoc',
      size: 'one',
    }),
  // the mage: Toughness 2, Surge rank 1, casts with Mental Power
  mage: () => heroSystem({ rob: 2, cells: { P_men: 2, F_men: 1, R_men: 1, F_phy: 1 }, sch: { afflux: 1 } }),
};
const DEMO_MONSTERS = ['s-hobgoblin', 's-goblin', 's-goblin', 's-goblin'];
async function seed() {
  gm();
  if (seedInProgress) return;
  if (game.scenes.some(s => s.getFlag(ID, 'demo') === MARK)) return ui.notifications.info(t('AlreadySeeded'));
  seedInProgress = true;
  try {
    current();
    const monsters = bestiaryNow();
    const profiles = [
      { key: 'shield', type: 'hero', name: tr('Sentinelle (test)', 'Sentinel (test)'), system: DEMO_HEROES.shield() },
      { key: 'blade', type: 'hero', name: tr('Éclaireur (test)', 'Scout (test)'), system: DEMO_HEROES.blade() },
      { key: 'mage', type: 'hero', name: tr('Tisseur (test)', 'Weaver (test)'), system: DEMO_HEROES.mage() },
      ...DEMO_MONSTERS.map((id, i) => ({
        key: `goblin-${i}`,
        type: 'creature',
        name:
          i === 0
            ? tr('Chef du moulin (profil hobgobelin)', 'Mill chief (hobgoblin profile)')
            : `${tr('Gobelin', 'Goblin')} ${i}`,
        system: creatureSystem(monsters[id]),
      })),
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
      const flag = `${MARK}:${p.key}`;
      const actor =
        game.actors.find(x => x.getFlag(ID, 'demo') === flag) ??
        (await Actor.create({
          name: p.name,
          type: p.type,
          system: p.system,
          img: p.type === 'hero' ? 'icons/svg/mystery-man.svg' : 'icons/svg/monster.svg',
          flags: { [ID]: { demo: flag, rv: RV } },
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
// What migrateData cannot do alone, once, by the only GM before play: an XP-built hero of 0.1.5-0.1.8 takes its
// ranks, gear and level from its build (the site's charV2: level = XP ÷ 100, Mastery = best Tier); the mill's
// actors and the creatures taken from the synced bestiary get their v2 profile, at full hit points. The old build
// stays in the actor's flags, untouched.
export async function migrateWorld() {
  if (!beforePlay()) return 0;
  const monsters = bestiaryNow();
  let done = 0;
  for (const actor of game.actors ?? []) {
    if (actor.getFlag(ID, 'rv') === RV) continue;
    const demo = String(actor.getFlag(ID, 'demo') ?? '').replace(`${MARK}:`, ''),
      source = actor.getFlag(ID, 'catalogueSource');
    let system = null;
    if (actor.type === 'hero') {
      const b = actor.getFlag(ID, 'xpBuild');
      if (b) {
        const c = { xp: b.xp, st: b.st, sch: b.sch, fam: b.fam, apex: b.apex, weapons: [] };
        charV2(c);
        system = heroSystem({
          level: lvl(c),
          rob: 3,
          cells: c.cells,
          mai: Math.min(10, c.mai),
          voieS: c.voieS,
          voieM: FAM[b.weapon]?.c ?? c.voieM,
          sch: c.sch,
          fam: c.fam,
          apex: b.apex || 0,
          profArm: b.prof?.arm || 0,
          profShd: b.prof?.shd || 0,
          armor: Object.hasOwn(ARM, b.armor) ? b.armor : 'none',
          shield: Object.hasOwn(SHD, b.shield) ? b.shield : 'none',
          weapon: Object.hasOwn(FAM, b.weapon) ? b.weapon : '',
          size: Object.hasOwn(SZ, b.size) ? b.size : 'one',
        });
        system.hp = { value: null };
      } else if (DEMO_HEROES[demo]) system = { ...DEMO_HEROES[demo](), hp: { value: null } };
    } else if (actor.type === 'creature') {
      const key = source ?? (/^goblin-[0-3]$/.test(demo) ? DEMO_MONSTERS[Number(demo.slice(7))] : null);
      if (key && monsters[key]) system = creatureSystem(monsters[key]);
    }
    if (!beforePlay()) return done;
    await actor.update({ ...(system ? { system } : {}), [`flags.${ID}.rv`]: RV });
    done++;
  }
  const left = (game.actors ?? []).filter(a => a.type === 'creature' && a.system?.legacy).length;
  if (left) ui.notifications.warn(fmt('LegacyLeft', { n: left }));
  if (done) ui.notifications.info(fmt('Migrated', { n: done }));
  return done;
}
Hooks.once('init', () => {
  CONFIG.Actor.dataModels = { hero: Hero, creature: Creature };
  CONFIG.Actor.trackableAttributes = {
    hero: { bar: ['hp', 'mana', 'stamina'], value: [] },
    creature: { bar: ['hp'], value: [] },
  };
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
    // a feed pinned by the GM wins only when it is newer than the one in the package
    useRules(saved?.version && newerVersion(saved.version, base.version) ? validateRules(saved) : base);
    if (game.user.isGM) {
      localMonsters = supportedMonsters(await json('data/monsters.json'), await json('data/bestiary.json'));
      if (!game.users.activeGM || game.users.activeGM.id === game.user.id) {
        await check({ opening: true }).catch(warn);
        await migrateWorld().catch(warn);
      }
    }
  } catch (e) {
    warn(e);
  }
});
