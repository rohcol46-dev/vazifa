import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseStates, mergeStates, believableStates } from '../scripts/sources.mjs';
import { forStudent, linkFor } from '../public/lib/states.js';
import { evaluate, rank, missed, whenText, STATES } from '../public/lib/match.js';
import { stillLit } from '../public/lib/box.js';

const row = (name, dates = '') => `<div class="row mb-4 border-1 border-bottom"><h6> ${name} (Welfare Based Scheme)</h6>${dates}<a href="/public/x.pdf" target="_blank">Specifications</a></div>`;
const open = (d, verify = '28-02-2027') => `<span>Scheme  Open from : 01-07-2026 </span><span>Student Application  Open till : ${d} </span><span>Defective Application Verification  Open till:${verify} </span><span>Institute Verification Open till:${verify} </span><span>DNO/SNO/MNO Verification Open till:15-03-2027 </span>`;
const group = (state, ...rows) => `<h7 class="accordion-header"><button class="accordion-button collapsed" type="button">\n ${state}\n </button></h7><div>${rows.join('')}</div>`;
const PAGE = `<select><option>State of Delhi</option></select><div class="row mb-4 border-1 border-bottom"><fieldset>` + [
  group('State of Delhi', row('Post Matric Scholarship For SC Students - Delhi', open('15-02-2027')), row('Pre-Matric Scholarship For SC Students Of Parents Engaged In Unclean Occupation(Class 1-10)-Delhi', open('01-01-2027'))),
  group('State of Tripura', row('Dr.Ambedkar Post Matric Scholarship For Economically Backward Classes (EBC) -Tripura', open('31-01-2027')), row('Postmatric Scholarship For OBC Students - Tripura', open('31-12-2026')), row('Pre Matric SC (Class Ix And X)-Tripura', open('10-01-2027'))),
  group('UT of The Dadra Nagar Haveli and Daman and Diu', row('Pre Matric Scholarship To ST Students-Dnhdd', open('30-12-2026'))),
  group('State of Sikkim', row('Post Matric Scholarship Scheme For ST Students-Sikkim', '<span>Student Application Closed on : 31-10-2026 </span><span>Institute Verification Closed on :15-11-2026 </span>')),
  group('State of West Bengal', row('Centrally Sponsored Post Matric Scholarsip Scheme For SC -West Bengal', '<span>Scheme : NOT YET OPENED </span><span>Student Application : NOT YET OPENED </span>')),
  group('UT of Puducherry', row('Centrally Sponsored Scheme Of Pre Matric Scholarship To OBC Studetnts(Class I To Class V) - Puducherry', open('31-12-2026'))),
  group('State of Punjab', row('PM YASASVI Pre Matric Scholarship Scheme For OBC EBC DNT-Punjab', open('24-12-2026'))),
].join('') + '</fieldset></div>';
const rows = parseStates(PAGE), at = (id, state) => rows.filter(r => r.id === id && r.state === state);
const scheme = (id, categories, extra = {}) => ({ id, name: id, stateRun: true, deadline: null, dateNote: 'Your state sets the last date', source: 'Ministry', url: 'https://ministry.example', notes: [], docs: ['x'], rules: { levels: ['class11'], categories }, ...extra });
const LIST = [scheme('sc-post-matric', ['SC']), scheme('obc-post-matric', ['OBC', 'EBC', 'DNT']), scheme('st-post-matric', ['ST'])], merged = mergeStates(LIST, rows, '2026-12-22').scholarships, by = id => merged.find(s => s.id === id);
const kid = (state, category) => ({ level: 'class11', state, category, flags: [] });

