// ---- the encyclopedia's rules that need neither the page nor the database (WEB-027): Markdown, links, import and
// export. ES module: used by the site (39a-lore.js), by the MCP server (supabase/functions/luparis-mcp) and by the tests.
// Who may do what is never decided here: the database does it (supabase/migrations/20261225180000_wiki_fondations.sql).
import { esc } from './dom.js';

export const LORE_KINDS = {
  lieu: ['Place', 'Lieu'],
  personnage: ['Character', 'Personnage'],
  faction: ['Faction', 'Faction'],
  peuple: ['People', 'Peuple'],
  divinite: ['Deity', 'Divinité'],
  evenement: ['Event', 'Événement'],
  ecole: ['School of magic', 'École de magie'],
  creature: ['Creature', 'Créature'],
  objet: ['Object', 'Objet'],
  regle: ['Rule', 'Règle'],
  autre: ['Other', 'Autre'],
};
export const LORE_REVIEWS = {
  brouillon: ['Draft', 'Brouillon'],
  a_verifier: ['To check', 'À vérifier'],
  valide: ['Validated', 'Validé'],
};
export const LORE_NATURES = {
  canon: ['Canon', 'Canon'],
  mythe: ['Myth', 'Mythe'],
  croyance: ['Belief', 'Croyance'],
  rumeur: ['Rumour', 'Rumeur'],
  hypothese: ['Hypothesis', 'Hypothèse'],
};
export const LORE_AUDIENCES = {
  proprietaire: ['Owner', 'Propriétaire'],
  mj: ['GMs', 'MJ'],
  public: ['Public', 'Public'],
};
export const LORE_BODY_MAX = 200000;

// a name as links compare it: case, accents and double spaces aside (same rule as lore_key() in the database)
export const loreKey = t =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
// brainstorms, drop boxes and archives are never canon (same rule as lore_is_brainstorm())
export const loreIsBrainstorm = path =>
  /brainstorm|boite[ _-]?de[ _-]?depot|archive|transcript|wispr|handoff|a[ _-]trier|brouillon/.test(loreKey(path));

