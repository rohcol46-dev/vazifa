import { h, put, btn, go, link, panel, toast, download, copy, redraw } from '../lib/ui.js';
import { S, commit, byId, look, drop, undo, today } from '../lib/ctx.js';
import { nextStep } from '../lib/next.js';
import { toICS, neededDocs } from '../lib/plan.js';
import { meritConflict } from '../lib/match.js';
import { office, onNational, statusText } from '../lib/after.js';
import { tile, whose } from './matches.js';
import { picker } from './after.js';
import { ticks } from './detail.js';
// What still needs the student comes first, with the nearest date at the top. Results come last.
const ORDER = { todo: 0, applied: 0, verified: 1, won: 2, lost: 4 }, place = x => x.status === 'todo' && x.m.status === 'closed' ? 3 : ORDER[x.status], due = x => (x.status === 'applied' ? x.s.verifyBy : x.s.deadline) || '9';

export function list(view) {
  const again = () => redraw(() => list(view)), saved = Object.keys(S().saved), here = saved.map(byId).filter(Boolean).map(s => ({ s, m: look(s), status: S().saved[s.id].status })).sort((a, b) => place(a) - place(b) || (due(a) < due(b) ? -1 : 1)), gone = saved.filter(id => !byId(id));
  const todo = here.filter(x => x.status === 'todo' && x.m.status !== 'closed').map(x => x.s), clash = meritConflict(here.filter(x => x.status !== 'lost').map(x => x.s)), docs = neededDocs(todo, S().have), waiting = here.filter(x => x.status === 'applied' && onNational(x.s) && x.s.verifyBy >= today()).map(x => ({ ...x.s, applied: true })), dated = [...todo.filter(s => s.deadline), ...waiting];
  const answers = id => { const n = S().saved[id].drafts.length; return n ? `${n} saved ${n === 1 ? 'answer' : 'answers'}` : null; };
  const next = h('section', { className: 'panel stack nextup' }), drawNext = () => {
    const step = nextStep({ list: here, have: S().have, today: today(), level: S().profile.level }), open = () => go('Open it', `#s/${step.s.id}`, 'main'), more = () => go('See my matches', '#matches', 'main');
    const act = { apply: open, register: open, verify: open, wait: open, find: more, done: more, answer: () => go('Answer now', '#profile', 'main'), doc: () => btn('I have it now', () => { S().have = [...new Set([...S().have, step.doc])]; commit(); again(); }, 'main') }[step.kind]();
    put(next, h('p', { className: 'soft' }, 'Do this next'), h('h2', { tabIndex: -1, 'data-k': 'first' }, step.title), h('p', {}, step.text), h('div', { className: 'row' }, act));
  };
  drawNext();
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'My list'), whose()),
    next,
    here.length ? h('div', { className: 'tiles' }, here.map(({ s, m, status }) => h('div', { className: 'item' }, tile(s, status === 'todo' ? m : null, [statusText(s, status, S().profile.level), answers(s.id)].filter(Boolean).join('. ')), picker(s, again, { 'data-k': `status-${s.id}`, ariaLabel: `Status of ${s.name}` })))) : '',
    clash.length ? panel('Pick one merit scheme', h('p', {}, 'On the National Scholarship Portal you can hold one merit scheme, plus any welfare schemes. These are all merit schemes:'), h('ul', { className: 'dots' }, clash.map(s => h('li', {}, link(s.name, `#s/${s.id}`))))) : '',
    gone.map(id => panel('No longer in the list', h('p', {}, S().saved[id].name || 'A scholarship you saved earlier'), S().saved[id].drafts.map(d => h('details', {}, h('summary', {}, d.q), h('p', { className: 'note-text' }, d.text), btn('Copy', () => copy(d.text)))), h('div', { className: 'row' }, btn('Remove', () => { const back = drop(id); again(); toast('Removed', undo(back)); })))),
    here.length ? h('div', { className: 'more' }, docs.length ? panel('Papers for all of them', h('p', { className: 'soft' }, 'The ones you need most often come first.'), ticks(docs, drawNext)) : null,
      h('div', { className: 'stack wide-gap' }, dated.length ? panel('Reminders', h('p', {}, `Puts each last date in your calendar, with an alert 7 days and 1 day before.${waiting.length ? ` For forms you have sent, it adds the day by which your ${office(S().profile.level)} has to verify them.` : ''}`), h('div', { className: 'row' }, btn('Add to my calendar', () => download('scholarship-dates.ics', toICS(dated), 'text/calendar')))) : null,
        panel('Form sheet', h('p', {}, 'Your details, ready to copy into forms or print for a cyber café.'), h('div', { className: 'row' }, go('Open my form sheet', '#sheet'))),
        panel('Paper matchbox', h('p', {}, 'Print your list as a real matchbox to cut out and fold. Every paper match is a form to send.'), h('div', { className: 'row' }, go('Make my matchbox', '#fold'))))) : '');
}
