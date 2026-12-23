// The scholarships that single states run, and the central ones that were still missing: each fits the right students, and nobody else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, rank, FLAGS, LEVELS } from '../public/lib/match.js';
import { forStudent, linkFor } from '../public/lib/states.js';
import { questionsFor } from '../public/lib/box.js';
import { packed } from '../public/lib/pack.js';
import { parseNSP } from '../scripts/sources.mjs';
import { pages } from '../scripts/pages.mjs';
import { labelSpec } from '../public/lib/label.js';
const data = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url))), all = data.scholarships, by = id => all.find(s => s.id === id);
const base = { gender: 'male', category: 'General', income: 200000, marks10: 90, marks12: 90, marksPrev: 90, disability: 0, flags: [], school: 'government' };
const at = (id, p) => { const s = by(id); assert.ok(s, `${id} is missing`); return evaluate(s, { ...base, ...p }, null).status; };
// One line: the scholarship, a student it is for, and what must rule another student out.
const only = (id, fit, out, want = 'eligible') => { assert.equal(at(id, fit), want, `${id} should be ${want}`); for (const x of out) assert.equal(at(id, { ...fit, ...x }), 'no', `${id} ${JSON.stringify(x)}`); };
const pays = (id, p) => forStudent(by(id), { ...base, ...p }).amount;

