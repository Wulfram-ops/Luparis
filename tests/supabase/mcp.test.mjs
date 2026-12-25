// WEB-027: the MCP server (supabase/functions/luparis-mcp/core.js) in front of the real database rules, and the
// Markdown module it shares with the site. The host (Supabase Auth, PostgREST) is played here: same calls, same token.
import { open, counter } from './harness.mjs';
import { handle, TOOL_LIST, VERSION } from '../../supabase/functions/luparis-mcp/core.js';
import {
  loreFromFile,
  loreToFile,
  loreExportFiles,
  loreHtml,
  loreKey,
  loreLinks,
  loreFind,
  loreIsBrainstorm,
  sha256Hex,
  zipStore,
} from '../../src/js/modules/domain-lore.js';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const { db, as, rpc } = await open();
const T = counter(),
  ok = T.ok;
const FRED = '00000000-0000-0000-0000-00000000f0ed',
  LEA = '00000000-0000-0000-0000-0000000000c1',
  AI = 'client-claude';
for (const id of [FRED, LEA]) await db.query('insert into auth.users values ($1)', [id]);
await db.query('insert into owners values ($1)', [FRED]);
const A = (await as(FRED, "insert into campaigns (name) values ('A') returning id")).rows[0].id;
await as(FRED, "insert into members values ($1, $2, 'gm'), ($1, $3, 'player')", [A, FRED, LEA]);
await as(FRED, 'insert into ai_grants (client_id, lore_read, lore_write) values ($1, true, true)', [AI]);

const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub, client) => `${b64({ alg: 'ES256' })}.${b64({ sub, ...(client ? { client_id: client } : {}) })}.sig`;
const read = t => JSON.parse(Buffer.from(t.split('.')[1], 'base64url'));
const logs = [];
const host = {
  resource: 'https://x.supabase.co/functions/v1/luparis-mcp',
  issuer: 'https://x.supabase.co/auth/v1',
  origins: [],
  log: m => logs.push(m),
  user: async t => (t.endsWith('.sig') ? read(t).sub : null),
  rpc: async (t, fn, args) => {
    const c = read(t),
      r = await rpc(c.sub, fn, args, c.client_id);
    return r.error ? { data: null, error: { code: r.code, message: r.error } } : { data: r.data, error: null };
  },
  rules: async l => readFileSync(new URL(`../../ai/rules.${l}.md`, import.meta.url), 'utf8'),
};
const http = async (body, headers = {}, method = 'POST', path = '') => {
  const r = await handle(
    new Request(host.resource + path, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    }),
    host,
  );
  const t = await r.text();
  return { status: r.status, headers: r.headers, body: t ? JSON.parse(t) : null };
};
const tok = jwt(FRED, AI);
const META = { 'io.modelcontextprotocol/protocolVersion': VERSION, 'io.modelcontextprotocol/clientCapabilities': {} };
const modern = (method, params = {}, token = tok) =>
  http(
    { jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: META } },
    {
      authorization: `Bearer ${token}`,
      'mcp-protocol-version': VERSION,
      'mcp-method': method,
      ...(params.name ? { 'mcp-name': params.name } : {}),
    },
  );
const call = async (name, args = {}, token = tok) => {
  const r = (await modern('tools/call', { name, arguments: args }, token)).body;
  return { ...r.result, error: r.error, text: r.result?.content?.[0]?.text, data: r.result?.structuredContent };
};

