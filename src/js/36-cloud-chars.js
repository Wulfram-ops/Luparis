// ---- WEB-003 lot D: characters in the cloud (ROADMAP §1.4) ----
// When signed in, each character of this browser is linked to a row of `characters`:
//   c.cloud = { id, rev, sum, owner }   (rev: last revision seen; sum: hash of what was last sent/received)
// Rules that keep it safe:
// - only what changed is sent (hash compare), so saving never loops;
// - a write only succeeds on the revision we last saw (optimistic lock); otherwise the remote version
//   is taken and the local one is kept as a copy: nothing is ever lost;
// - XP is set by the campaign GM (database rule): a player never sends it, and takes it when the GM did;
// - a character linked to another account, a demo character, or the GM's list seen by a player is never sent;
// - deleting a character here deletes its row (or remembers to, when offline).
var CCS = { busy: false, again: false, t: 0, lastPull: 0 };
const CC_DEL = 'luparis-cloud-deleted';

function ccOn() {
  return !!(CLOUD.user && CLOUD.sb && MP.role !== 'player');
}
// still the same account, and still on this browser's own characters? Asked again after every answer from the
// network: meanwhile the person may have joined a game, and CH.list is then the GM's list
function ccSame(uid) {
  return ccOn() && CLOUD.user.id === uid;
}
// a sheet was sent, but a game was joined before the answer: its link goes straight to the saved list
function ccLinkSaved(id, link) {
  const s = lsGet('luparis-chars', null),
    c = s && Array.isArray(s.list) ? s.list.find(x => x && x.id === id) : null;
  if (!c || (c.cloud && c.cloud.id !== link.id)) return;
  c.cloud = { ...(c.cloud || {}), ...link };
  lsSet('luparis-chars', s);
}
function ccHash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
// what goes to the database: the sheet without its link, and without XP unless you are the owner
function ccData(c) {
  const d = JSON.parse(JSON.stringify(c));
  delete d.cloud;
  delete d.demo;
  // a player sends back the XP the GM set (or none): the database refuses any other value
  if (!CLOUD.owner) {
    if (c.cloud && c.cloud.xp != null) d.xp = c.cloud.xp;
    else delete d.xp;
  }
  return d;
}
function ccMine(c) {
  return !c.demo && (!c.cloud || c.cloud.owner === CLOUD.user.id);
}
function ccMsg(en, fr) {
  CLOUD.err = L2(en, fr);
  if (typeof cloudRender === 'function') cloudRender();
}
// a sheet received from the database becomes a local sheet (same defaults as at load)
function ccFromRow(row, local) {
  const d = row.data && typeof row.data === 'object' ? row.data : {};
  const c = Object.assign(blankC(), JSON.parse(JSON.stringify(d)));
  c.id = local ? local.id : !d.id || CH.list.some(x => x.id === d.id) ? tid() : d.id;
  if (d.xp == null && local) c.xp = local.xp; // the GM has not set it: keep ours
  if (c.camp == null) c.camp = '';
  if (!c.used) c.used = { hp: 0, mana: 0, st: 0 };
  delete c.demo;
  // a row written by an older site (thresholds, XP) becomes a v2 sheet like a local one (35-character.js)
  if (d.rv !== RV) c.rv = 0;
  charFix(c);
  c.cloud = {
    id: row.id,
    rev: row.rev || 0,
    sum: '',
    owner: CLOUD.user.id,
    xp: d.xp == null ? null : d.xp,
    camp: row.campaign_id || '', // lot E: the online campaign it sits in (a column, not part of the sheet)
  };
  c.cloud.sum = ccHash(JSON.stringify(ccData(c)));
  return c;
}
function ccKeepCopy(local) {
  const copy = JSON.parse(JSON.stringify(local));
  delete copy.cloud;
  copy.id = tid();
  copy.name = (copy.name || '?') + L2(' (local copy)', ' (copie locale)');
  CH.list.push(copy);
  ccMsg(
    `“${local.name || '?'}” was changed on another device: the online version is shown, yours is kept as a copy.`,
    `« ${local.name || '?'} » a été modifié sur un autre appareil : la version en ligne est affichée, la tienne est gardée en copie.`,
  );
}
function ccReplace(local, row) {
  const next = ccFromRow(row, local),
    i = CH.list.indexOf(local);
  if (i >= 0) CH.list[i] = next;
  if (C === local) C = next;
}

