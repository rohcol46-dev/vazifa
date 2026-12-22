// A real matchbox on one sheet of A4: a sleeve, a tray and a paper match for each form still to send. Every number here is a millimetre.
import { brandTree, INK } from './label.js';
import { evaluate, rank } from './match.js';
import { forStudent } from './states.js';
import { dateText } from './words.js';
export const SHEET = [190, 271], MOST = 13;
// The forms still to send. Before anything is saved, the matches that close first.
export function choose(all, p, saved, today) {
  const todo = Object.keys(saved).filter(id => saved[id].status === 'todo');
  const list = todo.length ? all.filter(s => todo.includes(s.id)).map(s => ({ s: forStudent(s, p), m: evaluate(s, p, today) })).filter(r => r.m.status !== 'closed').sort((a, b) => (a.s.deadline || '9') < (b.s.deadline || '9') ? -1 : 1) : rank(all, p, today, 'deadline').filter(r => !saved[r.s.id]);
  return list.slice(0, MOST).map(({ s }) => ({ s, when: s.deadline ? `Last date ${dateText(s.deadline)}` : s.dateNote || 'Ask for the last date' }));
}
const FACE = 90, TOP = 60, SIDE = 17, GLUE = 9, L = 88, W = 58, D = 15, RED = '#d8341c', SUN = '#ffc21a', STRIP = '#4b2b2f';
const cut = d => ['path', { d, fill: 'none', stroke: INK, 'stroke-width': .35, 'stroke-linejoin': 'round' }], bend = d => ['path', { d, fill: 'none', stroke: '#6d6586', 'stroke-width': .3, 'stroke-dasharray': '1.6 1.2' }];
const say = (t, x, y, size = 3.1, more = {}) => ['text', { x, y, 'font-size': size, fill: INK, 'font-family': 'National Park, Noto Sans, sans-serif', ...more }, String(t)], bold = { 'font-weight': 700 };
const short = (t, max) => t.length > max ? `${t.slice(0, max - 1).trim()}…` : t;

function sleeve(count, papers, name) {
  const y = [0, GLUE, GLUE + TOP, GLUE + TOP + SIDE, GLUE + 2 * TOP + SIDE, GLUE + 2 * TOP + 2 * SIDE], [, back, side, top, strike, end] = y, art = brandTree(count);
  const dots = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 38; c++) dots.push(`M${3 + c * 2.25 + r % 2} ${strike + 2.3 + r * 2.1}h.7v.7h-.7z`);
  return ['g', {},
    say('Glue under the other edge', 45, 5.8, 2.9, { 'text-anchor': 'middle' }), say('Papers to get first', 6, back + 9, 4.4, bold),
    ...(papers.length ? papers.slice(0, 8).flatMap((t, i) => [['path', { d: `M6 ${back + 13.4 + i * 5.6}h3.4v3.4h-3.4z`, fill: 'none', stroke: INK, 'stroke-width': .4 }], say(short(t, 48), 11.5, back + 16.3 + i * 5.6)]) : [say('You have everything. Send the forms.', 6, back + 17)]),
    say(name ? `${short(name, 30)}’s matchbox` : 'My matchbox', 45, side + SIDE / 2 + 1.7, 5, { ...bold, 'text-anchor': 'middle' }),
    ['svg', { x: 0, y: top, width: FACE, height: TOP, viewBox: '0 0 360 240' }, ...art.slice(2)],
    ['path', { d: `M0 ${strike}H${FACE}V${end}H0Z`, fill: STRIP }], ['path', { d: dots.join(''), fill: '#7a4d50' }],
    bend(`M0 ${back}H${FACE}M0 ${side}H${FACE}M0 ${top}H${FACE}M0 ${strike}H${FACE}`), cut(`M3 0H${FACE - 3}L${FACE} ${back}V${end}H0V${back}Z`)];
}
function tray(x, y) {
  const X = x + D, Y = y + D, r = X + L, b = Y + W, t = 1.5, k = 11; // k is the glue tab at each end of the long sides
  return ['g', {}, ['path', { d: `M${X} ${Y}h${L}v${W}h${-L}z`, fill: SUN, opacity: .35 }],
    say('Every match in here is a form to send.', X + L / 2, Y + W / 2 - 2, 4.1, { ...bold, 'text-anchor': 'middle' }), say('Sent it? Tear that match in half.', X + L / 2, Y + W / 2 + 4.5, 3.4, { 'text-anchor': 'middle' }),
    ...[[X - k / 2, y + 8], [r + k / 2, y + 8], [X - k / 2, b + 8.500], [r + k / 2, b + 8.500]].map(([a, c]) => say('glue', a, c, 2.4, { 'text-anchor': 'middle' })),
    bend(`M${X} ${Y}h${L}v${W}h${-L}zM${X} ${y}V${Y}M${r} ${y}V${Y}M${X} ${b}V${b + D}M${r} ${b}V${b + D}`),
    cut(`M${X} ${y}H${r}L${r + k} ${y + t}V${Y - t}L${r} ${Y}H${r + D}V${b}H${r}L${r + k} ${b + t}V${b + D - t}L${r} ${b + D}H${X}L${X - k} ${b + D - t}V${b + t}L${X} ${b}H${x}V${Y}H${X}L${X - k} ${Y - t}V${y + t}Z`)];
}
const match = ({ s, when }, x, y, w = 84, h = 11.4) => ['g', { class: 'paper-match' }, ['path', { d: `M${x} ${y}h${w}v${h}h${-w}z`, fill: '#ffefca' }], ['path', { d: `M${x} ${y}h9a5 5.700 0 0 1 0 ${h}h-9z`, fill: RED }],
  say(short(s.short, 30), x + 17, y + 5, 3.8, bold), say(short(when, 38), x + 17, y + 9.2, 3), ['path', { d: `M${x + w - 8} ${y + 3.500}h4.400v4.400h-4.400z`, fill: '#ffffff', stroke: INK, 'stroke-width': .4 }], cut(`M${x} ${y}h${w}v${h}h${-w}z`)];
const STEPS = [['Print at 100%, on thick paper', 'if you have it.'], ['Cut along the solid lines.'], ['Fold along the dashed lines.'], ['Glue the sleeve into a tube,', 'and the four corners of the tray.'], ['Put the matches in the tray', 'and slide it into the sleeve.']];
export function foldTree({ matches, papers, name }) {
  const [w, h] = SHEET, x = 126, y = 176; let line = y + 14;
  return ['svg', { viewBox: `0 0 ${w} ${h}`, class: 'fold-sheet', role: 'img', 'aria-label': 'A paper matchbox to cut out and fold', xmlns: 'http://www.w3.org/2000/svg' }, ['path', { d: `M0 0h${w}v${h}h${-w}z`, fill: '#ffffff' }], ['g', { transform: 'translate(.4 .4)' },
    sleeve(matches.length, papers, name), tray(0, y), ...matches.slice(0, MOST).map((m, i) => match(m, 103, i * 12.6)),
    say('How to make it', x, y + 6, 5, bold), ...STEPS.flatMap(([a, b], i) => { const at = line; line += b ? 11.5 : 7.500; return [say(`${i + 1}. ${a}`, x, at, 3.5), ...(b ? [say(b, x + 4.4, at + 4.4, 3.5)] : [])]; })]];
}
