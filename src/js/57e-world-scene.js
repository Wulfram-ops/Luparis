// ---- One or two screens (WEB-007, « Jeu + Monde », Fred 5 December): the World tab can follow the
// active scene. With « Follow the active scene » ticked, the World tab shows the battle map of the game
// instead of the world map: the very same board (the #stage element moves between the two tabs), so
// tokens, fog, zones and the turn order are the game's own state, never a copy. A player keeps the Play
// tab on one screen and opens a second tab of the site on the World tab for the other screen; no popup,
// no extra preset. The choice is a personal view setting (`luparis-world-follow`).
const WFOLLOW_KEY = 'luparis-world-follow';
let wFollow = !!lsGet(WFOLLOW_KEY, false);
const wFollowBox = $('w_follow'),
  wScene = $('w_scene'),
  wSceneMap = $('w_scene_map'),
  playMapHome = playWorkspace.querySelector('.play-map-column');

// the board goes where it is seen: the World tab when it follows the scene, the Play tab otherwise
function wScenePlace() {
  const inWorld = wFollow && activeView() === 'monde';
  const host = inWorld ? wSceneMap : playMapHome;
  $('v-monde').classList.toggle('w-following', wFollow);
  wScene.hidden = !wFollow;
  if (stage.parentElement !== host) {
    host.prepend(stage);
    requestAnimationFrame(layout);
  }
  if (inWorld) wSceneIni();
  // the world map comes back at its size when the scene is no longer followed
  else if (!wFollow && activeView() === 'monde' && WS) requestAnimationFrame(wApply);
}
// the turn order above the followed map: names only, the current turn highlighted for everyone
// (the host already leaves hidden tokens out of what players receive, so nothing secret shows here)
function wSceneIni() {
  const L = $('w_ini');
  if (!L || !wFollow) return;
  const o = Array.isArray(INI.o) ? INI.o.filter(e => e && tokens.some(k => k.id === e.id)) : [];
  L.setAttribute('aria-label', t('in_title'));
  $('w_round').textContent = o.length ? t('in_rnd')(INI.round) : '';
  L.innerHTML = o
    .map((e, i) => {
      const k = tokens.find(k => k.id === e.id),
        nm = k.nm ? tr(k.nm) + (k.num ? ' ' + k.num : '') : k.n;
      return `<li class="${i === INI.cur ? 'cur' : ''} ${k.t === 'pj' ? 'ally' : 'foe'}"${i === INI.cur ? ' aria-current="true"' : ''}>${esc(nm || '?')}</li>`;
    })
    .join('');
}
function wSetFollow(on) {
  wFollow = !!on;
  lsSet(WFOLLOW_KEY, wFollow);
  wFollowBox.checked = wFollow;
  wScenePlace();
}
{
  const originalIni = renderIni;
  renderIni = function () {
    const r = originalIni.apply(this, arguments);
    wSceneIni();
    return r;
  };
  wFollowBox.checked = wFollow;
  wFollowBox.addEventListener('change', () => wSetFollow(wFollowBox.checked));
  // registered after route(): the views are already shown or hidden when the board moves
  window.addEventListener('hashchange', wScenePlace);
  wScenePlace();
}
