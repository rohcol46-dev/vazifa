import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { labelSpec, labelTree, toMarkup, textWidth, INKS, INK } from '../public/lib/label.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url)));
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const texts = t => typeof t === 'string' ? [] : [...(t[0] === 'text' ? [{ ...t[1], text: t.slice(2).join('') }] : []), ...t.slice(2).flatMap(texts)];

test('the same scholarship always gets the same label', () => {
  for (const s of all) assert.deepEqual(labelTree(s), labelTree(s));
  assert.ok(new Set(all.map(s => { const v = labelSpec(s); return v.emblem + v.inks + v.layout; })).size >= 28, 'labels should not look alike');
});
test('labels show the short name and the money, and never claim an amount we do not know', () => {
  const words = s => texts(labelTree(s)).map(t => t.text).join(' ');
  assert.match(words(all.find(s => s.id === 'nsp-yasasvi-school')), /YASASVI SCHOOLS.*₹1,25,000/);
  assert.match(words(all.find(s => s.id === 'ffe')), /FEE HELP/); assert.match(words(all.find(s => s.id === 'nsp-police-pmss')), /SEE PORTAL/);
});
test('lettering fits inside the label', () => {
  for (const s of all) for (const t of texts(labelTree(s))) { const w = textWidth(t.text) * t['font-size'], x = t['text-anchor'] === 'start' ? t.x : t.x - w / 2; assert.ok(x >= 8 && x + w <= 352, `${s.id}: ${t.text}`); assert.ok(t['font-size'] >= 13, `${s.id}: ${t.text} is tiny`); }
});
test('lettering on the dark bars is readable in every ink set', () => { for (const [k, v] of Object.entries(INKS)) assert.ok(ratio(v.t, INK) >= 7, `${k} ${ratio(v.t, INK)}`); });
test('an unknown scholarship still gets a label, and its name cannot inject markup', () => {
  const m = toMarkup(labelTree({ id: 'new', name: '<script>alert(1)</script>"&', amount: 5000, rules: {} }));
  assert.ok(!m.includes('<script')); assert.match(m, /^<svg[\s\S]*<\/svg>$/);
});
