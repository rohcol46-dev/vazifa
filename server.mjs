import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { extensionZip } from './scripts/build.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), PUBLIC = path.join(ROOT, 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.txt': 'text/plain', '.png': 'image/png', '.woff2': 'font/woff2' };
const LOCAL = /^(127\.0\.0\.1|localhost)(:\d+)?$/, MAX = 64 * 1024;
const DEFAULT_AI = ['http://127.0.0.1:8001/v1', 'http://127.0.0.1:8000/v1', 'http://127.0.0.1:11434/v1'];

export function createApp({ aiBases = process.env.VAZIFA_AI_URL ? [process.env.VAZIFA_AI_URL.replace(/\/$/, '')] : DEFAULT_AI, aiKey = process.env.VAZIFA_AI_KEY, aiModel = process.env.VAZIFA_AI_MODEL } = {}) {
  const auth = aiKey ? { authorization: `Bearer ${aiKey}` } : {};
  async function findAI() {
    for (const base of aiBases) try {
      const r = await fetch(`${base}/models`, { headers: auth, signal: AbortSignal.timeout(2500) });
      const id = aiModel || (r.ok && (await r.json()).data?.[0]?.id);
      if (id) return { base, id };
    } catch { /* not running, try the next one */ }
    return null;
  }
  const send = (res, status, body, type = 'application/json') => { res.writeHead(status, { 'content-type': /^(text|application\/(json|manifest))/.test(type) ? `${type}; charset=utf-8` : type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const readBody = req => new Promise((ok, bad) => { let n = 0; const parts = []; req.on('data', c => { n += c.length; if (n <= MAX) parts.push(c); }); req.on('end', () => ok(n > MAX ? null : Buffer.concat(parts).toString('utf8'))); req.on('error', bad); });

  async function draft(req, res) {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON' });
    const text = await readBody(req); if (text === null) return send(res, 413, { error: 'Too long' });
    let messages; try { ({ messages } = JSON.parse(text)); } catch { return send(res, 400, { error: 'Bad JSON' }); }
    if (!Array.isArray(messages) || !messages.length || !messages.every(m => ['system', 'user'].includes(m?.role) && typeof m.content === 'string')) return send(res, 400, { error: 'Bad messages' });
    const ai = await findAI(); if (!ai) return send(res, 503, { error: 'No AI is running on this computer' });
    const stop = new AbortController(); res.on('close', () => stop.abort());
    const r = await fetch(`${ai.base}/chat/completions`, { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', ...auth },
      body: JSON.stringify({ model: ai.id, messages: messages.map(({ role, content }) => ({ role, content })), stream: true, temperature: 0.3, max_tokens: 1600, ...(LOCAL.test(new URL(ai.base).host) && { chat_template_kwargs: { enable_thinking: false } }) }) });
    if (!r.ok || !r.body) return send(res, 502, { error: `The AI answered with an error (${r.status}). It may be busy.` });
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    let buf = ''; const dec = new TextDecoder();
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true }); const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) { if (!l.startsWith('data:') || l.includes('[DONE]')) continue; try { const t = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content; if (t) res.write(t); } catch { /* partial or comment line */ } }
    }
    res.end();
  }

  async function file(res, urlPath) {
    let p; try { p = decodeURIComponent(urlPath); } catch { return send(res, 400, { error: 'Bad address' }); }
    if (p === '/') p = '/index.html';
    const ext = { '/ext/fields.js': 'fields.js', '/ext/fill.js': 'fill.js' }[p];
    const full = ext ? path.join(ROOT, 'extension', ext) : path.join(PUBLIC, p);
    if (p.includes('\0') || p.includes('\\') || (!ext && !full.startsWith(PUBLIC + path.sep))) return send(res, 404, { error: 'Not found' });
    try { send(res, 200, await readFile(full), TYPES[path.extname(full)] || 'application/octet-stream'); } catch { send(res, 404, { error: 'Not found' }); }
  }

  return http.createServer(async (req, res) => {
    res.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer');
    try {
      const origin = req.headers.origin;
      if (!LOCAL.test(req.headers.host || '') || (origin && origin !== `http://${req.headers.host}`)) return send(res, 403, { error: 'Only this computer can use Vazifa' });
      const url = req.url.split('?')[0];
      if (req.method === 'POST' && url === '/api/draft') return await draft(req, res);
      if (req.method !== 'GET') return send(res, 405, { error: 'Not allowed' });
      if (url === '/config.json') return send(res, 200, { ai: true, report: '' });
      if (url === '/vazifa-extension.zip') return send(res, 200, await extensionZip(ROOT), 'application/zip');
      if (url === '/api/ai') { const ai = await findAI(); return send(res, 200, ai ? { available: true, model: ai.id.split(/[\\/]/).pop().replace(/\.gguf$/i, ''), local: LOCAL.test(new URL(ai.base).host), host: new URL(ai.base).hostname } : { available: false }); }
      return await file(res, url);
    } catch (e) { if (res.headersSent) res.destroy(); else send(res, 502, { error: 'Something went wrong. Please try again.' }); if (e.name !== 'AbortError') console.error(e.message); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 4173, app = createApp();
  app.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Vazifa may already be running: http://127.0.0.1:${port}` : e.message); process.exit(1); });
  app.listen(port, '127.0.0.1', () => console.log(`Vazifa is ready: http://127.0.0.1:${port}`));
}
