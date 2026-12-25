// WEB-027: the encyclopedia, its three dimensions, who sees and writes what, imports, prep notes, AI access.
// The rules are the database's (supabase/migrations/20261225180000_wiki_fondations.sql); each role is played here.
import { open, counter } from './harness.mjs';
const { db, as, rpc } = await open();
const T = counter(),
  ok = T.ok;
const U = {
  fred: '00000000-0000-0000-0000-00000000f0ed', // owner of Luparis, GM of A
  gina: '00000000-0000-0000-0000-0000000000a1', // GM of A, not its owner
  bob: '00000000-0000-0000-0000-0000000000b0', // owns and runs B; plays in A
  lea: '00000000-0000-0000-0000-0000000000c1', // plays in A, group « nord »
  tom: '00000000-0000-0000-0000-0000000000c2', // plays in A, no group
  zoe: '00000000-0000-0000-0000-0000000000d1', // plays in B
  out: '00000000-0000-0000-0000-0000000000e1', // signed in, no campaign
};
for (const [n, id] of Object.entries(U)) await db.query('insert into auth.users values ($1, $2)', [id, n + '@x']);
await db.query('insert into owners values ($1)', [U.fred]);
const camp = async (name, owner) =>
  (await db.query('insert into campaigns (name, created_by, owner_id) values ($1, $2, $2) returning id', [name, owner]))
    .rows[0].id;
const A = await camp('A', U.fred),
  B = await camp('B', U.bob);
for (const [c, u, r] of [
  [A, 'fred', 'gm'],
  [A, 'gina', 'gm'],
  [A, 'bob', 'player'],
  [A, 'lea', 'player'],
  [A, 'tom', 'player'],
  [B, 'bob', 'gm'],
  [B, 'zoe', 'player'],
])
  await db.query('insert into members values ($1, $2, $3)', [c, U[u], r]);

// the table as the dashboard sees it
const adm = (sql, p) => db.query(sql, p);
const refused = (r, code) => !!r.error && (!code || r.code === code);
const mk = async (who, campaign, title, extra = {}, client = '') => {
  const { nature, audience, ...f } = extra;
  return rpc(
    U[who],
    'lore_create',
    {
      p_campaign: campaign,
      p: { title, ...f },
      ...(nature ? { p_nature: nature } : {}),
      ...(audience ? { p_audience: audience } : {}),
    },
    client,
  );
};
const status = (who, a, o, client = '') =>
  rpc(
    U[who],
    'lore_set_status',
    { p_id: a.id, p_rev: a.rev, ...Object.fromEntries(Object.entries(o).map(([k, v]) => ['p_' + k, v])) },
    client,
  );
const sees = async (who, id) =>
  (await as(who ? U[who] : null, 'select 1 from lore_articles where id = $1', [id])).rows.length === 1;
const viewers = async id => {
  const v = [];
  for (const w of Object.keys(U)) if (await sees(w, id)) v.push(w);
  return v.join(' ');
};

