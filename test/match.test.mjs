import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { evaluate, rank, meritConflict, todayInIndia, moneyText, whenText } from '../public/lib/match.js';

const TODAY = '2026-12-22';
const girlBtech = {
  name: 'Asha', gender: 'female', category: 'General', state: 'Maharashtra', level: 'ug', year: 1,
  course: 'engineering', income: 350000, marks10: 91, marks12: 82, marksPrev: null, disability: 0, flags: [], previous: [],
};
const sch = (rules, extra = {}) => ({ id: 'x', name: 'X', deadline: '2026-12-31', amount: 50000, rules, notes: [], ...extra });
const PRAGATI = sch({ levels: ['ug'], years: [1], lateral: true, genders: ['female'], incomeMax: 800000, courses: ['engineering', 'computer'] });

test('a student who meets every rule is eligible, and every check is explained', () => {
  const m = evaluate(PRAGATI, girlBtech, TODAY);
  assert.equal(m.status, 'eligible');
  assert.equal(m.passed, m.total);
  assert.equal(m.daysLeft, 9);
  assert.ok(m.checks.every(c => c.label && c.detail));
});

test('failing any one rule means not eligible, and says which', () => {
  const m = evaluate(PRAGATI, { ...girlBtech, gender: 'male' }, TODAY);
  assert.equal(m.status, 'no');
  assert.deepEqual(m.checks.filter(c => c.result === 'fail').map(c => c.key), ['gender']);
});

test('missing information is "check", never a silent pass or fail', () => {
  const m = evaluate(PRAGATI, { ...girlBtech, income: null }, TODAY);
  assert.equal(m.status, 'check');
  assert.equal(m.checks.find(c => c.key === 'income').result, 'unknown');
  assert.ok(m.passed < m.total);
});

test('income limits: "up to" includes the limit, "less than" does not', () => {
  const p = { ...girlBtech, income: 400000 };
  assert.equal(evaluate(sch({ incomeMax: 400000 }), p, TODAY).status, 'eligible');
  assert.equal(evaluate(sch({ incomeMax: 400000, incomeStrict: true }), p, TODAY).status, 'no');
});

test('closed scholarships are closed; the deadline day itself still counts', () => {
  assert.equal(evaluate(sch({}, { deadline: '2026-12-21' }), girlBtech, TODAY).status, 'closed');
  assert.equal(evaluate(sch({}, { deadline: '2026-12-22' }), girlBtech, TODAY).status, 'eligible');
  assert.equal(evaluate(sch({}, { deadline: '2026-12-22' }), girlBtech, TODAY).daysLeft, 0);
});

test('previous-year marks fall back to Class 12 for first-year degree and Class 10 for Class 11', () => {
  assert.equal(evaluate(sch({ marks: { prev: 80 } }), girlBtech, TODAY).status, 'eligible');
  assert.equal(evaluate(sch({ marks: { prev: 90 } }), { ...girlBtech, level: 'class11', year: null }, TODAY).status, 'eligible');
  assert.equal(evaluate(sch({ marks: { prev: 80 } }), { ...girlBtech, year: 2 }, TODAY).status, 'check');
});

test('lateral-entry students in year 2 count as new entrants where the scheme allows it', () => {
  assert.equal(evaluate(PRAGATI, { ...girlBtech, year: 2 }, TODAY).status, 'no');
  assert.equal(evaluate(PRAGATI, { ...girlBtech, year: 2, flags: ['lateral'] }, TODAY).status, 'eligible');
});

test('special situations: a "no" rules it out, but not having been asked yet does not', () => {
  const orphan = sch({ flagsAny: ['orphan'] });
  assert.equal(evaluate(orphan, girlBtech, TODAY).status, 'no');
  assert.equal(evaluate(orphan, { ...girlBtech, flags: ['orphan'] }, TODAY).status, 'eligible');
  assert.equal(evaluate(orphan, { ...girlBtech, flags: null }, TODAY).status, 'check');
});

test('a government-school rule asks when we do not know', () => {
  const s = sch({ school: ['government'] });
  assert.equal(evaluate(s, girlBtech, TODAY).status, 'check');
  assert.equal(evaluate(s, { ...girlBtech, school: 'government' }, TODAY).status, 'eligible');
  assert.equal(evaluate(s, { ...girlBtech, school: 'other' }, TODAY).status, 'no');
});

test('marks in the qualifying exam: Class 12 for a degree, Class 10 for a diploma, the degree for PG', () => {
  const s = sch({ marks: { qual: 60 } }), at = x => evaluate(s, { ...girlBtech, marks10: 50, marks12: 65, marksPrev: null, ...x }, TODAY).status;
  assert.equal(at({}), 'eligible'); assert.equal(at({ level: 'diploma' }), 'no'); assert.equal(at({ level: 'pg' }), 'check'); assert.equal(at({ level: 'pg', marksPrev: 61 }), 'eligible');
});

