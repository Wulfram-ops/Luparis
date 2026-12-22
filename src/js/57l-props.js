// ---- pictures dropped on the scene (Fred, 12 December: « like Owlbear »). The GM drops a JPEG or PNG on the map
// and chooses « Map background » (the battle map import of 57b, squares to count) or « Object »: a picture laid
// freely on the map, under the tokens, moved by dragging it (Play mode Move, or Edit mode's asset mover), resized
// by its corner, turned by its handle, removed by × or Delete. Undo works for each gesture.
// The map state carries PROPS = [{ id, x, y, w, h, a }]: picture id, middle (in squares, board axes, so the same for
// every viewing angle), width and height in squares, angle in degrees. Pictures are kept like imported battle maps:
// IndexedDB 'luparis-images' (k 'bmap': out of the illustrations gallery, in full backups), sent once to each
// connection in a 'bmap' message (57b), asked again with 'bmapq'. A picture under the fog is not sent (fogView).
// var, not const: the map is drawn and loaded before this file runs
var propSel = null, // the selected object (GM)
  propDrag = null, // { p, s0 } while a gesture runs
  propBox = null; // its frame and handles, over the canvas

function propR(v) {
  return Math.round(v * 100) / 100;
}
// a list as it may be kept: at most 200 objects with a valid picture id and sizes
function propsValid(l) {
  if (!Array.isArray(l)) return [];
  const out = [];
  for (const p of l.slice(0, 200)) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !/^[a-z0-9]{2,20}$/i.test(p.id)) continue;
    const x = +p.x,
      y = +p.y,
      w = +p.w,
      h = +p.h,
      a = +p.a || 0;
    if (![x, y, w, h, a].every(Number.isFinite)) continue;
    if (w < 0.1 || h < 0.1 || w > 128 || h > 128 || Math.abs(x) > 256 || Math.abs(y) > 256) continue;
    out.push({ id: p.id, x: propR(x), y: propR(y), w: propR(w), h: propR(h), a: propR(((a % 360) + 360) % 360) });
  }
  return out;
}
function propMine() {
  return MP.role !== 'player' && MP.role !== 'spec' && !TABLE_DISPLAY;
}
// screen → board, in squares, not rounded (inkPt's turn, 57h)
function propBoard(mx, my) {
  const vx = (mx - ox) / TW,
    vy = (my - oy) / TW;
  return (
    [
      [vx, vy],
      [vy, N - vx],
      [N - vx, N - vy],
      [N - vy, vx],
    ][rot] || [vx, vy]
  );
}
// the point (board axes) seen from the middle of p, in the object's own axes
function propLocal(p, bx, by) {
  const t = (-p.a * Math.PI) / 180,
    dx = bx - p.x,
    dy = by - p.y;
  return [dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)];
}
// the topmost object under a screen point
function propAt(mx, my) {
  const [bx, by] = propBoard(mx, my);
  for (let i = PROPS.length - 1; i >= 0; i--) {
    const p = PROPS[i],
      [lx, ly] = propLocal(p, bx, by);
    if (Math.abs(lx) <= p.w / 2 && Math.abs(ly) <= p.h / 2) return p;
  }
  return null;
}
function propsDraw() {
  for (const p of PROPS) {
    const im = mimgPicture(p.id),
      [sx, sy] = inkScr([p.x, p.y]),
      w = p.w * TW,
      h = p.h * TW;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(((p.a + rot * 90) * Math.PI) / 180);
    if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    else {
      ctx.fillStyle = 'rgba(60,50,40,.25)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }
  propBoxPlace();
}
// the frame of the selected object follows it (and the camera)
function propBoxPlace() {
  if (!propBox) return;
  if (propSel && (!PROPS.includes(propSel) || !propMine())) propSel = null;
  propBox.hidden = !propSel;
  if (!propSel) return;
  const p = propSel,
    [sx, sy] = inkScr([p.x, p.y]),
    w = p.w * TW,
    h = p.h * TW;
  propBox.style.width = w + 'px';
  propBox.style.height = h + 'px';
  propBox.style.transform = `translate(${sx - w / 2}px, ${sy - h / 2}px) rotate(${p.a + rot * 90}deg)`;
  propBox.style.setProperty('--pr-a', p.a + rot * 90 + 'deg'); // the × stays upright
}
function propPick(p) {
  propSel = p;
  propBoxPlace();
}
function propDel() {
  if (!propSel || !propMine()) return;
  snap();
  mapSet({ PROPS: PROPS.filter(p => p !== propSel) });
  propSel = null;
  save();
  draw();
}
// a gesture on the selected object: 'move' (by half squares, Alt for free), 'size' (from the opposite corner,
// keeping its shape, Shift to stretch, Alt for free sizes), 'rot' (by 15°, Shift for free). Esc puts it back.
function propGesture(e, kind) {
  const p = propSel;
  if (!p || !propMine()) return;
  snap();
  const b0 = propBoard(...pos(e));
  propDrag = { p, s0: { ...p }, moved: false };
  const s0 = propDrag.s0,
    mv = ev => {
      if (!propDrag) return;
      const [mx, my] = pos(ev),
        b = propBoard(mx, my);
      if (kind === 'move') {
        let x = s0.x + b[0] - b0[0],
          y = s0.y + b[1] - b0[1];
        // the edges fall on the grid: the middle moves by half squares
        if (!ev.altKey) {
          x = Math.round(x - s0.w / 2) + s0.w / 2;
          y = Math.round(y - s0.h / 2) + s0.h / 2;
        }
        p.x = propR(x);
        p.y = propR(y);
      } else if (kind === 'size') {
        // the opposite corner stays where it is
        let [lx, ly] = propLocal(s0, b[0], b[1]);
        lx += s0.w / 2;
        ly += s0.h / 2;
        let w, h;
        if (ev.shiftKey) {
          w = Math.max(0.25, Math.min(128, lx));
          h = Math.max(0.25, Math.min(128, ly));
        } else {
          w = s0.w * Math.max(lx / s0.w, ly / s0.h);
          if (!ev.altKey) w = Math.round(w * 2) / 2;
          w = Math.max(0.5, Math.min(128, w));
          h = Math.max(0.25, Math.min(128, (s0.h * w) / s0.w));
        }
        const t = (s0.a * Math.PI) / 180,
          dx = (w - s0.w) / 2,
          dy = (h - s0.h) / 2;
        p.w = propR(w);
        p.h = propR(h);
        p.x = propR(s0.x + dx * Math.cos(t) - dy * Math.sin(t));
        p.y = propR(s0.y + dx * Math.sin(t) + dy * Math.cos(t));
      } else {
        const [cx, cy] = inkScr([p.x, p.y]);
        let d = (Math.atan2(my - cy, mx - cx) * 180) / Math.PI + 90 - rot * 90;
        if (!ev.shiftKey) d = Math.round(d / 15) * 15;
        p.a = propR(((d % 360) + 360) % 360);
      }
      propDrag.moved = true;
      draw();
    },
    up = () => {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      const d = propDrag;
      propDrag = null;
      if (!d) return;
      // a click without a move leaves no undo step
      if (!d.moved) return void hist.pop();
      save();
      draw();
    };
  propDrag.end = up;
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
// a picture as it is kept: at most 1024 px on a side and about 1.5 M characters, transparency kept (WebP, else PNG)
async function propFit(f) {
  const bm = await createImageBitmap(f),
    W0 = bm.width,
    H0 = bm.height;
  let side = 1024;
  for (;;) {
    const k = Math.min(1, side / Math.max(W0, H0)),
      c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W0 * k));
    c.height = Math.max(1, Math.round(H0 * k));
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    let d = c.toDataURL('image/webp', 0.85);
    if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/png');
    if (d.length <= 1.5e6 || side <= 256) return { d, w0: W0, h0: H0 };
    side = Math.round(side * 0.75);
  }
}
// dropped pictures become objects around the board point b; the size guesses about 100 px a square
async function propAdd(files, b) {
  if (!propMine()) return 0;
  // dropped beside the board: the nearest edge
  b = b.map(v => Math.max(0.5, Math.min(N - 0.5, v)));
  const msg = $('save_msg'),
    add = [];
  for (const f of files.slice(0, 10)) {
    if (PROPS.length + add.length >= 200) break;
    let r = null;
    try {
      r = await propFit(f);
    } catch (e) {}
    if (!r || !imgOk(r.d)) continue;
    const id = tid(),
      n = String(f.name || '')
        .replace(/\.[^.]+$/, '')
        .slice(0, 80);
    if (!(await imgTx('readwrite', s => s.put({ id, k: 'bmap', n, d: r.d, t: Date.now() })))) {
      if (msg)
        msg.textContent = L2(
          'The browser refused to store the picture (storage full or private browsing).',
          "Le navigateur a refusé d'enregistrer l'image (stockage plein ou navigation privée).",
        );
      break;
    }
    MIMGD[id] = r.d;
    const w = Math.max(1, Math.min(Math.max(1, Math.floor(N / 2)), Math.round(r.w0 / 100))),
      h = Math.max(0.25, propR((w * r.h0) / r.w0)),
      i = add.length;
    add.push({
      id,
      x: propR(Math.round(b[0] + i / 2 - w / 2) + w / 2),
      y: propR(Math.round(b[1] + i / 2 - h / 2) + h / 2),
      w,
      h,
      a: 0,
    });
  }
  if (!add.length) return 0;
  snap();
  mapSet({ PROPS: [...PROPS, ...add] });
  propSel = add.at(-1);
  save();
  draw();
  if (msg)
    msg.textContent = L2(
      'Object laid: drag it to move it, its corner to resize it, its handle to turn it. Undo is available.',
      'Objet posé : glisse-le pour le déplacer, tire son coin pour la taille, sa poignée pour le tourner. Annuler est disponible.',
    );
  return add.length;
}

// ---- the choice after a drop: background or object
var propAskEl = null;
function propAskClose() {
  if (propAskEl) propAskEl.remove();
  propAskEl = null;
}
function propAsk(files, mx, my) {
  propAskClose();
  const b = propBoard(mx, my),
    el = document.createElement('div');
  el.id = 'prop_ask';
  el.className = 'prop-ask';
  el.innerHTML = `<b>${files.length > 1 ? L2(`${files.length} pictures`, `${files.length} images`) : esc(files[0].name || L2('Picture', 'Image'))}</b>
<button type="button" data-pa="bg">${L2('Map background', 'Fond de carte')}</button>
<button type="button" data-pa="obj">${files.length > 1 ? L2('Objects', 'Objets') : L2('Object', 'Objet')}</button>
<button type="button" data-pa="no" aria-label="${L2('Cancel', 'Annuler')}">×</button>`;
  el.style.left = Math.max(8, Math.min(mx, stage.clientWidth - 260)) + 'px';
  el.style.top = Math.max(8, Math.min(my, stage.clientHeight - 60)) + 'px';
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-pa]')?.dataset.pa;
    if (!k) return;
    propAskClose();
    if (k === 'bg') bmiOpen(false, files[0]);
    else if (k === 'obj') propAdd(files, b);
  });
  stage.append(el);
  propAskEl = el;
  el.querySelector('[data-pa="obj"]').focus();
}

