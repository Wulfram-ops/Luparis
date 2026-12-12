// ---- functions that other files complete: one file declares a function, later files add what they need around
// it (refresh the party panel after renderTok, queue the cloud save after saveCNow…).
// ES module (WEB-014, docs/plan-modules-es.md). It replaces the old `f = wrapper(f)`, which a module cannot do:
// - the declaring file writes `function f(...args) { return hooked('f', fBase, this, args); }` and keeps its code
//   in fBase;
// - another file writes `wrap('f', (next, ...args) => { …; const r = next(...args); …; return r; })`.
// Wrappers run in the order of the files, the last one added outermost, exactly like the old reassignments.

const W = new Map();

// add a wrapper around the function `name`; fn(next, ...args) calls next(...args) to run the rest
export function wrap(name, fn) {
  if (!W.has(name)) W.set(name, []);
  W.get(name).push(fn);
}

// call `base` through every wrapper of `name` (used only by the declaring file)
export function hooked(name, base, self, args) {
  let next = (...a) => base.apply(self, a);
  for (const fn of W.get(name) || []) {
    const inner = next;
    next = (...a) => fn.call(self, inner, ...a);
  }
  return next(...args);
}
