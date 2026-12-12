// ---- WEB-022: the players' Wiki, under the world map in the World view (#wiki and the old #journal open it) ----
// Fred, 12 December: the World view works like LegendKeeper (the lore, the places, the characters beside the map):
// a town or a named flag opens its page (same name as the page's last part), a page opens its place on the map.
// Fred, 10 December 2026: a « Wiki » page like Obsidian or LegendKeeper, that the players fill as they want.
// It is the former players' journal (Fred, 6 December: like a wiki), same online pages: every member of an
// online campaign (players and GMs) adds, edits and deletes every page; each change keeps the previous version
// (journal_history, written by the database), deleted pages go to a bin anyone restores from. Reachable outside
// the sessions, from any device. Rules and history are the database's (supabase/migrations/…_journal_joueurs.sql).
// « Folder/Page » titles make the tree; [[Page]] links, backlinks. Pages are written in a small Markdown (wkMd)
// built on escaped text: a page never carries HTML of its own. This is not the GM's private campaign journal
// (63-campaign-journal.js).
const JR_CAMP = 'luparis-journal-camp';
const JR = {
  camp: '',
  list: [],
  sel: '',
  edit: null,
  q: '',
  bin: false,
  hist: null,
  msg: '',
  busy: false,
  t: 0,
  shut: new Set(),
};

