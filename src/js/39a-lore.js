// ---- WEB-027 / WEB-021: the encyclopedia of Luparis, online (Fred, 25 December 2026) ----
// The world's articles and each campaign's own, linked like a wiki, under the world map and above the group wiki.
// Three independent dimensions: where the text stands (review), what the knowledge is worth (nature), who sees it
// (audience + reveals to a campaign or a group). Every right is the database's (supabase/migrations/
// 20261225180000_wiki_fondations.sql): this screen only calls its functions, shows what they return and hides the
// buttons they would refuse. Pure rules (Markdown, links, files) are in modules/domain-lore.js.
// The box stays hidden without an account, or while the database does not have the encyclopedia yet.
const LORE_CAMP = 'luparis-lore-camp';
const loNew = () => ({
  me: null,
  camp: '',
  view: '', // 'graph': the pages as a graph (39b-lore-graph.js)
  list: [],
  sel: '',
  art: null,
  edit: null,
  hist: null,
  groups: [],
  imp: null,
  q: '',
  hits: null,
  filter: '',
  msg: '',
  busy: false,
  sure: '',
  shut: LO ? LO.shut : new Set(),
  uid: CLOUD.user ? CLOUD.user.id : '',
});
let LO = null;
LO = loNew();
const loBox = document.createElement('section');
loBox.id = 'lore_box';
loBox.className = 'band jr wk lo';
loBox.hidden = true;
$('jr_box').before(loBox);
const loGo = document.createElement('a');
loGo.className = 'btn';
loGo.id = 'w_lore';
loGo.href = '#monde';
loGo.hidden = true;
$('w_wiki').before(loGo);

const loShown = () => typeof activeView === 'function' && activeView() === 'monde';
const loL = (table, k) => (table[k] ? L2(...table[k]) : k || '');
const loName = a => a.title || L2('(untitled)', '(sans titre)');
const loCampOf = id => (LO.me && LO.me.campaigns.find(c => c.id === id)) || null;
// where a new page goes: the campaign on screen, or the world; '' when this account cannot write there
const loCanWrite = () => !!LO.me && (LO.camp ? !!(loCampOf(LO.camp) || {}).lore_write : LO.me.global_write);
const loWhy = e => {
  const c = String((e && e.code) || ''),
    t = String((e && e.message) || e || '').slice(0, 200);
  if (c === 'PT409') return L2('Someone changed it meanwhile. ', 'Quelqu’un l’a modifié entre-temps. ') + t;
  if (c === 'PT404') return L2('Unknown, or no longer visible to you.', 'Inconnu, ou plus visible pour toi.');
  return L2('Refused: ', 'Refusé : ') + t;
};
// one call to the database; null and a message when it refuses
async function loRpc(fn, args) {
  if (!CLOUD.sb || !CLOUD.user) return null;
  const uid = CLOUD.user.id;
  let r;
  try {
    r = await CLOUD.sb.rpc(fn, args);
  } catch (e) {
    r = { data: null, error: e };
  }
  if (!CLOUD.user || CLOUD.user.id !== uid) return null; // the account changed while we waited
  if (r.error) {
    LO.msg = loWhy(r.error);
    LO.err = r.error;
    return null;
  }
  LO.err = null;
  return r.data === null || r.data === undefined ? true : r.data;
}
// one action of the person: buttons off meanwhile, then everything drawn again
async function loDo(f) {
  if (LO.busy) return;
  LO.busy = true;
  LO.msg = '';
  LO.sure = '';
  loRender();
  try {
    await f();
  } catch (e) {
    LO.msg = loWhy(e);
  }
  LO.busy = false;
  loRender();
}
async function loLoad() {
  const uid = CLOUD.user ? CLOUD.user.id : '';
  if (LO.uid !== uid) {
    LO = loNew();
    lgForget();
  } // another account, or none: nothing of the previous one stays in the page
  if (!uid || !CLOUD.sb) return loRender();
  const me = await loRpc('lore_me', {});
  if (!me || !Array.isArray(me.campaigns)) {
    LO.me = null;
    return loRender();
  }
  const first = !LO.me;
  LO.me = me;
  me.campaigns = me.campaigns.filter(c => !c.archived);
  if (first) LO.camp = lsGet(LORE_CAMP, '') || '';
  if (LO.camp && !loCampOf(LO.camp)) LO.camp = '';
  await loList();
  loRender();
}
async function loList() {
  const l = await loRpc('lore_list', { p_campaign: LO.camp || null });
  if (Array.isArray(l)) LO.list = l;
  if (LO.view === 'graph') await lgLoad();
}
async function loOpen(id) {
  LO.view = '';
  LO.sel = id;
  LO.hist = LO.edit = LO.imp = null;
  const a = await loRpc('lore_get', { p_id: id });
  LO.art = a && a.id ? a : null;
  if (!LO.art) {
    LO.sel = '';
    LO.msg = LO.msg || L2('Unknown, or no longer visible to you.', 'Inconnu, ou plus visible pour toi.');
    return;
  }
  LO.groups = [];
  if (loRunning().length) {
    const g = await CLOUD.sb.from('campaign_groups').select('id, campaign_id, name');
    LO.groups = (g && g.data) || [];
  }
}
// the campaigns this account runs and where the open article may be revealed
const loRunning = () =>
  LO.me && LO.art
    ? LO.me.campaigns.filter(c => (c.gm || c.owner) && (!LO.art.campaign_id || LO.art.campaign_id === c.id))
    : [];
const loAfter = async (r, ok) => {
  if (!r) return;
  await loList();
  await loOpen(r.id);
  LO.msg = ok;
};

