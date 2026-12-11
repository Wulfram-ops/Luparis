// ---- what can stand on a battle map: objects (OBJT), their WEB-024 catalogue (ASSETS) and hazards (ENVT).
// ES module (WEB-014, docs/plan-modules-es.md): data only, it uses nothing from app.js.
// The catalogue (docs/battlemaps-vision.md §4): every object of the map has a line in ASSETS: family, tags, biomes,
// footprint and what it does on the table. The drawings are in 11-watercolor.js (ink + wash, drawn in code).
// The engine and the AI read it to pick assets by family, biome or tactical role without the whole list.
//   f: family (ASSET_FAM) · t: tags · b: biomes ('*' = any) · fp: footprint [w, h] in squares · rot: may turn
//   move / vis: blocks movement / sight (1, 0, or 'shut' = only when closed) · cover: 'half' | 'full' | 0
//   inter: the players can use it · light: radius of light in squares (0 = none) · v: number of drawn variants
// These are hints for the generator and later layers (vision, light); they never stop a move (Fred's rule).
export const OBJT = {
  door: { n: ['Door', 'Porte'], tg: ['open', 'ouverte', 'closed', 'fermée'] },
  chest: { n: ['Chest', 'Coffre'], tg: ['open', 'ouvert', 'closed', 'fermé'] },
  table: { n: ['Table', 'Table'] },
  chair: { n: ['Chair', 'Chaise'] },
  bench: { n: ['Bench', 'Banc'] },
  barrel: { n: ['Barrel', 'Tonneau'] },
  crate: { n: ['Crate', 'Caisse'] },
  bed: { n: ['Bed', 'Lit'] },
  counter: { n: ['Counter', 'Comptoir'] },
  hearth: { n: ['Hearth', 'Âtre'] },
  shelf: { n: ['Bookshelf', 'Bibliothèque'] },
  statue: { n: ['Statue', 'Statue'] },
  altar: { n: ['Altar', 'Autel'] },
  brazier: { n: ['Brazier', 'Brasero'] },
  lever: { n: ['Lever', 'Levier'], tg: ['pulled', 'abaissé', 'up', 'levé'] },
  trap: { n: ['Trapdoor', 'Trappe'], tg: ['open', 'ouverte', 'closed', 'fermée'] },
  tent: { n: ['Tent', 'Tente'] },
  campfire: { n: ['Campfire', 'Feu de camp'] },
  sarco: { n: ['Sarcophagus', 'Sarcophage'], tg: ['open', 'ouvert', 'closed', 'fermé'] },
  well: { n: ['Well', 'Puits'] },
  cart: { n: ['Cart', 'Charrette'] },
  bones: { n: ['Bones', 'Ossements'] },
  crystal: { n: ['Crystals', 'Cristaux'] },
  throne: { n: ['Throne', 'Trône'] },
  cage: { n: ['Cage', 'Cage'], tg: ['open', 'ouverte', 'closed', 'fermée'] },
  rack: { n: ['Weapon rack', "Râtelier d'armes"] },
  stall: { n: ['Market stall', 'Étal'] },
  tree: { n: ['Tree', 'Arbre'] },
  // WEB-024 asset pack v1 (catalogue and tactical data in 12-assets.js, drawings in 11-watercolor.js)
  pillar: { n: ['Pillar', 'Pilier'] },
  pillar_broken: { n: ['Broken pillar', 'Pilier brisé'] },
  rubble: { n: ['Rubble', 'Gravats'] },
  rocks: { n: ['Rocks', 'Rochers'] },
  stump: { n: ['Stump', 'Souche'] },
  log: { n: ['Fallen log', 'Tronc couché'] },
  bush: { n: ['Bush', 'Buisson'] },
  bridge: { n: ['Bridge', 'Pont'] },
  torch: { n: ['Torch', 'Torche'] },
  lantern: { n: ['Lantern', 'Lanterne'] },
  barricade: { n: ['Barricade', 'Barricade'] },
  stairs: { n: ['Stairs', 'Escalier'] },
};
// the WEB-024 assets have no drawing of their own in this older flat style: use their watercolour stamp
export const OBJ_WC = new Set([
  'pillar',
  'pillar_broken',
  'rubble',
  'rocks',
  'stump',
  'log',
  'bush',
  'bridge',
  'torch',
  'lantern',
  'barricade',
  'stairs',
]);
export const ENVT = {
  fire: {
    n: ['Flames', 'Flammes'],
    c: 'rgba(255,110,30,.5)',
    r: [
      'Entering or starting a turn here: 1 box (Physical Resilience save DC 12 avoids it).',
      "Entrer ou commencer son tour ici : 1 case (sauvegarde de Résistance physique DD 12 pour l'éviter).",
    ],
  },
  acid: {
    n: ['Acid', 'Acide'],
    c: 'rgba(120,220,40,.5)',
    r: [
      'Entering: 1 box, armor counts as 2 lower until repaired (Physical Finesse DC 12 avoids it).',
      "En entrant : 1 case, l'armure compte 2 de moins jusqu'à réparation (Finesse physique DD 12 pour l'éviter).",
    ],
  },
  ice: {
    n: ['Ice', 'Glace'],
    c: 'rgba(190,235,255,.55)',
    r: [
      'Difficult terrain. Moving more than half speed: Physical Finesse DC 10 or fall prone.',
      'Terrain difficile. Bouger de plus de la moitié de sa vitesse : Finesse physique DD 10 ou à terre.',
    ],
  },
  poison: {
    n: ['Poison cloud', 'Nuage toxique'],
    c: 'rgba(150,80,190,.45)',
    r: [
      'Lightly obscured. Starting a turn here: Physical Resilience DC 12 or poisoned until the end of the next turn.',
      "Légèrement obscurci. Commencer son tour ici : Résistance physique DD 12 ou empoisonné jusqu'à la fin du tour suivant.",
    ],
  },
  dark: {
    n: ['Magical darkness', 'Ténèbres'],
    c: 'rgba(10,8,20,.62)',
    r: [
      'Heavily obscured: creatures inside are effectively blinded.',
      "Fortement obscurci : les créatures à l'intérieur sont comme aveuglées.",
    ],
  },
  web: {
    n: ['Webs', 'Toiles'],
    c: 'rgba(245,245,245,.35)',
    r: [
      'Difficult terrain. Entering: Physical Finesse DC 12 or restrained (Physical Power DC 12 to break free).',
      'Terrain difficile. En entrant : Finesse physique DD 12 ou entravé (Puissance physique DD 12 pour se libérer).',
    ],
  },
  fog: { n: ['Fog', 'Brouillard'], c: 'rgba(220,225,230,.55)', r: ['Heavily obscured.', 'Fortement obscurci.'] },
  thorns: {
    n: ['Thorns', 'Ronces'],
    c: 'rgba(70,120,40,.42)',
    r: [
      'Difficult terrain. Moving through: 1 box per 2 tiles (Physical Finesse DC 12 avoids it).',
      "Terrain difficile. Traverser : 1 case toutes les 2 cases (Finesse physique DD 12 pour l'éviter).",
    ],
  },
  holy: {
    n: ['Consecrated ground', 'Sol consacré'],
    c: 'rgba(255,230,120,.42)',
    r: [
      'Undead and fiends inside have one less Mastery die.',
      "Les morts-vivants et fiélons à l'intérieur ont un dé de Maîtrise de moins.",
    ],
  },
};
export const ASSET_FAM = {
  veg: ['Vegetation', 'Végétation'],
  geo: ['Geology', 'Géologie'],
  arch: ['Architecture', 'Architecture'],
  ruin: ['Ruins', 'Ruines'],
  way: ['Ways', 'Circulation'],
  camp: ['Camps', 'Campements'],
  furn: ['Furniture', 'Mobilier'],
  inter: ['Interactions', 'Interactions'],
  dungeon: ['Dungeons', 'Donjons'],
  magic: ['Magic', 'Magie'],
  combat: ['Combat', 'Combat'],
  light: ['Lights', 'Ambiance'],
};
export const AS_OUT = ['gen', 'foret', 'prairie', 'montagne', 'volcan', 'desert', 'neige', 'marais'],
  AS_WILD = ['foret', 'prairie', 'montagne', 'marais', 'neige', 'gen'];
