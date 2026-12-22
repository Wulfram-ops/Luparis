// ---- WEB-029 B: battle maps to and from other programs (Universal VTT). Reading and writing the format is in the pure
// module modules/uvtt.js; here are the import dialog's part for such a file (57b-battlemap-import.js opens it), the
// picture as it came, and the export dialog. Export: a saved map (« VTT » in My maps) or the open one (Edit mode).

// ---- the picture as it was imported, byte for byte. Luparis shows and sends a lighter copy (bmiFit); the original stays
// in this browser only, in its own database (the images database is read whole at start, and goes in full backups).
// Same id as the copy, and removed with it (memDropPic). A browser that refuses it only loses the original.
const ORIG_MAX = 100e6;
let origOpen = null;
async function origTx(mode, f) {
  try {
    origOpen ||= new Promise((ok, no) => {
      const r = indexedDB.open('luparis-originals', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('o', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result);
      r.onerror = r.onblocked = () => no(r.error);
    });
    const d = await origOpen;
    return await new Promise(ok => {
      const tx = d.transaction('o', mode),
        q = f(tx.objectStore('o'));
      tx.oncomplete = () => ok(q.result === undefined ? null : q.result);
      tx.onerror = tx.onabort = () => ok(null);
    });
  } catch (e) {
    origOpen = null;
    return null;
  }
}
async function origPut(id, b) {
  if (!b || b.size > ORIG_MAX) return;
  await origTx('readwrite', s => s.put({ id, b, t: Date.now() }));
}
async function origGet(id) {
  const r = await origTx('readonly', s => s.get(id));
  return r && r.b instanceof Blob ? r.b : null;
}

// ---- import
const VTT_MAX = 200e6; // a file: a third more than the picture it holds
function bmiIsVtt(f) {
  return !!f && /\.(uvtt|dd2vtt|df2vtt)$/i.test(f.name || '');
}
function b64Blob(d, type) {
  const s = atob(d),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Blob([u], { type });
}
async function bmiVttFile(f) {
  const say = (en, fr) => ($('bmi_status').textContent = L2(en, fr));
  if (f.size > VTT_MAX)
    return say('This file is too big (over 200 MB).', 'Ce fichier est trop lourd (plus de 200 Mo).');
  say('Reading the file…', 'Lecture du fichier…');
  const v = uvttRead(await f.text());
  if (!v) return say('This file is not a Universal VTT map.', "Ce fichier n'est pas une carte Universal VTT.");
  if (!v.pic) return say('This file holds no picture.', 'Ce fichier ne contient pas d’image.');
  if (Math.max(v.cols, v.rows) > 128)
    return say(
      `${v.cols} × ${v.rows} squares: at most 128 on a side.`,
      `${v.cols} × ${v.rows} cases : au plus 128 de côté.`,
    );
  try {
    const orig = b64Blob(v.pic.d, v.pic.mime),
      { d } = await bmiFit(orig),
      im = new Image();
    im.src = d;
    await im.decode();
    v.pic = null; // kept once, as the original
    BMI = {
      d,
      im,
      w: im.naturalWidth,
      h: im.naturalHeight,
      n: f.name.replace(/\.[^.]+$/, '').slice(0, 80),
      orig,
      vtt: v,
    };
    $('bmi_cols').value = v.cols;
    // these programs draw their grid themselves: the picture has none
    $('bmi_grid').checked = true;
    bmiVttUi();
    bmiVttObj();
    bmiPreview();
  } catch (e) {
    say('The picture of this file could not be read.', "L'image de ce fichier est illisible.");
  }
}
// the controls that depend on the kind of file
function bmiVttUi() {
  const v = BMI && BMI.vtt;
  $('bmi_cols').disabled = !!v;
  $('bmi_obj_row').style.display = v && v.objects ? '' : 'none';
  bmiLabels();
}
function bmiVttHelp() {
  if (!(BMI && BMI.vtt)) return;
  $('bmi_help').textContent = L2(
    'The squares come from the file. In red the walls, in gold the doors, in blue the windows and furniture, in orange the lights. You alone have them; they stop no move. The original picture stays in this browser.',
    "Les cases viennent du fichier. En rouge les murs, en doré les portes, en bleu les fenêtres et les meubles, en orange les lumières. Toi seul les as ; elles n'empêchent aucun déplacement. L'image d'origine reste dans ce navigateur.",
  );
}
// programs disagree on what furniture does to the sight: the GM says
function bmiVttObj() {
  const g = BMI && BMI.vtt && BMI.vtt.geo,
    on = +$('bmi_obj').value;
  if (g) for (const l of g.lines) if (l.k === 'object') l.sight = l.light = on;
}
$('bmi_obj').onchange = bmiVttObj;
function bmiVttPreview(g, k) {
  const v = BMI.vtt,
    o = v.geo || geoEmpty(),
    path = (p, c, w) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * k, y * k));
      g.stroke();
    };
  for (const l of o.lines) path(l.p, l.k === 'object' ? '#3f7fd0' : '#d02828', l.k === 'object' ? 1.5 : 2.5);
  for (const d of o.doors) path([d.a, d.b], d.k === 'window' ? '#3f7fd0' : '#e8b020', 4);
  g.fillStyle = '#f08020';
  for (const l of o.lights) {
    g.beginPath();
    g.arc(l.x * k, l.y * k, 3.5, 0, 7);
    g.fill();
  }
  const n = f => f.length,
    win = n(o.doors.filter(d => d.k === 'window')),
    obj = n(o.lines.filter(l => l.k === 'object')),
    count = [
      [n(o.lines) - obj, 'walls', 'murs'],
      [n(o.doors) - win, 'doors', 'portes'],
      [win, 'windows', 'fenêtres'],
      [obj, 'pieces of furniture or pillars', 'meubles ou piliers'],
      [n(o.lights), 'lights', 'lumières'],
    ]
      .filter(x => x[0])
      .map(([i, en, fr]) => i + ' ' + L2(en, fr))
      .join(', ');
  $('bmi_status').textContent = [
    L2(`${v.cols} × ${v.rows} squares.`, `${v.cols} × ${v.rows} cases.`),
    count ? count + '.' : L2('No wall, door or light in this file.', 'Ni mur, ni porte, ni lumière dans ce fichier.'),
    v.baked && n(o.lights)
      ? L2(
          'The light is already painted in the picture: the lights come in switched off.',
          "La lumière est déjà peinte dans l'image : les lumières arrivent éteintes.",
        )
      : '',
    v.skipped ? L2(`${v.skipped} unreadable items left out.`, `${v.skipped} éléments illisibles laissés de côté.`) : '',
  ]
    .filter(Boolean)
    .join(' ');
  $('bmi_apply').disabled = false;
}

