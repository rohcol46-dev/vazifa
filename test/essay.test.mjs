import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as essay from '../public/lib/essay.js';
const { buildMessages, checkDraft, outline } = essay;

const profile = { name: 'Asha Patil', level: 'ug', year: 1, course: 'engineering', state: 'Maharashtra', income: 350000, marks12: 82,
  story: { family: 'My father drives an auto. My mother stitches blouses at home.', proud: 'I taught maths to 6 children in my lane.', goal: 'I want to work on water pumps for farms.', need: '' } };
const scholarship = { name: 'Pragati', provider: 'AICTE', amountText: '₹50,000 a year' };
const args = { profile, scholarship, question: 'Why do you need this scholarship?', words: 200, language: 'English' };

test('the prompt carries the real question, the word limit and only the student\'s own facts', () => {
  const m = buildMessages(args); const all = m.map(x => x.content).join('\n');
  for (const s of ['Why do you need this scholarship?', '200', 'My father drives an auto', '82']) assert.ok(all.includes(s), s);
  assert.match(m[0].content, /never invent/i);
  assert.ok(!/undefined|null|NaN/.test(all));
});

test('identity numbers and contact details are never sent to the AI', () => {
  const m = buildMessages({ ...args, profile: { ...profile, phone: '9876543210', email: 'a@b.in', address: '12 Shivaji Road', dob: '2008-01-02' } });
  const all = JSON.stringify(m);
  for (const s of ['9876543210', 'a@b.in', 'Shivaji', '2008-01-02']) assert.ok(!all.includes(s), s);
});

test('numbers the student never gave are flagged as possibly invented', () => {
  const r = checkDraft('I scored 82% and taught 6 children. My mother earns ₹1,120 a month and I won 3 medals. The award of ₹50,000 would help.', args);
  assert.deepEqual(r.invented, ['1,120', '3']);
});

test('number words, lakh amounts and Hindi digits are understood', () => {
  assert.deepEqual(checkDraft('Our income is 3.5 lakh and I taught ६ children.', args).invented, []);
  assert.deepEqual(checkDraft('My three sisters depend on me.', args).invented, ['three']);
});

test('gaps the student must fill in are listed and words are counted', () => {
  const r = checkDraft('I need [your hostel cost] this year.', args);
  assert.deepEqual(r.gaps, ['[your hostel cost]']);
  assert.equal(r.words, 7);
});

test('with no AI available, the outline still uses the student\'s own words and marks gaps', () => {
  const t = outline(args);
  assert.ok(t.includes('My father drives an auto'));
  assert.ok(t.includes('['));
  assert.deepEqual(checkDraft(t, args).invented, []);
});

test('tells the AI to copy numbers exactly and not to guess about the family', () => {
  const [sys] = buildMessages({ profile: { level: 'ug', story: {} }, scholarship: { name: 'X', provider: 'Y', amountText: '₹1' }, question: 'Why?', words: 100, language: 'English' });
  assert.match(sys.content, /copy every number exactly/i);
  assert.match(sys.content, /do not guess/i);
});

test('asks for Indian languages in their own script, with the right gender for grammar', () => {
  const a = { profile: { level: 'ug', gender: 'female', story: {} }, scholarship: { name: 'X', provider: 'Y', amountText: '₹1' }, question: 'Why?', words: 100 };
  const [sys, user] = buildMessages({ ...a, language: 'Hindi' });
  assert.match(sys.content, /Devanagari/); assert.match(user.content, /female/i);
  assert.match(buildMessages({ ...a, language: 'Tamil' })[0].content, /Tamil script/);
  assert.doesNotMatch(buildMessages({ ...a, language: 'English' })[0].content, /script/);
});

test('catches worn-out phrases and says what to write instead', () => {
  const { cliches } = essay, found = cliches('Since childhood I have been hardworking. Due to financial constraints I want to make my parents proud and have a bright future.');
  assert.deepEqual(found.map(c => c.phrase.toLowerCase()), ['since childhood', 'hardworking', 'financial constraints', 'make my parents proud', 'bright future']); assert.ok(found.every(c => c.tip.length > 15));
  assert.deepEqual(cliches('I taught maths to six children in my lane every evening for a year.'), []);
});