test('no published last date: still open, never shown as closed, and sorted after dated ones', () => {
  const s = sch({}, { id: 'state', deadline: null, dateNote: 'Your state sets the last date', amount: 999999 }), m = evaluate(s, girlBtech, TODAY);
  assert.equal(m.status, 'eligible'); assert.equal(m.daysLeft, null); assert.equal(whenText(s, m), 'Your state sets the last date');
  assert.deepEqual(rank([s, sch({}, { id: 'dated', amount: 1 })], girlBtech, TODAY, 'deadline').map(r => r.s.id), ['dated', 'state']);
});

test('a round that has not opened yet says when it opens', () => {
  const s = sch({}, { opens: '2027-01-10', deadline: '2027-01-31' }), m = evaluate(s, girlBtech, TODAY);
  assert.equal(m.status, 'eligible'); assert.equal(m.opensIn, 19); assert.match(whenText(s, m), /opens in 19 days/i);
  assert.equal(evaluate(s, girlBtech, '2027-01-10').opensIn, 0); assert.match(whenText(s, evaluate(s, girlBtech, '2027-01-10')), /21 days left/);
});

test('wording for dates and money is plain and never overpromises', () => {
  const at = d => { const s = sch({}, { deadline: d }); return whenText(s, evaluate(s, girlBtech, TODAY)); };
  assert.deepEqual([at('2026-12-21'), at('2026-12-22'), at('2026-12-23'), at('2026-12-31')], ['Closed', 'Closes today', 'Closes tomorrow', '9 days left']);
  assert.equal(moneyText({ amount: 125000 }), '₹1,25,000');
  assert.equal(moneyText({ amount: null, amountText: 'College fees, plus an allowance' }), 'Help with fees');
  assert.equal(moneyText({ amount: null, amountText: 'See the official guideline' }), 'See the portal');
});

test('"any of these groups" rules (women OR SC/ST OR disabled) need only one', () => {
  const s = sch({ anyOf: { genders: ['female', 'transgender'], categories: ['SC', 'ST'], disability: 40 } });
  const man = { ...girlBtech, gender: 'male' };
  assert.equal(evaluate(s, girlBtech, TODAY).status, 'eligible');
  assert.equal(evaluate(s, man, TODAY).status, 'no');
  assert.equal(evaluate(s, { ...man, category: 'SC' }, TODAY).status, 'eligible');
  assert.equal(evaluate(s, { ...man, disability: 45 }, TODAY).status, 'eligible');
});

test('ranking hides ineligible and closed, puts sure matches first, then the bigger award', () => {
  const list = [
    sch({ genders: ['male'] }, { id: 'no' }),
    sch({}, { id: 'closed', deadline: '2026-01-01' }),
    sch({}, { id: 'small', amount: 10000 }),
    sch({}, { id: 'big', amount: 90000 }),
    sch({ ageMax: 30 }, { id: 'maybe', amount: 500000 }),
  ];
  assert.deepEqual(rank(list, girlBtech, TODAY).map(r => r.s.id), ['big', 'small', 'maybe']);
  const byDate = [sch({}, { id: 'late', deadline: '2027-01-10' }), sch({}, { id: 'soon', amount: 1 })];
  assert.deepEqual(rank(byDate, girlBtech, TODAY, 'deadline').map(r => r.s.id), ['soon', 'late']);
});

test('government portal rule: warns on two merit schemes, not on merit plus welfare', () => {
  const a = { id: 'a', name: 'A', nspKind: 'merit' }, b = { id: 'b', name: 'B', nspKind: 'merit' }, w = { id: 'w', name: 'W', nspKind: 'welfare' };
  assert.equal(meritConflict([a, w, { id: 'p', name: 'Private' }]).length, 0);
  assert.deepEqual(meritConflict([a, w, b]).map(s => s.id), ['a', 'b']);
});

test('"today" is the date in India, whatever the computer clock zone', () => {
  assert.equal(todayInIndia(new Date('2026-12-31T19:00:00Z')), '2027-01-01');
});

