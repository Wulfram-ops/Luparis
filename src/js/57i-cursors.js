// ---- WEB-005: the others' cursors on the scene (ROADMAP §1.2 « curseurs et sélections des autres participants »)
// While a game runs, each player and the GM see where the others point on the battle map: a small arrow with
// the name, in the colour of that player's pencil (57h-ink.js). Positions are in squares (inkPt), sent at most
// ~12 times a second through the host, which relays them. The GM's cursor is never sent over the fog, nor
// while the GM prepares another map backstage. Spectators watch without a cursor of their own.
// CURS (05-state.js): id → { n: name, by: character id ('' = GM), p: [x, y], t }
const CUR_EVERY = 80, // ms between two sends
  CUR_TTL = 4000; // a cursor that stops moving disappears
let curLast = 0,
  curNext = null,
  curT = null;

function curSendable() {
  return (MP.role === 'host' && !MP.backstage) || (MP.role === 'player' && MP.prole !== 'spec' && !!MP.me);
}
// the local pointer moved (p = point in squares) or left the map (null)
function curMove(p) {
  if (!curSendable()) return;
  if (p && MP.role === 'host' && fogAt(Math.floor(p[0]), Math.floor(p[1]))) p = null;
  curNext = { p };
  const wait = CUR_EVERY - (Date.now() - curLast);
  if (wait <= 0) return curFlush();
  clearTimeout(curT);
  curT = setTimeout(curFlush, wait);
}
function curFlush() {
  if (!curNext) return;
  const { p } = curNext;
  curNext = null;
  curLast = Date.now();
  if (MP.role === 'host') mpSend({ type: 'cur', id: 'gm', n: L2('GM', 'MJ'), by: '', p });
  else mpSend({ type: 'cur', p });
}
function curPt(p) {
  return Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])
    ? [Math.max(0, Math.min(N, +p[0])), Math.max(0, Math.min(N, +p[1]))]
    : null;
}
// host: a player's cursor, relayed to everyone else under their character's name
function curHost(m, conn) {
  if (!conn.me || conn.prole === 'spec' || MP.backstage) return;
  const id = String(conn.uid || conn.peer || conn.connectionId || conn.me),
    p = curPt(m.p),
    o = { type: 'cur', id, n: holdName(conn), by: conn.me, p };
  for (const c of MP.conns) if (c !== conn) mpSend(o, c);
  curRecv(o);
}
function curRecv(m) {
  const id = String(m.id || '');
  if (!id) return;
  const p = curPt(m.p);
  if (!p) CURS.delete(id);
  else CURS.set(id, { n: String(m.n || '').slice(0, 60), by: String(m.by || ''), p, t: Date.now() });
  drawLite();
}
function drawCursors() {
  if (!CURS.size) return;
  const now = Date.now();
  ctx.save();
  ctx.font = `700 ${Math.max(10, Math.min(13, TW * 0.26))}px "Alegreya Sans",sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  for (const [id, c] of CURS) {
    if (now - c.t > CUR_TTL) {
      CURS.delete(id);
      continue;
    }
    const [x, y] = inkScr(c.p),
      col = inkCol(c.by),
      s = Math.max(10, Math.min(16, TW * 0.32));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x + s * 0.3, y + s * 0.72);
    ctx.lineTo(x + s * 0.72, y + s * 0.72);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeText(c.n, x + s * 0.6, y + s * 0.75);
    ctx.fillText(c.n, x + s * 0.6, y + s * 0.75);
  }
  ctx.restore();
  if (CURS.size) {
    clearTimeout(drawCursors.t);
    drawCursors.t = setTimeout(drawLite, CUR_TTL);
  }
}
