// ---- WEB-005: join a campaign's game without a link (Fred, 12 December 2026)
// « I open a game, I choose the campaign, and my players join it without exchanging links. »
// The GM who is signed in chooses one of their online campaigns before « Open a game »; the page writes the game's
// code on that campaign (table live_games, supabase/migrations/…_parties_en_cours.sql) and refreshes it every
// LIVE_BEAT ms while the game is open. The signed-in members of the campaign read the games open now
// (live_games_now(), members only, two minutes at most since the last refresh) and get « Fred opened
// “Tyranny”: Join » in Options and in a banner on every tab. The code and the invitation link still work.
const LIVE_SS = 'luparis-mp-live', // sessionStorage: the campaign of the game this tab hosts (a reload keeps it)
  LIVE_PICK = 'luparis-mp-camp', // the campaign the GM chose last time
  LIVE_SEEN = 'luparis-live-seen', // sessionStorage: banners closed in this tab
  LIVE_BEAT = 45000,
  LIVE_READ = 30000,
  LIVE_CODE = /^[A-Z0-9]{4,12}$/;
const LIVE = { games: [], sig: '', hostCamp: '', on: false, busy: false, err: '' };

// the campaigns where I may open a game: GM of it (or owner), not archived
function liveGmCamps() {
  if (!CLOUD.user) return [];
  const me = CLOUD.user.id;
  return CAMP.list.filter(
    c =>
      !c.archived &&
      (CLOUD.owner || CAMP.members.some(m => m.campaign_id === c.id && m.user_id === me && m.role === 'gm')),
  );
}
function liveCampName(cid) {
  const c = CAMP.list.find(x => x.id === cid);
  return c ? c.name : '?';
}
function liveHostName(g) {
  return (CLOUD.user && g.host === CLOUD.user.id ? CLOUD.name : CAMP.names[g.host]) || L2('The GM', 'Le MJ');
}

// ---- the GM: write the game on the campaign, refresh it, take it off when the game closes
async function livePublish() {
  const cid = LIVE.hostCamp;
  if (!cid || MP.role !== 'host' || !LIVE_CODE.test(MP.code || '') || !CLOUD.user || !CLOUD.sb || LIVE.busy) return;
  LIVE.busy = true;
  const me = CLOUD.user.id,
    was = LIVE.on;
  let error = null;
  try {
    const t = CLOUD.sb.from('live_games');
    // once listed, only refresh our own row: if another GM took the campaign's game over, leave it to them
    const r = was
      ? await t.update({ code: MP.code }).eq('campaign_id', cid).eq('host', me).select('campaign_id')
      : await t
          .upsert({ campaign_id: cid, code: MP.code, host: me }, { onConflict: 'campaign_id' })
          .select('campaign_id');
    error = r && r.error ? r.error : !r || !r.data || !r.data.length ? { taken: true } : null;
  } catch (e) {
    error = e;
  }
  LIVE.busy = false;
  if (MP.role !== 'host' || LIVE.hostCamp !== cid) return;
  const err0 = LIVE.err;
  if (error && error.taken && was) {
    LIVE.on = false;
    LIVE.hostCamp = '';
    ssSet(LIVE_SS, null);
    LIVE.err = L2(
      'Another GM opened a game for this campaign: yours is no longer listed (its code still works).',
      'Un autre MJ a ouvert une partie pour cette campagne : la tienne n’y est plus affichée (son code marche toujours).',
    );
  } else {
    LIVE.on = !error;
    LIVE.err = error
      ? L2(
          'The players of the campaign do not see this game yet: ',
          'Les joueurs de la campagne ne voient pas encore cette partie : ',
        ) + String(error.message || L2('refused', 'refusé')).slice(0, 160)
      : '';
  }
  if (was !== LIVE.on || err0 !== LIVE.err) mpRender();
}
async function liveUnpublish(cid) {
  if (!cid || !CLOUD.user || !CLOUD.sb) return;
  try {
    await CLOUD.sb.from('live_games').delete().eq('campaign_id', cid).eq('host', CLOUD.user.id);
  } catch (e) {}
}

