// A real PostgreSQL (PGlite, WebAssembly) with every migration and a small stand-in for Supabase, for
// lore.test.mjs and mcp.test.mjs. rls.test.mjs keeps its own older copy.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

export async function open() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  const MIG = new URL('../../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(MIG)
    .filter(f => f.endsWith('.sql'))
    .sort())
    await db.exec(readFileSync(new URL(f, MIG), 'utf8'));

  // act as someone; client = the OAuth application of an AI ('' = the site itself)
  const as = async (uid, sql, params = [], client = '') => {
    await db.exec('reset role');
    await db.query(
      "select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)",
      [uid || '', uid ? JSON.stringify({ sub: uid, ...(client ? { client_id: client } : {}) }) : ''],
    );
    await db.exec(`set role ${uid ? 'authenticated' : 'anon'}`);
    try {
      return { rows: (await db.query(sql, params)).rows, error: null, code: '' };
    } catch (e) {
      return { rows: [], error: e.message, code: e.code || '' };
    } finally {
      await db.exec('reset role');
    }
  };
  // call a function by its named arguments, as PostgREST does
  const rpc = async (uid, name, args = {}, client = '') => {
    const k = Object.keys(args),
      v = k.map(x => (args[x] && typeof args[x] === 'object' ? JSON.stringify(args[x]) : args[x])),
      r = await as(uid, `select public.${name}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) as r`, v, client);
    return { data: r.rows[0]?.r ?? null, error: r.error, code: r.code };
  };
  return { db, as, rpc };
}

export function counter() {
  const c = { failed: 0, passed: 0 };
  c.ok = (name, cond, extra = '') => {
    if (cond) c.passed++;
    else {
      c.failed++;
      console.log('FAIL', name, typeof extra === 'string' ? extra : JSON.stringify(extra));
    }
  };
  c.end = what => {
    console.log(c.failed ? `${c.failed} failure(s), ${c.passed} passed` : `All ${c.passed} ${what} checks passed.`);
    process.exit(c.failed ? 1 : 0);
  };
  return c;
}
