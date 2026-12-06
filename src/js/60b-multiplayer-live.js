// WEB-005: cursors and drag leases are ephemeral. The GM validates positions and publishes token deltas.
const mpLive = {
  epoch: '',
  context: '',
  serial: 0,
  peers: new Map(),
  moves: new Map(),
  cursor: null,
  sent: '',
  sentAt: -Infinity,
  timer: 0,
  expiry: 0,
  notice: 0,
  drag: null,
};
const MP_CURSOR_MS = 70,
  MP_CURSOR_IDLE = 3500,
  MP_DRAG_LEASE = 10000,
  MP_CURSOR_COLORS = ['#286d8f', '#9c4a24', '#694cad', '#26704e', '#a33250', '#735a1a'];

function mpLiveReset(epoch = '') {
  if (epoch === mpLive.epoch) return;
  mpLive.epoch = epoch;
  mpLive.peers.clear();
  mpLive.moves.clear();
  mpLive.cursor = null;
  mpLive.sent = '';
  clearTimeout(mpLive.timer);
  clearInterval(mpLive.expiry);
  mpLive.timer = mpLive.expiry = 0;
  mpDragCancel(false);
  drawLite();
}
function mpLiveScene(force = false) {
  if (MP.role !== 'host') return;
  const key = JSON.stringify([CTX, N, scene, MIMG?.id, !!MP.backstage]);
  if (!force && mpLive.epoch && key === mpLive.context) return;
  mpLive.context = key;
  mpLiveReset(tid());
  mpSend({ type: 'live-scene', epoch: mpLive.epoch });
}
function mpLiveToken(k) {
  let m = mpLive.moves.get(k.id);
  if (!m || m.token !== k || m.x !== k.x || m.y !== k.y) {
    m = { token: k, x: k.x, y: k.y, rev: ++mpLive.serial, lease: null };
    mpLive.moves.set(k.id, m);
  }
  return m;
}
function mpLiveView(state, rolls) {
  const v = mpView(state, rolls);
  if (MP.role === 'host' && !MP.backstage) {
    const ids = new Set(state.tokens.map(k => k.id));
    for (const id of mpLive.moves.keys()) if (!ids.has(id)) mpLive.moves.delete(id);
    v.tokens = v.tokens.map(k => (k.cid ? { ...k, moveRev: mpLiveToken(k).rev } : k));
  }
  return v;
}

