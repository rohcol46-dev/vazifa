// The matchsticks: one burns down to a last date, one is struck to save, and small ones show how far a form has come.
import { INK, toDOM } from './label.js';
const n = v => Math.round(v * 10) / 10, WOOD = '#ffe2a3', RED = '#d8341c', SUN = '#ffc21a', CHAR = '#3b2c33';
export const LIGHTS_AT = .62;
export const strikeAt = (dx, width) => Math.min(1, Math.max(0, dx / width));
// Share of the match already burnt. It starts 30 days before the last date and always leaves a stub while open.
export const burnt = d => d === null || d === undefined ? 0 : d < 0 ? 1 : .92 * Math.max(0, 1 - d / 30);

export const flame = (x, y, k = 1) => ['g', { class: 'flame', transform: `translate(${n(x)} ${n(y)}) scale(${k})`, 'stroke-linejoin': 'round' },
  ['path', { d: 'M0 3C-13 1 -15 -14 -7 -23C-6 -17 -2 -17 -1 -21C0 -28 -2 -33 2 -40C4 -30 14 -24 13 -10C12 -1 7 3 0 3Z', fill: RED, transform: 'translate(1.4 1.2)' }], ['path', { d: 'M0 1C-7 0 -8 -8 -3 -14C-1 -9 1 -11 2 -18C6 -13 8 -9 7 -5C6 -1 3 1 0 1Z', fill: SUN }],
  ['path', { d: 'M0 3C-13 1 -15 -14 -7 -23C-6 -17 -2 -17 -1 -21C0 -28 -2 -33 2 -40C4 -30 14 -24 13 -10C12 -1 7 3 0 3Z', fill: 'none', stroke: INK, 'stroke-width': 2.4 }]];

export function burnTree(days) {
  const f = burnt(days), x0 = 14, x1 = 292, at = x0 + (x1 - x0) * f, y = 44, kids = [];
  if (f < 1) kids.push(['path', { d: `M${n(at)} ${y - 4}H${x1}V${y + 4}H${n(at)}Z`, fill: WOOD, transform: 'translate(1.4 1.2)' }], ['path', { d: `M${n(at)} ${y - 4}H${x1}V${y + 4}H${n(at)}Z`, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }]);
  if (f === 0) kids.push(['path', { d: `M${x0 - 6} ${y}a11 8 0 1 0 22 0a11 8 0 1 0 -22 0Z`, fill: RED, transform: 'translate(1.4 1.2)' }], ['path', { d: `M${x0 - 6} ${y}a11 8 0 1 0 22 0a11 8 0 1 0 -22 0Z`, fill: 'none', stroke: INK, 'stroke-width': 2 }]);
  else {
    const w = at - x0, q = i => n(x0 + w * i);
    kids.push(['path', { d: `M${x0} ${y - 9}C${q(.3)} ${y - 6} ${q(.4)} ${y + 5} ${q(.65)} ${y + 2}S${q(.9)} ${y - 1} ${n(at)} ${y}`, fill: 'none', stroke: CHAR, 'stroke-width': 4, 'stroke-linecap': 'round' }], ['path', { d: `M${x0 - 6} ${y - 9}a6 5 0 1 0 12 0a6 5 0 1 0 -12 0Z`, fill: CHAR }]);
    if (f < 1) kids.push(flame(at, y - 2, .92));
  }
  return ['svg', { viewBox: '0 0 300 56', class: 'burn', 'aria-hidden': 'true', xmlns: 'http://www.w3.org/2000/svg' }, ...kids];
}
export const matchTree = () => ['svg', { viewBox: '0 0 132 60', class: 'match', 'aria-hidden': 'true', xmlns: 'http://www.w3.org/2000/svg' }, flame(116, 36, .95),
  ['path', { d: 'M4 38H112V47H4Z', fill: WOOD }], ['path', { d: 'M4 38H112V47H4Z', fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }], ['path', { class: 'tip', d: 'M102 42.5a13 9.5 0 1 0 26 0a13 9.5 0 1 0 -26 0Z', fill: RED, stroke: INK, 'stroke-width': 2 }]];
// A step that is done is a burnt match, the one under way is lit, and the ones to come are fresh.
export function stepTree(state) {
  const wood = y => [['path', { d: `M17.400 ${y}H22.600V60H17.400Z`, fill: WOOD, transform: 'translate(1 .8)' }], ['path', { d: `M17.400 ${y}H22.600V60H17.400Z`, fill: 'none', stroke: INK, 'stroke-width': 1.800, 'stroke-linejoin': 'round' }]];
  const kids = state === 'later' ? [...wood(20), ['path', { d: 'M20 7a6.500 9 0 1 0 .01 0Z', fill: RED, stroke: INK, 'stroke-width': 1.800 }]]
    : state === 'now' ? [...wood(32), ['path', { d: 'M17.400 32H22.600V37H17.400Z', fill: CHAR }], flame(20, 32, .72)]
      : [...wood(49), ['path', { d: 'M20 49C19 40 26 36 22 28S11 22 12 13', fill: 'none', stroke: CHAR, 'stroke-width': 3.600, 'stroke-linecap': 'round' }], ['path', { d: 'M12 9a4 5 0 1 0 .01 0Z', fill: CHAR }]];
  return ['svg', { viewBox: '0 0 40 62', class: 'step', 'aria-hidden': 'true', xmlns: 'http://www.w3.org/2000/svg' }, ...kids];
}
export const stepEl = state => toDOM(stepTree(state));
export const burnEl = days => toDOM(burnTree(days));
export const matchEl = () => toDOM(matchTree());
