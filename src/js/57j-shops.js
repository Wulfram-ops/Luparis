// ---- Merchants (WEB-020, Fred 9 December 2026): the GM's catalogue of items with their prices, shops with a stock
// and a buy-back rate, opened to the players during a game. Players buy and sell from the Scene's « Merchant » panel;
// the host's browser decides every deal on its own copy of the sheets (enough money, stock never below zero, one
// answer per request id), notes it in the Rolls panel and can cancel the last one. Prices are whole numbers of copper
// (34-money.js); 0 means « price not set » and the item is not sold. Kept in this browser (`luparis-shops`).
const SHOP_KEY = 'luparis-shops',
  SHOP_LOG = 20,
  SHOP_QMAX = 999;
// Suggested prices (Fred, 9 December: « a ratio to the official rules, minding what differs in Luparis »).
// Ratio: 1 Luparis gold = 1 SRD gold piece (the Guild's fees and rewards are already on that scale), so 1 SRD silver
// = 10 pa and 1 SRD copper = 1 pa; Luparis copper is only for the smallest sums. Where Luparis differs: armour gives
// 1 to 8 points in a strict ladder, so the SRD armour prices are put back in rising order of protection; shields are
// priced by their Evasion bonus around the SRD shield (10 gp for +2); potions follow the SRD ladder of healing potions
// (50 / 150 / 500 / 5 000 gp) by the boxes they restore, Mana elixirs and the Vigor tonic (Luparis only) on the same
// ladder. Values in gold; the GM changes any of them in the catalogue.
const SHOP_PRICES = {
  'pot:soin': 50,
  'pot:soin2': 150,
  'pot:soin3': 500,
  'pot:soin5': 5000,
  'pot:vig': 50,
  'pot:el1': 50,
  'pot:el2': 150,
  'pot:el3': 500,
  'arm:cuir': 10,
  'arm:clou': 45,
  'arm:chem': 75,
  'arm:cuira': 150,
  'arm:demi': 400,
  'arm:cotte': 750,
  'arm:clib': 1000,
  'arm:harn': 1500,
  'shd:bocle': 5,
  'shd:rond': 8,
  'shd:ecu': 10,
  'shd:grand': 25,
  'shd:pavois': 30,
  'gear:rope': 1,
  'gear:ration': 0.5,
  'gear:torch': 0.01,
  'gear:oil': 0.1,
  'gear:lantern': 5,
  'gear:bedroll': 1,
  'gear:pack': 2,
  'gear:skin': 0.2,
  'gear:kit': 5,
  'gear:tools': 25,
  'gear:arrows': 1,
  'gear:bolts': 1,
  'gear:inn': 0.5,
};
// everyday gear of the SRD, at the same ratio
const SHOP_GEAR = {
  rope: ['Hempen rope (50 ft)', 'Corde de chanvre (15 m)'],
  ration: ['Rations (1 day)', 'Rations (1 jour)'],
  torch: ['Torch', 'Torche'],
  oil: ['Flask of oil', 'Flasque d’huile'],
  lantern: ['Hooded lantern', 'Lanterne à capote'],
  bedroll: ['Bedroll', 'Sac de couchage'],
  pack: ['Backpack', 'Sac à dos'],
  skin: ['Waterskin', 'Outre'],
  kit: ['Healer’s kit', 'Trousse de soins'],
  tools: ['Thieves’ tools', 'Outils de voleur'],
  arrows: ['Arrows (20)', 'Flèches (20)'],
  bolts: ['Crossbow bolts (20)', 'Carreaux (20)'],
  inn: ['Night at a modest inn', 'Nuit dans une auberge modeste'],
};
const shopSuggest = ref => Math.round((SHOP_PRICES[ref] || 0) * CUR.rate ** 2);
function shopSeed() {
  const cat = [],
    add = (id, ref) => cat.push({ id, ref, n: '', p: shopSuggest(ref), d: '' });
  for (const p of POTS) add('pot-' + p[0], 'pot:' + p[0]);
  for (const k of Object.keys(ARM)) if (k !== 'none') add('arm-' + k, 'arm:' + k);
  for (const k of Object.keys(SHD)) if (k !== 'none') add('shd-' + k, 'shd:' + k);
  for (const k of Object.keys(SHOP_GEAR)) add('gear-' + k, 'gear:' + k);
  return { cat, list: [], open: null, sel: null, log: [], pv: 1 };
}
function shopLoad() {
  const s = lsGet(SHOP_KEY, null);
  if (!s || !Array.isArray(s.cat) || !Array.isArray(s.list)) return shopSeed();
  s.log = Array.isArray(s.log) ? s.log.slice(0, SHOP_LOG) : [];
  // catalogues saved before the suggested prices: fill the prices still empty and add the missing entries
  // (once: a price the GM empties afterwards stays empty)
  if (!(s.pv >= 1)) {
    for (const x of shopSeed().cat) {
      const it = s.cat.find(y => y.id === x.id);
      if (!it) s.cat.push(x);
      else if (!it.p && it.ref) it.p = x.p;
    }
    s.pv = 1;
  }
  return s;
}
let SHOPS = shopLoad(),
  SHOPV = null; // the open shop as a player sees it (sent by the host)
