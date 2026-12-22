import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.mjs';

let ai, app, base, seen;
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const raw = (port, path, headers = {}, method = 'GET', body) => new Promise((res, rej) => {
  const q = http.request({ host: '127.0.0.1', port, path, method, headers }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res({ status: r.statusCode, headers: r.headers, body: d })); });
  q.on('error', rej); if (body) q.write(body); q.end();
});
before(async () => {
  ai = http.createServer((q, r) => {
    if (q.url === '/v1/models') return r.end(JSON.stringify({ data: [{ id: 'C:\\models\\tiny-model.gguf' }] }));
    let d = ''; q.on('data', c => d += c); q.on('end', () => {
      seen = JSON.parse(d); r.writeHead(200, { 'content-type': 'text/event-stream' });
      for (const t of ['Hello ', 'world']) r.write(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\n`);
      r.end('data: [DONE]\n\n');
    });
  });
  const aiPort = await listen(ai);
  app = createApp({ aiBases: ['http://127.0.0.1:1/v1', `http://127.0.0.1:${aiPort}/v1`] });
  base = await listen(app);
});
after(() => { ai.close(); app.close(); });
const json = { 'content-type': 'application/json' };
const messages = [{ role: 'user', content: 'hi' }];

test('serves the app and the scholarships with safe headers', async () => {
  const h = await raw(base, '/'); assert.equal(h.status, 200); assert.match(h.headers['content-security-policy'], /default-src 'self'/);
  const s = await raw(base, '/data/scholarships.json'); assert.ok(JSON.parse(s.body).scholarships.length >= 25);
  assert.equal((await raw(base, '/fonts/vazifa-label.woff2')).headers['content-type'], 'font/woff2'); assert.equal((await raw(base, '/icons/icon-192.png')).headers['content-type'], 'image/png');
});
test('tells the page that this copy can use the AI on this computer', async () => assert.equal(JSON.parse((await raw(base, '/config.json')).body).ai, true));
test('finds a working local AI, skips dead ones, and shows a short model name', async () => {
  const s = JSON.parse((await raw(base, '/api/ai')).body);
  assert.equal(s.available, true); assert.equal(s.model, 'tiny-model'); assert.equal(s.local, true);
});
test('streams a draft as plain text', async () => {
  const r = await raw(base, '/api/draft', json, 'POST', JSON.stringify({ messages }));
  assert.equal(r.status, 200); assert.equal(r.body, 'Hello world'); assert.deepEqual(seen.messages, messages); assert.equal(seen.stream, true);
});
test('says so clearly when no AI is running', async () => {
  const a = createApp({ aiBases: ['http://127.0.0.1:1/v1'] }); const p = await listen(a);
  assert.equal(JSON.parse((await raw(p, '/api/ai')).body).available, false);
  assert.equal((await raw(p, '/api/draft', json, 'POST', JSON.stringify({ messages }))).status, 503); a.close();
});
test('refuses other websites, odd hosts, bad input and files outside the app', async () => {
  assert.equal((await raw(base, '/data/scholarships.json', { host: 'evil.example' })).status, 403);
  assert.equal((await raw(base, '/api/draft', { ...json, origin: 'https://evil.example' }, 'POST', '{}')).status, 403);
  assert.equal((await raw(base, '/api/draft', { 'content-type': 'text/plain' }, 'POST', '{}')).status, 415);
  assert.equal((await raw(base, '/api/draft', json, 'POST', '{bad')).status, 400);
  assert.equal((await raw(base, '/api/draft', json, 'POST', JSON.stringify({ messages: 'x' }))).status, 400);
  assert.equal((await raw(base, '/api/draft', json, 'POST', 'x'.repeat(200000))).status, 413);
  for (const p of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/server.mjs', '/..%5cserver.mjs', '/%']) assert.ok([400, 404].includes((await raw(base, p)).status), p);
});