propBox = document.createElement('div');
propBox.id = 'prop_box';
propBox.hidden = true;
stage.append(propBox);
function propLabels() {
  propBox.innerHTML = `<span class="pr-rot" data-pr="rot" title="${L2('Turn (Shift: freely)', 'Tourner (Maj : librement)')}"></span><span class="pr-size" data-pr="size" title="${L2('Resize (Shift: stretch)', 'Taille (Maj : étirer)')}"></span><button type="button" class="pr-del" data-pr="del" aria-label="${L2('Remove the object', "Retirer l'objet")}">×</button>`;
}
propLabels();
document.addEventListener('play-labels', propLabels);
propBox.addEventListener('pointerdown', e => {
  const k = e.target.closest('[data-pr]')?.dataset.pr;
  if (!k || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  if (k === 'del') propDel();
  else propGesture(e, k);
});
// on the map, before the other tools: the GM grabs the object under the pointer (a token there wins)
cv.addEventListener(
  'pointerdown',
  e => {
    propAskClose();
    if (!propMine() || e.button !== 0) return;
    const [mx, my] = pos(e),
      p = propAt(mx, my);
    if (!p || (tool !== 'move' && tool !== 'shift')) {
      if (propSel) propPick(null);
      return;
    }
    const c = pick(mx, my);
    if (tool === 'move' && c && tokAt(c) >= 0) {
      if (propSel) propPick(null);
      return;
    }
    e.stopImmediatePropagation();
    e.preventDefault();
    propPick(p);
    propGesture(e, 'move');
  },
  true,
);
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (e.key === 'Escape') {
    propAskClose();
    if (propDrag) {
      Object.assign(propDrag.p, propDrag.s0);
      propDrag.moved = false;
      propDrag.end();
      draw();
    } else if (propSel) propPick(null);
    return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && propSel && !$('v-carte').hidden) {
    e.preventDefault();
    propDel();
  }
});
// a picture dropped on the scene (GM): a background or objects
stage.addEventListener('dragover', e => {
  if (!propMine() || !e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  stage.classList.add('drop-on');
});
stage.addEventListener('dragleave', e => {
  if (!stage.contains(e.relatedTarget)) stage.classList.remove('drop-on');
});
stage.addEventListener('drop', e => {
  stage.classList.remove('drop-on');
  const all = [...((e.dataTransfer && e.dataTransfer.files) || [])],
    vtt = all.find(bmiIsVtt),
    files = all.filter(bmiIsPic);
  if (!(vtt || files.length) || !propMine()) return;
  e.preventDefault();
  // a Universal VTT file is a whole map, never an object
  if (vtt) bmiOpen(false, vtt);
  else propAsk(files, ...pos(e));
});

// ---- multiplayer: each object's picture goes once to each connection, like the scene's picture (57b)
wrap('mpSendRev', (next, o, conn) => {
  const l = o && o.type === 'state' && o.map && Array.isArray(o.map.props) ? o.map.props : null;
  if (l && conn) {
    conn.props = conn.props || new Set();
    for (const id of new Set(l.map(p => p.id)))
      if (!conn.props.has(id)) {
        conn.props.add(id);
        mimgBytes(id).then(d => {
          if (d) mpSend({ type: 'bmap', id, d }, conn);
          else conn.props.delete(id);
        });
      }
  }
  return next(o, conn);
});
// asked again: only a picture of an object the players can see on the scene shown
wrap('mpHostMsg', (next, m, conn) => {
  if (m && m.type === 'bmapq' && conn && conn.prole) {
    const seen = (mpView(mpScene(), null).props || []).some(p => p.id === m.id);
    if (seen) {
      if (Date.now() - (conn.propq || 0) < 500) return;
      conn.propq = Date.now();
      mimgBytes(m.id).then(d => d && mpSend({ type: 'bmap', id: m.id, d }, conn));
      return;
    }
  }
  return next(m, conn);
});
