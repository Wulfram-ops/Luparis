// The encyclopedia as a graph: who sees which pages and which links (supabase/migrations/20261225220000_wiki_graphe.sql),
// and the layout (src/js/modules/domain-graph.js). The rule under test: a hidden page leaves no trace, not even a gap.
import { open, counter } from './harness.mjs';
import { graphBox, graphLayout } from '../../src/js/modules/domain-graph.js';
const { db, as, rpc } = await open();
const T = counter(),
  ok = T.ok;
const id = n => `00000000-0000-0000-0000-0000000000${n}`;
const U = { fred: id('f0'), gina: id('a1'), lea: id('c1'), tom: id('c2'), bob: id('b0'), out: id('e1') };
for (const u of Object.values(U)) await db.query('insert into auth.users values ($1)', [u]);
await db.query('insert into owners values ($1)', [U.fred]);
const camp = async (n, o) =>
  (await db.query('insert into campaigns (name, created_by, owner_id) values ($1, $2, $2) returning id', [n, o]))
    .rows[0].id;
const A = await camp('A', U.fred),
  B = await camp('B', U.bob);
// Léa and Tom play in A, Léa in the group; Bob plays in A and runs B; « out » has an account and no campaign
for (const [c, u, r] of [
  [A, 'fred', 'gm'],
  [A, 'gina', 'gm'],
  [A, 'lea', 'player'],
  [A, 'tom', 'player'],
  [A, 'bob', 'player'],
  [B, 'bob', 'gm'],
])
  await db.query('insert into members values ($1, $2, $3)', [c, U[u], r]);
const G = (await as(U.fred, "insert into campaign_groups (campaign_id, name) values ($1, 'g') returning id", [A]))
  .rows[0].id;
await as(U.fred, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.lea]);

const page = async (who, c, title, body, st = {}) => {
  let a = (await rpc(U[who], 'lore_create', { p_campaign: c, p: { title, body } })).data;
  if (st.review || st.nature || st.audience)
    a = (
      await rpc(U[who], 'lore_set_status', {
        p_id: a.id,
        p_rev: a.rev,
        p_review: st.review || null,
        p_nature: st.nature || null,
        p_audience: st.audience || null,
      })
    ).data;
  return a;
};
const V = { review: 'valide' };
// Port (public) → Culte (secret) → Traître (secret); Port → Phare (group); Phare → Culte and Phare → Port
const port = await page('fred', null, 'Port', '[[Culte du Kraken]] [[Phare]] [[Page jamais écrite]]', {
  ...V,
  nature: 'canon',
  audience: 'public',
});
const phare = await page('fred', null, 'Phare', '[[Culte du Kraken|un culte]] [[Port]] [[Brouillon noir]]', {
  ...V,
  nature: 'rumeur',
});
const culte = await page('fred', null, 'Culte du Kraken', '[[Port]] [[Traître]]', { ...V, nature: 'canon' });
const traitre = await page('fred', null, 'Traître', '[[Phare]]', V);
const draft = await page('fred', null, 'Brouillon noir', '[[Port]] [[Phare]]', { audience: 'public' });
const mj = await page('fred', null, 'Pour les MJ', '[[Port]] [[Culte du Kraken]]', { ...V, audience: 'mj' });
const inA = await page('gina', A, 'Taverne', '[[Port]] [[Phare]] [[Culte du Kraken]]', V);
const inB = await page('bob', B, 'Secret de B', '[[Port]]', V);
await rpc(U.fred, 'lore_reveal', { p_id: phare.id, p_campaign: A, p_group: G });

const graph = async (who, c = null, client = '') => {
  const r = await rpc(who ? U[who] : null, 'lore_graph', { p_campaign: c }, client);
  if (!r.data) return { ...r, text: '' };
  const t = r.data.nodes.map(n => n.title);
  return {
    ...r,
    titles: [...t].sort().join(', '),
    links: r.data.links
      .map(([a, b]) => [t[a], t[b]].sort().join('–'))
      .sort()
      .join(', '),
    text: JSON.stringify(r.data),
  };
};
const SECRET = /Kraken|Tra[iî]tre|noir|jamais|rumeur|canon|proprietaire|audience|nature/i;

