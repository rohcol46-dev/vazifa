// Makes the files to publish: dist/site (the website), dist/extension, and a zip of each. Needs nothing but Node.
// SITE_URL is the address the site will have, REPORT_URL a page where people can report mistakes,
// EXTENSION_URL the form filler's page in a browser store. All three are optional.
import { readFile, writeFile, readdir, mkdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zip } from './zip.mjs';
import { pages } from './pages.mjs';
import { todayInIndia } from '../public/lib/match.js';
const HOME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = async dir => (await readdir(dir, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort();
const load = async dir => new Map(await Promise.all((await walk(dir)).map(async f => [f, await readFile(path.join(dir, f))])));
const attr = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const extensionZip = async (root = HOME) => zip([...await load(path.join(root, 'extension'))]);

export async function build({ root = HOME, out = path.join(HOME, 'dist'), siteUrl = '', reportUrl = '', extensionUrl = '' } = {}) {
  const site = await load(path.join(root, 'public')), ext = await load(path.join(root, 'extension')), url = siteUrl.replace(/\/+$/, ''), text = f => site.get(f).toString('utf8'), put = (f, t) => site.set(f, Buffer.from(t));
  for (const u of [url, reportUrl, extensionUrl]) if (u && !/^https:\/\/[^\s"<>]+$/.test(u)) throw new Error(`Use a full https:// address, not "${u}"`);
  put('index.html', text('index.html').replace('<!--site-->', url ? `<link rel="canonical" href="${attr(url)}/">\n<meta property="og:url" content="${attr(url)}/">\n<meta property="og:image" content="${attr(url)}/og.png">\n<meta name="twitter:card" content="summary_large_image">\n` : ''));
  put('privacy.html', text('privacy.html').replace('<!--report-->\n', reportUrl ? `<section class="panel stack"><h2>Questions</h2><p><a href="${attr(reportUrl)}" rel="noopener noreferrer">Ask or report a problem here</a>. That page is public, so leave out personal details.</p></section>\n` : ''));
  put('config.json', JSON.stringify({ ai: false, report: reportUrl, extension: extensionUrl, pages: true }) + '\n');
  put('index.html', text('index.html').replace('<!--list-->', ' You can also <a href="s/">read the whole list</a> without it.'));
  for (const [f, t] of pages(JSON.parse(text('data/scholarships.json')), { url, has: f => site.has(f), today: todayInIndia() })) put(f, t);
  // This page shows up at any address, so its links need the full path. Without an address the site is taken to be at the top of its own domain.
  put('404.html', text('404.html').replaceAll('href="./', `href="${attr(url ? new URL(url).pathname.replace(/\/*$/, '/') : '/')}`));
  for (const f of ['fields.js', 'fill.js']) site.set(`ext/${f}`, ext.get(f));
  site.set('vazifa-extension.zip', zip([...ext])); site.set('.nojekyll', Buffer.alloc(0));
  // Everything the app needs offline. Pictures for shops and link previews, the pages for sharing, and the extension download are left out.
  const skip = /^(sw\.js|404\.html|_headers|\.nojekyll|og\.png|sitemap\.xml|vazifa-extension\.zip|(?:screenshots|share|s)\/.*|icons\/(?!icon\.svg|icon-192).*)$/, dated = /^(sw\.js|data\/scholarships\.json|sitemap\.xml|(?:share|s)\/.*)$/, files = ['./', ...[...site.keys()].filter(f => !skip.test(f) && f !== 'index.html')].sort();
  // New dates reach people quietly through the list file and the pages made from it, so they do not count as a new version of the app.
  const hash = createHash('sha256'); for (const f of [...site.keys()].sort()) if (!dated.test(f)) hash.update(f).update(site.get(f)); hash.update(site.get('sw.js')); const version = hash.digest('hex').slice(0, 12);
  put('sw.js', text('sw.js').replace(/VERSION = '[^']*'/, `VERSION = '${version}'`).replace(/FILES = \[[^\]]*\]/, `FILES = ${JSON.stringify(files)}`));
  await rm(path.join(out, 'site'), { recursive: true, force: true }); await rm(path.join(out, 'extension'), { recursive: true, force: true });
  for (const [dir, set] of [['site', site], ['extension', ext]]) for (const [f, data] of set) { const to = path.join(out, dir, f); await mkdir(path.dirname(to), { recursive: true }); await writeFile(to, data); }
  await writeFile(path.join(out, 'vazifa-site.zip'), zip([...site])); await writeFile(path.join(out, 'vazifa-extension.zip'), zip([...ext]));
  return { version, files: site.size, bytes: [...site.values()].reduce((a, b) => a + b.length, 0) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await build({ siteUrl: process.env.SITE_URL || '', reportUrl: process.env.REPORT_URL || '', extensionUrl: process.env.EXTENSION_URL || '' });
  console.log(`Built version ${r.version}: ${r.files} files, ${Math.round(r.bytes / 1024)} KB.\nWebsite:   dist/site       (zipped: dist/vazifa-site.zip)\nExtension: dist/extension  (zipped: dist/vazifa-extension.zip)`);
}
