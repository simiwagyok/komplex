import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(DIR, 'public');

try {
  for (const l of fs.readFileSync(path.join(DIR, '.env'), 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const env = process.env;
const PORT = env.PORT || 3000;

const detectProvider = () => {
  if (env.PROVIDER) return env.PROVIDER.toLowerCase();
  if (env.GEMINI_API_KEY) return 'gemini';
  if (env.GROQ_API_KEY) return 'groq';
  if (env.OLLAMA_MODEL) return 'ollama';
  if (env.ANTHROPIC_API_KEY) return 'anthropic';
  return 'openai';
};
const PROVIDER = detectProvider();

const MODELS = {
  gemini: { quick: 'gemini-2.5-flash', default: 'gemini-2.5-flash', complex: 'gemini-2.5-flash' },
  groq: { quick: 'llama-3.1-8b-instant', default: 'llama-3.3-70b-versatile', complex: 'llama-3.3-70b-versatile' },
  ollama: { quick: env.OLLAMA_MODEL || 'llama3.1', default: env.OLLAMA_MODEL || 'llama3.1', complex: env.OLLAMA_MODEL || 'llama3.1' },
  openai: { quick: 'gpt-4o-mini', default: 'gpt-4o-mini', complex: 'gpt-4o-mini' },
  anthropic: { quick: 'claude-haiku-4-5-20251001', default: 'claude-haiku-4-5-20251001', complex: 'claude-sonnet-4-5-20250929' },
};

const MAXTOK = { quick: 800, default: 1800, complex: 8192 };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const json = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
};
const fail = (status, code, error) => Object.assign(new Error(error), { status, code });
const upstream = (status, msg) => fail(status === 429 ? 429 : 502, status === 429 ? 'rate_limited' : 'upstream_error', msg || 'Szolgáltatási hiba');

async function callOpenAICompat(provider, tier, prompt) {
  const model = MODELS[provider][tier];
  const baseUrl = provider === 'groq' ? 'https://api.groq.com/openai/v1' : env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const apiKey = provider === 'groq' ? env.GROQ_API_KEY : env.OPENAI_API_KEY;

  const body = {
    model,
    messages: [{ role: 'user', content: prompt }],
  };
  body.response_format = { type: 'json_object' };
  body.max_tokens = MAXTOK[tier];

  const r = await fetch(baseUrl + '/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + apiKey, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw upstream(r.status, d.error?.message);
  const text = d.choices?.[0]?.message?.content;
  const u = d.usage || {};
  return { text, usage: { in: u.prompt_tokens || 0, out: u.completion_tokens || 0, provider: `${provider} (${model})` } };
}

async function ai(req, res) {
  let body = '';
  for await (const c of req) body += c;
  let q = JSON.parse(body);
  try {
    const result = await callOpenAICompat(PROVIDER, q.tier || 'default', q.prompt);
    json(res, 200, result);
  } catch (e) {
    json(res, e.status || 502, { code: e.code || 'upstream_error', error: String(e.message || e) });
  }
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/ai') return ai(req, res);
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  let f = path.join(PUB, u === '/' ? 'index.html' : u);
  if (!f.startsWith(PUB)) return json(res, 403, { error: 'Tiltott' });
  fs.readFile(f, (e, b) => {
    if (e) return json(res, 404, { error: 'Nem található' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(b);
  });
}).listen(PORT, () => console.log(`Fut: http://localhost:${PORT}`));