// ---- export
let VTT = null; // { st, n } the map being exported
function vttOpenMem(id) {
  const m = memList().find(x => x.id === id);
  if (!m) return;
  // the map as it opens: its last changes are kept beside the saved copy (openMem)
  const o = CTX === 'mem:' + id ? memStateNow() : towns()['mem:' + id];
  vttOpen(o && o.v === 2 ? o : m.st, m.n);
}
function vttOpen(st, n) {
  if (MP.role === 'player' || MP.role === 'spec' || TABLE_DISPLAY) return;
  VTT = { st: JSON.parse(JSON.stringify(st)), n: n || L2('Battle map', 'Battlemap') };
  $('vtt_grid').checked = $('vtt_secret').checked = false;
  $('vtt_status').textContent = '';
  $('vtt_go').disabled = false;
  vttLabels();
  if (!$('vtt_dialog').open) $('vtt_dialog').showModal();
}
// what the players may not see stays out of the picture and of the file, but secret doors, which leave as walls
function vttGeo(st) {
  const objs = (st.objs || []).filter(o => o && OBJT[o.k] && (!o.hid || o.k === 'door')),
    m = {
      N: st.N,
      H: decG(st.H, 1),
      F: st.F ? decG(st.F, 0) : blank(st.N),
      objs,
      bio: st.bio,
      deco: st.img ? ['rock', 'rock', 'rock'] : (B[st.bio] || B.gen).deco,
      assets: ASSETS,
    },
    cols = st.img ? st.img.c : st.N,
    rows = st.img ? st.img.r : st.N,
    inside = ([x, y]) => x <= cols && y <= rows,
    g = geoAll(m, geoClean(st.geo));
  return {
    m,
    cols,
    rows,
    geo: {
      ...g,
      lines: g.lines.filter(l => l.p.some(inside)),
      doors: g.doors.filter(d => inside(d.a) && inside(d.b)),
      lights: g.lights.filter(l => inside([l.x, l.y])),
    },
  };
}
function vttLabels() {
  const s = (id, en, fr) => ($(id).textContent = L2(en, fr));
  s('map_export_open', 'Export (Universal VTT)', 'Exporter (Universal VTT)');
  s('vtt_title', 'Export to another virtual table', 'Exporter vers une autre table virtuelle');
  s('vtt_close', 'Close', 'Fermer');
  s('vtt_ext_l', 'Kind of file (same content)', 'Type de fichier (même contenu)');
  s('vtt_grid_l', 'Paint the grid in the picture', "Peindre la grille dans l'image");
  s(
    'vtt_secret_l',
    'Show secret doors as doors (a file for you alone)',
    'Montrer les portes secrètes comme des portes (fichier pour toi seul)',
  );
  s('vtt_go', 'Download', 'Télécharger');
  if (!VTT) return;
  const { st, n } = VTT,
    { geo, cols, rows } = vttGeo(st),
    { file, lost } = uvttWrite(
      { cols, rows, ppg: 1, pic: '', geo },
      { secrets: $('vtt_secret').checked ? 'door' : 'wall' },
    );
  $('vtt_what').textContent = L2(
    `“${n}”: ${cols} × ${rows} squares, ${file.line_of_sight.length} walls, ${file.objects_line_of_sight.length} obstacles, ${file.portals.length} doors and windows, ${file.lights.length} lights.`,
    `« ${n} » : ${cols} × ${rows} cases, ${file.line_of_sight.length} murs, ${file.objects_line_of_sight.length} obstacles, ${file.portals.length} portes et fenêtres, ${file.lights.length} lumières.`,
  );
  $('vtt_grid').closest('label').style.display = st.img ? 'none' : '';
  $('vtt_secret').closest('label').style.display = geo.doors.some(d => d.secret) ? '' : 'none';
  const len = l => (Array.isArray(l) ? l.length : 0),
    hid =
      len((st.objs || []).filter(o => o && o.hid && o.k !== 'door')) + len((st.props || []).filter(p => p && p.hid)),
    out = [
      [lost.secret, 'Secret doors: they leave as plain walls', 'Portes secrètes : elles partent comme de simples murs'],
      [
        (lost.open || 0) + (lost.locked || 0),
        'Open or locked doors: they leave as plain doors',
        'Portes ouvertes ou verrouillées : elles partent comme de simples portes',
      ],
      [lost.broken, 'Broken doors: left out', 'Portes brisées : non exportées'],
      [
        lost.half,
        'Obstacles that only hinder the sight: other programs may block it',
        "Obstacles qui gênent seulement la vue : d'autres logiciels peuvent la bloquer",
      ],
      [lost.side, 'One-way walls: they leave as plain walls', 'Murs à sens unique : ils partent comme de simples murs'],
      [lost.dark, 'Lights switched off: left out', 'Lumières éteintes : non exportées'],
      [len(st.tokens), 'Tokens: left out', 'Pions : non exportés'],
      [len(st.marks) + len(st.tpls), 'Markers and zones: left out', 'Repères et zones : non exportés'],
      [
        Object.keys(st.env || {}).length,
        'Squares with a hazard (fire, ice…): left out',
        'Cases à danger (feu, glace…) : non exportées',
      ],
      [hid, 'Objects hidden from the players: left out', 'Objets cachés aux joueurs : non exportés'],
      [st.fog ? 1 : 0, 'Fog of war: the whole map is in the file', 'Brouillard : toute la carte est dans le fichier'],
    ].filter(x => x[0]);
  $('vtt_lost').innerHTML = out.length
    ? `<b>${L2('What this format loses', 'Ce que ce format perd')}</b><ul>${out.map(([i, en, fr]) => `<li>${esc(L2(en, fr))} (${i})</li>`).join('')}</ul>${L2('The map in Luparis does not change.', 'La carte dans Luparis ne change pas.')}`
    : '';
}
function vttB64(blob) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] || '');
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });
}
// the picture of the file, cut on whole squares: { d (base64), ppg }
async function vttPicture(st, m, cols, rows, { grid, secret }) {
  const objs = m.objs.filter(o => !o.hid || secret),
    props = propsValid((st.props || []).filter(p => p && !p.hid)),
    c = document.createElement('canvas');
  let g, ppg;
  if (st.img) {
    const i = mimgValid(st.img),
      light = await mimgBytes(i.id),
      src = (await origGet(i.id)) || (light && b64Blob(light.split(',')[1], light.slice(5, light.indexOf(';'))));
    if (!src) throw new Error('picture');
    const bm = await createImageBitmap(src),
      w = i.w || i.c,
      h = i.h || i.r;
    ppg = bm.width / w;
    // nothing to add, whole squares, a kind of picture the format knows: the original leaves as it came
    if (
      !i.ox &&
      !i.oy &&
      Math.abs(w - cols) < 0.005 &&
      Math.abs(h - rows) < 0.005 &&
      Math.abs(ppg * h - bm.height) <= 1.5 &&
      !objs.length &&
      !props.length
    ) {
      const d = await vttB64(src);
      if (/^(iVBORw0KGgo|UklGR)/.test(d)) return { d, ppg: Math.round(ppg * 1000) / 1000 };
    }
    ppg = Math.max(16, Math.min(Math.round(ppg), Math.floor(8192 / Math.max(cols, rows))));
    c.width = cols * ppg;
    c.height = rows * ppg;
    g = c.getContext('2d');
    g.fillStyle = '#2b2520';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bm, (i.ox || 0) * ppg, (i.oy || 0) * ppg, w * ppg, h * ppg);
    for (const o of objs) wcStampAt(g, o, o.x * ppg, o.y * ppg, ppg);
  } else {
    // painted anew at a fixed size, whatever the zoom on screen
    ppg = Math.min(96, Math.floor(4096 / m.N));
    const H2 = m.H.map(r => r.slice()),
      F2 = m.F.map(r => r.slice());
    // a secret door is painted as the wall it hides in
    for (const o of m.objs) if (o.hid && !secret) ((H2[o.x][o.y] = 2), (F2[o.x][o.y] = 4));
    const D = H2.map(r => r.map(h => (h > 0 && m.deco ? m.deco[Math.min(h, m.deco.length) - 1] || 0 : 0))),
      p = wcBuild({ N: m.N, H: H2, F: F2, D, OBJS: objs, bio: m.bio, nogrid: !grid }, ppg);
    c.width = c.height = m.N * ppg;
    g = c.getContext('2d');
    g.drawImage(p, 0, 0, c.width, c.height);
  }
  for (const p of props) {
    const d = await mimgBytes(p.id);
    if (!d) continue;
    const im = new Image();
    im.src = d;
    await im.decode();
    g.save();
    g.translate(p.x * ppg, p.y * ppg);
    g.rotate((p.a * Math.PI) / 180);
    g.drawImage(im, (-p.w / 2) * ppg, (-p.h / 2) * ppg, p.w * ppg, p.h * ppg);
    g.restore();
  }
  // WebP, or PNG where the browser cannot write it: both belong to the format
  const b = await new Promise(ok => c.toBlob(ok, 'image/webp', 0.92));
  if (!b) throw new Error('canvas');
  return { d: await vttB64(b), ppg };
}
async function vttMake(st, o) {
  const { m, geo, cols, rows } = vttGeo(st),
    { d, ppg } = await vttPicture(st, m, cols, rows, o);
  return uvttWrite({ cols, rows, ppg, pic: d, geo }, { secrets: o.secret ? 'door' : 'wall' }).file;
}
$('vtt_secret').onchange = vttLabels;
$('vtt_go').onclick = async () => {
  if (!VTT) return;
  const { st, n } = VTT,
    ext = $('vtt_ext').value;
  $('vtt_go').disabled = true;
  $('vtt_status').textContent = L2('Preparing the file…', 'Préparation du fichier…');
  // painting a big map holds the page for a few seconds: let the message show first
  await new Promise(r => setTimeout(r, 50));
  try {
    const f = await vttMake(st, { grid: $('vtt_grid').checked, secret: $('vtt_secret').checked }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(f)], { type: 'application/octet-stream' }));
    a.download = memSlug(n) + '.' + ext;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 2000);
    $('vtt_status').textContent = L2('File downloaded.', 'Fichier téléchargé.');
  } catch (e) {
    $('vtt_status').textContent =
      e.message === 'picture'
        ? L2(
            'The picture of this map is missing from this browser.',
            "L'image de cette carte manque dans ce navigateur.",
          )
        : L2('The file could not be made.', "Le fichier n'a pas pu être créé.");
  }
  $('vtt_go').disabled = false;
};
document.body.append($('vtt_dialog'));
$('map_export_open').onclick = () => vttOpen(memStateNow(), CTXN || L2('Battle map', 'Battlemap'));
document.addEventListener('play-labels', vttLabels);
vttLabels();
