// ---- data that comes from outside (a game's host, a map file) is put in shape before the site uses it.
// ES module (WEB-014, docs/plan-modules-es.md): pure, it uses nothing from app.js.
// Three rules, by field name:
// - a field that must be a number becomes one (0 when it is not);
// - a free text (name, note, description) stays as it was written: the screens escape it (esc, modules/dom.js);
// - any other string is a code or an id: the signs that mean something in HTML are replaced by look-alikes,
//   so nothing is lost and a new field is safe before anyone thinks of listing it here.
const TEXT_MAX = 20000,
  DEPTH_MAX = 20,
  KEY_BAD = /[<>"'`&=]|^(__proto__|constructor|prototype)$/,
  SIGNS = { '<': '‹', '>': '›', '"': '”', "'": '’', '`': '’' };

const words = s => new Set(s.split(' '));
const SHEET = {
    num: words('xp mai apex rob rv exh cu tx q r'),
    // every value under these is a number: { P_phy: 3, … }
    maps: words('cells st sch fam tal used pot prof'),
    text: words('name people camp notes patronN n no'),
  },
  MAP = {
    num: words('x y hp hpMax esq arm init num v dc cur round a s r'),
    maps: words('cd'),
    text: words('n nm l no name'),
  },
  MONSTER = {
    num: words('ca pv init'),
    maps: words(''),
    text: words('n no noen noFr noEn type fp role src hab'),
  };

function number(v) {
  if (typeof v === 'boolean') return v;
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : 0;
  return Number.isFinite(n) ? n : 0;
}
function tree(v, kind, S, depth) {
  if (v == null) return v;
  if (typeof v === 'object') {
    if (depth > DEPTH_MAX) return null;
    if (Array.isArray(v)) return v.map(x => tree(x, kind, S, depth + 1));
    const out = {};
    for (const k of Object.keys(v))
      if (!KEY_BAD.test(k))
        out[k] = tree(
          v[k],
          kind === 'maps' || S.num.has(k) ? 'num' : S.maps.has(k) ? 'maps' : S.text.has(k) ? 'text' : '',
          S,
          depth + 1,
        );
    return out;
  }
  if (kind === 'num' || kind === 'maps') return number(v);
  if (typeof v !== 'string') return v;
  return kind === 'text' ? v.slice(0, TEXT_MAX) : v.replace(/[<>"'`]/g, c => SIGNS[c]);
}
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);

// a character sheet, or null when it is not one
export function sheetClean(c) {
  return plain(c) && typeof c.id === 'string' && c.id ? tree(c, '', SHEET, 0) : null;
}
// a monster of the bestiary, or null
export function monsterClean(m) {
  return plain(m) && typeof m.id === 'string' && m.id && m.n ? tree(m, '', MONSTER, 0) : null;
}
// one token, or the fields of one that changed, or null
export function tokenClean(k) {
  return plain(k) ? tree(k, '', MAP, 0) : null;
}
// the turn order
export function turnsClean(i) {
  return plain(i) && Array.isArray(i.o)
    ? tree({ ...i, o: i.o.filter(plain), cur: i.cur ?? 0, round: i.round ?? 0 }, '', MAP, 0)
    : { o: [], cur: 0, round: 0 };
}
// a map state. The ground, the fog, the tactical geometry and the pictures have their own checks
// (stateOk, fogDec, geoClean, mimgValid, propsValid): they pass as they are.
export function mapClean(d) {
  if (!plain(d)) return d;
  const { H, F, fog, geo, img, props, ...rest } = d;
  return { ...tree(rest, '', MAP, 0), H, F, fog, geo, img, props };
}
