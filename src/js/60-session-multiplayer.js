// ---- session notes (GM)
var SN = null;
try {
  SN = lsGet('luparis-session', null);
} catch (e) {}
function snNew() {
  return { t: '', start: Date.now(), txt: '' };
}
if (!SN || typeof SN !== 'object') SN = snNew();
function snSave() {
  lsSet('luparis-session', SN);
}
function snHist() {
  try {
    return lsGet('luparis-sessions', null) || [];
  } catch (e) {
    return [];
  }
}
function snRender() {
  const B = document.getElementById('sn_box');
  if (!B) return;
  const ac = document.activeElement;
  if (B.contains(ac) && (ac.id === 'sn_txt' || ac.id === 'sn_t')) return;
  const H = snHist();
  B.innerHTML = `<p class="small">${L2('Game master only. Notes for the session report; export them at the end.', 'Réservé au MJ. Notes pour le compte rendu ; exporte-les à la fin.')}</p>
 ${journalAvailable() ? `<button type="button" class="cj-open" data-journal-open>${L2('Campaign journal', 'Journal de campagne')}</button>` : ''}
 <label><span class="small">${L2('Session', 'Séance')}</span><input id="sn_t" value="${esc(SN.t)}" placeholder="${L2('Session 11, the Thorn Queen', 'Séance 11, la Reine des ronces')}"></label>
 <textarea id="sn_txt" rows="9" placeholder="${L2('What happened, decisions, NPCs met, loot, hooks for next time…', "Ce qui s'est passé, décisions, PNJ rencontrés, butin, pistes pour la suite…")}">${esc(SN.txt)}</textarea>
 <div class="row sn_row"><button type="button" id="sn_stamp">${L2('Timestamp', 'Horodater')}</button><button type="button" id="sn_roll">${L2('Add last roll', 'Ajouter le dernier jet')}</button></div>
 <div class="row sn_row"><button type="button" class="go" id="sn_exp">${L2('Export (.md)', 'Exporter (.md)')}</button><button type="button" id="sn_copy">${L2('Copy', 'Copier')}</button><button type="button" id="sn_end">${L2('End the session', 'Clore la séance')}</button></div><p class="small" id="sn_msg" aria-live="polite"></p>
 ${H.length ? `<details><summary class="small">${L2('Past sessions', 'Séances passées')} (${H.length})</summary><ul class="snh">${H.map((x, i) => `<li><span>${esc(x.t || new Date(x.start).toLocaleDateString(lang))}</span><button type="button" data-snd="${i}">.md</button></li>`).join('')}</ul></details>` : ''}`;
}
// snMd runs through the wrappers other files add with wrap('snMd', …) (modules/hooks.js)
function snMd(...args) {
  return hooked('snMd', snMdBase, this, args);
}
function snMdBase(S) {
  const d = new Date(S.start),
    xp = [];
  try {
    const o = lsGet('luparis-camps', null) || {};
    for (const n in o)
      for (const e of o[n].log || [])
        if (e.d >= S.start && (!S.end || e.d <= S.end)) xp.push(`- ${n} : ${e.x >= 0 ? '+' : ''}${e.x} XP (${e.l})`);
  } catch (e) {}
  const rolls = (RL || [])
    .filter(r => r.t >= S.start && (!S.end || r.t <= S.end))
    .reverse()
    .map(
      r =>
        `- ${new Date(r.t).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })} ${r.s ? r.s + ' · ' : ''}${r.h.replace(/<[^>]+>/g, '')}`,
    );
  return (
    `# ${S.t || L2('Session', 'Séance')} — ${d.toLocaleDateString(lang)}\n\n${S.txt.trim()}\n` +
    (xp.length ? `\n## XP\n${xp.join('\n')}\n` : '') +
    (rolls.length ? `\n## ${L2('Rolls', 'Jets')}\n${rolls.join('\n')}\n` : '')
  );
}
function snDownload(S) {
  const b = new Blob([snMd(S)], { type: 'text/markdown' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download =
    ((S.t || 'seance')
      .replace(/[^\w\- àâçéèêëîïôûùüÿ]/gi, '')
      .trim()
      .replace(/\s+/g, '-') || 'seance') +
    '-' +
    (d0 =>
      d0.getFullYear() +
      '-' +
      String(d0.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d0.getDate()).padStart(2, '0'))(new Date(S.start)) +
    '.md';
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
document.getElementById('sn_card').addEventListener('input', e => {
  if (e.target.id === 'sn_txt') SN.txt = e.target.value;
  else if (e.target.id === 'sn_t') SN.t = e.target.value;
  else return;
  clearTimeout(window._snT);
  window._snT = setTimeout(snSave, 300);
});
document.getElementById('sn_card').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const T = document.getElementById('sn_txt'),
    ins = s => {
      const p = T.selectionStart ?? T.value.length;
      T.value = T.value.slice(0, p) + s + T.value.slice(T.selectionEnd ?? p);
      SN.txt = T.value;
      snSave();
      T.focus();
      T.selectionStart = T.selectionEnd = p + s.length;
    },
    msg = m => {
      const x = document.getElementById('sn_msg');
      if (x) {
        x.textContent = m;
        setTimeout(() => {
          x.textContent = '';
        }, 3000);
      }
    };
  if (b.id === 'sn_stamp')
    ins(
      (T.value && !T.value.endsWith('\n') ? '\n' : '') +
        '[' +
        new Date().toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) +
        '] ',
    );
  else if (b.id === 'sn_roll') {
    if (RL && RL[0])
      ins(
        (T.value && !T.value.endsWith('\n') ? '\n' : '') +
          (RL[0].s ? RL[0].s + ' · ' : '') +
          RL[0].h.replace(/<[^>]+>/g, '') +
          '\n',
      );
  } else if (b.id === 'sn_exp') snDownload(SN);
  else if (b.id === 'sn_copy') {
    navigator.clipboard.writeText(snMd(SN)).then(
      () => msg(L2('Copied.', 'Copié.')),
      () => msg(L2('Copy failed.', 'Copie impossible.')),
    );
  } else if (b.id === 'sn_end') {
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      b.textContent = L2(
        'Confirm: export and start a new session',
        'Confirmer : exporter et commencer une nouvelle séance',
      );
      setTimeout(() => {
        if (b.isConnected) {
          delete b.dataset.armed;
          b.textContent = L2('End the session', 'Clore la séance');
        }
      }, 4000);
      return;
    }
    SN.end = Date.now();
    snDownload(SN);
    const H = snHist();
    H.unshift(SN);
    lsSet('luparis-sessions', H.slice(0, 50));
    SN = snNew();
    snSave();
    snRender();
    msg(L2('Session exported and archived.', 'Séance exportée et archivée.'));
  } else if (b.dataset.snd != null) {
    const S = snHist()[+b.dataset.snd];
    if (S) snDownload(S);
  }
});
snRender();

// ---- multiplayer: host = GM, players and spectators join with a code. PeerJS (WebRTC) or ?local=1 (BroadcastChannel, same browser)
// The host sends each participant a filtered view: hidden items, monster numbers and secret GM rolls never leave the GM's computer.
// one id per tab, kept across reloads: tells which rolls are yours
const MPDEV = 'luparis-mp-device',
  MPLAST = 'luparis-mp-last';
MP.uid = (() => {
  try {
    let u = sessionStorage.getItem('luparis-uid');
    if (!u) sessionStorage.setItem('luparis-uid', (u = Math.random().toString(36).slice(2, 10)));
    return u;
  } catch (e) {
    return Math.random().toString(36).slice(2, 10);
  }
})();
// a tab duplicated by the browser copies sessionStorage, hence this tab id: the original tab answers and
// the copy takes a new id before it joins (300 ms later), so it is a second screen, not a reload
if (typeof BroadcastChannel === 'function' && !TABLE_DISPLAY) {
  const load = Math.random().toString(36).slice(2, 10),
    tabs = new BroadcastChannel('luparis-tabs');
  tabs.onmessage = e => {
    const d = e.data || {};
    if (d.q === MP.uid && d.from !== load) tabs.postMessage({ taken: MP.uid, to: d.from });
    else if (d.taken === MP.uid && d.to === load) {
      MP.uid = Math.random().toString(36).slice(2, 10);
      try {
        sessionStorage.setItem('luparis-uid', MP.uid);
      } catch (x) {}
    }
  };
  tabs.postMessage({ q: MP.uid, from: load });
}
// one id per browser (every tab of it): tells a second screen of the same player from someone else
MP.dev = (() => {
  let d = lsGet(MPDEV, '');
  if (typeof d !== 'string' || !/^[a-z0-9]{6,40}$/.test(d)) lsSet(MPDEV, (d = Math.random().toString(36).slice(2, 12)));
  return d;
})();
MP.local = /[?&]local=1/.test(location.search);
MP.prole = TABLE_DISPLAY ? 'spec' : 'player';
MP.secret = false;
MP.tries = 0;
const MPK = 'luparis-mp-join',
  MPH = 'luparis-mp-host';
