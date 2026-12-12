import { monsterStat, validateRules, newerVersion } from './engine.mjs';

const ORIGIN = 'https://luparis.fr';
export const SITE = Object.freeze({
  rules: ORIGIN + '/foundry/luparis-playtest/rules.json',
  catalogue: ORIGIN + '/srd-monsters.json',
  bestiary: ORIGIN + '/srd-luparis.json',
});
export const MONSTERS = Object.freeze(['s-goblin', 's-hobgoblin']);
const MAX = 8 * 1024 * 1024;

export async function remoteJson(url, fetcher = fetch) {
  if (!Object.values(SITE).includes(url)) throw new Error('Unexpected feed URL');
  const response = await fetcher(url, {
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-cache',
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json'))
    throw new Error('Feed unavailable');
  if (+(response.headers.get('content-length') || 0) > MAX) throw new Error('Feed too large');
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Missing feed');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0,
    body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX) throw new Error('Feed too large');
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export function supportedMonsters(catalogue, detail) {
  if (
    !Array.isArray(catalogue) ||
    catalogue.length > 1000 ||
    !detail ||
    typeof detail !== 'object' ||
    Array.isArray(detail)
  )
    throw new Error('Invalid bestiary');
  const profiles = Object.create(null);
  const seen = new Set();
  for (const row of catalogue) {
    const id = row?.id;
    // Only the published SRD entries, never local/user-authored monsters.
    if (row?.src !== 'srd' || typeof id !== 'string' || !/^s-[a-z0-9][a-z0-9-]{0,78}$/.test(id)) continue;
    if (seen.has(id)) throw new Error('Duplicate public monster ID');
    seen.add(id);
    if (!Object.hasOwn(detail, id)) continue;
    const source = detail[id];
    // Choose the first usable attack. Special actions remain manual in this version.
    if (!Array.isArray(source?.atk)) continue;
    for (const attack of source.atk.slice(0, 32)) {
      try {
        profiles[id] = monsterStat(row, { ...source, atk: [attack] });
        break;
      } catch {
        // A profile beyond the limits of the playtest must not break the rest of the catalogue.
      }
    }
  }
  if (MONSTERS.some(id => !Object.hasOwn(profiles, id))) throw new Error('Incomplete public bestiary');
  return Object.fromEntries(Object.entries(profiles).sort(([a], [b]) => a.localeCompare(b, 'en')));
}

export function bestiarySnapshot(bundled, cached, remote) {
  // A partial remote update or the old two-entry cache must not hide bundled monsters.
  return { ...bundled, ...cached, ...remote };
}

export async function checkFeeds(current, fetcher = fetch) {
  const [rules, monsters] = await Promise.allSettled([
    remoteJson(SITE.rules, fetcher).then(validateRules),
    Promise.all([remoteJson(SITE.catalogue, fetcher), remoteJson(SITE.bestiary, fetcher)]).then(([catalogue, detail]) =>
      supportedMonsters(catalogue, detail),
    ),
  ]);
  return {
    rules: rules.status === 'fulfilled' && newerVersion(rules.value.version, current.version) ? rules.value : null,
    monsters: monsters.status === 'fulfilled' ? monsters.value : null,
    rulesReachable: rules.status === 'fulfilled',
  };
}
