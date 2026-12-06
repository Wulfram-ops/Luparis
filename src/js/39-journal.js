// ---- WEB-022: the players' shared journal, Compendium tab › Journal (#journal) ----
// Fred, 6 December 2026: like a wiki. Every member of an online campaign (players and GMs) adds, edits and
// deletes every note of that campaign; each change keeps the previous version (journal_history, written by the
// database), deleted notes go to a bin anyone restores from. Reachable outside the sessions, from any device.
// Rules and history are the database's (supabase/migrations/…_journal_joueurs.sql). Note bodies are shown as
// text, never as HTML. This is not the GM's private campaign journal (63-campaign-journal.js).
const JR_CAMP = 'luparis-journal-camp';
const JR = { camp: '', list: [], sel: '', edit: null, q: '', bin: false, hist: null, msg: '', busy: false, t: 0 };

const jrShown = () => typeof activeView === 'function' && activeView() === 'journal';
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
  if (error) JR.msg = L2('Could not read the journal.', 'Impossible de lire le journal.');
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
// save the open editor: a new note, or a change made on the revision we read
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
    JR.msg = L2('Note saved.', 'Note enregistrée.');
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
      'Someone changed this note while you were writing. Your text is still here; saving again keeps it (their version stays in the history).',
      'Quelqu’un a modifié cette note pendant que tu écrivais. Ton texte est toujours là ; enregistre à nouveau pour le garder (sa version reste dans l’historique).',
    );
    return jrRender();
  }
  JR.edit = null;
  JR.msg = L2('Note saved.', 'Note enregistrée.');
  jrLoad();
}