// ---- closed by default
for (const t of [
  'ai_grants',
  'campaign_groups',
  'campaign_group_members',
  'lore_articles',
  'lore_revisions',
  'lore_links',
  'lore_proposals',
  'lore_imports',
  'lore_sources',
  'prep_notes',
  'prep_note_revisions',
]) {
  ok(`${t}: a visitor who is not signed in reads nothing`, refused(await as(null, `select 1 from ${t}`)));
  ok(
    `${t}: row level security is on`,
    (await db.query('select relrowsecurity r from pg_class where relname = $1', [t])).rows[0].r,
  );
}
for (const t of [
  'lore_articles',
  'lore_revisions',
  'lore_links',
  'lore_proposals',
  'lore_imports',
  'lore_sources',
  'prep_notes',
  'prep_note_revisions',
])
  for (const p of ['INSERT', 'UPDATE', 'DELETE'])
    ok(
      `${t}: no direct ${p}, even for the owner`,
      !(await db.query("select has_table_privilege('authenticated', $1, $2) p", [t, p])).rows[0].p,
    );
{
  const r = await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace
    and (proname ~ '^(lore_|prep_|ai_may|in_group|is_any_gm|reveals_guard|group_gone|members_no_ai)') and has_function_privilege('anon', oid, 'execute')`);
  ok('functions: none is open to a visitor', r.rows.length === 0, r.rows);
  const w = await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace
    and proname in ('lore_write', 'lore_take', 'lore_apply', 'lore_import_mine', 'lore_revealed') and has_function_privilege('authenticated', oid, 'execute')`);
  ok('functions: the internal ones are closed to accounts', w.rows.length === 0, w.rows);
  const d = await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace and prosecdef
    and not exists (select 1 from unnest(proconfig) c where c like 'search_path=%')`);
  ok('functions: every security definer pins its search_path', d.rows.length === 0, d.rows);
}

// ---- writing the global canon
let r = await mk('fred', null, 'Sanctoria', {
  body: 'Capitale. Voir [[Le Mur]] et [[Page à écrire|x]].',
  kind: 'lieu',
  folder: 'Lieux / Batheolia',
});
let S = r.data;
ok(
  'global: the owner writes an article, a draft that only he sees',
  S?.review === 'brouillon' &&
    S.audience === 'proprietaire' &&
    S.nature === 'hypothese' &&
    S.rev === 1 &&
    (await viewers(S.id)) === 'fred',
  r,
);
ok('global: folders are tidied', S?.folder === 'Lieux/Batheolia', S?.folder);
for (const w of ['gina', 'bob', 'lea', 'out'])
  ok(`global: ${w} cannot write the global canon`, refused(await mk(w, null, 'X'), 'PT403'));
ok('global: a visitor cannot either', refused(await rpc(null, 'lore_create', { p_campaign: null, p: { title: 'X' } })));
ok(
  'a state slipped into the text fields is refused, not ignored',
  refused(await rpc(U.fred, 'lore_create', { p_campaign: null, p: { title: 'X', review: 'valide' } }), 'PT400'),
);
ok('a title that would break links is refused', refused(await mk('fred', null, 'a]]b')));
ok('an unknown kind of knowledge is refused', refused(await mk('fred', null, 'X', { nature: 'verite' })));

// ---- the three dimensions are independent: every combination exists, and who sees depends on two of them only
{
  let n = 0,
    bad = [];
  for (const review of ['brouillon', 'a_verifier', 'valide'])
    for (const nature of ['canon', 'mythe', 'croyance', 'rumeur', 'hypothese'])
      for (const audience of ['proprietaire', 'mj', 'public']) {
        const a = (await mk('fred', null, `c ${++n}`)).data,
          s = (await status('fred', a, { review, nature, audience })).data,
          v = await viewers(a.id),
          want =
            review !== 'valide' || audience === 'proprietaire'
              ? 'fred'
              : audience === 'mj'
                ? 'fred gina bob'
                : Object.keys(U).join(' ');
        if (!s || s.review !== review || s.nature !== nature || s.audience !== audience || v !== want)
          bad.push([review, nature, audience, v]);
      }
  ok(
    `the ${n} combinations of the three dimensions are kept and seen by the right people`,
    n === 45 && !bad.length,
    bad,
  );
}
S = (await status('fred', S, { nature: 'canon' })).data;
ok(
  'declaring canon neither validates nor shows',
  S?.nature === 'canon' && S.review === 'brouillon' && (await viewers(S.id)) === 'fred',
);
S = (await status('fred', S, { review: 'valide' })).data;
ok('a validated canon article may stay secret', (await viewers(S.id)) === 'fred');

// ---- revealing: a campaign, a group, never the others
const G = (await as(U.gina, "insert into campaign_groups (campaign_id, name) values ($1, 'nord') returning id", [A]))
  .rows[0]?.id;
ok('groups: a GM makes a group', !!G);
ok(
  'groups: a player cannot',
  refused(await as(U.lea, "insert into campaign_groups (campaign_id, name) values ($1, 'x')", [A])),
);
ok(
  'groups: a GM of another campaign cannot',
  refused(await as(U.bob, "insert into campaign_groups (campaign_id, name) values ($1, 'x')", [A])),
);
await as(U.gina, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.lea]);
ok(
  'groups: only members of the campaign enter',
  refused(await as(U.gina, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.zoe])),
);
ok(
  'groups: a player adds nobody',
  refused(await as(U.tom, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.tom])),
);
ok(
  'groups: a player sees only the groups they are in',
  (await as(U.lea, 'select 1 from campaign_groups')).rows.length === 1 &&
    (await as(U.tom, 'select 1 from campaign_groups')).rows.length === 0,
);
const reveal = (who, id, c, g = null, on = true, client = '') =>
  rpc(U[who], 'lore_reveal', { p_id: id, p_campaign: c, p_group: g, p_on: on }, client);
ok('reveal: a GM cannot reveal a secret he was never shown', refused(await reveal('gina', S.id, A), 'PT403'));
{
  const a = await reveal('gina', S.id, A),
    b = await reveal('gina', '99999999-9999-4999-8999-999999999999', A);
  ok('reveal: the refusal does not say whether the article exists', a.error === b.error);
}
ok('reveal: a player cannot', refused(await reveal('lea', S.id, A)));
r = await reveal('fred', S.id, A, G);
ok(
  'reveal: a secret canon article shown to one group',
  !r.error && (await viewers(S.id)) === 'fred gina lea',
  await viewers(S.id),
);
ok(
  'reveal: its state and audience did not move',
  (await adm('select audience from lore_articles where id = $1', [S.id])).rows[0].audience === 'proprietaire',
);
{
  const l = (await rpc(U.lea, 'lore_get', { p_id: S.id })).data,
    all = JSON.stringify([
      l,
      (await rpc(U.lea, 'lore_list', { p_campaign: A })).data,
      (await rpc(U.lea, 'lore_search', { p_q: 'sanctoria', p_campaign: A })).data,
      (await rpc(U.lea, 'lore_export', {})).data,
    ]);
  ok(
    'a player reads the text, not what it is worth nor who else sees it',
    /Capitale/.test(l.body) && l.nature === null && l.audience === null && !/canon|proprietaire/.test(all),
    all,
  );
  for (const c of ['nature', 'audience', 'tags', 'aliases', 'actor', 'created_by'])
    ok(`a player cannot ask the table for ${c}`, refused(await as(U.lea, `select ${c} from lore_articles`)));
  ok(
    'the GM of the campaign it was revealed to knows',
    (await rpc(U.gina, 'lore_get', { p_id: S.id })).data?.nature === 'canon',
  );
}
ok(
  'reveal: a player outside the group does not learn of it',
  (await as(U.tom, 'select 1 from reveals')).rows.length === 0,
);
r = await reveal('gina', S.id, A);
ok(
  'reveal: the GM extends it to the whole campaign, not to campaign B',
  !r.error && (await viewers(S.id)) === 'fred gina bob lea tom',
  await viewers(S.id),
);
ok(
  'reveal: a player who runs another campaign cannot carry the secret there',
  refused(await reveal('bob', S.id, B), 'PT403'),
);
ok('reveal: a group of another campaign is refused', refused(await reveal('bob', S.id, B, G)));
await reveal('gina', S.id, A, null, false);
ok('reveal: taken back, only the group keeps it', (await viewers(S.id)) === 'fred gina lea');
S = (await status('fred', S, { review: 'a_verifier' })).data;
ok('un-validating hides it from everyone at once', (await viewers(S.id)) === 'fred');
S = (await status('fred', S, { review: 'valide' })).data;
await as(U.fred, 'delete from members where campaign_id = $1 and user_id = $2', [A, U.lea]);
ok(
  'someone who leaves the campaign loses what it revealed, and its groups',
  !(await sees('lea', S.id)) && (await db.query('select 1 from campaign_group_members')).rows.length === 0,
);
await as(U.fred, "insert into members values ($1, $2, 'player')", [A, U.lea]);
await as(U.gina, 'insert into campaign_group_members values ($1, $2, $3)', [G, A, U.lea]);
{
  const d = (await mk('fred', null, 'Brouillon à révéler')).data;
  ok('reveal: a draft cannot be revealed, even by the owner', refused(await reveal('fred', d.id, A), 'PT403'));
}

// ---- a campaign's own articles
let C = (await mk('gina', A, 'Lagooncairn', { body: 'Version de A, [[Sanctoria]].' })).data;
ok(
  'campaign: a GM writes, its GMs see the draft, nobody else',
  (await viewers(C.id)) === 'fred gina',
  await viewers(C.id),
);
ok('campaign: a player cannot write articles', refused(await mk('lea', A, 'X'), 'PT403'));
ok('campaign: the GM of B cannot write in A', refused(await mk('bob', A, 'X'), 'PT403'));
ok('campaign: a GM cannot publish to everybody', refused(await status('gina', C, { audience: 'public' }), 'PT403'));
ok(
  'campaign: a GM cannot keep an article for the owner alone',
  refused(await status('gina', C, { audience: 'proprietaire' }), 'PT403'),
);
C = (await status('gina', C, { review: 'valide', nature: 'rumeur' })).data;
ok('campaign: validated is not revealed', (await viewers(C.id)) === 'fred gina');
await reveal('gina', C.id, A);
ok('campaign: revealed to its players', (await viewers(C.id)) === 'fred gina bob lea tom');
ok('campaign: never to another campaign', refused(await reveal('fred', C.id, B), 'PT403'));
const Bx = (await mk('bob', B, 'Secret de B', { audience: 'proprietaire' })).data;
ok('campaign: its owner keeps an article for himself', (await viewers(Bx.id)) === 'fred bob', await viewers(Bx.id));
ok(
  'campaign: an article never changes campaign',
  refused(
    await db.query('update lore_articles set campaign_id = null where id = $1', [C.id]).then(
      () => ({}),
      e => ({ error: e.message }),
    ),
  ),
);
ok('campaign: a GM cannot validate the global canon', refused(await status('gina', S, { nature: 'mythe' }), 'PT403'));

// ---- versions, locks, bin
let V = (await mk('fred', null, 'Le Mur', { body: 'un', aliases: ['Grand mur'] })).data;
V = (await rpc(U.fred, 'lore_update', { p_id: V.id, p_rev: 1, p: { body: 'deux' } })).data;
ok('versions: a change makes a new revision', V?.rev === 2 && V.body === 'deux');
ok(
  'versions: a change made on an old revision is refused',
  refused(await rpc(U.fred, 'lore_update', { p_id: V.id, p_rev: 1, p: { body: 'x' } }), 'PT409'),
);
V = (await rpc(U.fred, 'lore_revert', { p_id: V.id, p_rev: 2, p_to: 1 })).data;
ok('versions: an earlier text comes back as a new version', V?.rev === 3 && V.body === 'un');
r = await rpc(U.fred, 'lore_history', { p_id: V.id });
ok(
  'versions: every version is there, with its author',
  r.data?.length === 3 && r.data.every(x => x.edited_by === U.fred && x.actor === 'humain'),
);
V = (await rpc(U.fred, 'lore_update', { p_id: V.id, p_rev: 3, p: { title: 'Le Rempart' } })).data;
ok('links: a renamed page keeps its old name', V?.aliases.includes('Le Mur') && V.aliases.includes('Grand mur'));
r = await rpc(U.fred, 'lore_get', { p_id: S.id });
ok(
  'links: found by the old name, and a page not written yet stays open',
  r.data?.links.find(l => l.name === 'Le Mur')?.id === V.id &&
    r.data.links.find(l => l.name === 'Page à écrire')?.id === null,
  r,
);
ok('links: pages that lead here', (await rpc(U.fred, 'lore_get', { p_id: V.id })).data?.backlinks[0]?.id === S.id);
r = await rpc(U.lea, 'lore_get', { p_id: S.id });
ok(
  'links: a player never learns that a hidden page exists',
  r.data?.links.length === 2 && r.data.links.every(l => l.id === null) && !r.data.writable,
  r,
);
r = await rpc(U.lea, 'lore_get', { p_id: C.id });
ok(
  'links: backlinks shown to a player are only pages they read',
  r.data?.links[0]?.id === S.id && (await rpc(U.tom, 'lore_get', { p_id: C.id })).data?.links[0]?.id === null,
);
{
  const a = (await rpc(U.fred, 'lore_update', { p_id: V.id, p_rev: V.rev, p: { tags: ['piège'] } })).data;
  V = (await status('fred', a, { review: 'valide', audience: 'public' })).data;
  const l = (await rpc(U.lea, 'lore_get', { p_id: V.id })).data;
  ok(
    'links: a former name still leads there for a player, who is not told it',
    (await rpc(U.lea, 'lore_get', { p_id: S.id })).data?.links.find(x => x.name === 'Le Mur')?.id === V.id &&
      l.aliases.length === 0 &&
      l.tags.length === 0,
    l,
  );
  V = (await status('fred', V, { review: 'brouillon', audience: 'proprietaire' })).data;
}
ok('a player has no history', (await rpc(U.lea, 'lore_history', { p_id: S.id })).data?.length === 0);
{
  // an article kept for the owner, then opened to the GMs: the old secret version stays his
  let a = (await mk('bob', B, 'Traître', { body: 'le duc est le traître', audience: 'proprietaire' })).data;
  await db.query("insert into members values ($1, $2, 'gm')", [B, U.gina]);
  a = (await rpc(U.bob, 'lore_update', { p_id: a.id, p_rev: 1, p: { body: 'un traître rôde' } })).data;
  a = (await status('bob', a, { audience: 'mj' })).data;
  const h = (await rpc(U.gina, 'lore_history', { p_id: a.id })).data;
  ok(
    'versions: a GM does not read the versions kept for the owner',
    h?.length === 1 && !JSON.stringify(h).includes('duc'),
    h,
  );
  ok(
    'versions: nor restore them',
    refused(await rpc(U.gina, 'lore_revert', { p_id: a.id, p_rev: a.rev, p_to: 1 }), 'PT404'),
  );
  const log = (await as(U.gina, "select * from audit_log where entity = 'lore_articles' and campaign_id = $1", [B]))
    .rows;
  ok(
    'audit: a GM does not learn there of what is kept for the owner, and no text is ever in it',
    !JSON.stringify(log).includes(Bx.id) &&
      !JSON.stringify((await db.query("select * from audit_log where entity = 'lore_articles'")).rows).includes('duc'),
  );
  await db.query('delete from members where campaign_id = $1 and user_id = $2', [B, U.gina]);
}
V = (await rpc(U.fred, 'lore_trash', { p_id: V.id, p_rev: V.rev })).data;
ok(
  'bin: a deleted article is kept, and no longer changed',
  !!V?.deleted_at && refused(await rpc(U.fred, 'lore_update', { p_id: V.id, p_rev: V.rev, p: { body: 'x' } }), 'PT403'),
);
V = (await rpc(U.fred, 'lore_trash', { p_id: V.id, p_rev: V.rev, p_restore: true })).data;
ok('bin: and it comes back', V?.deleted_at === null && V.body === 'un');

// ---- search respects who reads
r = await rpc(U.tom, 'lore_search', { p_q: 'capitale', p_campaign: A });
ok('search: finds nothing hidden', r.data?.length === 0, r);
r = await rpc(U.lea, 'lore_search', { p_q: 'CAPITÂLE', p_campaign: A });
ok('search: case and accents aside, with an extract', r.data?.length === 1 && /Capitale/.test(r.data[0].extract), r);
r = await rpc(U.fred, 'lore_search', { p_q: 'sanct' });
ok('search: the beginning of a title is enough', r.data?.[0]?.title === 'Sanctoria', r);
ok(
  'search: hostile text is only text',
  !(await rpc(U.fred, 'lore_search', { p_q: `'); drop table lore_articles; -- " & | !` })).error,
);
ok(
  'lists: a member of A does not see the articles of B',
  !(await rpc(U.tom, 'lore_list', { p_campaign: B })).data?.some(a => a.campaign_id === B),
);

