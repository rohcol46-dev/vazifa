import { h, put, btn, go, panel, dateText } from '../lib/ui.js';
import { ctx, S, commit, today, look, byId, goBack } from '../lib/ctx.js';
import { tile } from './matches.js';
import { questionsFor, countText, stillLit } from '../lib/box.js';
import { tray } from '../lib/tray.js';
import { YEARS, rupees } from '../lib/match.js';
const FIRST = 8, HOME = ['#start', '#matches', ''];

let quiz = null; const has = v => v !== undefined && v !== null;
export function start(view, key) {
  const open = ctx.all.filter(s => stillLit([s], { flags: null }, today()).size), begun = S().profile.level;
  // Every question has its own address, so the phone's own Back button goes one question back.
  if (key) { if (!quiz?.el.isConnected || quiz.of !== S().profile) quiz = ask(view, open); return quiz.show(key); }
  const box = tray(open, { brand: true });
  put(view, h('div', { className: 'hero' },
    h('div', { className: 'stack' }, h('h1', {}, 'Find the scholarships that fit you'), h('p', { className: 'lead' }, 'Answer a few quick questions. The ones that cannot fit drop out of the box, and you see why the rest do.'),
      h('div', { className: 'row' }, btn(begun ? 'Carry on' : 'Open the box', () => { location.hash = `#start/${firstOpen(S().profile).key}`; }, 'main big')),
      h('p', {}, `For students in India. Free, with no account. Your answers stay on this device. List checked on ${dateText(ctx.updated)}.`)),
    h('div', { className: 'boxed' }, box.el)), album(open), panel('Are you a teacher or class leader?', h('p', {}, 'Pack a box for your class. It makes a poster for the notice board, with a code that students scan. Their first questions are already answered.'), h('div', { className: 'row' }, go('Make a class box', '#class'))));
}

// Everything in the box, for anyone who only wants to look.
function album(open) {
  const list = open.map(s => byId(s.id)).sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, FIRST);
  return h('section', { className: 'stack wide-gap album' }, h('h2', { className: 'big-title' }, 'What is in the box'), h('div', { className: 'tiles' }, list.map(s => tile(s, look(s)))), h('div', { className: 'row' }, go(`See all ${ctx.all.length}`, '#all')));
}

// The first question without an answer. The last one is always asked, because it can have nothing to tick.
export const firstOpen = p => questionsFor(p).find(q => q.key === 'flags' || !has(p[q.key]));

function ask(view, open) {
  const p = S().profile, box = tray(open), live = h('p', { className: 'offscreen', role: 'status' }), card = h('div', { className: 'panel quiz' }), chosen = new Set(p.flags || []);
  let left = stillLit(open, p, today()).size, took = 0;
  const redraw = () => { const lit = stillLit(open, p, today()); box.update(lit); took = left - lit.size; left = lit.size; live.textContent = took > 0 ? `${took} dropped out, ${left} left` : `${left} left`; };
  const set = (k, v) => { p[k] = v; if (k === 'income') { if (v === null) delete p.incomeGuess; else p.incomeGuess = true; } if (k === 'level') { if (!YEARS[v] || p.year > YEARS[v]) delete p.year; if (!['diploma', 'ug', 'pg', 'phd'].includes(v)) delete p.course; } commit(); redraw(); };
  let at = 0;
  const step = by => {
    const to = questionsFor(p)[at + by]; if (by < 0) return to ? goBack(`#start/${to.key}`) : goBack(...HOME);
    if (to) location.hash = `#start/${to.key}`; else { p.flags = [...chosen]; commit(); location.hash = '#matches'; }
  };

  function draw() {
    const all = questionsFor(p), q = all[at], fell = took, title = h('h2', { tabIndex: -1, id: 'ask' }, q.ask), next = btn('Next', () => step(1), 'main'); let body;
    if (q.type === 'chips') body = h('div', { className: 'chips', role: 'group', 'aria-labelledby': 'ask' }, q.options(p).map(([v, t]) => h('button', { type: 'button', className: 'chip', ariaPressed: String(p[q.key] === v), onclick: e => { body.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b === e.currentTarget); b.disabled = true; }); set(q.key, v); const here = location.hash; setTimeout(() => { if (location.hash === here) step(1); }, 420); } }, t)));
    if (q.type === 'select') body = h('select', { 'aria-labelledby': 'ask', onchange: e => { set(q.key, e.target.value || null); next.hidden = !e.target.value; } }, h('option', { value: '' }, 'Choose'), q.options(p).map(([v, t]) => h('option', { value: v, selected: p[q.key] === v }, t)));
    if (q.type === 'money') {
      const say = h('output', { className: 'big-number' }), show = v => { say.textContent = v === null || v === undefined ? 'Slide or tap to choose' : v >= q.max ? `${rupees(q.max)} or more` : v === 0 ? '₹0' : `About ${rupees(v)}`; };
      // A tap or Enter where the handle already stands is an answer too. Without that, the starting amount could not be chosen.
      const take = () => { const v = Number(slide.value); slide.setAttribute('aria-valuetext', rupees(v)); show(v); set('income', v); next.hidden = false; };
      const slide = h('input', { type: 'range', min: 0, max: q.max, step: q.step, value: p.income ?? 300000, 'aria-labelledby': 'ask', 'aria-valuetext': has(p.income) ? rupees(p.income) : 'Not chosen yet', oninput: take, onclick: take, onpointerup: take, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); take(); } } });
      body = h('div', { className: 'stack' }, say, slide); show(p.income);
    }
    if (q.type === 'many') body = h('div', {}, q.options(p, ctx.all).map(([v, t]) => h('label', { className: 'tick' }, h('input', { type: 'checkbox', checked: chosen.has(v), onchange: e => { e.target.checked ? chosen.add(v) : chosen.delete(v); const was = p.flags; p.flags = [...chosen]; redraw(); p.flags = was; last.firstChild.textContent = chosen.size ? 'Show my matches' : 'None of these, show my matches'; } }), h('span', {}, t))));
    const last = btn(chosen.size ? 'Show my matches' : 'None of these, show my matches', () => step(1), 'main');
    next.hidden = !has(p[q.key]);
    put(card, h('p', { className: 'soft row spread' }, h('span', {}, countText(p, at)), fell > 0 ? h('span', {}, `${fell} dropped out`) : null), title, q.hint ? h('p', { className: 'soft' }, q.hint) : '', body,
      h('div', { className: 'row spread' }, btn('Back', () => step(-1)), h('div', { className: 'row' }, q.type === 'many' ? last : [q.key !== 'level' ? btn('Not sure', () => { set(q.key, null); step(1); }, 'plain') : null, next])));
    title.focus({ preventScroll: true });
  }
  put(view, h('h1', { className: 'offscreen' }, 'Find your matches'), h('div', { className: 'asking quizzing' }, h('div', { className: 'boxed' }, box.el), card, live));
  redraw();
  return { el: card, of: p, show(key) { const all = questionsFor(p), i = all.findIndex(q => q.key === key); at = i < 0 ? all.findIndex(q => q.key === firstOpen(p).key) : i; draw(); took = 0; } };
}
