// ---- Loot (WEB-020, Fred 9 December 2026): the GM lays a loot of catalogue items and coins, by hand or drawn from
// weighted loot tables, then shows it to the players. Each player takes what they want from the Scene's « Loot »
// panel (the host decides, like a shop deal: the item must still be there, one answer per request id); the GM shares
// the coins in equal parts between the heroes at the table, the remainder stays in the loot. Taking and sharing are
// noted in the Rolls and can be cancelled with the shops' « Cancel the last deal ». Kept with the shops (`luparis-shops`).
function lootOf() {
  if (!SHOPS.loot || typeof SHOPS.loot !== 'object') SHOPS.loot = {};
  const L = SHOPS.loot;
  if (!Array.isArray(L.tables)) L.tables = [];
  if (!L.cur || !Array.isArray(L.cur.items)) L.cur = { items: [], cu: 0, open: false };
  L.cur.cu = Math.max(0, Math.min(MONEY_MAX, Math.round(+L.cur.cu || 0)));
  return L;
}
let LOOTV = null; // the loot shown to the players, as a player sees it
// what players see: names, descriptions and quantities, never the tables
function lootView() {
  const L = lootOf();
  if (!L.cur.open) return null;
  return {
    items: L.cur.items
      .filter(x => x.q > 0 && shopItem(x.iid))
      .map(x => ({ id: x.id, n: shopName(shopItem(x.iid)), d: shopItem(x.iid).d || '', q: x.q })),
    cu: L.cur.cu,
  };
}
function lootAdd(iid, q) {
  const L = lootOf(),
    x = L.cur.items.find(y => y.iid === iid);
  if (x) x.q += q;
  else L.cur.items.push({ id: tid(), iid, q });
}
// one table drawn: `k` weighted draws among its rows, plus coins between its two bounds
function lootDraw(t) {
  if (!t) return;
  const rows = t.rows.filter(r => r.w > 0 && shopItem(r.iid)),
    sum = rows.reduce((a, r) => a + r.w, 0);
  for (let i = 0; i < t.k && sum > 0; i++) {
    let r = Math.random() * sum;
    const hit = rows.find(x => (r -= x.w) < 0) || rows[rows.length - 1];
    lootAdd(hit.iid, Math.max(1, hit.q));
  }
  const lo = Math.min(t.lo, t.hi),
    hi = Math.max(t.lo, t.hi);
  lootOf().cur.cu += lo + Math.floor(Math.random() * (hi - lo + 1));
}
function lootTake(c, lid, q) {
  const L = lootOf(),
    x = L.cur.items.find(y => y.id === lid),
    it = x && shopItem(x.iid);
  q = Math.round(+q);
  if (!c || !L.cur.open || !x || !it || !(q >= 1)) return L2('Already taken.', 'Déjà pris.');
  if (x.q < q) return L2('Not that many left.', 'Il n’en reste pas autant.');
  x.q -= q;
  L.cur.items = L.cur.items.filter(y => y.q > 0);
  shopGive(c, it, q);
  invOf(c).tx = (invOf(c).tx || 0) + 1;
  SHOPS.log.unshift({ t: Date.now(), cid: c.id, op: 'take', iid: it.id, q, cost: 0 });
  if (SHOPS.log.length > SHOP_LOG) SHOPS.log.length = SHOP_LOG;
  pushRoll(`${esc(c.name || '?')} ${L2('takes', 'prend')} ${q} × ${esc(shopName(it))}`, L2('Loot', 'Butin'));
  lootDone();
  return '';
}
// the coins in equal parts between the heroes at the table (or the chosen ones); the rest stays in the loot
function lootShare(heroes) {
  const L = lootOf(),
    n = heroes.length;
  if (!n || !L.cur.cu) return;
  const part = Math.floor(L.cur.cu / n);
  if (!part) return;
  for (const c of heroes) {
    invOf(c).cu = Math.min(MONEY_MAX, invOf(c).cu + part);
    invOf(c).tx = (invOf(c).tx || 0) + 1;
  }
  L.cur.cu -= part * n;
  SHOPS.log.unshift({ t: Date.now(), op: 'share', ids: heroes.map(c => c.id), cost: part });
  if (SHOPS.log.length > SHOP_LOG) SHOPS.log.length = SHOP_LOG;
  pushRoll(
    `${L2('Coins shared', 'Pièces partagées')} : ${moneyHtml(part)} × ${n} (${heroes.map(c => esc(c.name || '?')).join(', ')})`,
    L2('Loot', 'Butin'),
  );
  lootDone();
}
// cancel a take or a share (called by shopUndo)
function lootUndo(d) {
  if (d.op === 'take') {
    const c = CH.list.find(x => x.id === d.cid),
      it = shopItem(d.iid);
    if (c && it) {
      shopGive(c, it, -d.q);
      invOf(c).tx = (invOf(c).tx || 0) + 1;
      lootAdd(d.iid, d.q);
    }
  } else if (d.op === 'share') {
    for (const id of d.ids || []) {
      const c = CH.list.find(x => x.id === id);
      if (!c) continue;
      const back = Math.min(invOf(c).cu, d.cost);
      invOf(c).cu -= back;
      invOf(c).tx = (invOf(c).tx || 0) + 1;
      lootOf().cur.cu += back;
    }
  }
  pushRoll(L2('Loot: last action cancelled', 'Butin : dernière action annulée'), L2('Loot', 'Butin'));
}
function lootDone() {
  saveCNow();
  shopSave();
  if (MP.role === 'host') mpPushNow();
  if (C && CH.active) renderSheet();
  if (typeof renderHand === 'function') renderHand();
  renderShop();
  renderLoot();
}
function lootHost(m, conn) {
  if (!conn.me || conn.prole !== 'player') return;
  const rid = String(m.rid || '').slice(0, 20),
    seen = SHOP_SEEN.get(conn) || new Set();
  SHOP_SEEN.set(conn, seen);
  if (!rid || seen.has(rid)) return;
  seen.add(rid);
  const err = lootTake(
    CH.list.find(x => x.id === conn.me),
    String(m.lid || ''),
    m.q,
  );
  mpSend({ type: 'lootr', rid, err }, conn);
}
let lootMsg = '';
function lootRecv(v) {
  const was = !!LOOTV;
  LOOTV =
    v && typeof v === 'object' && Array.isArray(v.items)
      ? {
          items: v.items.slice(0, 200).map(x => ({
            id: String(x.id),
            n: String(x.n).slice(0, 60),
            d: String(x.d || '').slice(0, 300),
            q: Math.max(0, Math.round(+x.q || 0)),
          })),
          cu: Math.max(0, +v.cu || 0),
        }
      : null;
  if (!was && LOOTV) lootMsg = '';
  renderLoot();
  if (was !== !!LOOTV && typeof sceneApply === 'function') sceneApply();
}
function renderLoot() {
  const B = $('bt_box');
  if (!B) return;
  const msg = `<p class="small mc-msg" role="status">${esc(lootMsg)}</p>`;
  if (MP.role === 'player') {
    const v = LOOTV;
    if (!v) {
      B.innerHTML = `<p class="small">${L2('No loot shown.', 'Aucun butin montré.')}</p>`;
      return;
    }
    B.innerHTML = `<ul class="mcl">${v.items.map(x => `<li><span title="${esc(x.d)}">${esc(x.n)} ×${x.q}</span><button type="button" class="go" data-btake="${esc(x.id)}">${L2('Take one', 'En prendre 1')}</button></li>`).join('') || `<li class="small">${L2('Nothing left.', 'Il ne reste rien.')}</li>`}</ul>${v.cu ? `<p class="small">${L2('Coins (shared by the GM)', 'Pièces (partagées par le MJ)')} : ${moneyHtml(v.cu)}</p>` : ''}${msg}`;
    return;
  }
  const L = lootOf(),
    cur = L.cur,
    t = L.tables.find(x => x.id === L.sel) || L.tables[0] || null;
  if (t) L.sel = t.id;
  const catOpts = sel =>
    SHOPS.cat
      .map(it => `<option value="${esc(it.id)}"${it.id === sel ? ' selected' : ''}>${esc(shopName(it))}</option>`)
      .join('');
  const heroes = typeof tableHeroes === 'function' ? tableHeroes() : [];
  const who = $('bt_who') && $('bt_who').value;
  B.innerHTML = `<ul class="mcl">${cur.items.map(x => `<li><span>${esc(shopName(shopItem(x.iid)))}</span><input type="number" min="0" max="9999" value="${x.q}" data-btq="${esc(x.id)}" aria-label="${L2('Quantity', 'Quantité')}"><button type="button" data-bgive="${esc(x.id)}">${L2('Give', 'Donner')}</button><button type="button" data-bdel="${esc(x.id)}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`).join('') || `<li class="small">${L2('Empty loot: add items or draw on a table.', 'Butin vide : ajoute des objets ou tire sur une table.')}</li>`}</ul>
<div class="row"><select id="bt_add" aria-label="${L2('Catalogue item', 'Objet du catalogue')}">${catOpts('')}</select><button type="button" data-bt="add">${L2('Add', 'Ajouter')}</button></div>
<div class="row"><label>${L2('Coins', 'Pièces')} <input id="bt_cu" maxlength="40" value="${esc(moneyText(cur.cu))}"></label><button type="button" data-bt="share"${cur.cu && heroes.length ? '' : ' disabled'} title="${L2('Equal parts between the heroes at the table', 'Parts égales entre les héros à la table')}">${L2('Share', 'Partager')} (${heroes.length})</button></div>
<div class="row"><label>${L2('To', 'À')} <select id="bt_who">${CH.list.map(c => `<option value="${esc(c.id)}"${c.id === who ? ' selected' : ''}>${esc(c.name || '?')}</option>`).join('')}</select></label><button type="button" class="go" data-bt="open">${cur.open ? L2('Hide from the players', 'Cacher aux joueurs') : L2('Show the players', 'Montrer aux joueurs')}</button><button type="button" data-bt="clear">${L2('Empty', 'Vider')}</button>${SHOPS.log[0] && (SHOPS.log[0].op === 'take' || SHOPS.log[0].op === 'share') ? `<button type="button" data-bt="undo">${L2('Cancel the last take', 'Annuler la dernière prise')}</button>` : ''}</div>${msg}
<details class="mc-cat"${L.openT ? ' open' : ''}><summary>${L2('Loot tables', 'Tables de butin')} (${L.tables.length})</summary>
<div class="row"><select id="bt_tsel" aria-label="${L2('Table', 'Table')}">${L.tables.map(x => `<option value="${esc(x.id)}"${x === t ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select><button type="button" data-bt="tnew">${L2('New', 'Nouvelle')}</button>${t ? `<button type="button" data-bt="tdel" aria-label="${L2('Delete the table', 'Supprimer la table')}">×</button><button type="button" class="go" data-bt="draw">${L2('Draw', 'Tirer')}</button>` : ''}</div>
${
  t
    ? `<div class="row"><label>${L2('Name', 'Nom')} <input id="bt_tn" maxlength="60" value="${esc(t.n)}"></label><label>${L2('Draws', 'Tirages')} <input id="bt_tk" type="number" min="0" max="20" value="${t.k}"></label></div>
<div class="row"><label>${L2('Coins from', 'Pièces de')} <input id="bt_lo" maxlength="40" value="${esc(moneyText(t.lo))}"></label><label>${L2('to', 'à')} <input id="bt_hi" maxlength="40" value="${esc(moneyText(t.hi))}"></label></div>
<ul class="mcc btr">${t.rows.map((r, i) => `<li><select data-btr="${i}" data-f="iid" aria-label="${L2('Item', 'Objet')}">${catOpts(r.iid)}</select><input type="number" min="0" max="999" value="${r.w}" data-btr="${i}" data-f="w" title="${L2('Weight (chances)', 'Poids (chances)')}" aria-label="${L2('Weight', 'Poids')}"><input type="number" min="1" max="999" value="${r.q}" data-btr="${i}" data-f="q" title="${L2('Quantity per draw', 'Quantité par tirage')}" aria-label="${L2('Quantity', 'Quantité')}"><button type="button" data-btrdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`).join('')}</ul>
<button type="button" data-bt="trow">${L2('+ Row', '+ Ligne')}</button><p class="small">${L2('Each draw picks one row; a row of weight 3 comes three times as often as a row of weight 1.', 'Chaque tirage choisit une ligne ; une ligne de poids 3 sort trois fois plus souvent qu’une ligne de poids 1.')}</p>`
    : ''
}</details>`;
}
$('bt_box').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const ds = b.dataset;
  if (ds.btake) {
    if (MP.role !== 'player') return;
    lootMsg = L2('Sent to the GM…', 'Envoyé au MJ…');
    mpSend({ type: 'loot', lid: ds.btake, q: 1, rid: Math.random().toString(36).slice(2, 12) });
    renderLoot();
    return;
  }
  if (MP.role === 'player') return;
  const L = lootOf(),
    t = L.tables.find(x => x.id === L.sel);
  lootMsg = '';
  if (ds.bt === 'add' && $('bt_add').value) lootAdd($('bt_add').value, 1);
  else if (ds.bt === 'undo') return shopUndo();
  else if (ds.bt === 'share') return lootShare(typeof tableHeroes === 'function' ? tableHeroes() : []);
  else if (ds.bt === 'open') L.cur.open = !L.cur.open;
  else if (ds.bt === 'clear') L.cur = { items: [], cu: 0, open: L.cur.open };
  else if (ds.bgive) {
    const c = CH.list.find(x => x.id === $('bt_who').value);
    const was = L.cur.open;
    L.cur.open = true; // the GM gives from the loot as if the hero took it
    lootMsg = lootTake(c, ds.bgive, 1);
    L.cur.open = was;
    shopSave();
    renderLoot();
    return;
  } else if (ds.bdel) L.cur.items = L.cur.items.filter(x => x.id !== ds.bdel);
  else if (ds.bt === 'tnew') {
    const x = { id: tid(), n: L2('New table', 'Nouvelle table'), k: 2, lo: 0, hi: 0, rows: [] };
    L.tables.push(x);
    L.sel = x.id;
    L.openT = true;
  } else if (ds.bt === 'tdel' && t) {
    if (b.dataset.sure !== '1') {
      b.dataset.sure = '1';
      b.textContent = L2('Delete?', 'Supprimer ?');
      return;
    }
    L.tables = L.tables.filter(x => x !== t);
    L.sel = L.tables[0] ? L.tables[0].id : null;
  } else if (ds.bt === 'draw' && t) lootDraw(t);
  else if (ds.bt === 'trow' && t && SHOPS.cat[0]) t.rows.push({ iid: SHOPS.cat[0].id, w: 1, q: 1 });
  else if (ds.btrdel != null && t) t.rows.splice(+ds.btrdel, 1);
  else return;
  shopSave();
  renderLoot();
});
$('bt_box').addEventListener('change', e => {
  const t2 = e.target;
  if (MP.role === 'player') return;
  const L = lootOf(),
    t = L.tables.find(x => x.id === L.sel),
    money = (inp, set) => {
      const v = inp.value.trim() ? moneyParse(inp.value) : 0;
      if (v == null) {
        inp.setCustomValidity(L2('Unreadable amount', 'Montant illisible'));
        inp.reportValidity();
        return;
      }
      inp.setCustomValidity('');
      set(v);
    };
  if (t2.id === 'bt_cu') money(t2, v => (L.cur.cu = v));
  else if (t2.dataset.btq) {
    const x = L.cur.items.find(y => y.id === t2.dataset.btq);
    if (x) x.q = Math.max(0, Math.min(9999, Math.round(+t2.value || 0)));
    L.cur.items = L.cur.items.filter(y => y.q > 0);
  } else if (t2.id === 'bt_tsel') L.sel = t2.value;
  else if (t2.id === 'bt_tn' && t) t.n = t2.value.trim().slice(0, 60) || t.n;
  else if (t2.id === 'bt_tk' && t) t.k = Math.max(0, Math.min(20, Math.round(+t2.value || 0)));
  else if (t2.id === 'bt_lo' && t) money(t2, v => (t.lo = v));
  else if (t2.id === 'bt_hi' && t) money(t2, v => (t.hi = v));
  else if (t2.dataset.btr != null && t && t.rows[+t2.dataset.btr]) {
    const r = t.rows[+t2.dataset.btr],
      f = t2.dataset.f;
    if (f === 'iid') r.iid = t2.value;
    else r[f] = Math.max(f === 'q' ? 1 : 0, Math.min(999, Math.round(+t2.value || 0)));
  } else if (t2.id === 'bt_who') return;
  else return;
  shopSave();
  if (t2.id === 'bt_tsel' || t2.id === 'bt_cu' || t2.dataset.btq) renderLoot();
});
$('bt_box').addEventListener(
  'toggle',
  e => {
    if (e.target.classList.contains('mc-cat')) lootOf().openT = e.target.open;
  },
  true,
);
renderLoot();
