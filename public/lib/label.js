// Draws a matchbox label for each scholarship, from code. Colours sit slightly off the black outline, like cheap printing.
// Emblems avoid objects that are Indian party symbols (lotus, hand, kite, bicycle, lantern, elephant, broom, key, scales and so on).
export const INK = '#1b1236', PAPER = '#ffffff';
// a and b are the two inks, c the third, t the lettering on dark bars.
export const INKS = {
  red: { a: '#d8341c', b: '#ffc21a', c: '#ffffff', t: '#ffc21a' }, blue: { a: '#2440b5', b: '#ffc21a', c: '#ff9db0', t: '#ffc21a' }, green: { a: '#0b7a5a', b: '#ffc21a', c: '#ffffff', t: '#ffc21a' },
  pink: { a: '#ff9db0', b: '#2440b5', c: '#ffc21a', t: '#ff9db0' }, sky: { a: '#8ed0e2', b: '#d8341c', c: '#ffffff', t: '#8ed0e2' }, night: { a: '#1b1236', b: '#ffc21a', c: '#d8341c', t: '#ffc21a' }, sun: { a: '#ffc21a', b: '#d8341c', c: '#2440b5', t: '#ffc21a' },
};
const n = v => Math.round(v * 100) / 100;
const O = (x, y, r, q = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(q)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(q)} 0 1 0 ${n(-r * 2)} 0Z`;
const R = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
const poly = pts => 'M' + pts.map(p => p.map(n).join(' ')).join('L') + 'Z';
const star = (x, y, r, k = 5, q = .45) => poly(Array.from({ length: k * 2 }, (_, i) => { const t = -Math.PI / 2 + i * Math.PI / k, m = i % 2 ? r * q : r; return [x + m * Math.cos(t), y + m * Math.sin(t)]; }));
const gear = (x, y, r, k) => poly(Array.from({ length: k * 4 }, (_, i) => { const t = (Math.floor(i / 4) + [.0, .14, .5, .64][i % 4] - .32) * 2 * Math.PI / k, m = i % 4 === 1 || i % 4 === 2 ? r : r * .78; return [x + m * Math.sin(t), y - m * Math.cos(t)]; }));

// Each part is [fill, path, outline width]. a and b are inks, p is paper, k is the outline colour, - is no fill.
export const EMBLEMS = {
  gear: [['b', gear(24, 24, 28, 8)], ['p', O(24, 24, 9)], ['a', gear(-13, -13, 42, 10)], ['p', O(-13, -13, 20)], ['b', O(-13, -13, 8)]],
  compasses: [['b', 'M-52 48L-52 2L10 48Z'], ['p', 'M-42 38L-42 22L-20 38Z'], ['-', 'M-34 44A62 62 0 0 0 46 40', 2.5], ['a', 'M-5 -34L6 -30L-20 46L-26 56L-28 44Z'], ['a', 'M-6 -30L5 -34L40 40L42 54L33 45Z'], ['-', 'M-17 16L20 14', 3], ['b', O(0, -36, 11)], ['a', R(-4, -58, 8, 14, 2)]],
  rocket: [['b', 'M-9 26C-20 40 -8 46 -2 60C6 46 20 42 9 26Z'], ['a', 'M-15 2C-34 10 -34 28 -32 36L-13 24Z'], ['a', 'M15 2C34 10 34 28 32 36L13 24Z'], ['p', 'M0 -58C20 -38 20 -4 13 27L-13 27C-20 -4 -20 -38 0 -58Z'], ['a', 'M0 -58C8 -50 13 -42 15 -32L-15 -32C-13 -42 -8 -50 0 -58Z'], ['b', O(0, -13, 8)], ['-', 'M-14 16L14 16', 3], ['k', star(-42, -34, 7, 4, .3), 0], ['k', star(42, -22, 6, 4, .3), 0], ['k', star(36, -50, 4.5, 4, .3), 0]],
  boat: [['b', 'M-58 40Q-48 28 -38 40T-19 40T0 40T19 40T38 40T58 40L58 56L-58 56Z'], ['p', 'M-22 8L0 -44L22 8Z'], ['a', 'M0 -44L22 8L0 8Z'], ['p', 'M-56 6L-22 6L0 26L22 6L56 6L32 40L-32 40Z'], ['a', 'M-56 6L-22 6L0 26L-10 40L-32 40Z'], ['-', 'M34 -34q6 -8 12 0q6 -8 12 0', 3]],
  plane: [['p', 'M56 -42L-58 0L-20 14Z'], ['b', 'M56 -42L-20 14L-16 46Z'], ['a', 'M56 -42L-4 24L-16 46Z'], ['a', 'M56 -42L-4 24L30 42Z'], ['-', 'M-32 38C-42 46 -52 44 -58 52', 3]],
  bird: [['-', 'M-56 40C-20 32 20 36 56 26', 5], ['b', 'M-10 20C-22 36 -30 46 -46 58L-30 56L-24 58C-12 46 0 34 8 24Z'], ['a', 'M6 -52C26 -56 40 -40 36 -20C34 6 18 28 -6 30C-22 24 -24 0 -14 -18C-8 -30 -10 -46 6 -52Z'], ['b', 'M-2 -8C-18 4 -24 20 -20 40C0 34 14 18 12 0C8 -8 4 -10 -2 -8Z'], ['-', 'M-14 26C-4 22 2 14 4 6M-17 14C-10 12 -6 8 -4 2', 2.5], ['p', O(20, -36, 7)], ['k', O(21.5, -36, 3), 0], ['b', 'M33 -44C46 -46 52 -34 44 -22C42 -30 38 -32 34 -30Z'], ['-', 'M6 30L4 38M16 24L18 34', 3]],
  telescope: [['-', 'M4 6L-22 56M4 6L6 58M4 6L34 54', 5], ['p', 'M-56 6L-48 22L-18 8L-26 -8Z'], ['b', 'M-28 -12L-17 12L16 -4L5 -28Z'], ['a', 'M3 -34L17 -3L54 -20L40 -51Z'], ['p', 'M40 -54L46 -57L62 -22L55 -18Z'], ['b', O(4, 6, 6)], ['k', star(-34, -36, 8, 4, .3), 0], ['k', star(-8, -50, 5, 4, .3), 0]],
  satchel: [['-', 'M-18 -30C-18 -54 18 -54 18 -30', 6], ['a', R(-46, -30, 92, 80, 12)], ['b', 'M-46 -18a12 12 0 0 1 12 -12h68a12 12 0 0 1 12 12v18c-14 14 -78 14 -92 0Z'], ['p', R(-30, 22, 60, 20, 4)], ['p', R(-26, 0, 12, 16, 2)], ['p', R(14, 0, 12, 16, 2)]],
  bee: [['p', 'M-4 -10C-30 -54 -58 -40 -48 -18C-42 -6 -22 -4 -4 -10Z'], ['p', 'M4 -10C30 -54 58 -40 48 -18C42 -6 22 -4 4 -10Z'], ['b', 'M0 58C-30 48 -32 4 -14 -12L14 -12C32 4 30 48 0 58Z'], ['k', 'M-23 8L23 8L25 20L-25 20ZM-23 32L23 32L18 43L-18 43Z', 0], ['a', O(0, -20, 14)], ['p', O(-5, -22, 3), 1.5], ['p', O(5, -22, 3), 1.5], ['-', 'M-6 -32C-8 -44 -14 -48 -20 -48M6 -32C8 -44 14 -48 20 -48', 3]],
  bell: [['a', O(0, 42, 9)], ['b', 'M-38 30C-26 14 -30 -8 -22 -24C-14 -40 14 -40 22 -24C30 -8 26 14 38 30Z'], ['a', 'M-25 -14C-24 -34 -10 -38 0 -38C10 -38 24 -34 25 -14Z'], ['p', R(-44, 28, 88, 10, 5)], ['a', R(-6, -58, 12, 22, 5)], ['-', 'M-46 -30C-54 -18 -56 -4 -54 10M46 -30C54 -18 56 -4 54 10', 3.5]],
  pencil: [['b', 'M-50 -38L-38 -50L34 22L22 34Z'], ['p', 'M22 34L34 22L50 50Z'], ['k', 'M50 50L41 46L46 41Z', 0], ['a', 'M-50 -38L-38 -50L-30 -42L-42 -30Z'], ['a', 'M50 -38L38 -50L-34 22L-22 34Z'], ['p', 'M-22 34L-34 22L-50 50Z'], ['k', 'M-50 50L-41 46L-46 41Z', 0], ['b', 'M50 -38L38 -50L30 -42L42 -30Z'], ['-', 'M44 -44L-28 28', 2]],
  signal: [['b', R(-6, -56, 12, 108)], ['a', 'M-6 -46L-54 -56L-54 -38L-6 -26Z'], ['p', 'M-42 -53.5L-34 -52L-34 -33L-42 -35Z'], ['p', R(-12, -30, 24, 26, 3)], ['a', O(0, -17, 7)], ['a', R(-24, 50, 48, 8, 2)], ['-', 'M16 50L16 4M30 50L30 4M16 14L30 14M16 26L30 26M16 38L30 38', 3]],
  medal: [['b', 'M-30 -56L-8 -56L14 -8L-6 2Z'], ['a', 'M30 -56L8 -56L-14 -8L6 2Z'], ['b', O(0, 22, 32)], ['p', O(0, 22, 23)], ['a', star(0, 22, 20, 4, .4)]],
  tiffin: [['-', 'M-24 -34C-24 -58 24 -58 24 -34', 6], ['b', R(-34, -36, 68, 14, 6)], ['a', R(-38, -22, 76, 24, 6)], ['p', R(-38, 2, 76, 24, 6)], ['a', R(-38, 26, 76, 26, 6)], ['b', R(-46, -26, 9, 82, 3)], ['b', R(37, -26, 9, 82, 3)]],
  stethoscope: [['-', 'M-30 -50L-34 -22C-34 0 -4 0 -4 -22L-8 -50M-19 -5L-19 22C-19 58 26 56 28 26L28 12', 13], ['=a', 'M-30 -50L-34 -22C-34 0 -4 0 -4 -22L-8 -50M-19 -5L-19 22C-19 58 26 56 28 26L28 12', 6], ['b', O(28, 0, 17)], ['p', O(28, 0, 8)], ['b', O(-30, -51, 6)], ['b', O(-8, -51, 6)]],
  flask: [['p', 'M-14 -44L-14 -12L-48 44C-52 54 -46 58 -38 58L38 58C46 58 52 54 48 44L14 -12L14 -44Z'], ['a', 'M-31 16C-18 8 -8 24 8 16C18 10 26 12 31 16L48 44C52 54 46 58 38 58L-38 58C-46 58 -52 54 -48 44Z'], ['b', R(-20, -54, 40, 11, 4)], ['p', O(-14, 38, 7)], ['p', O(12, 32, 5)], ['p', O(20, 48, 4)], ['b', O(34, -30, 6)], ['b', O(46, -46, 4)]],
  abacus: [['b', R(-54, -46, 108, 92, 7)], ['p', R(-43, -35, 86, 70, 2)], ['-', 'M-43 -19H43M-43 0H43M-43 19H43', 3], ['a', [[-33, -19], [-20, -19], [20, -19], [33, -19], [-33, 0], [7, 0], [20, 0], [33, 0], [-33, 19], [-20, 19], [-7, 19], [33, 19]].map(([x, y]) => O(x, y, 5.6, 8.2)).join(''), 2.4]],
  book: [['a', 'M-58 -30L0 -20L58 -30V42L0 54L-58 42Z'], ['p', 'M-50 -40C-32 -46 -12 -40 0 -28V42C-12 32 -32 28 -50 33Z'], ['p', 'M50 -40C32 -46 12 -40 0 -28V42C12 32 32 28 50 33Z'], ['-', 'M-40 -25C-28 -28 -18 -25 -10 -19M-40 -9C-28 -12 -18 -9 -10 -3M-40 7C-28 4 -18 7 -10 13M40 -9C28 -12 18 -9 10 -3M40 7C28 4 18 7 10 13', 2.6], ['b', 'M22 -42L36 -43V-14L29 -21L22 -13Z']],
  gem: [['b', 'M-36 -34H36L58 -6L0 56L-58 -6Z'], ['p', 'M-36 -34L-22 -6L0 -34ZM36 -34L22 -6L0 -34Z'], ['a', 'M-22 -6H22L0 56Z'], ['-', 'M-58 -6H58', 3], ['k', star(-48, -46, 8, 4, .3), 0], ['k', star(50, -44, 6, 4, .3), 0]],
};
const WIDTH = JSON.parse('{"0":729,"1":402,"2":665,"3":681,"4":709,"5":668,"6":669,"7":611,"8":706,"9":669,"A":748,"B":752,"C":701,"D":762,"E":626,"F":589,"G":715,"H":772,"I":402,"J":503,"K":802,"L":503,"M":862,"N":735,"O":801,"P":754,"Q":778,"R":774,"S":691,"T":674,"U":772,"V":749,"W":981,"X":749,"Y":795,"Z":658," ":286,",":439,".":439,"-":500,"–":522,"&":970,"’":373,"+":591,"₹":652}');
export const textWidth = t => [...t.toUpperCase()].reduce((a, c) => a + (WIDTH[c] || 750), 0) / 1000;
const fit = (t, w, max) => n(Math.min(max, w / textWidth(t)));
const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };

const COURSE_EMBLEM = [[['mbbs', 'nursing', 'dental', 'ayush', 'alliedhealth', 'pharmacy'], 'stethoscope'], [['engineering', 'computer', 'trade'], 'gear'], [['agriculture', 'veterinary'], 'bee'], [['architecture', 'design'], 'compasses'], [['science'], 'flask']];
function emblemFor(s) {
  const r = s.rules || {}, c = r.courses || [], l = r.levels || [];
  return (COURSE_EMBLEM.find(([k]) => c.length && c.every(x => k.includes(x))) || COURSE_EMBLEM.find(([k]) => k.includes(c[0])))?.[1] || (l.length && l.every(x => /^class/.test(x)) ? 'bell' : l.includes('pg') && !l.includes('ug') ? 'telescope' : ['plane', 'pencil', 'boat', 'rocket'][hash(s.id) % 4]);
}
export function labelSpec(s) {
  const h = hash(s.id), art = s.art || {}, short = (s.short || s.name).toUpperCase();
  return { name: short.length > 26 ? short.slice(0, 25).trim() + '’' : short, money: s.amount ? `₹${Number(s.amount).toLocaleString('en-IN')}${s.amounts || s.from ? '+' : ''}` : null, line: /fee/i.test(s.amountText || '') ? 'FEE HELP' : 'SEE PORTAL', emblem: art.emblem || emblemFor(s), inks: art.inks || Object.keys(INKS)[h % 7], layout: art.layout || 'ABCD'[(h >>> 5) % 4], rays: 12 + (h >>> 9) % 4 * 4 };
}

const OFF = 'translate(1.9 1.5)';
function emblem(key, ink, x, y, k, flip) {
  const fill = f => ({ a: ink.a, b: ink.b, p: PAPER, k: INK })[f];
  return ['g', { transform: `translate(${x} ${y}) scale(${flip ? -k : k} ${k})`, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, ...EMBLEMS[key].flatMap(([f, d, w = 3.2]) =>
    f === '-' ? [['path', { d, fill: 'none', stroke: INK, 'stroke-width': w }]] : f === '=a' ? [['path', { d, fill: 'none', stroke: ink.a, 'stroke-width': w }]] : f === 'k' ? [['path', { d, fill: INK }]]
      : [['path', { d, fill: fill(f), transform: flip ? 'translate(-1.9 1.5)' : OFF }], ['path', { d, fill: 'none', stroke: INK, 'stroke-width': w }]])];
}
const rays = (cx, cy, k, r, fill, id) => ['g', { fill, 'clip-path': `url(#${id})` }, ['path', { transform: OFF, d: Array.from({ length: k }, (_, i) => { const t = i * 2 * Math.PI / k, w = Math.PI / k; return `M${cx} ${cy}L${n(cx + r * Math.sin(t - w / 2))} ${n(cy - r * Math.cos(t - w / 2))}L${n(cx + r * Math.sin(t + w / 2))} ${n(cy - r * Math.cos(t + w / 2))}Z`; }).join('') }]];
const text = (t, x, y, size, fill, anchor = 'middle') => ['text', { x, y, 'font-size': size, fill, 'text-anchor': anchor, 'font-family': 'Vazifa Label, Impact, sans-serif' }, t];
const plate = (d, fill, w = 2.4) => ['g', {}, ['path', { d, fill, transform: OFF }], ['path', { d, fill: 'none', stroke: INK, 'stroke-width': w }]];
const ribbon = (y, h, w) => { const x = (360 - w) / 2; return { tails: poly([[x - 16, y + 7], [x + 14, y + 7], [x + 14, y + h + 7], [x - 16, y + h + 7], [x - 6, y + h / 2 + 7]]) + poly([[x + w + 16, y + 7], [x + w - 14, y + 7], [x + w - 14, y + h + 7], [x + w + 16, y + h + 7], [x + w + 6, y + h / 2 + 7]]), body: R(x, y, w, h) }; };

export function labelTree(s, uid = '') {
  const v = labelSpec(s), ink = INKS[v.inks], id = `v${uid}${hash(s.id).toString(36)}`, dark = v.inks === 'sun' || v.inks === 'pink' || v.inks === 'sky', on = dark ? INK : PAPER, field = R(12, 12, 336, 216);
  const eInk = v.inks === 'sun' ? { a: ink.b, b: ink.a } : v.inks === 'night' ? { a: ink.c, b: ink.b } : v.inks === 'pink' ? { a: ink.b, b: ink.c } : v.inks === 'sky' ? { a: ink.b, b: ink.a } : ink;
  const kids = [['defs', {}, ['clipPath', { id }, ['path', { d: field }]]], ['path', { d: R(0, 0, 360, 240), fill: PAPER }], ['path', { d: field, fill: ink.a, transform: OFF }]];
  const money = v.money, nameSize = (w, m) => fit(v.name, w, m);
  if (v.layout === 'A') { // sunburst, round window, ribbon
    const rb = ribbon(144, 34, Math.min(288, Math.max(150, textWidth(v.name) * 23 + 34)));
    kids.push(rays(180, 84, v.rays, 300, ink.b, id), plate(O(180, 84, 62), PAPER), ['path', { d: O(180, 84, 55), fill: 'none', stroke: INK, 'stroke-width': 1.2 }], emblem(v.emblem, eInk, 180, 84, .76),
      plate(rb.tails, ink.c === '#ffffff' ? ink.b : ink.c), plate(rb.body, PAPER), text(v.name, 180, 169, nameSize(270, 23), INK));
    if (money) kids.push(['path', { d: R(12, 187, 336, 41), fill: INK }], text(money, 180, 219, 32, ink.t)); else kids.push(['path', { d: R(12, 187, 336, 41), fill: INK }], text(v.line, 180, 217, 27, ink.t));
  } else if (v.layout === 'B') { // two emblems facing a shield
    kids.push(['g', { 'clip-path': `url(#${id})` }, ['path', { transform: OFF, fill: ink.b, d: Array.from({ length: 13 }, (_, i) => R(12 + i * 28, 52, 14, 130)).join('') }]],
      ['path', { d: R(12, 12, 336, 42), fill: INK }], text(v.name, 180, 43, nameSize(312, 29), ink.t),
      plate(O(66, 117, 48), PAPER), plate(O(294, 117, 48), PAPER), emblem(v.emblem, eInk, 66, 117, .6), emblem(v.emblem, eInk, 294, 117, .6, true),
      plate('M116 66H244V128C244 158 212 170 180 184C148 170 116 158 116 128Z', PAPER), ['path', { d: 'M123 73H237V127C237 152 208 164 180 176C152 164 123 152 123 127Z', fill: 'none', stroke: INK, 'stroke-width': 1.2 }]);
    if (money) kids.push(text(money, 180, 124, fit(money, 102, 40), INK), ['path', { d: 'M150 136H210', stroke: ink.b === '#ffc21a' ? ink.a : ink.b, 'stroke-width': 4 }]); else kids.push(emblem(v.emblem, eInk, 180, 118, .62));
    kids.push(['path', { d: R(12, 196, 336, 32), fill: ink.a, transform: OFF }], ['path', { d: 'M12 196H348', stroke: INK, 'stroke-width': 2.4 }], money ? ['path', { fill: on, d: Array.from({ length: 11 }, (_, i) => star(30 + i * 30, 212, 7, 4, .34)).join('') }] : text(v.line, 180, 220, 22, on));
  } else if (v.layout === 'C') { // big type on the left, big emblem breaking the frame
    const size = nameSize(188, 27);
    kids.push(rays(262, 122, v.rays, 330, ink.b, id), plate(O(262, 122, 78), PAPER), emblem(v.emblem, eInk, 262, 120, 1.08),
      ['path', { d: R(12, 26, n(textWidth(v.name) * size + 26), 38), fill: INK }], text(v.name, 24, n(45 + size * .35), size, ink.t, 'start'));
    if (money) kids.push(['g', { 'paint-order': 'stroke', stroke: INK, 'stroke-width': 9, 'stroke-linejoin': 'round' }, text(money, 24, 206, fit(money, 232, 52), PAPER, 'start')]); else kids.push(['g', { 'paint-order': 'stroke', stroke: INK, 'stroke-width': 8, 'stroke-linejoin': 'round' }, ...v.line.split(' ').map((w, i) => text(w, 24, 172 + i * 40, fit(w, 150, 40), PAPER, 'start'))]);
  } else { // arch window between two pillars
    kids.push(['path', { fill: ink.b, transform: OFF, d: R(12, 12, 60, 216) + R(288, 12, 60, 216) }], ['path', { fill: INK, d: Array.from({ length: 7 }, (_, i) => star(42, 34 + i * 29, 8, 4, .34) + star(318, 34 + i * 29, 8, 4, .34)).join('') }],
      ['path', { d: 'M72 12V228M288 12V228', stroke: INK, 'stroke-width': 2.4 }],
      plate('M104 148V84C104 58 128 56 140 42C152 30 168 32 180 18C192 32 208 30 220 42C232 56 256 58 256 84V148Z', PAPER), emblem(v.emblem, eInk, 180, 95, .8),
      ['path', { d: R(72, 148, 216, 34), fill: INK }], text(v.name, 180, 173, nameSize(200, 24), ink.t));
    if (money) kids.push(text(money, 180, 217, fit(money, 200, 36), on)); else kids.push(text(v.line, 180, 213, 24, on));
  }
  kids.push(['path', { d: field, fill: 'none', stroke: INK, 'stroke-width': 3 }]);
  return ['svg', { viewBox: '0 0 360 240', class: 'label', 'aria-hidden': 'true', xmlns: 'http://www.w3.org/2000/svg' }, ...kids];
}
// The app's own label, for the first screen and the share picture.
export function brandTree(count) {
  const red = INKS.red.a, sun = INKS.red.b, blue = INKS.blue.a, field = R(12, 12, 336, 216), id = 'vbrand', small = 'SCHOLARSHIP MATCHES', full = `CONTENTS ${count}`;
  return ['svg', { viewBox: '0 0 360 240', class: 'label', 'aria-hidden': 'true', xmlns: 'http://www.w3.org/2000/svg' }, ['defs', {}, ['clipPath', { id }, ['path', { d: field }]]], ['path', { d: R(0, 0, 360, 240), fill: PAPER }], ['path', { d: field, fill: blue, transform: OFF }],
    rays(180, 122, 24, 320, sun, id), ['path', { d: R(12, 12, 336, 40), fill: INK }], text(small, 180, 40, fit(small, 300, 23), sun),
    plate(O(180, 121, 63, 63), PAPER), ['path', { d: 'M12 84H348V158H12Z', fill: red, transform: OFF }], ['path', { d: 'M12 84H348M12 158H348', stroke: INK, 'stroke-width': 3 }], ['path', { d: 'M12 90.5H348M12 151.5H348', stroke: PAPER, 'stroke-width': 1.6 }],
    ['g', { 'paint-order': 'stroke', stroke: INK, 'stroke-width': 8, 'stroke-linejoin': 'round' }, text('VAZIFA', 180, 144, 66, PAPER)],
    ['path', { d: R(12, 188, 336, 40), fill: INK }], text(full, 180, 217, 26, sun), ['path', { d: star(60, 208, 8, 4, .34) + star(300, 208, 8, 4, .34), fill: PAPER }], ['path', { d: field, fill: 'none', stroke: INK, 'stroke-width': 3 }]];
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const toMarkup = t => typeof t === 'string' ? esc(t) : `<${t[0]}${Object.entries(t[1]).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${t.slice(2).map(toMarkup).join('')}</${t[0]}>`;
export function toDOM(t) { if (typeof t === 'string') return document.createTextNode(t); const e = document.createElementNS('http://www.w3.org/2000/svg', t[0]); for (const [k, v] of Object.entries(t[1])) if (k !== 'xmlns') e.setAttribute(k, v); e.append(...t.slice(2).map(toDOM)); return e; }