// ---- the players: read the games open now in my campaigns
async function liveRead() {
  let games = [];
  if (CLOUD.user && CLOUD.sb)
    try {
      const r = await CLOUD.sb.rpc('live_games_now');
      if (r && !r.error && Array.isArray(r.data))
        games = r.data.filter(g => g && g.campaign_id && LIVE_CODE.test(String(g.code || '')));
      else games = LIVE.games;
    } catch (e) {
      games = LIVE.games;
    }
  const sig = JSON.stringify(games.map(g => [g.campaign_id, g.code, g.host]));
  LIVE.games = games;
  if (sig !== LIVE.sig) {
    LIVE.sig = sig;
    if (!MP.role) mpRender(); // only when the list changed: never under the fingers of someone typing a code
  }
  liveBanner();
}
function liveSeen() {
  const s = ssGet(LIVE_SEEN);
  return Array.isArray(s) ? s : [];
}
const liveKey = g => g.campaign_id + ':' + g.code;
function liveBanner() {
  const B = $('live_call');
  if (!B) return;
  const g = !MP.role && !TABLE_DISPLAY ? LIVE.games.find(x => !liveSeen().includes(liveKey(x))) : null;
  B.hidden = !g;
  if (!g) return;
  B.dataset.cid = g.campaign_id;
  $('live_call_t').textContent = L2(
    `${liveHostName(g)} opened « ${liveCampName(g.campaign_id)} »`,
    `${liveHostName(g)} a lancé « ${liveCampName(g.campaign_id)} »`,
  );
  $('live_go').textContent = L2('Join', 'Rejoindre');
}
function liveJoin(cid) {
  const g = LIVE.games.find(x => x.campaign_id === cid);
  if (!g || MP.role) return;
  const me = CLOUD.user && CLOUD.user.id,
    ch = CH.list.find(c => c.cloud && c.cloud.camp === cid && c.cloud.owner === me);
  $('live_call').hidden = true;
  mpJoin(g.code, { name: CLOUD.name || '', role: 'player', me: ch ? ch.id : '' });
  // with their character the player goes to the scene; without, to Options to choose it
  location.hash = ch ? '#carte' : '#options';
}

