// The matchbox: one stick per scholarship. Sticks that cannot fit slide down behind the front of the box.
import { INK, toDOM, brandTree } from './label.js';
const TOP = 74, ROW = 52, RED = '#d8341c', WOOD = '#ffe2a3';
const order = t => { let h = 7; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
export function tray(all, { brand = false, words = 'LEFT IN THE BOX' } = {}) {
  // A long list stands in rows, one behind the other, so the sticks stay wide enough to see.
  const ids = all.map(s => s.id).sort((a, b) => order(a) - order(b)), rows = Math.ceil(ids.length / ROW), step = 320 / Math.ceil(ids.length / rows), high = brand ? 240 : 78, box = h => `M4 ${TOP}H356V${TOP + h}H4Z`;
  const stick = (id, i) => { const back = i % rows, x = 20 + step * (Math.floor(i / rows) + (back + .5) / rows), dy = order(id) % 5 * 3 - (rows - 1) * 5 + back * 9; return { back, x, node: ['g', { class: 'st', 'data-id': id }, ['path', { d: `M${x - 2.6} ${22 + dy}h5.2V170h-5.200Z`, fill: WOOD, stroke: INK, 'stroke-width': 1.500 }], ['path', { d: `M${x - 4.4} ${17 + dy}a4.400 7.500 0 1 0 8.800 0a4.400 7.500 0 1 0 -8.800 0Z`, fill: RED, stroke: INK, 'stroke-width': 1.700 }]] }; };
  const label = { 'font-family': 'Vazifa Label, Impact, sans-serif', fill: '#ffc21a' };
  const front = brand ? [['g', { transform: `translate(0 ${TOP})` }, ...brandTree(ids.length).slice(2)]] : [['path', { d: box(high), fill: '#2440b5', transform: 'translate(2 1.600)' }], ['path', { d: box(high), fill: 'none', stroke: INK, 'stroke-width': 3 }], ['path', { d: `M12 ${TOP + 8}H348V${TOP + high - 8}H12Z`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.500 }],
    ['text', { ...label, class: 'n', x: 30, y: TOP + 58, 'font-size': 54 }, String(ids.length)], ['text', { ...label, class: 'w', x: 330, y: TOP + 47, 'font-size': 20, 'text-anchor': 'end' }, words]];
  const el = toDOM(['svg', { viewBox: `0 0 360 ${TOP + high + 4}`, class: 'tray', 'aria-hidden': 'true' }, ['defs', {}, ['clipPath', { id: 'tray-clip' }, ['path', { d: `M0 0H360V${TOP + 4}H0Z` }]]], ['path', { d: `M4 ${TOP}L14 54H346L356 ${TOP}Z`, fill: '#16306f', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }], ['g', { 'clip-path': 'url(#tray-clip)' }, ...ids.map(stick).sort((a, b) => a.back - b.back || a.x - b.x).map(s => s.node)], ...front]);
  const sticks = [...el.querySelectorAll('.st')], n = el.querySelector('.n');
  return { el, update(lit) { sticks.forEach((s, i) => { s.style.transitionDelay = `${i % 9 * 22}ms`; s.classList.toggle('out', !lit.has(s.dataset.id)); }); if (n) n.textContent = lit.size; } };
}
