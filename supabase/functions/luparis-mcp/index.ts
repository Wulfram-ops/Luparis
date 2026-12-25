// The MCP server of Luparis as a Supabase Edge Function (WEB-027). NOT DEPLOYED: see docs/wiki-fondations.md §7.
// verify_jwt must be off for it (supabase/config is not in this repository on purpose): it answers the discovery
// request without a token, then checks every token itself. It uses the public key only, never the secret one.
import { handle } from './core.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('LUPARIS_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!;
const SITE = 'https://luparis.fr';
const rules = new Map<string, { at: number; text: string }>();

Deno.serve((req: Request) =>
  handle(req, {
    resource: `${URL_}/functions/v1/luparis-mcp`,
    issuer: `${URL_}/auth/v1`,
    origins: [],
    log: (m: string) => console.error(m),
    user: async (token: string) => {
      const r = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: KEY, authorization: `Bearer ${token}` } });
      return r.ok ? ((await r.json()).id ?? null) : (await r.body?.cancel(), null);
    },
    rpc: async (token: string, fn: string, args: unknown) => {
      const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: { apikey: KEY, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(args),
      });
      const body = await r.json().catch(() => null);
      // PostgREST answers a PTxyz error with the HTTP status xyz; the code may be left out of the body
      return r.ok
        ? { data: body, error: null }
        : { data: null, error: { code: body?.code || `PT${r.status}`, message: body?.message || '' } };
    },
    rules: async (lang: 'fr' | 'en') => {
      const c = rules.get(lang);
      if (c && Date.now() - c.at < 600_000) return c.text;
      const r = await fetch(`${SITE}/ai/rules.${lang}.md`);
      if (!r.ok) throw new Error(`rules ${r.status}`);
      const text = await r.text();
      rules.set(lang, { at: Date.now(), text });
      return text;
    },
  }),
);
