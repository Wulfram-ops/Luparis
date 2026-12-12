// ---- page helpers used everywhere.
// ES module (WEB-014, docs/plan-modules-es.md): it uses nothing from app.js.

// the element with this id
export const $ = id => document.getElementById(id);
// text made safe to put in HTML
export const esc = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
