// ---- local AI (ROADMAP §1.3 bis, lot AI-1): one shared connector to LM Studio or Ollama on this computer.
// Used by the campaign journal, GM Studio (64-gm-studio.js) and, when connected, first by the map generator.
// Campaign material goes only to a loopback server the GM picked (127.0.0.1 / localhost / ::1): never to the
// cloud without the GM asking. The API token stays in memory for this page only (never saved or backed up).
// Settings (address, model names, mode) are kept in luparis-local-ai; usage figures in luparis-ai-usage.
const LAI_KEY = 'luparis-local-ai',
  LAI_USE = 'luparis-ai-usage',
  LAI_PROVIDERS = {
    ollama: { n: 'Ollama', url: 'http://127.0.0.1:11434', list: ['/api/tags'] },
    lmstudio: { n: 'LM Studio', url: 'http://127.0.0.1:1234', list: ['/api/v0/models', '/v1/models'] },
  },
  // économique / standard / approfondi: answer length, context excerpts and temperature
  LAI_MODES = {
    eco: { max: 700, ctx: 3, temp: 0.4 },
    std: { max: 1400, ctx: 6, temp: 0.6 },
    deep: { max: 2600, ctx: 10, temp: 0.7 },
  },
  LAI_TASKS = ['analysis', 'creative', 'embed'];
const LAI = { token: '', conn: null, chat: [], embed: [], meta: {} };

function laiCfg() {
  let c = lsGet(LAI_KEY, null);
  if (!c || typeof c !== 'object') {
    // first use: take over the journal's settings (provider, address, model)
    const j = lsGet('luparis-journal-ai', {}) || {},
      p = j.provider === 'lmstudio' ? 'lmstudio' : 'ollama';
    c = {
      provider: p,
      url: { ollama: j.ollama?.url || '', lmstudio: j.lmstudio?.url || '' },
      models: { analysis: j[p]?.model || '', creative: '', embed: '' },
      mode: 'std',
    };
  }
  c.provider = c.provider === 'lmstudio' ? 'lmstudio' : 'ollama';
  c.url = c.url && typeof c.url === 'object' ? c.url : {};
  c.models = c.models && typeof c.models === 'object' ? c.models : {};
  c.mode = LAI_MODES[c.mode] ? c.mode : 'std';
  c.temp = isFinite(c.temp) ? Math.min(1.5, Math.max(0, +c.temp)) : null;
  return c;
}
function laiSave(patch) {
  const c = { ...laiCfg(), ...patch };
  lsSet(LAI_KEY, c);
  return c;
}
const laiMode = () => LAI_MODES[laiCfg().mode];

