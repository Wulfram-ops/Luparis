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
// what each asset is on the table (WEB-029 D). One object stands on one square and turns by quarter turns around its middle.
//   move / vis: 1 blocks the way / the sight (information: no move is ever refused) · cover 'half' or 'full'
//   size: [w, h] what the watercolour paints, in squares, before the object turns · round: a disc rather than a box
//   body: [w, h] the obstacle, when it is not what is painted (a tree is wider than what stops an arrow)
//   light { r, core (bright part), c, fx } · states: what changes when the object is open (o.o)
//   join: what must touch its two ends, along its own x (door, barricade) or y (bridge, stairs)
//   inter: usable · v: number of looks
// prettier-ignore
export const ASSETS = {
  // interactions
  door: { f: 'inter', t: ['door', 'wood', 'opening'], b: '*', inter: 1, move: 1, vis: 1, size: [1, 0.24], states: { open: { move: 0, vis: 0 } }, join: ['wall', 'wall'], v: 1 },
  chest: { f: 'inter', t: ['chest', 'loot', 'wood'], b: '*', inter: 1, size: [0.6, 0.4], states: { open: {} }, v: 1 },
  lever: { f: 'inter', t: ['lever', 'mechanism'], b: '*', inter: 1, size: [0.3, 0.4], states: { open: {} }, v: 1 },
  trap: { f: 'inter', t: ['trapdoor', 'trap', 'secret'], b: '*', inter: 1, size: [0.72, 0.72], states: { open: {} }, v: 1 },
  altar: { f: 'inter', t: ['altar', 'temple', 'ritual'], b: '*', cover: 'half', size: [0.8, 0.48], v: 1 },
  // furniture
  table: { f: 'furn', t: ['table', 'tavern', 'wood'], b: '*', cover: 'half', size: [0.84, 0.6], v: 1 },
  chair: { f: 'furn', t: ['chair', 'tavern', 'wood'], b: '*', size: [0.4, 0.42], v: 1 },
  bench: { f: 'furn', t: ['bench', 'temple', 'wood'], b: '*', size: [0.84, 0.24], v: 1 },
  bed: { f: 'furn', t: ['bed', 'inn', 'house'], b: '*', size: [0.6, 0.9], v: 1 },
  counter: { f: 'furn', t: ['counter', 'tavern', 'shop'], b: '*', cover: 'half', size: [0.96, 0.4], v: 1 },
  shelf: { f: 'furn', t: ['bookshelf', 'library', 'wood'], b: '*', move: 1, cover: 'full', size: [0.96, 0.32], v: 1 },
  barrel: { f: 'furn', t: ['barrel', 'storage', 'tavern'], b: '*', cover: 'half', size: [0.62, 0.62], round: 1, v: 3 },
  crate: { f: 'furn', t: ['crate', 'storage', 'camp'], b: '*', cover: 'half', size: [0.64, 0.64], v: 3 },
  rack: { f: 'combat', t: ['weapon rack', 'armory', 'guard'], b: '*', size: [0.9, 0.2], v: 1 },
  stall: { f: 'furn', t: ['market stall', 'market', 'village'], b: AS_OUT, cover: 'half', size: [0.84, 0.6], v: 1 },
  throne: { f: 'furn', t: ['throne', 'boss', 'palace'], b: '*', cover: 'half', size: [0.4, 0.42], v: 1 },
  statue: { f: 'arch', t: ['statue', 'temple', 'cover'], b: '*', move: 1, cover: 'full', size: [0.68, 0.68], round: 1, v: 1 },
  // architecture and ruins
  pillar: { f: 'arch', t: ['pillar', 'column', 'temple', 'cover'], b: '*', move: 1, vis: 1, cover: 'full', size: [0.72, 0.72], round: 1, v: 4 },
  pillar_broken: { f: 'ruin', t: ['broken pillar', 'ruins', 'cover'], b: '*', move: 1, cover: 'half', size: [0.6, 0.6], round: 1, v: 4 },
  rubble: { f: 'ruin', t: ['rubble', 'ruins', 'difficult'], b: '*', cover: 'half', size: [0.8, 0.8], round: 1, v: 4 },
  stairs: { f: 'arch', t: ['stairs', 'level', 'exit'], b: '*', size: [0.84, 0.92], join: ['floor', 'floor'], v: 1 },
  well: { f: 'way', t: ['well', 'village', 'water'], b: AS_OUT, move: 1, cover: 'half', size: [0.72, 0.72], round: 1, v: 1 },
  bridge: { f: 'way', t: ['bridge', 'river', 'crossing', 'wood'], b: AS_OUT, size: [0.84, 1.04], join: ['bridge', 'bridge'], v: 2 },
  cart: { f: 'way', t: ['cart', 'road', 'cover'], b: AS_OUT, move: 1, cover: 'half', size: [0.72, 0.68], v: 1 },
  // vegetation and geology
  tree: { f: 'veg', t: ['tree', 'forest', 'cover'], b: AS_WILD, move: 1, vis: 1, cover: 'full', size: [1.45, 1.45], body: [0.9, 0.9], round: 1, v: 4 },
  bush: { f: 'veg', t: ['bush', 'undergrowth', 'hide'], b: AS_WILD, vis: 1, cover: 'half', size: [0.74, 0.74], round: 1, v: 4 },
  stump: { f: 'veg', t: ['stump', 'forest', 'clearing'], b: AS_WILD, cover: 'half', size: [0.5, 0.5], round: 1, v: 4 },
  log: { f: 'veg', t: ['fallen log', 'forest', 'cover'], b: AS_WILD, cover: 'half', size: [0.92, 0.38], v: 3 },
  rocks: { f: 'geo', t: ['rocks', 'boulders', 'cover'], b: '*', move: 1, cover: 'full', size: [0.74, 0.74], round: 1, v: 4 },
  // camps
  tent: { f: 'camp', t: ['tent', 'camp', 'bandits'], b: AS_OUT, move: 1, vis: 1, size: [0.84, 0.92], v: 3 },
  campfire: { f: 'camp', t: ['campfire', 'camp', 'fire'], b: '*', light: { r: 4, core: 2, c: '#ffb060', fx: 'fire' }, size: [0.98, 0.98], round: 1, v: 3 },
  // dungeons and magic
  sarco: { f: 'dungeon', t: ['sarcophagus', 'crypt', 'tomb'], b: '*', cover: 'half', inter: 1, size: [0.52, 0.88], v: 1 },
  bones: { f: 'dungeon', t: ['bones', 'crypt', 'lair'], b: '*', size: [0.5, 0.44], v: 1 },
  cage: { f: 'dungeon', t: ['cage', 'prison', 'cell'], b: '*', move: 1, inter: 1, size: [0.72, 0.72], v: 1 },
  crystal: { f: 'magic', t: ['crystals', 'cave', 'magic'], b: '*', cover: 'half', light: { r: 1, core: 0.5, c: '#9fc4e8', fx: 'none' }, size: [0.5, 0.5], round: 1, v: 3 },
  // combat
  barricade: { f: 'combat', t: ['barricade', 'fortification', 'cover'], b: '*', move: 1, cover: 'half', size: [0.96, 0.4], join: ['barricade', 'barricade'], v: 3 },
  // lights
  brazier: { f: 'light', t: ['brazier', 'temple', 'fire'], b: '*', light: { r: 3, core: 1.5, c: '#ffb060', fx: 'fire' }, size: [0.64, 0.64], round: 1, v: 1 },
  hearth: { f: 'light', t: ['hearth', 'fireplace', 'tavern', 'fire'], b: '*', light: { r: 3, core: 1.5, c: '#ffb060', fx: 'fire' }, size: [0.64, 0.64], v: 1 },
  torch: { f: 'light', t: ['torch', 'wall', 'dungeon'], b: '*', light: { r: 4, core: 2, c: '#ffb060', fx: 'fire' }, size: [0.2, 0.2], round: 1, v: 2 },
  lantern: { f: 'light', t: ['lantern', 'camp', 'street'], b: '*', light: { r: 3, core: 1.5, c: '#ffd080', fx: 'none' }, size: [0.24, 0.24], v: 2 },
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
