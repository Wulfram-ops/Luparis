// ---- Universal VTT (.uvtt, .dd2vtt, .df2vtt: one format under three names), to exchange a battle map with Dungeondraft,
// DungeonFog, Foundry, Roll20… (WEB-029, docs/etude-grimoire-uvtt.md §4 and §7.4). ES module, pure functions.
// It is a way in and a way out, never how Luparis keeps a map: the format has no secret door, lock, height or state.
import { geoClean, geoEmpty } from './geometry.js';

const num = (v, d = NaN) => {
    const n = typeof v === 'string' && v.trim() ? +v : v;
    return typeof n === 'number' && Number.isFinite(n) ? n : d;
  },
  isObj = v => !!v && typeof v === 'object' && !Array.isArray(v),
  list = v => (Array.isArray(v) ? v : []),
  // field names change case from one program to another
  low = v =>
    Array.isArray(v)
      ? v.map(low)
      : isObj(v)
        ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k.toLowerCase(), low(w)]))
        : v;
const KNOWN = [
  'format',
  'resolution',
  'line_of_sight',
  'objects_line_of_sight',
  'portals',
  'lights',
  'environment',
  'image',
];
// colours are written alpha first (AARRGGBB); some files leave the alpha out
function argb(c) {
  const m = /^#?(?:[0-9a-f]{2})?([0-9a-f]{6})$/i.exec(typeof c === 'string' ? c.trim() : '');
  return m ? '#' + m[1].toLowerCase() : null;
}
// the kind of picture is not written: its first bytes tell it
function picture(s) {
  if (typeof s !== 'string') return null;
  const d = s.replace(/^\s*data:[^,]{0,80},/i, '').replace(/\s+/g, ''),
    mime = d.startsWith('iVBORw0KGgo')
      ? 'image/png'
      : d.startsWith('UklGR')
        ? 'image/webp'
        : d.startsWith('/9j/')
          ? 'image/jpeg'
          : null;
  return mime && !/[^A-Za-z0-9+/=]/.test(d) ? { mime, d } : null;
}
// reads the text of a file. null: not a Universal VTT. Otherwise
//   { cols, rows, ppg, at: [x, y], size: [w, h], pic: { mime, d } | null, geo, skipped, objects, baked }
// at and size: where the picture lies on the board, in squares (its grid may start inside a square).
// objects: 'sight' (furniture and pillars stop sight) or 'pass' (they only stand in the way): programs disagree.
export function uvttRead(text, { objects = 'sight' } = {}) {
  let raw;
  try {
    raw = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch (e) {
    return null;
  }
  if (!isObj(raw)) return null;
  const f = low(raw),
    res = isObj(f.resolution) ? f.resolution : {},
    size = isObj(res.map_size) ? [num(res.map_size.x), num(res.map_size.y)] : [],
    ppg = num(res.pixels_per_grid);
  if (!(size[0] > 0 && size[1] > 0 && size[0] <= 512 && size[1] <= 512 && ppg > 0)) return null;
  // points are counted from the same zero as map_origin: whole squares go, the rest is the picture's own offset
  const o = isObj(res.map_origin) ? [num(res.map_origin.x, 0), num(res.map_origin.y, 0)] : [0, 0],
    zero = o.map(v => Math.floor(v + 1e-6)),
    at = o.map((v, i) => Math.max(0, v - zero[i])),
    pt = p => (isObj(p) ? [num(p.x) - zero[0], num(p.y) - zero[1]] : [NaN, NaN]),
    good = p => p.every(Number.isFinite),
    g = geoEmpty(),
    env = isObj(f.environment) ? f.environment : {},
    baked = env.baked_lighting === true || env.baked_lighting === 'true';
  let read = 0;
  for (const [src, k] of [
    [f.line_of_sight, 'wall'],
    [f.objects_line_of_sight, 'object'],
  ])
    for (const l of list(src)) {
      read++;
      const sight = k === 'wall' || objects === 'sight' ? 1 : 0,
        p = list(l).map(pt);
      if (p.every(good)) g.lines.push({ k, p, sight, light: sight, move: 1, src: 'uvtt' });
    }
  for (const p of list(f.portals)) {
    read++;
    if (!isObj(p)) continue;
    let [a, b] = list(p.bounds).map(pt);
    if (!a || !b || !good(a) || !good(b)) {
      // no bounds: one square wide, around its position
      const c = pt(p.position),
        r = num(p.rotation, 0);
      a = [c[0] - Math.cos(r) / 2, c[1] - Math.sin(r) / 2];
      b = [c[0] + Math.cos(r) / 2, c[1] + Math.sin(r) / 2];
    }
    // `closed` does not mean shut: it tells a door (true) from a window (false)
    g.doors.push({ k: p.closed === false || p.closed === 'false' ? 'window' : 'door', a, b, st: 'shut' });
  }
  for (const l of list(f.lights)) {
    read++;
    if (!isObj(l)) continue;
    const [x, y] = pt(l.position),
      r = num(l.range);
    g.lights.push({
      x,
      y,
      r,
      core: r / 2,
      c: argb(l.color) || '#ffffff',
      i: num(l.intensity, 1),
      shadow: l.shadows !== false,
      on: !baked, // already painted in the picture: lighting it again would burn it
      fx: 'none',
    });
  }
  const amb = argb(env.ambient_light);
  if (amb || baked) {
    // Luparis keeps the tint and how bright it is apart
    const v = [1, 3, 5].map(i => parseInt((amb || '#ffffff').slice(i, i + 2), 16)),
      top = Math.max(...v);
    g.amb = {
      l: top / 255,
      c: top ? '#' + v.map(c => hex((c * 255) / top)).join('') : '#ffffff',
      baked,
    };
  }
  const ext = Object.fromEntries(Object.entries(raw).filter(([k]) => !KNOWN.includes(k.toLowerCase())));
  if (Object.keys(ext).length) g.ext = { uvtt: ext };
  const geo = geoClean(g);
  return {
    cols: Math.ceil(at[0] + size[0] - 0.01),
    rows: Math.ceil(at[1] + size[1] - 0.01),
    ppg,
    at,
    size,
    pic: picture(f.image),
    geo,
    skipped: read - (geo ? geo.lines.length + geo.doors.length + geo.lights.length : 0),
    objects: list(f.objects_line_of_sight).length,
    baked,
  };
}
function hex(v) {
  return Math.max(0, Math.min(255, Math.round(v)))
    .toString(16)
    .padStart(2, '0');
}
// writes a map: { cols, rows, ppg, pic (base64 of a PNG or WebP cut on whole squares), geo (geoAll) }.
// { file, lost }: the object to save as JSON, and what the format cannot say, counted by kind, to tell the GM.
// A secret door leaves as a plain wall unless secrets is 'door': the file may end up in the players' hands.
export function uvttWrite({ cols, rows, ppg, pic, geo }, { secrets = 'wall' } = {}) {
  const P = ([x, y]) => ({ x, y }),
    lost = {},
    lose = k => (lost[k] = (lost[k] || 0) + 1),
    walls = [],
    objects = [],
    portals = [],
    lights = [];
  for (const l of geo.lines) {
    if (l.side && l.src !== 'map') lose('side');
    if (l.sight === 'half') lose('half');
    (l.sight === 1 && l.k !== 'object' && l.k !== 'veg' ? walls : objects).push(l.p.map(P));
  }
  for (const d of geo.doors) {
    if (d.secret && secrets === 'wall') {
      lose('secret');
      walls.push([P(d.a), P(d.b)]);
      continue;
    }
    if (d.st === 'broken') {
      lose('broken');
      continue;
    }
    if (d.st !== 'shut') lose(d.st);
    portals.push({
      position: P([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]),
      bounds: [P(d.a), P(d.b)],
      rotation: Math.atan2(d.b[1] - d.a[1], d.b[0] - d.a[0]),
      closed: d.k === 'door' || d.k === 'curtain',
      freestanding: false,
    });
  }
  for (const l of geo.lights) {
    // with the light painted in the picture, the lights are kept: the file says so (baked_lighting)
    if (!l.on && !geo.amb.baked) {
      lose('dark');
      continue;
    }
    lights.push({
      position: P([l.x, l.y]),
      range: l.r,
      intensity: l.i,
      color: 'ff' + l.c.slice(1),
      shadows: !!l.shadow,
    });
  }
  const tint = [1, 3, 5].map(i => hex(parseInt(geo.amb.c.slice(i, i + 2), 16) * geo.amb.l)).join('');
  return {
    file: {
      ...((geo.ext && geo.ext.uvtt) || {}),
      format: 0.3,
      resolution: { map_origin: { x: 0, y: 0 }, map_size: { x: cols, y: rows }, pixels_per_grid: ppg },
      line_of_sight: walls,
      objects_line_of_sight: objects,
      portals,
      environment: { baked_lighting: !!geo.amb.baked, ambient_light: 'ff' + tint },
      lights,
      image: pic,
    },
    lost,
  };
}
