import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pick } from '../extension/keep.js';
const store = x => JSON.stringify(x), full = { profile: { name: 'Asha Patil', state: 'Maharashtra', level: 'ug', income: 250000, marks12: 84, flags: ['orphan'], story: { need: 'private story' }, disability: 40, extra: 'x' }, saved: { a: { status: 'todo', drafts: [{ q: 'Why?', text: 'Because.' }] }, b: {} } };

test('the extension copies only what forms ask for, never the story or special situations', () => {
  const r = pick(store(full)); assert.deepEqual(r.profile, { name: 'Asha Patil', state: 'Maharashtra', income: 250000, marks12: 84 }); assert.deepEqual(r.answers, [{ q: 'Why?', text: 'Because.' }]); assert.ok(!store(r).includes('private story'));
});
test('it copies nothing from a page without a profile or with damaged data', () => {
  for (const x of [null, '', '{bad', '[]', '1', store({}), store({ profile: {} }), store({ profile: { flags: [] } })]) assert.equal(pick(x), null, String(x));
});
test('a tampered page cannot store odd values or huge texts', () => {
  const r = pick(store({ profile: { name: 'x'.repeat(5000), email: { a: 1 }, phone: ['1'], income: 'lots', __proto__: { state: 'y' }, category: 'OBC' }, saved: { a: { drafts: [{ q: 1, text: 'x' }, { q: 'ok', text: 'y'.repeat(1e6) }, null] } } }));
  assert.equal(r.profile.name.length, 300); assert.ok(!('email' in r.profile) && !('phone' in r.profile) && !('income' in r.profile)); assert.equal(r.answers.length, 1); assert.ok(r.answers[0].text.length <= 20000);
});
test('the store listing text is short enough, and every file the popup needs is in the folder', () => {
  const at = f => new URL(`../extension/${f}`, import.meta.url), m = JSON.parse(readFileSync(at('manifest.json'))); assert.ok(m.description.length <= 132, String(m.description.length)); assert.ok(m.name.length <= 45);
  for (const f of [...readFileSync(at('popup.html'), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)].map(x => x[1])) assert.ok(readFileSync(at(f)).length, f);
  for (const f of [...readFileSync(at('popup.js'), 'utf8').matchAll(/'([\w./-]+\.js)'/g)].map(x => x[1])) assert.ok(readFileSync(at(f)).length, f);
});
test('a guessed income is not typed into a form', () => { const p = x => pick(store({ profile: { name: 'A', income: 300000, ...x } })).profile; assert.ok(!('income' in p({ incomeGuess: true }))); assert.equal(p({}).income, 300000); });
