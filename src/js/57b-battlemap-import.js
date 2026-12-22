// ---- WEB-018 (part): import a ready-made battle map picture, and place the whole party in one click.
// The map state only carries { id, c, r, g }: picture id, cells across, cells down, grid shown; and, when the picture
// does not start or end on a square (WEB-029), ox, oy (where its corner lies, in squares) and w, h (its size in squares).
// The picture itself stays in this browser's IndexedDB ('luparis-images', record k: 'bmap', never in
// localStorage: a few pictures would fill it) and goes to players in a 'bmap' message, once per connection.
var MIMGD = {}, // id -> data URL, in memory
  MIMGI = {}, // id -> decoded <img>
  MIMGQ = {}, // id -> when a player last asked the GM for that picture
  MIMG_ASK = 3000,
  MIMGC = { k: '', c: null };
function mimgValid(m) {
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !/^[a-z0-9]{2,20}$/i.test(m.id)) return null;
  const c = Math.round(+m.c),
    r = Math.round(+m.r);
  if (!(c >= 1 && c <= 128 && r >= 1 && r <= 128)) return null;
  const o = { id: m.id, c, r, g: m.g ? 1 : 0, n: typeof m.n === 'string' ? m.n.slice(0, 80) : '' },
    [ox, oy, w, h] = [m.ox || 0, m.oy || 0, m.w || c, m.h || r].map(Number);
  if (
    ox >= 0 &&
    oy >= 0 &&
    ox < 1 &&
    oy < 1 &&
    w > 0 &&
    h > 0 &&
    w <= 129 &&
    h <= 129 &&
    (ox || oy || w !== c || h !== r)
  )
    Object.assign(o, { ox, oy, w, h });
  return o;
}
async function mimgBytes(id) {
  if (MIMGD[id]) return MIMGD[id];
  const r = typeof imgTx === 'function' ? await imgTx('readonly', s => s.get(id)) : null;
  if (r && r.d && imgOk(r.d)) MIMGD[id] = r.d;
  return MIMGD[id] || null;
}
// the decoded picture, or null while it loads (a redraw follows)
function mimgPicture(id) {
  if (MIMGI[id]) return MIMGI[id].complete && MIMGI[id].naturalWidth ? MIMGI[id] : null;
  const im = new Image();
  MIMGI[id] = im;
  im.onload = () => {
    MIMGC.k = '';
    if (typeof draw === 'function') draw();
  };
  im.onerror = () => delete MIMGI[id];
  mimgBytes(id).then(d => {
    if (d) im.src = d;
    else {
      delete MIMGI[id];
      mimgAsk(id);
    }
  });
  return null;
}
// a player or spectator who still has the map but not its picture a moment later asks the GM again
// (a lost message, a reload): the GM sends the picture first, so this is only a fallback
function mimgAsk(id) {
  if (!MP.role || MP.role === 'host' || Date.now() - (MIMGQ[id] || 0) < MIMG_ASK) return;
  MIMGQ[id] = Date.now();
  setTimeout(() => {
    const want = (MIMG && MIMG.id === id) || PROPS.some(p => p.id === id); // the scene's picture or an object's (57l)
    if (want && !MIMGD[id] && MP.role && MP.role !== 'host') mpSend({ type: 'bmapq', id });
  }, MIMG_ASK);
}
// the picture laid on the N×N board in the current viewing angle, like the watercolour canvas
function mimgCanvas() {
  WC.stale = false;
  const m = MIMG,
    im = mimgPicture(m.id),
    k = [m.id, m.c, m.r, m.g, m.ox, m.oy, m.w, m.h, N, rot, im ? 1 : 0].join(':');
  if (MIMGC.k === k && MIMGC.c) return MIMGC.c;
  const s = Math.max(8, Math.min(96, im ? Math.round(im.naturalWidth / (m.w || m.c)) : 16, Math.floor(4096 / N))),
    cv2 = MIMGC.c && MIMGC.c.width === N * s ? MIMGC.c : document.createElement('canvas');
  cv2.width = cv2.height = N * s;
  const g = cv2.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#2b2520';
  g.fillRect(0, 0, N * s, N * s);
  // view(x, y) turns the board a quarter clockwise per step of rot
  const T = [
    [0, 0],
    [N * s, 0],
    [N * s, N * s],
    [0, N * s],
  ][rot];
  g.setTransform(1, 0, 0, 1, T[0], T[1]);
  g.rotate((rot * Math.PI) / 2);
  if (im) g.drawImage(im, (m.ox || 0) * s, (m.oy || 0) * s, (m.w || m.c) * s, (m.h || m.r) * s);
  else {
    g.fillStyle = '#4a4038';
    g.fillRect(0, 0, m.c * s, m.r * s);
  }
  if (m.g) {
    g.strokeStyle = 'rgba(20,14,8,.35)';
    g.lineWidth = Math.max(1, s / 40);
    g.beginPath();
    for (let x = 0; x <= m.c; x++) {
      g.moveTo(x * s, 0);
      g.lineTo(x * s, m.r * s);
    }
    for (let y = 0; y <= m.r; y++) {
      g.moveTo(0, y * s);
      g.lineTo(m.c * s, y * s);
    }
    g.stroke();
  }
  MIMGC.k = k;
  MIMGC.c = cv2;
  WC.fresh = true;
  WC.stale = false;
  return cv2;
}
// host: the picture goes once to each connection, before the state that names it
wrap('mpSendRev', (next, o, conn) => {
  const m = o && o.type === 'state' && o.map && o.map.img;
  if (m && conn && conn.bmap !== m.id) {
    conn.bmap = m.id;
    mimgBytes(m.id).then(d => {
      if (d) mpSend({ type: 'bmap', id: m.id, d }, conn);
      else conn.bmap = null;
    });
  }
  return next(o, conn);
});
// host: the picture asked for, only if it is the one of the scene the players see
wrap('mpHostMsg', (next, m, conn) => {
  if (m && m.type === 'bmapq') {
    const img = mpScene().img;
    if (!conn || !conn.prole || !img || m.id !== img.id || Date.now() - (conn.bmapq || 0) < 2000) return;
    conn.bmapq = Date.now();
    conn.bmap = img.id;
    mimgBytes(img.id).then(d => d && mpSend({ type: 'bmap', id: img.id, d }, conn));
    return;
  }
  return next(m, conn);
});
wrap('mpClientMsg', (next, m) => {
  if (m && m.type === 'bmap') {
    if (typeof m.id === 'string' && /^[a-z0-9]{2,20}$/i.test(m.id) && imgOk(m.d)) {
      MIMGD[m.id] = m.d;
      delete MIMGI[m.id];
      MIMGC.k = '';
      draw();
    }
    return;
  }
  return next(m);
});

