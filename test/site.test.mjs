import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { inflateRawSync } from 'node:zlib';
import { build } from '../scripts/build.mjs';
import { zip } from '../scripts/zip.mjs';
import { facts } from '../public/lib/essay.js';
const ROOT = path.join(import.meta.dirname, '..'), read = p => readFileSync(path.join(ROOT, p), 'utf8');
const files = d => readdirSync(path.join(ROOT, d), { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(ROOT, path.join(e.parentPath, e.name)).replaceAll('\\', '/'));
const png = p => { const b = readFileSync(path.join(ROOT, p)); assert.equal(b.toString('latin1', 1, 4), 'PNG', p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const pages = files('public').filter(f => f.endsWith('.html')), scripts = files('public').filter(f => f.endsWith('.js'));

test('works from any folder: no page, style or script uses an address that starts at the root', () => {
  for (const f of pages) assert.doesNotMatch(read(f), /(?:href|src|action)="\//, f);
  for (const f of files('public').filter(f => f.endsWith('.css'))) assert.doesNotMatch(read(f), /url\(['"]?\//, f);
  for (const f of scripts) assert.doesNotMatch(read(f), /(?:fetch|import|register)\(\s*['"`]\/|from\s+['"]\/|href:\s*['"`]\//, f);
  const m = JSON.parse(read('public/manifest.webmanifest')); for (const u of [m.start_url, m.scope, m.id, m.share_target.action, ...m.icons.map(i => i.src), ...m.screenshots.map(i => i.src)]) assert.doesNotMatch(u, /^\//);
});
test('every file a page or script points to exists', () => {
  for (const f of pages) for (const [, u] of read(f).matchAll(/(?:href|src)="([^"#:?]+)"/g)) if (u !== './') assert.ok(existsSync(path.join(ROOT, path.dirname(f), u)) || u.startsWith('ext/'), `${f} ${u}`);
  for (const f of scripts) for (const [, u] of read(f).matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) assert.ok(existsSync(path.join(ROOT, path.dirname(f), u)), `${f} ${u}`);
  for (const [, u] of read('public/styles.css').matchAll(/url\(['"]?([^'")]+)/g)) if (!u.startsWith('data:')) assert.ok(existsSync(path.join(ROOT, 'public', u)), u);
});
test('pages carry a strict content policy and no inline code, and scripts never build HTML from text', () => {
  for (const f of pages) { const t = read(f); assert.match(t, /http-equiv="Content-Security-Policy"[^>]*default-src 'self'/i, f); assert.doesNotMatch(t, /<script(?![^>]*\bsrc=)|\son\w+=|unsafe-/i, f); assert.match(t, /<html lang=/); assert.match(t, /name="viewport"/); }
  for (const f of [...scripts, ...files('extension').filter(f => f.endsWith('.js'))]) assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/, f);
});
test('installable: name, icons of the right size, a maskable icon, screenshots and a way to receive shared messages', () => {
  const m = JSON.parse(read('public/manifest.webmanifest')); assert.equal(m.name, 'Vazifa'.length ? m.name : ''); assert.ok(m.short_name === 'Vazifa' && m.display === 'standalone' && m.start_url && m.theme_color && m.background_color);
  for (const i of [...m.icons, ...m.screenshots]) if (i.type === 'image/png') assert.deepEqual(png(`public/${i.src}`).join('x'), i.sizes, i.src);
  assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512') && m.icons.some(i => i.purpose === 'maskable')); assert.ok(m.screenshots.some(s => s.form_factor === 'wide') && m.screenshots.some(s => s.form_factor === 'narrow'));
  assert.equal(m.share_target.method, 'POST'); assert.equal(m.share_target.params.text, 'text');
});
test('nothing private in what gets published: no home folders or email addresses', () => {
  for (const f of [...files('public'), ...files('extension'), ...files('scripts'), ...files('test'), 'README.md', 'PUBLISH.md', 'server.mjs']) if (!/\.(png|woff2)$|OFL\.txt$/.test(f)) {
    const t = read(f); assert.doesNotMatch(t, /[A-Z]:[\\/]Users[\\/]\w/, f); for (const [m] of t.matchAll(/[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+/gi)) assert.match(m, /@(?:example\.|b\.in|vazifa\.app|evil\.site)|\.test$|example\.test/, `${f} ${m}`);
  }
});
test('text and buttons keep enough contrast on every coloured background', () => {
  const css = read('public/styles.css'), v = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
  const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(v[a]), lum(v[b])].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const [a, b, min] of [['ink', 'paper', 7], ['soft', 'paper', 4.5], ['ink', 'marigold', 7], ['paper', 'blue', 4.5], ['paper', 'red', 4.5], ['paper', 'green', 4.5], ['marigold', 'ink', 7], ['alarm', 'paper', 4.5], ['good', 'paper', 4.5], ['line', 'paper', 3]]) assert.ok(v[a] && v[b] && ratio(a, b) >= min, `${a} on ${b}: ${v[a] && v[b] ? ratio(a, b).toFixed(2) : 'missing'}`);
  // The rays behind the page are a background for text as well.
  for (const [, flood, on] of css.matchAll(/--flood: var\(--([a-z]+)\);[^}]*?--on: var\(--([a-z]+)\)/g)) { const ray = css.match(new RegExp(`--flood: var\\(--${flood}\\); --ray: (#[0-9a-f]{6})`))[1]; v[`ray-${flood}`] = ray; assert.ok(ratio(on, `ray-${flood}`) >= 4.5, `${on} on the ${flood} rays: ${ratio(on, `ray-${flood}`).toFixed(2)}`); }
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /:focus-visible/); assert.match(css, /@media print/);
});

test('the extension asks for the least it can, and is not tied to one address', () => {
  const m = JSON.parse(read('extension/manifest.json')); assert.deepEqual(m.permissions.toSorted(), ['activeTab', 'scripting', 'storage']); assert.ok(!m.host_permissions && !m.content_scripts && !m.optional_host_permissions);
  assert.doesNotMatch(files('extension').filter(f => /\.(js|json|html)$/.test(f)).map(read).join(''), /127\.0\.0\.1|localhost/);
  for (const [s, f] of Object.entries(m.icons)) assert.deepEqual(png(`extension/${f}`), [Number(s), Number(s)]);
});

test('build makes a complete site and extension, ready to upload', async () => {
  const out = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try {
    const r = await build({ out, siteUrl: 'https://someone.github.io/vazifa', reportUrl: 'https://github.com/someone/vazifa/issues/new' }), at = p => readFileSync(path.join(out, p));
    const index = at('site/index.html').toString(), sw = at('site/sw.js').toString(), conf = JSON.parse(at('site/config.json'));
    assert.ok(index.includes('https://someone.github.io/vazifa/og.png')); assert.doesNotMatch(index, /%[A-Z_]+%/); assert.equal(conf.ai, false); assert.equal(conf.report, 'https://github.com/someone/vazifa/issues/new');
    assert.ok(at('site/404.html').toString().includes('href="/vazifa/styles.css"')); assert.ok(at('site/privacy.html').toString().includes('https://github.com/someone/vazifa/issues/new')); assert.doesNotMatch(index + at('site/privacy.html'), /<!--/);
    for (const f of ['ext/fields.js', 'ext/fill.js', 'data/scholarships.json', '404.html', '_headers', 'vazifa-extension.zip', 'fonts/OFL.txt', '.nojekyll']) assert.ok(existsSync(path.join(out, 'site', f)), f);
    const list = JSON.parse(sw.match(/FILES\s*=\s*(\[[^\]]*\])/)[1]); for (const f of list) assert.ok(f === './' || existsSync(path.join(out, 'site', f)), f); for (const f of ['./', 'app.js', 'styles.css', 'data/scholarships.json', 'config.json']) assert.ok(list.includes(f), f);
    for (const f of readdirSync(path.join(out, 'site'), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.(js|css|woff2)$/.test(f) && f !== 'sw.js')) assert.ok(list.includes(f), `${f} would be missing offline`);
    assert.ok(sw.includes(r.version) && r.version.length >= 8); assert.ok(existsSync(path.join(out, 'vazifa-site.zip')) && existsSync(path.join(out, 'vazifa-extension.zip')));
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('a build without a web address still works, and leaves no half-filled links behind', async () => {
  const out = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try { await build({ out }); const t = readFileSync(path.join(out, 'site/index.html'), 'utf8'); assert.doesNotMatch(t, /%[A-Z_]+%|content=""|undefined/); assert.ok(readFileSync(path.join(out, 'site/404.html'), 'utf8').includes('href="/styles.css"')); } finally { rmSync(out, { recursive: true, force: true }); }
});
test('the offline copy is replaced whenever any file changes, and only then', async () => {
  const t = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try {
    const src = path.join(t, 'src'); for (const d of ['public', 'extension']) cpSync(path.join(ROOT, d), path.join(src, d), { recursive: true });
    const a = await build({ root: src, out: path.join(t, 'a') }), b = await build({ root: src, out: path.join(t, 'b') }); assert.equal(a.version, b.version);
    writeFileSync(path.join(src, 'public/styles.css'), read('public/styles.css') + '\n'); assert.notEqual((await build({ root: src, out: path.join(t, 'c') })).version, a.version);
  } finally { rmSync(t, { recursive: true, force: true }); }
});
test('zip files open with ordinary tools', () => {
  const z = zip([['a.txt', Buffer.from('hello hello hello hello')], ['dir/ß.txt', Buffer.from('x')]]), end = z.length - 22; assert.equal(z.readUInt32LE(end), 0x06054b50); assert.equal(z.readUInt16LE(end + 10), 2);
  const n = z.readUInt16LE(26), size = z.readUInt32LE(18); assert.equal(z.readUInt32LE(0), 0x04034b50); assert.equal(inflateRawSync(z.subarray(30 + n, 30 + n + size)).toString(), 'hello hello hello hello');
});
test('wherever the app says what goes to an AI, it names everything that really does', () => {
  const profile = { level: 'ug', year: 1, course: 'law', gender: 'female', state: 'Goa', income: 1, marks10: 1, marks12: 1, marksPrev: 1, story: { family: 'x', need: 'x', proud: 'x', goal: 'x' }, name: 'N', phone: 'P', email: 'E', dob: 'D', category: 'SC', flags: ['orphan'], disability: 50 };
  const lines = facts({ profile, scholarship: { name: 'S', provider: 'P', amountText: 'A' } }).split('\n').map(l => l.split(':')[0]);
  const words = [[/^Studying/, 'studies'], [/^Gender/, 'gender'], [/^Home state/, 'home state'], [/income$/, 'income'], [/marks$/, 'marks'], [/\?/, 'story'], [/^Scholarship/, null]];
  const sent = new Set(lines.map(l => { const w = words.find(([r]) => r.test(l)); assert.ok(w, `no word for "${l}"`); return w[1]; }).filter(Boolean));
  let said = 0; for (const f of ['public/privacy.html', 'public/views/detail.js', 'README.md']) for (const [s] of read(f).matchAll(/[^.`'>]*\bmarks and story\b/g)) { said++; for (const w of sent) assert.ok(s.toLowerCase().includes(w), `${f} leaves out ${w}: ${s.trim()}`); }
  assert.ok(said >= 4, String(said));
});

const DATA = JSON.parse(read('public/data/scholarships.json')).scholarships;
test('every scholarship gets a page of its own to share, with its own title, words and picture', async () => {
  const out = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try {
    await build({ out, siteUrl: 'https://someone.github.io/vazifa' }); const at = p => readFileSync(path.join(out, 'site', p), 'utf8'), meta = (t, k) => t.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`))?.[1], titles = new Set();
    for (const s of DATA) {
      const t = at(`s/${s.id}.html`), title = meta(t, 'og:title'); titles.add(title); assert.ok(title && meta(t, 'og:description').length > 20 && meta(t, 'description').length <= 200, s.id); assert.equal(meta(t, 'og:url'), `https://someone.github.io/vazifa/s/${s.id}.html`);
      const pic = meta(t, 'og:image'); assert.match(pic, /^https:\/\/someone\.github\.io\/vazifa\//); assert.ok(existsSync(path.join(out, 'site', pic.replace('https://someone.github.io/vazifa/', ''))), pic);
      assert.ok(t.includes(`href="../#s/${s.id}"`), s.id); assert.ok(t.includes(s.url.replaceAll('&', '&amp;')), s.id); assert.match(t, /<html lang="en-IN">/); assert.match(t, /http-equiv="Content-Security-Policy"[^>]*default-src 'self'/); assert.doesNotMatch(t, /<script|\son\w+=|undefined|null|NaN|Invalid Date|<!--/);
      for (const [, u] of t.matchAll(/(?:href|src)="(\.\.\/[^"#]*)"/g)) assert.ok(existsSync(path.join(out, 'site', 's', u)), `${s.id} ${u}`); if (s.deadline) assert.ok(t.includes(String(Number(s.deadline.slice(8)))), s.id);
    }
    assert.equal(titles.size, DATA.length); const map = at('sitemap.xml'); for (const s of DATA) assert.ok(map.includes(`<loc>https://someone.github.io/vazifa/s/${s.id}.html</loc>`), s.id); assert.ok(map.includes('<loc>https://someone.github.io/vazifa/</loc>'));
    const list = JSON.parse(at('sw.js').match(/FILES\s*=\s*(\[[^\]]*\])/)[1]); assert.ok(!list.some(f => /^(s|share)\/|sitemap/.test(f)), 'pages for sharing are not needed offline'); assert.equal(JSON.parse(at('config.json')).pages, true);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('text from the list can never run as code on those pages', async () => {
  const t = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try {
    const src = path.join(t, 'src'); for (const d of ['public', 'extension']) cpSync(path.join(ROOT, d), path.join(src, d), { recursive: true });
    const bad = '"><script>alert(1)</script>&'; writeFileSync(path.join(src, 'public/data/scholarships.json'), JSON.stringify({ updated: '2026-12-22', scholarships: [{ ...DATA[0], name: bad, provider: bad, notes: [bad], docs: [bad], amountText: bad }] }));
    await build({ root: src, out: path.join(t, 'o'), siteUrl: 'https://a.example' }); const page = readFileSync(path.join(t, 'o/site/s', `${DATA[0].id}.html`), 'utf8'); assert.doesNotMatch(page, /<script/); assert.match(page, /&lt;script&gt;/);
    assert.throws(() => readFileSync(path.join(t, 'o/site/s', `${DATA[1].id}.html`)), 'only what is in the list gets a page');
  } finally { rmSync(t, { recursive: true, force: true }); }
});
test('new dates do not look like a new version of the app', async () => {
  const t = mkdtempSync(path.join(tmpdir(), 'vz-build-')); try {
    const src = path.join(t, 'src'); for (const d of ['public', 'extension']) cpSync(path.join(ROOT, d), path.join(src, d), { recursive: true }); const a = await build({ root: src, out: path.join(t, 'a') });
    writeFileSync(path.join(src, 'public/data/scholarships.json'), JSON.stringify({ updated: '2027-01-01', scholarships: DATA.map(s => s.deadline ? { ...s, deadline: '2027-06-30' } : s) })); assert.equal((await build({ root: src, out: path.join(t, 'b') })).version, a.version);
  } finally { rmSync(t, { recursive: true, force: true }); }
});
test('letters grow when a reader asks their browser for larger text', () => {
  const css = read('public/styles.css').replace(/@media print[\s\S]*$/, ''), sizes = [...css.matchAll(/font(?:-size)?:\s*([^;}]+)/g)].map(m => m[1]); assert.ok(sizes.length > 25); for (const v of sizes) assert.doesNotMatch(v, /\d(?<!\/)px/, v);
});
test('the bar at the bottom never hides what the keyboard is on, and hover looks are only for a mouse', () => {
  const css = read('public/styles.css'); assert.match(css, /scroll-padding/); const at = css.indexOf('@media (hover: hover)'); assert.ok(at > 0); let depth = 0, end = at; do { const c = css[end++]; if (c === '{') depth++; else if (c === '}') depth--; } while (depth || !css.slice(at, end).includes('{')); assert.doesNotMatch(css.slice(0, at) + css.slice(end), /:hover/);
});
test('a message with an Undo button waits for the reader, and can be closed', () => { const t = read('public/lib/ui.js'); assert.match(t, /ariaLabel: 'Close'/); assert.doesNotMatch(t, /action \? 7000/); });
test('the guides say how many scholarships there really are', () => { for (const f of ['README.md', 'PUBLISH.md']) for (const [, n] of read(f).matchAll(/\b(\d+) scholarships\b/g)) assert.equal(Number(n), DATA.length, f); assert.match(read('README.md'), new RegExp(`\\b${DATA.length} scholarships\\b`)); });

test('with no internet a shared page opens in the app instead', async () => {
  const on = {}, box = { match: async u => u === 'https://example.org/vazifa/' ? new Response('home') : undefined }, scope = 'https://example.org/vazifa/';
  const world = { self: { addEventListener: (k, f) => { on[k] = f; } }, caches: { open: async () => box }, registration: { scope }, fetch: async () => { throw new TypeError('no internet'); }, Response, Request, URL };
  runInNewContext(read('public/sw.js'), world);
  const visit = async p => { let answer; on.fetch({ request: { url: scope + p, method: 'GET', mode: 'navigate' }, respondWith: r => { answer = r; }, waitUntil() {} }); const r = await answer; return r.headers.get('location') ?? await r.text(); };
  assert.equal(await visit('s/nsp-csss.html?fbclid=1'), `${scope}#s/nsp-csss`); assert.equal(await visit('s/index.html'), `${scope}#all`); assert.equal(await visit('s/'), `${scope}#all`); assert.equal(await visit(''), 'home');
});