function jrRender() {
  const B = $('jr_box');
  if (!B) return;
  const msg = JR.msg ? `<p class="small jr-msg" aria-live="polite">${esc(JR.msg)}</p>` : '';
  if (!CLOUD.user) {
    B.innerHTML = `<h2>${L2('Group journal', 'Journal du groupe')}</h2><p>${L2('The group journal lives online, shared by everyone in your campaign: sign in to read and write it.', 'Le journal du groupe est en ligne, partagé par toute ta campagne : connecte-toi pour le lire et y écrire.')}</p><div class="row"><button type="button" class="go" data-jr="signin">${L2('Sign in', 'Se connecter')}</button></div>`;
    return;
  }
  const camps = jrCamps();
  if (!camps.length) {
    B.innerHTML = `<h2>${L2('Group journal', 'Journal du groupe')}</h2><p class="small">${L2('You are in no online campaign yet: the owner sends you an invitation link (Options tab).', 'Tu n’es dans aucune campagne en ligne pour l’instant : le propriétaire t’envoie un lien d’invitation (onglet Options).')}</p>`;
    return;
  }
  const dis = JR.busy ? ' disabled' : '',
    live = JR.list.filter(x => !x.deleted_at),
    bin = JR.list.filter(x => x.deleted_at),
    q = JR.q.trim().toLowerCase(),
    shown = (JR.bin ? bin : live).filter(x => !q || (x.title + '\n' + x.body).toLowerCase().includes(q));
  if (JR.sel && !JR.edit && !JR.list.some(x => x.id === JR.sel)) JR.sel = '';
  const head = `<div class="jr-head"><h2>${L2('Group journal', 'Journal du groupe')}</h2>${
    camps.length > 1
      ? `<label><span class="vh">${L2('Campaign', 'Campagne')}</span><select id="jr_camp">${camps.map(c => `<option value="${esc(c.id)}"${c.id === JR.camp ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`
      : `<span class="small">${esc(camps[0].name)}</span>`
  }<label class="jr-q"><span class="vh">${L2('Search the journal', 'Chercher dans le journal')}</span><input id="jr_q" type="search" value="${esc(JR.q)}" placeholder="${L2('Search…', 'Chercher…')}"></label><button type="button" class="go" data-jr="new"${dis}>${L2('+ New note', '+ Nouvelle note')}</button><button type="button" data-jr="bin" aria-pressed="${JR.bin}">${L2('Bin', 'Corbeille')} (${bin.length})</button><button type="button" data-jr="reload" aria-label="${L2('Reload', 'Recharger')}" title="${L2('Reload', 'Recharger')}">↻</button></div>`;
  const list = shown.length
    ? `<ul class="jr-list">${shown.map(x => `<li><button type="button" data-jsel="${esc(x.id)}"${x.id === JR.sel ? ' aria-pressed="true"' : ''}><b>${esc(x.title || L2('(untitled)', '(sans titre)'))}</b><span class="small">${esc(jrWho(x.updated_by))} · ${esc(jrDate(x.updated_at))}</span></button></li>`).join('')}</ul>`
    : `<p class="small">${JR.bin ? L2('The bin is empty.', 'La corbeille est vide.') : q ? L2('No note matches.', 'Aucune note ne correspond.') : L2('No note yet. Write the first one: what you saw, who you met, what you want to do next.', 'Aucune note pour l’instant. Écris la première : ce que vous avez vu, qui vous avez rencontré, ce que vous voulez faire ensuite.')}</p>`;
  let main = '';
  const e = JR.edit,
    cur = JR.list.find(x => x.id === JR.sel);
  if (e)
    main = `<form id="jr_form" class="jr-edit"><label><span>${L2('Title', 'Titre')}</span><input id="jr_title" maxlength="120" value="${esc(e.title)}"></label><label><span>${L2('Note', 'Note')}</span><textarea id="jr_body" rows="14" maxlength="20000">${esc(e.body)}</textarea></label><div class="row"><button type="submit" class="go"${dis}>${L2('Save', 'Enregistrer')}</button><button type="button" data-jr="cancel">${L2('Cancel', 'Annuler')}</button></div></form>`;
  else if (cur && JR.hist)
    main = `<div class="jr-note"><h3>${esc(cur.title || L2('(untitled)', '(sans titre)'))} · ${L2('history', 'historique')}</h3>${
      JR.hist.length
        ? `<ol class="jr-hist">${JR.hist.map(h => `<li><details><summary>${esc(jrDate(h.edited_at))} · ${esc(jrWho(h.edited_by))}${h.deleted_at ? ` · ${L2('in the bin', 'dans la corbeille')}` : ''} · <b>${esc(h.title || L2('(untitled)', '(sans titre)'))}</b></summary><div class="jr-body">${esc(h.body)}</div><button type="button" data-jrest="${esc(String(h.id))}"${dis}>${L2('Restore this version', 'Rétablir cette version')}</button></details></li>`).join('')}</ol>`
        : `<p class="small">${L2('No earlier version.', 'Aucune version précédente.')}</p>`
    }<div class="row"><button type="button" data-jr="close">${L2('Back to the note', 'Retour à la note')}</button></div></div>`;
  else if (cur)
    main = `<article class="jr-note"><h3>${esc(cur.title || L2('(untitled)', '(sans titre)'))}</h3><p class="small">${L2('Written by', 'Écrite par')} ${esc(jrWho(cur.created_by))} · ${esc(jrDate(cur.created_at))}${cur.rev ? ` · ${L2('changed by', 'modifiée par')} ${esc(jrWho(cur.updated_by))} · ${esc(jrDate(cur.updated_at))}` : ''}</p><div class="jr-body">${esc(cur.body)}</div><div class="row">${
      cur.deleted_at
        ? `<button type="button" class="go" data-jr="restore"${dis}>${L2('Take back from the bin', 'Sortir de la corbeille')}</button>`
        : `<button type="button" class="go" data-jr="edit"${dis}>${L2('Edit', 'Modifier')}</button><button type="button" data-jr="del"${dis}>${L2('Put in the bin', 'Mettre à la corbeille')}</button>`
    }<button type="button" data-jr="hist">${L2('History', 'Historique')}</button></div></article>`;
  else
    main = `<p class="small">${L2('Everyone in the campaign reads and changes every note; nothing is lost: each change keeps the previous version.', 'Tout le monde dans la campagne lit et modifie chaque note ; rien ne se perd : chaque changement garde la version précédente.')}</p>`;
  B.innerHTML =
    head + msg + `<div class="jr-cols"><nav class="jr-side">${list}</nav><div class="jr-main">${main}</div></div>`;
}

$('jr_box').addEventListener('click', async ev => {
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
    JR.edit = { id: '', rev: 0, title: '', body: '' };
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
  else if (JR.edit && ev.target.id === 'jr_body') JR.edit.body = ev.target.value;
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