// ---- the Options card: the GM's choice of campaign, the players' list of open games
function liveHTML() {
  if (MP.role === 'host') {
    if (LIVE.err) return `<p class="small mpmsg live-st">${esc(LIVE.err)}</p>`;
    if (!LIVE.hostCamp) return '';
    return `<p class="small live-st">${
      LIVE.on
        ? L2(
            `Campaign « ${esc(liveCampName(LIVE.hostCamp))} »: its players see this game in Options and join it without the code.`,
            `Campagne « ${esc(liveCampName(LIVE.hostCamp))} » : ses joueurs voient cette partie dans Options et la rejoignent sans code.`,
          )
        : L2('Listing the game for the campaign…', 'Annonce de la partie à la campagne…')
    }</p>`;
  }
  return '';
}
{
  const _r = mpRender;
  mpRender = function () {
    const r = _r.apply(this, arguments),
      B = $('mp_box');
    if (!B) return r;
    if (!MP.role) {
      // players: the games open now in their campaigns, first
      if (LIVE.games.length)
        B.insertAdjacentHTML(
          'afterbegin',
          `<ul class="live-list">${LIVE.games
            .map(
              g =>
                `<li><span>${L2(`<b>${esc(liveHostName(g))}</b> opened « ${esc(liveCampName(g.campaign_id))} »`, `<b>${esc(liveHostName(g))}</b> a lancé « ${esc(liveCampName(g.campaign_id))} »`)}</span><button type="button" class="go" data-live="${esc(g.campaign_id)}">${L2('Join', 'Rejoindre')}</button></li>`,
            )
            .join('')}</ul>`,
        );
      // the GM: which campaign this game is for
      const camps = liveGmCamps(),
        btn = $('mp_host');
      if (camps.length && btn) {
        // the campaign chosen last time (or « None » if that was the choice), else the first one
        const last = lsGet(LIVE_PICK, null),
          cur = camps.some(c => c.id === last) || last === '' ? last : camps[0].id;
        btn.insertAdjacentHTML(
          'beforebegin',
          `<label class="live-pick">${L2('Campaign', 'Campagne')} <select id="mp_camp">${camps
            .map(c => `<option value="${esc(c.id)}"${c.id === cur ? ' selected' : ''}>${esc(c.name)}</option>`)
            .join(
              '',
            )}<option value=""${cur === '' ? ' selected' : ''}>${L2('None (share the code)', 'Aucune (code à partager)')}</option></select></label>`,
        );
      }
    } else if (MP.role === 'host') {
      const h = liveHTML();
      if (h) {
        const p = B.querySelector('p');
        if (p) p.insertAdjacentHTML('afterend', h);
      }
    }
    liveBanner();
    return r;
  };
  const _h = mpHost;
  mpHost = async function (code, camp) {
    if (camp === undefined) {
      if (code) {
        // a reload: the same game, for the same campaign
        const s = ssGet(LIVE_SS);
        camp = s && s.code === code ? s.camp : '';
      } else {
        const sel = $('mp_camp');
        camp = sel ? sel.value : '';
      }
    }
    LIVE.hostCamp = typeof camp === 'string' ? camp : '';
    LIVE.on = false;
    LIVE.err = '';
    if (!code && $('mp_camp')) lsSet(LIVE_PICK, LIVE.hostCamp);
    $('live_call').hidden = true;
    const r = await _h.apply(this, [code]);
    if (MP.role === 'host' && LIVE.hostCamp) {
      ssSet(LIVE_SS, { code: MP.code, camp: LIVE.hostCamp });
      livePublish();
    } else ssSet(LIVE_SS, null);
    return r;
  };
  const _s = mpStop;
  mpStop = function () {
    const cid = MP.role === 'host' && LIVE.hostCamp;
    const r = _s.apply(this, arguments);
    if (cid) {
      liveUnpublish(cid);
      Object.assign(LIVE, { hostCamp: '', on: false, err: '' });
      ssSet(LIVE_SS, null);
    }
    return r;
  };
  // after every sign-in or sign-out (the campaigns are read first): list our game, or read the open ones
  const _cs = cloudSet;
  cloudSet = async function () {
    const r = await _cs.apply(this, arguments);
    if (MP.role === 'host' && LIVE.hostCamp) livePublish();
    else await liveRead();
    if (!MP.role) mpRender();
    return r;
  };
  $('mp_card').addEventListener('click', e => {
    const b = e.target.closest('[data-live]');
    if (b) liveJoin(b.dataset.live);
  });
  $('mp_card').addEventListener('change', e => {
    if (e.target.id === 'mp_camp') lsSet(LIVE_PICK, e.target.value);
  });
  $('live_go').onclick = () => liveJoin($('live_call').dataset.cid);
  $('live_call_x').onclick = () => {
    const g = LIVE.games.find(x => x.campaign_id === $('live_call').dataset.cid);
    if (g) ssSet(LIVE_SEEN, liveSeen().concat(liveKey(g)).slice(-20));
    liveBanner();
  };
  setInterval(() => {
    if (MP.role === 'host') livePublish();
  }, LIVE_BEAT);
  setInterval(() => {
    if (!MP.role && !document.hidden && CLOUD.user) liveRead();
  }, LIVE_READ);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !MP.role && CLOUD.user) liveRead();
  });
  document.addEventListener('play-labels', liveBanner);
  mpRender();
}