// the browser sends campaign material only to a loopback server explicitly selected by the GM
function laiEndpoint(raw) {
  try {
    const url = new URL(String(raw).trim());
    if (
      /^https?:$/.test(url.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
      /^\/(v1\/?)?$/.test(url.pathname) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    )
      return url.origin;
  } catch {}
  throw new Error(
    L2(
      'Enter a loopback address such as http://127.0.0.1:1234.',
      'Indique une adresse locale comme http://127.0.0.1:1234.',
    ),
  );
}

async function laiRequest(route, body, signal, conn = LAI.conn) {
  if (!conn) throw new Error(L2('Connect the local AI first.', 'Connecte d’abord l’IA locale.'));
  const headers = { ...(body ? { 'Content-Type': 'application/json' } : {}) };
  if (conn.token) headers.Authorization = `Bearer ${conn.token}`;
  let response;
  try {
    response = await fetch(conn.url + route, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      headers,
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      targetAddressSpace: 'loopback',
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      L2(
        'Cannot reach the local server. Check the address, CORS and your browser’s local network permission.',
        'Serveur local inaccessible. Vérifie l’adresse, les réglages CORS et l’autorisation d’accès au réseau local du navigateur.',
      ),
    );
  }
  if (!response.ok) {
    let detail = '';
    try {
      const j = await response.clone().json();
      detail = String(j?.error?.message || j?.error || '').slice(0, 200);
    } catch {}
    if (response.status === 401 || response.status === 403)
      throw new Error(
        L2(
          'Access denied. Check the server’s CORS settings or API token.',
          'Accès refusé. Vérifie le réglage CORS du serveur ou le jeton API.',
        ),
      );
    const e = new Error(
      L2(
        `Local server returned HTTP ${response.status}. Check that the model can run.`,
        `Le serveur local a renvoyé HTTP ${response.status}. Vérifie que le modèle peut démarrer.`,
      ) + (detail ? ' (' + detail + ')' : ''),
    );
    e.status = response.status;
    throw e;
  }
  return response;
}

// chat models and embedding models are told apart: LM Studio says so (type), otherwise by name
const laiIsEmbed = (id, type) =>
  type === 'embeddings' || /(^|[-_/.])(embed|embedding|bge|e5|gte|minilm)([-_/.:]|$)|nomic-embed/i.test(id);

async function laiDiscover(provider, rawUrl, token, signal) {
  const url = laiEndpoint(rawUrl),
    conn = { provider, url, token: provider === 'lmstudio' ? String(token || '').trim() : '' };
  LAI.token = conn.token;
  let rows = null,
    lastErr = null;
  for (const route of LAI_PROVIDERS[provider].list) {
    try {
      const r = await laiRequest(route, null, AbortSignal.any([signal, AbortSignal.timeout(15000)]), conn);
      const data = await r.json();
      if (provider === 'ollama')
        rows = (data.models || [])
          .filter(m => !m?.remote_host)
          .map(m => ({ id: m?.name || m?.model, type: '', loaded: true }));
      else
        rows = (data.data || []).map(m => ({
          id: m?.id,
          type: m?.type || '',
          loaded: m?.state ? m.state === 'loaded' : true,
          ctx: m?.max_context_length || m?.loaded_context_length || 0,
        }));
      break;
    } catch (e) {
      if (signal?.aborted) throw e;
      lastErr = e;
    }
  }
  if (!rows) throw lastErr;
  rows = rows.filter(
    m =>
      typeof m.id === 'string' &&
      m.id.length <= 300 &&
      (provider !== 'ollama' || !/[:/-]cloud(?:[:/-]|$)/i.test(m.id)) &&
      // LM Studio lists vision models as vlm: they chat too
      (!m.type || ['llm', 'vlm', 'embeddings'].includes(m.type)),
  );
  LAI.conn = conn;
  LAI.meta = Object.fromEntries(rows.map(m => [m.id, m]));
  LAI.chat = [...new Set(rows.filter(m => !laiIsEmbed(m.id, m.type)).map(m => m.id))];
  LAI.embed = [...new Set(rows.filter(m => laiIsEmbed(m.id, m.type)).map(m => m.id))];
  const c = laiCfg();
  c.provider = provider;
  c.url[provider] = url;
  // keep the chosen models when they still exist, otherwise pick sensible defaults
  const pick = (task, list, prefs) =>
    list.includes(c.models[task])
      ? c.models[task]
      : prefs.map(re => list.find(id => re.test(id))).find(Boolean) || list[0] || '';
  c.models.analysis = pick('analysis', LAI.chat, [/qwen/i, /mistral/i, /llama/i]);
  c.models.creative = pick('creative', LAI.chat, [/gemma/i, /mistral/i, /qwen/i]);
  c.models.embed = pick('embed', LAI.embed, [/bge-m3/i, /nomic/i]);
  laiSave(c);
  return { chat: LAI.chat, embed: LAI.embed };
}
// reconnect quietly to the server chosen last time (no token: LM Studio with authentication needs the AI tab)
let laiTried = 0;
async function laiEnsure(task = 'analysis') {
  if (laiReady(task)) return true;
  const c = laiCfg(),
    url = c.url[c.provider];
  if (!url || Date.now() - laiTried < 20000) return false;
  laiTried = Date.now();
  try {
    await laiDiscover(c.provider, url, LAI.token, AbortSignal.timeout(5000));
  } catch {
    LAI.conn = null;
  }
  return laiReady(task);
}
function laiModel(task = 'analysis') {
  const m = laiCfg().models[task],
    list = task === 'embed' ? LAI.embed : LAI.chat;
  return list.includes(m) ? m : list[0] || '';
}
const laiReady = (task = 'analysis') => !!LAI.conn && !!laiModel(task);

// usage: the last 300 calls (task, model, time, tokens) for the usage table (AI-6); no content is kept
function laiLog(rec) {
  const all = laiUsage();
  all.push({ ...rec, at: Date.now() });
  lsSet(LAI_USE, all.slice(-300));
}
function laiUsage() {
  const u = lsGet(LAI_USE, []);
  return Array.isArray(u) ? u.filter(x => x && typeof x === 'object') : [];
}
const laiTokens = text => Math.ceil(String(text || '').length / 3.6);

// one chat call. live(text) receives the answer as it streams. Reasoning models (Qwen 3…) may "think"
// first in a separate field: that part is never shown as the answer, and an answer made only of
// thinking is reported as such (the cause of empty answers when max_tokens is too small).
async function laiChat({
  task = 'analysis',
  model,
  system,
  prompt,
  messages,
  live,
  signal,
  maxTokens,
  temperature,
  timeout = 300000,
}) {
  model = model || laiModel(task);
  if (!LAI.conn || !model)
    throw new Error(
      L2('Connect the local AI and choose a model first.', 'Connecte d’abord l’IA locale et choisis un modèle.'),
    );
  const mode = laiMode(),
    c = laiCfg(),
    msgs = messages || [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }],
    t0 = performance.now(),
    max = maxTokens || mode.max,
    temp = temperature ?? c.temp ?? (task === 'creative' ? mode.temp + 0.2 : mode.temp - 0.1);
  const response = await laiRequest(
    '/v1/chat/completions',
    {
      model,
      stream: !!live,
      max_tokens: max,
      temperature: Math.max(0, Math.min(1.5, temp)),
      ...(live ? { stream_options: { include_usage: true } } : {}),
      messages: msgs,
    },
    AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(timeout)]),
  );
  let answer = '',
    thinking = '',
    usage = null,
    finished = false,
    reason = '';
  const promptText = msgs.map(m => m.content).join('\n');
  if (!live || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
    const j = await response.json(),
      ch = j.choices?.[0];
    answer = typeof ch?.message?.content === 'string' ? ch.message.content : '';
    thinking = ch?.message?.reasoning_content || ch?.message?.reasoning || '';
    reason = ch?.finish_reason || '';
    usage = j.usage || null;
    finished = true;
    if (live && answer) live(answer);
  } else {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    const consume = event => {
      const data = event
        .split(/\r?\n/)
        .filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).trim())
        .join('\n');
      if (!data) return;
      if (data === '[DONE]') {
        finished = true;
        return;
      }
      const r = JSON.parse(data);
      if (r.error) throw new Error(L2('The model interrupted its response.', 'Le modèle a interrompu sa réponse.'));
      if (r.usage) usage = r.usage;
      const ch = r.choices?.[0],
        d = ch?.delta || {};
      if (typeof d.content === 'string' && d.content) {
        answer = (answer + d.content).slice(0, 40000);
        if (!signal?.aborted) live(answer);
      }
      const th = d.reasoning_content || d.reasoning;
      if (typeof th === 'string') thinking = (thinking + th).slice(-4000);
      if (ch?.finish_reason) reason = ch.finish_reason;
    };
    try {
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) {
          if (buffer.trim()) consume(buffer);
          finished = true;
          break;
        }
        const events = (buffer + value).split(/\r?\n\r?\n/);
        buffer = events.pop();
        for (const event of events) consume(event);
        if (buffer.length > 200000) throw new SyntaxError('Oversized stream event');
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    if (!reason && !answer)
      throw new Error(
        L2(
          'The response ended early. The partial draft is still available.',
          'La réponse s’est interrompue. Le brouillon partiel reste disponible.',
        ),
      );
  }
  const ms = Math.round(performance.now() - t0),
    pt = usage?.prompt_tokens || laiTokens(promptText),
    ct = usage?.completion_tokens || laiTokens(answer + thinking);
  laiLog({ task, model, ms, pt, ct, est: !usage, ok: !!answer.trim() });
  // some models wrap their visible answer after a <think>…</think> block
  answer = answer.replace(/^\s*<think>[\s\S]*?<\/think>\s*/i, '');
  if (!answer.trim()) {
    if (thinking || reason === 'length')
      throw new Error(
        L2(
          'The model used all its tokens thinking and gave no answer. Raise the answer length (Deep mode) or turn reasoning off for this model in LM Studio.',
          'Le modèle a utilisé tous ses tokens à réfléchir sans répondre. Passe en mode Approfondi ou désactive le raisonnement de ce modèle dans LM Studio.',
        ),
      );
    throw new Error(L2('The model returned an empty answer.', 'Le modèle a renvoyé une réponse vide.'));
  }
  return answer.trim().slice(0, 40000);
}

