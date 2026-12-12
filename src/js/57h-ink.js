// ---- WEB-008: shared annotations (« crayon d'annotation partagé », ROADMAP §2 « Carte de bataille »)
// The ✏ Pencil tool draws freehand strokes on the scene; everyone at the table sees them. They belong to the
// open map on the GM's side, live only for the game (never saved, never in undo) and go through the host, which
// keeps the list and sends it whole. Erase removes your own strokes; the GM's Erase removes every stroke.
// INK and inkLive live in 05-state.js: INK = [{ id, by: character id ('' = GM), m: map context (host only), p }].
const INK_MAX = 200, // strokes on one map
  INK_PER = 40, // strokes per player
  INK_PTS = 400; // points per stroke
const INK_COLS = ['#2b5c9c', '#3f7d3a', '#8a4fb0', '#b0662a', '#1f7f86', '#9c2f6b'];

// screen position → point on the board, in squares (the same for every rotation)
function inkPt(mx, my) {
  const vx = (mx - ox) / TW,
    vy = (my - oy) / TW,
    p = [
      [vx, vy],
      [vy, N - vx],
      [N - vx, N - vy],
      [N - vy, vx],
    ][rot] || [vx, vy];
  return p.map(v => Math.round(Math.max(0, Math.min(N, v)) * 100) / 100);
}
function inkScr([x, y]) {
  const v = [
    [x, y],
    [N - y, x],
    [N - x, N - y],
    [y, N - x],
  ][rot] || [x, y];
  return scr(v[0], v[1], 0);
}
function inkCol(by) {
  if (!by) return '#8b1e12';
  let h = 0;
  for (const ch of String(by)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return INK_COLS[h % INK_COLS.length];
}
function inkKey() {
  return CTX || '';
}
// a stroke as it may be kept: 2 to INK_PTS points inside the board
function inkPts(p) {
  if (!Array.isArray(p) || p.length < 2) return null;
  const out = [];
  for (const q of p.slice(0, INK_PTS)) {
    if (!Array.isArray(q) || !Number.isFinite(+q[0]) || !Number.isFinite(+q[1])) return null;
    out.push([
      Math.max(0, Math.min(N, Math.round(+q[0] * 100) / 100)),
      Math.max(0, Math.min(N, Math.round(+q[1] * 100) / 100)),
    ]);
  }
  return out;
}
// the strokes everyone sees: those of the open map (the host's) or the list received from the host
function inkShown() {
  return MP.role === 'player' ? INK : INK.filter(s => s.m === inkKey());
}
function inkPublic() {
  return inkShown().map(({ id, by, p }) => ({ id, by, p }));
}
function inkBroadcast() {
  if (MP.role !== 'host' || MP.backstage) return;
  mpSend({ type: 'ink', s: inkPublic() });
}
function inkKeep(by, p) {
  const here = inkShown();
  if (here.length >= INK_MAX || (by && here.filter(s => s.by === by).length >= INK_PER)) return false;
  INK.push({ id: tid(), by, m: inkKey(), p });
  return true;
}
function inkStroke(s, live) {
  if (!s.p || s.p.length < 2) return;
  const pts = s.p.map(inkScr);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2,
      my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(pts.at(-1)[0], pts.at(-1)[1]);
  const w = Math.max(2, TW * 0.07);
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = w + 3;
  ctx.stroke();
  ctx.strokeStyle = inkCol(s.by);
  ctx.globalAlpha = live ? 0.7 : 0.92;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}
function drawInks() {
  for (const s of inkShown()) inkStroke(s);
}
function drawInkLive() {
  if (inkLive) inkStroke({ by: MP.role === 'player' ? MP.me : '', p: inkLive.p }, true);
}
// pointer: start, extend and finish a stroke
function inkDown(mx, my) {
  if (MP.role === 'player' && (MP.prole === 'spec' || !MP.me)) return false;
  uiSet({ inkLive: { p: [inkPt(mx, my)] } });
  return true;
}
function inkMove(mx, my) {
  if (!inkLive) return false;
  const q = inkPt(mx, my),
    l = inkLive.p.at(-1);
  if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 0.12 && inkLive.p.length < INK_PTS) inkLive.p.push(q);
  return true;
}
function inkUp() {
  if (!inkLive) return false;
  const p = inkPts(inkLive.p);
  uiSet({ inkLive: null });
  if (p) {
    if (MP.role === 'player') mpSend({ type: 'ink', p });
    else if (inkKeep('', p)) inkBroadcast();
  }
  draw();
  return true;
}
function inkClear() {
  if (MP.role === 'player') {
    if (MP.prole === 'spec') return;
    uiSet({ INK: INK.filter(s => s.by !== MP.me) });
    mpSend({ type: 'inkdel' });
  } else {
    uiSet({ INK: INK.filter(s => s.m !== inkKey()) });
    inkBroadcast();
  }
  draw();
}
// host: a player's stroke, or their « Erase »
function inkHost(m, conn) {
  if (!conn.me || conn.prole === 'spec') return;
  if (m.type === 'inkdel') uiSet({ INK: INK.filter(s => !(s.by === conn.me && s.m === inkKey())) });
  else {
    const p = inkPts(m.p);
    if (!p || !inkKeep(conn.me, p)) return inkBroadcast();
  }
  inkBroadcast();
  draw();
}
// player: the host's list
function inkRecv(list) {
  uiSet({
    INK: (Array.isArray(list) ? list : [])
      .slice(0, INK_MAX)
      .map(s => s && { id: String(s.id || ''), by: String(s.by || ''), p: inkPts(s.p) })
      .filter(s => s && s.p),
  });
  draw();
}
document.getElementById('ink_clear').addEventListener('click', inkClear);