const jrShown = () => typeof activeView === 'function' && activeView() === 'monde';
const jrWho = u => (u && CAMP.names[u]) || L2('someone', 'quelqu’un');
const jrDate = d => (d ? new Date(d).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' }) : '');
const jrCamps = () => (CLOUD.user ? campMine().filter(c => !c.archived) : []);
function jrCampNow() {
  const list = jrCamps();
  if (!list.some(c => c.id === JR.camp)) {
    const saved = lsGet(JR_CAMP, '');
    JR.camp = list.some(c => c.id === saved) ? saved : list[0] ? list[0].id : '';
  }
  return JR.camp;
}
async function jrLoad() {
  const camp = jrCampNow();
  if (!camp || !CLOUD.sb) {
    JR.list = [];
    return jrRender();
  }
  const { data, error } = await CLOUD.sb
    .from('journal_entries')
    .select('id, title, body, created_by, created_at, updated_by, updated_at, deleted_at, rev')
    .eq('campaign_id', camp);
  if (error) JR.msg = L2('Could not read the wiki.', 'Impossible de lire le wiki.');
  else JR.list = (data || []).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  jrRender();
}
async function jrRun(f, ok) {
  if (JR.busy || !CLOUD.sb) return null;
  JR.busy = true;
  JR.msg = '';
  let r;
  try {
    r = await f(CLOUD.sb);
  } catch (e) {
    r = { error: e };
  }
  JR.busy = false;
  if (r && r.error) JR.msg = L2('Refused: ', 'Refusé : ') + String(r.error.message || r.error).slice(0, 200);
  else if (ok) JR.msg = ok;
  return r;
}
// save the open editor: a new page, or a change made on the revision we read
async function jrSave() {
  const e = JR.edit;
  if (!e) return;
  const title = $('jr_title').value.trim().slice(0, 120),
    body = $('jr_body').value.slice(0, 20000);
  e.title = title;
  e.body = body;
  if (!title && !body.trim()) return;
  if (!e.id) {
    const r = await jrRun(sb =>
      sb.from('journal_entries').insert({ campaign_id: JR.camp, title, body }).select('id, rev').single(),
    );
    if (!r || r.error || !r.data) return jrRender();
    JR.sel = r.data.id;
    JR.edit = null;
    JR.msg = L2('Page saved.', 'Page enregistrée.');
    return jrLoad();
  }
  const r = await jrRun(sb =>
    sb.from('journal_entries').update({ title, body }).eq('id', e.id).eq('rev', e.rev).select('rev'),
  );
  if (!r || r.error) return jrRender();
  if (!r.data || !r.data.length) {
    // someone changed it meanwhile: keep this text in the editor, take their revision as the new base
    await jrLoad();
    const cur = JR.list.find(x => x.id === e.id);
    if (cur) e.rev = cur.rev;
    JR.msg = L2(
      'Someone changed this page while you were writing. Your text is still here; saving again keeps it (their version stays in the history).',
      'Quelqu’un a modifié cette page pendant que tu écrivais. Ton texte est toujours là ; enregistre à nouveau pour le garder (sa version reste dans l’historique).',
    );
    return jrRender();
  }
  JR.edit = null;
  JR.msg = L2('Page saved.', 'Page enregistrée.');
  jrLoad();
}

// ---- the Wiki's pages: « Folder/Page » titles make the tree, [[Page]] links, backlinks, a small Markdown ----
const wkKey = t =>
  String(t || '')
    .trim()
    .toLowerCase();
const wkLeaf = t => {
  const p = String(t || '').split('/');
  return p[p.length - 1].trim();
};
const wkName = x => (x && x.title) || L2('(untitled)', '(sans titre)');
// a [[link]] names a page by its whole title or by its last part (« [[Sanctoria]] » finds « Lieux/Sanctoria »)
function wkFind(name) {
  const k = wkKey(name),
    live = JR.list.filter(x => !x.deleted_at);
  return live.find(x => wkKey(x.title) === k) || live.find(x => wkKey(wkLeaf(x.title)) === k) || null;
}
const wkLinks = body => [...String(body || '').matchAll(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)].map(m => m[1].trim());
const wkBacklinks = cur =>
  JR.list.filter(x => !x.deleted_at && x.id !== cur.id && wkLinks(x.body).some(n => wkFind(n) === cur));
// inline marks, on text that is already escaped: links, code, bold, italics
function wkInline(t) {
  const codes = [];
  t = t.replace(/`([^`\n]+)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`);
  t = t.replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g, (m, n, lab) => {
    const name = n.trim(),
      hit = wkFind(
        name
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'"),
      );
    return `<a href="#wiki" class="wk-link${hit ? '' : ' wk-missing'}" data-wl="${name}"${hit ? '' : ` title="${L2('Page not written yet: click to write it', 'Page pas encore écrite : clique pour l’écrire')}"`}>${(lab || '').trim() || name}</a>`;
  });
  t = t.replace(
    /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  t = t.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[i]}</code>`);
}
// headings, lists, quotes, rules and code blocks; everything else is paragraphs (one line break kept)
function wkMd(src) {
  const lines = esc(src).replace(/\r/g, '').split('\n'),
    out = [];
  let para = [],
    list = null,
    quote = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(wkInline).join('<br>')}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.map(i => `<li>${wkInline(i)}</li>`).join('')}</${list.tag}>`);
    if (quote.length) out.push(`<blockquote>${quote.map(wkInline).join('<br>')}</blockquote>`);
    para = [];
    list = null;
    quote = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) {
      flush();
      const code = [];
      while (++i < lines.length && !/^```/.test(lines[i])) code.push(lines[i]);
      out.push(`<pre><code>${code.join('\n')}</code></pre>`);
      continue;
    }
    let m;
    if (!l.trim()) flush();
    else if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) {
      flush();
      const n = Math.min(m[1].length + 2, 6);
      out.push(`<h${n}>${wkInline(m[2])}</h${n}>`);
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
      flush();
      out.push('<hr>');
    } else if ((m = /^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/.exec(l))) {
      const tag = m[1] ? 'ol' : 'ul';
      if (para.length || quote.length || (list && list.tag !== tag)) flush();
      list = list || { tag, items: [] };
      list.items.push(m[2]);
    } else if ((m = /^&gt;\s?(.*)$/.exec(l))) {
      if (para.length || list) flush();
      quote.push(m[1]);
    } else {
      if (list || quote.length) flush();
      para.push(l);
    }
  }
  flush();
  return out.join('');
}
// the tree of pages: « a/b/c » puts the page c in the folder b of the folder a; folders stay open unless shut
function wkTree(pages) {
  const root = { dirs: new Map(), pages: [] };
  for (const x of pages) {
    const parts = String(x.title || '')
      .split('/')
      .map(s => s.trim())
      .filter(Boolean);
    let node = root,
      path = '';
    for (const d of parts.slice(0, -1)) {
      path += (path ? '/' : '') + d;
      const k = d.toLowerCase();
      if (!node.dirs.has(k)) node.dirs.set(k, { name: d, path, dirs: new Map(), pages: [] });
      node = node.dirs.get(k);
    }
    node.pages.push(x);
  }
  const by = (a, b) => a.localeCompare(b, lang, { sensitivity: 'base', numeric: true });
  const draw = node =>
    [...node.dirs.values()]
      .sort((a, b) => by(a.name, b.name))
      .map(
        d =>
          `<li><details data-wkdir="${esc(d.path)}"${JR.shut.has(d.path) ? '' : ' open'}><summary>${esc(d.name)}</summary><ul>${draw(d)}</ul></details></li>`,
      )
      .join('') +
    node.pages
      .sort((a, b) => by(wkLeaf(a.title) || '', wkLeaf(b.title) || ''))
      .map(
        x =>
          `<li><button type="button" data-jsel="${esc(x.id)}"${x.id === JR.sel ? ' aria-pressed="true"' : ''}>${esc(wkLeaf(x.title) || L2('(untitled)', '(sans titre)'))}</button></li>`,
      )
      .join('');
  return `<ul class="jr-list wk-tree">${draw(root)}</ul>`;
}
const wkHelp = () =>
  `<details class="wk-help"><summary>${L2('How to write', 'Comment écrire')}</summary><ul class="small"><li>${L2('<code>Places/Sanctoria</code> as a title puts the page in the folder Places.', '<code>Lieux/Sanctoria</code> en titre range la page dans le dossier Lieux.')}</li><li>${L2('<code>[[Sanctoria]]</code> links to a page; a link to a page not written yet is shown dotted: click it to write it.', '<code>[[Sanctoria]]</code> fait un lien vers une page ; un lien vers une page pas encore écrite est en pointillé : clique dessus pour l’écrire.')}</li><li><code># ${L2('Heading', 'Titre')}</code> · <code>**${L2('bold', 'gras')}**</code> · <code>*${L2('italics', 'italique')}*</code> · <code>- ${L2('list', 'liste')}</code> · <code>&gt; ${L2('quote', 'citation')}</code> · <code>---</code></li></ul></details>`;