// ---- proposals
S = (await status('fred', S, { audience: 'mj' })).data;
r = await rpc(U.gina, 'lore_propose', { p_id: S.id, p_rev: S.rev, p: { summary: 'La capitale' }, p_reason: 'manque' });
const P = r.data;
ok('proposals: a GM proposes a change of the global canon', P?.status === 'ouverte' && P.base_rev === S.rev, r);
ok(
  'proposals: nothing changed',
  (await as(U.fred, 'select summary from lore_articles where id = $1', [S.id])).rows[0].summary === '',
);
ok(
  'proposals: a player cannot',
  refused(await rpc(U.lea, 'lore_propose', { p_id: S.id, p_rev: S.rev, p: { summary: 'x' } }), 'PT403'),
);
ok(
  'proposals: a proposal cannot carry a state',
  refused(await rpc(U.gina, 'lore_propose', { p_id: S.id, p_rev: S.rev, p: { nature: 'canon' } }), 'PT400'),
);
ok(
  'proposals: the GM does not accept it himself',
  refused(await rpc(U.gina, 'lore_decide', { p_proposal: P.id, p_accept: true }), 'PT404'),
);
S = (await rpc(U.fred, 'lore_update', { p_id: S.id, p_rev: S.rev, p: { tags: ['ville'] } })).data;
ok(
  'proposals: refused when the article changed since',
  refused(await rpc(U.fred, 'lore_decide', { p_proposal: P.id, p_accept: true }), 'PT409'),
);
const P2 = (await rpc(U.gina, 'lore_propose', { p_id: S.id, p_rev: S.rev, p: { summary: 'La capitale' } })).data;
r = await rpc(U.fred, 'lore_decide', { p_proposal: P2.id, p_accept: true });
S = (await adm('select * from lore_articles where id = $1', [S.id])).rows[0];
ok(
  'proposals: the owner accepts, the change is applied',
  r.data?.status === 'acceptee' && S.summary === 'La capitale' && S.review === 'valide',
  r,
);