// ---- drawing
const loBadge = (cls, text, title) => `<span class="lo-b lo-${cls}" title="${esc(title)}">${esc(text)}</span>`;
function loBadges(a) {
  const rv = a.reveals || [];
  const camp = a.campaign_id
    ? loBadge(
        'c',
        (loCampOf(a.campaign_id) || {}).name || L2('Campaign', 'Campagne'),
        L2('Belongs to this campaign', 'Propre à cette campagne'),
      )
    : '';
  if (!a.nature) return camp; // a player reads the text, not what it is worth (the database does not even say it)
  return [
    loBadge('r-' + a.review, loL(LORE_REVIEWS, a.review), L2('State of the text', 'État du texte')),
    loBadge('n', loL(LORE_NATURES, a.nature), L2('Kind of knowledge', 'Nature de la connaissance')),
    loBadge(
      'a',
      loL(LORE_AUDIENCES, a.audience) +
        (rv.length ? ` + ${rv.length} ${L2('reveal', 'révélation')}${rv.length > 1 ? 's' : ''}` : ''),
      L2('Who sees it', 'Qui le voit'),
    ),
    a.campaign_id
      ? loBadge(
          'c',
          (loCampOf(a.campaign_id) || {}).name || L2('Campaign', 'Campagne'),
          L2('Belongs to this campaign', 'Propre à cette campagne'),
        )
      : '',
    a.actor === 'ia' ? loBadge('ia', L2('Written by an AI', 'Écrit par une IA'), a.client_id || '') : '',
  ].join('');
}
// where a [[name]] leads: what the database answered for this article (it knows the former names), else the list
const loTarget = name => {
  const l = LO.art && (LO.art.links || []).find(x => loreKey(x.name) === loreKey(name) && x.id);
  return l || loreFind(LO.list, name, (LO.art && LO.art.campaign_id) || LO.camp);
};
const loLink = (n, lab) => {
  // n is already escaped by the Markdown renderer; the name is compared once unescaped
  const t = document.createElement('textarea');
  t.innerHTML = n;
  const hit = loTarget(t.value);
  return `<a href="#monde" class="wk-link${hit ? '' : ' wk-missing'}" data-lolink="${n}"${hit ? '' : ` title="${L2('No page of that name here', 'Aucune page de ce nom ici')}"`}>${lab}</a>`;
};
const loHtml = src => `<div class="jr-body wk-md">${loreHtml(src, loLink)}</div>`;
function loTree(list) {
  const root = { dirs: new Map(), pages: [] };
  for (const a of list) {
    let node = root,
      path = '';
    for (const d of String(a.folder || '')
      .split('/')
      .filter(Boolean)) {
      path += (path ? '/' : '') + d;
      const k = loreKey(d);
      if (!node.dirs.has(k)) node.dirs.set(k, { name: d, path, dirs: new Map(), pages: [] });
      node = node.dirs.get(k);
    }
    node.pages.push(a);
  }
  const by = (a, b) => a.localeCompare(b, lang, { sensitivity: 'base', numeric: true });
  const draw = node =>
    [...node.dirs.values()]
      .sort((a, b) => by(a.name, b.name))
      .map(
        d =>
          `<li><details data-lodir="${esc(d.path)}"${LO.shut.has(d.path) ? '' : ' open'}><summary>${esc(d.name)}</summary><ul>${draw(d)}</ul></details></li>`,
      )
      .join('') +
    node.pages
      .sort((a, b) => by(a.title, b.title))
      .map(
        a =>
          `<li><button type="button" data-losel="${esc(a.id)}"${a.id === LO.sel ? ' aria-pressed="true"' : ''}>${esc(loName(a))}${a.review === 'valide' ? '' : ` <small class="lo-dot" title="${esc(loL(LORE_REVIEWS, a.review))}">${a.review === 'a_verifier' ? '?' : '✎'}</small>`}</button></li>`,
      )
      .join('');
  return `<ul class="jr-list wk-tree">${draw(root)}</ul>`;
}
const loOpts = (table, v) =>
  Object.keys(table)
    .map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(loL(table, k))}</option>`)
    .join('');
const loBtn = (k, label, cls = '') =>
  `<button type="button"${cls ? ` class="${cls}"` : ''} data-lo="${k}"${LO.busy ? ' disabled' : ''}>${label}</button>`;
// a second click for what the players will see or what leaves the screen
const loSure = (k, label, sure) => loBtn(k, LO.sure === k ? sure : label, LO.sure === k ? 'go' : '');

function loSide() {
  const bin = LO.list.filter(a => a.deleted_at),
    live = LO.list.filter(a =>
      LO.filter === 'bin' ? a.deleted_at : !a.deleted_at && (!LO.filter || a.review === LO.filter),
    ),
    writer = LO.list.some(a => a.review !== 'valide') || loCanWrite();
  const body =
    LO.hits !== null
      ? LO.hits.length
        ? `<ul class="jr-list wk-found">${LO.hits.map(h => `<li><button type="button" data-losel="${esc(h.id)}"${h.id === LO.sel ? ' aria-pressed="true"' : ''}><b>${esc(loName(h))}</b><span class="small">${esc(h.summary || h.extract || '')}</span></button></li>`).join('')}</ul>`
        : `<p class="small">${L2('No page matches.', 'Aucune page ne correspond.')}</p>`
      : live.length
        ? loTree(live)
        : `<p class="small">${LO.filter ? L2('Nothing in this state.', 'Rien dans cet état.') : loCanWrite() ? L2('No page yet: write the first one, or import your Markdown files.', 'Aucune page pour l’instant : écris la première, ou importe tes fichiers Markdown.') : L2('Nothing has been revealed to you yet.', 'Rien ne t’a encore été révélé.')}</p>`;
  return `<nav class="jr-side wk-side" aria-label="${L2('Pages of the encyclopedia', 'Pages de l’encyclopédie')}"><label class="jr-q"><span class="vh">${L2('Search the encyclopedia', 'Chercher dans l’encyclopédie')}</span><input id="lo_q" type="search" maxlength="200" value="${esc(LO.q)}" placeholder="${L2('Search…', 'Chercher…')}"></label>${
    writer
      ? `<label><span class="vh">${L2('Show', 'Afficher')}</span><select id="lo_f"><option value="">${L2('All pages', 'Toutes les pages')}</option>${loOpts(LORE_REVIEWS, LO.filter)}<option value="bin"${LO.filter === 'bin' ? ' selected' : ''}>${L2('Bin', 'Corbeille')} (${bin.length})</option></select></label>`
      : ''
  }${body}</nav>`;
}
function loFormHtml(e) {
  const list = LO.list.filter(a => a.folder).map(a => a.folder);
  return `<form id="lo_form" class="jr-edit"><div class="lo-row"><label><span>${L2('Title', 'Titre')}</span><input name="title" required maxlength="160" value="${esc(e.title)}"></label><label><span>${L2('Folder', 'Dossier')}</span><input name="folder" maxlength="300" list="lo_dirs" value="${esc(e.folder)}" placeholder="${L2('Places/North', 'Lieux/Nord')}"></label><label><span>${L2('Kind', 'Type')}</span><select name="kind">${loOpts(LORE_KINDS, e.kind)}</select></label></div><datalist id="lo_dirs">${[...new Set(list)].map(d => `<option value="${esc(d)}">`).join('')}</datalist><label><span>${L2('Summary', 'Résumé')}</span><input name="summary" maxlength="1000" value="${esc(e.summary)}"></label><div class="wk-split"><label><span>${L2('Text', 'Texte')} <small class="muted">Markdown, [[${L2('Page', 'Page')}]]</small></span><textarea name="body" rows="18" maxlength="${LORE_BODY_MAX}" spellcheck="true">${esc(e.body)}</textarea></label><div><span class="small muted">${L2('Preview', 'Aperçu')}</span><div id="lo_prev">${loHtml(e.body)}</div></div></div><div class="lo-row"><label><span>${L2('Tags', 'Étiquettes')} <small class="muted">${L2('separated by commas', 'séparées par des virgules')}</small></span><input name="tags" value="${esc(e.tags)}"></label><label><span>${L2('Other names', 'Autres noms')}</span><input name="aliases" value="${esc(e.aliases)}"></label></div><p class="small muted">${
    e.id
      ? L2(
          'The state, the nature and who sees the page do not change when you save.',
          'L’état, la nature et la visibilité de la page ne changent pas quand tu enregistres.',
        )
      : L2('A new page is a draft, hidden from the players.', 'Une nouvelle page est un brouillon, caché aux joueurs.')
  }</p><div class="row"><button type="submit" class="go"${LO.busy ? ' disabled' : ''}>${L2('Save', 'Enregistrer')}</button>${loBtn('cancel', L2('Cancel', 'Annuler'))}</div></form>`;
}
function loHistHtml(a) {
  return `<div class="jr-note"><h3>${esc(loName(a))} · ${L2('history', 'historique')}</h3><ol class="jr-hist" reversed>${LO.hist
    .map(
      h =>
        `<li value="${Number(h.rev)}"><details><summary>${esc(jrDate(h.edited_at))} · ${h.actor === 'ia' ? L2('an AI for ', 'une IA pour ') : ''}${esc(jrWho(h.edited_by))} · ${esc(loL(LORE_REVIEWS, h.review))}, ${esc(loL(LORE_NATURES, h.nature))}, ${esc(loL(LORE_AUDIENCES, h.audience))}${h.deleted_at ? ` · ${L2('in the bin', 'dans la corbeille')}` : ''}</summary><h4>${esc(h.title)}</h4>${loHtml(h.body)}${h.rev !== a.rev && a.writable ? loBtn('back:' + Number(h.rev), L2('Take this text back', 'Reprendre ce texte')) : ''}</details></li>`,
    )
    .join('')}</ol><div class="row">${loBtn('close', L2('Back to the page', 'Retour à la page'))}</div></div>`;
}
function loRevealHtml(a) {
  const run = loRunning();
  if (!run.length || a.deleted_at) return '';
  const has = (c, g) => (a.reveals || []).some(r => r.campaign_id === c && (r.group_id || '') === g);
  const line = (c, g, name) => {
    const on = has(c.id, g),
      k = `rev:${c.id}:${g}`;
    return `<li><span>${esc(name)}</span>${
      on
        ? loBtn(k, L2('Hide again', 'Cacher à nouveau'))
        : a.review === 'valide'
          ? loSure(k, L2('Reveal', 'Révéler'), L2('Reveal to these players?', 'Révéler à ces joueurs ?'))
          : ''
    }${on ? `<b class="lo-on">${L2('revealed', 'révélé')}</b>` : ''}</li>`;
  };
  return `<details class="lo-panel"${LO.sure.startsWith('rev:') || (a.reveals || []).length ? ' open' : ''}><summary>${L2('Reveal to the players', 'Révéler aux joueurs')}</summary>${
    a.review === 'valide'
      ? ''
      : `<p class="small">${L2('Only a validated page can be revealed.', 'Seule une page validée peut être révélée.')}</p>`
  }${run
    .map(
      c =>
        `<h4>${esc(c.name)}</h4><ul class="lo-rev">${line(c, '', L2('The whole campaign', 'Toute la campagne'))}${LO.groups
          .filter(g => g.campaign_id === c.id)
          .map(g => line(c, g.id, L2('Group: ', 'Groupe : ') + g.name))
          .join(
            '',
          )}</ul><form class="lo-group" data-logroup="${esc(c.id)}"><details><summary class="small">${L2('New group', 'Nouveau groupe')}</summary><label><span class="vh">${L2('Name of the group', 'Nom du groupe')}</span><input name="n" required maxlength="60" placeholder="${L2('Name of the group', 'Nom du groupe')}"></label>${CAMP.members
          .filter(m => m.campaign_id === c.id && m.role === 'player')
          .map(
            m =>
              `<label class="lo-check"><input type="checkbox" name="u" value="${esc(m.user_id)}"> ${esc(jrWho(m.user_id))}</label>`,
          )
          .join(
            '',
          )}<button type="submit"${LO.busy ? ' disabled' : ''}>${L2('Create the group', 'Créer le groupe')}</button></details></form>`,
    )
    .join('')}</details>`;
}
function loPageHtml(a) {
  const owner = !!(LO.me && LO.me.global_write),
    aud = Object.fromEntries(
      Object.entries(LORE_AUDIENCES).filter(
        ([k]) => k === a.audience || (k === 'public' ? owner : k !== 'proprietaire' || a.admin),
      ),
    );
  const crumbs = String(a.folder || '')
    .split('/')
    .filter(Boolean);
  const props = (a.proposals || [])
    .map(
      p =>
        `<li><p><b>${p.actor === 'ia' ? L2('An AI, for ', 'Une IA, pour ') : ''}${esc(jrWho(p.created_by))}</b> · ${esc(jrDate(p.created_at))}${p.base_rev !== a.rev ? ` · ${L2('written on an older version', 'écrite sur une version plus ancienne')}` : ''}<br>${esc(p.reason)}</p><details><summary>${L2('See the change', 'Voir le changement')}</summary>${Object.entries(
          p.patch || {},
        )
          .map(
            ([k, v]) =>
              `<h5>${esc(k)}</h5>${k === 'body' ? `<div class="lo-diff">${loDiff(a.body, String(v))}</div>` : `<p>${esc(Array.isArray(v) ? v.join(', ') : String(v))}</p>`}`,
          )
          .join(
            '',
          )}</details>${a.writable ? `<div class="row">${loBtn('yes:' + p.id, L2('Accept', 'Accepter'))}${loBtn('no:' + p.id, L2('Decline', 'Refuser'))}</div>` : ''}</li>`,
    )
    .join('');
  return `<article class="jr-note">${crumbs.length ? `<p class="small muted wk-crumbs">${crumbs.map(esc).join(' › ')}</p>` : ''}<h3>${esc(loName(a))}</h3><p class="lo-badges">${loBadges(a)} <span class="small muted">${esc(loL(LORE_KINDS, a.kind))}${a.tags.length ? ' · ' + a.tags.map(t => '#' + esc(t)).join(' ') : ''}</span></p>${a.summary ? `<p class="lo-sum">${esc(a.summary)}</p>` : ''}${loHtml(a.body)}<div class="row">${
    a.writable ? loBtn('edit', L2('Edit', 'Modifier'), 'go') : ''
  }${loCanSeeHistory(a) ? loBtn('hist', L2('History', 'Historique')) : ''}${a.writable ? loSure('trash', L2('Put in the bin', 'Mettre à la corbeille'), L2('Put in the bin?', 'Mettre à la corbeille ?')) : ''}${a.deleted_at ? loBtn('untrash', L2('Take back from the bin', 'Sortir de la corbeille'), 'go') : ''}${wPlaceByName(a.title) ? loBtn('map', L2('See on the map', 'Voir sur la carte')) : ''}</div>${
    a.writable
      ? `<form id="lo_status" class="lo-panel lo-status"><label><span>${L2('State', 'État')}</span><select name="review">${loOpts(LORE_REVIEWS, a.review)}</select></label><label><span>${L2('Nature', 'Nature')}</span><select name="nature">${loOpts(LORE_NATURES, a.nature)}</select></label><label><span>${L2('Who sees it', 'Visibilité')}</span><select name="audience">${loOpts(aud, a.audience)}</select></label><button type="submit"${LO.busy ? ' disabled' : ''}>${L2('Apply', 'Appliquer')}</button></form>`
      : ''
  }${loRevealHtml(a)}${props ? `<section class="wk-back"><h4>${L2('Proposed changes', 'Modifications proposées')}</h4><ul class="lo-props">${props}</ul></section>` : ''}${
    a.backlinks.length
      ? `<section class="wk-back"><h4>${L2('Pages that link here', 'Pages qui mènent ici')}</h4><ul>${a.backlinks.map(b => `<li><button type="button" class="linkish" data-losel="${esc(b.id)}">${esc(b.title)}</button></li>`).join('')}</ul></section>`
      : ''
  }${
    a.sources.length
      ? `<details class="lo-panel"><summary>${L2('Sources', 'Sources')}</summary><ul class="small">${a.sources
          .map(
            s =>
              `<li>${esc(s.path)} · ${L2('imported on', 'importé le')} ${esc(jrDate(s.at))}${
                Object.keys(s.meta || {}).length
                  ? `<br><span class="muted">${esc(
                      Object.entries(s.meta)
                        .map(([k, v]) => k + ' : ' + v)
                        .join(' · '),
                    ).slice(0, 600)}</span>`
                  : ''
              }</li>`,
          )
          .join('')}</ul></details>`
      : ''
  }</article>`;
}
const loCanSeeHistory = a => a.writable || a.admin || !!(a.campaign_id && (loCampOf(a.campaign_id) || {}).gm);
// what a proposal changes, line by line: the common beginning and end are left out
function loDiff(a, b) {
  const A = String(a).split('\n'),
    B = b.split('\n');
  let i = 0,
    j = 0;
  while (i < A.length && i < B.length && A[i] === B[i]) i++;
  while (j < A.length - i && j < B.length - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++;
  const show = (l, t) => l.map(x => `<${t}>${esc(x) || '&nbsp;'}</${t}>`).join('');
  return show(A.slice(i, A.length - j), 'del') + show(B.slice(i, B.length - j), 'ins');
}

// ---- importing Markdown: choose, look, back up, write drafts, settle the conflicts, check, undo
const LO_ST = {
  cree: ['Created', 'Créé'],
  modifie: ['Updated', 'Mis à jour'],
  identique: ['Already here', 'Déjà importé'],
  conflit: ['This file changed since its last import', 'Ce fichier a changé depuis son dernier import'],
  doublon: ['A page of that name exists', 'Une page de ce nom existe'],
  laisse: ['Left alone', 'Laissé de côté'],
  refuse: ['Refused', 'Refusé'],
};
function loImpHtml() {
  const m = LO.imp,
    where = m.camp ? (loCampOf(m.camp) || {}).name : L2('the world of Luparis', 'le monde de Luparis'),
    count = k => m.files.filter(f => f.status === k).length;
  let h = `<div class="jr-note"><h3>${L2('Import Markdown files', 'Importer des fichiers Markdown')} · ${esc(where)}</h3>`;
  if (m.step === 'choose')
    h += `<p>${L2('Your files are only read, never changed nor deleted. Everything comes in as a hidden draft; nothing becomes canon by itself.', 'Tes fichiers sont seulement lus, jamais modifiés ni supprimés. Tout arrive en brouillon caché ; rien ne devient canon tout seul.')}</p><div class="row"><label class="btn"><input type="file" id="lo_dir" webkitdirectory multiple class="vh"><span>${L2('Choose a folder', 'Choisir un dossier')}</span></label><label class="btn"><input type="file" id="lo_files" accept=".md,.markdown,text/markdown" multiple class="vh"><span>${L2('Choose files', 'Choisir des fichiers')}</span></label>${loBtn('impclose', L2('Close', 'Fermer'))}</div>${
      m.past.length
        ? `<h4>${L2('Previous imports', 'Imports précédents')}</h4><ul class="lo-rev">${m.past.map(p => `<li><span>${esc(jrDate(p.created_at))} · ${esc(p.label || '')} · ${{ en_cours: L2('not finished', 'pas terminé'), verifie: L2('verified', 'vérifié'), annule: L2('undone', 'annulé') }[p.status] || ''}</span>${p.status === 'annule' ? '' : loSure('undo:' + p.id, L2('Undo', 'Annuler'), L2('Undo this import?', 'Annuler cet import ?'))}</li>`).join('')}</ul>`
        : ''
    }`;
  else if (m.step === 'look') {
    const n = m.files.filter(f => f.on).length;
    h += `<p>${L2(`Files read: ${m.files.length}, ticked: ${n}.`, `Fichiers lus : ${m.files.length}, cochés : ${n}.`)}${m.skipped ? ' ' + L2(`Left out, not Markdown: ${m.skipped}.`, `Écartés car pas en Markdown : ${m.skipped}.`) : ''} ${L2('Brainstorms, drop boxes and archives are not ticked; if you tick one, it comes in as a hypothesis.', 'Les brainstormings, boîtes de dépôt et archives ne sont pas cochés ; si tu en coches un, il arrive en hypothèse.')}</p><label>${L2('Nature when the file does not say', 'Nature quand le fichier ne la dit pas')} <select id="lo_nat">${loOpts(LORE_NATURES, m.nature)}</select></label><ul class="lo-files">${m.files
      .map(
        (f, i) =>
          `<li><label class="lo-check"><input type="checkbox" data-lofile="${i}"${f.on ? ' checked' : ''}${f.problem ? ' disabled' : ''}> <span><b>${esc(f.article.title || f.path)}</b> <span class="small muted">${esc(f.path)}</span>${f.problem ? ` <span class="lo-warn">${f.problem === 'size' ? L2('too long', 'trop long') : L2('no title', 'sans titre')}</span>` : ''}${f.brainstorm ? ` <span class="lo-warn">${L2('brainstorm or archive', 'brainstorming ou archive')}</span>` : ''}${f.same ? ` <span class="lo-warn">${L2('a page of that name exists', 'une page de ce nom existe')}</span>` : ''}</span></label></li>`,
      )
      .join(
        '',
      )}</ul><div class="row">${n ? loBtn('imprun', L2(`Download a backup, then import ${n}`, `Télécharger une sauvegarde, puis importer ${n}`), 'go') : ''}${loBtn('impclose', L2('Close', 'Fermer'))}</div>`;
  } else {
    const open = m.files.map((f, i) => [f, i]).filter(([f]) => f.status === 'conflit' || f.status === 'doublon');
    h += `<p aria-live="polite">${
      m.step === 'run'
        ? L2(`Importing… ${m.at} / ${m.total}`, `Import en cours… ${m.at} / ${m.total}`)
        : ['cree', 'modifie', 'identique', 'laisse', 'refuse']
            .filter(count)
            .map(k => `${loL(LO_ST, k)} : ${count(k)}`)
            .join(' · ')
    }</p>`;
    if (m.step === 'settle' && open.length)
      h += `<h4>${L2('To settle', 'À trancher')}</h4><ul class="lo-files">${open.map(([f, i]) => `<li><b>${esc(f.article.title)}</b> <span class="small muted">${esc(f.path)}</span><br>${esc(loL(LO_ST, f.status))}<div class="row">${loBtn('set:update:' + i, L2('Replace the page’s text', 'Remplacer le texte de la page'))}${loBtn('set:force:' + i, L2('Make a second page', 'Créer une deuxième page'))}${loBtn('set:skip:' + i, L2('Leave it', 'Laisser'))}</div></li>`).join('')}</ul>`;
    const bad = m.files.filter(f => f.status === 'refuse');
    if (bad.length)
      h += `<ul class="small">${bad.map(f => `<li>${esc(f.path)} : ${esc(f.why || '')}</li>`).join('')}</ul>`;
    if (m.step === 'settle')
      h += `<div class="row">${open.length ? '' : loBtn('impend', L2('Check and finish', 'Vérifier et terminer'), 'go')}${loSure('undo:' + m.id, L2('Undo this import', 'Annuler cet import'), L2('Undo it?', 'L’annuler ?'))}</div>`;
    if (m.step === 'end')
      h += `<p><b>${L2('Verified: every text reads back exactly as it was written. Your own files have not moved.', 'Vérifié : chaque texte se relit exactement comme il a été écrit. Tes fichiers n’ont pas bougé.')}</b></p><div class="row">${loSure('undo:' + m.id, L2('Undo this import', 'Annuler cet import'), L2('Undo it?', 'L’annuler ?'))}${loBtn('impclose', L2('Close', 'Fermer'), 'go')}</div>`;
  }
  return h + '</div>';
}
function loSave(name, bytes, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
// everything this account may read there, in one .zip of Markdown files (and one JSON with states and sources)
async function loExport(camp, tag) {
  const l = await loRpc('lore_export', { p_campaign: camp || null });
  if (!l) return '';
  const at = new Date().toISOString(),
    zip = zipStore(loreExportFiles(Array.isArray(l) ? l : [], { date: at, campaign_id: camp || null }));
  loSave(`luparis-${tag}-${at.slice(0, 16).replace(/[T:]/g, '-')}.zip`, zip, 'application/zip');
  return sha256Hex(zip);
}
async function loImpRead(files) {
  const m = LO.imp,
    all = [...files],
    md = all.filter(f => /\.(md|markdown)$/i.test(f.name)).slice(0, 1000);
  m.skipped = all.length - md.length;
  m.files = [];
  for (const f of md) {
    const rel = f.webkitRelativePath || '',
      path = rel.includes('/') ? rel.slice(rel.indexOf('/') + 1) : f.name,
      big = f.size > 1200000,
      x = loreFromFile(path, big ? '' : await f.text(), m.nature);
    if (big) x.problem = 'size';
    x.same = LO.list.some(
      a => !a.deleted_at && (a.campaign_id || '') === m.camp && loreKey(a.title) === loreKey(x.article.title),
    );
    x.on = !x.problem && !x.brainstorm;
    m.files.push(x);
  }
  m.files.sort((a, b) => a.path.localeCompare(b.path, lang, { numeric: true }));
  m.step = m.files.length ? 'look' : 'choose';
  if (!m.files.length) LO.msg = L2('No Markdown file there.', 'Aucun fichier Markdown ici.');
}
async function loImpOne(f, more = {}) {
  const r = await loRpc('lore_import_file', {
    p_import: LO.imp.id,
    p: { path: f.path, raw: f.raw, article: f.article, nature: f.nature, meta: f.meta, ...more },
  });
  if (!r) {
    f.status = LO.err && LO.err.code === 'PT409' && more.mode === 'update' ? 'conflit' : 'refuse';
    f.why = LO.msg;
    return;
  }
  Object.assign(f, { status: r.status, hit: r.id, rev: r.rev });
  LO.msg = '';
}
async function loImpRun() {
  const m = LO.imp,
    todo = m.files.filter(f => f.on);
  const sha = await loExport(m.camp, 'sauvegarde-encyclopedie');
  if (!sha) return;
  const id = await loRpc('lore_import_begin', {
    p_campaign: m.camp || null,
    p_label: L2('Markdown files', 'Fichiers Markdown') + ' (' + todo.length + ')',
    p_backup_sha256: sha,
  });
  if (!id) return;
  Object.assign(m, { id, files: todo, step: 'run', total: todo.length, at: 0 });
  for (const f of todo) {
    if (LO.imp !== m) return; // the account changed
    await loImpOne(f);
    m.at++;
    if (m.at % 5 === 0) loRender();
  }
  m.step = 'settle';
  await loList();
}
async function loImpOpen() {
  LO.view = '';
  LO.imp = { step: 'choose', camp: LO.camp, files: [], past: [], nature: 'hypothese', skipped: 0 };
  LO.edit = LO.hist = null;
  const q = CLOUD.sb.from('lore_imports').select('id, campaign_id, label, status, created_at');
  const r = await q;
  LO.imp.past = ((r && r.data) || [])
    .filter(p => (p.campaign_id || '') === LO.camp)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 8);
}

function loRender() {
  const show = !!(LO.me && CLOUD.user && LO.uid === CLOUD.user.id);
  loBox.hidden = loGo.hidden = !show;
  loGo.textContent = L2('Encyclopedia', 'Encyclopédie');
  if (!show) {
    loBox.innerHTML = '';
    lgForget();
    return;
  }
  const w = loCanWrite(),
    a = LO.art;
  const head = `<div class="jr-head"><h2>${L2('Encyclopedia', 'Encyclopédie')}</h2><label><span class="vh">${L2('Seen from', 'Vue depuis')}</span><select id="lo_camp"><option value="">${L2('World of Luparis', 'Monde de Luparis')}</option>${LO.me.campaigns.map(c => `<option value="${esc(c.id)}"${c.id === LO.camp ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${w ? loBtn('new', L2('+ New page', '+ Nouvelle page'), 'go') + loBtn('import', L2('Import', 'Importer')) + loBtn('export', L2('Export', 'Exporter')) : ''}${loBtn('graph', lgOn() ? L2('List of pages', 'Liste des pages') : L2('Graph', 'Graphe'))}<button type="button" data-lo="reload" aria-label="${L2('Reload the encyclopedia', 'Recharger l’encyclopédie')}">↻</button></div>`;
  const main = LO.imp
    ? loImpHtml()
    : LO.edit
      ? loFormHtml(LO.edit)
      : a && LO.hist
        ? loHistHtml(a)
        : a
          ? loPageHtml(a)
          : `<p>${L2('Choose a page, or follow the links from one to the next.', 'Choisis une page, ou suis les liens de l’une à l’autre.')}</p>`;
  loBox.innerHTML =
    head +
    (LO.msg ? `<p class="small jr-msg" role="status">${esc(LO.msg)}</p>` : '') +
    (lgOn()
      ? `<div class="lg">${lgHtml()}</div>`
      : `<div class="jr-cols">${loSide()}<div class="jr-main">${main}</div></div>`);
  lgMount();
}
const loEdit = a => ({
  id: a.id || '',
  rev: a.rev || 0,
  title: a.title || '',
  folder: a.folder || '',
  kind: a.kind || 'autre',
  summary: a.summary || '',
  body: a.body || '',
  tags: (a.tags || []).join(', '),
  aliases: (a.aliases || []).join(', '),
});
const loWords = s =>
  s
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);
async function loSubmit() {
  const e = LO.edit,
    p = {
      title: e.title.trim(),
      folder: e.folder,
      kind: e.kind,
      summary: e.summary,
      body: e.body,
      tags: loWords(e.tags),
      aliases: loWords(e.aliases),
    };
  const r = e.id
    ? await loRpc('lore_update', { p_id: e.id, p_rev: e.rev, p })
    : await loRpc('lore_create', { p_campaign: LO.camp || null, p });
  if (r) return loAfter(r, L2('Page saved.', 'Page enregistrée.'));
  if (e.id && LO.err && LO.err.code === 'PT409') {
    // someone saved meanwhile: this text stays in the editor; saving again puts it above theirs, kept in the history
    const cur = await loRpc('lore_get', { p_id: e.id });
    if (cur && cur.id) e.rev = cur.rev;
    LO.msg = L2(
      'Someone changed this page while you were writing. Your text is still here; saving again keeps it (their version stays in the history).',
      'Quelqu’un a modifié cette page pendant que tu écrivais. Ton texte est toujours là ; enregistre à nouveau pour le garder (sa version reste dans l’historique).',
    );
  }
}
function loFollow(name) {
  const hit = loTarget(name);
  if (hit) return loDo(() => loOpen(hit.id));
  if (!loCanWrite()) return;
  LO.edit = loEdit({ title: name.replace(/[[\]|]/g, ''), folder: LO.art ? LO.art.folder : '' });
  LO.hist = LO.imp = null;
  loRender();
  loBox.querySelector('[name=body]').focus();
}
const LO_ACT = {
  reload: loLoad,
  graph: async () => {
    if (LO.view === 'graph') return void (LO.view = '');
    if (LO.imp && LO.imp.step !== 'choose' && LO.imp.step !== 'end')
      return void (LO.msg = L2('Finish what is open first.', 'Termine d’abord ce qui est ouvert.'));
    LO.imp = LO.hist = null;
    LO.view = 'graph';
    await lgLoad();
    const i = LO.art ? LG.nodes.findIndex(n => n.id === LO.art.id) : -1;
    if (i >= 0 && LG.show[i]) LG.pick = i; // the page that was open is marked
  },
  new: () => {
    LO.view = '';
    LO.edit = loEdit({ folder: LO.art && !LO.art.deleted_at ? LO.art.folder : '' });
    LO.hist = LO.imp = null;
  },
  edit: () => (LO.edit = loEdit(LO.art)),
  cancel: () => (LO.edit = null),
  close: () => (LO.hist = null),
  hist: async () => {
    const h = await loRpc('lore_history', { p_id: LO.art.id });
    LO.hist = Array.isArray(h) ? h : null;
  },
  back: async n =>
    loAfter(
      await loRpc('lore_revert', { p_id: LO.art.id, p_rev: LO.art.rev, p_to: Number(n) }),
      L2('Text taken back.', 'Texte repris.'),
    ),
  trash: async () =>
    loAfter(
      await loRpc('lore_trash', { p_id: LO.art.id, p_rev: LO.art.rev }),
      L2('Page put in the bin.', 'Page mise à la corbeille.'),
    ),
  untrash: async () =>
    loAfter(
      await loRpc('lore_trash', { p_id: LO.art.id, p_rev: LO.art.rev, p_restore: true }),
      L2('Page taken back from the bin.', 'Page sortie de la corbeille.'),
    ),
  map: () => wkSeeOnMap(LO.art.title),
  rev: async (c, g) => {
    const on = !(LO.art.reveals || []).some(r => r.campaign_id === c && (r.group_id || '') === g);
    if (await loRpc('lore_reveal', { p_id: LO.art.id, p_campaign: c, p_group: g || null, p_on: on })) {
      await loOpen(LO.art.id);
      LO.msg = on ? L2('Revealed.', 'Révélé.') : L2('Hidden again.', 'Caché à nouveau.');
    }
  },
  yes: async id =>
    (await loRpc('lore_decide', { p_proposal: id, p_accept: true })) &&
    loAfter(LO.art, L2('Change accepted.', 'Modification acceptée.')),
  no: async id =>
    (await loRpc('lore_decide', { p_proposal: id, p_accept: false })) &&
    loAfter(LO.art, L2('Change declined.', 'Modification refusée.')),
  export: async () => {
    if (await loExport(LO.camp, 'encyclopedie')) LO.msg = L2('Export downloaded.', 'Export téléchargé.');
  },
  import: loImpOpen,
  impclose: () => (LO.imp = null),
  imprun: loImpRun,
  set: async (how, i) => {
    const f = LO.imp.files[Number(i)];
    if (how === 'skip') f.status = 'laisse';
    else await loImpOne(f, how === 'force' ? { force: true } : { mode: 'update', article_id: f.hit, rev: f.rev });
  },
  impend: async () => {
    const m = LO.imp,
      r = await loRpc('lore_import_finish', {
        p_import: m.id,
        p_expected: m.files.filter(f => f.status === 'cree' || f.status === 'modifie').length,
      });
    if (r && r.status === 'verifie') m.step = 'end';
    else if (r)
      LO.msg = L2(
        `Not verified: ${r.ecrits} written, ${r.attendus} expected, ${r.illisibles} different. Undo it, your files are intact.`,
        `Pas vérifié : ${r.ecrits} écrits, ${r.attendus} attendus, ${r.illisibles} différents. Annule-le, tes fichiers sont intacts.`,
      );
    await loList();
  },
  undo: async id => {
    const r = await loRpc('lore_import_undo', { p_import: id });
    if (!r) return;
    await loList();
    await loImpOpen();
    LO.msg =
      L2(`Import undone, pages concerned: ${r.annules}.`, `Import annulé, pages concernées : ${r.annules}.`) +
      (r.gardes.length
        ? ' ' +
          L2('Changed since, so kept: ', 'Modifiées depuis, donc gardées : ') +
          r.gardes.map(x => x.title).join(', ')
        : '');
  },
};
const LO_TWICE = /^(trash$|undo:|rev:)/;

