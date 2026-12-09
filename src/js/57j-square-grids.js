// ---- The World tab on the grid of squares (Fred, 9 December: « put the squares in the World tab too »). The scene's
// table panels (under the map) and the world map's panels (under the map) use the same squares as Character › In
// play: one column wide, a whole number of 8 px rows tall. A panel moves by its title and resizes by its corner;
// the others make room, and every panel rises as far as it can, so no hole is left when one is hidden or shrinks.
// Never shorter than its content, so nothing scrolls inside. Layouts are kept per role in the browser only.
function sqGrid(o) {
  const box = o.box;
  let L = {},
    act = null,
    q = 0,
    seen = '';
  const wide = () => window.innerWidth > 900 && !!box.offsetParent && !TABLE_DISPLAY;
  const pitch = () => (box.getBoundingClientRect().width - GGAP * (GCOLS - 1)) / GCOLS + GGAP;
  const squareRows = () => Math.max(2, Math.round(pitch() / GROW));
  const up = (h, S) => Math.max(S, Math.ceil(h / S) * S);
  const mods = () => [...box.querySelectorAll(':scope > [data-sq]')].filter(e => !e.hidden);
  const load = () => {
    const s = (lsGet(o.key, {}) || {})[o.role()];
    L = {};
    if (s && typeof s === 'object')
      for (const k in s) {
        const r = s[k];
        if (Array.isArray(r) && r.length === 4 && r.every(n => Number.isInteger(n) && n > 0))
          L[k] = [Math.min(r[0], GCOLS), r[1], Math.min(r[2], GCOLS), r[3]];
      }
  };
  const store = () => {
    const all = lsGet(o.key, {}) || {};
    all[o.role()] = L;
    lsSet(o.key, all);
  };
  // every panel rises as high as it can; the held one (pin) keeps the spot it is dragged to
  function settle(keys, pin) {
    const S = squareRows(),
      placed = [];
    if (pin) placed.push(pin);
    for (const k of keys.filter(k => k !== pin).sort((a, b) => L[a][1] - L[b][1] || L[a][0] - L[b][0])) {
      const r = L[k];
      while (placed.some(d => gHit(r, L[d]))) r[1] += S;
      while (r[1] > S && !placed.some(d => gHit([r[0], r[1] - S, r[2], r[3]], L[d]))) r[1] -= S;
      placed.push(k);
    }
  }
  function apply() {
    const list = mods();
    for (const e of list) if (!e.querySelector(':scope > .gsz')) gHandles(e);
    if (!wide()) {
      box.classList.remove('sq-on');
      for (const e of list) e.style.gridColumn = e.style.gridRow = '';
      return;
    }
    if (seen !== o.role()) {
      seen = o.role();
      load();
    }
    box.classList.add('sq-on');
    const S = squareRows(),
      keys = list.map(e => e.dataset.sq),
      need = {};
    const w = Math.max(2, Math.floor(GCOLS / o.cols));
    // measured at the width each panel will have, not squeezed into one column
    box.classList.add('g-measure');
    for (const e of list) {
      const r = L[e.dataset.sq];
      e.style.gridColumn = r ? `${r[0]} / span ${r[2]}` : `1 / span ${w}`;
      e.style.gridRow = 'auto';
    }
    for (const e of list) need[e.dataset.sq] = up(Math.ceil((e.offsetHeight + GGAP) / GROW), S);
    box.classList.remove('g-measure');
    // a panel not laid out yet goes under the shortest column
    for (const k of keys) {
      if (!L[k]) {
        let best = null;
        for (let c = 1; c + w <= GCOLS + 1; c += w) {
          const y = Math.max(
            1,
            ...keys.filter(x => L[x] && L[x][0] < c + w && c < L[x][0] + L[x][2]).map(x => L[x][1] + L[x][3]),
          );
          if (!best || y < best[1]) best = [c, y];
        }
        L[k] = [best[0], best[1], w, need[k]];
      }
      const r = L[k];
      r[1] = Math.max(0, Math.round((r[1] - 1) / S)) * S + 1;
      r[3] = Math.max(up(r[3], S), need[k]);
    }
    if (!act) settle(keys);
    for (const e of list) {
      const [c, r, cw, h] = L[e.dataset.sq];
      e.style.gridColumn = `${c} / span ${cw}`;
      e.style.gridRow = `${r} / span ${h}`;
    }
  }
  const soon = () => {
    if (q || act) return;
    q = requestAnimationFrame(() => {
      q = 0;
      apply();
    });
  };
  // ---- move by the title, resize by the corner (same gestures as Character › In play)
  box.addEventListener(
    'pointerdown',
    e => {
      if (e.button || !wide()) return;
      const g = e.target.closest('.gsz') || e.target.closest('h3');
      const m = g && g.closest('[data-sq]');
      if (!m || m.parentElement !== box || (g.tagName === 'H3' && m.querySelector('h3') !== g)) return;
      if (e.target.closest('button, input, select, textarea, a, label, summary')) return;
      const k = m.dataset.sq;
      if (!L[k]) return;
      e.preventDefault();
      g.setPointerCapture(e.pointerId);
      const r = box.getBoundingClientRect();
      act = {
        k,
        m,
        size: g.classList.contains('gsz'),
        x: e.clientX,
        y: e.clientY,
        p: pitch(),
        S: squareRows(),
        r0: [...L[k]],
        snap: JSON.stringify(L),
      };
      act.top = r.top;
      m.classList.add('gdrag');
      box.style.setProperty('--gcw', act.p + 'px');
      box.style.setProperty('--gch', act.S * GROW + 'px');
      box.classList.add('gon');
    },
    true,
  );
  box.addEventListener('pointermove', e => {
    if (!act) return;
    const { S, p, r0 } = act,
      sq = S * GROW,
      dc = Math.round((e.clientX - act.x) / p),
      dy = e.clientY - act.y,
      [c0, y0, w0, h0] = r0;
    L = JSON.parse(act.snap);
    L[act.k] = act.size
      ? [c0, y0, Math.max(2, Math.min(GCOLS - c0 + 1, w0 + dc)), Math.max(S, Math.round((h0 * GROW + dy) / sq) * S)]
      : [
          Math.max(1, Math.min(GCOLS - w0 + 1, c0 + dc)),
          Math.max(0, Math.round(((y0 - 1) * GROW + dy) / sq)) * S + 1,
          w0,
          h0,
        ];
    settle(
      mods().map(x => x.dataset.sq),
      act.k,
    );
    for (const m of mods()) {
      const [c, r, cw, h] = L[m.dataset.sq];
      m.style.gridColumn = `${c} / span ${cw}`;
      m.style.gridRow = `${r} / span ${h}`;
    }
  });
  const end = keep => {
    if (!act) return;
    if (!keep) L = JSON.parse(act.snap);
    act.m.classList.remove('gdrag');
    act = null;
    box.classList.remove('gon');
    box.style.removeProperty('--gcw');
    box.style.removeProperty('--gch');
    apply();
    if (keep) store();
  };
  box.addEventListener('pointerup', () => end(true));
  box.addEventListener('pointercancel', () => end(false));
  document.addEventListener(
    'keydown',
    e => {
      if (act && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        end(false);
      }
    },
    true,
  );
  // double-click the corner: back to the height of the content
  box.addEventListener('dblclick', e => {
    const m = e.target.closest('.gsz')?.closest('[data-sq]');
    if (!m || !L[m.dataset.sq] || !wide()) return;
    L[m.dataset.sq][3] = 1;
    apply();
    store();
  });
  new MutationObserver(soon).observe(box, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['hidden', 'open'],
  });
  box.addEventListener('load', soon, true);
  window.addEventListener('resize', soon);
  window.addEventListener('hashchange', () => setTimeout(soon, 0));
  // a role changes during a game (player, spectator, GM): each keeps its own layout
  document.addEventListener('play-labels', soon);
  soon();
  return {
    apply,
    reset() {
      L = {};
      store();
      apply();
    },
    get L() {
      return L;
    },
    squareRows,
  };
}
const sqRole = () => (MP.role === 'player' ? (MP.prole === 'spec' ? 'spectator' : 'player') : 'table');
var SQ_SCENE = null,
  SQ_WORLD = null;
{
  const body = document.querySelector('#play_aux > .play-aux-body');
  for (const p of body.querySelectorAll(':scope > .play-aux-pane')) p.dataset.sq = p.dataset.playPane;
  SQ_SCENE = sqGrid({ box: body, key: 'luparis-scene-grid-v1', role: sqRole, cols: 3 });
  SQ_WORLD = sqGrid({ box: $('w_side'), key: 'luparis-world-grid-v1', role: sqRole, cols: 3 });
  // sceneApply shows or hides panels by role: the grid follows
  const sceneApply0 = sceneApply;
  sceneApply = function () {
    const r = sceneApply0.apply(this, arguments);
    if (SQ_SCENE) SQ_SCENE.apply();
    return r;
  };
}