// ---- AI: nothing without a grant, then drafts only
const ai = 'client-chatgpt';
const asAI = (who, sql, p = []) => as(U[who], sql, p, ai);
for (const t of [
  'lore_articles',
  'prep_notes',
  'reveals',
  'characters',
  'gm_notes',
  'profiles',
  'members',
  'journal_entries',
  'campaigns',
  'invites',
  'audit_log',
  'atlas_towns',
  'live_games',
  'campaign_state',
  'owners',
])
  ok(
    `AI: without a grant, ${t} is empty even for the owner`,
    (await asAI('fred', `select 1 from ${t}`)).rows.length === 0,
  );
ok('AI: it does not write either', refused(await mk('fred', null, 'IA', {}, ai), 'PT403'));
ok(
  'AI: it does not grant itself anything',
  refused(await asAI('fred', 'insert into ai_grants (client_id, lore_read) values ($1, true)', [ai])),
);
ok(
  'AI: a user cannot grant for someone else',
  refused(await as(U.lea, 'insert into ai_grants (user_id, client_id, lore_read) values ($1, $2, true)', [U.fred, ai])),
);
ok(
  'AI: nor for a campaign they are not in',
  refused(await as(U.out, 'insert into ai_grants (client_id, campaign_id, lore_read) values ($1, $2, true)', [ai, A])),
);
await as(U.fred, 'insert into ai_grants (client_id, lore_read, lore_write) values ($1, true, true)', [ai]);
ok(
  'AI: granted the global encyclopedia, it reads it',
  (await asAI('fred', 'select 1 from lore_articles where campaign_id is null')).rows.length > 40,
);
ok(
  'AI: and not a campaign',
  (await asAI('fred', 'select 1 from lore_articles where campaign_id is not null')).rows.length === 0,
);
ok(
  'AI: another application has nothing',
  (await as(U.fred, 'select 1 from lore_articles', [], 'autre')).rows.length === 0,
);
let D = (await mk('fred', null, 'Idée IA', { body: 'v1' }, ai)).data;
ok(
  'AI: it creates a draft, signed',
  D?.review === 'brouillon' &&
    D.nature === 'hypothese' &&
    D.audience === 'proprietaire' &&
    D.created_actor === 'ia' &&
    D.created_client === ai,
  D,
);
ok('AI: it never declares canon', refused(await mk('fred', null, 'Canon IA', { nature: 'canon' }, ai), 'PT403'));
ok('AI: it never chooses who sees', refused(await mk('fred', null, 'Pub IA', { audience: 'public' }, ai), 'PT403'));
ok('AI: it never validates', refused(await status('fred', D, { review: 'valide' }, ai), 'PT403'));
ok(
  'AI: it never reveals',
  refused(await reveal('fred', S.id, A, null, true, ai)) &&
    refused(
      await asAI('fred', "insert into reveals (entity, entity_id, campaign_id) values ('lore_articles', $1, $2)", [
        S.id,
        A,
      ]),
    ),
);
ok(
  'AI: it never hides what was revealed',
  (await reveal('fred', S.id, A, G, false, ai),
  (await db.query('select 1 from reveals where entity_id = $1', [S.id])).rows.length === 1),
);
ok('AI: it never deletes', refused(await rpc(U.fred, 'lore_trash', { p_id: D.id, p_rev: D.rev }, ai), 'PT403'));
ok(
  'AI: it never decides a proposal',
  refused(await rpc(U.fred, 'lore_decide', { p_proposal: P.id, p_accept: true }, ai), 'PT403'),
);
ok('AI: it changes no table directly', refused(await asAI('fred', "update lore_articles set review = 'valide'")));
D = (await rpc(U.fred, 'lore_update', { p_id: D.id, p_rev: D.rev, p: { body: 'v2' } }, ai)).data;
ok('AI: it goes on with its own draft', D?.body === 'v2');
ok(
  'AI: it cannot change a person’s article',
  refused(await rpc(U.fred, 'lore_update', { p_id: S.id, p_rev: S.rev, p: { body: 'x' } }, ai), 'PT403'),
);
ok(
  'AI: it proposes instead',
  (await rpc(U.fred, 'lore_propose', { p_id: S.id, p_rev: S.rev, p: { body: 'x' } }, ai)).data?.actor === 'ia',
);
D = (await rpc(U.fred, 'lore_update', { p_id: D.id, p_rev: D.rev, p: { body: 'v3 de Fred' } })).data;
ok(
  'AI: once a person has worked on the draft, it is no longer the AI’s',
  refused(await rpc(U.fred, 'lore_update', { p_id: D.id, p_rev: D.rev, p: { body: 'x' } }, ai), 'PT403'),
);
await as(U.gina, 'insert into ai_grants (client_id, lore_read, lore_write) values ($1, true, true)', [ai]);
ok(
  'AI: it never has more rights than its user',
  refused(await mk('gina', null, 'X', {}, ai), 'PT403') &&
    (await as(U.gina, 'select 1 from lore_articles where id = $1', [D.id], ai)).rows.length === 0,
);
ok(
  'AI: it does not touch campaigns nor members',
  (await asAI('fred', "update campaigns set name = 'x' returning 1")).rows.length === 0 &&
    refused(await asAI('fred', "insert into members values ($1, $2, 'gm')", [A, U.out])),
);
{
  const t = (await as(U.fred, "insert into invites (campaign_id, role) values ($1, 'player') returning token", [A]))
    .rows[0].token;
  ok(
    'AI: it does not accept an invitation for its user',
    refused(await as(U.out, 'select accept_invite($1)', [t], ai)),
  );
}