const LINK = /\[\[([^\]|\n#]+)(?:#[^\]|\n]*)?(?:\|([^\]\n]*))?\]\]/g;
export const loreLinks = body => [
  ...new Set([...String(body || '').matchAll(LINK)].map(m => m[1].trim()).filter(Boolean)),
];
// the article a [[name]] means: the campaign's own version of the world first, then the title, the full path, an old name
export function loreFind(list, name, campaign) {
  const k = loreKey(name),
    score = a => {
      const s =
        loreKey(a.title) === k
          ? 0
          : loreKey((a.folder || '') + '/' + a.title) === k
            ? 1
            : (a.aliases || []).some(x => loreKey(x) === k)
              ? 2
              : -1;
      return s < 0 ? -1 : s + (a.campaign_id ? 0 : 10);
    };
  let best = null,
    b = 99;
  for (const a of list) {
    if (a.deleted_at || (a.campaign_id && a.campaign_id !== campaign)) continue;
    const s = score(a);
    if (s >= 0 && s < b) [best, b] = [a, s];
  }
  return best;
}

// ---- Markdown to HTML. The text is escaped first and every piece of HTML made here is set aside until the end, so
// nothing a page contains is ever read as HTML, nor changed by a later rule. link(name, label) gives a [[link]]'s HTML.
function inline(t, link) {
  const kept = [],
    keep = h => `\u0000${kept.push(h) - 1}\u0000`;
  t = t.replace(/`([^`\n]+)`/g, (m, c) => keep(`<code>${c}</code>`));
  t = t.replace(LINK, (m, n, lab) => keep(link(n.trim(), (lab || '').trim() || n.trim())));
  t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)\u0000]+)\)/g, (m, lab, u) =>
    keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${lab}</a>`),
  );
  t = t.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
  for (let i = 0; i < 3 && t.includes('\u0000'); i++) t = t.replace(/\u0000(\d+)\u0000/g, (m, k) => kept[k]);
  return t;
}
export function loreHtml(src, link) {
  const lines = esc(String(src || '').replace(/[\u0000\u0001]/g, ''))
      .replace(/\r/g, '')
      .split('\n'),
    out = [],
    I = x => inline(x, link);
  let para = [],
    list = null,
    quote = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(I).join('<br>')}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.map(x => `<li>${I(x)}</li>`).join('')}</${list.tag}>`);
    if (quote.length) out.push(`<blockquote>${quote.map(I).join('<br>')}</blockquote>`);
    para = [];
    list = null;
    quote = [];
  };
  // the « | » of a [[link|label]] does not cut a cell (no lookbehind: older Safari would refuse the whole file)
  const cells = l =>
    l
      .replace(/\[\[[^\]\n]*\]\]/g, x => x.replace(/\|/g, '\u0001'))
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map(c => c.replace(/\u0001/g, '|').trim());
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if (/^```/.test(l)) {
      flush();
      const code = [];
      while (++i < lines.length && !/^```/.test(lines[i])) code.push(lines[i]);
      out.push(`<pre><code>${code.join('\n')}</code></pre>`);
    } else if (!l.trim()) flush();
    else if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) {
      flush();
      const n = Math.min(m[1].length + 3, 6);
      out.push(`<h${n}>${I(m[2])}</h${n}>`);
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
      flush();
      out.push('<hr>');
    } else if (/^\s*\|.*\|/.test(l) && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] || '')) {
      flush();
      const row = (x, tag) =>
        `<tr>${cells(x)
          .map(c => `<${tag}>${I(c)}</${tag}>`)
          .join('')}</tr>`;
      let h = `<div class="lo-table"><table><thead>${row(l, 'th')}</thead><tbody>`;
      for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]); i++) h += row(lines[i], 'td');
      i--;
      out.push(h + '</tbody></table></div>');
    } else if ((m = /^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/.exec(l))) {
      const tag = m[1] ? 'ol' : 'ul';
      if (para.length || quote.length || (list && list.tag !== tag)) flush();
      list = list || { tag, items: [] };
      list.items.push(m[2]);
    } else if ((m = /^&gt;\s?(.*)$/.exec(l))) {
      if (para.length || list) flush();
      quote.push(m[1]);
    } else {
      if (list || quote.length) flush();
      para.push(l);
    }
  }
  flush();
  return out.join('');
}

// ---- front matter: the few YAML forms notes really use (key: value, key: [a, b], a list of « - » lines)
const unq = s => {
  s = s.trim();
  if (/^".*"$/.test(s)) {
    try {
      return String(JSON.parse(s));
    } catch (e) {
      return s.slice(1, -1);
    }
  }
  return /^'.*'$/.test(s) ? s.slice(1, -1).replace(/''/g, "'") : s;
};
export function loreFront(text) {
  const src = String(text || '')
      .replace(/^\ufeff/, '')
      .replace(/\r\n?/g, '\n'),
    m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
  if (!m) return { meta: {}, body: src };
  const meta = Object.create(null);
  let key = '';
  for (const l of m[1].split('\n')) {
    let x;
    if ((x = /^\s*-\s+(.*)$/.exec(l)) && key) {
      if (!Array.isArray(meta[key])) meta[key] = [];
      meta[key].push(unq(x[1]));
    } else if ((x = /^([^\s:#][^:]*):\s*(.*)$/.exec(l))) {
      key = loreKey(x[1]).replace(/ /g, '_').slice(0, 60);
      const v = x[2].trim();
      if (/^\[.*\]$/.test(v))
        meta[key] = (v.slice(1, -1).match(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,]+/g) || []).map(unq).filter(Boolean);
      else meta[key] = unq(v);
    }
  }
  return { meta: { ...meta }, body: src.slice(m[0].length).replace(/^\n/, '') };
}
const pick = (meta, names) => names.map(n => meta[n]).find(v => v !== undefined && v !== '');
const words = v =>
  (Array.isArray(v) ? v : v ? String(v).split(',') : [])
    .map(x => String(x).trim())
    .filter(Boolean)
    .slice(0, 25);
const oneOf = (v, table) => {
  const k = loreKey(v).replace(/ /g, '_');
  return Object.keys(table).find(x => x === k || table[x].some(n => loreKey(n).replace(/ /g, '_') === k)) || '';
};
const cleanTitle = t =>
  String(t || '')
    .replace(/[[\]|\n\r]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
// one .md file as an article to import. What the file claims about its state or its audience is kept in meta and
// never applied; « canon » is only a claim, refused for a brainstorm. The original text is kept whole (raw).
export function loreFromFile(path, raw, nature = 'hypothese') {
  path = String(path || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  const { meta, body: b0 } = loreFront(raw),
    at = path.lastIndexOf('/'),
    base = path.slice(at + 1).replace(/\.(md|markdown)$/i, ''),
    storm = loreIsBrainstorm(path);
  let body = b0;
  // Google Docs exports escape the marks of a text already written in Markdown
  if (/^\\#/m.test(body)) body = body.replace(/\\([\\#_*[\](){}<>=.+!`~|-])/g, '$1');
  // [label](folder/Page.md) becomes [[Page|label]]: the link keeps working here
  body = body.replace(
    /(!?)\[([^\]\n]+)\]\((?!https?:|mailto:)([^)\n]+?)\.(?:md|markdown)(?:#[^)\n]*)?\)/gi,
    (m, img, lab, p) => {
      if (img) return m;
      let n = p;
      try {
        n = decodeURIComponent(p);
      } catch (e) {}
      n = cleanTitle(n.split('/').pop());
      return !n ? m : n === lab ? `[[${n}]]` : `[[${n}|${lab}]]`;
    },
  );
  const title = cleanTitle(pick(meta, ['titre', 'title']) || base),
    h1 = /^\s*#\s+(.+)$/m.exec(body.slice(0, 2000)),
    aliases = words(pick(meta, ['alias', 'aliases']));
  for (const n of [base, h1 && cleanTitle(h1[1])])
    if (n && loreKey(n) !== loreKey(title) && !aliases.some(x => loreKey(x) === loreKey(n)))
      aliases.push(cleanTitle(n));
  const folder = pick(meta, ['dossier', 'folder']);
  const claimed = oneOf(pick(meta, ['nature']) || '', LORE_NATURES) || nature;
  return {
    path: path.slice(0, 500),
    raw: String(raw || ''),
    brainstorm: storm,
    nature: storm ? 'hypothese' : claimed,
    meta,
    article: {
      title,
      folder: String(folder !== undefined ? folder : at > 0 ? path.slice(0, at) : '').slice(0, 300),
      summary: String(pick(meta, ['resume', 'summary', 'description']) || '').slice(0, 1000),
      kind: oneOf(pick(meta, ['type', 'kind', 'genre']) || '', LORE_KINDS) || 'autre',
      tags: words(pick(meta, ['tags', 'etiquettes'])),
      aliases: aliases.slice(0, 25),
      body,
    },
    problem: !title ? 'title' : body.length > LORE_BODY_MAX || String(raw || '').length > 300000 ? 'size' : '',
  };
}
const q = s => JSON.stringify(String(s));
// an article as a .md file: its text untouched, everything else in the front matter (readable by Obsidian)
export function loreToFile(a) {
  const L = ['---', `titre: ${q(a.title)}`];
  if (a.folder) L.push(`dossier: ${q(a.folder)}`);
  if (a.summary) L.push(`resume: ${q(a.summary.replace(/\n/g, ' '))}`);
  L.push(`type: ${a.kind}`);
  if ((a.tags || []).length) L.push(`tags: [${a.tags.map(q).join(', ')}]`);
  if ((a.aliases || []).length) L.push(`aliases: [${a.aliases.map(q).join(', ')}]`);
  L.push(`statut: ${a.review}`, ...(a.nature ? [`nature: ${a.nature}`, `visibilite: ${a.audience}`] : []));
  if ((a.reveals || []).length)
    L.push(`revele_a: [${a.reveals.map(r => q(r.campaign_id + (r.group_id ? '/' + r.group_id : ''))).join(', ')}]`);
  if ((a.sources || []).length) L.push(`sources: [${a.sources.map(s => q(s.path)).join(', ')}]`);
  L.push(`id: ${a.id}`, `revision: ${a.rev}`, `modifie_le: ${a.updated_at || ''}`, '---', '', a.body);
  return L.join('\n');
}
const fileSafe = s =>
  String(s || '')
    .replace(/[\\:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/^\.+|[. ]+$/g, '')
    .trim() || '_';
// the files of an export: one .md per article in its folder, and everything (states, reveals, sources) in one JSON
export function loreExportFiles(list, about) {
  const used = new Set(),
    files = [];
  for (const a of list) {
    const dir =
        (a.deleted_at ? '_corbeille/' : '') + (a.folder ? a.folder.split('/').map(fileSafe).join('/') + '/' : ''),
      name = fileSafe(a.title.replace(/\//g, '-'));
    let p = dir + name + '.md';
    for (let i = 2; used.has(p.toLowerCase()); i++) p = `${dir}${name} (${i}).md`;
    used.add(p.toLowerCase());
    files.push([p, loreToFile(a)]);
  }
  files.push([
    '_luparis-encyclopedie.json',
    JSON.stringify({ app: 'luparis', kind: 'encyclopedie', v: 1, ...about, articles: list }, null, 1),
  ]);
  return files;
}

export async function sha256Hex(data) {
  const b = typeof data === 'string' ? new TextEncoder().encode(data) : data,
    h = await crypto.subtle.digest('SHA-256', b);
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}
// a .zip without compression (texts are small): [[path, text], …] to bytes
export function zipStore(files) {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const enc = new TextEncoder(),
    parts = [],
    dir = [];
  let at = 0;
  const head = (sig, size, put) => {
    const v = new DataView(new ArrayBuffer(size));
    v.setUint32(0, sig, true);
    put(v);
    return new Uint8Array(v.buffer);
  };
  for (const [path, text] of files) {
    const n = enc.encode(path),
      d = enc.encode(text);
    let c = 0xffffffff;
    for (const x of d) c = table[(c ^ x) & 255] ^ (c >>> 8);
    c = (c ^ 0xffffffff) >>> 0;
    const common = (v, o) => {
      v.setUint16(o, 20, true); // version
      v.setUint16(o + 2, 0x800, true); // names in UTF-8
      v.setUint16(o + 8, 0x21, true); // 1 January 1980: the dates are in the front matter
      v.setUint32(o + 10, c, true);
      v.setUint32(o + 14, d.length, true);
      v.setUint32(o + 18, d.length, true);
      v.setUint16(o + 22, n.length, true);
    };
    const h = head(0x04034b50, 30, v => common(v, 4));
    parts.push(h, n, d);
    dir.push(
      head(0x02014b50, 46, v => {
        v.setUint16(4, 20, true);
        common(v, 6);
        v.setUint32(42, at, true);
      }),
      n,
    );
    at += h.length + n.length + d.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0),
    end = head(0x06054b50, 22, v => {
      v.setUint16(8, files.length, true);
      v.setUint16(10, files.length, true);
      v.setUint32(12, size, true);
      v.setUint32(16, at, true);
    });
  const all = [...parts, ...dir, end],
    out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let o = 0;
  for (const x of all) {
    out.set(x, o);
    o += x.length;
  }
  return out;
}
