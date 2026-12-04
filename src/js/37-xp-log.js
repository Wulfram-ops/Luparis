// WEB-009: XP purchase history on the sheet, with "undo last purchase".
// Only the fields spent() reads are tracked (st, sch, fam, apex, tal, sf, prof, dv):
// not HP, not Mana, not weapons, not earned XP.
const XPLOG_FIELDS = ['st', 'sch', 'fam', 'apex', 'tal', 'sf', 'prof', 'dv'];
const XPLOG_MAX = 50;
const xpLogMemo = new Map(); // char id -> { spent, snap, obj }
let xpLogAll = false; // "show all" toggle of the history block

function progSnap(c) {
  const s = {};
  for (const k of XPLOG_FIELDS) s[k] = JSON.parse(JSON.stringify(c[k] == null ? null : c[k]));
  return s;
}

// "what" for a log entry: the first changed field, in both languages,
// with the same labels the sheet uses (T[lang].it, SCH, FAM, TAL, 'Tier').
function xpLogWhat(prev, cur) {
  const L = LI();
  if (JSON.stringify(prev.st) !== JSON.stringify(cur.st)) {
    const A = prev.st || {},
      B = cur.st || {};
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)]))
      if ((A[k] || 0) !== (B[k] || 0)) return `${cellName(k)} ${A[k] || 0} → ${B[k] || 0}`;
  }
  if (JSON.stringify(prev.sch) !== JSON.stringify(cur.sch))
    for (const k in SCH)
      if ((prev.sch[k] || 0) !== (cur.sch[k] || 0)) return `${SCH[k][L]} Tier ${prev.sch[k] || 0} → ${cur.sch[k] || 0}`;
  if (JSON.stringify(prev.fam) !== JSON.stringify(cur.fam))
    for (const k in FAM)
      if ((prev.fam[k] || 0) !== (cur.fam[k] || 0))
        return `${FAM[k].n[L]} Tier ${prev.fam[k] || 0} → ${cur.fam[k] || 0}`;
  if (prev.apex !== cur.apex) return `Apex ${prev.apex || 0} → ${cur.apex || 0}`;
  if (JSON.stringify(prev.tal) !== JSON.stringify(cur.tal))
    for (const k in TAL)
      if ((prev.tal[k] || 0) !== (cur.tal[k] || 0))
        return `Talent: ${TAL[k].n[L]} ${prev.tal[k] || 0} → ${cur.tal[k] || 0}`;
  if (JSON.stringify(prev.sf) !== JSON.stringify(cur.sf))
    for (let i = 0; i < Math.max((prev.sf || []).length, (cur.sf || []).length); i++) {
      const a = (prev.sf || [])[i],
        b = (cur.sf || [])[i];
      if (((a || {}).r || 0) !== ((b || {}).r || 0)) {
        const f = b || a || {},
          name = f.n || (L ? `Domaine ${i + 1}` : `Field ${i + 1}`);
        return `${name} ${(a || {}).r || 0} → ${(b || {}).r || 0}`;
      }
    }
  if (JSON.stringify(prev.prof) !== JSON.stringify(cur.prof)) {
    const p = prev.prof || {},
      q = cur.prof || {};
    if ((p.arm || 0) !== (q.arm || 0))
      return L
        ? `Entraînement aux armures ${p.arm || 0} → ${q.arm || 0}`
        : `Armor training ${p.arm || 0} → ${q.arm || 0}`;
    return L
      ? `Bouclier ${p.shd ? 'oui' : 'non'} → ${q.shd ? 'oui' : 'non'}`
      : `Shield ${p.shd ? 'yes' : 'no'} → ${q.shd ? 'yes' : 'no'}`;
  }
  if (prev.dv !== cur.dv) return `${L ? 'Dé de vie' : 'Hit die'} d${prev.dv} → d${cur.dv}`;
  return '';
}

// fine-grained signature of what changed between two snaps: "st.P", "sch.afflux", "dv"…
function diffSig(a, b) {
  const sig = [];
  for (const k of XPLOG_FIELDS) {
    if (k === 'st') {
      const A = a.st || {},
        B = b.st || {};
      for (const s of new Set([...Object.keys(A), ...Object.keys(B)]))
        if ((A[s] || 0) !== (B[s] || 0)) sig.push('st.' + s);
    } else if (k === 'sch' || k === 'fam' || k === 'tal') {
      const A = a[k] || {},
        B = b[k] || {};
      for (const s of new Set([...Object.keys(A), ...Object.keys(B)]))
        if ((A[s] || 0) !== (B[s] || 0)) sig.push(k + '.' + s);
    } else if (k === 'sf') {
      const A = a.sf || [],
        B = b.sf || [];
      for (let i = 0; i < Math.max(A.length, B.length); i++)
        if (((A[i] || {}).r || 0) !== ((B[i] || {}).r || 0)) sig.push('sf.' + i);
    } else if (k === 'prof') {
      const A = a.prof || {},
        B = b.prof || {};
      if ((A.arm || 0) !== (B.arm || 0)) sig.push('prof.arm');
      if (!!A.shd !== !!B.shd) sig.push('prof.shd');
    } else if ((a[k] || 0) !== (b[k] || 0)) sig.push(k);
  }
  return sig.sort().join('|');
}

