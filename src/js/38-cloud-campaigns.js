// ---- WEB-003 lot E: online campaigns (ROADMAP §1.4) ----
// The owner (Fred) creates, renames and archives campaigns, invites people with a single-use link
// (https://luparis.fr/?invite=<token>, 14 days), gives or removes the GM role and sees the characters of each
// campaign. Everyone signed in sees the campaigns they belong to and can leave one; a player puts each of their
// online characters in one campaign at a time (or none). Every rule is the database's
// (supabase/migrations/…_invitations.sql and lot A): this file only shows what the database allows.
// The pending invitation waits in `sb-luparis-invite`, outside the luparis- prefix: never in a backup.
const CAMP_INV = 'sb-luparis-invite',
  CAMP_INV_RE = /^[0-9a-f]{64}$/;
const CAMP = { list: [], members: [], names: {}, chars: [], invites: [], msg: '', busy: false, confirm: '' };

// ---- the link: keep the token, tidy the address (before the sign-in, which may leave the page)
(() => {
  const q = new URLSearchParams(location.search),
    t = q.get('invite');
  if (t == null) return;
  if (CAMP_INV_RE.test(t)) lsSet(CAMP_INV, { t, at: Date.now() });
  q.delete('invite');
  const s = q.toString();
  history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + (location.hash || '#options'));
})();
function campPending() {
  const p = lsGet(CAMP_INV, null);
  if (!p || typeof p !== 'object' || !CAMP_INV_RE.test(p.t || '') || Date.now() - (+p.at || 0) > 864e5) return '';
  return p.t;
}
const campLink = t => `${location.origin}${location.pathname}?invite=${t}`;
const campRole = r => (r === 'gm' ? L2('GM', 'MJ') : L2('Player', 'Joueur'));
const campMine = () =>
  CAMP.list.filter(c => CAMP.members.some(m => m.campaign_id === c.id && m.user_id === (CLOUD.user && CLOUD.user.id)));

// ---- reading what the database lets this account see
// campLoad runs through the wrappers other files add with wrap('campLoad', …) (modules/hooks.js)
function campLoad(...args) {
  return hooked('campLoad', campLoadBase, this, args);
}
async function campLoadBase() {
  if (!CLOUD.user || !CLOUD.sb) {
    CAMP.list = CAMP.members = CAMP.chars = CAMP.invites = [];
    return campRender();
  }
  const sb = CLOUD.sb;
  try {
    const [c, m] = await Promise.all([
      sb.from('campaigns').select('id, name, archived, created_at'),
      sb.from('members').select('campaign_id, user_id, role'),
    ]);
    CAMP.list = (c.data || []).filter(x => x && x.id).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    CAMP.members = (m.data || []).filter(x => x && x.campaign_id && x.user_id);
    if (CLOUD.owner) {
      const [p, ch, inv] = await Promise.all([
        sb.from('profiles').select('id, name'),
        sb.from('characters').select('id, owner, campaign_id, data'),
        sb.from('invites').select('token, campaign_id, role, expires_at, used_by, used_at'),
      ]);
      CAMP.names = Object.fromEntries((p.data || []).map(x => [x.id, x.name || '']));
      CAMP.chars = (ch.data || []).map(x => ({
        id: x.id,
        owner: x.owner,
        campaign_id: x.campaign_id,
        name: (x.data && x.data.name) || '?',
      }));
      CAMP.invites = inv.data || [];
    } else {
      const p = await sb.from('profiles').select('id, name');
      CAMP.names = Object.fromEntries((p.data || []).map(x => [x.id, x.name || '']));
      CAMP.chars = CAMP.invites = [];
    }
  } catch (e) {
    CAMP.msg = L2('Could not read the campaigns.', 'Impossible de lire les campagnes.');
  }
  campRender();
  campSheet();
}
// one write, then everything read again; a refusal of the database is shown, nothing is assumed
async function campDo(run, ok) {
  if (CAMP.busy || !CLOUD.sb) return;
  CAMP.busy = true;
  CAMP.msg = '';
  campRender();
  let error = null;
  try {
    const r = await run(CLOUD.sb);
    error = r && r.error;
  } catch (e) {
    error = e;
  }
  CAMP.busy = false;
  CAMP.msg = error ? L2('Refused: ', 'Refusé : ') + String(error.message || error).slice(0, 200) : ok || '';
  await campLoad();
}
// ---- an invitation waiting for this account
async function campAccept() {
  const t = campPending();
  if (!t) return;
  if (!CLOUD.user || !CLOUD.sb) return;
  localStorage.removeItem(CAMP_INV);
  let r;
  try {
    r = await CLOUD.sb.rpc('accept_invite', { t });
  } catch (e) {
    r = { error: e };
  }
  if (r && !r.error) {
    await campLoad();
    const c = CAMP.list.find(x => x.id === r.data);
    CAMP.msg = L2(`You joined “${c ? c.name : '?'}”.`, `Tu as rejoint « ${c ? c.name : '?'} ».`);
  } else
    CAMP.msg = L2(
      'This invitation link is unknown, already used or expired: ask the owner for a new one.',
      'Ce lien d’invitation est inconnu, déjà utilisé ou expiré : demande-en un nouveau au propriétaire.',
    );
  campRender();
  if (location.hash !== '#options' && location.hash !== '#multijoueur') location.hash = '#options';
}

