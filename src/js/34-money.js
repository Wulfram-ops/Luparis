// Money (Fred, 9 December 2026): copper, silver, gold and luparium, 100 of each make one of the next,
// as in WoW. The coins and the rate come from foundry/luparis-playtest/rules.json (`CUR`, shared with
// Foundry): renaming the luparium is one line there. A character keeps one whole number of copper in
// `c.inv.cu`; the old handfuls, bags and chests were set back to zero on Fred's choice.
const MONEY_MAX = 1e12;
function moneyParts(cu) {
  let n = Math.max(0, Math.floor(+cu || 0));
  const out = [];
  CUR.coins.forEach((coin, i) => {
    const last = i === CUR.coins.length - 1,
      q = last ? n : n % CUR.rate;
    out.push(q);
    n = last ? 0 : Math.floor(n / CUR.rate);
  });
  return out; // lowest coin first
}
function coinLabel(coin) {
  return coin[lang === 'fr' ? 'fr' : 'en'];
}
// 1 L 23 po 45 pa 67 pc: highest coin first, empty coins left out, 0 shown in copper
function moneyHtml(cu) {
  const parts = moneyParts(cu),
    shown = [];
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i]) shown.push([i, parts[i]]);
  if (!shown.length) shown.push([0, 0]);
  return `<span class="money">${shown
    .map(([i, q]) => {
      const coin = CUR.coins[i],
        lb = coinLabel(coin);
      return `<span class="coin co-${coin.id}" title="${esc(lb[0])}"><b>${q}</b> ${esc(lb[1])}</span>`;
    })
    .join(' ')}</span>`;
}
function moneyText(cu) {
  const parts = moneyParts(cu),
    shown = [];
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i]) shown.push(`${parts[i]} ${coinLabel(CUR.coins[i])[1]}`);
  return shown.length ? shown.join(' ') : `0 ${coinLabel(CUR.coins[0])[1]}`;
}
// "2 po 50 pa", "3gp 5sp", "1 L", "12 cuivre"; a bare number counts in gold. null when unreadable.
function moneyParse(s) {
  const str = String(s || '')
    .trim()
    .toLowerCase();
  if (!str) return null;
  const units = [];
  CUR.coins.forEach((coin, i) => {
    const v = CUR.rate ** i;
    for (const k of ['en', 'fr']) for (const w of coin[k]) units.push([w.toLowerCase(), v]);
  });
  units.sort((a, b) => b[0].length - a[0].length);
  const gold = CUR.rate ** Math.min(2, CUR.coins.length - 1);
  let total = 0,
    rest = str,
    any = false;
  const re = /^\s*(\d+(?:[.,]\d+)?)\s*([^\d\s.,]*)\s*/;
  while (rest) {
    const m = rest.match(re);
    if (!m) return null;
    const n = +m[1].replace(',', '.'),
      u = m[2];
    let v = gold;
    if (u) {
      const hit = units.find(z => z[0] === u) || units.find(z => z[0] === u.replace(/s$/, ''));
      if (!hit) return null;
      v = hit[1];
    }
    total += n * v;
    any = true;
    rest = rest.slice(m[0].length);
  }
  if (!any) return null;
  return Math.min(MONEY_MAX, Math.round(total));
}
// Adds (or removes, when negative) copper to a character; refuses to go below zero.
function moneyAdd(c, delta) {
  const v = invOf(c),
    next = v.cu + Math.round(delta);
  if (next < 0) return false;
  v.cu = Math.min(MONEY_MAX, next);
  return true;
}
function moneyForm(c) {
  const ex = lang === 'fr' ? 'ex. 2 po 50 pa' : 'e.g. 2 gp 50 sp';
  return `<form class="madd" data-madd="${esc(c.id)}" autocomplete="off"><input maxlength="40" placeholder="${ex}" aria-label="${L2('Amount', 'Montant')}"><button type="submit" value="1" aria-label="${L2('Add to the purse', 'Ajouter à la bourse')}">+</button><button type="submit" value="-1" aria-label="${L2('Take from the purse', 'Retirer de la bourse')}">−</button><span class="small mmsg" role="status"></span></form>`;
}
document.addEventListener('submit', e => {
  const f = e.target;
  if (!f.dataset || f.dataset.madd == null) return;
  e.preventDefault();
  const c = CH.list.find(x => x.id === f.dataset.madd),
    inp = f.querySelector('input'),
    msg = f.querySelector('.mmsg');
  if (!c) return;
  const n = moneyParse(inp.value),
    sign = e.submitter && e.submitter.value === '-1' ? -1 : 1;
  if (n == null) {
    msg.textContent = L2('Unreadable amount.', 'Montant illisible.');
    return;
  }
  if (!moneyAdd(c, sign * n)) {
    msg.textContent = L2('Not enough money.', 'Pas assez d’argent.');
    return;
  }
  inp.value = '';
  saveC();
  if (c === C && CH.active) renderSheet();
  if (typeof renderHand === 'function') renderHand();
});
