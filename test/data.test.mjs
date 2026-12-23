import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, COURSES, STATES, CATEGORIES, GENDERS, FLAGS, SCHOOLS, evaluate } from '../public/lib/match.js';
import { EMBLEMS, INKS } from '../public/lib/label.js';
import { DOC_NAMES } from '../public/lib/parents.js';
import { portalFor } from '../public/lib/states.js';
const { scholarships: all, updated } = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url)));
const KEYS = ['levels', 'years', 'lateral', 'genders', 'states', 'categories', 'courses', 'coursesLess', 'incomeMax', 'incomeStrict', 'incomeOver', 'incomeFree', 'marks', 'disability', 'ageMax', 'flagsAny', 'school', 'schoolMaybe', 'anyOf', 'only'];
const DAY = /^\d{4}-\d\d-\d\d$/;
// The last dates in this file change every day, so nothing here may depend on them. Tests of the matching itself use a frozen copy in fixtures/.

test('only official and first-hand sources: nothing copied from other listing sites', () => {
  assert.ok(all.length >= 25); assert.equal(new Set(all.map(s => s.id)).size, all.length); assert.match(updated, DAY);
  assert.doesNotMatch(JSON.stringify(all), /vidyasaarathi|buddy4study/i);
});
test('every record is complete, links over https, and uses only known values', () => {
  for (const s of all) {
    for (const k of ['id', 'name', 'short', 'provider', 'source', 'url', 'amountText', 'checked', 'rules', 'notes', 'docs', 'art']) assert.ok(s[k] !== undefined, `${s.id} ${k}`);
    for (const u of [s.url, s.guideline].filter(Boolean)) assert.ok(u.startsWith('https://'), s.id);
    assert.ok(s.short.length <= 17, s.short); assert.match(s.checked, DAY); assert.ok(s.amount === null || s.amount > 0, s.id); assert.ok(s.docs.length, s.id);
    if (s.deadline === null) assert.ok(s.dateNote, `${s.id} must say why it has no date`); else assert.match(s.deadline, DAY);
    if (s.opens) assert.ok(s.opens < s.deadline, s.id);
    if (s.stateRun) assert.equal(s.deadline, null, s.id);
    assert.ok(s.art.emblem in EMBLEMS && s.art.inks in INKS && 'ABCD'.includes(s.art.layout), s.id);
    const r = s.rules; for (const k of Object.keys(r)) assert.ok(KEYS.includes(k), `${s.id} rule ${k}`);
    const within = (v, dict, w) => (v || []).forEach(x => assert.ok(Array.isArray(dict) ? dict.includes(x) : x in dict, `${s.id} ${w} ${x}`));
    within(r.levels, LEVELS, 'level'); within(r.courses, COURSES, 'course'); within(r.states, STATES, 'state'); within(r.categories, CATEGORIES, 'category');
    within(r.genders, GENDERS, 'gender'); within(r.flagsAny, FLAGS, 'flag'); if (r.incomeFree) { within(r.incomeFree.flags, FLAGS, 'flag'); assert.ok(r.incomeFree.flags.length && r.incomeFree.text && r.incomeMax, s.id); } if (r.schoolMaybe) assert.ok(r.school, s.id); if (r.only) assert.ok(r.only.label && r.only.text, s.id); within(r.school, SCHOOLS, 'school');
  }
});
test('every state date names a real state, group and day, and a date read by hand says when', () => {
  let n = 0; for (const s of all.filter(s => s.stateRun)) for (const [state, rows] of Object.entries(s.byState || {})) {
    assert.ok(STATES.includes(state), `${s.id} ${state}`); assert.ok(rows.length, `${s.id} ${state}`); n += rows.length;
    for (const e of rows) {
      if (e.soon || e.dateNote) assert.ok(!e.deadline, `${s.id} ${state}`); else assert.match(e.deadline, DAY, `${s.id} ${state}`); for (const l of e.levels || []) assert.ok(s.rules.levels.includes(l), `${s.id} ${state} ${l}`); for (const k of ['opened', 'fixBy', 'verifyBy', 'finalBy']) if (e[k]) assert.match(e[k], DAY);
      for (const c of e.for || []) assert.ok(s.rules.categories.includes(c), `${s.id} ${state} ${c}`); if (!e.nsp) { assert.match(e.checked, DAY, `${s.id} ${state}`); assert.ok(portalFor(state, (e.for || s.rules.categories)[0]).own, `${s.id} ${state} was read on the state’s own site, so there must be a link to it`); }
    }
    const groups = rows.flatMap(e => (e.for || s.rules.categories).flatMap(c => (e.levels || s.rules.levels).map(l => `${c} ${l}`))); assert.equal(new Set(groups).size, groups.length, `${s.id} ${state} has two dates for one group`);
  }
  assert.ok(n > 40, `${n} state dates`);
});
test('every paper has a name in the parents’ languages', () => { for (const d of new Set(all.flatMap(s => s.docs))) assert.ok(DOC_NAMES[d], d); });
test('every special situation we ask about is used by at least one scholarship', () => {
  const used = new Set(all.flatMap(s => [...(s.rules.flagsAny || []), ...(s.rules.incomeFree?.flags || []), ...(s.rules.lateral ? ['lateral'] : []), ...(s.rules.disability ? ['disability'] : [])]));
  assert.deepEqual(Object.keys(FLAGS).filter(f => !used.has(f)), []);
});
test('spot checks against the official pages', () => {
  const by = id => all.find(s => s.id === id), p = { gender: 'female', category: 'General', state: 'Karnataka', level: 'ug', year: 1, course: 'engineering', income: 290000, marks10: 80, marks12: 78, disability: 0, flags: [], school: 'government' };
  // A listing that has been taken off since then is skipped.
  const is = (id, want, x = {}) => { const s = by(id); if (s) assert.equal(evaluate(s, { ...p, ...x }, null).status, want, `${id} ${JSON.stringify(x)}`); };
  is('nsp-pragati-degree', 'eligible');
  is('nsp-pragati-degree', 'no', { income: 800001 });
  is('nsp-ishan-uday', 'eligible', { state: 'Assam' });
  is('nsp-ishan-uday', 'no');
  is('nsp-ishan-uday', 'no', { state: 'Assam', income: 450000 });
  is('federal-hormis', 'eligible');
  is('federal-hormis', 'no', { state: 'Bihar' });
  is('federal-hormis', 'no', { course: 'arts' });
  is('apf-girls', 'eligible');
  is('apf-girls', 'no', { school: 'other' });
  is('apf-girls', 'check', { school: null });
  is('apf-girls', 'no', { state: 'Kerala' });
  is('ksb-pmss', 'no');
  is('ksb-pmss', 'eligible', { flags: ['exServiceFamily'] });
  is('ksb-pmss', 'no', { flags: ['exServiceFamily'], marks12: 59 });
  is('ffe', 'no', { income: 400000 });
  is('vidyadhan-mathura', 'eligible', { state: 'Uttar Pradesh' });
  is('sc-post-matric', 'eligible', { category: 'SC', income: 250000 });
  is('sc-post-matric', 'no', { category: 'SC', income: 250001 });
});
test('the scholarships added for January fit the right students, and nobody else', () => {
  const by = id => all.find(s => s.id === id), p = { gender: 'female', category: 'General', state: 'Odisha', level: 'class11', income: 200000, marks10: 80, disability: 0, flags: [], school: 'government' };
  const is = (id, want, x = {}) => { const s = by(id); assert.ok(s, id); assert.equal(evaluate(s, { ...p, ...x }, null).status, want, `${id} ${JSON.stringify(x)}`); };
  is('icai-ca', 'check', { level: 'professional', income: 500000 }); is('icai-ca', 'no', { level: 'professional', income: 500001 }); is('icai-ca', 'no', { level: 'ug' });
  is('odisha-junior-merit', 'eligible', { income: 600000 }); is('odisha-junior-merit', 'no', { income: 600001 }); is('odisha-junior-merit', 'no', { marks10: 59 }); is('odisha-junior-merit', 'no', { state: 'Bihar' }); is('odisha-junior-merit', 'no', { level: 'class12' });
  is('odisha-pathani-samanta', 'eligible', { income: 9000000 }); is('odisha-pathani-samanta', 'no', { state: 'Assam' }); is('odisha-pathani-samanta', 'no', { level: 'class10' });
  is('odisha-abroad', 'eligible', { level: 'pg', category: 'ST', flags: ['abroadOffer'], marksPrev: 65, income: 1200000 }); is('odisha-abroad', 'no', { level: 'pg', category: 'ST', marksPrev: 65 }); is('odisha-abroad', 'no', { level: 'pg', category: 'OBC', flags: ['abroadOffer'], marksPrev: 65 }); is('odisha-abroad', 'no', { level: 'pg', category: 'SC', flags: ['abroadOffer'], marksPrev: 64 });
  const hr = { state: 'Haryana', level: 'ug', year: 1, course: 'science', marks12: 80 }; is('haryana-pose', 'check', hr); is('haryana-pose', 'eligible', { ...hr, marks12: 85 }); is('haryana-pose', 'no', { ...hr, marks12: 79 }); is('haryana-pose', 'no', { ...hr, year: 2 }); is('haryana-pose', 'no', { ...hr, course: 'engineering' }); is('haryana-pose', 'no', { ...hr, state: 'Punjab' });
  const tn = { state: 'Tamil Nadu', level: 'ug' }; is('tn-pudhumai-penn', 'eligible', tn); is('tn-pudhumai-penn', 'no', { ...tn, gender: 'male' }); is('tn-pudhumai-penn', 'no', { ...tn, level: 'pg' }); is('tn-pudhumai-penn', 'no', { ...tn, state: 'Kerala' }); is('tn-pudhumai-penn', 'check', { ...tn, school: null });
  is('tn-tamil-pudhalvan', 'eligible', { ...tn, gender: 'male' }); is('tn-tamil-pudhalvan', 'no', tn); is('tn-tamil-pudhalvan', 'check', { ...tn, gender: 'male', school: 'other' });
  const wb = { state: 'West Bengal', income: 120000, dob: '2010-06-01' }; is('wb-kanyaratna', 'eligible', wb); is('wb-kanyaratna', 'no', { ...wb, income: 120001 }); is('wb-kanyaratna', 'check', { ...wb, income: 900000, flags: ['orphan'] }); is('wb-kanyaratna', 'check', { ...wb, income: 900000, disability: 45 }); is('wb-kanyaratna', 'no', { ...wb, gender: 'male' }); is('wb-kanyaratna', 'no', { ...wb, dob: '2004-01-01' }); is('wb-kanyaratna', 'check', { ...wb, dob: null });
});
test('students who had nothing before now have something to look at', () => {
  const open = p => all.filter(s => ['eligible', 'check'].includes(evaluate(s, { category: 'General', gender: 'male', income: 200000, flags: [], ...p }, null).status)).length;
  assert.ok(open({ level: 'professional' }) >= 1); assert.ok(open({ level: 'class11', state: 'Odisha' }) >= 2); assert.ok(open({ level: 'iti', state: 'Tamil Nadu', year: 1 }) >= 1); assert.ok(open({ level: 'class9', gender: 'female', state: 'West Bengal', income: 100000 }) >= 1);
});
