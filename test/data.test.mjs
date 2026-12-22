import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, COURSES, STATES, CATEGORIES, GENDERS, FLAGS, SCHOOLS, evaluate } from '../public/lib/match.js';
import { EMBLEMS, INKS } from '../public/lib/label.js';
const { scholarships: all, updated } = JSON.parse(readFileSync(new URL('../public/data/scholarships.json', import.meta.url)));
const KEYS = ['levels', 'years', 'lateral', 'genders', 'states', 'categories', 'courses', 'incomeMax', 'incomeStrict', 'incomeFree', 'marks', 'disability', 'ageMax', 'flagsAny', 'school', 'anyOf'];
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
    within(r.genders, GENDERS, 'gender'); within(r.flagsAny, FLAGS, 'flag'); if (r.incomeFree) { within([r.incomeFree.flag], FLAGS, 'flag'); assert.ok(r.incomeFree.text && r.incomeMax, s.id); } within(r.school, SCHOOLS, 'school');
  }
});
test('every special situation we ask about is used by at least one scholarship', () => {
  const used = new Set(all.flatMap(s => [...(s.rules.flagsAny || []), ...(s.rules.lateral ? ['lateral'] : []), ...(s.rules.disability ? ['disability'] : [])]));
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
