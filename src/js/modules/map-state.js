// ---- the battle map on screen: its squares, what stands on it and where it comes from.
// ES module (WEB-014, docs/plan-modules-es.md). Every file reads these names directly (they are live), but only
// mapSet({ name: value, … }) gives them a new value: one place to watch, and later to warn the multiplayer from.
// Changing what is inside (tokens.push, H[x][y] = 2…) needs no mapSet.

export let N = 16, // the map is N × N squares (8 to 128)
  H = [], // height of each square, H[x][y] (−2 to 3)
  F = [], // surface of each square, F[x][y] (codes FL of 10-render.js)
  scene = 'forest_road', // the scene recipe it was drawn from (20-scenes.js)
  bio = 'gen', // biome
  rot = 0, // quarter turns of the view
  tokens = [], // tokens on the map
  MARKS = [], // markers
  OBJS = [], // objects { x, y, k, r, o }
  TPLS = [], // area templates
  ENV = {}, // hazards by square
  INI = { o: [], cur: 0, round: 0 }, // turn order
  MIMG = null, // imported battle map picture { id, c, r, g } (57b-battlemap-import.js)
  PROPS = [], // pictures dropped on the scene { id, x, y, w, h, a } (57l-props.js)
  GEO = null, // tactical geometry kept with the map (walls, doors, lights), the GM's only: geoClean in geometry.js
  FOG = null, // fog of war: null, or N×N of 0/1 (1 = hidden from players), 57d-fog.js
  CTX = null, // which saved map or town is open ('mem:<id>', 'town:<id>') or null
  CTXN = ''; // its name

// the only way to give one of the names above a new value; mapSet({ N: 32, H: blank(32) })
export function mapSet(p) {
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (k === 'N') N = v;
    else if (k === 'H') H = v;
    else if (k === 'F') F = v;
    else if (k === 'scene') scene = v;
    else if (k === 'bio') bio = v;
    else if (k === 'rot') rot = v;
    else if (k === 'tokens') tokens = v;
    else if (k === 'MARKS') MARKS = v;
    else if (k === 'OBJS') OBJS = v;
    else if (k === 'TPLS') TPLS = v;
    else if (k === 'ENV') ENV = v;
    else if (k === 'INI') INI = v;
    else if (k === 'MIMG') MIMG = v;
    else if (k === 'PROPS') PROPS = v;
    else if (k === 'GEO') GEO = v;
    else if (k === 'FOG') FOG = v;
    else if (k === 'CTX') CTX = v;
    else if (k === 'CTXN') CTXN = v;
    else throw new Error('mapSet: unknown name ' + k);
  }
}