// ---- who sees what
let g = await graph('lea', A);
ok(
  'player of the group: the public page, the revealed one, the link between them',
  g.titles === 'Phare, Port' && g.links === 'Phare–Port',
  g,
);
ok(
  '…and no trace of the secret page both of them name: no node, no title, no loose link, no nature',
  !SECRET.test(g.text) &&
    Object.keys(g.data).sort().join() === 'links,nodes' &&
    g.data.nodes.every(n => Object.keys(n).sort().join() === 'campaign_id,id,kind,review,title'),
  g.text,
);
g = await graph('tom', A);
ok('other player: the public page alone, no link', g.titles === 'Port' && g.links === '', g);
ok('…nor any trace of what the group was shown', !/Phare/.test(g.text) && !SECRET.test(g.text), g.text);
g = await graph('out');
ok('an account without campaign: what is public, nothing else', g.titles === 'Port' && g.links === '', g);
g = await graph(null);
ok('visitor: refused, not an empty graph', !!g.error && !g.data, g);
ok(
  'visitor: refused by the right itself',
  !(await db.query("select has_function_privilege('anon', 'public.lore_graph(uuid)', 'execute') p")).rows[0].p,
);
g = await graph('lea', B);
ok('asking for a campaign one is not in gives nothing more', g.titles === 'Phare, Port', g);
g = await graph('gina', A);
ok(
  'GM: hers, those for the GMs, what was revealed in her campaign; not the owner’s secrets',
  g.titles === 'Phare, Port, Pour les MJ, Taverne' && !/Kraken|noir|Secret de B/.test(g.text),
  g,
);
ok('GM: only the links between them', g.links === 'Phare–Port, Phare–Taverne, Port–Pour les MJ, Port–Taverne', g.links);
g = await graph('bob', B);
ok(
  'GM elsewhere, player here: nothing of what he plays in but what everyone sees',
  g.titles === 'Port, Pour les MJ, Secret de B' && !/Phare|Taverne|Kraken/.test(g.text),
  g,
);
g = await graph('fred');
ok(
  'owner: the whole world, drafts too, no campaign page',
  g.titles === 'Brouillon noir, Culte du Kraken, Phare, Port, Pour les MJ, Traître',
  g.titles,
);
ok(
  'owner: each pair of pages once, no page not written yet',
  g.data.links.length === 9 && !/jamais/.test(g.text),
  g.links,
);
g = await graph('fred', A);
ok('owner: with a campaign, its pages too', /Taverne/.test(g.titles) && !/Secret de B/.test(g.titles), g.titles);

// ---- the graph never says more than the pages themselves
for (const [w, c] of [
  ['lea', A],
  ['tom', A],
  ['gina', A],
  ['bob', A],
  ['bob', B],
  ['fred', A],
  ['out', null],
]) {
  const r = await graph(w, c),
    list = (await rpc(U[w], 'lore_list', { p_campaign: c })).data.filter(a => !a.deleted_at);
  const same =
    list
      .map(a => a.id)
      .sort()
      .join() ===
    r.data.nodes
      .map(n => n.id)
      .sort()
      .join();
  const want = new Set(),
    ids = new Set(r.data.nodes.map(n => n.id));
  for (const n of r.data.nodes)
    for (const l of (await rpc(U[w], 'lore_get', { p_id: n.id })).data.links)
      if (l.id && l.id !== n.id && ids.has(l.id)) want.add([n.id, l.id].sort().join());
  const got = new Set(r.data.links.map(([a, b]) => [r.data.nodes[a].id, r.data.nodes[b].id].sort().join()));
  ok(
    `${w}: same pages as the list, same links as the pages`,
    same && got.size === want.size && [...want].every(x => got.has(x)),
    [same, [...want], [...got]],
  );
}

// ---- it follows every change at once
await rpc(U.fred, 'lore_reveal', { p_id: phare.id, p_campaign: A, p_group: G, p_on: false });
ok('hidden again: gone from the graph', (await graph('lea', A)).titles === 'Port');
await rpc(U.fred, 'lore_reveal', { p_id: phare.id, p_campaign: A, p_group: G });
let c2 = (await rpc(U.fred, 'lore_set_status', { p_id: port.id, p_rev: port.rev, p_review: 'a_verifier' })).data;
ok(
  'no longer validated: gone, with its links',
  (await graph('lea', A)).titles === 'Phare' && (await graph('lea', A)).links === '',
);
c2 = (await rpc(U.fred, 'lore_set_status', { p_id: port.id, p_rev: c2.rev, p_review: 'valide' })).data;
await as(U.fred, 'delete from members where campaign_id = $1 and user_id = $2', [A, U.lea]);
ok('out of the campaign: gone', (await graph('lea', A)).titles === 'Port');
await as(U.fred, "insert into members values ($1, $2, 'player')", [A, U.lea]);
await as(U.fred, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.lea]);
const t2 = (await rpc(U.fred, 'lore_trash', { p_id: traitre.id, p_rev: traitre.rev })).data;
ok('in the bin: not in the graph, even for the owner', t2.deleted_at && !/Traître/.test((await graph('fred')).titles));