const { missed, evaluate: ev } = await import('../public/lib/match.js'), { readFileSync: rd } = await import('node:fs'), { scholarships: every } = JSON.parse(rd(new URL('./fixtures/list.json', import.meta.url)));
test('scholarships that fit but have closed are kept apart, so the app still helps after the last dates pass', () => {
  const p = { level: 'ug', course: 'engineering', year: 1, state: 'Maharashtra', gender: 'female', category: 'OBC', income: 250000, marks12: 84, marks10: 91, flags: [] }, jan = '2027-02-05', r = missed(every, p, jan);
  assert.ok(r.length >= 3, String(r.length)); assert.ok(r.every(x => x.m.status === 'closed' && x.s.deadline < jan && ev(x.s, p, null).status !== 'no'));
  assert.ok(r.some(x => x.s.id === 'nsp-pragati-degree')); assert.ok(!r.some(x => x.s.id === 'apf-girls' && x.s.rules.levels && !x.s.rules.levels.includes('ug')));
  assert.deepEqual(missed([{ id: 'x', deadline: '2030-01-01', rules: {} }, { id: 'y', deadline: null, rules: {} }], p, jan), []);
});
test('planning without a date still checks age against today', () => {
  const s = { deadline: null, rules: { ageMax: 30 } }; assert.equal(ev(s, { dob: '2008-01-01', flags: [] }, null).status, 'eligible'); assert.equal(ev(s, { dob: '1960-01-01', flags: [] }, null).status, 'no');
});
test('rules read like ordinary sentences', () => assert.equal(ev({ deadline: null, rules: { genders: ['female'] } }, { gender: 'female', flags: [] }, null).checks[0].detail, 'For female students'));
test('typical students get matches', () => {
  const base = { gender: 'male', category: 'General', state: 'Bihar', year: 1, income: 200000, marks10: 72, marks12: 70, disability: 0, flags: [], school: 'other' };
  for (const x of [{ level: 'ug', course: 'arts' }, { level: 'ug', course: 'engineering' }, { level: 'pg', course: 'management' }, { level: 'class9', category: 'ST' }, { level: 'class11', category: 'OBC' }, { level: 'iti', category: 'SC' }, { level: 'diploma', gender: 'female' }])
    assert.ok(rank(every, { ...base, ...x }, '2026-12-22').length >= 1, JSON.stringify(x));
});
test('a disability is answered with one tick, and an exact percentage counts for more', () => {
  const s = sch({ disability: 40 }), at = p => evaluate(s, { ...girlBtech, disability: undefined, ...p }, TODAY).status;
  assert.equal(at({ flags: null }), 'check'); assert.equal(at({ flags: [] }), 'no'); assert.equal(at({ flags: ['disability'] }), 'eligible');
  assert.equal(at({ flags: ['disability'], disability: 30 }), 'no'); assert.equal(at({ flags: [], disability: 45 }), 'eligible');
  const any = sch({ anyOf: { genders: ['female'], disability: 40 } }), man = { ...girlBtech, gender: 'male', disability: undefined };
  assert.equal(evaluate(any, { ...man, flags: [] }, TODAY).status, 'no'); assert.equal(evaluate(any, { ...man, flags: ['disability'] }, TODAY).status, 'eligible');
});
test('an income limit that some students are let off is left open for them, not failed', () => {
  const s = sch({ incomeMax: 250000, incomeFree: { flags: ['orphan'], text: 'No limit for an orphan with a guardian' } }), at = p => evaluate(s, { ...girlBtech, ...p }, TODAY);
  assert.equal(at({ income: 400000 }).status, 'no'); assert.equal(at({ income: 400000, flags: ['orphan'] }).status, 'check'); assert.equal(at({ income: 200000, flags: ['orphan'] }).status, 'eligible');
  assert.equal(at({}).checks[0].detail, 'Up to ₹2,50,000 a year. No limit for an orphan with a guardian');
});
test('an income limit can be lifted for more than one reason, and stays open until we have asked', () => {
  const s = sch({ incomeMax: 120000, incomeFree: { flags: ['orphan', 'disability'], text: 'No limit for some' } }), at = p => evaluate(s, { ...girlBtech, income: 900000, disability: null, ...p }, TODAY).status;
  assert.equal(at({ flags: [] }), 'no'); assert.equal(at({ flags: ['orphan'] }), 'check'); assert.equal(at({ flags: ['disability'] }), 'check'); assert.equal(at({ flags: [], disability: 40 }), 'check'); assert.equal(at({ flags: [], disability: 39 }), 'no'); assert.equal(at({ flags: null }), 'check', 'nobody is ruled out before the question is asked');
});
test('where the rule about schools has exceptions, a private or aided school is a question and not a no', () => {
  const s = sch({ school: ['government'], schoolMaybe: 'Tamil medium in an aided school also counts' }), c = school => evaluate(s, { ...girlBtech, school }, TODAY).checks[0]; assert.equal(c('government').result, 'pass'); assert.equal(c('other').result, 'unknown'); assert.match(c('other').detail, /Tamil medium/); assert.equal(c(undefined).result, 'unknown');
});
test('a rule that no question covers is left for the student to check, and never called a pass', () => {
  const s = sch({ levels: ['ug'], only: { label: 'Your institute', text: 'For CA students only' } }), m = evaluate(s, girlBtech, TODAY), c = m.checks.find(x => x.key === 'only');
  assert.equal(m.status, 'check'); assert.deepEqual([c.result, c.read, c.label, c.detail], ['unknown', true, 'Your institute', 'For CA students only']); assert.deepEqual([m.passed, m.total], [1, 2]);
  const ca = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url), 'utf8')).scholarships.find(x => x.id === 'icai-ca'); assert.equal(evaluate(ca, { level: 'professional', income: 100000, flags: [] }, TODAY).status, 'check', 'Vazifa does not ask whether someone does CA, CS or CMA');
});