// ---- the import dialog (GM, edit mode)
var BMI = null; // { d, im, w, h, n, orig, vtt } the picture being calibrated; vtt: what uvttRead found in the file
function bmiLabels() {
  const s = (id, en, fr) => {
    const e = $(id);
    if (e) e.textContent = L2(en, fr);
  };
  s('bmi_title', 'Import a battle map', 'Importer une battlemap');
  s('bmi_close', 'Close', 'Fermer');
  s(
    'bmi_file_l',
    'Picture (JPEG, PNG) or Universal VTT file (.uvtt, .dd2vtt, .df2vtt), or drop it here',
    'Image (JPEG, PNG) ou fichier Universal VTT (.uvtt, .dd2vtt, .df2vtt), ou dépose-le ici',
  );
  s('bmi_obj_l', 'Furniture and pillars of the file', 'Meubles et piliers du fichier');
  s('bmi_obj_1', 'block the sight', 'bloquent la vue');
  s('bmi_obj_0', 'let one see over them', 'laissent voir');
  s('bmi_cols_l', 'Squares across', 'Cases en largeur');
  s('bmi_grid_l', 'Draw the grid', 'Afficher la grille');
  s(
    'bmi_keep_l',
    'Also keep it in “Saved maps” (World tab)',
    'La garder aussi dans « Cartes enregistrées » (onglet Monde)',
  );
  s(
    'bmi_apply',
    BMI_LIST ? 'Add to My maps' : 'Use this map',
    BMI_LIST ? 'Ajouter à Mes cartes' : 'Utiliser cette carte',
  );
  for (const b of document.querySelectorAll('[data-bmi-list]'))
    b.textContent = L2('Import a picture or a VTT file', 'Importer une image ou un fichier VTT');
  s('bmi_remove', 'Remove the imported picture', "Retirer l'image importée");
  s(
    'bmi_help',
    BMI_LIST
      ? 'Count the squares drawn across the picture: the grid below must fall on them. The map joins My maps; the open map does not change. Full backups include the pictures.'
      : 'Count the squares drawn across the picture: the grid below must fall on them. Tokens, zones and doors work as on any map; Undo brings back the previous map. Full backups include the pictures.',
    BMI_LIST
      ? "Compte les cases dessinées sur la largeur de l'image : la grille de l'aperçu doit tomber dessus. La carte rejoint Mes cartes ; la carte ouverte ne change pas. Les sauvegardes complètes contiennent les images."
      : "Compte les cases dessinées sur la largeur de l'image : la grille de l'aperçu doit tomber dessus. Pions, zones et portes marchent comme sur toute carte ; Annuler remet la carte précédente. Les sauvegardes complètes contiennent les images.",
  );
  if (BMI && BMI.vtt) bmiVttHelp();
  s('party_place', 'Place the party', 'Placer le groupe');
  s('map_import_open', 'Import a battle map', 'Importer une battlemap');
}
// the squares to cover: counted by the GM, or written in a Universal VTT file
function bmiCols() {
  return BMI && BMI.vtt ? BMI.vtt.cols : Math.max(1, Math.min(128, Math.round(+$('bmi_cols').value || 0)));
}
function bmiRows() {
  if (BMI && BMI.vtt) return BMI.vtt.rows;
  const c = bmiCols();
  return BMI ? Math.max(1, Math.min(128, Math.round((c * BMI.h) / BMI.w))) : 0;
}
function bmiPreview() {
  const cv2 = $('bmi_canvas'),
    g = cv2.getContext('2d');
  g.clearRect(0, 0, cv2.width, cv2.height);
  if (!BMI || !BMI.im) return;
  const c = bmiCols(),
    r = bmiRows(),
    v = BMI.vtt,
    [ox, oy] = v ? v.at : [0, 0],
    [sw, sh] = v ? v.size : [c, (c * BMI.h) / BMI.w],
    // pixels of the preview per square
    k = Math.min(cv2.width / Math.max(sw, v ? c : 0), cv2.height / Math.max(sh, v ? r : 0));
  g.drawImage(BMI.im, ox * k, oy * k, sw * k, sh * k);
  g.strokeStyle = v ? 'rgba(20,14,8,.22)' : 'rgba(192,40,40,.85)'; // faint under the walls of a Universal VTT file
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= c; x++) {
    g.moveTo(x * k, 0);
    g.lineTo(x * k, r * k);
  }
  for (let y = 0; y <= r; y++) {
    g.moveTo(0, y * k);
    g.lineTo(c * k, y * k);
  }
  g.stroke();
  if (v) return bmiVttPreview(g, k);
  const n = Math.max(c, r);
  $('bmi_status').textContent =
    Math.max(c, r) > 128
      ? L2('At most 128 squares on a side.', 'Au plus 128 cases de côté.')
      : L2(`${c} × ${r} squares, on a ${n} × ${n} board.`, `${c} × ${r} cases, sur un plateau de ${n} × ${n}.`);
  $('bmi_apply').disabled = false;
}
// JPEG and PNG (Fred, 9 December), WebP and GIF too. Some systems give no type, or an old one
// (image/jpg, image/pjpeg, image/x-png): the file name decides then.
function bmiIsPic(f) {
  if (!f) return false;
  if (/^image\/(png|x-png|jpeg|jpg|pjpeg|webp|gif)$/i.test(f.type || '')) return true;
  return (!f.type || f.type === 'application/octet-stream') && /\.(png|jpe?g|jfif|webp|gif)$/i.test(f.name || '');
}
// the stored picture: at most BMI_SIDE px on a side and BMI_MAX characters (it goes to every player in pieces);
// transparent parts of a PNG are laid on paper instead of turning black in the JPEG
const BMI_SIDE = 3072,
  BMI_MAX = 4e6;