// ---- prep notes
let N = (
  await rpc(U.gina, 'prep_save', { p_campaign: A, p_id: null, p_rev: null, p_title: 'Séance 11', p_body: 'embuscade' })
).data;
const reads = async w => (await as(U[w], 'select 1 from prep_notes where id = $1', [N.id])).rows.length === 1;
ok(
  'prep: a GM writes a note, the GMs of the campaign read it',
  N?.review === 'brouillon' && (await reads('gina')) && (await reads('fred')),
);
ok(
  'prep: never a player, a stranger or the GM of another campaign',
  !(await reads('lea')) && !(await reads('bob')) && !(await reads('out')) && !(await reads('zoe')),
);
{
  const b = (await rpc(U.bob, 'prep_save', { p_campaign: B, p_id: null, p_rev: null, p_title: 'B', p_body: 'x' })).data;
  ok(
    'prep: the owner of Luparis does not read the notes of a campaign he does not run',
    (await as(U.fred, 'select 1 from prep_notes where id = $1', [b.id])).rows.length === 0 &&
      (await as(U.fred, 'select 1 from prep_note_revisions where note_id = $1', [b.id])).rows.length === 0,
  );
}
ok(
  'prep: a player cannot write one',
  refused(await rpc(U.lea, 'prep_save', { p_campaign: A, p_id: null, p_rev: null, p_title: 'x', p_body: '' }), 'PT403'),
);
ok(
  'prep: a note of A cannot be changed through B',
  refused(await rpc(U.bob, 'prep_save', { p_campaign: B, p_id: N.id, p_rev: 1, p_title: 'x', p_body: '' }), 'PT404'),
);
N = (
  await rpc(U.fred, 'prep_save', {
    p_campaign: A,
    p_id: N.id,
    p_rev: 1,
    p_title: null,
    p_body: 'embuscade au pont',
    p_review: 'valide',
  })
).data;
ok(
  'prep: another GM goes on, versions are kept',
  N?.rev === 2 &&
    N.title === 'Séance 11' &&
    (await as(U.gina, 'select 1 from prep_note_revisions where note_id = $1', [N.id])).rows.length === 2,
);
ok(
  'prep: a lost race is refused',
  refused(await rpc(U.gina, 'prep_save', { p_campaign: A, p_id: N.id, p_rev: 1, p_title: 'x', p_body: '' }), 'PT409'),
);
ok('prep: a grant on the lore opens no note', (await asAI('fred', 'select 1 from prep_notes')).rows.length === 0);
await as(
  U.fred,
  'insert into ai_grants (client_id, campaign_id, notes_read, notes_write) values ($1, $2, true, true)',
  [ai, A],
);
ok(
  'prep: an AI its GM allowed reads and writes drafts there',
  (await rpc(U.fred, 'prep_list', { p_campaign: A }, ai)).data?.length === 1 &&
    (await rpc(U.fred, 'prep_save', { p_campaign: A, p_id: null, p_rev: null, p_title: 'IA', p_body: 'x' }, ai)).data
      ?.review === 'brouillon',
);
ok(
  'prep: it cannot change the GM’s note, validate or delete',
  refused(
    await rpc(U.fred, 'prep_save', { p_campaign: A, p_id: N.id, p_rev: 2, p_title: 'x', p_body: '' }, ai),
    'PT403',
  ) &&
    refused(
      await rpc(
        U.fred,
        'prep_save',
        { p_campaign: A, p_id: null, p_rev: null, p_title: 'x', p_body: '', p_review: 'valide' },
        ai,
      ),
      'PT403',
    ) &&
    refused(await rpc(U.fred, 'prep_trash', { p_id: N.id, p_rev: 2 }, ai), 'PT403'),
);
ok(
  'prep: in that campaign the lore stays closed to it',
  (await asAI('fred', 'select 1 from lore_articles where campaign_id = $1', [A])).rows.length === 0,
);
await as(U.fred, 'delete from ai_grants where client_id = $1', [ai]);
ok(
  'AI: access taken back, nothing is left',
  (await asAI('fred', 'select 1 from lore_articles')).rows.length === 0 &&
    (await asAI('fred', 'select 1 from prep_notes')).rows.length === 0,
);

