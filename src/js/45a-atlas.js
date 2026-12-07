// WEB-018: read a campaign's town map and its revealed points without leaving World.
// The database, not this UI, decides who can read each row and its image.
const ATLAS = { burg: null, camp: '', city: null, pins: [], pin: null, edit: '', msg: '', seq: 0 };
// Keep only identifiers during a visit to the tactical scene. Never retain old image or lore.
let atlasSceneReturn = null;
const atlasPanel = $('w_atlas');
const atlasOpts = () => (CLOUD.user && CLOUD.sb ? campMine().filter(c => !c.archived) : []);
const atlasGM = () =>
  CAMP.members.some(m => m.campaign_id === ATLAS.camp && m.user_id === CLOUD.user?.id && m.role === 'gm');
const atlasImage = s =>
  typeof s === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : '';

function atlasClose() {
  atlasSceneReturn = null;
  ATLAS.seq++;
  Object.assign(ATLAS, { burg: null, city: null, pins: [], pin: null, edit: '', msg: '' });
  atlasPanel.hidden = true;
  atlasPanel.replaceChildren();
  $('v-monde').classList.remove('atlas-open');
}
async function atlasOpen(burg, setup = false, restorePoint = null) {
  const camps = atlasOpts();
  if (!camps.length || !burg) return;
  const old = ATLAS.burg?.id;
  if (!camps.some(c => c.id === ATLAS.camp)) ATLAS.camp = camps[0].id;
  const { camp } = ATLAS,
    user = CLOUD.user,
    sb = CLOUD.sb,
    seq = ++ATLAS.seq;
  if (old !== burg.id || setup) {
    ATLAS.pin = null;
    ATLAS.edit = '';
  }
  let city,
    pins = [],
    point = null;
  try {
    const town = await sb
      .from('atlas_towns')
      .select('id,lore,revealed,image')
      .eq('campaign_id', camp)
      .eq('burg_id', String(burg.id))
      .maybeSingle();
    if (seq !== ATLAS.seq || CLOUD.user?.id !== user.id) return;
    if (town.error) throw town.error;
    city = town.data;
    if (city) {
      const places = await sb
        .from('atlas_points')
        .select('id,title,lore,revealed,x,y')
        .eq('campaign_id', camp)
        .eq('town_id', city.id);
      if (seq !== ATLAS.seq || CLOUD.user?.id !== user.id) return;
      if (places.error) throw places.error;
      pins = places.data || [];
      if (restorePoint && pins.some(p => p.id === restorePoint)) {
        const detail = await atlasLoadPoint(sb, camp, city.id, restorePoint);
        if (seq !== ATLAS.seq || CLOUD.user?.id !== user.id) return;
        point = detail?.data || null;
      }
    }
  } catch {
    // Don't retain earlier results after a denied or failed fresh read.
    city = null;
    pins = [];
    point = null;
    if (seq !== ATLAS.seq || CLOUD.user?.id !== user.id) return;
    if (!setup && !ATLAS.burg) return;
    ATLAS.msg = L2('The atlas is currently unavailable.', 'L’atlas est momentanément indisponible.');
  }
  if (!setup && !city) {
    if (ATLAS.burg) atlasClose();
    return;
  }
  ATLAS.burg = burg;
  ATLAS.city = city;
  ATLAS.pins = pins;
  ATLAS.pin = point;
  atlasRender();
}

function atlasLoadPoint(sb, camp, city, point) {
  return sb
    .from('atlas_points')
    .select('id,title,lore,revealed,x,y,image')
    .eq('campaign_id', camp)
    .eq('town_id', city)
    .eq('id', point)
    .maybeSingle();
}
const atlasB = (action, en, fr) => '<button type="button" data-atlas="' + action + '">' + L2(en, fr) + '</button>';
// Saved tactical maps are local to the GM. Never send their names or IDs with atlas rows.
const atlasSceneKey = 'luparis-atlas-local-scenes';
const atlasLinkId = () => JSON.stringify([CLOUD.user?.id, ATLAS.camp, ATLAS.pin?.id]);
const atlasCanPrepare = () =>
  !TABLE_DISPLAY && !!ATLAS.pin && !ATLAS.edit && atlasGM() && sceneMine() && MP.role !== 'spec';
