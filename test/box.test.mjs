import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTIONS, questionsFor, stillLit, countText } from '../public/lib/box.js';
import { burnt, strikeAt, LIGHTS_AT } from '../public/lib/stick.js';
import { rank, LEVELS, CATEGORIES, GENDERS } from '../public/lib/match.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('./fixtures/list.json', import.meta.url))), TODAY = '2026-12-22';

test('the box starts full: nothing is ruled out before the first answer', () => assert.equal(stillLit(all, { flags: null }, TODAY).size, all.length));
test('every answer can only take sticks away, and the end matches the real results', () => {
  const answers = { level: 'ug', course: 'engineering', year: 1, state: 'Karnataka', gender: 'female', category: 'General', income: 290000, flags: [] }, p = { flags: null }; let before = all.length;
  for (const q of questionsFor(answers)) { p[q.key] = answers[q.key]; const n = stillLit(all, p, TODAY).size; assert.ok(n <= before, q.key); before = n; }
  assert.deepEqual([...stillLit(all, answers, TODAY)].sort(), rank(all, answers, TODAY).map(r => r.s.id).sort()); assert.ok(before >= 3 && before < 15, String(before));
});
test('school students are not asked about a college course or year', () => {
  assert.deepEqual(questionsFor({ level: 'class10' }).map(q => q.key), ['level', 'state', 'gender', 'category', 'income', 'flags']);
  assert.deepEqual(questionsFor({ level: 'ug' }).map(q => q.key), ['level', 'course', 'year', 'state', 'gender', 'category', 'income', 'flags']);
  assert.ok(QUESTIONS.every(q => q.ask.endsWith('?') || q.type === 'many'));
});
test('closed scholarships are not in the box', () => assert.equal(stillLit([{ id: 'x', deadline: '2026-01-01', rules: {} }], { flags: null }, TODAY).size, 0));

test('the deadline match burns down as the last date nears, and is never fully gone while it is open', () => {
  assert.equal(burnt(60), 0); assert.equal(burnt(30), 0); assert.ok(burnt(9) > burnt(20) && burnt(1) > burnt(9)); assert.ok(burnt(0) < 1); assert.equal(burnt(-1), 1); assert.equal(burnt(null), 0);
});
test('the save match lights only after a real strike to the right', () => {
  assert.equal(strikeAt(0, 200), 0); assert.equal(strikeAt(-80, 200), 0); assert.equal(strikeAt(100, 200), .5); assert.equal(strikeAt(900, 200), 1); assert.ok(LIGHTS_AT > .4 && LIGHTS_AT < .9);
});
test('the quiz asks about disability, so nobody is told that a scholarship for someone else fits them', () => {
  for (const level of Object.keys(LEVELS)) assert.ok(questionsFor({ level }).at(-1).options({ level }).some(([k]) => k === 'disability'), level);
  assert.deepEqual(rank(all, { level: 'class11', state: 'Delhi', gender: 'male', category: 'General', income: 200000, flags: [] }, TODAY).map(r => r.s.id), []);
  // Once the quiz is done, only marks, the kind of school and age can still be open questions.
  for (const level of Object.keys(LEVELS)) for (const category of CATEGORIES) for (const gender of Object.keys(GENDERS)) for (const r of rank(all, { level, category, gender, year: 1, course: 'engineering', state: 'Karnataka', income: 200000, flags: [] }, TODAY))
    for (const c of r.m.checks) if (c.result === 'unknown') assert.match(c.key, /^(marks|school|age)/, `${r.s.id} asks for ${c.label}`);
});
test('only students who could use it are asked about an offer from abroad', () => {
  const { scholarships: now } = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url))), asks = p => questionsFor(p).at(-1).options(p, now).some(([k]) => k === 'abroadOffer'); assert.equal(asks({ level: 'pg', state: 'Odisha', category: 'SC' }), true); assert.equal(asks({ level: 'class9', state: 'Odisha', category: 'SC' }), false); assert.equal(asks({ level: 'pg', state: 'Odisha', category: 'General' }), false); assert.equal(asks({ level: 'pg', state: 'Goa', category: 'SC' }), false);
});
test('the count of questions is only shown once we know how many there are', () => { assert.equal(countText({}, 0), 'Question 1'); assert.equal(countText({ level: 'ug' }, 1), 'Question 2 of 8'); assert.equal(countText({ level: 'class10' }, 1), 'Question 2 of 6'); });
