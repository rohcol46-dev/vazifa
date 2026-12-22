// Every scholarship in Vazifa, with a search. Once you have answered the questions, each one that does not fit says which rule stopped it.
import { h, put, btn, go, panel } from '../lib/ui.js';
import { ctx, S, every, look, ready, today } from '../lib/ctx.js';
import { search, reasons, tally } from '../lib/why.js';
import { tile } from './matches.js';

let q = ''; // Only while Vazifa stays open, so Back brings you back to your search.
const soonest = (a, b) => (a.m.daysLeft ?? 9999) - (b.m.daysLeft ?? 9999), byName = (a, b) => a.s.name.localeCompare(b.s.name);
const why = m => { const r = reasons(m); return r.length > 1 ? `${r[0]}. ${r.length - 1} more ${r.length === 2 ? 'rule does' : 'rules do'} not fit` : r[0]; };

export function all(view) {
  const known = ready(), rows = every().map(s => ({ s, m: look(s) })), res = h('div', { className: 'stack wide-gap' }), said = h('p', { role: 'status' });
  const groups = { fit: rows.filter(r => ['eligible', 'check'].includes(r.m.status)).sort(soonest), no: rows.filter(r => r.m.status === 'no').sort(byName), closed: rows.filter(r => r.m.status === 'closed').sort(byName) };
  const box = h('input', { type: 'search', 'data-k': 'search', value: q, placeholder: 'Try girls, Assam or nursing', autocomplete: 'off', enterKeyHint: 'search', oninput: () => { q = box.value; draw(); } });
  const part = (title, list, extra, ...top) => list.length ? h('section', { className: 'stack wide-gap' }, h('h2', { className: 'big-title' }, title), top, h('div', { className: 'tiles' }, list.map(r => tile(r.s, r.m.status === 'no' ? null : r.m, extra?.(r))))) : null;
  function draw() {
    const hits = new Set(search(ctx.all, q).map(s => s.id)), [fit, no, closed] = ['fit', 'no', 'closed'].map(k => groups[k].filter(r => hits.has(r.s.id))), asked = q.trim();
    said.textContent = !asked ? '' : hits.size ? `${hits.size} of ${rows.length} found` : `Nothing found for “${asked}”. Try one short word, such as girls, medical or the name of a state.`;
    put(res, part(known ? `${fit.length} ${fit.length === 1 ? 'fits' : 'fit'} you` : 'Open now, or opening later', fit), part(`${no.length} ${no.length === 1 ? 'does' : 'do'} not fit you`, no, r => why(r.m), asked ? null : panel('Why they dropped out', h('ul', { className: 'dots' }, tally(ctx.all, S().profile, today()).filter(t => t.key !== 'closed').map(t => h('li', {}, t.text))), h('p', { className: 'soft' }, 'If one of these looks wrong, check your answers. A single one can change a lot.'), h('div', { className: 'row' }, go('Check my answers', '#profile')))),
      part('Closed for this year', closed), asked && !hits.size ? h('div', { className: 'row' }, btn('Show all of them', () => { q = box.value = ''; draw(); box.focus(); })) : null);
  }
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'Every scholarship'), h('p', { className: 'lead' }, known ? `All ${rows.length} that Vazifa knows. The ones that do not fit you say why.` : `All ${rows.length} that Vazifa knows. Answer a few questions to see which of them fit you.`), known ? null : h('div', { className: 'row' }, go('Find the ones that fit you', '#start', 'main'))), h('div', { className: 'stack' }, h('label', { className: 'narrow' }, 'Search', box), said), res);
  draw();
}