// pull: take what changed online since we last saw it, and bring characters made on other devices
async function ccPull() {
  if (!ccOn()) return false;
  CCS.lastPull = Date.now();
  const uid = CLOUD.user.id;
  const { data: rows, error } = await CLOUD.sb.from('characters').select('id, data, rev, campaign_id').eq('owner', uid);
  if (error || !Array.isArray(rows) || !ccSame(uid)) return false;
  const gone = new Set(lsGet(CC_DEL, []) || []);
  let changed = false;
  for (const row of rows) {
    if (!row || !row.id || gone.has(row.id)) continue;
    const local = CH.list.find(c => c.cloud && c.cloud.id === row.id);
    if (!local) {
      CH.list.push(ccFromRow(row, null));
      changed = true;
    } else if ((row.rev || 0) > (local.cloud.rev || 0)) {
      if (row.campaign_id !== undefined) local.cloud.camp = row.campaign_id || '';
      if (ccHash(JSON.stringify(ccData(local))) !== local.cloud.sum) ccKeepCopy(local);
      ccReplace(local, row);
      changed = true;
    }
  }
  if (changed) ccSaved(true);
  return changed;
}
// push: send the sheets that changed, one by one
async function ccPush() {
  if (!ccOn()) return;
  if (CCS.busy) {
    CCS.again = true;
    return;
  }
  CCS.busy = true;
  const uid = CLOUD.user.id;
  let changed = false,
    redraw = false;
  try {
    // deletions made offline first
    const gone = lsGet(CC_DEL, []) || [];
    if (gone.length) {
      const left = [];
      for (const id of gone) {
        const { error } = await CLOUD.sb.from('characters').delete().eq('id', id);
        if (error) left.push(id);
      }
      lsSet(CC_DEL, left);
    }
    if (!ccSame(uid)) return;
    for (const c of [...CH.list]) {
      if (!ccMine(c)) continue;
      const d = ccData(c),
        sum = ccHash(JSON.stringify(d));
      if (!c.cloud) {
        const { data: row, error } = await CLOUD.sb
          .from('characters')
          .insert({ owner: uid, data: d })
          .select('id, rev')
          .single();
        if (error || !row) throw error || new Error('insert');
        const link = { id: row.id, rev: row.rev || 0, sum, owner: uid };
        if (!ccSame(uid)) return void ccLinkSaved(c.id, link);
        c.cloud = link;
        changed = true;
      } else if (sum !== c.cloud.sum) {
        const { data: rows, error } = await CLOUD.sb
          .from('characters')
          .update({ data: d })
          .eq('id', c.cloud.id)
          .eq('rev', c.cloud.rev || 0)
          .select('rev');
        if (error) throw error;
        if (!ccSame(uid)) {
          if (rows && rows.length) ccLinkSaved(c.id, { id: c.cloud.id, rev: rows[0].rev, sum });
          return;
        }
        if (rows && rows.length) {
          c.cloud.rev = rows[0].rev;
          c.cloud.sum = sum;
        } else {
          // changed elsewhere, or deleted elsewhere
          const { data: row } = await CLOUD.sb
            .from('characters')
            .select('id, data, rev')
            .eq('id', c.cloud.id)
            .maybeSingle();
          if (!ccSame(uid)) return;
          if (row) {
            ccKeepCopy(c);
            ccReplace(c, row);
            redraw = true;
          } else delete c.cloud; // deleted on another device: sent again as a new row next time
        }
        changed = true;
      }
    }
  } catch (e) {
    ccMsg(
      'Online save failed; your characters are safe in this browser and will be sent again.',
      "L'enregistrement en ligne a échoué ; tes personnages restent dans ce navigateur et seront renvoyés.",
    );
  } finally {
    CCS.busy = false;
    if (changed) ccSaved(redraw);
    if (CCS.again) {
      CCS.again = false;
      ccQueue();
    }
  }
}
function ccSaved(redraw) {
  saveCNowBase();
  if (redraw)
    renderSheet(); // only when sheets came from elsewhere: never while you type
  else if (!CH.active) renderList(); // the ☁ marks of the list
}
function ccQueue() {
  if (!ccOn()) return;
  clearTimeout(CCS.t);
  CCS.t = setTimeout(ccPush, 800);
}
// sign-in: first take what is online, then send what is only here
async function ccSync() {
  if (!ccOn()) return;
  try {
    await ccPull();
  } catch (e) {}
  await ccPush();
}
// a character deleted here
function ccDelete(c) {
  if (!c || !c.cloud || !CLOUD.user || c.cloud.owner !== CLOUD.user.id) return;
  const gone = lsGet(CC_DEL, []) || [];
  if (!gone.includes(c.cloud.id)) gone.push(c.cloud.id);
  lsSet(CC_DEL, gone);
  ccQueue();
}
// every local save also schedules the cloud one (only changed sheets are sent)
wrap('saveCNow', next => {
  next();
  ccQueue();
});
// back on the tab after a while: look for changes made on another device
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ccOn() && Date.now() - CCS.lastPull > 60000) ccPull().catch(() => {});
});