// ---- former names, and two pages of the same name
await rpc(U.fred, 'lore_update', { p_id: port.id, p_rev: c2.rev, p: { title: 'Port-Royal' } });
g = await graph('lea', A);
ok(
  'a link by the former name still leads there, and the former name is not said',
  g.links === 'Phare–Port-Royal' && !/"Port"/.test(g.text),
  g,
);
// Taverne names « Port » and Port-Royal does not name it back: only the former name makes this link
ok('…including when it is the only thing that links them', /Port-Royal–Taverne/.test((await graph('gina', A)).links));
const own = await page('gina', A, 'Phare', 'la version de A', V);
g = await graph('gina', A);
{
  const at = g.data.nodes.findIndex(n => n.id === own.id),
    tav = g.data.nodes.findIndex(n => n.id === inA.id);
  ok(
    'a campaign’s own version comes first for its pages',
    g.data.links.some(l => l.includes(at) && l.includes(tav)),
  );
}
// a hidden namesake must not show by making a link disappear or change
g = await graph('lea', A);
ok(
  'a hidden page of the same name changes nothing for a player',
  g.links === 'Phare–Port-Royal' && g.data.nodes.length === 2,
  g,
);

// ---- AI
ok('AI without a grant: empty, even for the owner', (await graph('fred', null, 'ia')).data?.nodes.length === 0);
await as(U.fred, "insert into ai_grants (client_id, campaign_id, lore_read) values ('ia', $1, true)", [A]);
g = await graph('fred', A, 'ia');
ok(
  'AI granted a campaign: that campaign, not the world',
  g.data.nodes.length > 0 && g.data.nodes.every(n => n.campaign_id === A),
  g.titles,
);

// ---- hundreds of pages
await as(
  U.fred,
  `select count(public.lore_create(null, jsonb_build_object('title', 'Page ' || i, 'body',
   (select string_agg('[[Page ' || ((i * 7 + k * k * 31) % 600) || ']]', ' ') from generate_series(1, 4) k)))) from generate_series(0, 599) i`,
);
{
  const t = performance.now(),
    r = await graph('fred');
  const ms = Math.round(performance.now() - t),
    kb = Math.round(r.text.length / 1024);
  ok('600 pages: one answer, in reasonable time and size', r.data.nodes.length > 600 && ms < 1500 && kb < 200, [
    ms,
    kb,
  ]);
  const s = performance.now(),
    L = graphLayout(r.data.nodes, r.data.links);
  let n = 0;
  while (L.step()) n++;
  const lay = Math.round(performance.now() - s),
    b = graphBox(L);
  console.log(
    `600 pages: database ${ms} ms, ${kb} KB, ${r.data.links.length} links; layout ${n} steps, ${lay} ms in all (${(lay / n).toFixed(2)} ms a step)`,
  );
  ok('layout: it cools down and stops', n > 50 && n < 400 && L.heat === 0 && L.step() === false);
  ok('layout: a step costs far less than a frame', lay / n < 8, lay / n);
  ok('layout: finite, spread out', [...L.x, ...L.y].every(Number.isFinite) && b.w > 200 && b.w < 20000, b);
  let close = 0;
  for (let i = 0; i < L.n; i++)
    for (let j = i + 1; j < L.n; j++) if (Math.hypot(L.x[i] - L.x[j], L.y[i] - L.y[j]) < 4) close++;
  ok('layout: pages do not sit on each other', close < L.n * 0.02, close);
}
{
  const N = [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    run = x => {
      while (x.step());
      return x;
    };
  const l = run(graphLayout(N, [[0, 1]])),
    d = (i, j) => Math.hypot(l.x[i] - l.x[j], l.y[i] - l.y[j]);
  ok('layout: linked pages are closer than strangers', d(0, 1) < d(0, 2) && d(0, 1) < d(1, 2), [
    d(0, 1),
    d(0, 2),
    d(1, 2),
  ]);
  const again = run(graphLayout(N, [[0, 1]]));
  ok('layout: the same pages give the same picture', [...again.x].join() === [...l.x].join());
  const kept = graphLayout(N, [[0, 1]], new Map(N.map((n, i) => [n.id, [l.x[i], l.y[i]]])));
  ok('layout: known pages stay where they were, without computing anything', kept.heat === 0 && kept.x[0] === l.x[0]);
  const odd = graphLayout(N, [[0, 0], [0, 9], [-1, 1], 'x', [0, 1.5], [1, 2]]);
  ok('layout: a link that makes no sense is ignored', odd.links.length === 1);
  ok(
    'layout: nothing, or one page',
    graphLayout([], []).step() === false &&
      graphBox(graphLayout([], [])).w === 0 &&
      graphLayout([{ id: 'a' }], []).heat === 0,
  );
}
T.end('graph');
