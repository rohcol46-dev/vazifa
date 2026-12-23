// A plain page for each scholarship. When someone shares a link, WhatsApp and search engines see the scholarship itself, and the page can be read without JavaScript.
import { labelTree, toMarkup } from '../public/lib/label.js';
import { evaluate, STATES, LEVELS } from '../public/lib/match.js';
import { dateText } from '../public/lib/words.js';
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cut = (t, max) => t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '')}…`;
const CSP = "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'";

function shell({ title, about, path, picture, url }, body) {
  const full = p => esc(`${url}/${p}`);
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Vazifa</title><meta name="description" content="${esc(about)}"><meta name="theme-color" content="#ffc21a">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Vazifa">
${url ? `<link rel="canonical" href="${full(path)}"><meta property="og:url" content="${full(path)}"><meta property="og:image" content="${full(picture)}"><meta name="twitter:card" content="summary_large_image">\n` : ''}<link rel="icon" href="../icons/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="../styles.css"></head>
<body data-flood="marigold"><header class="top"><a class="brand" href="../"><img src="../icons/icon.svg" alt="" width="40" height="40"><span>Vazifa</span></a><a class="about" href="../#about">About</a></header>
<main id="view">${body}</main></body></html>
`;
}
const list = items => `<ul class="dots">${items.map(t => `<li>${t}</li>`).join('')}</ul>`, box = (title, ...inner) => `<section class="panel stack"><h2>${esc(title)}</h2>${inner.join('')}</section>`;
const go = (text, href, kind = '') => `<a class="btn ${kind}" href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}><span>${esc(text)}</span></a>`;

function when(s, today) {
  if (!s.deadline) return s.stateRun ? 'Each state sets its own last date' : s.dateNote;
  if (s.deadline < today) return `Closed on ${dateText(s.deadline)}. Many scholarships open again every year.`;
  return s.opens > today ? `Open from ${dateText(s.opens)} to ${dateText(s.deadline)}` : `Last date ${dateText(s.deadline)}`;
}
const stateDate = (e, today) => e.soon ? 'not open yet' : !e.deadline ? e.dateNote : e.deadline < today ? `closed on ${dateText(e.deadline)}` : `last date ${dateText(e.deadline)}`;
function page(s, { url, has, today }) {
  const rules = evaluate(s, { flags: null }, null).checks, date = when(s, today), picture = has(`share/${s.id}.png`) ? `share/${s.id}.png` : 'og.png', about = cut([s.amountText, date].join('. ').replace(/\.?$/, '.') + ' See if it fits you, free and without an account.', 200);
  const rows = Object.entries(s.byState || {}).sort(([a], [b]) => STATES.indexOf(a) - STATES.indexOf(b)).flatMap(([state, es]) => es.map(e => `<li><strong>${esc(state)}${e.for || e.levels ? ` (${esc([...(e.for || []), ...(e.levels || []).map(l => LEVELS[l])].join(', '))})` : ''}</strong>: ${esc(stateDate(e, today))}</li>`));
  return shell({ title: s.name, about, path: `s/${s.id}.html`, picture, url },
    `<div class="deck"><div class="boxtop"><div class="art">${toMarkup(labelTree(s))}</div></div><div class="panel stack"><div><h1 class="plain-title">${esc(s.name)}</h1><p class="soft">${esc(s.provider)}</p></div><p class="pay">${esc(s.amountText)}</p><p><strong>${esc(date)}</strong></p><div class="acts">${go('See if it fits you', `../#s/${s.id}`, 'main')}${go('Open the official page', s.url)}</div></div></div>
<div class="more">${rules.length ? box('Who can apply', list(rules.map(c => `<strong>${esc(c.label)}</strong><br>${esc(c.detail)}`))) : ''}${box('Papers to keep ready', list(s.docs.map(esc)), '<p class="soft">The official page has the final list.</p>')}${s.notes.length || s.guideline ? box('Check these yourself', list(s.notes.map(esc)), s.guideline ? `<p><a href="${esc(s.guideline)}" target="_blank" rel="noopener noreferrer">Read the official rules</a></p>` : '') : ''}${rows.length ? box('Last dates by state', `<p>If your state is not here, ask your school or college office.</p><ul class="dots">${rows.join('')}</ul>`) : ''}</div>
<p class="small">Checked on ${dateText(s.checked)}. Dates and rules can change, so trust the official page. Vazifa is free and is not connected with the provider. <a href="./">See every scholarship</a></p>`);
}
function index(all, { url, today }) {
  const order = all.toSorted((a, b) => (a.deadline || '9') < (b.deadline || '9') ? -1 : 1);
  return shell({ title: `${all.length} scholarships in India, with their last dates`, about: 'Every scholarship in Vazifa on one page: what it pays, who can apply and the last date. Free, with no account.', path: 's/', picture: 'og.png', url },
    `<div class="stack head"><h1>Every scholarship</h1><p class="lead">Answer a few questions and Vazifa shows which of these ${all.length} fit you, and why.</p></div><div class="row">${go('Find the ones that fit you', '../', 'main')}</div>
<div class="tiles">${order.map((s, i) => `<a class="tile" href="${s.id}.html"><div class="art">${toMarkup(labelTree(s, i))}</div><span class="cap"><strong>${esc(s.name)}</strong><span class="soft">${esc(when(s, today))}</span></span></a>`).join('')}</div>`);
}
const map = (all, { url, updated }) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 's/', ...all.map(s => `s/${s.id}.html`)].map(p => `<url><loc>${esc(`${url}/${p}`)}</loc><lastmod>${esc(updated)}</lastmod></url>`).join('\n')}\n</urlset>\n`;

// Gives back [file, text] pairs. The addresses in the previews need the full address of the site, so without one they are left out.
export function pages(data, { url, has, today }) {
  const o = { url, has, today, updated: data.updated }, all = data.scholarships;
  return [...all.map(s => [`s/${s.id}.html`, page(s, o)]), ['s/index.html', index(all, o)], ...(url ? [['sitemap.xml', map(all, o)]] : [])];
}
