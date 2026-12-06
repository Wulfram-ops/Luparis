// ---- WEB-024: the catalogue of the battle map assets (docs/battlemaps-vision.md §4).
// Every object of the map (OBJT, 10-render.js) has a line here: family, tags, biomes, footprint and what it does
// on the table. The drawings are in 11-watercolor.js (ink + wash, drawn in code, with variants); this file is data.
// The engine and the AI read it to pick assets by family, biome or tactical role without the whole list.
//   f: family (ASSET_FAM) · t: tags · b: biomes ('*' = any) · fp: footprint [w, h] in squares · rot: may turn
//   move / vis: blocks movement / sight (1, 0, or 'shut' = only when closed) · cover: 'half' | 'full' | 0
//   inter: the players can use it · light: radius of light in squares (0 = none) · v: number of drawn variants
// These are hints for the generator and later layers (vision, light); they never stop a move (Fred's rule).
const ASSET_FAM = {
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
const AS_OUT = ['gen', 'foret', 'prairie', 'montagne', 'volcan', 'desert', 'neige', 'marais'],
  AS_WILD = ['foret', 'prairie', 'montagne', 'marais', 'neige', 'gen'];
const ASSETS = {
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
function assetFind(q = {}) {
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
function assetBrief(bio) {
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
