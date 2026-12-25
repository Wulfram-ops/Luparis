// ---- storage: every read and write of the browser storage goes through here; failures are reported once.
// ES module (WEB-014, docs/plan-modules-es.md): it uses nothing from app.js.
export const TABLE_DISPLAY = ['public', 'gm'].includes(new URLSearchParams(location.search).get('table-display'));
if (TABLE_DISPLAY) document.body.classList.add('table-display');
export const LS_SCHEMA = 1;
let LSW = false, // the « saving failed » message is on screen, or was closed a moment ago
  LSF = null, // the entry that could not be saved
  LSK = false; // the page is about to reload on data just restored: nothing may write over it
export function lsLock(on) {
  LSK = !!on;
}
export function lsGet(k, d) {
  if (TABLE_DISPLAY && k !== 'luparis-prefs') return d;
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : JSON.parse(v);
  } catch (e) {
    console.warn('Luparis: unreadable data', k, e);
    return d;
  }
}
export function lsSet(k, v) {
  if (TABLE_DISPLAY || LSK) return true;
  try {
    localStorage.setItem(k, JSON.stringify(v));
    if (LSF === k) {
      LSF = null;
      LSW = false;
      document.querySelector('.lswarn')?.remove();
    }
    return true;
  } catch (e) {
    console.error('Luparis: save failed', k, e);
    LSF = k;
    lsWarn();
    return false;
  }
}
function lsWarn() {
  if (LSW) return;
  LSW = true;
  const fr =
      (document.documentElement.lang || '').startsWith('fr') || /fr/.test(localStorage.getItem('luparis-prefs') || ''),
    d = document.createElement('div');
  d.className = 'lswarn';
  d.setAttribute('role', 'alert');
  d.textContent = fr
    ? 'Sauvegarde impossible dans ce navigateur (stockage plein ?). Exporte une sauvegarde complète avec 💾.'
    : 'Saving failed in this browser (storage full?). Export a full backup with 💾.';
  // closed by hand: it comes back a minute later if saving still fails
  d.onclick = () => {
    d.remove();
    setTimeout(() => (LSW = false), 60000);
  };
  document.body.appendChild(d);
}
(function migrate() {
  if (TABLE_DISPLAY) return;
  let v = +localStorage.getItem('luparis-schema') || 0;
  // layout of the old Play tab (before the module grid): no longer read by anything
  try {
    localStorage.removeItem('luparis-play-layout-v1');
  } catch (e) {}
  /* future migrations: if(v<2){...;v=2} */ if (v !== LS_SCHEMA)
    try {
      localStorage.setItem('luparis-schema', String(LS_SCHEMA));
    } catch (e) {}
})();
