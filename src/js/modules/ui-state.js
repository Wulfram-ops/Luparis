// ---- what the person is doing on the map: tool, selection, placing, drawing, templates, shared pencil, fog view.
// ES module (WEB-014, docs/plan-modules-es.md). Every file reads these names directly (they are live), but only
// uiSet({ name: value, … }) gives them a new value. Changing what is inside (INK.push, HOLD.set…) needs no uiSet.
// None of this is saved with the map.

export let tool = 'move', // tool of the toolbar (15-tokens-input.js)
  placing = null, // monster or character waiting to be placed with a click
  selTok = null, // id of the selected token
  selMark = null, // id of the selected marker
  meas = null, // measure in progress { a, b, live }
  drag = null, // index of the token being dragged
  painting = null, // brush stroke in progress (Edit mode, fog)
  hover = null, // square under the pointer
  lastPainted = '', // last square painted by the brush
  TPLA = null, // template being aimed { x, y }
  tplSel = 'circle', // template kind chosen
  HOLD = new Map(), // WEB-005: tokens being dragged by someone (57g-hold.js)
  INK = [], // WEB-008: shared pencil strokes (57h-ink.js)
  inkLive = null, // stroke being drawn
  FOGPV = false, // the GM looks at the map as the players see it (57d-fog.js)
  FOGC = null; // the fog mask, one pixel per square (57d-fog.js)

// area templates: kinds and colours (55-tools.js)
export const TPLK = {
    circle: ['Circle', 'Cercle'],
    sphere: ['Sphere', 'Sphère'],
    cone: ['Cone', 'Cône'],
    line: ['Line', 'Ligne'],
    cube: ['Cube', 'Cube'],
  },
  TPLC = { circle: '255,140,40', sphere: '170,90,220', cone: '230,70,60', line: '60,150,230', cube: '70,170,110' };

// the only way to give one of the names above a new value; uiSet({ tool: 'move', placing: null })
const KEYS = new Set([
  'tool',
  'placing',
  'selTok',
  'selMark',
  'meas',
  'drag',
  'painting',
  'hover',
  'lastPainted',
  'TPLA',
  'tplSel',
  'HOLD',
  'INK',
  'inkLive',
  'FOGPV',
  'FOGC',
]);
export function uiSet(p) {
  for (const k of Object.keys(p)) {
    if (!KEYS.has(k)) throw new Error('uiSet: unknown name ' + k);
    const v = p[k];
    if (k === 'tool') tool = v;
    else if (k === 'placing') placing = v;
    else if (k === 'selTok') selTok = v;
    else if (k === 'selMark') selMark = v;
    else if (k === 'meas') meas = v;
    else if (k === 'drag') drag = v;
    else if (k === 'painting') painting = v;
    else if (k === 'hover') hover = v;
    else if (k === 'lastPainted') lastPainted = v;
    else if (k === 'TPLA') TPLA = v;
    else if (k === 'tplSel') tplSel = v;
    else if (k === 'HOLD') HOLD = v;
    else if (k === 'INK') INK = v;
    else if (k === 'inkLive') inkLive = v;
    else if (k === 'FOGPV') FOGPV = v;
    else FOGC = v;
  }
}