function mpCursorToken(id) {
  const k = id && tokens.find(token => token.id === id);
  return k && !k.hid && !fogAt(k.x, k.y) ? k : null;
}
function mpCursorPoint(x, y) {
  return Number.isInteger(x) && Number.isInteger(y) && ok(x, y) && !fogAt(x, y);
}
function mpCursorPacket(conn, point) {
  const id = conn ? (conn.cursorId ||= ++mpLive.serial) : 0;
  const valid = point && !MP.backstage && mpCursorPoint(point.x, point.y);
  return {
    type: 'cursor-view',
    epoch: mpLive.epoch,
    id,
    name: conn ? conn.pname : L2('GM', 'MJ'),
    x: valid ? point.x : null,
    y: valid ? point.y : null,
    selected: valid ? mpCursorToken(point.selected)?.id || '' : '',
  };
}
function mpCursorRead(m) {
  if (!mpLive.epoch || m.epoch !== mpLive.epoch || !Number.isSafeInteger(m.id) || m.id < 0) return;
  if (!mpCursorPoint(m.x, m.y)) mpLive.peers.delete(m.id);
  else {
    mpLive.peers.set(m.id, {
      x: m.x,
      y: m.y,
      name: String(m.name || '').slice(0, 30),
      selected: mpCursorToken(m.selected)?.id || '',
      time: Date.now(),
    });
    if (!mpLive.expiry) mpLive.expiry = setInterval(mpCursorExpire, 500);
  }
  drawLite();
}
function mpCursorExpire() {
  const now = Date.now();
  let changed = false;
  for (const [id, cursor] of mpLive.peers)
    if (now - cursor.time > MP_CURSOR_IDLE || !mpCursorPoint(cursor.x, cursor.y)) {
      mpLive.peers.delete(id);
      changed = true;
    }
  if (!mpLive.peers.size) {
    clearInterval(mpLive.expiry);
    mpLive.expiry = 0;
  }
  if (changed) drawLite();
}
function mpCursorCast(conn, point) {
  if (conn && !point && !conn.cursorId) return;
  const msg = mpCursorPacket(conn, point);
  if (conn) mpCursorRead(msg);
  for (const c of MP.conns) if (c !== conn && c.prole && (c.open || MP.local)) mpSend(msg, c);
}
function mpCursorFlush() {
  mpLive.timer = 0;
  const current = mpLive.cursor;
  if (MP.role === 'host') mpLiveScene();
  if (!mpLive.epoch || (MP.role !== 'host' && (MP.role !== 'player' || MP.prole === 'spec'))) return;
  const point =
    current && mpCursorPoint(current.x, current.y)
      ? { x: current.x, y: current.y, selected: mpCursorToken(selTok)?.id || '' }
      : null;
  const signature = JSON.stringify(point),
    now = performance.now();
  if (signature === mpLive.sent && (!point || now - mpLive.sentAt < 1000)) return;
  mpLive.sent = signature;
  mpLive.sentAt = now;
  if (MP.role === 'host') mpCursorCast(null, point);
  else mpSend({ type: 'cursor', epoch: mpLive.epoch, point });
}
function mpCursorSchedule(point) {
  if (MP.role !== 'host' && (MP.role !== 'player' || MP.prole === 'spec' || TABLE_DISPLAY)) return;
  mpLive.cursor = point;
  if (mpLive.timer) return;
  const wait = MP_CURSOR_MS - (performance.now() - mpLive.sentAt);
  if (wait <= 0) mpCursorFlush();
  else mpLive.timer = setTimeout(mpCursorFlush, wait);
}
function mpLiveDrop(conn) {
  for (const m of mpLive.moves.values()) if (m.lease?.conn === conn) m.lease = null;
  mpCursorCast(conn, null);
}
function mpLiveDraw() {
  if (!(MP.role === 'host' || MP.role === 'player') || MP.backstage || !mpLive.peers.size) return;
  ctx.save();
  ctx.font = '600 12px sans-serif';
  ctx.textBaseline = 'middle';
  for (const [id, cursor] of mpLive.peers) {
    if (!mpCursorPoint(cursor.x, cursor.y)) continue;
    const color = MP_CURSOR_COLORS[id % MP_CURSOR_COLORS.length],
      token = mpCursorToken(cursor.selected);
    if (token) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (let x = token.x; x < token.x + tfp(token); x++)
        for (let y = token.y; y < token.y + tfp(token); y++) {
          const [sx, sy] = scr(...view(x, y), 0);
          ctx.strokeRect(sx + 2, sy + 2, TW - 4, TW - 4);
        }
    }
    const [left, top] = scr(...view(cursor.x, cursor.y), 0),
      x = left + TW / 2,
      y = top + TW / 2;
    if (x < 0 || y < 0 || x > W || y > Hc) continue;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y + 15);
    ctx.lineTo(x + 8, y + 9);
    ctx.lineTo(x + 15, y + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!cursor.name) continue;
    const width = Math.min(W, ctx.measureText(cursor.name).width + 12),
      lx = Math.max(0, Math.min(x + 12, W - width)),
      ly = Math.max(0, Math.min(y + 12, Hc - 20));
    ctx.beginPath();
    ctx.roundRect(lx, ly, width, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(cursor.name, lx + 6, ly + 10, width - 12);
  }
  ctx.restore();
}