loBox.addEventListener('click', ev => {
  const l = ev.target.closest('[data-lolink]');
  if (l) {
    ev.preventDefault();
    if (!LO.edit && !LO.busy) loFollow(l.dataset.lolink);
    return;
  }
  const s = ev.target.closest('[data-losel]');
  if (s) {
    if (LO.edit) {
      LO.msg = L2('Save or cancel the page being written first.', 'Enregistre ou annule d’abord la page en cours.');
      return loRender();
    }
    if (LO.imp && LO.imp.step !== 'choose') return;
    return loDo(() => loOpen(s.dataset.losel));
  }
  const b = ev.target.closest('[data-lo]');
  if (!b || LO.busy) return;
  const k = b.dataset.lo,
    [name, ...args] = k.split(':');
  if (!Object.hasOwn(LO_ACT, name)) return;
  const hiding =
    name === 'rev' &&
    LO.art &&
    (LO.art.reveals || []).some(r => r.campaign_id === args[0] && (r.group_id || '') === args[1]);
  if (LO_TWICE.test(k) && !hiding && LO.sure !== k) {
    LO.sure = k;
    loRender();
    const again = [...loBox.querySelectorAll('[data-lo]')].find(x => x.dataset.lo === k);
    if (again) again.focus();
    return;
  }
  if (LO.edit && /^(new|import|reload|export|graph)$/.test(name)) {
    LO.msg = L2('Save or cancel the page being written first.', 'Enregistre ou annule d’abord la page en cours.');
    return loRender();
  }
  loDo(() => LO_ACT[name](...args));
});
loBox.addEventListener('submit', ev => {
  ev.preventDefault();
  if (LO.busy) return;
  const f = ev.target;
  if (f.id === 'lo_form') return loDo(loSubmit);
  if (f.id === 'lo_status') {
    const d = new FormData(f);
    return loDo(async () =>
      loAfter(
        await loRpc('lore_set_status', {
          p_id: LO.art.id,
          p_rev: LO.art.rev,
          p_review: d.get('review'),
          p_nature: d.get('nature'),
          p_audience: d.get('audience'),
        }),
        L2('Applied.', 'Appliqué.'),
      ),
    );
  }
  if (f.dataset.logroup) {
    const d = new FormData(f),
      c = f.dataset.logroup;
    return loDo(async () => {
      const sb = CLOUD.sb,
        g = await sb
          .from('campaign_groups')
          .insert({ campaign_id: c, name: String(d.get('n')).trim() })
          .select('id')
          .single();
      if (g.error || !g.data) return void (LO.msg = loWhy(g.error));
      const us = d.getAll('u');
      if (us.length) {
        const r = await sb
          .from('campaign_group_members')
          .insert(us.map(u => ({ group_id: g.data.id, campaign_id: c, user_id: u })));
        if (r.error) LO.msg = loWhy(r.error);
      }
      const m = LO.msg;
      await loOpen(LO.art.id);
      LO.msg = m || L2('Group created.', 'Groupe créé.');
    });
  }
});
let loQT = 0;
loBox.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'lo_q') {
    LO.q = t.value;
    clearTimeout(loQT);
    loQT = setTimeout(async () => {
      const q = LO.q.trim(),
        r = q ? await loRpc('lore_search', { p_q: q, p_campaign: LO.camp || null, p_limit: 30 }) : null;
      if (LO.q.trim() !== q) return;
      LO.hits = q ? (Array.isArray(r) ? r : []) : null;
      const side = loBox.querySelector('.jr-side'),
        old = $('lo_q');
      if (!side || !old) return;
      // only the list is drawn again: the field keeps its focus, a page being written is not touched
      const pos = old.selectionStart,
        had = document.activeElement === old;
      side.outerHTML = loSide();
      if (had) {
        $('lo_q').focus();
        $('lo_q').setSelectionRange(pos, pos);
      }
    }, 250);
  } else if (LO.edit && t.form && t.form.id === 'lo_form' && t.name in LO.edit) {
    LO.edit[t.name] = t.value;
    if (t.name === 'body') $('lo_prev').innerHTML = loHtml(t.value);
  }
});
loBox.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'lo_camp') {
    if (LO.edit || LO.busy || (LO.imp && LO.imp.step !== 'choose')) {
      LO.msg = L2('Finish what is open first.', 'Termine d’abord ce qui est ouvert.');
      return loRender();
    }
    LO.camp = t.value;
    lsSet(LORE_CAMP, LO.camp);
    LO.sel = LO.q = LO.filter = '';
    LO.art = LO.hits = LO.hist = LO.imp = null;
    loDo(loList);
  } else if (t.id === 'lo_f') {
    LO.filter = t.value;
    loRender();
  } else if (t.id === 'lo_dir' || t.id === 'lo_files') {
    const files = [...t.files];
    loDo(() => loImpRead(files));
  } else if (t.id === 'lo_nat') {
    const m = LO.imp;
    m.nature = t.value;
    m.files = m.files.map(f => ({ ...f, nature: loreFromFile(f.path, f.raw, m.nature).nature }));
  } else if (t.dataset.lofile) {
    LO.imp.files[Number(t.dataset.lofile)].on = t.checked;
    loRender();
    const again = loBox.querySelector(`[data-lofile="${t.dataset.lofile}"]`);
    if (again) again.focus();
  }
});
loBox.addEventListener(
  'toggle',
  ev => {
    const d = ev.target;
    if (d.dataset && d.dataset.lodir !== undefined) LO.shut[d.open ? 'delete' : 'add'](d.dataset.lodir);
  },
  true,
);
loBox.addEventListener('keydown', ev => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's' && LO.edit) {
    ev.preventDefault();
    loBox.querySelector('#lo_form').requestSubmit();
  }
});
loGo.addEventListener('click', ev => {
  ev.preventDefault();
  loBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
});
// nothing written is lost by closing the tab without a word
window.addEventListener('beforeunload', ev => {
  if (LO.edit || (LO.imp && LO.imp.step === 'run')) ev.preventDefault();
});
document.addEventListener('play-labels', () => loRender());
window.addEventListener('hashchange', () => setTimeout(() => loShown() && !LO.me && loLoad()));
// signed in, signed out, another account: the campaigns are read again, and so is this
wrap('campLoad', async (next, ...args) => {
  const r = await next(...args);
  if (!CLOUD.user || CLOUD.user.id !== LO.uid) await loLoad();
  else if (loShown() && !LO.edit && !LO.imp && !LO.busy) await loLoad();
  return r;
});