// ---- importing Markdown
const sha = 'a'.repeat(64);
const file = (i, path, raw, o = {}, who = 'fred', client = '') =>
  rpc(
    U[who],
    'lore_import_file',
    { p_import: i, p: { path, raw, article: { title: path.replace(/.*\/|\.md$/g, ''), body: raw }, ...o } },
    client,
  );
ok(
  'import: no import without a backup first',
  refused(await rpc(U.fred, 'lore_import_begin', { p_campaign: null, p_label: 'x' }), 'PT400'),
);
ok(
  'import: a GM cannot import into the global canon',
  refused(await rpc(U.gina, 'lore_import_begin', { p_campaign: null, p_label: 'x', p_backup_sha256: sha }), 'PT403'),
);
let I = (await rpc(U.fred, 'lore_import_begin', { p_campaign: null, p_label: '99', p_backup_sha256: sha })).data;
r = await file(I, '01/Dragons.md', 'Les dragons', {
  nature: 'canon',
  meta: { statut: 'VALIDÉ', visibilite: 'public' },
});
const dr = r.data;
let a = (await adm('select * from lore_articles where id = $1', [dr?.id])).rows[0];
ok(
  'import: « validated » and « public » in a file do not validate nor publish',
  dr?.status === 'cree' &&
    a.review === 'brouillon' &&
    a.nature === 'canon' &&
    a.audience === 'proprietaire' &&
    (await viewers(a.id)) === 'fred',
  r,
);
r = await rpc(U.fred, 'lore_get', { p_id: dr.id });
ok(
  'import: the source is kept: path, fingerprint, what the file claimed, the original text',
  r.data?.sources[0]?.path === '01/Dragons.md' &&
    r.data.sources[0].meta.visibilite === 'public' &&
    (await as(U.fred, 'select raw from lore_sources where article_id = $1', [dr.id])).rows[0].raw === 'Les dragons',
);
r = await file(I, '08_BRAINSTORMING/Idée folle.md', 'et si', { nature: 'canon' });
ok(
  'import: a brainstorm never comes in as canon',
  (await adm('select nature, review from lore_articles where id = $1', [r.data?.id])).rows[0]?.nature === 'hypothese',
  r,
);
ok(
  'import: the same file twice is recognised',
  (await file(I, 'ailleurs/Copie.md', 'Les dragons')).data?.status === 'identique',
);
ok(
  'import: a file that changed is a conflict, nothing is written',
  (await file(I, '01/Dragons.md', 'Autre texte')).data?.status === 'conflit' &&
    (await as(U.fred, 'select rev from lore_articles where id = $1', [dr.id])).rows[0].rev === 1,
);
ok(
  'import: a page of the same name is a possible duplicate',
  (await file(I, 'x/sanctoria.md', 'neuf')).data?.status === 'doublon',
);
r = await rpc(U.fred, 'lore_import_finish', { p_import: I, p_expected: 3 });
ok('import: a missing file keeps the import open', r.data?.status === 'en_cours' && r.data.ecrits === 2, r);
r = await rpc(U.fred, 'lore_import_finish', { p_import: I, p_expected: 2 });
ok('import: every text read back, the import is verified', r.data?.status === 'verifie' && r.data.illisibles === 0, r);
ok('import: closed after that', refused(await file(I, 'y.md', 'z'), 'PT409'));
let I2 = (await rpc(U.fred, 'lore_import_begin', { p_campaign: null, p_label: 'maj', p_backup_sha256: sha })).data;
r = await file(I2, '01/Dragons.md', 'Les dragons, suite', { mode: 'update', article_id: dr.id, rev: 1 });
ok(
  'import: updating is an explicit choice, on the revision that was read',
  r.data?.status === 'modifie' && r.data.rev === 2,
  r,
);
ok(
  'import: and refused when the article changed since',
  refused(await file(I2, '01/Dragons.md', 'encore', { mode: 'update', article_id: dr.id, rev: 1 }), 'PT409'),
);
const neu = (await file(I2, '01/Phénix.md', 'oiseau')).data,
  tou = (await file(I2, '01/Griffon.md', 'aigle')).data;
