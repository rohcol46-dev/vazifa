import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qr } from '../public/lib/qr.js';
import { pack, unpack, packed, slug } from '../public/lib/pack.js';
import { onlyNow } from '../public/lib/once.js';
import { foldTree, choose, SHEET } from '../public/lib/fold.js';
import { toMarkup } from '../public/lib/label.js';
import { STATES, LEVELS, COURSES } from '../public/lib/match.js';
const all = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url), 'utf8')).scholarships, by = id => all.find(s => s.id === id), TODAY = '2026-12-22';

/* ---------- QR code: read back by a small reader written only for this test ---------- */
const BLOCKS = { 1: [10, [16]], 2: [16, [28]], 3: [26, [44]], 4: [18, [32, 32]], 5: [24, [43, 43]], 6: [16, [27, 27, 27, 27]], 7: [18, [31, 31, 31, 31]], 8: [22, [38, 38, 39, 39]], 9: [22, [36, 36, 36, 37, 37]], 10: [26, [43, 43, 43, 43, 44]] };
const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = a << 1 ^ (a & 128 ? 0x11d : 0); } return r; };
function readQR(m) {
  const n = m.length, v = (n - 17) / 4, [ec, sizes] = BLOCKS[v], a = ALIGN[v];
  const fixed = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (v > 6 && ((r < 6 && c >= n - 11 && c < n - 8) || (c < 6 && r >= n - 11 && r < n - 8))) || a.some(y => a.some(x => !((y === 6 && x === 6) || (y === 6 && x === n - 7) || (y === n - 7 && x === 6)) && Math.abs(r - y) < 3 && Math.abs(c - x) < 3));
  const f = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]].reduce((x, [r, c]) => x << 1 | m[r][c], 0) ^ 0x5412;
  assert.equal(f >> 13, 0, 'middle level of repair'); const k = f >> 10 & 7, MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2][k];
  const bits = []; let up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) for (const x of [c, c - 1]) { const r = up ? n - 1 - i : i; if (!fixed(r, x)) bits.push(m[r][x] ^ !MASK(r, x)); } up = !up; }
  const words = Array.from({ length: bits.length >> 3 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((x, b) => x << 1 | b, 0)), data = sizes.map(() => []), fix = sizes.map(() => []); let at = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((s, j) => { if (i < s) data[j].push(words[at++]); }); for (let i = 0; i < ec; i++) sizes.forEach((_, j) => fix[j].push(words[at++]));
  data.forEach((d, j) => { let root = 1; for (let i = 0; i < ec; i++) { assert.equal([...d, ...fix[j]].reduce((x, w) => mul(x, root) ^ w, 0), 0, `block ${j} can be repaired`); root = mul(root, 2); } });
  const s = data.flat().flatMap(w => Array.from({ length: 8 }, (_, i) => w >> 7 - i & 1)), num = (from, len) => s.slice(from, from + len).reduce((x, b) => x << 1 | b, 0), w = v > 9 ? 16 : 8; assert.equal(num(0, 4), 4); const len = num(4, w);
  return new TextDecoder().decode(Uint8Array.from({ length: len }, (_, i) => num(4 + w + i * 8, 8)));
}
test('the QR code can be read back, whatever its size', () => {
  for (const t of ['a', 'https://someone.github.io/vazifa/#box/class11.odisha', 'https://example.org/₹/हिन्दी', ...[14, 15, 26, 42, 62, 84, 106, 122, 152, 180, 213].map(k => 'x'.repeat(k))]) assert.equal(readQR(qr(t)), t);
  const m = qr('a'); assert.equal(m.length, 21); assert.deepEqual(m[0].slice(0, 8), [1, 1, 1, 1, 1, 1, 1, 0]); assert.equal(m[13][8], 1, 'the module that is always dark'); assert.throws(() => qr('x'.repeat(214)), /long/);
});

/* ---------- A box packed for a class ---------- */
test('a class box carries only class, course, year and state, and comes back the same', () => {
  for (const level of Object.keys(LEVELS)) for (const state of STATES) assert.deepEqual(unpack(pack({ level, state })), { level, state });
  for (const course of Object.keys(COURSES)) assert.deepEqual(unpack(pack({ level: 'ug', state: 'Goa', course, year: 2 })), { level: 'ug', state: 'Goa', course, year: 2 });
  assert.equal(pack({ level: 'class11', state: 'Odisha', name: 'Asha', category: 'SC', income: 5, gender: 'female', flags: ['orphan'] }), 'class11.odisha'); assert.match(pack({ level: 'ug', state: 'Dadra and Nagar Haveli and Daman and Diu', course: 'socialwork', year: 1 }), /^[a-z0-9.-]+$/);
  assert.equal(new Set(STATES.map(slug)).size, STATES.length);
});
test('a damaged or invented box address opens nothing, and a year or course that cannot be is dropped', () => {
  for (const t of ['', undefined, 'x', 'odisha', '<img>', 'class11.atlantis.__proto__', 'constructor']) { const r = unpack(t); if (t?.startsWith('class11')) assert.deepEqual(r, { level: 'class11' }); else assert.equal(r, null, String(t)); }
  assert.deepEqual(unpack('class11.odisha.engineering.3'), { level: 'class11', state: 'Odisha' }); assert.deepEqual(unpack('diploma.goa.9'), { level: 'diploma', state: 'Goa' });
});
test('the poster lists only what somebody in that class could still get, soonest first', () => {
  const r = packed(all, { level: 'class11', state: 'Odisha' }, TODAY), ids = r.map(x => x.s.id); assert.ok(ids.includes('odisha-junior-merit') && ids.includes('odisha-pathani-samanta')); assert.ok(!ids.includes('nsp-csss') && !ids.includes('wb-kanyaratna'));
  assert.ok(r.every(x => x.who.length > 3 && x.when.length > 3)); const d = r.map(x => x.s.deadline || '9'); assert.deepEqual(d, d.toSorted()); assert.match(r.find(x => x.s.id === 'nsp-yasasvi-school').who, /OBC/);
  assert.equal(packed(all, { level: 'class11', state: 'Odisha' }, '2027-01-16').some(x => x.s.id === 'odisha-junior-merit'), false, 'a closed one is gone');
});