// JSON answers (proposals, extraction, map recipes): the first {...} or [...] block, parsed
function laiJSON(text) {
  const s = String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '');
  const i = s.search(/[[{]/);
  if (i < 0) throw new SyntaxError('no JSON');
  const open = s[i],
    close = open === '{' ? '}' : ']';
  let depth = 0,
    inStr = false,
    esc2 = false;
  for (let k = i; k < s.length; k++) {
    const ch = s[k];
    if (inStr) {
      if (esc2) esc2 = false;
      else if (ch === '\\') esc2 = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close && --depth === 0) return JSON.parse(s.slice(i, k + 1));
  }
  throw new SyntaxError('unterminated JSON');
}

// embeddings (memory, AI-3): batches of texts → vectors (normalized)
async function laiEmbed(texts, signal) {
  const model = laiModel('embed');
  if (!LAI.conn || !model)
    throw new Error(
      L2(
        'Choose an embedding model (e.g. nomic-embed-text) in the AI settings.',
        'Choisis un modèle d’embeddings (par exemple nomic-embed-text) dans les réglages IA.',
      ),
    );
  const t0 = performance.now(),
    r = await laiRequest(
      '/v1/embeddings',
      { model, input: texts },
      AbortSignal.any([signal || new AbortController().signal, AbortSignal.timeout(120000)]),
    ),
    j = await r.json(),
    out = (j.data || [])
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map(d => {
        const v = Float32Array.from(d.embedding || []);
        let n = 0;
        for (const x of v) n += x * x;
        n = Math.sqrt(n) || 1;
        for (let i = 0; i < v.length; i++) v[i] /= n;
        return v;
      });
  if (out.length !== texts.length || !out[0]?.length)
    throw new Error(L2('The embedding model gave no vectors.', 'Le modèle d’embeddings n’a renvoyé aucun vecteur.'));
  laiLog({
    task: 'embed',
    model,
    ms: Math.round(performance.now() - t0),
    pt: laiTokens(texts.join(' ')),
    ct: 0,
    ok: true,
  });
  return out;
}