// ---- the card of the Options tab
function campRender() {
  campRecoveryGuard();
  const card = $('camp_card'),
    B = $('camp_box');
  if (!card || !B) return;
  card.hidden = !CLOUD.user && !campPending();
  if (card.hidden) return;
  const msg = CAMP.msg ? `<p class="small camp-msg" aria-live="polite">${esc(CAMP.msg)}</p>` : '';
  if (!CLOUD.user) {
    B.innerHTML = `<p class="small">${L2('You are invited to a campaign: sign in to join it.', 'Tu es invité dans une campagne : connecte-toi pour la rejoindre.')}</p><div class="row"><button type="button" class="go" data-camp="signin">${L2('Sign in', 'Se connecter')}</button></div>`;
    return;
  }
  const me = CLOUD.user.id,
    dis = CAMP.busy ? ' disabled' : '';
  const roleOf = cid => (CAMP.members.find(m => m.campaign_id === cid && m.user_id === me) || {}).role;
  const mine = campMine();
  let h = '';
  if (!CLOUD.owner || mine.length) {
    h += `<h3>${L2('My campaigns', 'Mes campagnes')}</h3>`;
    h += mine.length
      ? `<ul class="camp-mine">${mine
          .map(
            c =>
              `<li><b>${esc(c.name)}</b> <span class="pill">${campRole(roleOf(c.id))}</span>${c.archived ? ` <span class="small">${L2('archived', 'archivée')}</span>` : ''} <button type="button" data-camp="leave" data-cid="${esc(c.id)}"${dis}>${CAMP.confirm === 'leave:' + c.id ? L2('Really leave?', 'Vraiment quitter ?') : L2('Leave', 'Quitter')}</button></li>`,
          )
          .join('')}</ul>`
      : `<p class="small">${L2('You are in no campaign yet. The owner sends you an invitation link.', 'Tu n’es dans aucune campagne pour l’instant. Le propriétaire t’envoie un lien d’invitation.')}</p>`;
  }
  if (CLOUD.owner) {
    h += `<h3>${L2('Manage the campaigns', 'Gérer les campagnes')}</h3><form class="row" id="camp_new"><label><span class="vh">${L2('New campaign', 'Nouvelle campagne')}</span><input id="camp_new_n" maxlength="80" required placeholder="${L2('New campaign name', 'Nom de la nouvelle campagne')}"></label><button type="submit" class="go"${dis}>${L2('Create', 'Créer')}</button></form>`;
    const one = c => {
      const mem = CAMP.members.filter(m => m.campaign_id === c.id),
        chars = CAMP.chars.filter(x => x.campaign_id === c.id),
        inv = CAMP.invites.filter(i => i.campaign_id === c.id && !i.used_at && new Date(i.expires_at) > new Date()),
        who = u => esc(CAMP.names[u] || L2('(no name yet)', '(sans nom)')),
        open = CAMP.open === c.id ? ' open' : '';
      return `<details class="camp" data-cid="${esc(c.id)}"${open}><summary><b>${esc(c.name)}</b> <span class="small">${mem.length} ${L2('members', 'membres')} · ${chars.length} ${L2('characters', 'personnages')}</span></summary>
<div class="row"><label><span class="vh">${L2('Name', 'Nom')}</span><input data-camp-name="${esc(c.id)}" maxlength="80" value="${esc(c.name)}"></label><button type="button" data-camp="arch" data-cid="${esc(c.id)}"${dis}>${c.archived ? L2('Unarchive', 'Désarchiver') : L2('Archive', 'Archiver')}</button>${campRecoveryButton(c.id, dis)}</div>
<h4>${L2('Members', 'Membres')}</h4>${
        mem.length
          ? `<ul class="camp-mem">${mem
              .map(
                m =>
                  `<li><span>${who(m.user_id)}${m.user_id === me ? ' ★' : ''}</span><label><span class="vh">${L2('Role', 'Rôle')}</span><select data-camp-role="${esc(m.user_id)}" data-cid="${esc(c.id)}"${dis}><option value="player"${m.role === 'player' ? ' selected' : ''}>${campRole('player')}</option><option value="gm"${m.role === 'gm' ? ' selected' : ''}>${campRole('gm')}</option></select></label><button type="button" data-camp="kick" data-cid="${esc(c.id)}" data-uid="${esc(m.user_id)}" aria-label="${L2('Remove from the campaign', 'Retirer de la campagne')}" title="${L2('Remove from the campaign', 'Retirer de la campagne')}"${dis}>${CAMP.confirm === 'kick:' + c.id + ':' + m.user_id ? L2('Remove?', 'Retirer ?') : '×'}</button></li>`,
              )
              .join('')}</ul>`
          : `<p class="small">${L2('Nobody yet: send an invitation link.', 'Personne pour l’instant : envoie un lien d’invitation.')}</p>`
      }
<h4>${L2('Characters', 'Personnages')}</h4>${chars.length ? `<ul class="camp-ch">${chars.map(x => `<li>${esc(x.name)} <span class="small">· ${who(x.owner)}</span></li>`).join('')}</ul>` : `<p class="small">${L2('No character in this campaign. Each player chooses it on their full sheet.', 'Aucun personnage dans cette campagne. Chaque joueur la choisit sur sa fiche complète.')}</p>`}
<h4>${L2('Invitations', 'Invitations')}</h4>${
        c.archived
          ? `<p class="small">${L2('An archived campaign accepts nobody.', 'Une campagne archivée n’accepte personne.')}</p>`
          : `<div class="row"><button type="button" data-camp="inv" data-role="player" data-cid="${esc(c.id)}"${dis}>${L2('Invite a player', 'Inviter un joueur')}</button><button type="button" data-camp="inv" data-role="gm" data-cid="${esc(c.id)}"${dis}>${L2('Invite a GM', 'Inviter un MJ')}</button></div>`
      }${
        inv.length
          ? `<ul class="camp-inv">${inv
              .map(
                i =>
                  `<li><span class="pill">${campRole(i.role)}</span><label><span class="vh">${L2('Invitation link', 'Lien d’invitation')}</span><input readonly value="${esc(campLink(i.token))}"></label><button type="button" data-camp="copy" data-tok="${esc(i.token)}">${L2('Copy', 'Copier')}</button><button type="button" data-camp="revoke" data-tok="${esc(i.token)}" aria-label="${L2('Revoke this link', 'Révoquer ce lien')}" title="${L2('Revoke this link', 'Révoquer ce lien')}"${dis}>×</button><span class="small">${L2('until', 'jusqu’au')} ${new Date(i.expires_at).toLocaleDateString(lang)}</span></li>`,
              )
              .join(
                '',
              )}</ul><p class="small">${L2('Each link works once, for 14 days: send it to one person (e-mail, Discord…).', 'Chaque lien sert une fois, pendant 14 jours : envoie-le à une seule personne (e-mail, Discord…).')}</p>`
          : ''
      }</details>`;
    };
    const act = CAMP.list.filter(c => !c.archived),
      arch = CAMP.list.filter(c => c.archived);
    h += act.length
      ? act.map(one).join('')
      : `<p class="small">${L2('No campaign yet.', 'Aucune campagne pour l’instant.')}</p>`;
    if (arch.length)
      h += `<details class="camp-arch"><summary>${L2('Archived', 'Archivées')} (${arch.length})</summary>${arch.map(one).join('')}</details>`;
  }
  B.innerHTML = msg + h;
}
$('camp_box').addEventListener(
  'toggle',
  e => {
    const d = e.target.closest && e.target.closest('details.camp');
    if (d) CAMP.open = d.open ? d.dataset.cid : CAMP.open === d.dataset.cid ? '' : CAMP.open;
  },
  true,
);
$('camp_box').addEventListener('click', e => {
  const b = e.target.closest('[data-camp]');
  if (!b) return;
  const k = b.dataset.camp,
    cid = b.dataset.cid;
  if (k === 'signin') return cloudDialog();
  if (k === 'copy') {
    const t = campLink(b.dataset.tok);
    const f = () => {
      CAMP.msg = L2('Link copied.', 'Lien copié.');
      campRender();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(f, () => {});
    return;
  }
  // two clicks to leave a campaign or remove someone
  if (k === 'leave' || k === 'kick') {
    const key = k + ':' + cid + (k === 'kick' ? ':' + b.dataset.uid : '');
    if (CAMP.confirm !== key) {
      CAMP.confirm = key;
      return campRender();
    }
    CAMP.confirm = '';
    const uid = k === 'leave' ? CLOUD.user.id : b.dataset.uid;
    return campDo(sb => sb.from('members').delete().eq('campaign_id', cid).eq('user_id', uid));
  }
  if (k === 'arch') {
    const c = CAMP.list.find(x => x.id === cid);
    if (c) campDo(sb => sb.from('campaigns').update({ archived: !c.archived }).eq('id', cid));
    return;
  }
  if (k === 'inv') {
    CAMP.open = cid;
    return campDo(
      sb => sb.from('invites').insert({ campaign_id: cid, role: b.dataset.role === 'gm' ? 'gm' : 'player' }),
      L2('New link below: copy it and send it.', 'Nouveau lien ci-dessous : copie-le et envoie-le.'),
    );
  }
  if (k === 'revoke') return campDo(sb => sb.from('invites').delete().eq('token', b.dataset.tok));
});
$('camp_box').addEventListener('change', e => {
  const n = e.target.closest('[data-camp-name]');
  if (n) {
    const v = n.value.trim().slice(0, 80);
    if (v) campDo(sb => sb.from('campaigns').update({ name: v }).eq('id', n.dataset.campName));
    return;
  }
  const r = e.target.closest('[data-camp-role]');
  if (r)
    campDo(sb =>
      sb
        .from('members')
        .update({ role: r.value === 'gm' ? 'gm' : 'player' })
        .eq('campaign_id', r.dataset.cid)
        .eq('user_id', r.dataset.campRole),
    );
});
$('camp_box').addEventListener('submit', e => {
  if (e.target.id !== 'camp_new') return;
  e.preventDefault();
  const v = $('camp_new_n').value.trim().slice(0, 80);
  if (v) campDo(sb => sb.from('campaigns').insert({ name: v }), L2('Campaign created.', 'Campagne créée.'));
});

// ---- the full sheet: the online campaign of the open character (one at a time, or none)
function campSheet() {
  const L = $('c_ocamp_l'),
    S = $('c_ocamp');
  if (!L || !S) return;
  const c = C,
    ok = !!(CLOUD.user && c && c.cloud && c.cloud.owner === CLOUD.user.id && MP.role !== 'player');
  const opts = ok ? campMine().filter(x => !x.archived || x.id === c.cloud.camp) : [];
  L.hidden = !ok || (!opts.length && !c.cloud.camp);
  if (L.hidden) return;
  const cur = c.cloud.camp || '';
  S.innerHTML =
    `<option value="">${L2('None', 'Aucune')}</option>` +
    opts.map(x => `<option value="${esc(x.id)}"${x.id === cur ? ' selected' : ''}>${esc(x.name)}</option>`).join('') +
    (cur && !opts.some(x => x.id === cur) ? `<option value="${esc(cur)}" selected>?</option>` : '');
  S.disabled = CAMP.busy;
}
$('c_ocamp').addEventListener('change', async e => {
  const c = C;
  if (!c || !c.cloud || !CLOUD.sb) return;
  const v = e.target.value || null;
  const { data, error } = await CLOUD.sb
    .from('characters')
    .update({ campaign_id: v })
    .eq('id', c.cloud.id)
    .select('rev');
  if (error || !data || !data.length) {
    CAMP.msg = L2('The campaign could not be changed.', 'La campagne n’a pas pu être changée.');
    campRender();
  } else {
    c.cloud.camp = v || '';
    c.cloud.rev = data[0].rev;
    saveCNowBase();
  }
  campSheet();
});
{
  wrap('renderSheet', (next, ...args) => {
    const r = next(...args);
    campSheet();
    return r;
  });
  // after every sign-in or sign-out: read the campaigns, then take the waiting invitation
  wrap('cloudSet', async (next, ...args) => {
    const r = await next(...args);
    await campLoad();
    await campAccept();
    return r;
  });
  document.addEventListener('play-labels', campRender);
  setTimeout(() => {
    campRender();
    // invited but not signed in: open the sign-in once
    if (campPending() && !cloudHasSession() && !CLOUD.user) {
      CLOUD.err = L2(
        'Sign in to join the campaign you are invited to.',
        'Connecte-toi pour rejoindre la campagne où tu es invité.',
      );
      cloudDialog();
    }
  });
}