test('when the poster is short of room, what suits the fewest students goes first', () => {
  const r = packed(all, { level: 'class11', state: 'Odisha' }, TODAY), few = id => r.find(x => x.s.id === id).few; assert.ok(few('odisha-junior-merit') < few('sc-post-matric')); assert.ok(few('sc-post-matric') < few('nsp-nmms')); assert.ok(few('nsp-disability-post-matric') < few('nsp-labour-post-matric'));
});

/* ---------- Now or never ---------- */
const girl = { level: 'ug', year: 1, course: 'engineering', gender: 'female', category: 'OBC', state: 'Maharashtra', income: 200000, flags: [], marks12: 84 };
test('a scholarship only for first years is now or never in year 1, and one for every year is not', () => {
  assert.match(onlyNow(by('nsp-pragati-degree'), girl), /year 2/i); assert.equal(onlyNow(by('nsp-csss'), girl), null); assert.equal(onlyNow(by('obc-post-matric'), girl), null);
  assert.equal(onlyNow(by('nsp-pragati-degree'), { ...girl, year: 2 }), null, 'already too late, so there is nothing to warn about'); assert.match(onlyNow(by('nsp-pragati-degree'), { ...girl, year: 2, flags: ['lateral'] }), /year 3/i);
});
test('school years and ages count too', () => {
  const p = { level: 'class11', gender: 'female', category: 'SC', state: 'Odisha', income: 100000, marks10: 80, flags: [] };
  assert.match(onlyNow(by('odisha-junior-merit'), p), /Class 12/); assert.equal(onlyNow(by('sc-post-matric'), p), null); assert.match(onlyNow(by('sc-pre-matric'), { ...p, level: 'class10' }), /Class 10/); assert.equal(onlyNow(by('sc-pre-matric'), { ...p, level: 'class9' }), null);
  assert.equal(onlyNow(by('sc-post-matric'), { ...p, level: 'class12' }), null); const wb = { ...p, state: 'West Bengal', level: 'class12' }; assert.match(onlyNow(by('wb-kanyaratna'), { ...wb, dob: '2008-06-01' }, TODAY), /age/i); assert.equal(onlyNow(by('wb-kanyaratna'), { ...wb, dob: '2010-06-01' }, TODAY), null);
});
test('nothing is claimed when the year is not known, or in the last year', () => { assert.equal(onlyNow(by('nsp-pragati-degree'), { ...girl, year: undefined }), null); assert.equal(onlyNow(by('nsp-csss'), { ...girl, year: 5 }), null); assert.equal(onlyNow(by('icai-ca'), { level: 'professional', flags: [] }), null); });

/* ---------- The paper matchbox ---------- */
test('the paper box fits on A4 inside the edge that printers leave white, and holds the matches', () => {
  const [w, h] = SHEET; assert.ok(w <= 190 && h <= 277); const list = all.slice(0, 13).map(s => ({ s, when: 'Last date 31 Dec 2026' })), t = toMarkup(foldTree({ matches: list, papers: ['Income certificate'], name: 'Asha' }));
  assert.match(t, new RegExp(`viewBox="0 0 ${w} ${h}"`)); assert.equal((t.match(/class="paper-match"/g) || []).length, 13); assert.match(t, /Asha/); assert.match(t, /Income certificate/); assert.doesNotMatch(t, /NaN|undefined/);
});
test('the box holds the forms still to send, soonest first, and at most what fits', () => {
  const P = { ...girl, income: 200000 }, saved = { 'nsp-csss': { status: 'todo' }, 'obc-post-matric': { status: 'applied' }, 'federal-hormis': { status: 'todo' } };
  assert.deepEqual(choose(all, P, saved, TODAY).map(x => x.s.id).toSorted(), ['federal-hormis', 'nsp-csss']); const free = choose(all, P, {}, TODAY); assert.ok(free.length > 2 && free.length <= 13); assert.ok(free.every(x => x.when)); assert.deepEqual(choose(all, P, { 'nsp-csss': { status: 'todo' } }, '2027-02-01'), [], 'closed ones stay out');
});
test('a name or a scholarship name cannot break the drawing', () => { const t = toMarkup(foldTree({ matches: [{ s: { ...all[0], short: '<b>&' }, when: '"x"' }], papers: [], name: '<script>' })); assert.doesNotMatch(t, /<script|<b>/); });
