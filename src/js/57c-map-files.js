// ---- WEB-018 I: one saved map as one file (state, thumbnail and imported picture), to keep in a Drive and open on any computer.
// File: { format: 'luparis-carte', v: 1, n, d, st, th, pic: { n, d } | null }. The import checks everything before writing,
// always makes a new map and a new picture id, and leaves the open map alone.
const MEMF_MAX = 12e6;
let memMsgT = 0;
function memMsg(txt) {
  for (const id of ['mem_msg', 'save_msg']) {
    const e = $(id);
    if (e) e.textContent = txt;
  }
  clearTimeout(memMsgT);
  memMsgT = setTimeout(() => {
    for (const id of ['mem_msg', 'save_msg']) {
      const e = $(id);
      if (e) e.textContent = '';
    }
  }, 5000);
}
function memSlug(n) {
  const s = String(n || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return s || 'carte';
}
async function memExport(id) {
  const m = memList().find(x => x.id === id);
  if (!m) return;
  let pic = null;
  if (m.st && m.st.img) {
    const d = await mimgBytes(m.st.img.id);
    if (!d) {
      memMsg(
        L2(
          'The picture of this map is missing from this browser.',
          "L'image de cette carte manque dans ce navigateur.",
        ),
      );
      return;
    }
    pic = { n: m.st.img.n || '', d };
  }
  // the pictures of the objects dropped on the map (57l-props.js); an object whose picture is missing stays out
  const pics = {};
  for (const p of propsValid(m.st && m.st.props)) if (!pics[p.id]) pics[p.id] = (await mimgBytes(p.id)) || '';
  const o = { format: 'luparis-carte', v: 1, n: m.n, d: m.d, st: m.st, th: m.th || '', pic, pics },
    b = new Blob([JSON.stringify(o)], { type: 'application/json' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = memSlug(m.n) + '.luparis-carte.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
  memMsg(L2('File downloaded: keep it in your Drive.', 'Fichier téléchargé : range-le dans ton Drive.'));
}
// pure: the cleaned map, or null when the file is refused
function memFileCheck(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (o.format !== 'luparis-carte' || o.v !== 1 || !stateOk(o.st)) return null;
  const st = mapClean(o.st);
  if (st.img) {
    const img = mimgValid(st.img);
    if (!img || !o.pic || typeof o.pic !== 'object' || !imgOk(o.pic.d)) return null;
    st.img = img;
  } else {
    if (o.pic) return null;
    st.img = null;
  }
  st.geo = geoClean(st.geo);
  const pics = {},
    from = o.pics && typeof o.pics === 'object' ? o.pics : {};
  st.props = propsValid(st.props).filter(p => Object.hasOwn(from, p.id) && imgOk(from[p.id]));
  for (const p of st.props) pics[p.id] = from[p.id];
  const th = typeof o.th === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(o.th) ? o.th : '';
  return {
    n:
      String(o.n || '')
        .trim()
        .slice(0, 80) || L2('Battle map', 'Battlemap'),
    st,
    th,
    pic: st.img ? { n: typeof o.pic.n === 'string' ? o.pic.n.slice(0, 80) : '', d: o.pic.d } : null,
    pics,
  };
}
async function memImport(file) {
  const no = () => memMsg(L2('This file is not a Luparis map.', "Ce fichier n'est pas une carte Luparis."));
  if (!file || MP.role === 'player' || MP.role === 'spec') return;
  // a JPEG, PNG or Universal VTT file picked here is a battle map: it goes through the import dialog (squares to count)
  if (typeof bmiIsPic === 'function' && (bmiIsPic(file) || bmiIsVtt(file))) return bmiOpen(true, file);
  if (file.size > MEMF_MAX) return no();
  let o = null;
  try {
    o = memFileCheck(JSON.parse(await file.text()));
  } catch (e) {
    o = null;
  }
  if (!o) return no();
  const st = o.st;
  if (o.pic) {
    const pid = tid();
    const ok = await imgTx('readwrite', s => s.put({ id: pid, k: 'bmap', n: o.pic.n, d: o.pic.d, t: Date.now() }));
    if (!ok) {
      memMsg(
        L2(
          'The browser refused to store the picture (storage full or private browsing).',
          "Le navigateur a refusé d'enregistrer l'image (stockage plein ou navigation privée).",
        ),
      );
      return;
    }
    MIMGD[pid] = o.pic.d;
    st.img = { ...st.img, id: pid };
  }
  const ids = {};
  for (const [k, d] of Object.entries(o.pics || {})) {
    const pid = tid();
    if (!(await imgTx('readwrite', s => s.put({ id: pid, k: 'bmap', n: '', d, t: Date.now() })))) return;
    MIMGD[pid] = d;
    ids[k] = pid;
  }
  st.props = st.props.map(p => ({ ...p, id: ids[p.id] }));
  const l = memList();
  l.unshift({ id: 'm' + Date.now().toString(36), n: o.n, d: new Date().toISOString(), st, th: o.th });
  if (!memSave(l)) return;
  renderMem();
  memMsg(L2('Map “' + o.n + '” added to My maps.', 'Carte « ' + o.n + ' » ajoutée à Mes cartes.'));
}
$('mem_file').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  memImport(f);
});
for (const b of document.querySelectorAll('[data-mem-import]'))
  b.addEventListener('click', () => $('mem_file').click());