export const ASSETS = {
  // interactions
  door: { f: 'inter', t: ['door', 'wood', 'opening'], b: '*', move: 'shut', vis: 'shut', inter: 1, v: 1 },
  chest: { f: 'inter', t: ['chest', 'loot', 'wood'], b: '*', inter: 1, v: 1 },
  lever: { f: 'inter', t: ['lever', 'mechanism'], b: '*', inter: 1, v: 1 },
  trap: { f: 'inter', t: ['trapdoor', 'trap', 'secret'], b: '*', inter: 1, v: 1 },
  altar: { f: 'inter', t: ['altar', 'temple', 'ritual'], b: '*', fp: [2, 1], cover: 'half', v: 1 },
  // furniture
  table: { f: 'furn', t: ['table', 'tavern', 'wood'], b: '*', cover: 'half', v: 1 },
  chair: { f: 'furn', t: ['chair', 'tavern', 'wood'], b: '*', v: 1 },
  bench: { f: 'furn', t: ['bench', 'temple', 'wood'], b: '*', v: 1 },
  bed: { f: 'furn', t: ['bed', 'inn', 'house'], b: '*', v: 1 },
  counter: { f: 'furn', t: ['counter', 'tavern', 'shop'], b: '*', cover: 'half', v: 1 },
  shelf: { f: 'furn', t: ['bookshelf', 'library', 'wood'], b: '*', move: 1, cover: 'full', v: 1 },
  barrel: { f: 'furn', t: ['barrel', 'storage', 'tavern'], b: '*', cover: 'half', v: 3 },
  crate: { f: 'furn', t: ['crate', 'storage', 'camp'], b: '*', cover: 'half', v: 3 },
  rack: { f: 'combat', t: ['weapon rack', 'armory', 'guard'], b: '*', v: 1 },
  stall: { f: 'furn', t: ['market stall', 'market', 'village'], b: AS_OUT, fp: [2, 1], cover: 'half', v: 1 },
  throne: { f: 'furn', t: ['throne', 'boss', 'palace'], b: '*', cover: 'half', v: 1 },
  statue: { f: 'arch', t: ['statue', 'temple', 'cover'], b: '*', move: 1, cover: 'full', v: 1 },
  // architecture and ruins
  pillar: { f: 'arch', t: ['pillar', 'column', 'temple', 'cover'], b: '*', move: 1, vis: 1, cover: 'full', v: 4 },
  pillar_broken: { f: 'ruin', t: ['broken pillar', 'ruins', 'cover'], b: '*', move: 1, cover: 'half', v: 4 },
  rubble: { f: 'ruin', t: ['rubble', 'ruins', 'difficult'], b: '*', cover: 'half', v: 4 },
  stairs: { f: 'arch', t: ['stairs', 'level', 'exit'], b: '*', v: 1 },
  well: { f: 'way', t: ['well', 'village', 'water'], b: AS_OUT, move: 1, cover: 'half', v: 1 },
  bridge: { f: 'way', t: ['bridge', 'river', 'crossing', 'wood'], b: AS_OUT, fp: [1, 3], v: 2 },
  cart: { f: 'way', t: ['cart', 'road', 'cover'], b: AS_OUT, fp: [2, 1], move: 1, cover: 'half', v: 1 },
  // vegetation and geology
  tree: { f: 'veg', t: ['tree', 'forest', 'cover'], b: AS_WILD, move: 1, vis: 1, cover: 'full', v: 4 },
  bush: { f: 'veg', t: ['bush', 'undergrowth', 'hide'], b: AS_WILD, vis: 1, cover: 'half', v: 4 },
  stump: { f: 'veg', t: ['stump', 'forest', 'clearing'], b: AS_WILD, cover: 'half', v: 4 },
  log: { f: 'veg', t: ['fallen log', 'forest', 'cover'], b: AS_WILD, fp: [2, 1], cover: 'half', v: 3 },
  rocks: { f: 'geo', t: ['rocks', 'boulders', 'cover'], b: '*', move: 1, cover: 'full', v: 4 },
  // camps
  tent: { f: 'camp', t: ['tent', 'camp', 'bandits'], b: AS_OUT, move: 1, vis: 1, v: 3 },
  campfire: { f: 'camp', t: ['campfire', 'camp', 'fire'], b: '*', light: 4, v: 3 },
  // dungeons and magic
  sarco: { f: 'dungeon', t: ['sarcophagus', 'crypt', 'tomb'], b: '*', cover: 'half', inter: 1, v: 1 },
  bones: { f: 'dungeon', t: ['bones', 'crypt', 'lair'], b: '*', v: 1 },
  cage: { f: 'dungeon', t: ['cage', 'prison', 'cell'], b: '*', move: 1, inter: 1, v: 1 },
  crystal: { f: 'magic', t: ['crystals', 'cave', 'magic'], b: '*', cover: 'half', light: 1, v: 3 },
  // combat
  barricade: { f: 'combat', t: ['barricade', 'fortification', 'cover'], b: '*', move: 1, cover: 'half', v: 3 },
  // lights
  brazier: { f: 'light', t: ['brazier', 'temple', 'fire'], b: '*', light: 3, v: 1 },
  hearth: { f: 'light', t: ['hearth', 'fireplace', 'tavern', 'fire'], b: '*', light: 3, v: 1 },
  torch: { f: 'light', t: ['torch', 'wall', 'dungeon'], b: '*', light: 4, v: 2 },
  lantern: { f: 'light', t: ['lantern', 'camp', 'street'], b: '*', light: 3, v: 2 },
};
// assets matching a query: family, a tag (any word of it), a biome, a tactical role ('cover', 'light', 'inter')
export function assetFind(q = {}) {
  return Object.keys(ASSETS).filter(k => {
    const a = ASSETS[k];
    if (!OBJT[k]) return false;
    if (q.f && a.f !== q.f) return false;
    if (q.bio && a.b !== '*' && !a.b.includes(q.bio)) return false;
    if (q.tag && !a.t.some(t => t.includes(q.tag))) return false;
    if (q.role === 'cover' && !a.cover) return false;
    if (q.role === 'light' && !a.light) return false;
    if (q.role === 'inter' && !a.inter) return false;
    return true;
  });
}
// a short catalogue for the AI's prompt: only what suits the biome, one line per family
export function assetBrief(bio) {
  const by = {};
  for (const k of assetFind({ bio: bio || null })) {
    const a = ASSETS[k],
      role = [a.cover && a.cover + ' cover', a.light && 'light', a.inter && 'usable'].filter(Boolean).join(', ');
    (by[a.f] = by[a.f] || []).push(`${k} (${OBJT[k].n[0]}${role ? '; ' + role : ''})`);
  }
  return Object.keys(by)
    .map(f => `${ASSET_FAM[f][0]}: ${by[f].join(', ')}`)
    .join('\n');
}
