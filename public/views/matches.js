import { h, put, btn, go, link, panel, toast, calm, icon, dateText, redraw, reveal, $ } from '../lib/ui.js';
import { ctx, S, keep, drop, skip, unskip, undo, today } from '../lib/ctx.js';
import { others, who } from '../lib/store.js';
import { rank, missed, whenText, LEVELS } from '../lib/match.js';
import { tally } from '../lib/why.js';
import { onlyNow } from '../lib/once.js';
import { labelTree, toDOM } from '../lib/label.js';
import { burnEl, matchEl, strikeAt, LIGHTS_AT } from '../lib/stick.js';
import { portalFor } from '../lib/states.js';

let mode = 'one', by = 'deadline';
const late = m => m.daysLeft !== null && m.daysLeft <= 3 && !m.opensIn;
// Only shown when this device holds more than one student, so nobody reads somebody else’s matches by mistake.
export const whose = () => others().length ? h('p', {}, 'For ', h('strong', {}, who(S())), '. ', h('a', { href: '#profile/students', onclick: e => { const here = $('#students'); if (here && location.hash === e.currentTarget.hash) { e.preventDefault(); reveal(here); } } }, 'Change student')) : null;
export const label = s => h('div', { className: 'art' }, toDOM(labelTree(s)));
export const when = (s, m, line = true) => h('div', { className: 'when' }, burnEl(m.opensIn ? null : m.daysLeft), h('p', {}, h('strong', { className: late(m) ? 'alarm' : '' }, whenText(s, m)), line && s.deadline ? h('span', { className: 'soft' }, s.opens && m.opensIn ? `${dateText(s.opens)} to ${dateText(s.deadline)}` : `Last date ${dateText(s.deadline)}`) : null));
export function fits(m) {
  const ask = m.checks.filter(c => c.result === 'unknown');
  return h('p', { className: 'fits' }, icon(ask.length ? 'ask' : 'yes'), h('span', {}, !m.total ? 'Open to everyone' : ask.length ? `You pass ${m.passed} of ${m.total} checks. Still to check: ${ask.map(c => c.label.toLowerCase()).join(', ')}.` : `You pass all ${m.total} checks we can make.`));
}

// Some scholarships close to a student for good next year. That is worth more than a last date.
export const once = s => onlyNow(s, S().profile, today());
export const never = s => { const t = once(s); return t ? h('p', { className: 'never' }, h('strong', {}, 'Now or never. '), t) : null; };
const stamp = s => once(s) ? h('span', { className: 'stamp', ariaHidden: 'true' }, 'Now or never') : null;

// Drag the match along the strip. It lights part-way, the way a real one does.
function striker(onstrike, onlit) {
  const stick = h('span', { className: 'stick' }, matchEl()), el = h('div', { className: 'strip', ariaHidden: 'true' }, h('span', { className: 'strip-text' }, 'Strike to save'), stick);
  let x0 = null, wide = 1, lit = false;
  const move = dx => { const t = strikeAt(dx, wide); stick.style.transform = `translateX(${t * wide}px) rotate(${t ? -4 : 0}deg)`; el.style.setProperty('--heat', t); return t; };
  const strike = () => { lit = true; x0 = null; el.classList.add('lit'); navigator.vibrate?.(18); onstrike(); setTimeout(onlit, calm() ? 0 : 520); };
  el.addEventListener('pointerdown', e => { if (lit || e.button) return; x0 = e.clientX; wide = Math.max(60, el.clientWidth - stick.offsetWidth - 20); el.setPointerCapture(e.pointerId); el.classList.add('held'); });
  el.addEventListener('pointermove', e => { if (x0 !== null && move(e.clientX - x0) >= LIGHTS_AT) strike(); });
  const drop = () => { if (x0 === null) return; x0 = null; el.classList.remove('held'); move(0); };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  return { el, light: () => { if (!lit) { wide = Math.max(60, el.clientWidth - stick.offsetWidth - 20); move(wide * .8); strike(); } } };
}

function deck({ s, m }, left, again) {
  let gone = false;
  // The choice is kept at once. Only the card takes a moment to leave, and only if you are still on this page.
  const card = h('article', { className: 'deck' }), leave = way => { card.classList.add(way); setTimeout(() => { if (card.isConnected) again(); }, calm() ? 0 : 230); };
  const save = () => { gone = true; keep(s); toast(`${s.short} saved to My list`, undo(() => drop(s.id))); };
  const pass = () => { if (gone) return; gone = true; skip(s); toast(`${s.short} put aside`, undo(() => unskip(s.id))); leave('off'); };
  const strip = striker(save, () => leave('up'));
  card.append(h('div', { className: 'boxtop' }, label(s), stamp(s), strip.el), h('div', { className: 'panel stack' }, h('div', {}, h('h2', { tabIndex: -1, 'data-k': 'first' }, s.name), h('p', { className: 'soft' }, s.provider)), h('p', { className: 'pay' }, s.amountText), when(s, m), never(s), fits(m),
    h('div', { className: 'acts' }, btn('Not for me', pass), go('See details', `#s/${s.id}`), btn('Save', () => strip.light(), 'main')), h('p', { className: 'soft small' }, `${left === 1 ? 'The last one in your box' : `${left} to look through`}. The provider decides who is selected.`)));
  return card;
}
export const tile = (s, m, extra, mark) => h('a', { className: 'tile', href: `#s/${s.id}` }, label(s), mark ? stamp(s) : null, h('span', { className: 'cap' }, h('strong', {}, s.name), mark && once(s) ? h('span', { className: 'alarm' }, 'Now or never') : null, m ? h('span', { className: late(m) ? 'alarm' : 'soft' }, whenText(s, m)) : null, extra ? h('span', { className: 'soft' }, extra) : null));