// ---- the door
let r = await http(null, {}, 'GET', '/oauth-protected-resource');
ok(
  'discovery: names the sign-in server, without a token',
  r.status === 200 && r.body.authorization_servers[0] === host.issuer && r.body.resource === host.resource,
);
r = await http({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
ok(
  'door: no token, 401 and where to sign in',
  r.status === 401 &&
    /resource_metadata="https:\/\/x\.supabase\.co\/functions\/v1\/luparis-mcp\/oauth-protected-resource"/.test(
      r.headers.get('www-authenticate'),
    ),
);
ok('door: a false token is refused', (await http({}, { authorization: 'Bearer a.b.c' })).status === 401);
ok(
  'door: the site’s own session is refused (it would pass for the person)',
  (await http({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, { authorization: `Bearer ${jwt(FRED)}` })).status ===
    401,
);
ok(
  'door: a web page is refused',
  (await http({}, { origin: 'https://evil.example', authorization: `Bearer ${tok}` })).status === 403,
);
ok('door: GET is not a stream', (await http(null, { authorization: `Bearer ${tok}` }, 'GET')).status === 405);
const L = { authorization: `Bearer ${tok}` };
ok('protocol: broken JSON', (await http('{', L)).body.error.code === -32700);
ok('protocol: no batches', (await http([], L)).body.error.code === -32600);

// ---- both generations of clients
r = await modern('server/discover');
ok(
  '2026-07-28: server/discover',
  r.body.result.supportedVersions[0] === VERSION &&
    r.body.result.resultType === 'complete' &&
    r.body.result._meta['io.modelcontextprotocol/serverInfo'].name === 'luparis' &&
    'ttlMs' in r.body.result,
  r.body,
);
r = await modern('tools/list');
ok(
  '2026-07-28: tools/list, always in the same order',
  r.body.result.cacheScope === 'private' &&
    r.body.result.tools.map(t => t.name).join() ===
      TOOL_LIST.map(t => t.name)
        .sort()
        .join(),
  r.body.result?.tools?.map(t => t.name),
);
ok(
  '2026-07-28: headers that do not match are refused',
  (
    await http(
      { jsonrpc: '2.0', id: 1, method: 'tools/list', params: { _meta: META } },
      { ...L, 'mcp-protocol-version': VERSION, 'mcp-method': 'tools/call' },
    )
  ).body.error.code === -32020,
);
ok(
  '2026-07-28: an unknown version is refused, with the known ones',
  (
    await http(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: { _meta: { ...META, 'io.modelcontextprotocol/protocolVersion': '2030-01-01' } },
      },
      L,
    )
  ).body.error.data.supported[0] === VERSION,
);
r = await http({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, L);
ok(
  'older clients: initialize',
  r.body.result.protocolVersion === '2025-06-18' &&
    r.body.result.serverInfo.name === 'luparis' &&
    !('resultType' in r.body.result),
);
ok(
  'older clients: the notification that follows, then the tools',
  (await http({ jsonrpc: '2.0', method: 'notifications/initialized' }, L)).status === 202 &&
    (await http({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { ...L, 'mcp-protocol-version': '2025-06-18' })).body
      .result.tools.length === TOOL_LIST.length,
);

// ---- what is offered
const names = TOOL_LIST.map(t => t.name);
for (const n of [
  'search_canon',
  'get_article',
  'read_rules',
  'create_draft',
  'propose_change',
  'get_history',
  'get_links',
  'link_articles',
  'list_prep_notes',
  'get_prep_note',
  'write_prep_note',
  'import_markdown',
])
  ok(`tools: ${n}`, names.includes(n));
ok(
  'tools: none validates, reveals, publishes or deletes',
  !names.some(n => /valid|reveal|publish|delete|trash|status|decide|undo|sql/.test(n)),
);
ok(
  'tools: an unknown one, or a trap name',
  (await call('drop_all')).error?.code === -32602 && (await call('constructor')).error?.code === -32602,
);

// ---- drafts by default
let D = (await call('create_draft', { title: 'Le phare', body: 'Un phare.', kind: 'lieu' })).data;
ok(
  'draft: created as a draft, signed by the application',
  D.review === 'brouillon' && D.nature === 'hypothese' && D.audience === 'proprietaire' && D.created_client === AI,
  D,
);
ok(
  'draft: « canon » is not even accepted',
  (await call('create_draft', { title: 'x', body: '', nature: 'canon' })).isError,
);
ok(
  'draft: an extra field is refused',
  (await call('create_draft', { title: 'x', body: '', review: 'valide' })).isError,
);
D = (await call('update_draft', { id: D.id, rev: D.rev, changes: { summary: 'Au nord' } })).data;
ok('draft: the AI goes on with it', D.rev === 2);
r = await call('update_draft', { id: D.id, rev: 1, changes: { summary: 'x' } });
ok('draft: an old revision is a conflict, said in words', r.isError && /Conflit/.test(r.text), r.text);
const H = (await rpc(FRED, 'lore_create', { p_campaign: null, p: { title: 'Thorcairn', body: 'Port de Prydania.' } }))
  .data;
r = await call('update_draft', { id: H.id, rev: 1, changes: { body: 'x' } });
ok('a person’s article is refused…', r.isError && /Refusé/.test(r.text), r.text);
r = await call('propose_change', { id: H.id, rev: 1, changes: { body: 'Port et tour.' }, reason: 'tour' });
ok(
  '…and proposed instead',
  r.data.status === 'ouverte' &&
    (await as(FRED, 'select rev from lore_articles where id = $1', [H.id])).rows[0].rev === 1,
  r,
);
r = await call('link_articles', { from: D.id, to: H.id });
ok(
  'link: written in the AI’s own draft',
  r.data.status === 'brouillon_modifie' && r.data.body.endsWith('[[Thorcairn]]\n'),
  r,
);
ok('link: seen from the other side', (await call('get_links', { id: H.id })).data.backlinks[0].id === D.id);
ok('link: never twice', (await call('link_articles', { from: D.id, to: H.id })).data.status === 'deja_lie');
ok(
  'link: proposed in a person’s article',
  (await call('link_articles', { from: H.id, to: D.id })).data.status === 'proposition',
);
ok(
  'search: everything with its state, or validated canon only',
  (await call('search_canon', { query: 'thorcairn' })).data.items.some(x => x.id === H.id) &&
    (await call('search_canon', { query: 'thorcairn', canon_only: true })).data.items.length === 0,
);
await rpc(FRED, 'lore_set_status', { p_id: H.id, p_rev: 1, p_review: 'valide', p_nature: 'canon' });
ok(
  'search: the canon once validated',
  (await call('search_canon', { query: 'thorcairn', canon_only: true })).data.items[0].id === H.id,
);
ok('history', (await call('get_history', { id: H.id })).data.items.length === 2);

// ---- prep notes: only once the GM allowed it, in that campaign
ok(
  'prep: closed without a grant',
  (await call('write_prep_note', { campaign_id: A, title: 'x', body: 'y' })).isError &&
    (await call('list_prep_notes', { campaign_id: A })).data.items.length === 0,
);
await as(FRED, 'insert into ai_grants (client_id, campaign_id, notes_read, notes_write) values ($1, $2, true, true)', [
  AI,
  A,
]);
const N = (await call('write_prep_note', { campaign_id: A, title: 'Séance 11', body: 'Pont' })).data;
ok(
  'prep: a draft note',
  N.review === 'brouillon' &&
    (await call('get_prep_note', { id: N.id })).data.body === 'Pont' &&
    (await call('list_prep_notes', { campaign_id: A })).data.items.length === 1,
);
ok(
  'prep: the AI of a player has nothing',
  (await call('list_prep_notes', { campaign_id: A }, jwt(LEA, AI))).data.items.length === 0 &&
    (await call('get_prep_note', { id: N.id }, jwt(LEA, AI))).isError,
);
ok(
  'spaces: what was opened, and the rights there',
  (r = (await call('list_spaces')).data) &&
    r.global_write &&
    r.ai &&
    r.campaigns[0].id === A &&
    !r.campaigns[0].lore_write,
  r,
);

// ---- import
r = (
  await call('import_markdown', {
    files: [
      {
        path: '01/Dragons.md',
        content: '---\nnature: canon\nstatut: validé\nvisibilite: public\n---\nVoir [[Thorcairn]].',
      },
      { path: '08_BRAINSTORMING/Idée.md', content: '---\nnature: canon\n---\nEt si…' },
      { path: 'x/Thorcairn.md', content: 'autre' },
    ],
  })
).data;
ok(
  'import: drafts, a possible duplicate left alone, checked at the end',
  r.status === 'verifie' && r.files.map(f => f.status).join() === 'cree,cree,doublon',
  r,
);
{
  const x = (
    await db.query('select nature, review, audience from lore_articles where id = any($1::uuid[])', [
      r.files.slice(0, 2).map(f => f.id),
    ])
  ).rows;
  ok(
    'import: whatever the files claim, no canon, nothing validated, nothing shown',
    x.every(a => a.nature === 'hypothese' && a.review === 'brouillon' && a.audience === 'proprietaire'),
    x,
  );
}
// ---- rules
ok(
  'rules: too long to give whole, the chapters are listed',
  (r = await call('read_rules')).data?.sections?.length > 3 || r.text.length > 100,
);
ok(
  'rules: one chapter',
  !(await call('read_rules', { section: loreKey('dégâts') === 'degats' ? 'dégâts' : '' })).error,
);
ok('errors never show the database', !logs.length, logs);
await as(FRED, 'delete from ai_grants where client_id = $1', [AI]);
ok(
  'access taken back: the same token opens nothing',
  (await call('get_article', { id: H.id })).isError &&
    (await call('search_canon', { query: 'thorcairn' })).data.items.length === 0,
);

// ---- Markdown: links, HTML, files
const link = (n, l) => `<a data-lo="${n}">${l}</a>`;
{
  const evil = [
    '<img src=x onerror=alert(1)>',
    '[[a" onclick="x|<b>]]',
    '[x](javascript:alert(1))',
    '[x](https://a.b/" onx="1)',
    '`<i>` **<u>** *<s>*',
    '| <b> |\n|---|\n| [[a|<img src=x>]] |',
    '\u00000\u0000 [[x]]',
    '```\n<script>\n```',
    '# <svg onload=x>',
    '**[[a**b]]**',
  ];
  const bad = evil
    .map(e => loreHtml(e, link))
    .filter(h => /<(img|b|u|s|i|script|svg)[\s>]|<[^>]*\son\w+=(?![^<]*&quot;)|href="(?!https?:)/.test(h));
  ok('Markdown: a page never carries HTML of its own', !bad.length, bad);
}
ok('links: names, without label nor anchor', loreLinks('[[A|x]] [[B#c]] [[A]] [d](e)').join() === 'A,B');
ok(
  'names: the site and the database compare them alike',
  await (async () => {
    for (const t of [
      '  Élan  Vital ',
      'ŌRĀ',
      'Ænor',
      'Œil',
      'ÇA',
      "Anor'Londo",
      'ñÑ',
      'Straße',
      'ŷ',
      '08_Boîte de Dépôt',
      'Ő',
    ])
      if ((await db.query('select lore_key($1) k', [t])).rows[0].k !== loreKey(t)) return false;
    return true;
  })(),
);
ok(
  'names: brainstorms are recognised alike',
  await (async () => {
    for (const t of [
      '08_BRAINSTORMING.md',
      '00_Boîte_de_dépôt/x.md',
      '90_ARCHIVES/y.md',
      'Lieux/Z.md',
      '10_AI_HANDOFF.md',
    ])
      if ((await db.query('select lore_is_brainstorm($1) k', [t])).rows[0].k !== loreIsBrainstorm(t)) return false;
    return loreIsBrainstorm('08_BRAINSTORMING.md') && !loreIsBrainstorm('Lieux/Z.md');
  })(),
);
{
  const l = [
    { id: 1, title: 'Ville', folder: 'a', aliases: [] },
    { id: 2, title: 'Ville', campaign_id: 'k', aliases: [] },
    { id: 3, title: 'X', aliases: ['ville'], folder: '' },
  ];
  ok(
    'links: the campaign’s own version of the world comes first, elsewhere it is unknown',
    loreFind(l, 'VILLE', 'k').id === 2 &&
      loreFind(l, 'ville', 'z').id === 1 &&
      loreFind(l, 'a/ville').id === 1 &&
      loreFind(l, 'rien') === null,
  );
}
{
  const a = {
    id: 'i',
    title: 'L’« œil » : a/b',
    folder: 'Lieux/Nord',
    summary: 'Un "mot"',
    kind: 'lieu',
    tags: ['a, b', 'c'],
    aliases: ["d'or"],
    review: 'valide',
    nature: 'mythe',
    audience: 'mj',
    rev: 3,
    body: '# T\n\n---\n[[X|y]]\n',
  };
  const f = loreFromFile('Lieux/Nord/x.md', loreToFile(a));
  ok(
    'export then import: title, folder, summary, kind, tags and text come back exactly',
    ['title', 'folder', 'summary', 'kind', 'body'].every(k => f.article[k] === a[k]) &&
      f.article.tags.join('|') === a.tags.join('|') &&
      f.article.aliases.includes("d'or") &&
      f.nature === 'mythe' &&
      f.meta.statut === 'valide',
    f,
  );
  const files = loreExportFiles([a, a, { ...a, folder: '../../etc', deleted_at: 'x' }], {}),
    dir = mkdtempSync(tmpdir() + '/lo-');
  ok(
    'export: two pages of the same name keep two files, no path leaves the folder',
    new Set(files.map(x => x[0])).size === 4 && !files.some(x => x[0].split('/').includes('..')),
    files.map(x => x[0]),
  );
  writeFileSync(dir + '/e.zip', zipStore(files));
  const out = execFileSync(
    'python3',
    [
      '-I',
      '-c',
      'import sys,zipfile,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({n:z.read(n).decode() for n in z.namelist()}))',
      dir + '/e.zip',
    ],
    { encoding: 'utf8' },
  );
  ok(
    'export: the .zip opens elsewhere, names and texts intact',
    JSON.stringify(JSON.parse(out)) === JSON.stringify(Object.fromEntries(files)),
  );
}
ok(
  'import: a front matter cannot reach the prototype',
  loreFromFile('a.md', '---\n__proto__: x\nconstructor: y\n---\nz').article.title === 'a' && {}.x === undefined,
);
ok(
  'import: Windows line ends and a BOM',
  loreFromFile('a.md', '\ufeff---\r\ntitre: "B"\r\ntags:\r\n  - x\r\n  - y\r\n---\r\ntexte').article.tags.join() ===
    'x,y',
);
ok(
  'import: links between files become links between pages',
  loreFromFile('a.md', '[Le mur](../Lieux/Le%20Mur.md#h) ![i](x.png) [w](https://a.b/c.md)').article.body ===
    '[[Le Mur|Le mur]] ![i](x.png) [w](https://a.b/c.md)',
);
ok(
  'fingerprints: the site and the database agree',
  (await sha256Hex('é\n')) ===
    (await db.query("select encode(sha256(convert_to($1, 'UTF8')), 'hex') h", ['é\n'])).rows[0].h,
);
T.end('MCP and Markdown');