function atlasSceneLinks() {
  const links = lsGet(atlasSceneKey, {});
  return links && typeof links === 'object' && !Array.isArray(links) ? links : {};
}
function atlasPrepareControls() {
  if (!atlasCanPrepare()) return '';
  const id = atlasSceneLinks()[atlasLinkId()],
    maps = memList(),
    found = maps.some(m => m.id === id);
  if (!maps.length && !id)
    return (
      '<p class="small">' +
      L2('Save a tactical map first to link it here.', 'Enregistre une carte tactique pour pouvoir la lier ici.') +
      '</p>'
    );
  const none =
    id && !found
      ? L2('Map unavailable on this device', 'Carte indisponible sur cet appareil')
      : L2('No linked map', 'Aucune carte liée');
  return (
    '<div class="row"><label>' +
    L2('Saved tactical map', 'Carte tactique enregistrée') +
    ' <select id="atlas_scene_map"><option value="">' +
    none +
    '</option>' +
    maps
      .map(m => '<option value="' + esc(m.id) + '"' + (m.id === id ? ' selected' : '') + '>' + esc(m.n) + '</option>')
      .join('') +
    '</select></label>' +
    atlasB('scene-link', 'Save the link', 'Enregistrer le lien') +
    (found ? atlasB('scene-prepare', 'Prepare this scene', 'Préparer cette scène') : '') +
    '</div><p class="small">' +
    L2(
      'This link stays in this browser. In a session, preparation does not move the players.',
      'Ce lien reste dans ce navigateur. En partie, la préparation ne déplace pas les joueurs.',
    ) +
    '</p>'
  );
}
function atlasPrepare(action) {
  if (!atlasCanPrepare()) return;
  const links = atlasSceneLinks(),
    key = atlasLinkId();
  if (action === 'scene-link') {
    const id = $('atlas_scene_map')?.value || '';
    if (id && !memList().some(m => m.id === id)) return;
    if (id) links[key] = id;
    else delete links[key];
    if (!lsSet(atlasSceneKey, links))
      return atlasSay(L2('Could not save this link.', 'Impossible d’enregistrer ce lien.'));
    atlasSay(id ? L2('Map linked.', 'Carte liée.') : L2('Link removed.', 'Lien retiré.'));
    atlasRender();
    return;
  }
  const id = links[key];
  if (!memList().some(m => m.id === id))
    return atlasSay(L2('This map is unavailable on this device.', 'Cette carte est indisponible sur cet appareil.'));
  // Preserve the currently shared scene (and don't replace a freeze already in place).
  if (MP.role === 'host' && !MP.backstage) mpBackstage(true);
  openMem(id);
}
function atlasRender() {
  if (!ATLAS.burg || !atlasOpts().some(c => c.id === ATLAS.camp)) return atlasClose();
  const { burg, city, pins, pin, edit } = ATLAS,
    gm = atlasGM();
  atlasPanel.hidden = false;
  $('v-monde').classList.add('atlas-open');
  const menu =
    atlasOpts().length > 1
      ? '<label>' +
        L2('Campaign', 'Campagne') +
        ' <select id="atlas_camp">' +
        atlasOpts()
          .map(
            c =>
              '<option value="' +
              esc(c.id) +
              '"' +
              (c.id === ATLAS.camp ? ' selected' : '') +
              '>' +
              esc(c.name) +
              '</option>',
          )
          .join('') +
        '</select></label>'
      : '';
  const src = atlasImage(city?.image);
  const marker = p =>
    '<button type="button" class="atlas-pin" style="left:' +
    100 * Math.min(1, Math.max(0, +p.x || 0)) +
    '%;top:' +
    100 * Math.min(1, Math.max(0, +p.y || 0)) +
    '%" data-atlas-pin="' +
    esc(p.id) +
    '" title="' +
    esc(p.title) +
    '" aria-label="' +
    esc(p.title) +
    '">◆</button>';
  const list = pins
    .map(
      p =>
        '<li><button type="button" data-atlas-pin="' +
        esc(p.id) +
        '">' +
        esc(p.title) +
        (gm && !p.revealed ? ' · ' + L2('hidden', 'caché') : '') +
        '</button></li>',
    )
    .join('');
  const pic = atlasImage(pin?.image);
  const point = pin
    ? '<article class="card"><h3>' +
      esc(pin.title) +
      '</h3>' +
      (pic ? '<img class="atlas-point-img" src="' + pic + '" alt="' + esc(pin.title) + '">' : '') +
      '<p>' +
      esc(pin.lore) +
      '</p>' +
      (gm
        ? '<div class="row">' +
          atlasB('edit-point', 'Edit place', 'Modifier le lieu') +
          (pin.revealed
            ? atlasB('point-hide', 'Hide place', 'Masquer le lieu')
            : atlasB('point-show', 'Reveal place', 'Révéler le lieu')) +
          '</div>' +
          atlasPrepareControls()
        : '') +
      '</article>'
    : '';
  const map = src
    ? '<div class="atlas-map"><img src="' +
      src +
      '" alt="' +
      esc(burg.n) +
      '" draggable="false">' +
      pins.map(marker).join('') +
      '</div>'
    : '';
  const controls = gm
    ? '<div class="row">' +
      (city
        ? atlasB('town-edit', 'Edit town map', 'Modifier la carte') +
          atlasB('point-new', 'Add a place', 'Ajouter un lieu') +
          (city.revealed
            ? atlasB('town-hide', 'Hide town', 'Masquer la ville')
            : atlasB('town-show', 'Reveal town', 'Révéler la ville'))
        : atlasB('town-edit', 'Add a town map', 'Ajouter une carte de ville')) +
      '</div>'
    : '';
  atlasPanel.innerHTML =
    '<header class="row">' +
    atlasB('back', 'Back to World', 'Retour au monde') +
    menu +
    atlasB('reload', 'Refresh discoveries', 'Actualiser les découvertes') +
    '<a class="go atlas-scene-link" href="#carte">' +
    L2('Active scene', 'Scène active') +
    '</a>' +
    '</header><h2>' +
    esc(burg.n) +
    '</h2>' +
    '<p role="status" id="atlas_status">' +
    esc(ATLAS.msg) +
    '</p>' +
    map +
    (city
      ? '<section class="card"><h3>' +
        L2('About the town', 'Lore de la ville') +
        '</h3><p>' +
        esc(city.lore) +
        '</p><h3>' +
        L2('Places of interest', 'Points d’intérêt') +
        '</h3><ul>' +
        list +
        '</ul></section>'
      : '<p>' + L2('No available map for this town.', 'Aucune carte disponible pour cette ville.') + '</p>') +
    point +
    (gm ? studioTownFields(burg) : '') +
    controls +
    (gm && edit ? atlasForm(edit, city, pin) : '');
}
function atlasForm(edit, city, pin) {
  const town = edit === 'town-edit',
    old = edit === 'edit-point' ? pin : null;
  return (
    '<form id="atlas_form" class="card"><h3>' +
    (town ? L2('Town map', 'Carte de la ville') : L2('Place', 'Lieu')) +
    '</h3>' +
    (!town
      ? '<label>' +
        L2('Name', 'Nom') +
        '<input name="title" maxlength="120" required value="' +
        esc(old?.title || '') +
        '"></label>' +
        '<p>' +
        L2('Click the town map to place the marker.', 'Clique sur la carte de la ville pour placer le repère.') +
        '</p>' +
        '<label>X (%) <input name="x" type="number" step="any" min="0" max="100" required value="' +
        (old ? 100 * old.x : 50) +
        '"></label>' +
        '<label>Y (%) <input name="y" type="number" step="any" min="0" max="100" required value="' +
        (old ? 100 * old.y : 50) +
        '"></label>'
      : '') +
    '<label>' +
    L2('Lore visible once revealed', 'Lore visible après révélation') +
    '<textarea name="lore" maxlength="12000">' +
    esc((town ? city?.lore : old?.lore) || '') +
    '</textarea></label>' +
    '<label>' +
    L2('Image (PNG, JPG, WebP; up to 3 MiB)', 'Image (PNG, JPG, WebP ; 3 Mio max.)') +
    '<input type="file" name="image" accept="image/png,image/jpeg,image/webp"' +
    (town && !city ? ' required' : '') +
    '></label>' +
    '<div class="row"><button type="submit" class="go">' +
    L2('Save', 'Enregistrer') +
    '</button>' +
    atlasB('cancel', 'Cancel', 'Annuler') +
    '</div></form>'
  );
}
function atlasSay(msg) {
  ATLAS.msg = msg;
  if ($('atlas_status')) $('atlas_status').textContent = msg;
}
async function atlasReadImage(file) {
  if (!file?.size) return '';
  if (file.size > 3 * 1024 * 1024 || !/^image\/(?:png|jpeg|webp)$/.test(file.type)) throw new Error('image');
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => (atlasImage(r.result) ? ok(r.result) : no(new Error('image')));
    r.onerror = no;
    r.readAsDataURL(file);
  });
}
atlasPanel.addEventListener('change', e => {
  if (e.target.id !== 'atlas_camp') return;
  const b = ATLAS.burg;
  ATLAS.camp = e.target.value;
  atlasClose();
  atlasOpen(b, true);
});
atlasPanel.addEventListener('click', async e => {
  const marker = e.target.closest('[data-atlas-pin]');
  if (marker && !ATLAS.edit) {
    const id = marker.dataset.atlasPin;
    const seq = ++ATLAS.seq,
      uid = CLOUD.user?.id;
    let r;
    try {
      r = await atlasLoadPoint(CLOUD.sb, ATLAS.camp, ATLAS.city.id, id);
    } catch {
      r = null;
    }
    if (seq !== ATLAS.seq || CLOUD.user?.id !== uid) return;
    ATLAS.pin = r?.data || null;
    if (!ATLAS.pin) return atlasOpen(ATLAS.burg, true);
    return atlasRender();
  }
  if (e.target.matches('.atlas-map img') && (ATLAS.edit === 'edit-point' || ATLAS.edit === 'point-new')) {
    const r = e.target.getBoundingClientRect(),
      f = $('atlas_form');
    f.elements.x.value = (100 * (e.clientX - r.left)) / r.width;
    f.elements.y.value = (100 * (e.clientY - r.top)) / r.height;
    f.elements.title.focus({ preventScroll: true });
    return;
  }
  const action = e.target.closest('[data-atlas]')?.dataset.atlas;
  if (action === 'back') return atlasClose();
  if (action === 'reload') return atlasOpen(ATLAS.burg, true);
  if (!action || !atlasGM()) return;
  if (action === 'scene-link' || action === 'scene-prepare') return atlasPrepare(action);
  if (['town-edit', 'point-new', 'edit-point', 'cancel'].includes(action)) {
    ATLAS.edit = action === 'cancel' ? '' : action;
    atlasRender();
    return;
  }
  if (!/^(town|point)-(show|hide)$/.test(action)) return;
  const point = action.startsWith('point-'),
    row = point ? ATLAS.pin : ATLAS.city;
  if (!row) return;
  const { camp, burg, seq } = ATLAS;
  let r;
  try {
    r = await CLOUD.sb
      .from(point ? 'atlas_points' : 'atlas_towns')
      .update({ revealed: action.endsWith('-show') })
      .eq('campaign_id', camp)
      .eq('id', row.id)
      .select('id');
  } catch {
    r = null;
  }
  if (seq !== ATLAS.seq) return;
  if (!r?.data?.length) return atlasSay(L2('The change was refused.', 'Le changement a été refusé.'));
  atlasOpen(burg, true);
});
atlasPanel.addEventListener('submit', async e => {
  if (e.target.id !== 'atlas_form' || !atlasGM()) return;
  e.preventDefault();
  const f = e.target,
    { edit, city, pin, camp, burg, seq } = ATLAS,
    form = new FormData(f);
  const rec = { lore: String(form.get('lore') || '') },
    isTown = edit === 'town-edit';
  f.querySelector('[type=submit]').disabled = true;
  try {
    const img = await atlasReadImage(form.get('image'));
    if (seq !== ATLAS.seq) return;
    if (img) rec.image = img;
    const table = isTown ? 'atlas_towns' : 'atlas_points',
      row = isTown ? city : edit === 'edit-point' ? pin : null;
    if (!isTown)
      Object.assign(rec, {
        title: String(form.get('title')).trim(),
        x: Number(form.get('x')) / 100,
        y: Number(form.get('y')) / 100,
      });
    const q = CLOUD.sb.from(table);
    const r = row
      ? await q.update(rec).eq('campaign_id', camp).eq('id', row.id).select('id')
      : await q
          .insert({ ...rec, campaign_id: camp, ...(isTown ? { burg_id: String(burg.id) } : { town_id: city.id }) })
          .select('id');
    if (seq !== ATLAS.seq) return;
    if (!r?.data?.length) throw new Error('save');
    ATLAS.msg = '';
    atlasOpen(burg, true);
  } catch (err) {
    if (seq !== ATLAS.seq) return;
    f.querySelector('[type=submit]').disabled = false;
    atlasSay(
      err?.message === 'image'
        ? L2('Choose a PNG, JPG or WebP under 3 MiB.', 'Choisis un PNG, JPG ou WebP de moins de 3 Mio.')
        : L2('Could not save this entry.', 'Impossible d’enregistrer cette entrée.'),
    );
  }
});
$('w_sel').addEventListener('click', e => {
  const b = e.target.closest('[data-atlas-town]');
  if (b)
    atlasOpen(
      wBurgs.find(x => String(x.id) === b.dataset.atlasTown),
      true,
    );
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#carte') {
    const back =
      ATLAS.burg && CLOUD.user
        ? { burg: String(ATLAS.burg.id), camp: ATLAS.camp, point: ATLAS.pin?.id, user: CLOUD.user.id }
        : null;
    atlasClose();
    atlasSceneReturn = back;
  } else if (location.hash === '#monde') {
    const back = atlasSceneReturn;
    atlasSceneReturn = null;
    if (back && back.user === CLOUD.user?.id && atlasOpts().some(c => c.id === back.camp)) {
      ATLAS.camp = back.camp;
      atlasOpen(
        wBurgs.find(b => String(b.id) === back.burg),
        false,
        back.point,
      );
    }
  } else {
    atlasClose();
  }
});
window.addEventListener('focus', () => {
  if (ATLAS.burg && !ATLAS.edit) atlasOpen(ATLAS.burg, true, ATLAS.pin?.id);
});
