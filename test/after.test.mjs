import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterSteps, letter, office, statusText } from '../public/lib/after.js';
import { stepTree } from '../public/lib/stick.js';
import { nextStep } from '../public/lib/next.js';
import { evaluate } from '../public/lib/match.js';
import { toICS, againICS } from '../public/lib/plan.js';

const TODAY = '2026-12-22', csss = { id: 'c', name: 'Central Sector Scheme', short: 'CSSS', nspName: 'C', url: 'https://x.in', opened: '2026-06-01', deadline: '2026-12-31', verifyBy: '2027-01-15', fixBy: '2027-01-15', finalBy: '2027-01-31', docs: ['Income certificate'], rules: {} };
const bank = { id: 'b', name: 'Bank Scholarship', short: 'Bank', url: 'https://y.in', deadline: '2026-12-31', docs: ['Income certificate'], rules: {} };
const item = (s, status, today = TODAY) => ({ s, status, m: evaluate(s, { flags: [] }, today) }), next = (list, more = {}) => nextStep({ list, have: ['Income certificate'], today: TODAY, level: 'ug', ...more });

test('after applying on the national portal, the college has to verify the form, and the steps say by when', () => {
  const steps = afterSteps(csss, 'applied', 'ug'); assert.deepEqual(steps.map(s => [s.key, s.state]), [['sent', 'done'], ['college', 'now'], ['office', 'later'], ['paid', 'later']]);
  assert.match(steps[1].text, /15 Jan 2027/); assert.match(steps[1].text, /college/i); assert.match(steps[2].text, /31 Jan 2027/); assert.match(steps[2].text, /defective/i); assert.match(steps[3].text, /Aadhaar/); assert.match(steps[3].link.url, /^https:\/\/pfms\.nic\.in\//);
  assert.deepEqual(afterSteps(csss, 'verified', 'ug').map(s => s.state), ['done', 'done', 'now', 'later']); assert.deepEqual(afterSteps(csss, 'won', 'ug').map(s => s.state), ['done', 'done', 'done', 'now']);
  assert.deepEqual(afterSteps(csss, 'todo', 'ug').map(s => s.state), ['later', 'later', 'later', 'later']); assert.deepEqual(afterSteps(csss, 'lost', 'ug'), []);
});
test('a school student is told to ask the school', () => { assert.equal(office('class11'), 'school'); assert.equal(office('ug'), 'college'); assert.equal(office('iti'), 'institute'); assert.match(afterSteps(csss, 'applied', 'class11')[1].text, /school/); });
test('a scholarship that is not on the national portal gets no made-up verification step', () => {
  const steps = afterSteps(bank, 'applied', 'ug'); assert.deepEqual(steps.map(s => s.key), ['sent', 'answer', 'paid']); assert.doesNotMatch(JSON.stringify(steps), /verif|undefined|null/i);
});
test('without a date from the portal, no date is made up', () => { const { verifyBy, fixBy, finalBy, ...bare } = csss; assert.doesNotMatch(JSON.stringify(afterSteps(bare, 'applied', 'ug')), /undefined|null|NaN|\bby \./); });

test('the next step after applying is to get the form verified', () => {
  const n = next([item(csss, 'applied')]); assert.equal(n.kind, 'verify'); assert.match(n.title, /college/i); assert.match(n.title, /CSSS/); assert.match(n.text, /15 Jan 2027/);
});
test('a last date close by comes first, then the verification, then everything else', () => {
  assert.equal(next([item(csss, 'applied'), item({ ...bank, deadline: '2026-12-24' }, 'todo')]).kind, 'apply');
  assert.equal(next([item(csss, 'applied'), item({ ...bank, deadline: '2027-03-31' }, 'todo')]).kind, 'verify', 'the verification ends first');
  assert.equal(next([item({ ...csss, verifyBy: '2027-04-15' }, 'applied'), item({ ...bank, deadline: '2027-01-20' }, 'todo')]).kind, 'apply');
});
test('once verified there is nothing to do but watch, and a missed verification is said plainly', () => {
  const w = next([item(csss, 'verified')]); assert.equal(w.kind, 'wait'); assert.match(w.text, /31 Jan 2027/); assert.match(w.text, /15 Jan 2027/);
  const late = nextStep({ list: [item(csss, 'applied', '2027-01-20')], have: [], today: '2027-01-20', level: 'ug' }); assert.equal(late.kind, 'verify'); assert.match(late.text, /ended on 15 Jan 2027/);
});
test('a scheme that is not open yet in this state is never "apply now"', () => { const n = next([item({ ...bank, deadline: null, soon: true }, 'todo')]); assert.equal(n.kind, 'wait'); assert.match(n.text, /not open yet/i); });
test('applied to a scholarship elsewhere: nothing more is asked', () => assert.equal(next([item(bank, 'applied')]).kind, 'done'));

test('the note to the college office has the facts they need, and gaps are shown as gaps', () => {
  const t = letter(csss, { name: 'Asha Patil', courseName: 'BTech Computer', year: 1, level: 'ug' }, 'MH2026001'); for (const w of ['Central Sector Scheme', 'MH2026001', '15 Jan 2027', 'Asha Patil', 'BTech Computer']) assert.ok(t.includes(w), w);
  const bare = letter(csss, { level: 'class11' }, ''); assert.doesNotMatch(bare, /undefined|null/); assert.match(bare, /_{4,}/); assert.match(bare, /verify/i);
});
test('the calendar warns before the verification ends, but only for forms already sent', () => {
  const ics = toICS([{ ...csss, applied: true }, bank], new Date('2026-12-22T06:00:00Z')); assert.ok(ics.includes('DTSTART;VALUE=DATE:20270115')); assert.ok(!ics.includes('Last day: Central')); assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2); assert.equal(ics.match(/BEGIN:VALARM/g).length, 4);
  assert.ok(!toICS([csss], new Date('2026-12-22T06:00:00Z')).includes('20270115'));
});
test('a closed scholarship can remind you when it may open next year', () => {
  const ics = againICS(csss, new Date('2026-12-22T06:00:00Z')); assert.ok(ics.includes('DTSTART;VALUE=DATE:20270601')); assert.match(ics, /1 Jun 2026/); assert.equal(againICS(bank, new Date()), null, 'no opening date known, so no reminder');
  assert.ok(againICS({ ...csss, opened: '2024-02-29' }, new Date('2024-12-22T06:00:00Z')).includes('DATE:2025'));
});
test('under a form that was sent, the list says what it is waiting for, with the real date', () => {
  assert.match(statusText(csss, 'applied', 'ug'), /15 Jan 2027/); assert.match(statusText(csss, 'verified', 'ug'), /31 Jan 2027/); assert.match(statusText({ ...csss, verifyBy: undefined }, 'applied', 'class11'), /school/);
  assert.doesNotMatch(statusText(bank, 'applied', 'ug'), /verif/i); assert.equal(statusText(csss, 'todo', 'ug'), ''); for (const k of ['applied', 'verified', 'won', 'lost']) for (const s of [bank, { ...csss, finalBy: undefined, verifyBy: undefined }]) assert.doesNotMatch(statusText(s, k, 'ug'), /undefined|null|Invalid/);
});
test('done, now and later are told apart by their shape, not only by colour', () => {
  const shape = k => JSON.stringify(stepTree(k)).replace(/"(?:fill|stroke)":"[^"]*",?/g, ''); assert.equal(new Set(['done', 'now', 'later'].map(shape)).size, 3); assert.match(JSON.stringify(stepTree('now')), /flame/); assert.doesNotMatch(JSON.stringify(stepTree('later')), /flame/);
});