/* ---------- What the app has to cope with ---------- */
test('an amount that depends on the class or course is the student’s own one', () => {
  const s = { id: 'x', amount: 1000, amounts: [{ levels: ['ug'], courses: ['engineering'], amount: 5000 }, { levels: ['ug'], genders: ['female'], amount: 3000 }, { levels: ['pg'], amount: null }], rules: {}, notes: [] }, of = p => forStudent(s, p).amount;
  assert.equal(of({ level: 'ug', course: 'engineering' }), 5000); assert.equal(of({ level: 'ug', course: 'arts', gender: 'female' }), 3000); assert.equal(of({ level: 'pg' }), null);
  assert.equal(of({ level: 'ug', course: 'arts', gender: 'male' }), 1000); assert.equal(of({}), 1000, 'nothing is known yet, so the lowest amount is shown'); assert.equal(of(undefined), 1000);
  assert.ok(!('amounts' in forStudent(s, { level: 'ug' })), 'the table itself is not carried around');
});
test('while the course is not known, the label says that it can be more', () => {
  const s = { id: 'x', name: 'X', amount: 1000, amounts: [{ levels: ['ug'], courses: ['engineering'], amount: 5000 }], rules: {}, notes: [] }, money = p => labelSpec(p ? forStudent(s, p) : s).money;
  assert.equal(money(), '₹1,000+'); assert.equal(money({}), '₹1,000+'); assert.equal(money({ level: 'ug' }), '₹1,000+'); assert.equal(money({ level: 'ug', course: 'engineering' }), '₹5,000'); assert.equal(money({ level: 'ug', course: 'arts' }), '₹1,000'); assert.equal(money({ level: 'pg' }), '₹1,000'); assert.equal(labelSpec({ id: 'y', name: 'Y', amount: 1000 }).money, '₹1,000');
});
test('some groups need lower marks, and the check says so', () => {
  const s = { id: 'x', deadline: null, notes: [], rules: { marks: { c12: 75, lower: { categories: ['SC', 'ST'], disability: 40, c12: 60 } } } }, m = p => evaluate(s, { flags: [], ...p }, null), got = p => m(p).checks[0].result;
  assert.equal(got({ category: 'General', marks12: 74 }), 'fail'); assert.equal(got({ category: 'General', marks12: 75 }), 'pass'); assert.equal(got({ category: 'SC', marks12: 60 }), 'pass'); assert.equal(got({ category: 'ST', marks12: 59 }), 'fail');
  assert.equal(got({ category: 'General', marks12: 62, disability: 45 }), 'pass'); assert.equal(got({ category: 'General', marks12: 62, flags: ['disability'] }), 'pass');
  assert.equal(got({ marks12: 62 }), 'unknown', 'it depends on the category, which is not known'); assert.equal(got({ marks12: 80 }), 'pass'); assert.equal(got({ marks12: 50 }), 'fail'); assert.equal(got({ category: 'SC' }), 'unknown');
  assert.equal(m({ category: 'SC', marks12: 60 }).checks[0].detail, 'At least 75%, or 60% for SC, ST and disabled students'); assert.equal(evaluate(s, { category: 'General', marks12: 62 }, null).checks[0].result, 'unknown', 'nor whether there is a disability');
  const board = { ...s, rules: { marks: { c12: 85, lower: { c12: 70, ask: 'students of the state board' } } } }, c = marks12 => evaluate(board, { flags: [], category: 'General', marks12 }, null).checks[0]; assert.equal(c(85).result, 'pass'); assert.deepEqual([c(70).result, c(70).read], ['unknown', true]); assert.equal(c(69).result, 'fail'); assert.equal(c(70).detail, 'At least 85%, or 70% for students of the state board');
});
test('a course can count at one level and not at another, and the check names only the ones that count', () => {
  const s = { id: 'x', deadline: null, notes: [], rules: { levels: ['ug', 'pg'], courses: ['science', 'engineering'], coursesLess: { ug: ['engineering'] } } }, c = p => evaluate(s, p, null).checks.find(x => x.key === 'course');
  assert.deepEqual([c({ level: 'ug', course: 'engineering' }).result, c({ level: 'ug', course: 'engineering' }).detail], ['fail', 'For Science']); assert.equal(c({ level: 'ug', course: 'science' }).result, 'pass'); assert.equal(c({ level: 'pg', course: 'engineering' }).result, 'pass'); assert.match(c({}).detail, /Engineering/);
});
test('for a PhD, the exam before the course is the master’s degree', () => {
  const s = { id: 'x', deadline: null, notes: [], rules: { marks: { qual: 55 } } }; assert.equal(evaluate(s, { level: 'phd', marks12: 40, marksPrev: 60 }, null).status, 'eligible'); assert.equal(evaluate(s, { level: 'phd', marks12: 90, marksPrev: 50 }, null).status, 'no');
});
test('a state can have one last date for school and another for college, or none at all', () => {
  const s = { id: 'x', name: 'X', stateRun: true, deadline: null, dateNote: 'Your state sets the last date', notes: ['n'], checked: '2026-12-01', rules: { levels: ['class11', 'ug'], categories: ['SC'] }, byState: { 'Uttar Pradesh': [{ levels: ['class11'], deadline: '2026-09-21', checked: '2026-12-23' }, { levels: ['ug'], deadline: '2026-10-31', checked: '2026-12-23' }], 'Andhra Pradesh': [{ dateNote: 'Ask your college', note: 'Full fees', checked: '2026-12-23' }] } };
  const see = (state, level) => forStudent(s, { state, level, category: 'SC' }); assert.equal(see('Uttar Pradesh', 'class11').deadline, '2026-09-21'); assert.equal(see('Uttar Pradesh', 'ug').deadline, '2026-10-31'); assert.equal(see('Uttar Pradesh').deadline, null); assert.equal(see('Uttar Pradesh', 'pg').dateNote, 'Your state sets the last date');
  const ap = see('Andhra Pradesh', 'ug'); assert.equal(ap.deadline, null); assert.equal(ap.dateNote, 'Ask your college'); assert.deepEqual(ap.notes, ['Full fees', 'n']); assert.equal(ap.checked, '2026-12-23');
});
test('the ticks a student sees are only the ones that can matter to them', () => {
  const ticks = p => questionsFor(p).at(-1).options(p, all).map(([k]) => k);
  const goa = ticks({ level: 'class9', state: 'Goa', category: 'General', gender: 'male', income: 200000 }); assert.ok(goa.includes('disability')); for (const f of ['lateral', 'abroadOffer', 'farmerFamily', 'labourCard']) assert.ok(!goa.includes(f), f);
  const ka = ticks({ level: 'ug', year: 1, state: 'Karnataka', category: 'OBC', gender: 'male', income: 200000 }); assert.ok(ka.includes('farmerFamily')); assert.ok(!ka.includes('lateral'));
  assert.ok(ticks({ level: 'ug', year: 2, course: 'engineering', state: 'Goa', category: 'General', gender: 'female', income: 200000 }).includes('lateral'));
  assert.ok(ticks({ level: 'ug', year: 1, state: 'Madhya Pradesh', category: 'General', gender: 'male', income: 200000 }).includes('labourCard'));
  assert.ok(ticks({ level: 'pg', state: 'Odisha', category: 'SC', income: 200000 }).includes('abroadOffer'));
  assert.equal(ticks({ level: 'ug' }).length >= 10, true, 'nothing is hidden while the state is not known'); assert.equal(questionsFor({ level: 'ug' }).at(-1).options({ level: 'ug' }).length, Object.keys(FLAGS).length - 1, 'without the list, every tick that fits the year is offered');
});
test('a scholarship that only a handful of students can use comes after the others', () => {
  const s = (id, more) => ({ id, name: id, notes: [], amount: 5000, deadline: '2026-12-31', rules: { only: { label: 'l', text: 't' } }, ...more }), ids = by => rank([s('few', { rare: true, amount: 90000 }), s('many'), s('sure', { rules: {}, amount: 10 })], { flags: [] }, '2026-12-23', by).map(r => r.s.id);
  assert.deepEqual(ids('deadline'), ['sure', 'many', 'few']); assert.deepEqual(ids('amount'), ['sure', 'many', 'few']);
  assert.ok(packed([s('few', { rare: true }), s('many')], { level: 'ug' }, '2026-12-23').find(r => r.s.id === 'few').few > packed([s('many')], { level: 'ug' }, '2026-12-23')[0].few);
});
test('a broken rules link on the portal is not taken over', () => {
  const html = '<div class="row mb-4 border-1 border-bottom"><h6> A (Merit Based Scheme)</h6><span>Student Application  Open till : 31-12-2026 </span><a href="https://scholarships.gov.in/null" target="_blank">Specifications</a></div>'; assert.deepEqual(parseNSP(html), [{ name: 'A (Merit Based Scheme)', deadline: '2026-12-31', guideline: null }]); assert.equal(parseNSP(html.replace('https://scholarships.gov.in/null', 'null'))[0].guideline, null);
});
test('the page of a scheme shows the different last dates of one state', () => {
  const html = Object.fromEntries(pages(data, { url: '', has: () => false, today: '2026-12-23' }))['s/sc-post-matric.html']; assert.match(html, /Uttar Pradesh \(Class 11, Class 12\)<\/strong>: closed on 21 Sept? 2026/); assert.match(html, /Uttar Pradesh \([^)]*Degree \(UG\)[^<]*<\/strong>: closed on 31 Oct 2026/); assert.match(html, /Andhra Pradesh \([^<]*<\/strong>: Ask your college/i); assert.doesNotMatch(html, /undefined|Invalid Date/);
});
test('each amount, lower mark and rare flag in the list is written the way the app reads it', () => {
  for (const s of all) {
    for (const a of s.amounts || []) { assert.ok(a.amount === null || a.amount > 0, s.id); assert.ok(Object.keys(a).every(k => ['levels', 'courses', 'genders', 'categories', 'amount'].includes(k)) && Object.keys(a).length > 1, s.id); for (const l of a.levels || []) assert.ok(s.rules.levels.includes(l), `${s.id} ${l}`); }
    if (s.amounts?.length && s.amount) assert.ok(s.amounts.every(a => a.amount === null || a.amount >= s.amount), `${s.id}: while we do not know the course, the lowest amount is shown`);
    const low = s.rules.marks?.lower; if (low) { assert.ok(low.categories?.length || low.disability || low.ask || (low.levels?.length && low.say), s.id); for (const k of Object.keys(low).filter(k => /^(c10|c12|qual|prev)$/.test(k))) assert.ok(low[k] < s.rules.marks[k], `${s.id} ${k}`); }
    for (const [l, cs] of Object.entries(s.rules.coursesLess || {})) { assert.ok(s.rules.levels.includes(l), s.id); assert.ok(cs.every(c => s.rules.courses.includes(c)) && cs.length < s.rules.courses.length, s.id); }
    if (s.rare) assert.ok(s.rules.only || s.rules.flagsAny, s.id);
  }
});

/* ---------- Central schemes ---------- */
const PG = { level: 'pg', year: 1 }, UG = { level: 'ug', year: 1 };
test('the missing central schemes', () => {
  only('nsp-renewable-energy', { ...PG, course: 'engineering' }, [{ level: 'ug' }, { course: 'arts' }, { course: 'science' }], 'check'); assert.equal(at('nsp-renewable-energy', { level: 'phd', course: 'science' }), 'check'); assert.equal(pays('nsp-renewable-energy', { level: 'phd' }), 464000); assert.equal(pays('nsp-renewable-energy', PG), 148800);
  only('nsp-isi-stipend', { ...UG, course: 'science' }, [{ level: 'phd' }, { course: 'law' }, { course: 'engineering' }], 'check'); assert.equal(at('nsp-isi-stipend', { ...PG, course: 'engineering' }), 'check'); assert.equal(pays('nsp-isi-stipend', { ...UG, course: 'science' }), 60000); assert.equal(pays('nsp-isi-stipend', { ...PG, course: 'computer' }), 148800);
  only('nsp-icar-pg', { ...PG, course: 'agriculture' }, [{ level: 'ug' }, { course: 'science' }, { marksPrev: 59 }, { category: 'SC', marksPrev: 54 }], 'check'); assert.equal(at('nsp-icar-pg', { ...PG, course: 'agriculture', category: 'SC', marksPrev: 55 }), 'check');
  only('nsp-icar-jrf', { level: 'phd', course: 'agriculture' }, [{ level: 'pg' }, { course: 'arts' }, { marksPrev: 59 }], 'check');
  only('nsp-free-coaching', { level: 'class12', category: 'OBC', income: 800000 }, [{ income: 800001 }, { category: 'General' }, { category: 'ST' }, { level: 'class9' }], 'check');
  only('nsp-yasasvi-college', { ...UG, category: 'DNT', income: 250000 }, [{ income: 250001 }, { category: 'SC' }, { level: 'class12' }], 'check');
  only('nsp-sc-top-class', { ...UG, category: 'SC', income: 800000 }, [{ income: 800001 }, { category: 'ST' }, { year: 2 }], 'check');
  only('nsp-disability-pre-matric', { level: 'class9', disability: 40, income: 250000 }, [{ income: 250001 }, { disability: 39 }, { level: 'class11' }]);
  only('nsp-labour-pre-matric', { level: 'class10', flags: ['labourWard'] }, [{ flags: [] }, { level: 'class11' }]);
  assert.equal(pays('nsp-labour-post-matric', { level: 'class11' }), 3000); assert.equal(pays('nsp-labour-post-matric', { ...UG, course: 'engineering' }), 25000); assert.equal(pays('nsp-labour-post-matric', { ...UG, course: 'arts' }), 6000); assert.equal(pays('nsp-labour-post-matric', { ...PG, course: 'arts' }), null);
});
test('every central scheme that was missing is on the portal’s own name, so its date is read every day', () => {
  for (const id of ['renewable-energy', 'isi-stipend', 'icar-pg', 'icar-jrf', 'free-coaching', 'yasasvi-college', 'sc-top-class', 'disability-pre-matric', 'labour-pre-matric']) { const s = by(`nsp-${id}`); assert.match(s.nspName, /\((Merit|Welfare) Based Scheme\)$/, id); assert.ok(['merit', 'welfare'].includes(s.nspKind), id); assert.ok(s.guideline, id); }
});

/* ---------- One state at a time ---------- */
const from = (state, more) => ({ state, ...more });
test('Maharashtra', () => {
  const p = x => from('Maharashtra', x), other = { state: 'Goa' };
  only('mh-shahu-fees', p({ ...UG, category: 'EWS', income: 800000 }), [other, { income: 800001 }, { category: 'SC' }, { level: 'phd' }], 'check');
  only('mh-hostel-allowance', p({ ...UG, course: 'engineering' }), [other, { course: 'arts' }, { income: 800001 }, { category: 'OBC' }], 'check');
  only('mh-shahu-merit', p({ level: 'class11', category: 'SC', income: 9000000, marks10: 75 }), [other, { marks10: 74 }, { category: 'General' }, { level: 'class10' }]);
  only('mh-minority', p({ ...UG, course: 'law', income: 800000 }), [other, { income: 800001 }, { level: 'class12' }], 'check'); assert.equal(pays('mh-minority', p({ ...UG, course: 'law' })), 5000); assert.equal(pays('mh-minority', p({ ...UG, course: 'nursing' })), 50000);
  only('mh-iti-stipend', p({ level: 'iti', year: 1 }), [other, { level: 'diploma' }, { income: 800001 }], 'check'); only('mh-iti-fees', p({ level: 'iti', year: 1 }), [other, { level: 'ug' }, { income: 800001 }], 'check');
  only('mh-ex-servicemen', p({ ...UG, flags: ['exServiceFamily'] }), [other, { flags: [] }], 'check'); only('mh-eklavya', p({ ...PG, course: 'arts', income: 75000, marksPrev: 60 }), [other, { income: 75001 }, { marksPrev: 59 }, { course: 'engineering' }]);
});
test('Uttar Pradesh, for the General category and for the schemes that every state runs', () => {
  only('up-general-school', { state: 'Uttar Pradesh', level: 'class9', category: 'General', income: 250000 }, [{ income: 250001 }, { category: 'OBC' }, { level: 'class11' }, { state: 'Bihar' }]);
  only('up-general-inter', { state: 'Uttar Pradesh', level: 'class11' }, [{ level: 'ug' }, { category: 'SC' }], 'check'); only('up-general-college', { state: 'Uttar Pradesh', ...UG }, [{ level: 'class12' }, { category: 'OBC' }], 'check');
  assert.equal(by('up-general-inter').deadline, '2026-09-21'); assert.equal(by('up-general-college').deadline, '2026-10-31');
  const see = (id, level, category) => forStudent(by(id), { state: 'Uttar Pradesh', level, category }).deadline; assert.equal(see('sc-pre-matric', 'class9', 'SC'), '2026-09-21'); assert.equal(see('sc-post-matric', 'class11', 'SC'), '2026-09-21'); assert.equal(see('obc-post-matric', 'ug', 'OBC'), '2026-10-31');
});
test('Bihar and Jharkhand', () => {
  only('bihar-inter-girls', from('Bihar', { ...UG, gender: 'female' }), [{ gender: 'male' }, { state: 'Jharkhand' }, { year: 2 }, { level: 'pg' }], 'check'); assert.equal(by('bihar-inter-girls').amount, 25000); assert.ok(by('bihar-inter-girls').once);
  only('bihar-matric', from('Bihar', { level: 'class11' }), [{ level: 'class12' }, { state: 'Goa' }], 'check'); only('bihar-inter-sc-st', from('Bihar', { ...UG, gender: 'female', category: 'SC' }), [{ category: 'OBC' }, { gender: 'male' }], 'check');
  for (const id of ['bihar-matric', 'bihar-inter-sc-st']) { assert.equal(by(id).amount, null); assert.match(by(id).amountText, /does not show the amount/); }
  only('jh-savitribai', from('Jharkhand', { level: 'class11', gender: 'female' }), [{ gender: 'male' }, { level: 'ug' }, { state: 'Bihar' }], 'check'); assert.equal(pays('jh-savitribai', { level: 'class9' }), 2500); assert.equal(pays('jh-savitribai', { level: 'class12' }), 5000);
});
test('West Bengal', () => {
  const p = x => from('West Bengal', x); only('wb-svmcm', p({ ...UG, marks12: 60, income: 250000 }), [{ income: 250001 }, { marks12: 59 }, { state: 'Bihar' }, { level: 'pg' }], 'check'); assert.equal(pays('wb-svmcm', p({ ...UG, course: 'engineering' })), 60000); assert.equal(pays('wb-svmcm', p({ level: 'class11' })), 12000); assert.equal(pays('wb-svmcm', p({ level: 'diploma' })), 18000);
  only('wb-svmcm-pg', p({ ...PG, marksPrev: 53 }), [{ marksPrev: 52 }, { income: 250001 }, { level: 'ug' }], 'check'); only('wb-kanyashree-k3', p({ ...PG, course: 'arts', gender: 'female', income: 9000000, marksPrev: 45 }), [{ gender: 'male' }, { marksPrev: 44 }, { course: 'engineering' }], 'check'); only('wb-svmcm-research', p({ level: 'phd', income: 9000000 }), [{ level: 'pg' }, { state: 'Goa' }], 'check');
});
test('Madhya Pradesh', () => {
  const p = x => from('Madhya Pradesh', x); only('mp-medhavi', p({ ...UG, income: 799999, marks12: 85 }), [{ income: 800000 }, { marks12: 69 }, { state: 'Goa' }, { level: 'pg' }]); assert.equal(at('mp-medhavi', p({ ...UG, marks12: 70 })), 'check', '70% is enough only from the state’s own board');
  only('mp-gaon-ki-beti', p({ ...UG, gender: 'female', income: 9000000, marks12: 60 }), [{ gender: 'male' }, { marks12: 59 }, { state: 'Goa' }, { level: 'diploma' }], 'check'); assert.equal(by('mp-gaon-ki-beti').deadline, '2026-12-31'); only('mp-jankalyan', p({ ...UG, flags: ['labourCard'] }), [{ flags: [] }, { state: 'Goa' }, { level: 'class12' }], 'check');
});
test('Rajasthan', () => {
  const p = x => from('Rajasthan', x); only('rj-sarvajan', p({ ...UG, income: 499999 }), [{ income: 500000 }, { state: 'Goa' }, { level: 'class12' }], 'check'); only('rj-cm-higher', p({ ...UG, income: 250000, marks12: 60 }), [{ income: 250001 }, { marks12: 59 }, { state: 'Goa' }], 'check');
  for (const [id, category] of [['sc-post-matric', 'SC'], ['st-post-matric', 'ST'], ['obc-post-matric', 'EBC']]) { assert.equal(forStudent(by(id), { state: 'Rajasthan', level: 'ug', category }).deadline, '2026-12-31', id); assert.equal(forStudent(by(id), { state: 'Rajasthan', level: 'class11', category }).deadline, null, 'this portal is not for Class 11 and 12'); }
  assert.match(linkFor(by('sc-post-matric'), { state: 'Rajasthan', level: 'ug', category: 'SC' }).url, /sjmsnew\.rajasthan\.gov\.in/);
});
test('Gujarat', () => {
  const p = x => from('Gujarat', x); only('gj-mysy', p({ ...UG, income: 600000 }), [{ income: 600001 }, { state: 'Goa' }, { level: 'pg' }], 'check'); assert.equal(pays('gj-mysy', p({ ...UG, course: 'mbbs' })), 200000); assert.equal(pays('gj-mysy', p({ ...UG, course: 'commerce' })), 10000); assert.equal(pays('gj-mysy', p({ level: 'diploma' })), 25000);
  only('gj-cmss', p({ ...UG, income: 450000 }), [{ income: 450001 }, { state: 'Goa' }], 'check'); assert.equal(by('gj-cmss').deadline, '2026-12-28'); assert.equal(pays('gj-cmss', p({ ...UG, course: 'engineering' })), 100000);
  only('gj-shodh', { level: 'phd', state: 'Bihar', marksPrev: 55 }, [{ level: 'pg' }, { marksPrev: 54 }], 'check'); assert.equal(at('gj-shodh', { level: 'phd', category: 'OBC', marksPrev: 50 }), 'check');
  only('gj-namo-lakshmi', p({ level: 'class9', gender: 'female' }), [{ gender: 'male' }, { level: 'ug' }, { state: 'Goa' }], 'check'); assert.equal(pays('gj-namo-lakshmi', { level: 'class9' }), 5000); assert.equal(pays('gj-namo-lakshmi', { level: 'class12' }), 22500);
});
test('Karnataka', () => {
  const p = x => from('Karnataka', x), out = { state: 'Goa' };
  only('ka-minority', p({ ...UG, income: 250000 }), [out, { income: 250001 }, { level: 'class10' }], 'check'); only('ka-vidyasiri', p({ ...UG, category: 'OBC', income: 250000 }), [out, { income: 250001 }, { category: 'General' }], 'check');
  only('ka-raitha', p({ ...UG, course: 'arts', income: 250000, flags: ['farmerFamily'] }), [out, { flags: [] }, { income: 250001 }, { level: 'class10' }]); assert.deepEqual(['male', 'female'].map(gender => pays('ka-raitha', { ...UG, course: 'engineering', gender })), [10000, 11000]); assert.deepEqual(['male', 'female'].map(gender => pays('ka-raitha', { level: 'class11', gender })), [2500, 3000]); assert.equal(pays('ka-raitha', { ...UG, course: 'arts' }), 5000); assert.equal(pays('ka-raitha', { ...UG, course: 'law' }), 7500); assert.equal(pays('ka-raitha', { ...PG, course: 'arts' }), 10000);
  only('ka-raitha-girls', p({ level: 'class9', gender: 'female', flags: ['farmerFamily'] }), [out, { gender: 'male' }, { flags: [] }, { level: 'class11' }]);
  only('ka-sanchi-honnamma', p({ ...UG, course: 'arts', gender: 'female', marks12: 75 }), [out, { gender: 'male' }, { marks12: 74 }, { year: 2 }, { course: 'engineering' }], 'check'); assert.equal(at('ka-sanchi-honnamma', p({ ...UG, course: 'arts', gender: 'female', category: 'SC', marks12: 60 })), 'check');
  only('ka-cv-raman', p({ ...UG, course: 'science', marks12: 65 }), [out, { marks12: 64 }, { course: 'arts' }, { year: 2 }], 'check'); only('ka-girls-fees', p({ ...PG, course: 'arts', gender: 'female' }), [out, { gender: 'male' }, { course: 'engineering' }], 'check'); assert.equal(pays('ka-girls-fees', PG), 7700); assert.equal(pays('ka-girls-fees', UG), 4180);
  only('ka-construction', p({ level: 'class9', flags: ['labourCard'] }), [out, { flags: [] }, { level: 'ug' }]); only('ka-sandeepani', p({ ...UG, category: 'EWS', income: 799999 }), [out, { income: 800000 }, { category: 'OBC' }], 'check'); only('ka-arya-vysya', p({ ...UG, category: 'EWS', income: 100000 }), [out, { income: 100001 }, { category: 'SC' }], 'check');
  only('ka-sc-phd', p({ level: 'phd', category: 'SC', income: 1000000 }), [out, { category: 'ST' }, { income: 1000001 }, { level: 'pg' }], 'check'); only('ka-pratibha', p({ ...UG, course: 'engineering', marks12: 80 }), [out, { marks12: 79 }, { course: 'science' }], 'check');
  only('ka-sc-fees', p({ ...UG, course: 'mbbs', category: 'SC', income: 900000 }), [out, { category: 'ST' }, { income: 1000001 }, { income: 250000 }, { course: 'arts' }]); only('ka-st-fees', p({ ...UG, course: 'engineering', category: 'ST', income: 900000 }), [out, { category: 'SC' }, { income: 1000001 }, { income: 250000 }, { course: 'arts' }]);
  const see = (id, level, category) => forStudent(by(id), { state: 'Karnataka', level, category }).deadline; assert.equal(see('sc-pre-matric', 'class9', 'SC'), '2026-12-31'); assert.equal(see('st-pre-matric', 'class10', 'ST'), '2026-12-31'); assert.equal(see('obc-pre-matric', 'class9', 'OBC'), '2026-09-30'); assert.equal(see('obc-post-matric', 'ug', 'DNT'), '2026-12-31');
});
test('Andhra Pradesh, Telangana, Kerala and Chhattisgarh', () => {
  only('ap-jnanabhumi', from('Andhra Pradesh', { ...UG, income: 250000 }), [{ income: 250001 }, { state: 'Telangana' }, { category: 'SC' }], 'check'); assert.equal(pays('ap-jnanabhumi', { level: 'iti' }), 10000); assert.equal(pays('ap-jnanabhumi', UG), 20000);
  assert.match(forStudent(by('sc-post-matric'), { state: 'Andhra Pradesh', level: 'ug', category: 'SC' }).notes[0], /₹20,000/); only('tg-ebc', from('Telangana', { ...UG, income: 200000 }), [{ income: 200001 }, { state: 'Kerala' }, { category: 'SC' }, { level: 'class11' }], 'check');
  only('kl-higher-education', from('Kerala', { ...UG, course: 'arts' }), [{ year: 2 }, { course: 'engineering' }, { state: 'Goa' }], 'check'); assert.equal(by('kl-higher-education').soon, true);
  for (const [id, category] of [['sc-post-matric', 'SC'], ['st-post-matric', 'ST'], ['obc-post-matric', 'OBC']]) assert.equal(forStudent(by(id), { state: 'Chhattisgarh', level: 'ug', category }).deadline, '2026-12-30', id);
});
test('Odisha', () => {
  const p = x => from('Odisha', x), out = { state: 'Goa' };
  only('odisha-medhabruti-ug', p({ ...UG, course: 'arts', income: 800000, marks12: 55 }), [out, { income: 800001 }, { marks12: 54 }, { course: 'engineering' }]); only('odisha-medhabruti-pg', p({ ...PG, course: 'science', marksPrev: 55 }), [out, { marksPrev: 54 }, { level: 'ug' }]); assert.equal(pays('odisha-medhabruti-pg', { ...PG, course: 'management' }), 20000); assert.equal(pays('odisha-medhabruti-pg', { ...PG, course: 'arts' }), 15000);
  only('odisha-medhabruti-tech', p({ ...UG, course: 'engineering' }), [out, { course: 'arts' }, { level: 'diploma' }]); only('odisha-gopabandhu', p({ ...UG, income: 249999 }), [out, { income: 250000 }, { level: 'class12' }], 'check'); only('odisha-bhasabruti', p({ ...UG, course: 'arts', marks12: 70, income: 9000000 }), [{ marks12: 69 }, { course: 'science' }], 'check'); assert.equal(pays('odisha-bhasabruti', PG), 30000);
  only('odisha-krishi-vidya', p({ ...UG, flags: ['farmerFamily'], income: 9000000 }), [out, { flags: [] }, { marks12: 54 }], 'check'); only('odisha-green-passage', p({ ...UG, flags: ['orphan'], income: 800000 }), [out, { flags: [] }, { income: 800001 }, { level: 'class12' }], 'check');
  for (const id of ['medhabruti-ug', 'medhabruti-pg', 'medhabruti-tech', 'gopabandhu', 'bhasabruti', 'krishi-vidya']) assert.equal(by(`odisha-${id}`).deadline, '2026-12-28', id); assert.equal(by('odisha-green-passage').deadline, '2026-12-31');
});
test('Haryana', () => {
  const p = x => from('Haryana', x); only('hr-sc-stipend', p({ ...UG, category: 'SC', income: 9000000 }), [{ category: 'OBC' }, { state: 'Punjab' }, { level: 'class12' }], 'check'); only('hr-girls-merit', p({ ...UG, course: 'arts', gender: 'female', marks12: 60, income: 9000000 }), [{ gender: 'male' }, { marks12: 59 }, { state: 'Punjab' }, { course: 'engineering' }], 'check');
  only('hr-freedom', p(UG), [{ state: 'Punjab' }, { level: 'class12' }], 'check'); only('hr-meritorious', p({ ...PG, course: 'science' }), [{ state: 'Punjab' }, { course: 'engineering' }], 'check');
});

/* ---------- The point of it all ---------- */
test('students in the biggest states who had nothing now have something', () => {
  const n = p => rank(all, { ...base, ...p }, '2026-12-23').length;
  assert.ok(n({ level: 'phd', year: 1, state: 'Gujarat', course: 'science' }) >= 1); assert.ok(n({ level: 'iti', year: 1, state: 'Maharashtra' }) >= 2); assert.ok(n({ ...UG, course: 'arts', state: 'Odisha' }) >= 2); assert.ok(n({ ...UG, course: 'engineering', state: 'Maharashtra' }) >= 2); assert.ok(n({ ...UG, course: 'commerce', state: 'Madhya Pradesh' }) >= 1); assert.ok(n({ level: 'class9', state: 'Gujarat', gender: 'female' }) >= 1);
});
test('nobody is shown a scheme of another state', () => {
  const own = { mh: 'Maharashtra', up: 'Uttar Pradesh', bihar: 'Bihar', jh: 'Jharkhand', wb: 'West Bengal', mp: 'Madhya Pradesh', rj: 'Rajasthan', ka: 'Karnataka', ap: 'Andhra Pradesh', tg: 'Telangana', kl: 'Kerala', odisha: 'Odisha', hr: 'Haryana', tn: 'Tamil Nadu', haryana: 'Haryana' };
  for (const s of all) { const state = own[s.id.split('-')[0]]; if (state) assert.deepEqual(s.rules.states, [state], s.id); if (s.id.startsWith('gj-') && s.id !== 'gj-shodh') assert.deepEqual(s.rules.states, ['Gujarat'], s.id); }
  for (const s of all) for (const l of s.rules.levels || []) assert.ok(l in LEVELS, s.id);
});