test('reads each state’s own dates from the portal, and knows which scheme each odd name belongs to', () => {
  assert.deepEqual(at('sc-post-matric', 'Delhi'), [{ id: 'sc-post-matric', state: 'Delhi', nsp: 'Post Matric Scholarship For SC Students - Delhi (Welfare Based Scheme)', deadline: '2027-02-15', opened: '2026-07-01', fixBy: '2027-02-28', verifyBy: '2027-02-28', finalBy: '2027-03-15' }]);
  assert.deepEqual(at('obc-post-matric', 'Tripura').map(r => [r.for, r.deadline]), [[['EBC'], '2027-01-31'], [['OBC'], '2026-12-31']]);
  assert.equal(at('st-pre-matric', 'Dadra and Nagar Haveli and Daman and Diu').length, 1); assert.equal(at('sc-pre-matric', 'Tripura')[0].deadline, '2027-01-10');
  assert.equal(at('st-post-matric', 'Sikkim')[0].deadline, '2026-10-31'); assert.equal(at('sc-post-matric', 'West Bengal')[0].soon, true); assert.ok(!('for' in at('obc-pre-matric', 'Punjab')[0]));
  assert.ok(rows.every(r => STATES.includes(r.state)));
});
test('schemes for cleaners’ children and for small classes are not mistaken for the main ones', () => {
  assert.equal(at('sc-pre-matric', 'Delhi').length, 0); assert.equal(at('obc-pre-matric', 'Puducherry').length, 0);
});
test('a student sees the last date of their own state and category', () => {
  assert.equal(forStudent(by('sc-post-matric'), kid('Delhi', 'SC')).deadline, '2027-02-15');
  assert.equal(forStudent(by('obc-post-matric'), kid('Tripura', 'EBC')).deadline, '2027-01-31'); assert.equal(forStudent(by('obc-post-matric'), kid('Tripura', 'OBC')).deadline, '2026-12-31');
  assert.equal(forStudent(by('obc-post-matric'), kid('Tripura', 'DNT')).deadline, null, 'nothing is said about this group, so nothing is claimed');
  assert.equal(forStudent(by('sc-post-matric'), kid('Bihar', 'SC')).deadline, null); assert.equal(forStudent(by('sc-post-matric'), {}).deadline, null);
  assert.equal(forStudent({ id: 'x', deadline: '2027-01-01' }, kid('Delhi', 'SC')).deadline, '2027-01-01');
});
test('matching, the box and the words on screen all use that date', () => {
  const s = by('sc-post-matric'), delhi = kid('Delhi', 'SC'), m = evaluate(s, delhi, '2026-12-22'); assert.equal(m.daysLeft, 55); assert.equal(whenText(forStudent(s, delhi), m), '55 days left');
  const st = by('st-post-matric'), sikkim = kid('Sikkim', 'ST'); assert.equal(evaluate(st, sikkim, '2026-12-22').status, 'closed'); assert.equal(stillLit([st], sikkim, '2026-12-22').size, 0); assert.equal(rank([st], sikkim, '2026-12-22').length, 0);
  const gone = missed([st], sikkim, '2026-12-22'); assert.equal(gone.length, 1); assert.equal(gone[0].s.deadline, '2026-10-31');
  const wb = kid('West Bengal', 'SC'), w = evaluate(s, wb, '2026-12-22'); assert.equal(w.status, 'eligible'); assert.match(whenText(forStudent(s, wb), w), /not open yet in your state/i);
});
test('the link goes where the student really applies', () => {
  assert.equal(linkFor(by('sc-post-matric'), kid('Delhi', 'SC')).url, 'https://scholarships.gov.in/'); assert.equal(linkFor(by('sc-post-matric'), kid('Maharashtra', 'SC')).name, 'MahaDBT');
});
test('a refresh replaces the portal’s dates, keeps the ones read by a person, and says what moved', () => {
  const old = [scheme('sc-post-matric', ['SC'], { byState: { Delhi: [{ nsp: 'x', deadline: '2027-01-31' }], Karnataka: [{ deadline: '2027-01-31', checked: '2026-12-22' }], Goa: [{ nsp: 'gone', deadline: '2026-11-30' }] } }), { id: 'own', rules: {}, deadline: '2027-01-01' }];
  const r = mergeStates(old, rows, '2026-12-23'), [s, own] = r.scholarships;
  assert.equal(s.byState.Delhi[0].deadline, '2027-02-15'); assert.deepEqual(s.byState.Karnataka, old[0].byState.Karnataka); assert.ok(!('Goa' in s.byState)); assert.deepEqual(own, old[1]);
  assert.ok(r.changed.some(t => /Delhi.*2027-01-31.*2027-02-15/.test(t))); assert.deepEqual(Object.keys(s.byState), Object.keys(s.byState).toSorted(), 'always in the same order, so a day without news changes nothing');
  assert.equal(s.checked, '2026-12-23');
});
test('a page that is empty or half loaded changes nothing', () => {
  assert.equal(believableStates(merged, rows), true); assert.equal(believableStates(merged, rows.slice(0, 1)), false); assert.equal(believableStates(merged, []), false); assert.equal(believableStates(LIST, rows), true);
});
test('the daily job reads the second list too, and one list failing does not stop the other', () => {
  const code = readFileSync(new URL('../scripts/refresh.mjs', import.meta.url), 'utf8'); assert.match(code, /centralsOrsponsoredOrstate/); assert.match(code, /sponserscheme/); assert.ok(code.match(/\bcatch\b/g).length >= 2);
});