async function bmiFit(f) {
  const bm = await createImageBitmap(f),
    W = bm.width,
    Hh = bm.height;
  let side = BMI_SIDE,
    d = '';
  for (;;) {
    const k = Math.min(1, side / Math.max(W, Hh)),
      c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W * k));
    c.height = Math.max(1, Math.round(Hh * k));
    const g = c.getContext('2d');
    g.fillStyle = '#f4efe4';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bm, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.75, 0.65]) {
      d = c.toDataURL('image/jpeg', q);
      if (d.length <= BMI_MAX) return { d, w0: W };
    }
    if (side <= 1024) return { d, w0: W };
    side = Math.round(side * 0.75);
  }
}
async function bmiFile(f) {
  if (BMI && BMI.vtt) $('bmi_cols').value = '';
  BMI = null;
  $('bmi_apply').disabled = true;
  bmiVttUi();
  if (bmiIsVtt(f)) return bmiVttFile(f);
  if (!bmiIsPic(f)) {
    $('bmi_status').textContent = L2(
      'Choose a JPEG or PNG picture, or a Universal VTT file.',
      'Choisis une image JPEG ou PNG, ou un fichier Universal VTT.',
    );
    return;
  }
  $('bmi_status').textContent = L2('Reading the picture…', "Lecture de l'image…");
  try {
    const { d, w0 } = await bmiFit(f),
      im = new Image();
    im.src = d;
    await im.decode();
    BMI = { d, im, w: im.naturalWidth, h: im.naturalHeight, orig: f, n: f.name.replace(/\.[^.]+$/, '').slice(0, 80) };
    // a common guess: squares of about 70 to 140 px in exported maps, counted on the picture as it was made
    if (!(+$('bmi_cols').value > 0)) $('bmi_cols').value = Math.max(4, Math.min(128, Math.round(w0 / 100)));
    bmiPreview();
  } catch (e) {
    $('bmi_status').textContent = L2('This picture could not be read.', 'Impossible de lire cette image.');
  }
}
// the picture as the map keeps it
function bmiImg(id, c, r) {
  const v = BMI.vtt,
    at = v ? { ox: v.at[0], oy: v.at[1], w: v.size[0], h: v.size[1] } : {};
  return mimgValid({ id, c, r, g: $('bmi_grid').checked ? 1 : 0, n: BMI.n, ...at });
}
// a small picture for the list of maps
function bmiThumb() {
  const t = document.createElement('canvas'),
    w = 240;
  t.width = w;
  t.height = Math.round((w * BMI.h) / BMI.w);
  t.getContext('2d').drawImage(BMI.im, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.7);
}
async function bmiApply() {
  if (!BMI || MP.role === 'player' || MP.role === 'spec') return;
  const c = bmiCols(),
    r = bmiRows();
  if (Math.max(c, r) > 128) return;
  if (BMI_LIST) return bmiToList(c, r);
  const id = tid();
  const okSave = await imgTx('readwrite', s => s.put({ id, k: 'bmap', n: BMI.n, d: BMI.d, t: Date.now() }));
  if (!okSave) {
    $('bmi_status').textContent = L2(
      'The browser refused to store the picture (storage full or private browsing).',
      "Le navigateur a refusé d'enregistrer l'image (stockage plein ou navigation privée).",
    );
    return;
  }
  MIMGD[id] = BMI.d;
  await origPut(id, BMI.orig);
  hist.push(mgSnapshot());
  if (hist.length > 60) hist.shift();
  // the board fits the picture exactly (other maps keep the sizes of the slider)
  const n = Math.max(c, r);
  if (n !== N) resizeTo(n);
  else {
    CAM.z = 1;
    CAM.px = 0;
    CAM.py = 0;
  }
  // a flat, open board: the picture shows the walls; the GM can still paint blocking cells
  mapSet({
    H: blank(N),
    F: blank(N),
    MARKS: [],
    OBJS: [],
    TPLS: [],
    GEO: BMI.vtt ? geoClean(BMI.vtt.geo) : null,
    ENV: {},
    tokens: tokens.filter(k => k.x < c && k.y < r),
    MIMG: bmiImg(id, c, r),
  });
  MIMGC.k = '';
  showSize();
  save();
  layout();
  draw();
  let kept = false;
  if ($('bmi_keep').checked) {
    const l = memList();
    l.unshift({
      id: 'm' + Date.now().toString(36),
      n: BMI.n || L2('Battle map', 'Battlemap'),
      d: new Date().toISOString(),
      st: memStateNow(),
      th: bmiThumb(),
    });
    kept = memSave(l);
    if (kept && typeof renderMem === 'function') renderMem();
  }
  $('bmi_dialog').close();
  $('save_msg').textContent = kept
    ? L2(
        'Battle map imported and kept in “Saved maps”. Undo is available.',
        'Battlemap importée et gardée dans « Cartes enregistrées ». Annuler est disponible.',
      )
    : L2('Battle map imported. Undo is available.', 'Battlemap importée. Annuler est disponible.');
}
// from My maps: the picture becomes a new saved map; the open map (maybe the players' scene) is not touched
var BMI_LIST = false;
async function bmiToList(c, r) {
  const id = tid();
  const okSave = await imgTx('readwrite', s => s.put({ id, k: 'bmap', n: BMI.n, d: BMI.d, t: Date.now() }));
  if (!okSave) {
    $('bmi_status').textContent = L2(
      'The browser refused to store the picture (storage full or private browsing).',
      "Le navigateur a refusé d'enregistrer l'image (stockage plein ou navigation privée).",
    );
    return;
  }
  MIMGD[id] = BMI.d;
  await origPut(id, BMI.orig);
  const n = Math.max(c, r),
    name = BMI.n || L2('Battle map', 'Battlemap'),
    st = {
      v: 2,
      grid: 'square',
      N: n,
      H: encG(blank(n), 1),
      F: encG(blank(n), 0),
      scene: '',
      tokens: [],
      rot: 0,
      bio,
      ini: { o: [], cur: 0, round: 0 },
      marks: [],
      env: {},
      objs: [],
      tpls: [],
      img: bmiImg(id, c, r),
      geo: BMI.vtt ? geoClean(BMI.vtt.geo) : null,
      fog: null,
    },
    l = memList();
  l.unshift({ id: 'm' + Date.now().toString(36), n: name, d: new Date().toISOString(), st, th: bmiThumb() });
  if (!memSave(l)) {
    $('bmi_status').textContent = L2(
      'The list of maps could not be saved.',
      "La liste des cartes n'a pas pu être enregistrée.",
    );
    return;
  }
  if (typeof renderMem === 'function') renderMem();
  BMI = null;
  $('bmi_dialog').close();
  memMsg(
    L2(
      `Map “${name}” added to My maps: open it from the list.`,
      `Carte « ${name} » ajoutée à Mes cartes : ouvre-la depuis la liste.`,
    ),
  );
}
function bmiRemove() {
  if (!MIMG || MP.role === 'player') return;
  hist.push(mgSnapshot());
  if (hist.length > 60) hist.shift();
  mapSet({ MIMG: null });
  MIMGC.k = '';
  save();
  draw();
  $('bmi_dialog').close();
}
// ---- place every hero of the table in one click: the connected players' characters,
// or, with nobody connected, the characters of the campaign of the open sheet
function partyChars() {
  if (MP.role === 'host') {
    const ids = new Set(MP.conns.filter(c => c.me && c.prole === 'player').map(c => c.me));
    if (ids.size) return CH.list.filter(c => ids.has(c.id));
  }
  const cur = CH.list.find(c => c.id === CH.active) || null,
    camp = cur ? cur.camp : '';
  return camp ? CH.list.filter(c => c.camp === camp) : cur ? [cur] : [];
}
function partyPlace() {
  if (MP.role === 'player') return;
  const list = partyChars().filter(ch => !tokens.some(k => k.cid === ch.id));
  const msg = $('save_msg');
  if (!list.length) {
    msg.textContent = partyChars().length
      ? L2('The whole party is already on the map.', 'Tout le groupe est déjà sur la carte.')
      : L2(
          'No party found: host a game with players, or open a character of the campaign.',
          "Aucun groupe trouvé : héberge une partie avec des joueurs, ou ouvre la fiche d'un personnage de la campagne.",
        );
    return;
  }
  // free walkable squares, nearest to the middle of the playable area first
  const w = MIMG ? MIMG.c : N,
    h = MIMG ? MIMG.r : N,
    cx = (w - 1) / 2,
    cy = (h - 1) / 2,
    free = [];
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      if (H[x][y] >= 0 && H[x][y] < 2 && F[x][y] !== 4 && tokAt({ x, y }) < 0)
        free.push([Math.hypot(x - cx, y - cy), x, y]);
  free.sort((a, b) => a[0] - b[0]);
  snap();
  let n = 0;
  for (const ch of list) {
    const f = free.shift();
    if (!f) break;
    if (placeAlly(ch, { x: f[1], y: f[2] })) n++;
  }
  save();
  draw();
  if (typeof renderTok === 'function') renderTok();
  if (typeof renderIni === 'function') renderIni();
  msg.textContent =
    n < list.length
      ? L2(
          `${n} of ${list.length} heroes placed: not enough free squares.`,
          `${n} héros sur ${list.length} placés : pas assez de cases libres.`,
        )
      : L2(`${n} hero(es) placed.`, `${n} héros placé(s).`);
}
// the dialog lives in the scene's section: it moves to the page so that it also shows from the World tab
document.body.append($('bmi_dialog'));
// list: from My maps (a new saved map) rather than onto the open map (edit mode)
function bmiOpen(list, file) {
  if (MP.role === 'player' || MP.role === 'spec' || TABLE_DISPLAY) return;
  BMI_LIST = !!list;
  if (BMI_LIST) BMI = null;
  bmiLabels();
  // style, not hidden: the dialog's own display rules win over [hidden]
  $('bmi_remove').style.display = BMI_LIST || !MIMG ? 'none' : '';
  $('bmi_keep').closest('label').style.display = BMI_LIST ? 'none' : '';
  bmiVttUi();
  if (!BMI) {
    $('bmi_apply').disabled = true;
    $('bmi_status').textContent = '';
    $('bmi_cols').value = '';
    $('bmi_canvas').getContext('2d').clearRect(0, 0, 420, 320);
  }
  if (!$('bmi_dialog').open) $('bmi_dialog').showModal();
  if (file) bmiFile(file);
}
$('map_import_open').onclick = () => {
  if (!document.body.classList.contains('mode-edit')) return;
  bmiOpen(false);
};
for (const b of document.querySelectorAll('[data-bmi-list]')) b.addEventListener('click', () => bmiOpen(true));
// a picture dropped on the import dialog, or on My maps
function bmiDrop(el, list) {
  el.addEventListener('dragover', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  el.addEventListener('drop', e => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    e.preventDefault();
    if (bmiIsPic(f) || bmiIsVtt(f)) bmiOpen(list === null ? BMI_LIST : list, f);
    else if (list && typeof memImport === 'function') memImport(f);
  });
}
bmiDrop($('bmi_dialog'), null);
bmiDrop($('mem_dialog'), true);
bmiDrop($('w_memcard'), true);
$('bmi_file').onchange = e => bmiFile(e.target.files && e.target.files[0]);
$('bmi_cols').oninput = bmiPreview;
$('bmi_apply').onclick = bmiApply;
$('bmi_remove').onclick = bmiRemove;
$('party_place').onclick = partyPlace;
document.addEventListener('play-labels', bmiLabels);
bmiLabels();
