import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { search, reasons, tally } from '../public/lib/why.js';
import { evaluate, rank } from '../public/lib/match.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('./fixtures/list.json', import.meta.url))), TODAY = '2026-12-22', ids = q => search(all, q).map(s => s.id);
const boy = { level: 'class11', state: 'Delhi', gender: 'male', category: 'General', income: 200000, flags: [] };

test('search finds a scholarship by its name, its giver or a plain word, in any order and any case', () => {
  assert.ok(ids('pragati').includes('nsp-pragati-degree')); assert.ok(ids('PREMJI azim').includes('apf-girls')); assert.ok(ids('federal bank').includes('federal-hormis'));
  assert.ok(ids('girls').includes('nsp-pragati-degree') && ids('girls').includes('apf-girls')); assert.ok(!ids('girls').includes('nsp-csss'));
  assert.ok(ids('disability').includes('nsp-saksham-degree')); assert.ok(ids('mbbs').includes('federal-hormis')); assert.ok(ids('assam').includes('nsp-ishan-uday')); assert.ok(ids('class 9').includes('sc-pre-matric')); assert.ok(ids('polytechnic').includes('nsp-pragati-diploma'));
});
test('an empty search shows everything, nonsense shows nothing, and odd characters are harmless', () => {
  assert.equal(search(all, '').length, all.length); assert.equal(search(all, '   ').length, all.length); assert.deepEqual(ids('zzqx'), []); for (const q of ['(', '[a', '\\', '.*', '<b>']) assert.ok(Array.isArray(ids(q)), q);
});
test('each one that does not fit says which rule stops it, in plain words', () => {
  const why = (id, p) => { const s = all.find(x => x.id === id); return reasons(evaluate(s, p, TODAY)); };
  assert.deepEqual(why('nsp-csss', { ...boy, level: 'ug' }), []); assert.match(why('sc-post-matric', boy).join(' '), /SC/); assert.match(why('nsp-pragati-degree', { ...boy, level: 'ug', year: 1, course: 'engineering' }).join(' '), /female/i);
  const situation = why('nsp-police-pmss', { ...boy, level: 'ug' }).join(' '); assert.match(situation, /only if/i); assert.match(situation, /police/); assert.doesNotMatch(situation, /undefined/);
});
test('a long list of states is not read out in full', () => {
  const s = { id: 'x', rules: { states: ['Assam', 'Bihar', 'Delhi', 'Goa', 'Kerala', 'Punjab'] } }, [text] = reasons(evaluate(s, { state: 'Odisha' }, TODAY)); assert.ok(text.length < 60, text); assert.match(text, /6 states/); assert.match(reasons(evaluate({ id: 'y', rules: { states: ['Assam', 'Goa'] } }, { state: 'Odisha' }, TODAY))[0], /Assam, Goa/);
});
test('the count of reasons covers every scholarship that dropped out, once each', () => {
  for (const p of [boy, { ...boy, level: 'phd' }, { ...boy, level: 'ug', year: 1, course: 'arts', category: 'SC', gender: 'female' }]) {
    const t = tally(all, p, TODAY), fit = rank(all, p, TODAY).length; assert.equal(t.reduce((a, r) => a + r.n, 0), all.length - fit); assert.ok(t.every(r => r.n > 0 && r.text && !/undefined/.test(r.text))); assert.deepEqual(t.map(r => r.n), t.map(r => r.n).toSorted((a, b) => b - a));
  }
  const words = tally(all, boy, TODAY).map(r => r.text).join('. '); assert.match(words, /another class or course/i); assert.match(words, /categor/i);
});
test('closed ones are counted as closed, not as a rule the student breaks', () => {
  const t = tally([{ id: 'x', deadline: '2026-01-01', rules: {} }], boy, TODAY); assert.equal(t.length, 1); assert.match(t[0].text, /closed/i);
});