await rpc(U.fred, 'lore_update', { p_id: tou.id, p_rev: 1, p: { body: 'aigle-lion, corrigé' } });
ok(
  'import: someone else’s import is unknown',
  refused(await file(I2, 'q.md', 'q', {}, 'gina'), 'PT404') &&
    refused(await rpc(U.gina, 'lore_import_undo', { p_import: I2 }), 'PT404'),
);
r = await rpc(U.fred, 'lore_import_undo', { p_import: I2 });
a = (await adm('select * from lore_articles where id = any($1::uuid[]) order by title', [[dr.id, neu.id, tou.id]]))
  .rows;
ok(
  'import: undone: the old text is back, the new page is in the bin',
  a[0].body === 'Les dragons' && !!a[2].deleted_at,
  a,
);
ok(
  'import: what was changed since is kept and named',
  a[1].body === 'aigle-lion, corrigé' &&
    !a[1].deleted_at &&
    r.data?.gardes[0]?.title === 'Griffon' &&
    r.data.annules === 2,
  r,
);
await as(U.fred, 'insert into ai_grants (client_id, lore_read, lore_write) values ($1, true, true)', [ai]);
const I3 = (await rpc(U.fred, 'lore_import_begin', { p_campaign: null, p_label: 'ia' }, ai)).data;
r = await file(I3, 'ia/Licorne.md', 'corne', { nature: 'canon' }, 'fred', ai);
ok(
  'import: by an AI, drafts only, never canon',
  (await adm('select nature, review, actor from lore_articles where id = $1', [r.data?.id])).rows[0]?.nature ===
    'hypothese',
  r,
);
ok(
  'import: an AI never updates nor forces',
  refused(await file(I3, 'ia/L.md', 'c', { force: true }, 'fred', ai), 'PT403') &&
    refused(await file(I3, 'ia/L.md', 'c', { mode: 'update', article_id: dr.id, rev: 3 }, 'fred', ai), 'PT403'),
);
{
  // the original file may say more than the page: a GM who is not the owner does not read it
  const J = (await rpc(U.gina, 'lore_import_begin', { p_campaign: A, p_label: 'g', p_backup_sha256: sha })).data;
  const f = await file(J, 'notes/Port.md', 'port', {}, 'gina');
  ok('import: a GM imports into her campaign', f.data?.status === 'cree', f);
  ok(
    'import: the original files are the campaign owner’s to read',
    (await as(U.gina, 'select 1 from lore_sources')).rows.length === 0 &&
      (await as(U.fred, "select 1 from lore_sources where path = 'notes/Port.md'")).rows.length === 1,
  );
}
r = await rpc(U.fred, 'lore_export', { p_campaign: null });
ok(
  'export: every article of the world, with its text, sources and reveals',
  r.data?.length ===
    (await db.query('select count(*)::int n from lore_articles where campaign_id is null')).rows[0].n &&
    r.data.some(x => x.reveals.length && x.body),
);
ok(
  'export: a player exports only what they read',
  (await rpc(U.tom, 'lore_export', { p_campaign: null })).data?.every(
    x => x.review === 'valide' && x.audience === null,
  ),
);

