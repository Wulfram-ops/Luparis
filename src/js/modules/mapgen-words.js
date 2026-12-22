// ---- the words of the map generator (58-mapgen.js): keywords, directions, numbers, zones, corrections.
// ES module (WEB-014, docs/plan-modules-es.md): it only uses the map catalogue.
import { OBJT, ENVT } from './map-catalogue.js';

export const MG_OBJ = Object.keys(OBJT);
export const MG_ENV = Object.keys(ENVT);
export const MG_SIZE = { small: 16, medium: 24, large: 32, huge: 64 };
export const mgNorm = s =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
// keywords, French and English; each line: words → what they add to the recipe
export const MG_WORDS = [
  [/\b(forets?|forestiere?s?|bois|sylve|forests?|woods?|woodland)\b/, r => (r.bio = 'foret')],
  [
    /\b(route forestiere|chemin forestier|sentier forestier|forest (?:road|path|trail))\b/,
    r => (r.scene = 'forest_road'),
  ],
  [/\b(prairie|plaines?|champs?|campagne|plains?|fields?|meadow)\b/, r => (r.bio = 'prairie')],
  [/\b(montagnes?|mont|falaises?|mountains?|cliffs?)\b/, r => (r.bio = 'montagne')],
  [/\b(volcan|volcanique|lave|volcano|lava)\b/, r => (r.bio = 'volcan')],
  [/\b(desert|dunes?|sables?|desert|sand)\b/, r => (r.bio = 'desert')],
  [/\b(neige|enneigee?s?|neigeu(?:x|se)s?|hiver|toundra|snow|snowy|winter|tundra)\b/, r => (r.bio = 'neige')],
  [/\b(marais|marecages?|tourbiere|swamp|marsh|bog)\b/, r => (r.bio = 'marais')],
  [
    /\b(donjon|souterrain(?:e|s|es)?|sous terre|cachots?|egouts?|mines?|dungeon|underground|sewers?)\b/,
    r => ((r.bio = 'donjon'), (r.scene = r.scene || 'dungeon')),
  ],
  [/\b(clairiere|clearing)\b/, r => (r.scene = 'forest_clearing')],
  [/\b(bandits?|brigands?)\b/, r => (r.scene = 'bandit_camp')],
  [/\b(camp|campement|bivouac|encampment)\b/, r => r.add.push('camp')],
  [
    /\b(cryptes?|catacombes?|tombeaux?|mausolees?|ossuaires?|crypt|catacombs?|tomb|mausoleum)\b/,
    r => r.add.push('crypt'),
  ],
  [
    /\b(cercle de pierres?|menhirs?|dolmens?|monolithes?|stone circle|standing stones?)\b/,
    r => r.add.push('stone_circle'),
  ],
  [/\b(salle du trone|trones?|palais|chateau|throne room|throne|palace|castle)\b/, r => r.add.push('throne_room')],
  [/\b(marches?|foire|bazar|market|bazaar|fair)\b/, r => r.add.push('market')],
  [/\b(rivieres?|fleuve|ruisseau|torrent|stream)\b/, r => (r.terrain.water = 'river')],
  [/\b(lacs?|etangs?|lake|pond)\b/, r => (r.terrain.water = 'lake')],
  [/\b(mares|flaques|pools|puddles)\b/, r => (r.terrain.water = 'pools')],
  [/\b(collines?|vallonne|hills?|hilly)\b/, r => (r.terrain.relief = 'hills')],
  [/\b(falaises?|escarpements?|cliffs?)\b/, r => (r.terrain.relief = 'cliffs')],
  [/\b(chemins?|routes?|sentiers?|roads?|paths?|trail)\b/, r => (r.terrain.road = true)],
  [/\b(dense|epaisse|touffue|luxuriante|thick|dense|lush|overgrown)\b/, r => (r.terrain.veg = 0.8)],
  [/\b(clairseme|aride|desole|sparse|barren)\b/, r => (r.terrain.veg = 0.1)],
  [/\b(tentes?|tents?)\b/, r => r.objs.push({ k: 'tent', n: 3 })],
  [/\b(feu de camp|feux de camp|campfires?|bonfire)\b/, r => r.objs.push({ k: 'campfire', n: 1 })],
  [/\b(sarcophages?|cercueils?|sarcophagus|sarcophagi|coffins?)\b/, r => r.objs.push({ k: 'sarco', n: 2 })],
  [/\b(puits|wells?)\b/, r => r.objs.push({ k: 'well', n: 1 })],
  [/\b(charrettes?|chariots?|carts?|wagons?)\b/, r => r.objs.push({ k: 'cart', n: 1 })],
  [/\b(ossements|os|squelettes?|cranes?|bones|skeletons?|skulls?)\b/, r => r.objs.push({ k: 'bones', n: 3 })],
  [/\b(cristaux|cristal|crystals?)\b/, r => r.objs.push({ k: 'crystal', n: 3 })],
  [/\b(cages?)\b/, r => r.objs.push({ k: 'cage', n: 1 })],
  [/\b(rateliers?|armurerie|weapon racks?|armou?ry)\b/, r => r.objs.push({ k: 'rack', n: 2 })],
  [/\b(etals?|stalls?)\b/, r => r.objs.push({ k: 'stall', n: 3 })],
  [/\b(arbres?|trees?)\b/, r => r.objs.push({ k: 'tree', n: 5 })],
  // WEB-024 asset pack v1
  [/(?<!broken )\b(piliers?|colonnes?|pillars?|columns?)\b(?! bris)/, r => r.objs.push({ k: 'pillar', n: 4 })],
  [
    /\b(piliers? brises?|colonnes? brisees?|broken pillars?|broken columns?)\b/,
    r => r.objs.push({ k: 'pillar_broken', n: 3 }),
  ],
  [/\b(gravats|decombres|eboulis|rubble|debris)\b/, r => r.objs.push({ k: 'rubble', n: 4 })],
  [/\b(rochers?|rocs?|blocs? de pierre|boulders?|rocks)\b/, r => r.objs.push({ k: 'rocks', n: 3 })],
  [/\b(souches?|stumps?)\b/, r => r.objs.push({ k: 'stump', n: 3 })],
  [/\b(troncs?|rondins?|logs?)\b/, r => r.objs.push({ k: 'log', n: 2 })],
  [/\b(buissons?|fourres?|broussailles|bushes|shrubs?)\b/, r => r.objs.push({ k: 'bush', n: 5 })],
  [/\b(torches?)\b/, r => r.objs.push({ k: 'torch', n: 4 })],
  [/\b(lanternes?|lanterns?)\b/, r => r.objs.push({ k: 'lantern', n: 3 })],
  [/\b(barricades?|palissades?|retranchements?)\b/, r => r.objs.push({ k: 'barricade', n: 3 })],
  [/\b(escaliers?|stairs?|staircase)\b/, r => r.objs.push({ k: 'stairs', n: 1 })],
  [/\b(portes?|doors?)\b/, r => r.objs.push({ k: 'door', n: 1 })],
  [/\b(carrefour|croisement|crossroads?)\b/, r => (r.scene = 'crossroads')],
  [/\b(fermes?|farm|farmland)\b/, r => (r.scene = 'farmland')],
  [/\b(taverne|auberge|tavern|inn)\b/, r => (r.scene = 'tavern')],
  [/\b(village|hameau|place|square|hamlet)\b/, r => (r.scene = 'village_square')],
  [/\b(port|quais?|docks?|harbou?r)\b/, r => (r.scene = 'docks')],
  [/\b(pont|bridge)\b/, r => (r.scene = 'bridge')],
  [/\b(gue|ford)\b/, r => (r.scene = 'river_ford')],
  [/\b(cimetiere|tombes?|graveyard|cemetery|graves?)\b/, r => (r.scene = 'graveyard')],
  [/\b(grottes?|cavernes?|caves?|cavern)\b/, r => (r.scene = 'cave')],
  [/\b(oasis)\b/, r => ((r.bio = 'desert'), (r.scene = 'oasis'))],
  [/\b(col|passe|pass)\b/, r => (r.scene = 'mtn_pass')],
  [
    /\b(temples?|sanctuaires?|eglises?|cathedrales?|chapelles?|monasteres?|shrines?|church|cathedral|chapel|monastery)\b/,
    r => r.add.push('temple'),
  ],
  [/\b(tour de guet|tours?|watchtower|tower)\b/, r => r.add.push('tower')],
  [/\b(forge|smithy)\b/, r => r.add.push('forge')],
  [/\b(maisons?|houses?|cabanes?|hut)\b/, r => r.add.push('house')],
  [/\b(granges?|barn)\b/, r => r.add.push('barn')],
  [/\b(echoppes?|boutiques?|shop|store)\b/, r => r.add.push('shop')],
  [
    /\b(ruines?|effondres?|ecroules?|detruits?|ruined|ruins?|collapsed|crumbling)\b/,
    r => (r.ruin = Math.max(r.ruin, 0.6)),
  ],
  [
    /\b(abandonnes?|delabres?|anciens?|oublies?|abandoned|old|ancient|forgotten|derelict)\b/,
    r => (r.ruin = Math.max(r.ruin, 0.3)),
  ],
  [/\b(pieges?|traps?|trapped)\b/, r => r.objs.push({ k: 'trap', n: 2 })],
  [/\b(feux?|flammes?|incendies?|brule|fire|flames|burning)\b/, r => r.env.push({ k: 'fire', n: 6 })],
  [/\b(acides?|acid)\b/, r => r.env.push({ k: 'acid', n: 5 })],
  [/\b(poisons?|toxiques?|miasmes?|poison|toxic)\b/, r => r.env.push({ k: 'poison', n: 6 })],
  [/\b(glaces?|gele|frozen|ice)\b/, r => r.env.push({ k: 'ice', n: 6 })],
  [/\b(tenebres|tenebreu(?:x|se)s?|obscurite|darkness|pitch dark)\b/, r => r.env.push({ k: 'dark', n: 10 })],
  // WEB-029 D: the hour or the dimness gives the map its ambience (r.light), never a hazard
  [
    /\b((?:plein|grand) jour|en journee|matinee?|matins?|a midi|ensoleille(?:e?s?)|daylight|daytime|broad day|morning|noon|sunny)\b/,
    r => (r.light = 'day'),
  ],
  [
    /\b(crepuscule|crepusculaires?|aube|aurore|coucher (?:du|de) soleil|soleil couchant|(?:le|au|du|un) soir|soiree|dusk|dawn|twilight|sunset|sunrise|evening)\b/,
    r => (r.light = 'dusk'),
  ],
  [
    /(?<!\b(?:elfes?|oiseaux?|creatures?) de (?:la )?)\b(nuit|nocturnes?|minuit|clair de lune|night|nighttime|midnight|moonlit|moonlight)\b/,
    r => (r.light = 'night'),
  ],
  [
    /\b(sans (?:aucune )?lumiere|dans le noir|(?:tres|mal) sombres?|unlit|no light|pitch black)\b/,
    r => (r.light = 'dark'),
  ],
  [/\b(autels?|altars?)\b/, r => r.objs.push({ k: 'altar', n: 1 })],
  [/\b(statues?)\b/, r => r.objs.push({ k: 'statue', n: 2 })],
  [/\b(braseros?|braziers?)\b/, r => r.objs.push({ k: 'brazier', n: 2 })],
  [/\b(coffres?|tresors?|chests?|treasure)\b/, r => r.objs.push({ k: 'chest', n: 1 })],
  [/\b(tonneaux|barils?|barrels?)\b/, r => r.objs.push({ k: 'barrel', n: 3 })],
  [/\b(caisses?|crates?)\b/, r => r.objs.push({ k: 'crate', n: 3 })],
  [/\b(bibliotheques?|livres|library|books)\b/, r => r.objs.push({ k: 'shelf', n: 3 })],
  [/\b(petite?s?|small|tiny)\b/, r => (r.size = 'small')],
  [/\b(grande?s?|vaste|large|big)\b/, r => (r.size = 'large')],
  [/\b(immense|enorme|gigantesque|huge|vast)\b/, r => (r.size = 'huge')],
];
// a direction in a clause, French or English ("au centre", "longe le sud-est", "to the north")
export const MG_DIR_RE = [
  [/\b(?:sud|south)[- ]?(?:est|east)\b/, 'southeast'],
  [/\b(?:sud|south)[- ]?(?:ouest|west)\b/, 'southwest'],
  [/\b(?:nord|north)[- ]?(?:est|east)\b/, 'northeast'],
  [/\b(?:nord|north)[- ]?(?:ouest|west)\b/, 'northwest'],
  [/\b(?:centre|center|milieu|middle)\b/, 'center'],
  [/\b(?:nord|north)\b/, 'north'],
  [/\b(?:sud|south)\b/, 'south'],
  [/\b(?:ouest|west)\b/, 'west'],
  // "est" is also French for "is": only after a word that points to a side
  [/(?:\b(?:a|vers|cote|coin|flanc|bord) l'|\b(?:a|au|vers|cote|coin) )est\b|\beast\b/, 'east'],
];
export const mgDir = c => (MG_DIR_RE.find(([re]) => re.test(c)) || [])[1] || null;
// the scenes that are a landscape only: our own places can stand in them
export const MG_LANDSCAPES = [
  'forest_road',
  'forest_clearing',
  'mtn_pass',
  'mtn_bend',
  'river_ford',
  'marsh_walk',
  'lava_field',
  'snow_forest',
  'oasis',
  'crossroads',
  'outskirts',
  'cave',
];
export const MG_NUM = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
};
export const MG_SYN = {
  hearth: ['cheminees?', 'foyers?', 'fireplaces?'],
  bones: ['os', 'squelettes?', 'skeletons?'],
  shelf: ['etageres?', 'rayonnages?', 'bookcases?', 'shelves'],
  rocks: ['rocs?', 'boulders?'],
  log: ['troncs?', 'logs?'],
  counter: ['bar'],
};
// whatever wrote the recipe (keywords or AI), only known values go through
export const MG_NEAR = [
  'altar',
  'entrance',
  'center',
  'edges',
  'inside',
  'anywhere',
  'north',
  'south',
  'east',
  'west',
  'northwest',
  'northeast',
  'southwest',
  'southeast',
];
export const MG_SIDES = ['north', 'south', 'east', 'west'];
export const MG_FLOORS = { stone: 2, wood: 3, earth: 1, grass: 6, marble: 7 };
export const MG_PLN = {
  room: ['room', 'salle'],
  temple: ['temple', 'temple'],
  crypt: ['crypt', 'crypte'],
  camp: ['camp', 'camp'],
  stone_circle: ['stone circle', 'cercle de pierres'],
  throne_room: ['throne room', 'salle du trône'],
  market: ['market', 'marché'],
  ruin_site: ['ruins', 'ruines'],
};
// choice: watercolour is how every generated map is painted.
export const MG_SIDE_N = {
  north: ['north', 'nord'],
  south: ['south', 'sud'],
  east: ['east', 'est'],
  west: ['west', 'ouest'],
  northwest: ['north-west', 'nord-ouest'],
  northeast: ['north-east', 'nord-est'],
  southwest: ['south-west', 'sud-ouest'],
  southeast: ['south-east', 'sud-est'],
};
// Weighted Dijkstra with a binary heap and precomputed protected structure mask.
export const MG_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
// words of the sentence that the keywords did not use (without an AI key, the rest of the sentence is lost)
export const MG_STOP = new Set(
  (
    'a au aux avec ce ces cet cette dans de des du d elle en est et il ils l la le les leur lui mais ou par pas pour qui que ' +
    'se sa son ses sur un une y tres plus moins peu tout toute tous toutes ici la-bas entre sous vers chez comme sans ' +
    'pierre pierres stone couvert cover carte scene map battlemap lieu endroit petit petite grand grande vieux vieille ancien ancienne plusieurs quelques autour pres loin ' +
    'occupe occupent offre offrent longe longent traverse traversee traversent mene menent se trouve trouvent il y a ' +
    'the an of and in on at to with for from by is are some few many there this that its their near around through along'
  ).split(' '),
);
export const MG_ZONES = [
  'northwest',
  'north',
  'northeast',
  'west',
  'center',
  'east',
  'southwest',
  'south',
  'southeast',
];
export const mgInRect = (r, x, y) => !r || (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
export const MG_FIX_DEL =
  /\b(retire[rsz]?|enleve[rsz]?|supprime[rsz]?|ote[rsz]?|vire[rsz]?|efface[rsz]?|sans|remove|delete|erase|take away|without|get rid of)\b/;
export const MG_FIX_LESS = /\b(moins d|less|fewer)/;
