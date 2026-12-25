// Tests of supabase/migrations/*.sql (ROADMAP §1.4, lot A): the rules are enforced by the database itself.
// Runs the schema in a real PostgreSQL (PGlite, WebAssembly: no server, no network) with a small stand-in
// for Supabase's auth schema, then plays each role.  Run:  cd tests/supabase && npm install && npm test
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

const db = new PGlite();
let failed = 0,
  passed = 0;
const ok = (name, cond, extra = '') => {
  if (cond) passed++;
  else {
    failed++;
    console.log('FAIL', name, extra);
  }
};

// --- Supabase stand-in: the auth schema, auth.uid() from the JWT claim, the anon/authenticated roles
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- Supabase opens every new table and function to these roles: a migration that forgets to close one must fail here
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`);
// every migration, in order, as Supabase applies them on a push to main
const MIG = new URL('../../supabase/migrations/', import.meta.url);
for (const f of readdirSync(MIG)
  .filter(f => f.endsWith('.sql'))
  .sort())
  await db.exec(readFileSync(new URL(f, MIG), 'utf8'));

const U = {
  fred: '00000000-0000-0000-0000-00000000f0ed',
  thomas: '00000000-0000-0000-0000-0000000000a1',
  lea: '00000000-0000-0000-0000-0000000000b2',
  stranger: '00000000-0000-0000-0000-0000000000c3',
};
for (const [n, id] of Object.entries(U)) await db.query('insert into auth.users values ($1, $2)', [id, n + '@x']);
await db.query('insert into public.owners values ($1)', [U.fred]); // done by hand in the dashboard

// act as someone (null = a visitor who is not signed in)
async function as(who, sql, params = []) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [who ? U[who] : '']);
  // the whole token: an AI application acting for someone carries its OAuth client_id (WEB-027)
  await db.query("select set_config('request.jwt.claims', $1, false)", [
    who ? JSON.stringify({ sub: U[who], ...(AI ? { client_id: AI } : {}) }) : '',
  ]);
  await db.exec(`set role ${who ? 'authenticated' : 'anon'}`);
  try {
    return { rows: (await db.query(sql, params)).rows, error: null };
  } catch (e) {
    return { rows: [], error: e.message };
  } finally {
    await db.exec('reset role');
  }
}
const refused = r => !!r.error;
let AI = ''; // the OAuth client of the next calls ('' = the site itself)
const asAI = async (who, sql, params = []) => {
  AI = 'chatgpt';
  try {
    return await as(who, sql, params);
  } finally {
    AI = '';
  }
};

// --- campaigns: only Fred creates them
let r = await as('fred', "insert into campaigns (name) values ('Tyranny of Dragons') returning id");
const TOD = r.rows[0]?.id;
ok('the owner creates a campaign', !!TOD, r.error);
r = await as('fred', "insert into campaigns (name) values ('Bac à sable de Thomas') returning id");
const SAND = r.rows[0]?.id;
ok(
  'a player cannot create a campaign',
  refused(await as('thomas', "insert into campaigns (name) values ('Ma campagne')")),
);
ok('a visitor cannot create a campaign', refused(await as(null, "insert into campaigns (name) values ('x')")));
r = await as('thomas', "update campaigns set name = 'Volée' where id = $1 returning id", [TOD]);
ok('a player cannot rename a campaign', r.rows.length === 0);

// --- roles, per campaign, given by Fred
for (const [c, u, role] of [
  [TOD, 'fred', 'gm'],
  [TOD, 'thomas', 'player'],
  [TOD, 'lea', 'player'],
  [SAND, 'thomas', 'gm'],
  [SAND, 'lea', 'player'],
])
  ok(
    `the owner gives ${u} the ${role} role`,
    !(await as('fred', 'insert into members values ($1, $2, $3)', [c, U[u], role])).error,
  );
ok(
  'a player cannot give himself a role',
  refused(await as('stranger', "insert into members values ($1, $2, 'gm')", [TOD, U.stranger])),
);
r = await as('thomas', "update members set role = 'gm' where campaign_id = $1 and user_id = $2 returning role", [
  TOD,
  U.thomas,
]);
ok('a player cannot promote himself to GM', r.rows.length === 0);
r = await as('thomas', 'select id, name from campaigns order by name');
ok('a member sees only his campaigns', r.rows.length === 2);
r = await as('stranger', 'select id from campaigns');
ok('a non-member sees no campaign', r.rows.length === 0);
r = await as('fred', 'select user_id from owners');
ok('the owner learns he is owner', r.rows.length === 1);
r = await as('thomas', 'select user_id from owners');
ok('a player does not see the owners list', r.rows.length === 0);

// --- GM notes: only the GMs of that campaign
ok(
  'Fred writes his notes',
  !(await as('fred', `insert into gm_notes values ($1, '{"secret":"le dragon est Corellus"}')`, [TOD])).error,
);
ok(
  'Thomas writes the notes of his sandbox',
  !(await as('thomas', `insert into gm_notes values ($1, '{"t":"test"}')`, [SAND])).error,
);
r = await as('thomas', 'select data from gm_notes where campaign_id = $1', [TOD]);
ok("a player who is GM elsewhere does not read Fred's notes", r.rows.length === 0);
r = await as('thomas', 'select campaign_id from gm_notes');
ok('Thomas reads only the notes of the campaign he runs', r.rows.length === 1 && r.rows[0].campaign_id === SAND);
r = await as('lea', 'select data from gm_notes');
ok('a plain player reads no GM notes', r.rows.length === 0);
r = await as('thomas', `update gm_notes set data = '{}' where campaign_id = $1 returning 1`, [TOD]);
ok("a player cannot overwrite Fred's notes", r.rows.length === 0);
r = await as('fred', 'select data from gm_notes where campaign_id = $1', [SAND]);
ok("the owner does not read a campaign's notes without being its GM", r.rows.length === 0);
ok('a visitor reads nothing', refused(await as(null, 'select * from gm_notes')));

// --- campaign state: members read, GMs write
ok('the GM saves the table', !(await as('fred', `insert into campaign_state values ($1, '{"map":1}')`, [TOD])).error);
r = await as('lea', 'select data from campaign_state where campaign_id = $1', [TOD]);
ok('a member reads the table', r.rows.length === 1);
r = await as('lea', `update campaign_state set data = '{"map":2}' where campaign_id = $1 returning 1`, [TOD]);
ok('a player cannot write the table', r.rows.length === 0);
r = await as('stranger', 'select 1 from campaign_state');
ok('a non-member does not read the table', r.rows.length === 0);
r = await as('fred', `update campaign_state set data = '{"map":3}' where campaign_id = $1 returning rev`, [TOD]);
ok('each save bumps the revision', r.rows[0]?.rev === 1, JSON.stringify(r));

// --- characters: owned by the player, one campaign at a time
r = await as(
  'thomas',
  `insert into characters (data, campaign_id) values ('{"n":"Kael","xp":9999}', $1) returning id, data`,
  [TOD],
);
const KAEL = r.rows[0]?.id;
ok('a player creates his character in his campaign', !!KAEL, r.error);
ok('a player does not set his own XP when creating it', r.rows[0] && !('xp' in r.rows[0].data));
ok(
  'a player cannot create a character for someone else',
  refused(await as('thomas', 'insert into characters (owner, data) values ($1, \'{"n":"x"}\')', [U.lea])),
);
ok(
  'a player cannot put a character in a campaign he is not in',
  refused(await as('stranger', `insert into characters (data, campaign_id) values ('{"n":"Spy"}', $1)`, [TOD])),
);
r = await as('lea', 'select data from characters where id = $1', [KAEL]);
ok("the campaign's other players see Kael", r.rows.length === 1);
r = await as('stranger', 'select 1 from characters where id = $1', [KAEL]);
ok('outsiders do not', r.rows.length === 0);
r = await as('fred', `update characters set data = jsonb_set(data, '{xp}', '300') where id = $1 returning rev`, [KAEL]);
ok('the GM gives XP', r.rows.length === 1, r.error);
ok(
  'a player cannot change his own XP',
  refused(await as('thomas', `update characters set data = jsonb_set(data, '{xp}', '5000') where id = $1`, [KAEL])),
);
r = await as(
  'thomas',
  `update characters set data = jsonb_set(data, '{bio}', '"né à Hjartvik"') where id = $1 returning data->>'xp' as xp`,
  [KAEL],
);
ok('a player edits the rest of his sheet', r.rows[0]?.xp === '300', r.error);
r = await as('fred', `update characters set data = jsonb_set(data, '{used}', '{"hp":2}') where id = $1 returning 1`, [
  KAEL,
]);
ok('the GM marks used boxes', r.rows.length === 1, r.error);
// a GM who is not the owner: Thomas runs the sandbox, Léa plays in it
r = await as('lea', `insert into characters (data, campaign_id) values ('{"n":"Ilya"}', $1) returning id`, [SAND]);
const ILYA = r.rows[0]?.id;
r = await as('thomas', `update characters set data = jsonb_set(data, '{xp}', '200') where id = $1 returning 1`, [ILYA]);
ok('a GM (not owner) gives XP in his campaign', r.rows.length === 1, r.error);
ok(
  "a GM (not owner) cannot rewrite the rest of a player's sheet",
  refused(await as('thomas', `update characters set data = jsonb_set(data, '{n}', '"Renamed"') where id = $1`, [ILYA])),
);
ok(
  "a GM (not owner) cannot move a player's character",
  refused(await as('thomas', 'update characters set campaign_id = null where id = $1', [ILYA])),
);
r = await as('lea', `update characters set data = '{}' where id = $1 returning 1`, [KAEL]);
ok('another player cannot touch Kael', r.rows.length === 0);
r = await as('thomas', 'update characters set campaign_id = $2 where id = $1 returning campaign_id', [KAEL, SAND]);
ok('a player moves his character to another campaign he is in', r.rows[0]?.campaign_id === SAND, r.error);
r = await as('fred', 'select 1 from characters where id = $1 and campaign_id = $2', [KAEL, TOD]);
ok('the character is no longer in the first campaign (one at a time)', r.rows.length === 0);
r = await as('lea', `insert into characters (data, campaign_id) values ('{"n":"Shynalee"}', $1) returning id`, [TOD]);
const SHY = r.rows[0]?.id;
ok(
  'a player cannot move his character into a campaign he is not in',
  refused(await as('lea', 'update characters set campaign_id = gen_random_uuid() where id = $1', [SHY])),
);
ok(
  'a character cannot change player',
  refused(await as('lea', 'update characters set owner = $2 where id = $1', [SHY, U.thomas])),
);
r = await as('lea', 'delete from characters where id = $1 returning 1', [KAEL]);
ok("a player cannot delete someone else's character", r.rows.length === 0);

// --- Fred creates a character for a player who would rather he did it, then gives it to him
r = await as(
  'fred',
  `insert into characters (data, campaign_id) values ('{"n":"Gyatso","xp":150}', $1) returning id, data`,
  [TOD],
);
const GYA = r.rows[0]?.id;
ok('the owner creates a character (with its XP)', !!GYA && r.rows[0].data.xp === 150, r.error);
r = await as('fred', 'update characters set owner = $2 where id = $1 returning owner', [GYA, U.thomas]);
ok('the owner gives it to a player of that campaign', r.rows[0]?.owner === U.thomas, r.error);
r = await as('thomas', 'select data from characters where id = $1 and owner = $2', [GYA, U.thomas]);
ok('the player now owns it', r.rows.length === 1);
ok(
  'the owner cannot give a character into a campaign its player is not in',
  refused(await as('fred', 'update characters set owner = $2 where id = $1', [GYA, U.stranger])),
);
r = await as(
  'fred',
  `update characters set data = jsonb_set(data, '{bio}', '"écrit par Fred"') where id = $1 returning 1`,
  [GYA],
);
ok("the owner edits a player's sheet for him", r.rows.length === 1, r.error);
r = await as('fred', `insert into characters (owner, data) values ($1, '{"n":"Corellus"}') returning owner`, [U.lea]);
ok('the owner creates a character directly for a player', r.rows[0]?.owner === U.lea, r.error);
ok(
  'a GM who is not owner still cannot give a character away',
  refused(await as('thomas', 'update characters set owner = $2 where id = $1', [GYA, U.lea])),
);

// --- leaving a campaign takes the characters out of it
ok(
  'a player may leave a campaign',
  !(await as('lea', 'delete from members where campaign_id = $1 and user_id = $2', [TOD, U.lea])).error,
);
r = await as('lea', 'select campaign_id from characters where id = $1', [SHY]);
ok('her character left with her', r.rows[0] && r.rows[0].campaign_id === null);
ok(
  'leaving a campaign does not unlock the XP',
  refused(await as('lea', `update characters set data = jsonb_set(data, '{xp}', '5000') where id = $1`, [SHY])),
);
r = await as('lea', 'delete from members where campaign_id = $1 and user_id = $2 returning 1', [SAND, U.thomas]);
ok('a player cannot remove someone else', r.rows.length === 0);

// --- profiles
ok(
  'a player saves his profile',
  !(await as('thomas', `insert into profiles (id, name, prefs) values ($1, 'Thomas', '{"lang":"fr"}')`, [U.thomas]))
    .error,
);
ok(
  "a player cannot write someone else's profile",
  refused(await as('thomas', "insert into profiles (id, name) values ($1, 'x')", [U.lea])),
);
await as('stranger', "insert into profiles (id, name) values ($1, 'Inconnu')", [U.stranger]);
r = await as('lea', 'select name from profiles where id = $1', [U.thomas]);
ok('people who play together see each other names', r.rows.length === 1);
r = await as('thomas', 'select name from profiles where id = $1', [U.stranger]);
ok('but not strangers', r.rows.length === 0);
r = await as('fred', 'select name from profiles');
ok('the owner sees every profile (to invite)', r.rows.length === 2);

// --- the wake-up call works for visitors and reveals nothing
r = await as(null, 'select public.ping() as p');
ok('ping answers a visitor', r.rows[0]?.p === 1, r.error);
ok('a visitor cannot read campaigns', refused(await as(null, 'select * from campaigns')));

// --- invitations (lot E): the owner makes a single-use link, whoever opens it signed in joins the campaign
r = await as('fred', "insert into invites (campaign_id, role) values ($1, 'player') returning token", [TOD]);
const INV = r.rows[0]?.token;
ok('the owner creates an invitation link', !!INV && INV.length === 64, r.error);
r = await as('thomas', "insert into invites (campaign_id, role) values ($1, 'gm') returning token", [TOD]);
ok('a member cannot create an invitation', refused(r) || r.rows.length === 0);
r = await as('thomas', 'select token from invites');
ok('a player does not see the invitations', r.rows.length === 0);
ok('a visitor cannot accept an invitation', refused(await as(null, 'select public.accept_invite($1)', [INV])));
r = await as('stranger', "select public.accept_invite('nope')");
ok('an unknown link is refused', refused(r));
r = await as('stranger', 'select public.accept_invite($1) as c', [INV]);
ok('opening the link makes the stranger a player of the campaign', r.rows[0]?.c === TOD, r.error);
r = await as('stranger', 'select role from members where campaign_id = $1 and user_id = $2', [TOD, U.stranger]);
ok('the new member sees his role', r.rows[0]?.role === 'player', JSON.stringify(r));
r = await as('lea', 'select public.accept_invite($1)', [INV]);
ok('a link works only once', refused(r));
r = await as('fred', 'select used_by from invites where token = $1', [INV]);
ok('the owner sees who used the link', r.rows[0]?.used_by === U.stranger);
r = await as('stranger', 'update invites set used_at = null where token = $1 returning 1', [INV]);
ok('nobody reopens a used link', refused(r) || r.rows.length === 0);
r = await as(
  'fred',
  "insert into invites (campaign_id, role, expires_at) values ($1, 'gm', now() - interval '1 day') returning token",
  [TOD],
);
ok('an expired link is refused', refused(await as('stranger', 'select public.accept_invite($1)', [r.rows[0]?.token])));
r = await as('fred', "insert into invites (campaign_id, role) values ($1, 'player') returning token", [TOD]);
const INV2 = r.rows[0]?.token;
r = await as('fred', "insert into invites (campaign_id, role) values ($1, 'gm') returning token", [TOD]);
await as('stranger', 'select public.accept_invite($1)', [r.rows[0]?.token]);
await as('stranger', 'select public.accept_invite($1)', [INV2]);
r = await as('stranger', 'select role from members where campaign_id = $1 and user_id = $2', [TOD, U.stranger]);
ok('a player link never lowers a GM', r.rows[0]?.role === 'gm', JSON.stringify(r));
r = await as('fred', "insert into invites (campaign_id, role, used_by) values ($1, 'player', $2) returning 1", [
  TOD,
  U.stranger,
]);
ok('an invitation cannot be created already used', refused(r) || r.rows.length === 0);
r = await as('fred', 'insert into invites (campaign_id) values ($1) returning token', [TOD]);
const INV3 = r.rows[0]?.token;
r = await as('fred', 'delete from invites where token = $1 returning 1', [INV3]);
ok('the owner revokes a link', r.rows.length === 1);
await as('fred', 'update campaigns set archived = true where id = $1', [TOD]);
r = await as('fred', 'insert into invites (campaign_id) values ($1) returning token', [TOD]);
ok(
  'an archived campaign accepts nobody',
  refused(await as('lea', 'select public.accept_invite($1)', [r.rows[0]?.token])),
);
await as('fred', 'update campaigns set archived = false where id = $1', [TOD]);
await as('fred', 'delete from members where campaign_id = $1 and user_id = $2', [TOD, U.stranger]);

// --- the players' journal (WEB-022): a wiki of the campaign's members, with history and a bin
r = await as(
  'thomas',
  "insert into journal_entries (campaign_id, title, body, created_by) values ($1, 'Le pont', 'Un troll garde le pont.', $2) returning id, created_by, rev",
  [TOD, U.fred],
);
const JE = r.rows[0]?.id;
ok('a member writes a note in the journal', !!JE, r.error);
ok('the author of a note is the one who wrote it', r.rows[0]?.created_by === U.thomas);
r = await as('lea', "insert into journal_entries (campaign_id, title) values ($1, 'x') returning id", [TOD]);
ok('a non-member cannot write in the journal', refused(r) || r.rows.length === 0);
r = await as('stranger', 'select id from journal_entries');
ok('a non-member reads no note', r.rows.length === 0);
ok('a visitor reads no note', refused(await as(null, 'select id from journal_entries')));
r = await as(
  'fred',
  "update journal_entries set body = 'Un troll ET un ogre gardent le pont.' where id = $1 returning rev, updated_by",
  [JE],
);
ok('another member edits the note (wiki)', r.rows[0]?.rev === 1 && r.rows[0]?.updated_by === U.fred, r.error);
r = await as('thomas', 'select body, edited_by from journal_history where entry_id = $1', [JE]);
ok(
  'the previous version is kept in the history',
  r.rows.length === 1 && r.rows[0].body === 'Un troll garde le pont.' && r.rows[0].edited_by === U.thomas,
);
r = await as('stranger', 'select id from journal_history');
ok('a non-member reads no history', r.rows.length === 0);
r = await as(
  'thomas',
  "insert into journal_history (entry_id, campaign_id, title, body, edited_at) values ($1, $2, 'x', 'y', now()) returning 1",
  [JE, TOD],
);
ok('nobody writes the history by hand', refused(r) || r.rows.length === 0);
r = await as('thomas', 'update journal_entries set campaign_id = $2 where id = $1 returning 1', [JE, SAND]);
ok('a note never changes campaign', refused(r) || r.rows.length === 0);
r = await as('thomas', 'update journal_entries set deleted_at = now() where id = $1 returning rev', [JE]);
ok('a member puts a note in the bin', r.rows[0]?.rev === 2, r.error);
r = await as('fred', 'update journal_entries set deleted_at = null where id = $1 returning rev', [JE]);
ok('another member takes it back from the bin', r.rows[0]?.rev === 3, r.error);
r = await as('thomas', 'delete from journal_entries where id = $1 returning 1', [JE]);
ok('a member cannot remove a note for good', r.rows.length === 0);
r = await as('lea', "update journal_entries set body = 'vandal' where id = $1 returning 1", [JE]);
ok('a former member cannot edit the journal', r.rows.length === 0);

// WEB-018: atlas metadata and image bytes disappear together under the same database policy.
const IMG = 'data:image/png;base64,ZW5jb2RlZC10ZXN0LW1hcA==';
r = await as('fred', "insert into atlas_towns (campaign_id, burg_id, image) values ($1,'b128',$2) returning id", [
  TOD,
  IMG,
]);
const AT = r.rows[0]?.id;
ok('atlas: campaign GM creates a hidden town', !!AT, r.error);
ok(
  'atlas: authenticated player cannot create a town',
  refused(await as('thomas', "insert into atlas_towns (campaign_id,burg_id,image) values ($1,'b129',$2)", [TOD, IMG])),
);
r = await as(
  'fred',
  "insert into atlas_points (campaign_id,town_id,title,x,y,image,revealed) values ($1,$2,'A',.25,.4,$3,true) returning id",
  [TOD, AT, IMG],
);
const AP = r.rows[0]?.id;
ok('atlas: GM adds a point under their town', !!AP, r.error);
ok(
  'atlas: direct image data excluded until town is revealed',
  (await as('thomas', 'select image from atlas_towns where id=$1', [AT])).rows.length === 0,
);
ok(
  'atlas: a revealed point under a hidden town is unreadable',
  (await as('thomas', 'select image from atlas_points where id=$1', [AP])).rows.length === 0,
);
ok(
  'atlas: a GM in another campaign cannot attach a point to this town',
  refused(
    await as('thomas', "insert into atlas_points (campaign_id,town_id,title,x,y) values ($1,$2,'A',.25,.4)", [
      SAND,
      AT,
    ]),
  ),
);
ok('atlas: visitor access is denied', refused(await as(null, 'select image from atlas_points where id=$1', [AP])));
r = await as('fred', 'update atlas_towns set revealed=true where id=$1 returning id', [AT]);
ok('atlas: only a GM can reveal the town', r.rows.length === 1, r.error);
ok(
  'atlas: a member can now read the town image',
  (await as('thomas', 'select image from atlas_towns where id=$1', [AT])).rows[0]?.image === IMG,
);
ok(
  'atlas: a member can now read the separately revealed point image',
  (await as('thomas', 'select image from atlas_points where id=$1', [AP])).rows[0]?.image === IMG,
);
ok(
  'atlas: a non-member cannot read a revealed image',
  (await as('stranger', 'select image from atlas_points where id=$1', [AP])).rows.length === 0,
);
ok(
  'atlas: a player cannot modify reveal status',
  (await as('thomas', 'update atlas_points set revealed=false where id=$1 returning id', [AP])).rows.length === 0,
);
await as('fred', 'update atlas_points set revealed=false where id=$1', [AP]);
ok(
  'atlas: hiding a point revokes its data without hiding the town',
  (await as('thomas', 'select image from atlas_points where id=$1', [AP])).rows.length === 0 &&
    (await as('thomas', 'select image from atlas_towns where id=$1', [AT])).rows.length === 1,
);
await as('fred', 'update atlas_points set revealed=true where id=$1', [AP]);
await as('fred', 'update atlas_towns set revealed=false where id=$1', [AT]);
ok(
  'atlas: hiding a town also revokes all points',
  (await as('thomas', 'select image from atlas_points where id=$1', [AP])).rows.length === 0,
);

// --- the game in progress of a campaign (WEB-005, 12 December): members see it and join without a link
r = await as('thomas', "insert into live_games (campaign_id, code) values ($1, 'ABC234') returning host", [SAND]);
ok('live game: a GM of the campaign opens it, under his own id', r.rows[0]?.host === U.thomas, r.error);
ok(
  'live game: a player of the campaign cannot open it',
  refused(await as('lea', "insert into live_games (campaign_id, code) values ($1, 'ZZZ999')", [TOD])),
);
ok(
  'live game: nobody opens one under someone else’s id',
  refused(
    await as('thomas', "insert into live_games (campaign_id, code, host) values ($1, 'ZZZ999', $2)", [TOD, U.fred]),
  ),
);
ok(
  'live game: a malformed code is refused',
  refused(await as('fred', "insert into live_games (campaign_id, code) values ($1, 'abc<1>')", [TOD])),
);
r = await as('lea', 'select campaign_id, code, host from public.live_games_now()');
ok('live game: a member of the campaign sees it', r.rows.length === 1 && r.rows[0].code === 'ABC234', r.error);
r = await as('stranger', 'select code from public.live_games_now()');
ok('live game: a non-member sees nothing', r.rows.length === 0, r.error);
ok('live game: a visitor sees nothing', refused(await as(null, 'select code from public.live_games_now()')));
r = await as('lea', "update live_games set code = 'HACK00' where campaign_id = $1 returning 1", [SAND]);
ok('live game: a player cannot change the code', r.rows.length === 0);
r = await as('lea', 'delete from live_games where campaign_id = $1 returning 1', [SAND]);
ok('live game: a player cannot close it', r.rows.length === 0);
// a GM who closed their tab: the trigger stamps every write, so the old time is set behind its back
await db.exec(
  "alter table public.live_games disable trigger live_games_touch; update public.live_games set seen_at = now() - interval '5 minutes'; alter table public.live_games enable trigger live_games_touch",
);
r = await as('lea', 'select code from public.live_games_now()');
ok('live game: a game not refreshed for two minutes is no longer listed', r.rows.length === 0);
r = await as(
  'thomas',
  "update live_games set code = 'ABC234' where campaign_id = $1 returning seen_at > now() - interval '1 minute' as fresh",
  [SAND],
);
ok('live game: the GM’s refresh is stamped by the database', r.rows[0]?.fresh === true, r.error);
r = await as(
  'fred',
  "insert into live_games (campaign_id, code) values ($1, 'FRED22') on conflict (campaign_id) do update set code = excluded.code, host = excluded.host returning host",
  [SAND],
);
ok('live game: the owner takes a campaign’s game over', r.rows[0]?.host === U.fred, r.error);
r = await as('thomas', "update live_games set code = 'THOM22' where campaign_id = $1 returning 1", [SAND]);
ok('live game: a GM cannot rewrite the code under another host', refused(r) || r.rows.length === 0);
await as('fred', 'update campaigns set archived = true where id = $1', [TOD]);
ok(
  'live game: never for an archived campaign',
  refused(await as('fred', "insert into live_games (campaign_id, code) values ($1, 'ARCH00')", [TOD])),
);
await as('fred', 'update campaigns set archived = false where id = $1', [TOD]);
r = await as('fred', 'delete from live_games where campaign_id = $1 returning 1', [SAND]);
ok('live game: the host closes it', r.rows.length === 1);

// --- WEB-027 foundations (17 December): campaign owner, global canon, who acts, audit log, reveals
r = await as('fred', 'select owner_id from campaigns where id = $1', [SAND]);
ok('mcp: a new campaign belongs to its creator', r.rows[0]?.owner_id === U.fred, r.error);
ok(
  'mcp: a GM is not a campaign owner: he cannot add a member',
  refused(await as('thomas', "insert into members values ($1, $2, 'player')", [SAND, U.stranger])),
);
ok(
  'mcp: a GM cannot give himself the campaign',
  (await as('thomas', 'update campaigns set owner_id = $2 where id = $1 returning 1', [SAND, U.thomas])).rows.length ===
    0,
);
r = await as('fred', 'update campaigns set owner_id = $2 where id = $1 returning owner_id', [SAND, U.thomas]);
ok('mcp: the Luparis owner gives a campaign to its owner', r.rows[0]?.owner_id === U.thomas, r.error);
r = await as('thomas', "insert into members values ($1, $2, 'player') returning 1", [SAND, U.stranger]);
ok('mcp: a campaign owner adds a player to his campaign', r.rows.length === 1, r.error);
r = await as('thomas', "update campaigns set name = 'Bac à sable' where id = $1 returning 1", [SAND]);
ok('mcp: a campaign owner renames his campaign', r.rows.length === 1, r.error);
ok(
  'mcp: a campaign owner cannot give his campaign away',
  refused(await as('thomas', 'update campaigns set owner_id = $2 where id = $1', [SAND, U.lea])),
);
ok(
  'mcp: a campaign owner cannot add members to another campaign',
  refused(await as('thomas', "insert into members values ($1, $2, 'gm')", [TOD, U.stranger])),
);
ok(
  'mcp: a campaign owner still cannot create a campaign',
  refused(await as('thomas', "insert into campaigns (name) values ('Autre')")),
);
ok(
  'mcp: only the Luparis owner edits the global canon',
  (await as('fred', 'select public.can_edit_global() as g')).rows[0]?.g === true &&
    (await as('thomas', 'select public.can_edit_global() as g')).rows[0]?.g === false,
);
r = await as(
  'thomas',
  "select actor, client_id, user_id, op from audit_log where entity = 'campaigns' and entity_id = $1 order by id desc limit 1",
  [SAND],
);
ok(
  'mcp: the change is in the audit log, by a human',
  r.rows[0]?.actor === 'humain' && r.rows[0]?.user_id === U.thomas && r.rows[0]?.op === 'update',
  r.error,
);
r = await asAI('thomas', "update campaigns set name = 'Bac à sable (IA)' where id = $1 returning 1", [SAND]);
ok('mcp: an AI does not administer a campaign, even for its owner (25 December)', r.rows.length === 0);
ok(
  'mcp: a player does not read the audit log',
  (await as('lea', 'select 1 from audit_log where campaign_id = $1', [SAND])).rows.length === 0,
);
ok(
  'mcp: nobody writes the audit log by hand',
  refused(await as('fred', "insert into audit_log (actor, entity, op) values ('humain', 'x', 'insert')")),
);
ok('mcp: nobody erases the audit log', (await as('fred', 'delete from audit_log returning 1')).rows.length === 0);
// a reveal names a real, validated article (25 December)
const ART = (await as('thomas', 'select public.lore_create($1, \'{"title": "Le puits"}\') ->> \'id\' as id', [SAND]))
  .rows[0]?.id;
await as('thomas', "select public.lore_set_status($1, 1, 'valide')", [ART]);
ok(
  'mcp: an AI never reveals anything to the players',
  refused(
    await asAI(
      'thomas',
      "insert into reveals (entity, entity_id, campaign_id, revealed_by) values ('lore_articles', $1, $2, $3)",
      [ART, SAND, U.thomas],
    ),
  ),
);
ok(
  'mcp: a player cannot reveal',
  refused(
    await as(
      'lea',
      "insert into reveals (entity, entity_id, campaign_id, revealed_by) values ('lore_articles', $1, $2, $3)",
      [ART, SAND, U.lea],
    ),
  ),
);
r = await as(
  'thomas',
  "insert into reveals (entity, entity_id, campaign_id, revealed_by) values ('lore_articles', $1, $2, $3) returning id",
  [ART, SAND, U.thomas],
);
ok('mcp: the GM reveals to his campaign', r.rows.length === 1, r.error);
ok(
  'mcp: a player of that campaign sees the reveal',
  (await as('lea', 'select 1 from reveals where entity_id = $1', [ART])).rows.length === 1,
);
r = await as('thomas', 'delete from members where campaign_id = $1 and user_id = $2 returning 1', [SAND, U.stranger]);
ok('mcp: a campaign owner removes a member', r.rows.length === 1, r.error);
ok(
  'mcp: someone outside the campaign does not see it',
  (await as('stranger', 'select 1 from reveals where entity_id = $1', [ART])).rows.length === 0,
);
ok(
  'mcp: an AI cannot hide it again either',
  (await asAI('thomas', 'delete from reveals where entity_id = $1 returning 1', [ART])).rows.length === 0,
);
r = await as('thomas', "select count(*)::int as n from audit_log where entity = 'reveals'");
ok('mcp: reveals are in the audit log', r.rows[0]?.n === 1, r.error);

// --- deleting a campaign is the owner's; one that holds articles is kept (nothing is destroyed)
ok(
  'lore: a campaign that holds articles is not deleted',
  refused(await as('fred', 'delete from campaigns where id = $1', [SAND])),
);
await db.query('delete from lore_articles where campaign_id = $1', [SAND]); // the dashboard may
r = await as('thomas', 'delete from campaigns where id = $1 returning 1', [SAND]);
ok('a GM cannot delete the campaign he runs', r.rows.length === 0);
r = await as('fred', 'delete from campaigns where id = $1 returning 1', [SAND]);
ok('the owner deletes a campaign', r.rows.length === 1);
r = await as('thomas', 'select campaign_id from characters where id = $1', [KAEL]);
ok('its characters are kept, out of any campaign', r.rows[0] && r.rows[0].campaign_id === null);

console.log(failed ? `${failed} failure(s), ${passed} passed` : `All ${passed} database checks passed.`);
process.exit(failed ? 1 : 0);
