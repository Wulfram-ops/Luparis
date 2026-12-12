// ---- WEB-005: light lock on a token being dragged (ROADMAP §1.2 « verrou léger pendant qu'un token est tenu »)
// The host is the authority. Whoever starts dragging a token holds it until they let go: nobody else can grab it
// meanwhile, and everyone else sees who holds it. A hold ends on release, when its tab leaves, or after HOLD_TTL.
// Only token ids and the holder's name travel; hidden tokens are never announced to players.
const HOLD_TTL = 20000;
// HOLD (05-state.js): token id → { n: name shown, me: holder's character id ('' for the GM), c: conn or 'gm', t }
let holdTimer = null;

function holdMine(h) {
  if (!h) return true;
  if (MP.role === 'host') return h.c === 'gm';
  return !!MP.me && h.me === MP.me;
}
function holdFresh(h) {
  return !!h && (MP.role !== 'host' || Date.now() - h.t < HOLD_TTL);
}
// may this browser start dragging token k? false = someone else holds it
function holdFree(k) {
  const h = k && HOLD.get(k.id);
  return !holdFresh(h) || holdMine(h);
}
function holdName(conn) {
  const ch = conn && conn.me && CH.list.find(c => c.id === conn.me);
  return ch ? ch.name : L2('A player', 'Un joueur');
}
// host: share the current holds with everyone (names only, never a hidden token)
function holdBroadcast() {
  if (MP.role !== 'host') return;
  const now = Date.now();
  for (const [id, h] of HOLD) if (now - h.t >= HOLD_TTL) HOLD.delete(id);
  const hid = new Set(tokens.filter(k => k.hid).map(k => k.id)),
    h = [...HOLD].filter(([id]) => !hid.has(id)).map(([id, x]) => [id, x.n, x.me]);
  mpSend({ type: 'hold', h });
  clearTimeout(holdTimer);
  if (HOLD.size) holdTimer = setTimeout(() => (holdBroadcast(), draw()), HOLD_TTL);
}
// called when a drag starts (true = go on) and when it ends
function holdStart(k) {
  if (!MP.role || !k) return true;
  if (!holdFree(k)) {
    const h = HOLD.get(k.id);
    info.textContent = L2(`${h.n} is moving this token.`, `${h.n} déplace ce pion.`);
    return false;
  }
  if (MP.role === 'host') {
    HOLD.set(k.id, { n: L2('GM', 'MJ'), me: '', c: 'gm', t: Date.now() });
    holdBroadcast();
  } else mpSend({ type: 'hold', id: k.id, on: 1 });
  return true;
}
function holdEnd(k) {
  if (!MP.role || !k) return;
  if (MP.role === 'host') {
    const h = HOLD.get(k.id);
    if (h && h.c === 'gm') {
      HOLD.delete(k.id);
      holdBroadcast();
    }
  } else mpSend({ type: 'hold', id: k.id, on: 0 });
}
// host: a player takes or lets go of one of their own tokens
function holdHost(m, conn) {
  const k = tokens.find(x => x.id === m.id);
  if (!k || !conn.me || k.cid !== conn.me || conn.prole === 'spec') return;
  const h = HOLD.get(k.id);
  if (m.on) {
    if (holdFresh(h) && h.c !== conn) return holdBroadcast(); // already held: the player gets the current holds
    HOLD.set(k.id, { n: holdName(conn), me: conn.me, c: conn, t: Date.now() });
  } else if (h && h.c === conn) HOLD.delete(k.id);
  else return;
  holdBroadcast();
  draw();
}
// host: is a move of token k by conn refused because someone else holds it?
function holdBlocks(k, conn) {
  const h = k && HOLD.get(k.id);
  return holdFresh(h) && h.c !== conn;
}
// host: a tab left, its holds go with it
function holdDrop(conn) {
  let any = false;
  for (const [id, h] of HOLD)
    if (h.c === conn) {
      HOLD.delete(id);
      any = true;
    }
  if (any) {
    holdBroadcast();
    draw();
  }
}
// player: the host's list of holds
function holdRecv(m) {
  uiSet({
    HOLD: new Map(
      (Array.isArray(m.h) ? m.h : [])
        .filter(e => Array.isArray(e) && typeof e[0] === 'string')
        .map(([id, n, me]) => [id, { n: String(n || '').slice(0, 60), me: String(me || '') }]),
    ),
  });
  draw();
}
// drawn over a held token for everyone but the holder: a hand-written name tag
function holdLabel(k, cx, cy, r) {
  const h = HOLD.get(k.id);
  if (!holdFresh(h) || holdMine(h)) return;
  ctx.save();
  ctx.font = `700 ${Math.max(10, Math.min(14, TW * 0.28))}px "Alegreya Sans",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const tx = '✋ ' + h.n,
    y = cy - r - Math.max(10, TW * 0.3); // above the health bar
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.strokeText(tx, cx, y);
  ctx.fillStyle = '#1d1a17';
  ctx.fillText(tx, cx, y);
  ctx.restore();
}