export function matches(view) {
  const p = S().profile, found = rank(ctx.all, p, today(), by === 'once' ? 'deadline' : by).sort((a, b) => by === 'once' ? !!once(b.s) - !!once(a.s) : 0), last = found.filter(r => once(r.s)).length, sure = found.filter(r => r.m.status === 'eligible').length, aside = found.filter(r => S().skipped.includes(r.s.id)), queue = found.filter(r => !S().saved[r.s.id] && !S().skipped.includes(r.s.id)), again = () => redraw(() => matches(view));
  const pick = (v, t) => h('button', { type: 'button', 'data-k': `look-${v}`, ariaPressed: String(mode === v), onclick: () => { mode = v; again(); } }, t), portal = portalFor(p.state, p.category), closed = missed(ctx.all, p, today());
  const more = h('div', { className: 'more' },
    panel(p.state && portal.own ? `${p.state} has its own scholarships` : 'Your state may have its own scholarships', h('p', {}, portal.own ? 'Vazifa lists only a few of the schemes that a single state runs. Look on the state’s own website too.' : 'We could not find a state scholarship website for your answers. Ask your school or college office, and look on the national portal.'), h('p', {}, link(portal.name, portal.url))),
    found.length < ctx.all.length ? panel('The ones that dropped out', h('p', {}, `Vazifa knows ${ctx.all.length} scholarships. See the others too, each with the rule that stopped it.`), h('p', {}, link('See every scholarship', '#all'))) : null,
    panel('What opens next', h('p', {}, 'See which scholarships open when you move to your next class or course.'), h('p', {}, link('Plan ahead', '#ahead'))),
    panel('Is your class missing out?', h('p', {}, 'Pack a box for your whole class, with a poster for the notice board.'), h('p', {}, link('Make a class box', '#class'))));
  put(view, h('div', { className: 'stack head' }, h('h1', {}, found.length ? `${found.length} ${found.length === 1 ? 'fits' : 'fit'} you` : 'Nothing fits right now'),
    h('p', { className: 'lead' }, found.length ? `${sure === found.length ? 'You pass every check we can make.' : sure ? `You pass every check for ${sure}. The other ${found.length - sure} ${found.length - sure === 1 ? 'needs' : 'need'} an answer from you.` : 'Each one needs an answer from you.'}`
      : `We checked ${ctx.all.length} scholarships. None is open to a ${p.category && p.category !== 'General' ? `${p.category} ` : ''}student in ${LEVELS[p.level]} with your answers.${closed.length ? ' Some that fit you have closed for this year. They are below.' : ' Your state may still have one.'}`),
    last ? h('p', {}, h('strong', {}, last === found.length ? last === 1 ? 'It is now or never.' : 'All of them are now or never.' : `${last} ${last === 1 ? 'is' : 'are'} now or never.`), ` From next year ${last === 1 ? 'it is' : 'they are'} closed to you.`) : null, whose()),
    found.length ? h('div', { className: 'row spread tools' }, h('div', { className: 'seg', role: 'group', ariaLabel: 'How to look' }, pick('one', 'One by one'), pick('all', 'All')), h('label', { className: 'row' }, h('span', { className: 'sortword' }, 'Sort by'), h('select', { 'data-k': 'sort', onchange: e => { by = e.target.value; again(); } }, h('option', { value: 'deadline', selected: by === 'deadline' }, 'Closing first'), h('option', { value: 'amount', selected: by === 'amount' }, 'Biggest first'), last && last < found.length ? h('option', { value: 'once', selected: by === 'once' }, 'Now or never first') : null))) : h('div', { className: 'row' }, go('Check my answers', '#profile', 'main'), go('See every scholarship', '#all')),
    !found.length ? panel('Why they dropped out', h('ul', { className: 'dots' }, tally(ctx.all, p, today()).slice(0, 5).map(t => h('li', {}, t.text)))) : mode === 'all' ? h('div', { className: 'tiles' }, found.map(r => tile(r.s, r.m, S().saved[r.s.id] ? 'In My list' : S().skipped.includes(r.s.id) ? 'Put aside' : null, true)))
      : queue.length ? deck(queue[0], queue.length, again) : h('div', { className: 'panel stack' }, h('h2', { tabIndex: -1, 'data-k': 'first' }, 'You have looked at them all'), h('p', {}, `${found.filter(r => S().saved[r.s.id]).length} saved. Next, get your papers together and start applying.`), h('div', { className: 'row' }, go('Open My list', '#list', 'main'))),
    aside.length && mode === 'one' ? h('div', { className: 'row' }, btn(`Bring back ${aside.length} put aside`, () => { unskip(); again(); }, 'plain')) : '',
    closed.length ? h('section', { className: 'stack wide-gap' }, h('div', { className: 'stack' }, h('h2', { className: 'big-title' }, 'Closed for this year'), h('p', { className: 'lead' }, 'These fit your answers, but the last date has passed. Many run every year, so you can get your papers ready now.')), h('div', { className: 'tiles' }, closed.map(r => tile(r.s, null, `Last date was ${dateText(r.s.deadline)}`)))) : '', more);
}
