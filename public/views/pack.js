// A teacher packs a box for a class and pins the poster to the notice board. The students scan it and answer only what is left.
import { h, put, btn, go, copy, whatsapp, out, dateText } from '../lib/ui.js';
import { ctx, S, commit, today } from '../lib/ctx.js';
import * as store from '../lib/store.js';
import { LEVELS, COURSES, STATES, YEARS } from '../lib/match.js';
import { questionsFor } from '../lib/box.js';
import { pack, unpack, packed, title } from '../lib/pack.js';
import { qrTree } from '../lib/qr.js';
import { toDOM } from '../lib/label.js';
import { tray } from '../lib/tray.js';
import { firstOpen } from './start.js';
const ROWS = 8, TEAR = 8, b = {}; // What is chosen stays while Vazifa is open.

// The published address, also when somebody runs Vazifa on their own computer for a moment.
const site = () => document.querySelector('link[rel=canonical]')?.href || new URL('./', location.href).href;
const left = b => questionsFor(b).filter(q => q.key === 'flags' || b[q.key] === undefined).length;
const where = b => `${title(b)}${b.state ? ` in ${b.state}` : ''}`;

export function classBox(view) {
  const p = S().profile; b.level ??= p.level || 'class11'; b.state ??= p.state;
  const sheet = h('div', { className: 'poster-box' }), acts = h('div', { className: 'row no-print' }), extra = h('div', { className: 'two' });
  const choose = (k, text, opts, none) => h('label', {}, text, h('select', { onchange: e => { const v = e.target.value; if (v) b[k] = k === 'year' ? Number(v) : v; else delete b[k]; if (k === 'level') more(); draw(); } }, none && h('option', { value: '' }, none), opts.map(([v, t]) => h('option', { value: v, selected: b[k] === v }, t))));
  const more = () => { const higher = ['diploma', 'ug', 'pg', 'phd'].includes(b.level), years = YEARS[b.level]; if (!higher) delete b.course; if (!years || b.year > years) delete b.year; put(extra, higher ? choose('course', 'Course', Object.entries(COURSES).filter(([k]) => k !== 'trade'), 'Any course') : null, years ? choose('year', 'Year', Array.from({ length: years }, (_, i) => [i + 1, `Year ${i + 1}`]), 'Any year') : null); extra.hidden = !extra.children.length; };
  function draw() {
    const url = `${site()}#box/${pack(b)}`, list = packed(ctx.all, b, today()), text = `Scholarships for ${where(b)}. Answer ${left(b)} quick questions and see which ones fit you, and why. Free, with no account.`;
    put(acts, btn('Print the poster', () => print(), 'main'), btn('Copy the link', () => copy(url, 'Link copied')), out('Send on WhatsApp', whatsapp(`${text}\n${url}`)));
    put(sheet, list.length ? poster(b, list, url) : h('div', { className: 'panel stack' }, h('h2', {}, 'Nothing is open for this class right now'), h('p', {}, 'Choose another class or state, or look again in a few weeks.'))); acts.hidden = !list.length; shorten(sheet, list.length);
  }
  more();
  put(view, h('div', { className: 'stack head no-print' }, h('h1', {}, 'A box for your class'), h('p', { className: 'lead' }, 'For teachers and class leaders. Choose the class, then pin the poster to the notice board. Whoever scans it starts with those questions already answered.')),
    h('div', { className: 'panel stack no-print' }, h('div', { className: 'two' }, choose('level', 'Class or course level', Object.entries(LEVELS)), choose('state', 'Home state of most students', STATES.map(s => [s, s]), 'Mixed')), extra, h('p', { className: 'soft' }, 'The code holds only what you choose here. Nobody can see who scanned it, and neither can you.')), acts, sheet);
  draw();
}
// One sheet of A4 has room for a poster 1.42 times as high as it is wide. The rest of the list is behind the code.
function shorten(sheet, all) {
  const p = sheet.querySelector('.poster'), rows = p?.querySelector('tbody'), say = p?.querySelector('.rest'); if (!p) return;
  const tell = () => { const n = all - rows.children.length; say.textContent = n > 0 ? `${n} more in the box. ` : ''; }; tell();
  while (rows.children.length > 2 && p.offsetHeight > p.offsetWidth * 1.42) { [...rows.children].reduce((a, r) => Number(r.dataset.few) >= Number(a.dataset.few) ? r : a).remove(); tell(); }
}
function poster(b, list, url) {
  const address = site().replace(/^https?:\/\/|\/$/g, ''), code = qrTree(url), box = tray(list.map(r => r.s), { brand: true });
  return h('article', { className: 'poster', ariaLabel: 'The poster' },
    h('div', { className: 'poster-top' }, h('h2', {}, `${title(b)}? Open this box`), h('p', {}, `${list.length} ${list.length === 1 ? 'scholarship' : 'scholarships'}${b.state ? ` for ${b.state}` : ''} could fit someone in your class.`)),
    h('div', { className: 'poster-mid' }, box.el, toDOM(code), h('p', {}, h('strong', {}, 'Scan with your phone camera'), `${left(b)} quick questions show which ones fit you. Free, with no account.`)),
    h('div', { className: 'poster-list' }, h('table', {}, h('thead', {}, h('tr', {}, ['Scholarship', 'For', 'Last date'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, list.toSorted((a, c) => a.few - c.few).slice(0, ROWS).sort((a, c) => list.indexOf(a) - list.indexOf(c)).map(r => h('tr', { 'data-few': r.few }, h('td', {}, h('strong', {}, r.s.name)), h('td', {}, r.who), h('td', {}, r.when))))),
      h('p', {}, h('strong', { className: 'rest' }), `Dates read on ${dateText(ctx.updated)}. The code always opens the newest ones. Vazifa is not a government website.`)),
    h('div', { className: 'tears', ariaHidden: 'true' }, Array.from({ length: TEAR }, () => h('div', {}, h('i', {}), toDOM(code), h('span', {}, h('strong', {}, 'Scholarships'), h('br'), address)))));
}

/* ---------- The student’s side ---------- */
export function openBox(view, arg) {
  const box = unpack(arg); if (!box) return put(view, h('div', { className: 'stack head' }, h('h1', {}, 'This box is empty'), h('p', { className: 'lead' }, 'The link is damaged or cut off. You can still open the big box.')), h('div', { className: 'row' }, go('Open the box', '#start', 'main')));
  const p = S().profile, mine = Object.entries(box).every(([k, v]) => p[k] === v), list = packed(ctx.all, box, today()), pile = tray(ctx.all, { words: 'COULD FIT YOU' }), n = left(box); setTimeout(() => pile.update(new Set(list.map(r => r.s.id))), 350);
  const begin = () => { if (S().profile.level) store.add(); Object.assign(S().profile, box); commit(); location.hash = `#start/${firstOpen(S().profile).key}`; };
  const known = !!p.level && !mine, full = known && !store.room();
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'A box for your class'), h('p', { className: 'lead' }, `Somebody packed this for ${where(box)}. ${list.length ? `${list.length} scholarships could fit. ${n} quick questions show which ones fit you.` : 'Nothing is open for it right now, but new ones are added as they open.'}`)),
    h('div', { className: 'asking' }, h('div', { className: 'boxed' }, pile.el), h('div', { className: 'panel stack' }, h('h2', {}, known ? `This device has answers for ${store.who(S())}` : 'Nobody sees your answers'),
      h('p', {}, known ? 'They stay as they are. This box starts a new student next to them.' : 'Not your teacher, and not Vazifa. They stay on this device.'),
      h('div', { className: 'row' }, mine ? go('Carry on', '#matches', 'main') : btn(known ? 'Start a new student' : 'Open the box', begin, 'main', { disabled: full }), known ? go('See the matches already here', '#matches') : null))));
}
