import { MONSTERS } from './feed.mjs';

export const PACK_NAME = 'luparis-bestiary-sync';

// These are templates with a stable source key, not world actors or tokens in play.
export function planCompendium(input, documents, id, label) {
  const sources = new Map(documents.map(doc => [doc.getFlag(id, 'catalogueSource'), doc]));
  const create = [],
    update = [];
  if (!input || MONSTERS.some(key => !Object.hasOwn(input, key))) throw new Error('Incomplete Luparis catalogue');
  for (const [key, m] of Object.entries(input)) {
    const { attackBonus, tier, weaponDie, evasion, minor, major, severe, vitality, init = 0 } = m;
    const profile = { attackBonus, tier, weaponDie, evasion, minor, major, severe, vitality, stamina: 0, init };
    const previous = sources.get(key);
    const name = m.names[label];
    if (!previous)
      create.push({
        type: 'creature',
        name,
        system: profile,
        img: 'icons/svg/monster.svg',
        flags: { [id]: { catalogueSource: key } },
      });
    else if (previous.name !== name || Object.entries(profile).some(([p, v]) => previous.system[p] !== v))
      update.push({ _id: previous.id, name, system: profile });
  }
  return { create, update };
}

export async function syncCompendium({ game, Actor, Collection, id, input, fr, mayWrite }) {
  if (!mayWrite()) return false;
  let owned = game.settings.get(id, 'syncedPack');
  let pack = owned ? game.packs.get(owned) : null;
  if (!pack) {
    // Refuse to overwrite a manually created pack with the same name.
    if (game.packs.some(p => p.collection === `world.${PACK_NAME}`))
      throw new Error('Luparis: existing unowned compendium.');
    if (!mayWrite()) return false;
    pack = await Collection.createCompendium({
      name: PACK_NAME,
      label: fr ? 'Luparis · Bestiaire synchronisé' : 'Luparis · Synced bestiary',
      type: 'Actor',
      system: id,
      packageType: 'world',
    });
    await game.settings.set(id, 'syncedPack', pack.collection);
  }
  if (pack.collection !== `world.${PACK_NAME}` || pack.documentName !== 'Actor')
    throw new Error('Luparis: unexpected compendium.');
  const { create, update } = planCompendium(input, await pack.getDocuments(), id, fr ? 1 : 0);
  if (!create.length && !update.length) {
    if (!pack.locked && mayWrite()) await pack.configure({ locked: true });
    return true;
  }
  if (!mayWrite()) return false;
  if (pack.locked) await pack.configure({ locked: false });
  try {
    if (!mayWrite()) return false;
    const batch = 50;
    for (let i = 0; i < create.length; i += batch) {
      if (!mayWrite()) return false;
      await Actor.createDocuments(create.slice(i, i + batch), { pack: pack.collection });
    }
    for (let i = 0; i < update.length; i += batch) {
      if (!mayWrite()) return false;
      await Actor.updateDocuments(update.slice(i, i + batch), { pack: pack.collection });
    }
  } finally {
    await pack.configure({ locked: true });
  }
  return true;
}
