// ---- shared state of the table. Browser storage (lsGet, lsSet, TABLE_DISPLAY) is the module src/js/modules/storage.js
var TPLK = null,
  TPLC = null,
  tplSel = 'circle',
  FOLD = {},
  INIP = {},
  MP = { role: TABLE_DISPLAY ? 'player' : null, me: null, conns: [], code: '', n: 0 };
try {
  FOLD = lsGet('luparis-fold', null) || {};
} catch (e) {}
function foldSave() {
  lsSet('luparis-fold', FOLD);
}
