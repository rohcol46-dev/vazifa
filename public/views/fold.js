// The paper matchbox: a page to print, cut out and fold.
import { h, put, btn, go } from '../lib/ui.js';
import { ctx, S, today } from '../lib/ctx.js';
import { neededDocs } from '../lib/plan.js';
import { toDOM } from '../lib/label.js';
import { choose, foldTree } from '../lib/fold.js';
export function fold(view) {
  const p = S().profile, matches = p.level ? choose(ctx.all, p, S().saved, today()) : [], saved = Object.values(S().saved).some(x => x.status === 'todo');
  put(view, h('div', { className: 'stack head no-print' }, h('h1', {}, 'Paper matchbox'), h('p', { className: 'lead' }, matches.length ? 'Print it on one sheet of A4, cut it out and fold it into a real matchbox. Each paper match is a form to send, with its last date. Keep it where the family will see it.' : 'The box needs matches. Save a scholarship that is still open, then come back.')),
    h('div', { className: 'row no-print' }, matches.length ? btn('Print it', () => print(), 'main') : go(p.level ? 'See my matches' : 'Open the box', p.level ? '#matches' : '#start', 'main')),
    matches.length ? h('p', { className: 'no-print' }, `${saved ? 'It holds the forms in My list that you have not sent yet.' : 'You have not saved any yet, so it holds the matches that close first.'} In the print window, choose A4 and 100%.`) : '',
    matches.length ? h('div', { className: 'paper' }, toDOM(foldTree({ matches, papers: neededDocs(matches.map(m => m.s), S().have).filter(d => !d.have).map(d => d.name), name: p.name?.trim().split(/\s+/)[0] }))) : '');
}