function ssGet(k) {
  try {
    return JSON.parse(sessionStorage.getItem(k) || 'null');
  } catch (e) {
    return null;
  }
}
function ssSet(k, v) {
  if (TABLE_DISPLAY) return;
  try {
    if (v == null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}
// what players and spectators may see of the table
function mpView(full, rolls) {
  // the tactical geometry (secret doors, hidden lights) never leaves the GM's computer (WEB-029)
  const { geo, ...st } = fogView(full);
  const hid = new Set(st.tokens.filter(k => k.hid).map(k => k.id)),
    tokens = st.tokens
      .filter(k => !k.hid)
      .map(k => {
        if (k.t === 'pj' || k.cid) return k;
        const o = { id: k.id, x: k.x, y: k.y, t: k.t, n: k.n };
        for (const f of ['sz', 'ab', 'ty', 'nm', 'num', 'img', 'r']) if (k[f] != null) o[f] = k[f];
        if (k.hpMax) o.st = k.hp <= 0 ? 'd' : k.hp * 2 <= k.hpMax ? 'b' : 'ok';
        if (k.hp === 0) o.hp = 0;
        return o;
      }),
    o = st.ini && Array.isArray(st.ini.o) ? st.ini.o : [],
    cur = o[st.ini.cur],
    io = o.filter(e => !hid.has(e.id)),
    env = {};
  for (const e in st.env || {}) if (!(st.env[e] && st.env[e].hid)) env[e] = st.env[e];
  let ci = cur ? io.indexOf(cur) : 0;
  if (ci < 0) ci = Math.max(0, io.findIndex((e, i) => o.indexOf(e) > st.ini.cur) - 1);
  return {
    ...st,
    tokens,
    ini: { ...st.ini, o: io, cur: ci },
    marks: (st.marks || []).filter(m => !m.hid).map(({ mid, ...m }) => m),
    objs: (st.objs || []).filter(x => !x.hid),
    tpls: (st.tpls || []).filter(x => !x.hid),
    props: (st.props || []).filter(x => !x.hid),
    env,
    rolls: (rolls || []).filter(r => !r.gm).slice(0, 40),
  };
}
// ---- active scene (Fred, 5 December): the GM chooses what the players see. « Backstage » keeps the players on
// the scene they have (a frozen copy of the map, on the GM's computer only) while the GM opens and prepares another
// map; « Show the players » makes the open map the active scene and calls every player to it.
function mpScene() {
  return MP.backstage && MP.frozen ? MP.frozen : memStateNow();
}
function mpBackstage(on) {
  if (MP.role !== 'host') return;
  MP.backstage = !!on;
  MP.frozen = on ? JSON.parse(JSON.stringify(memStateNow())) : null;
  MP.frozenN = on ? CTXN || '' : '';
  if (!on) mpPushNow();
  sceneUI();
}
function mpShowScene() {
  if (MP.role !== 'host') return;
  MP.backstage = false;
  MP.frozen = null;
  MP.sceneN = CTXN || '';
  mpPushNow();
  inkBroadcast();
  mpSend({ type: 'goscene', n: String(MP.sceneN).slice(0, 80), t: Date.now() });
  sceneUI(L2('The players are called to this scene.', 'Les joueurs sont appelés sur cette scène.'));
}
// mpState runs through the wrappers other files add with wrap('mpState', …) (modules/hooks.js)
function mpState(...args) {
  return hooked('mpState', mpStateBase, this, args);
}
function mpStateBase() {
  const v = mpView(mpScene(), RL);
  return {
    type: 'state',
    best: revList(),
    map: { ...v, rolls: undefined },
    chars: CH.list,
    owners: mpOwnerNames(),
    folders: campaignFolders(),
    rolls: v.rolls,
    party: WST.party,
    shop: shopView(),
    loot: lootView(),
    code: MP.code,
    ...(MP.backstage ? {} : { ink: inkPublic() }),
  };
}
// WebRTC drops messages that are too big (large maps, many characters, battle map pictures): cut them into pieces.
// PeerJS 1.5 with serialization 'json' refuses, without telling the sender, any message of 16 300 bytes or more
// once encoded (util.chunkedMTU): each piece, wrapper and JSON escapes included, stays under MP_MTU bytes.
const MP_MTU = 16000,
  MP_CHUNK = 15000,
  MP_ENC = new TextEncoder();
function mpBytes(o) {
  return MP_ENC.encode(JSON.stringify(o)).length;
}
function mpPieces(o) {
  const s = JSON.stringify(o);
  if (s.length <= MP_CHUNK && mpBytes(o) < MP_MTU) return [o];
  const id = Math.random().toString(36).slice(2, 10),
    cuts = [];
  for (let i = 0; i < s.length; ) {
    let k = Math.min(MP_CHUNK, s.length - i);
    // quotes, backslashes and accents take more than one byte: shorten the slice until it fits
    while (k > 1 && mpBytes({ type: 'chunk', id, i: 9999, n: 9999, d: s.slice(i, i + k) }) >= MP_MTU)
      k = Math.max(1, Math.floor(k * 0.7));
    cuts.push(s.slice(i, i + k));
    i += k;
  }
  return cuts.map((d, i) => ({ type: 'chunk', id, i, n: cuts.length, d }));
}
// at most 1 200 pieces (about 18 MB): a battle map picture is under 8 MB (imgOk)
const MP_PIECES = 1200;
// put the pieces back together; returns the whole message once every piece has arrived
function mpJoinPiece(store, m) {
  if (m.type !== 'chunk') return m;
  const n = Math.round(+m.n),
    i = Math.round(+m.i);
  if (!(n > 0 && n <= MP_PIECES && i >= 0 && i < n) || typeof m.d !== 'string') return null;
  const e = (store[m.id] = store[m.id] || { n, p: [], got: 0, t: Date.now() });
  if (e.p[i] == null) {
    e.p[i] = m.d;
    e.got++;
  }
  for (const k in store) if (Date.now() - store[k].t > 60000) delete store[k];
  if (e.got < e.n) return null;
  delete store[m.id];
  try {
    return JSON.parse(e.p.join(''));
  } catch (x) {
    return null;
  }
}
function mpSend(o, conn) {
  if (MP.local) {
    // cut into pieces like PeerJS, so that the tests in ?local=1 go through the same path
    if (MP.bc)
      for (const p of mpPieces(o))
        MP.bc.postMessage(JSON.stringify({ ...p, from: MP.uid, ...(conn && conn.uid ? { to: conn.uid } : {}) }));
    return;
  }
  if (MP.role === 'host') {
    for (const c of conn ? [conn] : MP.conns)
      if (c.open)
        try {
          for (const p of mpPieces(o)) c.send(p);
        } catch (e) {}
  } else if (MP.conn && MP.conn.open)
    try {
      for (const p of mpPieces(o)) MP.conn.send(p);
    } catch (e) {}
}
// state messages carry a per-connection revision: the player tracks it and asks for the full
// state when a message is missed; the host re-sends it to that player only
// mpSendRev runs through the wrappers other files add with wrap('mpSendRev', …) (modules/hooks.js)
function mpSendRev(...args) {
  return hooked('mpSendRev', mpSendRevBase, this, args);
}
function mpSendRevBase(o, conn) {
  conn.rev = (conn.rev || 0) + 1;
  return mpSend({ ...o, rev: conn.rev }, conn);
}
let mpT = null,
  MP_SENT = null;
function mpPush() {
  if (MP.role !== 'host') return;
  clearTimeout(mpT);
  mpT = setTimeout(mpPushNow, 200);
}
// ROADMAP §1.2: send only what changed. MP_SENT is the last view sent, deep-copied (the
// view contains live token objects; in-place host edits must not corrupt the diff).
// Everything not yet a targeted message (objects, zones, templates, biome, map size,
// characters, folders, bestiary, rolls) still rides the full state — noted in the ROADMAP.
function mpTokDiff(prev, cur) {
  const out = [],
    pm = new Map(prev.map(k => [k.id, k])),
    ids = new Set();
  for (const k of cur) {
    ids.add(k.id);
    const p = pm.get(k.id);
    if (!p) {
      out.push({ ...k });
      continue;
    }
    const d = { id: k.id };
    let ch = false;
    for (const f in k)
      if (f !== 'id' && JSON.stringify(p[f]) !== JSON.stringify(k[f])) {
        d[f] = k[f];
        ch = true;
      }
    for (const f in p)
      if (f !== 'id' && !Object.hasOwn(k, f)) {
        d[f] = null;
        ch = true;
      }
    if (ch) out.push(d);
  }
  for (const k of prev) if (!ids.has(k.id)) out.push({ id: k.id, del: 1 });
  return out;
}
function mpCellDiff(prev, cur) {
  if (!prev || prev.N !== cur.N || prev.H.length !== cur.H.length) return null;
  const out = [];
  for (let x = 0; x < cur.N; x++)
    for (let y = 0; y < cur.N; y++)
      if (prev.H[x][y] !== cur.H[x][y] || prev.F[x][y] !== cur.F[x][y])
        out.push([x, y, cur.H[x].charCodeAt(y) - 99, cur.F[x].charCodeAt(y) - 48]);
  return out;
}
function mpPushNow(syncConn = null) {
  if (MP.role !== 'host') return;
  const conns = MP.conns.filter(c => c !== syncConn && c.prole && (c.open || MP.local));
  if (!conns.length && !syncConn) {
    MP_SENT = null;
    return;
  }
  const cur = mpView(mpScene(), null),
    chars = JSON.stringify(CH.list),
    folders = JSON.stringify(campaignFolders()),
    best = JSON.stringify(revList()),
    rolls = JSON.stringify(RL.slice(0, 40)),
    party = JSON.stringify(WST.party),
    shop = JSON.stringify(shopView()),
    loot = JSON.stringify(lootView()),
    prev = MP_SENT;
  const other =
    !prev ||
    prev.N !== cur.N ||
    prev.scene !== cur.scene ||
    prev.bio !== cur.bio ||
    prev.rot !== cur.rot ||
    prev.chars !== chars ||
    prev.folders !== folders ||
    prev.best !== best ||
    prev.rolls !== rolls ||
    prev.party !== party ||
    prev.shop !== shop ||
    prev.loot !== loot ||
    JSON.stringify(prev.marks) !== JSON.stringify(cur.marks) ||
    JSON.stringify(prev.objs) !== JSON.stringify(cur.objs) ||
    JSON.stringify(prev.tpls) !== JSON.stringify(cur.tpls) ||
    JSON.stringify(prev.env) !== JSON.stringify(cur.env) ||
    JSON.stringify(prev.fog) !== JSON.stringify(cur.fog) ||
    JSON.stringify(prev.img || null) !== JSON.stringify(cur.img || null) ||
    JSON.stringify(prev.props || []) !== JSON.stringify(cur.props || []);
  const full = other || syncConn ? mpState() : null;
  if (other) {
    for (const c of conns) mpSendRev(full, c);
  } else {
    const tok = mpTokDiff(prev.tokens, cur.tokens),
      cells = mpCellDiff(prev, cur) || [],
      ini = JSON.stringify(prev.ini) !== JSON.stringify(cur.ini);
    for (const c of conns) {
      if (tok.length) mpSendRev({ type: 'tok', t: tok }, c);
      if (cells.length) mpSendRev({ type: 'cells', c: cells }, c);
      if (ini) mpSendRev({ type: 'ini', i: cur.ini }, c);
    }
  }
  // Bring the other clients up to date before all connections share the same baseline.
  if (syncConn) mpSendRev(full, syncConn);
  MP_SENT = JSON.parse(JSON.stringify(cur));
  MP_SENT.chars = chars;
  MP_SENT.folders = folders;
  MP_SENT.best = best;
  MP_SENT.rolls = rolls;
  MP_SENT.party = party;
  MP_SENT.shop = shop;
  MP_SENT.loot = loot;
}
function mpPlayerSave() {
  if (!MP.me || MP.prole === 'spec') return;
  mpSend({
    type: 'tokens',
    me: MP.me,
    t: tokens.filter(k => k.cid === MP.me).map(k => ({ id: k.id, x: k.x, y: k.y, hp: k.hp })),
  });
}
// Create on the authoritative host before letting the player edit. Keep the request
// across reconnects so a lost acknowledgement can be retried without duplicating a sheet.
const MPC = 'luparis-mp-create';
function mpCreateCharacter(c, imported = false) {
  if (MP.role !== 'player' || MP.prole !== 'player' || !MP.got || MP.createPending) return;
  const request = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : tid() + tid();
  MP.createPending = { code: MP.code, request, c, imported };
  MP.createMessage = '';
  ssSet(MPC, MP.createPending);
  mpSend({ type: 'create-char', ...MP.createPending });
  if (CH.active)
    $('c_msg').textContent = L2('Registering the character with the GM…', 'Enregistrement du personnage auprès du MJ…');
  else renderList();
}
function mpSendChar() {
  if (MP.prole === 'spec') return;
  const c = CH.list.find(x => x.id === MP.me);
  if (c) mpSend({ type: 'char', c });
}
// what a player may change on its own character, with types checked
function cleanCharPatch(c) {
  const N = (v, a, b) => {
      v = Math.round(+v);
      return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
    },
    S = (v, n) => String(v == null ? '' : v).slice(0, n),
    o = {};
  if (c.used && typeof c.used === 'object') {
    o.used = {};
    for (const k of Object.keys(c.used).slice(0, 20)) if (/^\w{1,12}$/.test(k)) o.used[k] = N(c.used[k], 0, 999);
  }
  if (c.inv && typeof c.inv === 'object') {
    const p = c.inv.pot || {};
    o.inv = {
      cu: Math.floor(N(c.inv.cu, 0, MONEY_MAX)),
      tx: N(c.inv.tx, 0, 1e9),
      pot: {},
      items: (Array.isArray(c.inv.items) ? c.inv.items : [])
        .slice(0, 200)
        .map(x => ({ n: S(x && x.n, 60), q: N(x && x.q, 0, 9999), no: S(x && x.no, 600) })),
    };
    for (const k of Object.keys(p).slice(0, 40)) if (/^\w{1,20}$/.test(k)) o.inv.pot[k] = N(p[k], 0, 999);
  }
  if (c.notes != null) o.notes = S(c.notes, 5000);
  if (typeof c.name === 'string' && c.name.trim()) o.name = S(c.name, 60);
  if (typeof c.people === 'string') o.people = S(c.people, 60);
  if (typeof c.armor === 'string' && Object.hasOwn(ARM, c.armor)) o.armor = c.armor;
  if (typeof c.shield === 'string' && Object.hasOwn(SHD, c.shield)) o.shield = c.shield;
  if (Array.isArray(c.weapons))
    o.weapons = c.weapons
      .slice(0, 50)
      .filter(w => w && Object.hasOwn(FAM, w.f) && szKeys(w.f).includes(w.s))
      .map(w => ({ n: S(w.n, 60) || '?', f: w.f, s: w.s }));
  if (typeof c.patron === 'string' && (!c.patron || Object.hasOwn(PATR, c.patron))) o.patron = c.patron;
  if (typeof c.patronN === 'string') o.patronN = S(c.patronN, 60);
  if (Array.isArray(c.corder)) o.corder = c.corder.slice(0, 40).map(x => S(x, 40));
  // conditions and exhaustion (42-play-cards.js): only known ids, level 0 to 6
  if (c.cond != null || c.exh != null) Object.assign(o, condClean(c));
  return o;
}
// The GM owns the level (kept as XP). Rules v2 (10 December 2026): no XP to spend, so a player may set their own
// build (cells, ranks, Mastery, Toughness, paths, talents, training) within the sheet's bounds; never the level.
function cleanProgression(incoming, current) {
  const patch = {},
    level = lvl(current),
    integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi,
    readMap = (field, keys, low, limit) => {
      if (incoming[field] == null) return true;
      const source = incoming[field];
      if (typeof source !== 'object' || Array.isArray(source)) return false;
      const result = {};
      for (const k of keys) {
        const old = (current[field] || {})[k] || 0,
          v = source[k] ?? 0;
        if (!integer(v, Math.min(low, old), Math.max(old, limit(k)))) return false;
        if (field !== 'tal' || v) result[k] = v;
      }
      patch[field] = result;
      return true;
    },
    talentLimit = k => Math.min(TAL[k].c.length, level >= 11 ? 3 : level >= 5 ? 2 : 1);
  if (
    !readMap('cells', CELLS, -1, () => 10) ||
    !readMap('sch', Object.keys(SCH), 0, () => 5) ||
    !readMap('fam', Object.keys(FAM), 0, () => 5) ||
    !readMap('tal', Object.keys(TAL), 0, talentLimit)
  )
    return null;
  if (incoming.apex != null) {
    if (!integer(incoming.apex, 0, 5)) return null;
    patch.apex = incoming.apex;
  }
  if (incoming.mai != null) {
    if (!integer(incoming.mai, 1, 10)) return null;
    patch.mai = incoming.mai;
  }
  if (incoming.rob != null) {
    if (!ROB.includes(incoming.rob)) return null;
    patch.rob = incoming.rob;
  }
  for (const k of ['voieS', 'voieM'])
    if (incoming[k] != null) {
      if (!CELLS.includes(incoming[k])) return null;
      patch[k] = incoming[k];
    }
  if (incoming.prof != null) {
    const p = incoming.prof;
    if (!integer(p.arm, 0, 3) || ![0, 1, false, true].includes(p.shd)) return null;
    patch.prof = { arm: p.arm, shd: p.shd ? 1 : 0 };
  }
  if (incoming.sf != null) {
    if (!Array.isArray(incoming.sf) || incoming.sf.length > 100) return null;
    const cap = level >= 11 ? 3 : level >= 5 ? 2 : 1;
    if (incoming.sf.some((x, i) => !x || !integer(x.r, 0, Math.max(cap, (current.sf || [])[i]?.r || 0)))) return null;
    patch.sf = incoming.sf.map(x => ({ n: String(x.n || '').slice(0, 60), r: x.r }));
  }
  const candidate = { ...current, ...patch };
  // Keep existing GM-approved exceptions, but never buy a talent without its prerequisites.
  for (const k of Object.keys(TAL))
    if ((candidate.tal[k] || 0) > ((current.tal || {})[k] || 0) && !talReq(TAL[k], candidate)) return null;
  if (incoming.stances != null && Array.isArray(incoming.stances))
    patch.stances = [...new Set(incoming.stances.filter(n => Number.isInteger(n) && STANCES[n]))].slice(
      0,
      candidate.tal.stance || 0,
    );
  if (Object.keys(patch).some(k => JSON.stringify(patch[k]) !== JSON.stringify(current[k]))) patch.demo = false;
  return patch;
}
// two tabs of the same browser, same name (WEB-007): a second screen of the same player, who keeps the
// character in both tabs instead of taking it from the first one. A reload keeps its tab id (sessionStorage).
function mpTwin(a, b) {
  return !!(a && b && a !== b && a.dev && a.dev === b.dev && a.tab !== b.tab && a.pname === b.pname);
}
function mpTaken(id, conn) {
  return MP.conns.some(c => c !== conn && (c.open || MP.local) && c.me === id && !mpTwin(c, conn));
}
// ---- each character belongs to the player who first takes it (Fred, 9 December 2026): same browser, same name.
// The host keeps the bindings in luparis-mp-owners and never sends them (the browser id stays secret): players
// only receive the names (mpOwnerNames). Nobody else can claim a bound character until the GM frees it.
const MPOWN = 'luparis-mp-owners';
function mpOwners() {
  const o = lsGet(MPOWN, {});
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
function mpKey(conn) {
  return conn && conn.dev
    ? conn.dev +
        '|' +
        String(conn.pname || '')
          .trim()
          .toLowerCase()
    : '';
}
function mpOwnerOk(id, conn) {
  const b = mpOwners()[id];
  return !b || (!!mpKey(conn) && b.k === mpKey(conn));
}
function mpBind(id, conn) {
  const k = mpKey(conn),
    o = mpOwners();
  if (!k || (o[id] && o[id].k === k && o[id].n === conn.pname)) return;
  o[id] = { k, n: String(conn.pname || '').slice(0, 30) };
  lsSet(MPOWN, o);
  mpPush();
}
// the GM frees a character: whoever plays it loses it, the next player who takes it becomes its owner
function mpUnbind(id) {
  const o = mpOwners();
  delete o[id];
  lsSet(MPOWN, o);
  for (const c of MP.conns)
    if (c.me === id) {
      c.me = null;
      mpYou(c, L2('The GM freed your character.', 'Le MJ a libéré ton personnage.'));
    }
  mpPushNow();
  mpRender();
}
// the character this player already owns, given back when they come back without it (reload, new tab)
function mpBound(conn) {
  const k = mpKey(conn),
    o = mpOwners();
  if (!k) return null;
  const c = CH.list.find(x => o[x.id] && o[x.id].k === k && !mpTaken(x.id, conn));
  return c ? c.id : null;
}
function mpOwnerNames() {
  const o = mpOwners(),
    r = {};
  for (const c of CH.list) if (o[c.id]) r[c.id] = String(o[c.id].n || '');
  return r;
}
// who plays a character, seen from the host or from a player ('' if nobody owns it)
function charOwner(id) {
  return (MP.role === 'host' ? mpOwnerNames() : MP.owners || {})[id] || '';
}
function mpNotYours(id) {
  const n = charOwner(id) || '?';
  return L2(
    `This character belongs to ${n}. The GM can free it.`,
    `Ce personnage appartient à ${n}. Le MJ peut le libérer.`,
  );
}
function mpYou(conn, msg) {
  mpSend({ type: 'you', role: conn.prole, me: conn.me || null, msg: msg || '' }, conn);
}
// mpHostMsg runs through the wrappers other files add with wrap('mpHostMsg', …) (modules/hooks.js)
function mpHostMsg(...args) {
  return hooked('mpHostMsg', mpHostMsgBase, this, args);
}
function mpHostMsgBase(m, conn) {
  conn = conn || {};
  // a message rebuilt from its pieces goes through the whole chain again: later files wrap mpHostMsg and must see it
  if (m && m.type === 'chunk') {
    m = mpJoinPiece((conn._pieces = conn._pieces || {}), m);
    return m && m.type !== 'chunk' ? mpHostMsg(m, conn) : undefined;
  }
  if (m.type === 'resync') {
    const now = Date.now();
    if ((conn._rs || 0) + 200 > now) return;
    conn._rs = now;
    mpPushNow(conn);
    return;
  }
  if (m.type === 'hello') {
    conn.pname = String(m.name || '').slice(0, 30) || L2('Player', 'Joueur');
    conn.prole = m.role === 'spec' ? 'spec' : 'player';
    conn.dev = /^[a-z0-9]{6,40}$/i.test(String(m.dev || '')) ? String(m.dev) : '';
    conn.tab = /^[a-z0-9]{4,40}$/i.test(String(m.tab || '')) ? String(m.tab) : '';
    const id = String(m.me || '');
    // the same person coming back (reload, lost network) takes their character back from the dead connection;
    // a second tab of the same browser shares it instead (second screen, WEB-007)
    for (const c of MP.conns)
      if (c !== conn && c.me === id && c.pname === conn.pname && !mpTwin(c, conn) && mpOwnerOk(id, conn)) {
        c.me = null;
        if (!MP.local)
          try {
            c.close();
          } catch (e) {}
      }
    const want = id && CH.list.some(c => c.id === id) && !mpTaken(id, conn),
      mine = want && mpOwnerOk(id, conn);
    // the character asked for, if it is theirs or free; else the one they already own (a reload that lost it)
    conn.me = conn.prole === 'player' ? (mine ? id : mpBound(conn)) : null;
    if (conn.me) mpBind(conn.me, conn);
    mpPushNow(conn);
    mpYou(conn, want && !mine && !conn.me ? mpNotYours(id) : '');
    if (IMGSHOW) mpSend({ type: 'img', n: IMGSHOW.n, d: IMGSHOW.d }, conn);
    mpRender();
    return;
  }
  if (conn.prole === 'spec') return;
  // backstage: the map the GM has open is not the players' scene; their map actions are refused and their
  // view is put back to the scene they see
  if (MP.backstage && ['tokens', 'place', 'tpl', 'tpldel', 'obj', 'envarea', 'env', 'ink', 'inkdel'].includes(m.type)) {
    return mpSendRev(mpState(), conn);
  }
  if (m.type === 'create-char') {
    if (conn.prole !== 'player' || typeof m.request !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(m.request)) return;
    const reply = (me, msg = '') => mpSend({ type: 'created-char', request: m.request, me, msg }, conn);
    // Request IDs are private to the creating client and are not included in shared character data.
    const requests = MP.createdChars || (MP.createdChars = new Map());
    const known = requests.get(m.request);
    if (known && CH.list.some(c => c.id === known)) {
      if (mpTaken(known, conn)) return reply(null, L2('Character already claimed.', 'Personnage déjà attribué.'));
      conn.me = known;
      mpBind(known, conn);
      mpSendRev(mpState(), conn);
      reply(known);
      mpRender();
      return;
    }
    const source = m.c;
    if (!source || typeof source.name !== 'string' || !source.name.trim())
      return reply(null, L2('A character needs a name.', 'Un personnage doit avoir un nom.'));
    const c = blankC();
    c.name = source.name.trim().slice(0, 60);
    c.camp = typeof source.camp === 'string' ? source.camp.trim().slice(0, 60) : '';
    if (c.camp && !validCampaignName(c.camp)) return reply(null, L2('Invalid campaign.', 'Campagne invalide.'));
    const campaigns = campsGet(),
      record = c.camp && Object.hasOwn(campaigns, c.camp) ? campaigns[c.camp] : null;
    const existing = CH.list.filter(x => x.camp && x.camp === c.camp);
    if (record && Number.isFinite(record.xp)) c.xp = Math.max(0, record.xp);
    else if (existing.length) c.xp = Math.max(0, ...existing.map(x => +x.xp || 0));
    if (m.imported) {
      const progression = cleanProgression(source, c);
      if (!progression)
        return reply(
          null,
          L2(
            'Imported character is out of bounds or misses prerequisites.',
            'Le personnage importé sort des bornes ou ne respecte pas les prérequis.',
          ),
        );
      Object.assign(c, cleanCharPatch(source), progression);
    }
    rememberCampaignFolder(c.camp);
    CH.list.push(c);
    conn.me = c.id;
    mpBind(c.id, conn);
    requests.set(m.request, c.id);
    saveCNow(); // durable on the GM before the client receives confirmation
    saveC();
    mpSendRev(mpState(), conn);
    reply(c.id);
    mpRender();
    if (CH.active) renderSheet();
    else renderList();
    return;
  }
  if (m.type === 'claim') {
    const id = String(m.me || '');
    if (!id) conn.me = null;
    else if (!CH.list.some(c => c.id === id)) return;
    else if (conn.prole !== 'player') return mpYou(conn);
    else if (!mpOwnerOk(id, conn)) return mpYou(conn, mpNotYours(id));
    else if (mpTaken(id, conn))
      return mpYou(conn, L2('Someone already plays this character.', 'Quelqu’un joue déjà ce personnage.'));
    else {
      conn.me = id;
      mpBind(id, conn);
    }
    mpYou(conn);
    mpRender();
    return;
  }
  if (m.type === 'tokens' || m.type === 'char' || m.type === 'place') {
    const id = m.type === 'char' ? m.c && m.c.id : m.me;
    if (!id || conn.me !== id) return;
  }
  if (m.type === 'hold') return holdHost(m, conn);
  if (m.type === 'shop') return shopHost(m, conn);
  if (m.type === 'loot') return lootHost(m, conn);
  if (m.type === 'ink' || m.type === 'inkdel') return inkHost(m, conn);
  if (m.type === 'cur') return curHost(m, conn);
  // zones and effects laid by players: checked, tagged with their character, then shared
  if (m.type === 'tpl' && m.T && TPLC[m.T.k] && conn.me) {
    const T = m.T,
      n = v => (isFinite(+v) ? +v : 0);
    if (TPLS.filter(x => x.by === conn.me).length >= 12) return;
    TPLS.push({
      k: T.k,
      x: Math.round(n(T.x)),
      y: Math.round(n(T.y)),
      a: n(T.a),
      s: Math.max(5, Math.min(300, n(T.s))),
      id: tid(),
      by: conn.me,
    });
    save();
    draw();
    renderTpls();
    mpPush();
    return;
  }
  if (m.type === 'tpldel' && conn.me) {
    mapSet({ TPLS: TPLS.filter(x => !(x.id === m.id && x.by === conn.me)) });
    save();
    draw();
    renderTpls();
    mpPush();
    return;
  }
  if (m.type === 'obj' && conn.prole !== 'spec') {
    const o = OBJS[objAt(Math.round(+m.x), Math.round(+m.y))];
    if (o && ['door', 'lever'].includes(o.k)) {
      o.o = !o.o;
      save();
      draw();
    }
    mpPush();
    return;
  }
  if (m.type === 'envarea' && conn.me && m.a && m.b && ENVT[m.k]) {
    const P = q => ({ x: Math.round(+q.x), y: Math.round(+q.y) });
    if (envAreaApply({ a: P(m.a), b: P(m.b) }, m.k, Math.max(5, Math.min(30, Math.round(+m.dc) || 12)), conn.me)) {
      save();
      draw();
    }
    mpPush();
    return;
  }
  if (m.type === 'env' && conn.me) {
    const x = Math.round(+m.x),
      y = Math.round(+m.y),
      key = x + ',' + y,
      cur = ENV[key];
    if (!ok(x, y) || (cur && cur.by !== conn.me)) return mpPush();
    if (!m.k) delete ENV[key];
    else if (ENVT[m.k]) ENV[key] = { k: m.k, dc: Math.max(5, Math.min(30, Math.round(+m.dc) || 12)), by: conn.me };
    save();
    draw();
    mpPush();
    return;
  }
  if (m.type === 'place') {
    const ch = CH.list.find(c => c.id === m.me),
      x = Math.round(+m.x),
      y = Math.round(+m.y);
    if (ch && isFinite(x) && isFinite(y) && placeAlly(ch, { x, y })) {
      save();
      draw();
      if (typeof renderIni === 'function') renderIni();
    }
    mpPush();
    return;
  }
  if (m.type === 'tokens') {
    for (const u of m.t || []) {
      const k = tokens.find(x => x.id === u.id && x.cid === m.me);
      if (!k || holdBlocks(k, conn)) continue;
      const n = tfp(k);
      if (fits(u.x, u.y, n, k.id)) {
        k.x = u.x;
        k.y = u.y;
      }
      if (typeof u.hp === 'number' && k.hpMax) {
        k.hp = Math.max(0, Math.min(k.hpMax, u.hp));
      }
    }
    save();
    draw();
    return;
  }
  if (m.type === 'roll') {
    pushRoll(String(m.h || ''), String(m.s || ''), true, m.by);
    return;
  }
  if (m.type === 'char' && m.c && m.c.id) {
    const i = CH.list.findIndex(x => x.id === m.c.id);
    if (i >= 0) {
      const current = CH.list[i],
        progression = cleanProgression(m.c, current),
        patch = cleanCharPatch(m.c);
      // a sheet sent before the last deal of the host (shop, loot) must not bring back the old purse and items
      if (patch.inv && current.inv && patch.inv.tx < (+current.inv.tx || 0)) delete patch.inv;
      const next = Object.assign({}, current, patch, progression || {});
      CH.list[i] = next;
      if (C && C.id === m.c.id) C = next;
      // Recompute placed character tokens after changing their stats.
      const d = derived(next);
      for (const k of tokens) {
        if (k.cid !== next.id) continue;
        k.esq = d.eva;
        k.init = d.init;
        k.hpMax = d.hp;
        k.hp = Math.max(0, d.hp - (next.used.hp || 0));
      }
      if (tokens.some(k => k.cid === next.id)) {
        save();
        draw();
      }
      saveC();
      if (CH.active) renderSheet();
      if (!progression)
        mpYou(conn, L2('Not enough XP or unmet prerequisites.', 'XP insuffisante ou prérequis non remplis.'));
    }
  }
}
function mpSetRole(r) {
  MP.prole = r === 'spec' ? 'spec' : 'player';
  document.body.classList.toggle('mp-spec', MP.prole === 'spec');
}
function mpRemember() {
  if (MP.role !== 'player') return;
  const s = { code: MP.code, name: MP.name || '', role: MP.prole, me: MP.me || '' };
  ssSet(MPK, s);
  // a second tab opened while this one plays joins the same game with the same character (WEB-007)
  if (!TABLE_DISPLAY && !MP.closed) lsSet(MPLAST, { ...s, local: !!MP.local, t: Date.now() });
}
// the game seen from another tab of this browser, if that tab is still playing (refreshed every 20 s)
function mpLastFresh() {
  const l = lsGet(MPLAST, null);
  if (!l || typeof l !== 'object' || typeof l.code !== 'string' || !/^[A-Z0-9]{3,8}$/.test(l.code)) return null;
  if (!(Date.now() - (+l.t || 0) < 60000) || !!l.local !== MP.local) return null;
  return l;
}
// the characters received from the host: checked, then completed like the ones of this browser
function mpSheets(list) {
  return (Array.isArray(list) ? list : [])
    .slice(0, 500)
    .map(sheetClean)
    .filter(c => {
      try {
        return c && charFix(c);
      } catch (e) {
        return false;
      }
    });
}
// mpClientMsg runs through the wrappers other files add with wrap('mpClientMsg', …) (modules/hooks.js)
function mpClientMsg(...args) {
  return hooked('mpClientMsg', mpClientMsgBase, this, args);
}
function mpClientMsgBase(m) {
  // same as the host: the rebuilt message goes through every wrapper (the battle map picture 'bmap' is handled by
  // one, and only ever arrives in pieces: without this the players saw the grid of an imported map, never its picture)
  if (m && m.type === 'chunk') {
    m = mpJoinPiece((MP.pieces = MP.pieces || {}), m);
    return m && m.type !== 'chunk' ? mpClientMsg(m) : undefined;
  }
  if (m.type === 'closed') {
    MP.closed = true;
    mpRender(L2('The game master closed the game.', 'Le MJ a fermé la partie.'));
    ssSet(MPK, null);
    lsSet(MPLAST, null);
    setTimeout(mpLeave, 1500);
    return;
  }
  if (m.type === 'hold') return holdRecv(m);
  if (m.type === 'ink') return inkRecv(m.s);
  if (m.type === 'cur') return curRecv(m);
  if (m.type === 'shopr') {
    shopMsg = typeof m.err === 'string' && m.err ? m.err.slice(0, 120) : L2('Done.', 'Fait.');
    renderShop();
    return;
  }
  if (m.type === 'lootr') {
    lootMsg = typeof m.err === 'string' && m.err ? m.err.slice(0, 120) : L2('Taken.', 'Pris.');
    renderLoot();
    return;
  }
  if (m.type === 'goscene') {
    sceneCall(typeof m.n === 'string' ? m.n.slice(0, 80) : '');
    return;
  }
  if (m.type === 'you') {
    mpSetRole(m.role);
    MP.me = MP.prole === 'spec' ? null : m.me || null;
    handId = MP.me;
    // a player back after a reload finds their own sheet open, not the list or someone else's
    if (MP.me && !CH.active && CH.list.some(c => c.id === MP.me)) {
      CH.active = MP.me;
      C = CH.list.find(c => c.id === MP.me);
      renderSheet();
    } else if (CH.active) renderSheet();
    if (MP.createPending && MP.prole === 'player') mpSend({ type: 'create-char', ...MP.createPending });
    mpRemember();
    renderHand();
    mpRender(m.msg || undefined);
    imgRender();
    return;
  }
  if (m.type === 'created-char') {
    if (!MP.createPending || m.request !== MP.createPending.request) return;
    if (m.me && !CH.list.some(c => c.id === m.me)) return;
    MP.createPending = null;
    ssSet(MPC, null);
    MP.createMessage = m.msg || '';
    if (m.me) {
      MP.me = m.me;
      CH.active = m.me;
      C = CH.list.find(c => c.id === m.me);
      handId = MP.me;
      uiSet({ selTok: null });
      mpRemember();
      renderSheet();
      $('c_msg').textContent = L2('Character saved by the GM.', 'Personnage enregistré chez le MJ.');
      renderHand();
      window.scrollTo(0, 0);
    } else if (CH.active) $('c_msg').textContent = MP.createMessage;
    else renderList();
    mpRender(MP.createMessage);
    return;
  }
  if (m.type === 'img') {
    imgReceive(m);
    return;
  }
  // revisions: accept in order, ask for the full state on a gap, drop stale messages
  if (m.rev != null) {
    const got = MP.rev || 0;
    if (m.type === 'state' && MP.resync) {
      MP.resync = false;
      MP.rev = m.rev;
    } else if (m.rev === got + 1) {
      MP.rev = m.rev;
    } else if (m.rev > got + 1) {
      MP.resync = true;
      mpSend({ type: 'resync' });
      return;
    } else return;
  }
  if (m.type !== 'state') {
    if (m.type === 'tok') {
      for (const u of (Array.isArray(m.t) ? m.t : []).map(tokenClean)) {
        if (!u || !u.id) continue;
        const i = tokens.findIndex(k => k.id === u.id);
        if (u.del) {
          if (i >= 0) tokens.splice(i, 1);
          continue;
        }
        if (i < 0) {
          tokens.push({ ...u });
          continue;
        }
        for (const f in u)
          if (f !== 'id') {
            if (u[f] == null) delete tokens[i][f];
            else tokens[i][f] = u[f];
          }
      }
      draw();
      if (typeof renderTok === 'function') renderTok();
      return;
    }
    if (m.type === 'cells') {
      for (const q of m.c || []) {
        if (!Array.isArray(q) || q.length < 4) continue;
        const x = Math.round(+q[0]),
          y = Math.round(+q[1]);
        if (x < 0 || y < 0 || x >= N || y >= N) continue;
        H[x][y] = +q[2] || 0;
        F[x][y] = +q[3] || 0;
      }
      draw();
      return;
    }
    if (m.type === 'ini') {
      if (m.i && Array.isArray(m.i.o)) mapSet({ INI: turnsClean(m.i) });
      if (typeof renderIni === 'function') renderIni();
      return;
    }
    return;
  }
  const first = !MP.got,
    n0 = N,
    rot0 = rot;
  MP.got = true;
  applyState(m.map);
  // each player keeps their own viewing angle
  if (!first) mapSet({ rot: rot0 });
  PBEST = (Array.isArray(m.best) ? m.best : []).slice(0, 500).map(monsterClean).filter(Boolean);
  renderPBest();
  // the GM changed the map size: start again from the whole map in view
  if (N !== n0) {
    CAM.z = 1;
    CAM.px = 0;
    CAM.py = 0;
  }
  // the party's position on the world map is the GM's: every player sees the same flag
  WST.party = wGroups(m.party);
  wRender();
  if (Array.isArray(m.ink)) inkRecv(m.ink);
  CH.list = mpSheets(m.chars);
  MP.owners = m.owners && typeof m.owners === 'object' ? m.owners : {};
  shopRecv(m.shop);
  lootRecv(m.loot);
  CH.folders = Array.isArray(m.folders) ? m.folders.filter(validCampaignName) : camps();
  if (CH.active && !CH.list.some(c => c.id === CH.active)) CH.active = null;
  C = CH.list.find(c => c.id === CH.active) || CH.list[0] || null;
  RL = (Array.isArray(m.rolls) ? m.rolls : []).slice(0, 40).map(r => ({
    h: safeRoll((r && r.h) || ''),
    s: String((r && r.s) || ''),
    t: +(r && r.t) || Date.now(),
    by: String((r && r.by) || '').slice(0, 20),
  }));
  rlRender();
  if (MP.me && !CH.list.some(c => c.id === MP.me)) MP.me = null;
  if (MP.me) handId = MP.me;
  for (const x of document.querySelectorAll('#biosel')) x.value = bio;
  showSize();
  legend();
  ctxBar && ctxBar();
  layout();
  if (typeof renderIni === 'function') renderIni();
  if (typeof renderMarks === 'function') renderMarks();
  renderHand();
  renderTok && renderTok();
  if (CH.active) renderSheet();
  else renderList();
  // the GM's map has arrived: « Connexion… », « Connexion perdue… » or « Pion envoyé… » are over
  // (the « click a square » hint stays while the player is placing their token)
  mpRender(tool === 'place' ? undefined : '');
  if (first) setTool('move');
}
// mpStop runs through the wrappers other files add with wrap('mpStop', …) (modules/hooks.js)
function mpStop(...args) {
  return hooked('mpStop', mpStopBase, this, args);
}
function mpStopBase() {
  if (MP.role !== 'host') return;
  clearTimeout(mpT);
  MP_SENT = null;
  HOLD.clear();
  clearTimeout(holdTimer);
  uiSet({ INK: [] });
  CURS.clear();
  ssSet(MPH, null);
  mpSend({ type: 'closed' });
  setTimeout(() => {
    for (const c of MP.conns)
      try {
        c.close();
      } catch (e) {}
    try {
      MP.peer && MP.peer.destroy();
    } catch (e) {}
    try {
      MP.bc && MP.bc.close();
    } catch (e) {}
    Object.assign(MP, {
      role: null,
      me: null,
      conns: [],
      code: '',
      n: 0,
      peer: null,
      bc: null,
      conn: null,
      got: false,
    });
    document.body.classList.remove('mp-host');
    mpRender(L2('Game closed: players are disconnected.', 'Partie fermée : les joueurs sont déconnectés.'));
  }, 300);
}
function mpLeave() {
  MP.closed = true;
  ssSet(MPK, null);
  lsSet(MPLAST, null);
  try {
    MP.conn && MP.conn.close();
    MP.peer && MP.peer.destroy();
    MP.bc && MP.bc.close();
  } catch (e) {}
  history.replaceState(null, '', location.pathname + location.hash);
  location.reload();
}
function mpLoadPeer() {
  return new Promise((ok, ko) => {
    if (window.Peer) return ok();
    const sc = document.createElement('script');
    sc.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    // same file as the npm package peerjs@1.5.4: the browser refuses it if unpkg ever serves something else
    sc.integrity = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
    sc.crossOrigin = 'anonymous';
    sc.onload = () => ok();
    sc.onerror = () => ko(new Error('peerjs'));
    document.head.append(sc);
  });
}
function mpCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}
const MP_NOLIB = () =>
  L2(
    'Could not load the connection library (check your internet).',
    'Impossible de charger la bibliothèque de connexion (vérifie ta connexion internet).',
  );
// mpHost runs through the wrappers other files add with wrap('mpHost', …) (modules/hooks.js)
function mpHost(...args) {
  return hooked('mpHost', mpHostBase, this, args);
}
async function mpHostBase(code) {
  MP.code = code || mpCode();
  MP.role = 'host';
  MP.conns = [];
  MP.backstage = false;
  MP.frozen = null;
  MP_SENT = null;
  document.body.classList.add('mp-host');
  ssSet(MPH, { code: MP.code, local: MP.local });
  mpRender(L2('Opening…', 'Ouverture…'));
  if (MP.local) {
    MP.bc = new BroadcastChannel('luparis-mp-' + MP.code);
    MP.lc = {};
    MP.bc.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.from === MP.uid) return;
      const c = (MP.lc[m.from] = MP.lc[m.from] || { open: false, uid: m.from });
      if (m.type === 'hello') {
        MP.n = Object.keys(MP.lc).length;
        MP.conns = Object.values(MP.lc);
      }
      mpHostMsg(m, c);
    };
    mpRender();
    return;
  }
  try {
    await mpLoadPeer();
  } catch (e) {
    MP.role = null;
    document.body.classList.remove('mp-host');
    ssSet(MPH, null);
    return mpRender(MP_NOLIB());
  }
  const open = () => {
    MP.peer = new Peer('luparis-' + MP.code);
    MP.peer.on('open', () => {
      MP.tries = 0;
      mpRender('');
    });
    MP.peer.on('disconnected', () => {
      if (MP.role === 'host')
        try {
          MP.peer.reconnect();
        } catch (e) {}
    });
    MP.peer.on('error', e => {
      // after a reload, the old code can stay reserved for a few seconds: try again
      if (e.type === 'unavailable-id' && MP.role === 'host' && MP.tries++ < 15) {
        mpRender(L2('Reopening the game…', 'Réouverture de la partie…'));
        try {
          MP.peer.destroy();
        } catch (x) {}
        setTimeout(open, 2000);
        return;
      }
      mpRender(L2('Connection error: ', 'Erreur de connexion : ') + (e.type || e));
    });
    MP.peer.on('connection', conn => {
      MP.conns.push(conn);
      conn.on('data', m => mpHostMsg(m, conn));
      conn.on('open', () => {
        MP.n = MP.conns.filter(c => c.open).length;
        mpRender();
      });
      conn.on('close', () => {
        holdDrop(conn);
        MP.conns = MP.conns.filter(c => c !== conn);
        MP.n = MP.conns.filter(c => c.open).length;
        mpRender();
      });
    });
  };
  open();
}
function mpConnect() {
  const code = MP.code;
  MP.rev = 0;
  MP.resync = false;
  MP.conn = MP.peer.connect('luparis-' + code, { reliable: true, serialization: 'json' });
  MP.conn.on('open', () => {
    MP.tries = 0;
    mpSend({ type: 'hello', name: MP.name || '', role: MP.prole, me: MP.me || '', dev: MP.dev, tab: MP.uid });
  });
  MP.conn.on('data', mpClientMsg);
  MP.conn.on('close', mpRetry);
  MP.conn.on('error', mpRetry);
}
// lost connection: try again with growing pauses, until it works or the player leaves
function mpRetry() {
  if (MP.closed || MP.role !== 'player' || MP.retrying) return;
  MP.retrying = true;
  const wait = Math.min(10, 1 + MP.tries++ * 2);
  mpRender(L2(`Connection lost, trying again in ${wait} s…`, `Connexion perdue, nouvel essai dans ${wait} s…`));
  setTimeout(() => {
    MP.retrying = false;
    if (MP.closed) return;
    try {
      if (!MP.peer || MP.peer.destroyed) {
        MP.peer = new Peer();
        MP.peer.on('open', mpConnect);
        MP.peer.on('error', mpRetry);
        MP.peer.on('disconnected', () => {
          try {
            MP.peer.reconnect();
          } catch (e) {}
        });
      } else if (MP.peer.disconnected) {
        MP.peer.reconnect();
        setTimeout(mpConnect, 800);
      } else mpConnect();
    } catch (e) {
      mpRetry();
    }
  }, wait * 1000);
}
async function mpJoin(code, opt) {
  code = String(code || '')
    .trim()
    .toUpperCase();
  if (!code) return;
  opt = opt || {};
  // what is still waiting to be saved belongs to this browser: it is written before the GM's data takes its place
  if (saveT) saveNow();
  if (saveCT) saveCNow();
  journalClose(false);
  MP.code = code;
  MP.role = 'player';
  const pending = ssGet(MPC);
  MP.createPending = pending && pending.code === code ? pending : null;
  MP.createMessage = '';
  MP.name = String(opt.name || '').slice(0, 30);
  MP.me = opt.me || null;
  MP.got = false;
  MP.rev = 0;
  MP.resync = false;
  MP.closed = false;
  mpSetRole(opt.role);
  document.body.classList.add('mp-player');
  setMode('play', false);
  mpRemember();
  mpRender(L2('Connecting…', 'Connexion…'));
  if (MP.local) {
    // joining again (a tab that had already followed another tab's game): one channel only
    try {
      MP.bc && MP.bc.close();
    } catch (e) {}
    MP.bc = new BroadcastChannel('luparis-mp-' + code);
    MP.bc.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.from === MP.uid || (m.to && m.to !== MP.uid)) return;
      mpClientMsg(m);
    };
    mpSend({ type: 'hello', name: MP.name, role: MP.prole, me: MP.me || '', dev: MP.dev, tab: MP.uid });
    return;
  }
  try {
    await mpLoadPeer();
  } catch (e) {
    return mpRender(MP_NOLIB());
  }
  MP.peer = new Peer();
  MP.peer.on('error', e => {
    if (e.type === 'peer-unavailable') mpRetry();
    else mpRender(L2('Connection error: ', 'Erreur de connexion : ') + (e.type || e));
  });
  MP.peer.on('disconnected', () => {
    if (MP.closed) return;
    try {
      MP.peer.reconnect();
    } catch (e) {}
  });
  MP.peer.on('open', mpConnect);
}
const ROLE_N = { player: ['Player', 'Joueur'], spec: ['Spectator', 'Spectateur'] };
// mpRender runs through the wrappers other files add with wrap('mpRender', …) (modules/hooks.js)
function mpRender(...args) {
  return hooked('mpRender', mpRenderBase, this, args);
}
function mpRenderBase(msg) {
  const B = document.getElementById('mp_box');
  if (!B) return;
  if (msg !== undefined) MP.msg = msg;
  const secret = document.getElementById('mp_secret');
  secret.parentElement.hidden = MP.role !== 'host';
  secret.checked = MP.secret;
  secret.nextElementSibling.textContent = L2('My rolls stay secret', 'Mes jets restent secrets');
  const saved = ssGet(MPK) || {};
  if (!MP.role)
    B.innerHTML = `<p class="small">${L2('The game master opens a game; players and spectators join with the code. Everyone keeps their own data on their computer.', 'Le MJ ouvre une partie ; joueurs et spectateurs entrent le code. Chacun garde ses données sur son ordinateur.')}</p><div class="row"><button type="button" class="go" id="mp_host">${L2('Open a game (GM)', 'Ouvrir une partie (MJ)')}</button></div><form class="mpj" id="mp_jf"><input id="mp_name" placeholder="${L2('Your name', 'Ton nom')}" maxlength="30" value="${esc(saved.name || '')}" aria-label="${L2('Your name', 'Ton nom')}"><input id="mp_code" placeholder="${L2('Code', 'Code')}" maxlength="8" size="8" aria-label="Code" value="${esc(MP.invite || '')}"><select id="mp_role" aria-label="${L2('Role', 'Rôle')}"><option value="player">${L2('Player', 'Joueur')}</option><option value="spec">${L2('Spectator', 'Spectateur')}</option></select><button type="submit">${L2('Join', 'Rejoindre')}</button></form>`;
  else if (MP.role === 'host') {
    const P = MP.conns.filter(c => c.open || MP.local);
    B.innerHTML = `<p>${L2('Game open, code', 'Partie ouverte, code')} <b class="mpcode">${MP.code}</b></p>
<ul class="mppl">${
      P.length
        ? P.map((c, i) => {
            const ch = c.me && CH.list.find(x => x.id === c.me),
              twin = c.me && P.slice(0, i).some(o => o.me === c.me && mpTwin(o, c));
            return `<li><b>${esc(c.pname || '?')}</b> <span class="small">${ch ? esc(ch.name || '?') : c.prole === 'spec' ? '' : L2('no character yet', 'pas encore de personnage')}${twin ? ' · ' + L2('second screen', 'second écran') : ''}</span><select data-mpr="${i}" aria-label="${L2('Role of', 'Rôle de')} ${esc(c.pname || '')}">${Object.entries(
              ROLE_N,
            )
              .map(([k, v]) => `<option value="${k}"${c.prole === k ? ' selected' : ''}>${L2(...v)}</option>`)
              .join(
                '',
              )}</select><button type="button" data-mpk="${i}" title="${L2('Remove from the game', 'Retirer de la partie')}" aria-label="${L2('Remove', 'Retirer')} ${esc(c.pname || '')}">×</button></li>`;
          }).join('')
        : `<li class="small">${L2('Nobody yet.', 'Personne pour l’instant.')}</li>`
    }</ul>
${mpOwnedHTML()}
<p class="small">${L2('Players never see what you hide (eye tool), nor monster numbers. They see whether a monster is hurt.', 'Les joueurs ne voient jamais ce que tu caches (outil œil), ni les chiffres des monstres. Ils voient seulement si un monstre est blessé.')}</p>
<div class="row"><button type="button" id="mp_link">${L2('Copy the invitation link', "Copier le lien d'invitation")}</button><button type="button" id="mp_stop">${L2('Close the game', 'Fermer la partie')}</button></div>`;
  } else {
    const spec = MP.prole === 'spec';
    B.innerHTML = `<p>${L2('Connected to game', 'Connecté à la partie')} <b class="mpcode">${MP.code}</b>${MP.got ? '' : ' …'} · ${L2(...ROLE_N[MP.prole])}</p>${
      spec
        ? `<p class="small">${L2('You follow the game without acting on it.', 'Tu suis la partie sans y agir.')}</p>`
        : `${MP.me ? '' : `<p class="mppick">${L2('Choose your character to play:', 'Choisis ton personnage pour jouer :')}</p>`}<label class="small${MP.me ? '' : ' mpwant'}">${L2('My character', 'Mon personnage')} <select id="mp_me"><option value="">—</option>${CH.list
            .map(c => {
              const o = charOwner(c.id),
                other =
                  o &&
                  c.id !== MP.me &&
                  o.trim().toLowerCase() !==
                    String(MP.name || '')
                      .trim()
                      .toLowerCase();
              return `<option value="${esc(c.id)}"${c.id === MP.me ? ' selected' : ''}${other ? ' disabled' : ''}>${esc(c.name || '?')}${o ? ` (${esc(o)})` : ''}</option>`;
            })
            .join(
              '',
            )}</select></label>${MP.me && MP.got ? `<div class="row"><button type="button" id="mp_place" class="go">${tokens.some(k => k.cid === MP.me) ? L2('Place my token elsewhere', 'Reposer mon pion ailleurs') : L2('Place my token on the map', 'Poser mon pion sur la carte')}</button></div>` : ''}<p class="small">${L2('You can place and move your own token, roll, use your cards and spend your earned XP. The game master awards XP.', 'Tu peux poser et déplacer ton pion, lancer les dés, utiliser tes cartes et dépenser ton XP. Le MJ attribue l’XP.')}</p>`
    }<div class="row"><button type="button" id="mp_leave">${L2('Leave', 'Quitter')}</button></div>`;
  }
  if (MP.msg) B.insertAdjacentHTML('beforeend', `<p class="small mpmsg" aria-live="polite">${esc(MP.msg)}</p>`);
  if ($('play_workspace')?.dataset.ready) playSync();
}
// the GM's list of characters bound to a player, each with « Free » (WEB-005, Fred 9 December)
function mpOwnedHTML() {
  const o = mpOwnerNames(),
    ids = Object.keys(o);
  if (!ids.length) return '';
  return `<p class="small mpown-h">${L2('Characters and their players', 'Personnages et leurs joueurs')}</p><ul class="mpown">${ids
    .map(id => {
      const c = CH.list.find(x => x.id === id);
      return `<li><b>${esc((c && c.name) || '?')}</b> <span class="small">${esc(o[id] || '?')}</span><button type="button" data-mpfree="${esc(id)}" title="${L2('Another player may then take this character', 'Un autre joueur pourra alors prendre ce personnage')}">${L2('Free', 'Libérer')}</button></li>`;
    })
    .join('')}</ul>`;
}
function mpHostPeople() {
  return MP.conns.filter(c => c.open || MP.local);
}
document.getElementById('mp_card').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'mp_host') mpHost();
  else if (b.id === 'mp_stop') mpStop();
  else if (b.id === 'mp_leave') mpLeave();
  else if (b.dataset.mpfree != null && MP.role === 'host') mpUnbind(b.dataset.mpfree);
  else if (b.id === 'mp_place' && MP.me) {
    const ch = CH.list.find(c => c.id === MP.me);
    if (!ch) return;
    uiSet({ placing: { ally: ch.id, n: ch.name || '?' } });
    setTool('place');
    mpRender(L2('Click a square of the map.', 'Clique sur une case de la carte.'));
    location.hash = '#carte';
  } else if (b.dataset.mpk != null) {
    const c = mpHostPeople()[+b.dataset.mpk];
    if (!c) return;
    mpSend({ type: 'closed' }, c);
    setTimeout(() => {
      try {
        c.close && c.close();
      } catch (x) {}
    }, 300);
    MP.conns = MP.conns.filter(x => x !== c);
    if (MP.lc) delete MP.lc[c.uid];
    mpRender();
  } else if (b.id === 'mp_link') {
    const link =
      location.origin + location.pathname + '?join=' + MP.code + (MP.local ? '&local=1' : '') + '#multijoueur';
    navigator.clipboard.writeText(link).then(
      () => mpRender(L2('Link copied.', 'Lien copié.')),
      () => mpRender(link),
    );
  }
});
document.getElementById('mp_card').addEventListener('submit', e => {
  if (e.target.id !== 'mp_jf') return;
  e.preventDefault();
  mpJoin(document.getElementById('mp_code').value, {
    name: document.getElementById('mp_name').value,
    role: document.getElementById('mp_role').value,
  });
});
document.getElementById('mp_secret').addEventListener('change', e => {
  if (MP.role === 'host') MP.secret = e.target.checked;
});
document.getElementById('mp_card').addEventListener('change', e => {
  if (e.target.dataset.mpr != null) {
    const c = mpHostPeople()[+e.target.dataset.mpr];
    if (!c) return;
    c.prole = e.target.value === 'spec' ? 'spec' : 'player';
    if (c.prole === 'spec') c.me = null;
    mpYou(c);
    mpRender();
    return;
  }
  if (e.target.id !== 'mp_me' || MP.createPending) return;
  MP.me = e.target.value || null;
  handId = MP.me;
  uiSet({ selTok: null });
  mpSend({ type: 'claim', me: MP.me || '' });
  mpRemember();
  renderHand();
  mpRender();
});
mpRender();
{
  const j = /[?&]join=([A-Z0-9]+)/i.exec(location.search),
    s = ssGet(MPK),
    h = ssGet(MPH);
  // a reload keeps the game going: the GM reopens the same code, players come back with the same character
  if (!TABLE_DISPLAY) {
    if (j) {
      const code = j[1].toUpperCase().slice(0, 8);
      // a reload of a tab already in this game goes on by itself
      if (s && s.code === code) setTimeout(() => mpJoin(code, s), 300);
      else {
        // a link never connects anybody by itself: the code is ready, the person decides
        if (!location.hash || location.hash === '#carte') location.hash = '#multijoueur';
        MP.invite = code;
        mpRender(
          L2(
            'Invitation to a game: enter your name, then “Join”.',
            'Invitation à une partie : indique ton nom, puis « Rejoindre ».',
          ),
        );
      }
    } else if (s && s.code) setTimeout(() => mpJoin(s.code, s), 300);
    else if (h && h.code && !!h.local === MP.local) setTimeout(() => mpHost(h.code), 300);
    else {
      // a new tab while another tab of this browser plays: same game, same character (second screen)
      const l = mpLastFresh();
      if (l) setTimeout(() => mpJoin(l.code, { name: l.name, role: l.role, me: l.me }), 300);
    }
  }
  setInterval(() => {
    if (MP.role === 'player' && !MP.closed) mpRemember();
  }, 20000);
}