// ---- an account deleted: its texts and versions stay
await db.query('delete from auth.users where id = $1', [U.gina]);
r = await db.query('select created_by, rev from lore_articles where id = $1', [C.id]);
ok(
  'a deleted account: its articles stay, without its name',
  r.rows[0]?.created_by === null && r.rows[0].rev === C.rev,
  r.rows,
);

// ---- size: a thousand pages, each linked to ten others
await as(
  U.fred,
  `select count(public.lore_create(null, jsonb_build_object('title', 'Page ' || i, 'body',
  repeat('Lorem ipsum dolor sit amet. ', 60) || (select string_agg('[[Page ' || ((i * 7 + k) % 1000) || ']]', ' ') from generate_series(1, 10) k))))
  from generate_series(0, 999) i`,
);
{
  const id = (await as(U.fred, "select id from lore_articles where title = 'Page 500'")).rows[0].id;
  const time = async f => {
    const t = performance.now();
    const x = await f();
    return [Math.round(performance.now() - t), x];
  };
  const [t1, g] = await time(() => rpc(U.fred, 'lore_get', { p_id: id }));
  const [t2, l] = await time(() => rpc(U.fred, 'lore_list', { p_campaign: null }));
  const [t3, s] = await time(() => rpc(U.fred, 'lore_search', { p_q: 'page 500' }));
  const [t4] = await time(() => rpc(U.tom, 'lore_list', { p_campaign: A }));
  console.log(`1000 pages (PGlite): read ${t1} ms, list ${t2} ms, search ${t3} ms, a player's list ${t4} ms`);
  ok(
    'a thousand pages: read, list and search stay usable',
    g.data.links.length === 10 &&
      g.data.backlinks.length === 10 &&
      l.data.length > 1000 &&
      s.data[0].title === 'Page 500' &&
      Math.max(t1, t2, t3, t4) < 3000,
    [t1, t2, t3, t4, g.data?.links.length, g.data?.backlinks.length],
  );
}
T.end('encyclopedia');