const SHOP_SEEN = new Map(); // host: request ids already answered, per player
function shopSave() {
  lsSet(SHOP_KEY, SHOPS);
  if (MP.role === 'host') mpPush();
}
function shopRefName(ref) {
  const [k, v] = String(ref || '').split(':');
  if (k === 'pot') {
    const p = POTS.find(x => x[0] === v);
    return p ? tr(p[1]) : '';
  }
  if (k === 'arm' && ARM[v]) return tr(ARM[v][0]);
  if (k === 'shd' && SHD[v]) return tr(SHD[v][0]);
  if (k === 'gear' && SHOP_GEAR[v]) return tr(SHOP_GEAR[v]);
  return '';
}
const shopName = it => (it && (it.n || shopRefName(it.ref))) || '?';
const shopItem = iid => SHOPS.cat.find(x => x.id === iid) || null;
const shopById = id => SHOPS.list.find(x => x.id === id) || null;
function shopPrice(s, line) {
  const it = shopItem(line.iid);
  return line.p > 0 ? line.p : it ? it.p : 0;
}
// what one unit is bought back for: the catalogue price times the shop's rate, rounded down to the copper
const shopBack = (s, it) => Math.floor(((it ? it.p : 0) * (s ? s.buy : 0)) / 100);
// the open shop as players see it: names, prices and stock only, never the GM's notes
function shopView() {
  const s = shopById(SHOPS.open);
  if (!s) return null;
  return {
    id: s.id,
    n: s.n,
    buy: s.buy,
    items: s.stock
      .map(l => ({ l, it: shopItem(l.iid) }))
      .filter(x => x.it && shopPrice(s, x.l) > 0)
      .map(({ l, it }) => ({ iid: it.id, n: shopName(it), d: it.d || '', p: shopPrice(s, l), q: l.q })),
    back: SHOPS.cat
      .filter(it => it.p > 0)
      .map(it => ({ iid: it.id, n: shopName(it), ref: it.ref || '', p: shopBack(s, it) })),
  };
}
// how many of a catalogue item a character holds (potions by their counter, the rest by name)
function shopHeld(c, it) {
  const v = invOf(c);
  if (it.ref && it.ref.startsWith('pot:')) return v.pot[it.ref.slice(4)] || 0;
  const n = shopName(it).toLowerCase();
  return v.items
    .filter(
      x =>
        String(x.n || '')
          .trim()
          .toLowerCase() === n,
    )
    .reduce((a, x) => a + (+x.q || 0), 0);
}
function shopGive(c, it, q) {
  const v = invOf(c);
  if (it.ref && it.ref.startsWith('pot:')) {
    const k = it.ref.slice(4);
    v.pot[k] = Math.max(0, (v.pot[k] || 0) + q);
    return;
  }
  const n = shopName(it),
    low = n.toLowerCase();
  if (q > 0) {
    const x = v.items.find(
      x =>
        String(x.n || '')
          .trim()
          .toLowerCase() === low,
    );
    if (x) x.q = (+x.q || 0) + q;
    else v.items.push({ n: n.slice(0, 60), q, no: String(it.d || '').slice(0, 600) });
    return;
  }
  let left = -q;
  for (const x of v.items)
    if (
      left > 0 &&
      String(x.n || '')
        .trim()
        .toLowerCase() === low
    ) {
      const take = Math.min(left, +x.q || 0);
      x.q = (+x.q || 0) - take;
      left -= take;
    }
  v.items = v.items.filter(
    x =>
      !(
        String(x.n || '')
          .trim()
          .toLowerCase() === low && !(+x.q > 0)
      ),
  );
}
// one deal, decided on this browser's copy of the sheet. Returns an error text, or '' when done.
function shopDeal(c, op, sid, iid, q) {
  const s = shopById(sid),
    it = shopItem(iid);
  q = Math.round(+q);
  if (!c || !s || !it || !(q >= 1 && q <= SHOP_QMAX))
    return L2('This deal is not possible.', 'Cette transaction est impossible.');
  const v = invOf(c);
  let cost = 0,
    line = s.stock.find(l => l.iid === iid);
  if (op === 'buy') {
    if (!line) return L2('Not sold here.', 'Pas vendu ici.');
    const p = shopPrice(s, line);
    if (!(p > 0)) return L2('No price set.', 'Pas de prix fixé.');
    if (line.q >= 0 && line.q < q) return L2('Not enough in stock.', 'Stock insuffisant.');
    cost = p * q;
    if (v.cu < cost) return L2('Not enough money.', 'Pas assez d’argent.');
    v.cu -= cost;
    if (line.q >= 0) line.q -= q;
    shopGive(c, it, q);
  } else if (op === 'sell') {
    const p = shopBack(s, it);
    if (!(p > 0)) return L2('This shop does not buy it.', 'Ce marchand ne le rachète pas.');
    if (shopHeld(c, it) < q) return L2('You do not have that many.', 'Tu n’en as pas autant.');
    cost = p * q;
    shopGive(c, it, -q);
    v.cu = Math.min(MONEY_MAX, v.cu + cost);
    if (line) {
      if (line.q >= 0) line.q += q;
    } else s.stock.push({ iid, q });
  } else return L2('This deal is not possible.', 'Cette transaction est impossible.');
  invOf(c).tx = (invOf(c).tx || 0) + 1;
  SHOPS.log.unshift({ t: Date.now(), cid: c.id, op, sid, iid, q, cost });
  if (SHOPS.log.length > SHOP_LOG) SHOPS.log.length = SHOP_LOG;
  pushRoll(
    `${esc(c.name || '?')} ${op === 'buy' ? L2('buys', 'achète') : L2('sells', 'vend')} ${q} × ${esc(shopName(it))} · ${moneyHtml(cost)}`,
    s.n || L2('Merchant', 'Marchand'),
  );
  saveCNow();
  shopSave();
  if (MP.role === 'host') mpPushNow();
  if (c === C && CH.active) renderSheet();
  if (typeof renderHand === 'function') renderHand();
  renderShop();
  return '';
}
// GM: cancel the last deal (money, items and stock back as they were)
function shopUndo() {
  const d = SHOPS.log[0];
  if (!d) return;
  if (d.op === 'take' || d.op === 'share') {
    SHOPS.log.shift();
    lootUndo(d);
    return lootDone();
  }
  const c = CH.list.find(x => x.id === d.cid),
    s = shopById(d.sid),
    it = shopItem(d.iid);
  SHOPS.log.shift();
  if (c && it) {
    const v = invOf(c),
      sign = d.op === 'buy' ? 1 : -1;
    v.cu = Math.max(0, v.cu + sign * d.cost);
    shopGive(c, it, -sign * d.q);
    v.tx = (v.tx || 0) + 1;
    const line = s && s.stock.find(l => l.iid === d.iid);
    if (line && line.q >= 0) line.q = Math.max(0, line.q + sign * d.q);
    pushRoll(
      `${L2('Deal cancelled', 'Transaction annulée')} : ${esc(c.name || '?')} · ${d.q} × ${esc(shopName(it))}`,
      (s && s.n) || '',
    );
    saveCNow();
  }
  shopSave();
  if (MP.role === 'host') mpPushNow();
  if (typeof renderHand === 'function') renderHand();
  renderShop();
}
// host: a player's request, for their own character only, answered once per request id
function shopHost(m, conn) {
  if (!conn.me || conn.prole !== 'player' || SHOPS.open !== m.sid) return;
  const rid = String(m.rid || '').slice(0, 20),
    seen = SHOP_SEEN.get(conn) || new Set();
  SHOP_SEEN.set(conn, seen);
  if (!rid || seen.has(rid)) return;
  seen.add(rid);
  const c = CH.list.find(x => x.id === conn.me),
    err = shopDeal(c, m.op === 'sell' ? 'sell' : 'buy', String(m.sid), String(m.iid || ''), m.q);
  mpSend({ type: 'shopr', rid, err }, conn);
}
let shopMsg = '';
function shopAsk(op, iid, q) {
  if (MP.role === 'player') {
    if (!SHOPV) return;
    shopMsg = L2('Sent to the GM…', 'Envoyé au MJ…');
    mpSend({ type: 'shop', op, sid: SHOPV.id, iid, q, rid: Math.random().toString(36).slice(2, 12) });
    renderShop();
    return;
  }
  const s = shopById(SHOPS.sel),
    c = CH.list.find(x => x.id === $('mc_who').value);
  shopMsg = shopDeal(c, op, s && s.id, iid, q);
  renderShop();
}
// ---- the « Merchant » panel of the Scene
function renderShop() {
  const B = $('mc_box');
  if (!B) return;
  const qIn = (k, max) =>
    `<input type="number" min="1" max="${max}" value="1" class="mc-q" data-mcq="${esc(k)}" aria-label="${L2('Quantity', 'Quantité')}">`;
  const msg = `<p class="small mc-msg" role="status">${esc(shopMsg)}</p>`;
  if (MP.role === 'player') {
    const v = SHOPV,
      c = handChar();
    if (!v || !c) {
      B.innerHTML = `<p class="small">${L2('No shop is open.', 'Aucune boutique ouverte.')}</p>`;
      return;
    }
    const mine = v.back.filter(x => x.p > 0 && shopHeldView(c, x) > 0);
    B.innerHTML = `<h3>${esc(v.n)}</h3><p class="small">${L2('Your purse', 'Ta bourse')} : ${moneyHtml(invOf(c).cu)}</p>
<ul class="mcl">${v.items.map(x => `<li><span title="${esc(x.d)}">${esc(x.n)}</span><span>${moneyHtml(x.p)}</span><span class="small">${x.q < 0 ? '∞' : x.q}</span>${qIn('b' + x.iid, x.q < 0 ? SHOP_QMAX : x.q)}<button type="button" class="go" data-mcbuy="${esc(x.iid)}"${x.q === 0 ? ' disabled' : ''}>${L2('Buy', 'Acheter')}</button></li>`).join('') || `<li class="small">${L2('Nothing for sale.', 'Rien à vendre.')}</li>`}</ul>
<h4>${L2('Sell', 'Vendre')} (${v.buy} %)</h4><ul class="mcl">${mine.map(x => `<li><span>${esc(x.n)} ×${shopHeldView(c, x)}</span><span>${moneyHtml(x.p)}</span>${qIn('s' + x.iid, shopHeldView(c, x))}<button type="button" data-mcsell="${esc(x.iid)}">${L2('Sell', 'Vendre')}</button></li>`).join('') || `<li class="small">${L2('Nothing this shop buys back.', 'Rien que ce marchand rachète.')}</li>`}</ul>${msg}`;
    return;
  }
  const s = shopById(SHOPS.sel) || SHOPS.list[0] || null;
  if (s) SHOPS.sel = s.id;
  const heroes = (typeof tableHeroes === 'function' ? tableHeroes() : [])
    .concat(CH.list)
    .filter((c, i, a) => a.indexOf(c) === i);
  const who = $('mc_who') && $('mc_who').value;
  const catOpts = SHOPS.cat.map(it => `<option value="${esc(it.id)}">${esc(shopName(it))}</option>`).join('');
  B.innerHTML = `<div class="row mc-top"><select id="mc_sel" aria-label="${L2('Shop', 'Boutique')}">${SHOPS.list.map(x => `<option value="${esc(x.id)}"${s === x ? ' selected' : ''}>${esc(x.n)}${SHOPS.open === x.id ? ' · ' + L2('open', 'ouverte') : ''}</option>`).join('') || `<option value="">${L2('No shop yet', 'Aucune boutique')}</option>`}</select><button type="button" data-mc="new">${L2('New', 'Nouvelle')}</button>${s ? `<button type="button" data-mc="del" aria-label="${L2('Delete the shop', 'Supprimer la boutique')}">×</button>` : ''}</div>
${
  s
    ? `<div class="row"><label>${L2('Name', 'Nom')} <input id="mc_name" maxlength="60" value="${esc(s.n)}"></label><label>${L2('Buys back at', 'Rachète à')} <input id="mc_buy" type="number" min="0" max="100" value="${s.buy}"> %</label></div>
<ul class="mcl">${s.stock
        .map((l, i) => {
          const it = shopItem(l.iid),
            p = shopPrice(s, l);
          return `<li><span>${esc(shopName(it))}</span><span>${p > 0 ? moneyHtml(p) : `<i class="small">${L2('no price', 'sans prix')}</i>`}</span><input type="number" min="-1" max="9999" value="${l.q}" data-mcst="${i}" title="${L2('Stock (−1 = unlimited)', 'Stock (−1 = illimité)')}" aria-label="Stock">${qIn('b' + l.iid, SHOP_QMAX)}<button type="button" data-mcbuy="${esc(l.iid)}"${p > 0 ? '' : ' disabled'}>${L2('Sell to', 'Vendre à')}</button><button type="button" data-mcdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`;
        })
        .join('')}</ul>
<div class="row"><select id="mc_add" aria-label="${L2('Catalogue item', 'Objet du catalogue')}">${catOpts}</select><button type="button" data-mc="add">${L2('Add to stock', 'Ajouter au stock')}</button></div>
<div class="row"><label>${L2('Customer', 'Client')} <select id="mc_who">${heroes.map(c => `<option value="${esc(c.id)}"${c.id === who ? ' selected' : ''}>${esc(c.name || '?')}</option>`).join('')}</select></label>
<button type="button" class="go" data-mc="open">${SHOPS.open === s.id ? L2('Close the shop', 'Fermer la boutique') : L2('Open to the players', 'Ouvrir aux joueurs')}</button></div>`
    : `<p class="small">${L2('Create a shop, fill its stock from the catalogue, then open it to the players.', 'Crée une boutique, remplis son stock depuis le catalogue, puis ouvre-la aux joueurs.')}</p><select id="mc_who" hidden></select>`
}${msg}
<div class="mc-log"${SHOPS.log.length ? '' : ' hidden'}><h4>${L2('Last deals', 'Dernières transactions')}</h4><ol class="small">${SHOPS.log
    .slice(0, 5)
    .map(d => {
      const c = CH.list.find(x => x.id === d.cid);
      if (d.op === 'share')
        return `<li>${L2('Coins shared', 'Pièces partagées')} · ${moneyHtml(d.cost)} × ${(d.ids || []).length}</li>`;
      const verb =
        { buy: L2('bought', 'a acheté'), sell: L2('sold', 'a vendu'), take: L2('took', 'a pris') }[d.op] || '';
      return `<li>${esc((c && c.name) || '?')} · ${verb} ${d.q} × ${esc(shopName(shopItem(d.iid)))}${d.op === 'take' ? '' : ' · ' + moneyHtml(d.cost)}</li>`;
    })
    .join(
      '',
    )}</ol>${SHOPS.log.length ? `<button type="button" data-mc="undo">${L2('Cancel the last deal', 'Annuler la dernière')}</button>` : ''}</div>
<details class="mc-cat"><summary>${L2('Catalogue', 'Catalogue')} (${SHOPS.cat.length})</summary><p class="small">${L2('Prices are typed like the purse: « 2 po 50 pa ». No price, not for sale.', 'Les prix se tapent comme la bourse : « 2 po 50 pa ». Sans prix, pas de vente.')}</p><ul class="mcc">${SHOPS.cat.map((it, i) => `<li><input data-mccat="${i}" data-f="n" maxlength="60" value="${esc(it.n)}" placeholder="${esc(shopRefName(it.ref) || L2('Item', 'Objet'))}" aria-label="${L2('Name', 'Nom')}"><input data-mccat="${i}" data-f="p" maxlength="40" value="${it.p ? esc(moneyText(it.p)) : ''}" placeholder="${L2('price', 'prix')}" aria-label="${L2('Price', 'Prix')}"><input data-mccat="${i}" data-f="d" maxlength="300" value="${esc(it.d || '')}" placeholder="${L2('Description', 'Description')}" aria-label="Description"><button type="button" data-mccdel="${i}" aria-label="${L2('Remove', 'Retirer')}">×</button></li>`).join('')}</ul><button type="button" data-mc="cat">${L2('+ Item', '+ Objet')}</button></details>`;
}
// a player only knows their own sheet: potions by counter, other items by name
function shopHeldView(c, x) {
  const v = invOf(c);
  if (x.ref && x.ref.startsWith('pot:')) return v.pot[x.ref.slice(4)] || 0;
  const n = String(x.n).toLowerCase();
  return v.items
    .filter(
      y =>
        String(y.n || '')
          .trim()
          .toLowerCase() === n,
    )
    .reduce((a, y) => a + (+y.q || 0), 0);
}
$('mc_box').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const ds = b.dataset,
    qv = k => {
      const i = $('mc_box').querySelector(`[data-mcq="${CSS.escape(k)}"]`);
      return Math.max(1, Math.min(SHOP_QMAX, Math.round(+(i && i.value) || 1)));
    };
  if (ds.mcbuy) return shopAsk('buy', ds.mcbuy, qv('b' + ds.mcbuy));
  if (ds.mcsell) return shopAsk('sell', ds.mcsell, qv('s' + ds.mcsell));
  if (MP.role === 'player') return;
  const s = shopById(SHOPS.sel);
  shopMsg = '';
  if (ds.mc === 'new') {
    const x = { id: tid(), n: L2('New shop', 'Nouvelle boutique'), buy: 50, stock: [] };
    SHOPS.list.push(x);
    SHOPS.sel = x.id;
  } else if (ds.mc === 'del' && s) {
    if (b.dataset.sure !== '1') {
      b.dataset.sure = '1';
      b.textContent = L2('Delete?', 'Supprimer ?');
      return;
    }
    SHOPS.list = SHOPS.list.filter(x => x !== s);
    if (SHOPS.open === s.id) SHOPS.open = null;
    SHOPS.sel = SHOPS.list[0] ? SHOPS.list[0].id : null;
  } else if (ds.mc === 'add' && s) {
    const iid = $('mc_add').value;
    if (iid && !s.stock.some(l => l.iid === iid)) s.stock.push({ iid, q: -1 });
  } else if (ds.mc === 'open' && s) SHOPS.open = SHOPS.open === s.id ? null : s.id;
  else if (ds.mc === 'undo') return shopUndo();
  else if (ds.mc === 'cat') SHOPS.cat.push({ id: tid(), n: '', p: 0, d: '' });
  else if (ds.mcdel != null && s) s.stock.splice(+ds.mcdel, 1);
  else if (ds.mccdel != null) {
    const it = SHOPS.cat[+ds.mccdel];
    if (!it) return;
    SHOPS.cat.splice(+ds.mccdel, 1);
    for (const x of SHOPS.list) x.stock = x.stock.filter(l => l.iid !== it.id);
  } else return;
  shopSave();
  renderShop();
});
$('mc_box').addEventListener('change', e => {
  const t2 = e.target;
  if (MP.role === 'player') return;
  const s = shopById(SHOPS.sel);
  if (t2.id === 'mc_sel') SHOPS.sel = t2.value;
  else if (t2.id === 'mc_name' && s) s.n = t2.value.trim().slice(0, 60) || s.n;
  else if (t2.id === 'mc_buy' && s) s.buy = Math.max(0, Math.min(100, Math.round(+t2.value || 0)));
  else if (t2.dataset.mcst != null && s && s.stock[+t2.dataset.mcst])
    s.stock[+t2.dataset.mcst].q = Math.max(-1, Math.min(9999, Math.round(+t2.value || 0)));
  else if (t2.dataset.mccat != null) {
    const it = SHOPS.cat[+t2.dataset.mccat];
    if (!it) return;
    const f = t2.dataset.f;
    if (f === 'p') {
      const p = t2.value.trim() ? moneyParse(t2.value) : 0;
      if (p == null) {
        t2.setCustomValidity(L2('Unreadable price', 'Prix illisible'));
        t2.reportValidity();
        return;
      }
      t2.setCustomValidity('');
      it.p = p;
    } else it[f] = t2.value.slice(0, f === 'd' ? 300 : 60);
  } else return;
  shopSave();
  if (t2.dataset.mccat == null) renderShop();
});
// the player's answer from the host, and the open shop arriving with the state
function shopRecv(v) {
  const was = !!SHOPV;
  SHOPV =
    v && typeof v === 'object' && Array.isArray(v.items) && Array.isArray(v.back)
      ? {
          id: String(v.id || ''),
          n: String(v.n || '').slice(0, 60),
          buy: +v.buy || 0,
          items: v.items.slice(0, 200).map(x => ({
            iid: String(x.iid),
            n: String(x.n).slice(0, 60),
            d: String(x.d || '').slice(0, 300),
            p: Math.max(0, +x.p || 0),
            q: Math.round(+x.q),
          })),
          back: v.back.slice(0, 400).map(x => ({
            iid: String(x.iid),
            n: String(x.n).slice(0, 60),
            ref: String(x.ref || ''),
            p: Math.max(0, +x.p || 0),
          })),
        }
      : null;
  if (!was && SHOPV) shopMsg = '';
  renderShop();
  if (was !== !!SHOPV && typeof sceneApply === 'function') sceneApply();
}
renderShop();
