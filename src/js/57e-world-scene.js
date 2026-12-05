// ---- Tabs without « Play » (Fred, 5 December): the World tab has two views, the world map (#monde) and the
// scene (#carte: the battle map with the table panels on its side); the Character tab has two views, the
// character in play (the modular grid and its presets) and the full sheet (list, editor, XP).
const FVIEW_KEY = 'luparis-fiche-view';
// var: read by playSync (57-layout) before this file runs, when it is still undefined
var fView = lsGet(FVIEW_KEY, null);

// the World tab stays lit on the scene; its switch says which view is shown
function wViewApply() {
  const v = activeView();
  for (const a of document.querySelectorAll('.wswitch a')) {
    const on = a.dataset.wv === v;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (v === 'carte') document.querySelector('.tabs a[data-v="monde"]').setAttribute('aria-current', 'page');
}
// no choice made yet: a player in a game sees their character in play, everyone else the list of characters
function fViewNow() {
  if (fView === 'play' || fView === 'sheet') return fView;
  return MP.role === 'player' && MP.me ? 'play' : 'sheet';
}
function fViewApply() {
  const v = fViewNow(),
    sec = $('v-fiche');
  sec.classList.toggle('f-play', v === 'play');
  sec.classList.toggle('f-sheet', v === 'sheet');
  for (const b of sec.querySelectorAll('[data-fv]')) b.setAttribute('aria-pressed', String(b.dataset.fv === v));
  if (v === 'play' && !sec.hidden) {
    gApply();
    playFit();
  }
}
function fSetView(v) {
  fView = v === 'sheet' ? 'sheet' : 'play';
  lsSet(FVIEW_KEY, fView);
  fViewApply();
}
// ---- the active scene: the GM's buttons (host only) and the players' call to the scene
function sceneUI(msg) {
  $('scene_back').checked = !!MP.backstage;
  $('scene_msg').textContent =
    msg !== undefined
      ? msg
      : MP.backstage
        ? L2('The players still see: ', 'Les joueurs voient toujours : ') +
          (MP.frozenN || L2('the previous map', 'la carte précédente'))
        : '';
}
function sceneCall(n) {
  $('scene_call_t').textContent = n
    ? L2('The GM calls you to the scene « ', 'Le MJ vous appelle sur la scène « ') + n + ' »'
    : L2('The GM calls you to the scene', 'Le MJ vous appelle sur la scène');
  $('scene_call').hidden = activeView() === 'carte';
  for (const a of document.querySelectorAll('.wswitch a[data-wv="carte"]')) a.classList.add('call');
}
function sceneCallDone() {
  $('scene_call').hidden = true;
  for (const a of document.querySelectorAll('.wswitch a.call')) a.classList.remove('call');
}
{
  $('scene_show').onclick = mpShowScene;
  $('scene_back').onchange = e => mpBackstage(e.target.checked);
  $('scene_call_x').onclick = () => ($('scene_call').hidden = true);
  $('scene_go').onclick = sceneCallDone;
  window.addEventListener('hashchange', () => {
    if (activeView() === 'carte') sceneCallDone();
  });
}
{
  $('v-fiche').addEventListener('click', e => {
    const b = e.target.closest('[data-fv]');
    if (b) fSetView(b.dataset.fv);
  });
  // registered after route(): the views are already shown or hidden
  window.addEventListener('hashchange', () => {
    wViewApply();
    fViewApply();
  });
  wViewApply();
  fViewApply();
}