function jrRender() {
  const B = $('jr_box');
  if (!B) return;
  const H = L2('Group wiki', 'Wiki du groupe');
  const msg = JR.msg ? `<p class="small jr-msg" aria-live="polite">${esc(JR.msg)}</p>` : '';
  if (!CLOUD.user) {
    B.innerHTML = `<h2>${H}</h2><p>${L2('The wiki lives online, shared by everyone in your campaign: each one writes what they want, as they want. Sign in to read and write it.', 'Le wiki est en ligne, partagé par toute ta campagne : chacun y écrit ce qu’il veut, comme il veut. Connecte-toi pour le lire et y écrire.')}</p><div class="row"><button type="button" class="go" data-jr="signin">${L2('Sign in', 'Se connecter')}</button></div>`;
    return;
  }
  const camps = jrCamps();
  if (!camps.length) {
    B.innerHTML = `<h2>${H}</h2><p class="small">${L2('You are in no online campaign yet: the owner sends you an invitation link (Options tab).', 'Tu n’es dans aucune campagne en ligne pour l’instant : le propriétaire t’envoie un lien d’invitation (onglet Options).')}</p>`;
    return;
  }
  const dis = JR.busy ? ' disabled' : '',
    live = JR.list.filter(x => !x.deleted_at),
    bin = JR.list.filter(x => x.deleted_at),
    q = JR.q.trim().toLowerCase(),
    shown = (JR.bin ? bin : live).filter(x => !q || (x.title + '\n' + x.body).toLowerCase().includes(q));
  if (JR.sel && !JR.edit && !JR.list.some(x => x.id === JR.sel)) JR.sel = '';
  const head = `<div class="jr-head"><h2>${H}</h2>${
    camps.length > 1
      ? `<label><span class="vh">${L2('Campaign', 'Campagne')}</span><select id="jr_camp">${camps.map(c => `<option value="${esc(c.id)}"${c.id === JR.camp ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`
      : `<span class="small">${esc(camps[0].name)}</span>`
  }<button type="button" class="go" data-jr="new"${dis}>${L2('+ New page', '+ Nouvelle page')}</button><button type="button" data-jr="reload" aria-label="${L2('Reload', 'Recharger')}" title="${L2('Reload', 'Recharger')}">↻</button></div>`;
  // the side: search, the tree (or what the search finds, or the bin), the bin's switch
  const found = q || JR.bin;
  const list = !shown.length
    ? `<p class="small">${JR.bin ? L2('The bin is empty.', 'La corbeille est vide.') : q ? L2('No page matches.', 'Aucune page ne correspond.') : L2('No page yet. Write the first one: a place, a character, what you want to do next.', 'Aucune page pour l’instant. Écris la première : un lieu, un personnage, ce que vous voulez faire ensuite.')}</p>`
    : found
      ? `<ul class="jr-list wk-found">${shown.map(x => `<li><button type="button" data-jsel="${esc(x.id)}"${x.id === JR.sel ? ' aria-pressed="true"' : ''}><b>${esc(wkName(x))}</b><span class="small">${esc(jrWho(x.updated_by))} · ${esc(jrDate(x.updated_at))}</span></button></li>`).join('')}</ul>`
      : wkTree(shown);
  const side = `<nav class="jr-side wk-side" aria-label="${L2('Wiki pages', 'Pages du wiki')}"><label class="jr-q"><span class="vh">${L2('Search the wiki', 'Chercher dans le wiki')}</span><input id="jr_q" type="search" value="${esc(JR.q)}" placeholder="${L2('Search…', 'Chercher…')}"></label>${list}<button type="button" class="wk-bin" data-jr="bin" aria-pressed="${JR.bin}">${L2('Bin', 'Corbeille')} (${bin.length})</button></nav>`;
  let main = '';
  const e = JR.edit,
    cur = JR.list.find(x => x.id === JR.sel);
  if (e)
    main = `<form id="jr_form" class="jr-edit"><label><span>${L2('Title', 'Titre')} <small class="muted">${L2('« Folder/Page » to file it in a folder', '« Dossier/Page » pour la ranger dans un dossier')}</small></span><input id="jr_title" maxlength="120" value="${esc(e.title)}"></label><div class="wk-split"><label><span>${L2('Page', 'Page')}</span><textarea id="jr_body" rows="16" maxlength="20000" spellcheck="true">${esc(e.body)}</textarea></label><div><span class="small muted">${L2('Preview', 'Aperçu')}</span><div class="jr-body wk-md" id="wk_prev">${wkMd(e.body)}</div></div></div>${wkHelp()}<div class="row"><button type="submit" class="go"${dis}>${L2('Save', 'Enregistrer')}</button><button type="button" data-jr="cancel">${L2('Cancel', 'Annuler')}</button></div></form>`;
  else if (cur && JR.hist)
    main = `<div class="jr-note"><h3>${esc(wkName(cur))} · ${L2('history', 'historique')}</h3>${
      JR.hist.length
        ? `<ol class="jr-hist">${JR.hist.map(h => `<li><details><summary>${esc(jrDate(h.edited_at))} · ${esc(jrWho(h.edited_by))}${h.deleted_at ? ` · ${L2('in the bin', 'dans la corbeille')}` : ''} · <b>${esc(h.title || L2('(untitled)', '(sans titre)'))}</b></summary><div class="jr-body wk-md">${wkMd(h.body)}</div><button type="button" data-jrest="${esc(String(h.id))}"${dis}>${L2('Restore this version', 'Rétablir cette version')}</button></details></li>`).join('')}</ol>`
        : `<p class="small">${L2('No earlier version.', 'Aucune version précédente.')}</p>`
    }<div class="row"><button type="button" data-jr="close">${L2('Back to the page', 'Retour à la page')}</button></div></div>`;
  else if (cur) {
    const parts = String(cur.title || '')
        .split('/')
        .map(s => s.trim())
        .filter(Boolean),
      back = wkBacklinks(cur);
    main = `<article class="jr-note">${parts.length > 1 ? `<p class="small muted wk-crumbs">${parts.slice(0, -1).map(esc).join(' › ')}</p>` : ''}<h3>${esc(wkLeaf(cur.title) || L2('(untitled)', '(sans titre)'))}</h3><p class="small">${L2('Written by', 'Écrite par')} ${esc(jrWho(cur.created_by))} · ${esc(jrDate(cur.created_at))}${cur.rev ? ` · ${L2('changed by', 'modifiée par')} ${esc(jrWho(cur.updated_by))} · ${esc(jrDate(cur.updated_at))}` : ''}</p><div class="jr-body wk-md">${wkMd(cur.body)}</div><div class="row">${
      cur.deleted_at
        ? `<button type="button" class="go" data-jr="restore"${dis}>${L2('Take back from the bin', 'Sortir de la corbeille')}</button>`
        : `<button type="button" class="go" data-jr="edit"${dis}>${L2('Edit', 'Modifier')}</button><button type="button" data-jr="del"${dis}>${L2('Put in the bin', 'Mettre à la corbeille')}</button>`
    }<button type="button" data-jr="hist">${L2('History', 'Historique')}</button>${
      wPlaceByName(wkLeaf(cur.title))
        ? `<button type="button" data-wkmap="${esc(wkLeaf(cur.title))}">${L2('See on the map', 'Voir sur la carte')}</button>`
        : ''
    }</div>${
      back.length
        ? `<section class="wk-back"><h4>${L2('Pages that link here', 'Pages qui mènent ici')}</h4><ul>${back.map(x => `<li><button type="button" class="linkish" data-jsel="${esc(x.id)}">${esc(wkName(x))}</button></li>`).join('')}</ul></section>`
        : ''
    }</article>`;
  } else {
    const recent = live
      .slice()
      .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
      .slice(0, 6);
    main = `<p>${L2('Everyone in the campaign writes what they want, as they want, and changes every page; nothing is lost: each change keeps the previous version.', 'Toute la campagne écrit ce qu’elle veut, comme elle veut, et modifie chaque page ; rien ne se perd : chaque changement garde la version précédente.')}</p>${
      recent.length
        ? `<h4>${L2('Last changes', 'Derniers changements')}</h4><ul class="wk-recent">${recent.map(x => `<li><button type="button" class="linkish" data-jsel="${esc(x.id)}">${esc(wkName(x))}</button> <span class="small muted">${esc(jrWho(x.updated_by))} · ${esc(jrDate(x.updated_at))}</span></li>`).join('')}</ul>`
        : ''
    }${wkHelp()}`;
  }
  B.innerHTML = head + msg + `<div class="jr-cols">${side}<div class="jr-main">${main}</div></div>`;
}
// open a page by name (a [[link]]), or start writing it when it does not exist yet
function wkOpen(name) {
  if (!CLOUD.user || !jrCamps().length) return jrRender();
  const hit = wkFind(name);
  JR.hist = null;
  JR.msg = '';
  JR.bin = false;
  if (hit) {
    JR.sel = hit.id;
    return jrRender();
  }
  JR.edit = { id: '', rev: 0, title: name, body: '' };
  jrRender();
  $('jr_body').focus();
}

$('jr_box').addEventListener('click', async ev => {
  const wm = ev.target.closest('[data-wkmap]');
  if (wm) return wkSeeOnMap(wm.dataset.wkmap);
  const wl = ev.target.closest('[data-wl]');
  if (wl) {
    ev.preventDefault();
    if (!JR.edit) wkOpen(wl.dataset.wl);
    return;
  }
  const s = ev.target.closest('[data-jsel]');
  if (s) {
    if (JR.edit) return;
    JR.sel = s.dataset.jsel;
    JR.hist = null;
    JR.msg = '';
    return jrRender();
  }
  const rs = ev.target.closest('[data-jrest]');
  if (rs) {
    const h = (JR.hist || []).find(x => String(x.id) === rs.dataset.jrest);
    if (!h) return;
    const r = await jrRun(
      sb =>
        sb
          .from('journal_entries')
          .update({ title: h.title, body: h.body, deleted_at: null })
          .eq('id', JR.sel)
          .select('rev'),
      L2('Version restored.', 'Version rétablie.'),
    );
    JR.hist = null;
    if (r) jrLoad();
    return;
  }
  const b = ev.target.closest('[data-jr]');
  if (!b) return;
  const k = b.dataset.jr,
    cur = JR.list.find(x => x.id === JR.sel);
  if (k === 'signin') return cloudDialog();
  if (k === 'reload') return jrLoad();
  if (k === 'bin') {
    JR.bin = !JR.bin;
    JR.sel = '';
    JR.hist = null;
    return jrRender();
  }
  if (k === 'new') {
    // a new page starts in the folder of the page on screen
    const at = cur && !cur.deleted_at ? String(cur.title || '') : '',
      dir = at.includes('/') ? at.slice(0, at.lastIndexOf('/') + 1) : '';
    JR.edit = { id: '', rev: 0, title: dir, body: '' };
    JR.bin = false;
    jrRender();
    return $('jr_title').focus();
  }
  if (k === 'cancel') {
    JR.edit = null;
    return jrRender();
  }
  if (k === 'close') {
    JR.hist = null;
    return jrRender();
  }
  if (!cur) return;
  if (k === 'edit') {
    JR.edit = { id: cur.id, rev: cur.rev, title: cur.title, body: cur.body };
    jrRender();
    return $('jr_body').focus();
  }
  if (k === 'del' || k === 'restore') {
    const r = await jrRun(
      sb =>
        sb
          .from('journal_entries')
          .update({ deleted_at: k === 'del' ? new Date().toISOString() : null })
          .eq('id', cur.id)
          .select('rev'),
      k === 'del'
        ? L2(
            'Note put in the bin: anyone can take it back.',
            'Note mise à la corbeille : n’importe qui peut l’en sortir.',
          )
        : L2('Note taken back from the bin.', 'Note sortie de la corbeille.'),
    );
    if (r) {
      JR.bin = false;
      if (k === 'del') JR.sel = '';
      jrLoad();
    }
    return;
  }
  if (k === 'hist') {
    const r = await jrRun(sb =>
      sb.from('journal_history').select('id, title, body, deleted_at, edited_by, edited_at').eq('entry_id', cur.id),
    );
    JR.hist = r && !r.error ? (r.data || []).sort((a, b) => b.id - a.id) : null;
    jrRender();
  }
});
$('jr_box').addEventListener('submit', ev => {
  if (ev.target.id !== 'jr_form') return;
  ev.preventDefault();
  jrSave();
});
$('jr_box').addEventListener('input', ev => {
  if (ev.target.id === 'jr_q') {
    JR.q = ev.target.value;
    const pos = ev.target.selectionStart;
    jrRender();
    const q = $('jr_q');
    q.focus();
    q.setSelectionRange(pos, pos);
  } else if (JR.edit && ev.target.id === 'jr_title') JR.edit.title = ev.target.value;
  else if (JR.edit && ev.target.id === 'jr_body') {
    JR.edit.body = ev.target.value;
    const pv = $('wk_prev');
    if (pv) pv.innerHTML = wkMd(JR.edit.body);
  }
});
// a folder shut stays shut while the page is open; Ctrl+S saves the page being written
$('jr_box').addEventListener(
  'toggle',
  ev => {
    const d = ev.target.closest && ev.target.closest('[data-wkdir]');
    if (d && d === ev.target) JR.shut[d.open ? 'delete' : 'add'](d.dataset.wkdir);
  },
  true,
);
$('jr_box').addEventListener('keydown', ev => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's' && JR.edit) {
    ev.preventDefault();
    jrSave();
  }
});
$('jr_box').addEventListener('change', ev => {
  if (ev.target.id !== 'jr_camp') return;
  JR.camp = ev.target.value;
  lsSet(JR_CAMP, JR.camp);
  JR.sel = '';
  JR.edit = null;
  JR.hist = null;
  jrLoad();
});
// opened, back on the tab, every minute while it is on screen (never while someone writes)
function jrWake() {
  if (!jrShown()) return;
  if (JR.edit) return jrRender();
  jrLoad();
}
window.addEventListener('hashchange', () => setTimeout(jrWake));
// ---- the map and the wiki together (Fred, 12 December): a place and its page share a name
// a town or a named flag whose name is this one (the last part of a page's title), case and accents aside
function wPlaceByName(name) {
  const k = wPlaceKey(name);
  if (!k || typeof wBurgs === 'undefined') return null;
  const b = wBurgs.find(x => wPlaceKey(x.n) === k);
  if (b) return { x: b.x, y: b.y, show: () => wShow(b.g) };
  const p = (WST.pins || []).find(x => x.l && wPlaceKey(x.l) === k);
  return p ? { x: p.x, y: p.y, show: () => wShowPin(p.id) } : null;
}
function wPlaceKey(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}
const wkPlaceBtn = name =>
  `<button type="button" data-wkplace="${esc(name)}">${L2('Wiki page', 'Page du wiki')}</button>`;
function wkScroll() {
  requestAnimationFrame(() => $('jr_box').scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
// from a place's sheet: its page (written or to write), under the map
async function wkToWiki(name) {
  if (CLOUD.user && !JR.list.length) await jrLoad();
  wkOpen(name);
  wkScroll();
}
// from a page: back to the map, centred on the place, its sheet open
function wkSeeOnMap(name) {
  const p = wPlaceByName(name);
  if (!p) return;
  if (location.hash !== '#monde') history.replaceState(null, '', '#monde');
  wCenter(p.x, p.y, 300);
  p.show();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
// #wiki (the World view's « Wiki » button, old links): the World view, scrolled to the wiki
function wkFromHash() {
  if (/^#(wiki|journal)$/.test(location.hash)) setTimeout(wkScroll, 50);
}
window.addEventListener('hashchange', wkFromHash);
$('w_wiki').addEventListener('click', e => {
  // already on #wiki: no hashchange, scroll anyway
  if (location.hash === '#wiki') {
    e.preventDefault();
    wkScroll();
  }
});
wkFromHash();
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && jrWake());
setInterval(() => jrShown() && !JR.edit && document.visibilityState === 'visible' && jrLoad(), 60000);
document.addEventListener('play-labels', () => jrShown() && jrRender());
{
  // the campaigns arrive after the sign-in: then the journal can load
  const _cl = campLoad;
  campLoad = async function () {
    const r = await _cl.apply(this, arguments);
    if (jrShown()) jrWake();
    return r;
  };
}
setTimeout(jrWake);