function mpLease(m) {
  if (m.lease && Date.now() >= m.lease.until) m.lease = null;
  return m.lease;
}
function mpDragNotice(reason) {
  const box = $('mp_drag_notice');
  clearTimeout(mpLive.notice);
  box.textContent =
    reason === 'held'
      ? L2('This token is already being moved.', 'Ce pion est déjà en cours de déplacement.')
      : L2('The scene or token changed. Try the move again.', 'La scène ou le pion a changé. Reprends le déplacement.');
  box.hidden = false;
  mpLive.notice = setTimeout(() => {
    box.hidden = true;
  }, 3200);
}
function mpDragPacket(phase, d, point) {
  mpSend({ type: 'token-drag', epoch: d.epoch, id: d.id, rev: d.rev, req: d.req, phase, point });
}
function mpDragBegin(k) {
  if (MP.role === 'host' && k.cid && mpLease(mpLiveToken(k))) {
    mpDragNotice('held');
    return false;
  }
  if (MP.role !== 'player') return true;
  if (mpLive.drag || MP.prole === 'spec' || k.cid !== MP.me) return false;
  if (!mpLive.epoch) return true;
  if (!Number.isSafeInteger(k.moveRev)) return false;
  const d = {
    id: k.id,
    rev: k.moveRev,
    epoch: mpLive.epoch,
    req: ++mpLive.serial,
    start: { x: k.x, y: k.y },
    point: null,
  };
  mpLive.drag = d;
  mpDragPacket('start', d);
  d.timer = setInterval(() => mpDragPacket('keep', d), MP_DRAG_LEASE / 3);
  return true;
}
function mpDragToken() {
  return mpLive.drag ? tokens.find(k => k.id === mpLive.drag.id) : drag !== null ? tokens[drag] : null;
}
function mpDragPreview(k) {
  return mpLive.drag?.id === k.id && mpLive.drag.point ? { ...k, ...mpLive.drag.point } : k;
}
function mpDragFinish(cancel) {
  const d = mpLive.drag;
  if (!d) return false;
  clearInterval(d.timer);
  mpLive.drag = null;
  const point = d.point;
  if (!cancel && point && (point.x !== d.start.x || point.y !== d.start.y)) mpDragPacket('end', d, point);
  else mpDragPacket('cancel', d);
  return true;
}
function mpDragCancel(send = true) {
  if (!mpLive.drag) return;
  if (send) mpDragFinish(true);
  else {
    clearInterval(mpLive.drag.timer);
    mpLive.drag = null;
  }
  drag = null;
  if (meas?.drag) meas = null;
  draw();
}
function mpDragHost(m, conn) {
  if (conn.prole !== 'player' || !conn.me || !Number.isSafeInteger(m.req) || m.req < 1) return;
  const deny = reason => mpSend({ type: 'drag-refused', epoch: m.epoch, req: m.req, reason }, conn);
  if (MP.backstage || m.epoch !== mpLive.epoch) {
    if (m.phase === 'start' || m.phase === 'end') deny('changed');
    return;
  }
  const k = tokens.find(token => token.id === m.id && token.cid === conn.me);
  if (!k || k.hid) {
    if (m.phase === 'start' || m.phase === 'end') deny('changed');
    return;
  }
  const move = mpLiveToken(k),
    lease = mpLease(move),
    ours = lease?.conn === conn && lease.req === m.req;
  if (m.phase === 'start') {
    if (lease || mpDragToken()?.id === k.id) return deny('held');
    if (m.rev !== move.rev) return deny('changed');
    move.lease = { conn, req: m.req, until: Date.now() + MP_DRAG_LEASE };
  } else if (m.phase === 'keep') {
    if (ours) lease.until = Date.now() + MP_DRAG_LEASE;
  } else if (m.phase === 'cancel') {
    if (ours) move.lease = null;
  } else if (m.phase === 'end') {
    if (!ours) return deny(lease ? 'held' : 'changed');
    move.lease = null;
    const p = m.point;
    if (m.rev !== move.rev || !p || !fits(p.x, p.y, tfp(k), k.id)) return deny('changed');
    k.x = p.x;
    k.y = p.y;
    save();
    draw();
    mpPushNow();
  }
}
function mpLiveHost(m, conn) {
  if (m.type !== 'cursor' && m.type !== 'token-drag') return false;
  if (conn.prole !== 'player') return true;
  mpLiveScene();
  if (m.type === 'token-drag') mpDragHost(m, conn);
  else if (
    m.epoch === mpLive.epoch &&
    (!m.point || performance.now() - (conn.cursorAt ?? -Infinity) >= MP_CURSOR_MS - 2)
  ) {
    conn.cursorAt = performance.now();
    mpCursorCast(conn, m.point);
  }
  return true;
}
function mpLiveClient(m) {
  if (m.type === 'live-scene') {
    if (typeof m.epoch === 'string') mpLiveReset(m.epoch);
  } else if (m.type === 'cursor-view') mpCursorRead(m);
  else if (m.type === 'drag-refused') {
    if (m.epoch !== mpLive.epoch || m.req !== mpLive.serial) return true;
    mpDragCancel(false);
    mpDragNotice(m.reason);
  } else return false;
  return true;
}
cv.addEventListener('pointermove', () => mpCursorSchedule(pan ? null : hover));
cv.addEventListener('pointerup', () => mpCursorSchedule(pan ? null : hover));
cv.addEventListener('pointerleave', () => mpCursorSchedule(null));
window.addEventListener('blur', () => {
  mpCursorSchedule(null);
  mpDragCancel();
});
window.addEventListener('hashchange', () => {
  if (activeView() === 'carte') return;
  mpCursorSchedule(null);
  mpDragCancel();
});