// ---- images shown to the players: the GM keeps a gallery (IndexedDB, on this computer) and shows one at a time
var IMGSHOW = null,
  IMGS = [];
function imgDB() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('luparis-images', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function imgTx(mode, f) {
  try {
    const d = await imgDB();
    return await new Promise(ok => {
      const tx = d.transaction('img', mode),
        q = f(tx.objectStore('img'));
      tx.oncomplete = () => ok(q && 'result' in q ? q.result : true);
      tx.onerror = () => ok(null);
      tx.onabort = () => ok(null); // storage full: the browser gives up on the whole transaction
    });
  } catch (e) {
    return null;
  }
}
// the Play gallery lists only the pictures added there: the world map's place illustrations
// (WST.lore[*].img, stored with k: 'lieu') live in the same database but stay on their place sheet
function imgGame() {
  const used = new Set(
    Object.values((typeof WST !== 'undefined' && WST.lore) || {})
      .map(l => l && l.img)
      .filter(Boolean),
  );
  return IMGS.filter(x => !x.k && !used.has(x.id));
}
async function imgLoad() {
  IMGS = ((await imgTx('readonly', s => s.getAll())) || []).sort((a, b) => b.t - a.t);
  imgRender();
}
// shrink before storing and sending: 1600 px on the long side is plenty for a screen
async function imgFit(file, max = 1600) {
  const bm = await createImageBitmap(file),
    k = Math.min(1, max / Math.max(bm.width, bm.height)),
    c = document.createElement('canvas');
  c.width = Math.round(bm.width * k);
  c.height = Math.round(bm.height * k);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}
async function imgAdd(files) {
  for (const f of files) {
    if (!/^image\//.test(f.type)) continue;
    try {
      const d = await imgFit(f);
      await imgTx('readwrite', s =>
        s.put({ id: tid(), n: f.name.replace(/\.[^.]+$/, '').slice(0, 80), d, t: Date.now() }),
      );
    } catch (e) {}
  }
  imgLoad();
}
const imgOk = d =>
  typeof d === 'string' && d.length < 8e6 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d);
function imgShow(x) {
  IMGSHOW = x ? { id: x.id, n: x.n, d: x.d } : null;
  if (MP.role === 'host') mpSend(x ? { type: 'img', n: x.n, d: x.d } : { type: 'img', d: null });
  imgRender();
}
function imgReceive(m) {
  IMGSHOW = m.d && imgOk(m.d) ? { n: String(m.n || '').slice(0, 80), d: m.d } : null;
  const card = document.getElementById('img_card');
  if (IMGSHOW && card && card.classList.contains('fold') && typeof foldToggle === 'function') foldToggle(card);
  imgRender();
  if (IMGSHOW) imgZoom(IMGSHOW);
  else {
    const dl = document.getElementById('imgdlg');
    if (dl && dl.open) dl.close();
  }
}
function imgZoom(x) {
  let dl = document.getElementById('imgdlg');
  if (!dl) {
    dl = document.createElement('dialog');
    dl.id = 'imgdlg';
    dl.addEventListener('click', () => dl.close());
    document.body.append(dl);
  }
  dl.innerHTML = `<img alt="${esc(x.n || '')}"><p class="small">${esc(x.n || '')} · ${L2('click to close', 'clic pour fermer')}</p>`;
  dl.querySelector('img').src = x.d;
  if (!dl.open) dl.showModal();
}
function imgRender() {
  const B = document.getElementById('img_box');
  if (!B) return;
  const cur = IMGSHOW
    ? `<figure class="imgcur"><img src="" alt="${esc(IMGSHOW.n || '')}" data-imgz="1"><figcaption class="small">${esc(IMGSHOW.n || '')}</figcaption></figure>`
    : '';
  if (MP.role === 'player') {
    B.innerHTML =
      cur ||
      `<p class="small">${L2('The game master shows no image right now.', "Le MJ n'affiche aucune image pour l'instant.")}</p>`;
  } else {
    B.innerHTML = `<p class="small">${L2('Add pictures (or drop them here), then show one to the players. They stay on this computer.', 'Ajoute des images (ou dépose-les ici), puis montres-en une aux joueurs. Elles restent sur cet ordinateur.')}</p>
<label class="imgadd"><input type="file" accept="image/*" multiple id="img_file" hidden><span>${L2('Add images', 'Ajouter des images')}</span></label>
${IMGSHOW ? `<div class="imgon">${cur}<button type="button" id="img_hide">${L2('Hide from the players', 'Masquer aux joueurs')}</button></div>` : ''}
${
  imgGame().length
    ? `<ul class="imgg">${imgGame()
        .map(
          x =>
            `<li class="${IMGSHOW && IMGSHOW.id === x.id ? 'on' : ''}"><img src="" data-imgi="${esc(x.id)}" alt="${esc(x.n)}" title="${esc(x.n)}"><div class="row"><button type="button" class="go" data-imgs="${esc(x.id)}">${IMGSHOW && IMGSHOW.id === x.id ? L2('Shown', 'Affichée') : L2('Show', 'Montrer')}</button><button type="button" data-imgd="${esc(x.id)}" aria-label="${L2('Delete', 'Supprimer')} ${esc(x.n)}">×</button></div></li>`,
        )
        .join('')}</ul>`
    : ''
}`;
    for (const im of B.querySelectorAll('[data-imgi]')) {
      const x = IMGS.find(y => y.id === im.dataset.imgi);
      if (x) im.src = x.d;
    }
  }
  const ci = B.querySelector('.imgcur img');
  if (ci && IMGSHOW) ci.src = IMGSHOW.d;
}
{
  const card = document.getElementById('img_card');
  card.addEventListener('click', e => {
    const b = e.target.closest('button,[data-imgz],[data-imgi]');
    if (!b) return;
    if (b.dataset.imgz != null && IMGSHOW) imgZoom(IMGSHOW);
    else if (b.dataset.imgi) {
      const x = IMGS.find(y => y.id === b.dataset.imgi);
      if (x) imgZoom(x);
    } else if (b.id === 'img_hide') imgShow(null);
    else if (b.dataset.imgs) {
      const x = IMGS.find(y => y.id === b.dataset.imgs);
      if (x) imgShow(IMGSHOW && IMGSHOW.id === x.id ? null : x);
    } else if (b.dataset.imgd) {
      const id = b.dataset.imgd;
      if (IMGSHOW && IMGSHOW.id === id) imgShow(null);
      imgTx('readwrite', s => s.delete(id)).then(imgLoad);
    }
  });
  card.addEventListener('change', e => {
    if (e.target.id === 'img_file' && e.target.files.length) imgAdd([...e.target.files]);
  });
  card.addEventListener('dragover', e => {
    if (MP.role !== 'player') e.preventDefault();
  });
  card.addEventListener('drop', e => {
    if (MP.role === 'player') return;
    e.preventDefault();
    imgAdd([...(e.dataTransfer.files || [])]);
  });
}
imgLoad();
