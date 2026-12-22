import { h, put, $, btn, icon, calm, settle, redraw } from './lib/ui.js';
import { ctx, S, ready, count, today } from './lib/ctx.js';
import { catchUp } from './lib/store.js';
import { daysBetween } from './lib/match.js';
import { dateText } from './lib/words.js';
import { builtinState } from './lib/ai.js';
import { start } from './views/start.js';
import { matches } from './views/matches.js';
import { all } from './views/all.js';
import { detail, stopWriting } from './views/detail.js';
import { list } from './views/list.js';
import { check } from './views/check.js';
import { profile } from './views/profile.js';
import { sheet, planAhead, about } from './views/more.js';
import { classBox, openBox } from './views/pack.js';
import { fold } from './views/fold.js';

const view = $('#view'), FLOOD = { matches: ['marigold', '#ffc21a'], list: ['blue', '#2440b5'], check: ['red', '#c92a14'], profile: ['green', '#0b7a5a'] };
const ROUTES = { start: ['matches', 'Find your matches', start], matches: ['matches', 'Matches', (v, ...x) => (ready() ? matches : start)(v, ...x)], all: ['matches', 'Every scholarship', all], s: ['matches', 'Scholarship', detail], ahead: ['matches', 'Plan ahead', planAhead], class: ['matches', 'A box for your class', classBox], box: ['matches', 'A box for your class', openBox], fold: ['list', 'Paper matchbox', fold], list: ['list', 'My list', list], sheet: ['list', 'Form sheet', sheet], check: ['check', 'Check a message', check], profile: ['profile', 'Profile', profile], about: ['profile', 'About', about] };
document.querySelectorAll('.tabs a').forEach(a => { a.prepend(icon(a.dataset.tab)); a.addEventListener('click', () => { if (a.hash === (location.hash || '#matches')) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }); });

// Remembers how far you had scrolled on each page, so Back returns you to the same place.
// It is noted as you leave. The browser's scroll event comes after the next drawing, which is too late on a slow phone.
history.scrollRestoration = 'manual'; let key = 0, from; const spots = new Map();
// Skipping to the page is not a page of its own, so it must not become a step for Back.
$('.jump').addEventListener('click', e => { e.preventDefault(); view.focus(); });
let shared = null;
// render() draws the page in the address. render(true) draws the same page again without moving it, and render('top') a different page in the same step.
export function render(how) {
  const [name, arg] = (location.hash.slice(1) || 'matches').split('/'), [tab, title, draw] = ROUTES[name] || ROUTES.matches, stay = how === true; stopWriting(); if (!stay) settle();
  if (!stay) spots.set(key, scrollY); if (!history.state?.k) { history.replaceState({ k: key + 1, from }, ''); spots.delete(key + 1); }
  key = history.state.k; from = location.hash; const y = stay ? scrollY : how === 'top' ? 0 : spots.get(key) || 0;
  document.body.dataset.flood = FLOOD[tab][0]; $('meta[name=theme-color]').content = FLOOD[tab][1]; document.title = `${title} | Vazifa`;
  document.querySelectorAll('.tabs a, .about').forEach(a => (a.dataset.tab === tab && name !== 'about') || (name === 'about' && a.className === 'about') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  // A link to one part of a page goes straight to that part. Coming back to it later returns you to where you were instead.
  const part = draw(view, arg, shared); if (name === 'check') shared = null;
  if (part && !stay && !spots.has(key)) { part.focus({ preventScroll: true }); part.scrollIntoView(); return; }
  scrollTo(0, y); if (stay ? document.activeElement === document.body : document.activeElement === view || !view.contains(document.activeElement)) view.focus({ preventScroll: true });
}
ctx.render = render;
addEventListener('hashchange', () => render());
// The other tab saved something. A message being checked is left alone, since it has nothing to do with the student.
const takeOver = () => { if (!ctx.all.length || !catchUp()) return; count(); if (!location.hash.startsWith('#check')) redraw(() => render(true)); };
addEventListener('storage', takeOver); addEventListener('pageshow', takeOver); document.addEventListener('visibilitychange', () => { if (!document.hidden) takeOver(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ctx.install = e; if (location.hash === '#profile') render(true); });

const age = h('div'), fresh = h('div'); $('#notice').append(age, fresh);
const drawAge = () => put(age, daysBetween(ctx.updated, today()) > 14 ? h('p', { className: 'notice' }, `This list was last checked on ${dateText(ctx.updated)}. Confirm every date on the official page.`) : null);

/* ---------- Working offline ---------- */
const worker = navigator.serviceWorker; let newer = false;
// The copy on this device opens at once, then newer dates arrive in the background.
worker?.addEventListener('message', e => { if (e.data === 'new data') { newer = true; if (ctx.all.length) takeNewer(); } });
async function takeNewer() {
  newer = false; try { const r = await fetch('data/scholarships.json'), d = await r.json(); Object.assign(ctx, { all: d.scholarships, updated: d.updated }); } catch { return; }
  drawAge(); if (['', '#start', '#matches', '#list', '#all'].includes(location.hash)) redraw(() => render(true));
}
function goOffline() {
  if (ctx.config.ai || !worker || !isSecureContext) return; let pressed = false;
  const offer = w => { if (worker.controller) put(fresh, h('p', { className: 'notice' }, 'A new version is ready. ', btn('Update now', () => { if (w.state !== 'installed') return location.reload(); pressed = true; w.postMessage('update'); }))); };
  // Only the page where you pressed the button reloads. Another one may have something half typed in it.
  worker.addEventListener('controllerchange', () => { if (pressed) location.reload(); });
  worker.register('sw.js').then(reg => { if (reg.waiting) offer(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); }); }).catch(() => { /* the site still works, only not offline */ });
}
// A message shared from another app waits in a private cache that only this device can read.
async function takeShared() { try { const c = await caches.open('vazifa-shared'), r = await c.match('message'); if (!r) return null; await c.delete('message'); return (await r.text()).slice(0, 20000); } catch { return null; } }

try {
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  const [data, config] = await Promise.all([json('data/scholarships.json'), json('config.json').catch(() => ({}))]);
  Object.assign(ctx, { all: data.scholarships, updated: data.updated, config }); count();
  if (location.hash.startsWith('#check')) shared = await takeShared();
  // Each answer counts as soon as it arrives. Some browsers never answer the second one.
  ctx.known = [config.ai && json('api/ai').then(ai => { ctx.ai = ai; }), builtinState().then(b => { ctx.builtin = b; })].filter(Boolean).map(p => p.catch(() => { /* then there is no such AI */ }));
  render(); drawAge(); goOffline(); if (newer) takeNewer();
} catch (e) {
  console.error(e); put(view, h('h1', {}, 'The list did not load'), h('p', { className: 'lead' }, 'Check your internet connection, then try again.'), btn('Try again', () => location.reload(), 'main'));
}
