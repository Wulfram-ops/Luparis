// ---- the game table: the multiplayer connection, the players' initiative rolls, the folded panels.
// ES module (WEB-014, docs/plan-modules-es.md). These objects are never replaced, only changed inside
// (MP.role = 'player', INIP[id] = 14, FOLD[k] = true), so every file can change them directly.
import { lsGet, lsSet, TABLE_DISPLAY } from './storage.js';

// the multiplayer game (60-session-multiplayer.js): role ('gm', 'player', 'spec' or null), own id, connections, code
export const MP = { role: TABLE_DISPLAY ? 'player' : null, me: null, conns: [], code: '', n: 0 };
// initiative rolled by the players from their sheet, by character id
export const INIP = {};
// folded panels (65-boot.js), kept in this browser
export const FOLD = lsGet('luparis-fold', null) || {};
export function foldSave() {
  lsSet('luparis-fold', FOLD);
}