function xpLogRecord(c) {
  if (!c || c.id == null || c.demo) return;
  const now = spent(c),
    snap = progSnap(c),
    m = xpLogMemo.get(c.id);
  if (!m || m.obj !== c) {
    // first sight of this sheet, or a sheet replaced by its online version: remember, do not log
    xpLogMemo.set(c.id, { spent: now, snap, obj: c });
    return;
  }
  if (now === m.spent) {
    // uncounted fields, or changes that net to the same spend: refresh the snapshot, no entry
    if (JSON.stringify(m.snap) !== JSON.stringify(snap)) xpLogMemo.set(c.id, { spent: now, snap, obj: c });
    return;
  }
  const what = xpLogWhat(m.snap, snap),
    d = now - m.spent,
    t = new Date().toISOString(),
    log = (c.xpLog = c.xpLog || []),
    last = log[log.length - 1];
  if (last && Date.now() - Date.parse(last.t) < 3000 && diffSig(last.prev, m.snap) === diffSig(m.snap, snap)) {
    // rapid repeats on the same field (e.g. three clicks on +): merge, keep the first prev
    last.d += d;
    last.what = xpLogWhat(last.prev, snap);
    xpLogMemo.set(c.id, { spent: now, snap, obj: c });
    return;
  }
  log.push({ t, d, what, prev: m.snap });
  if (log.length > XPLOG_MAX) log.splice(0, log.length - XPLOG_MAX);
  xpLogMemo.set(c.id, { spent: now, snap, obj: c });
}

function xpLogUndo(c) {
  const log = c.xpLog;
  if (!log || !log.length) return false;
  const p = progSnap(log.pop().prev); // fresh copy: the entry leaves the log, the sheet must not alias it
  for (const k of XPLOG_FIELDS) c[k] = p[k];
  xpLogMemo.set(c.id, { spent: spent(c), snap: progSnap(c), obj: c });
  syncCells(c);
  saveC();
  renderSheet();
  return true;
}

// every save is the moment the sheet is written: record the change before it lands.
// saveC is the single entry point (local saves schedule saveCNow, the player path
// sends to the GM) — wrapping it here keeps the 36-cloud-chars saveCNow chain intact.
const _saveC = saveC;
saveC = function () {
  xpLogRecord(C);
  return _saveC.apply(this, arguments);
};

// the "Historique d'XP" block under the XP pills
function renderXpLog() {
  const box = $('c_xplog');
  if (!box) return;
  const log = C && !C.demo ? C.xpLog || [] : [];
  if (!log.length) {
    box.innerHTML = '';
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const all = xpLogAll,
    shown = (all ? log : log.slice(-10)).slice().reverse(),
    dt = x =>
      new Date(x).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    canUndo = MP.role !== 'player';
  box.innerHTML =
    `<details class="xplog"><summary>${t('sk_xplog')}</summary><ol>` +
    shown
      .map(
        x =>
          `<li><span class="d">${dt(x.t)}</span><span class="w">${esc(x.what)}</span><b class="${x.d < 0 ? 'neg' : ''}">${x.d >= 0 ? '+' : ''}${x.d} XP</b></li>`,
      )
      .join('') +
    `</ol>` +
    (log.length > 10
      ? `<button type="button" class="small xplog-more" data-xpall>${all ? t('sk_xplog_last10') : t('sk_xplog_all').replace('{n}', log.length)}</button>`
      : '') +
    `<button type="button" data-xpundo${canUndo ? '' : ' disabled'}>${t('sk_xpundo')}</button></details>`;
}
const _renderSheet = renderSheet;
renderSheet = function () {
  // a sheet just shown: remember its state now, so that the very first purchase is logged too
  if (C && C.id != null && !C.demo) {
    const m = xpLogMemo.get(C.id);
    if (!m || m.obj !== C) xpLogMemo.set(C.id, { spent: spent(C), snap: progSnap(C), obj: C });
  }
  const r = _renderSheet.apply(this, arguments);
  renderXpLog();
  return r;
};

// "Annuler le dernier achat" button, with the same two-step armed pattern as c_del;
// "tout voir" expands the list. Both live here so 35-character.js stays untouched.
fiche.addEventListener('click', e => {
  const b = e.target.closest('button[data-xpundo], button[data-xpall]');
  if (!b || !C) return;
  if (b.dataset.xpall != null) {
    xpLogAll = !xpLogAll;
    renderXpLog();
    return;
  }
  if (MP.role === 'player' || C.demo || !(C.xpLog || []).length) return;
  if (!b.dataset.armed) {
    b.dataset.armed = '1';
    b.textContent = t('sk_xpundo2');
    setTimeout(() => {
      if (b.isConnected) {
        delete b.dataset.armed;
        b.textContent = t('sk_xpundo');
      }
    }, 3000);
    return;
  }
  xpLogUndo(C);
});

T.en.sk_xplog = 'XP history';
T.fr.sk_xplog = 'Historique d’XP';
T.en.sk_xplog_all = 'See all {n} entries';
T.fr.sk_xplog_all = 'Tout voir ({n} entrées)';
T.en.sk_xplog_last10 = 'Show the last 10';
T.fr.sk_xplog_last10 = 'Afficher les 10 dernières';
T.en.sk_xpundo = 'Undo last purchase';
T.fr.sk_xpundo = 'Annuler le dernier achat';
T.en.sk_xpundo2 = 'Confirm: undo the last purchase?';
T.fr.sk_xpundo2 = 'Confirmer : annuler le dernier achat ?';
