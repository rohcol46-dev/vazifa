import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseNSP, merge, believable, needsHelp, due } from '../scripts/sources.mjs';

const NSP = `<div class="row mb-4 border-1 border-bottom"><h6> AICTE - Pragati Scholarship Scheme For Girl Students ( Technical Degree) (Merit Based Scheme)</h6>
<!-- <span>Student Application  Open till : 01-01-2020 </span> --><span>Student Application  Open till : 15-01-2027 </span><a href="https://scholarships.gov.in/a_G.pdf" target="_blank">Specifications</a></div>`;
const NAME = 'AICTE - Pragati Scholarship Scheme For Girl Students ( Technical Degree) (Merit Based Scheme)';

test('reads scheme names, last dates and guidelines from the government portal, ignoring commented-out dates', () => {
  assert.deepEqual(parseNSP(NSP), [{ name: NAME, deadline: '2027-01-15', guideline: 'https://scholarships.gov.in/a_G.pdf' }]);
});
test('a refresh updates dates on government schemes and leaves hand-checked records alone', () => {
  const old = [{ id: 'nsp-p', name: 'P', nspName: NAME, deadline: '2026-12-31', checked: '2026-12-22', notes: [], rules: { genders: ['female'] } }, { id: 'own', name: 'Own', deadline: null, checked: '2026-12-22', notes: [], rules: {} }];
  const { scholarships: [p, own], report } = merge(old, parseNSP(NSP), '2027-01-02');
  assert.equal(p.deadline, '2027-01-15'); assert.equal(p.checked, '2027-01-02'); assert.deepEqual(p.rules, { genders: ['female'] }); assert.deepEqual(own, old[1]); assert.equal(report.changed.length, 1);
});
test('a page that fails to load, or loads empty, never changes the list', () => {
  const old = [{ id: 'nsp-p', name: 'P', nspName: NAME, deadline: '2026-12-31', notes: [], rules: {} }];
  for (const bad of [null, []]) { const r = merge(old, bad, '2026-12-23'); assert.deepEqual(r.scholarships, old); assert.deepEqual(r.report.missing, []); }
});
test('says so when a scheme has disappeared from the portal, and stops saying so if it returns', () => {
  const old = [{ id: 'x', name: 'Gone', nspName: 'Gone scheme', deadline: '2027-01-31', checked: '2026-12-01', notes: ['A'], rules: {} }], other = { name: 'Else', deadline: '2027-01-31' };
  const one = merge(old, [other], '2026-12-22'); assert.deepEqual(one.report.missing, ['Gone']); assert.match(one.scholarships[0].notes[0], /not listed on the portal/i); assert.equal(one.scholarships[0].checked, '2026-12-01');
  assert.equal(merge(one.scholarships, [other], '2026-12-23').scholarships[0].notes.length, 2);
  assert.deepEqual(merge(one.scholarships, [other, { name: 'Gone scheme', deadline: '2027-01-31' }], '2026-12-23').scholarships[0].notes, ['A']);
});
test('new schemes on the portal are reported for a person to read, not added blindly', () => {
  const r = merge([], [{ name: 'Brand new', deadline: '2027-02-01' }, { name: 'Over', deadline: '2026-01-01' }], '2026-12-22');
  assert.deepEqual(r.scholarships, []); assert.deepEqual(r.report.unknown, ['Brand new']);
});
test('the refresh reads only the government portal', () => {
  const code = readFileSync(new URL('../scripts/refresh.mjs', import.meta.url), 'utf8') + readFileSync(new URL('../scripts/sources.mjs', import.meta.url), 'utf8');
  assert.deepEqual([...new Set([...code.matchAll(/https?:\/\/([^/'"`]+)/g)].map(m => m[1]))], ['scholarships.gov.in']);
});
test('a page that has lost most schemes we know are open is not believed', () => {
  const old = Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, nspName: `Scheme ${i}`, deadline: '2027-01-31' })), live = n => old.slice(0, n).map(s => ({ name: s.nspName, deadline: s.deadline }));
  assert.equal(believable(old, live(6), '2026-12-22'), true); assert.equal(believable(old, live(3), '2026-12-22'), true); assert.equal(believable(old, live(2), '2026-12-22'), false); assert.equal(believable(old, [], '2026-12-22'), false);
  assert.equal(believable(old, live(1), '2027-02-01'), true, 'after the last dates it is normal for schemes to leave the page');
});
test('listings checked by hand come up for another look after thirty days, the oldest first', () => {
  const s = (id, checked, nspName) => ({ id, checked, nspName }); assert.deepEqual(due([s('new', '2026-12-22'), s('b', '2026-12-10'), s('a', '2026-12-01'), s('auto', '2026-01-01', 'X')], '2027-01-12').map(x => x.id), ['a', 'b']);
});
test('someone is told when the dates could not be read for more than ten days', () => {
  assert.equal(needsHelp('2026-12-22', '2026-12-23'), false); assert.equal(needsHelp('2026-12-22', '2027-01-01'), false); assert.equal(needsHelp('2026-12-22', '2027-01-02'), true);
});
test('when the portal swaps the rules document, the link follows and a person is told to read it', () => {
  const old = [{ id: 'p', name: 'P', nspName: NAME, deadline: '2027-01-15', guideline: 'https://scholarships.gov.in/old.pdf', checked: '2026-12-22', notes: [], rules: {} }], { scholarships: [p], report } = merge(old, parseNSP(NSP), '2027-01-02');
  assert.equal(p.guideline, 'https://scholarships.gov.in/a_G.pdf'); assert.deepEqual(report.rules, ['P https://scholarships.gov.in/a_G.pdf']); assert.deepEqual(merge([p], parseNSP(NSP), '2027-01-03').report.rules, []);
  assert.equal(merge(old, [{ name: NAME, deadline: '2027-01-15', guideline: null }], '2027-01-02').scholarships[0].guideline, 'https://scholarships.gov.in/old.pdf');
});
test('reads when each scheme opened, and by when the college and the state must verify the forms', () => {
  const more = NSP.replace('<a href', '<span>Scheme  Open from : 01-06-2026 </span><span>Defective Application Verification  Open till:16-01-2027 </span><span>Institute Verification Open till:15-01-2027 </span><span>DNO/SNO/MNO Verification Open till:31-01-2027 </span><a href'), [s] = parseNSP(more);
  assert.deepEqual([s.opened, s.fixBy, s.verifyBy, s.finalBy], ['2026-06-01', '2027-01-16', '2027-01-15', '2027-01-31']);
  const [m] = merge([{ id: 'p', name: 'P', nspName: NAME, deadline: '2026-12-31', verifyBy: '2027-01-02', notes: [], rules: {} }], [s], '2027-01-02').scholarships; assert.equal(m.verifyBy, '2027-01-15'); assert.equal(m.finalBy, '2027-01-31'); assert.equal(m.opened, '2026-06-01');
});
test('a state’s date that a person read comes up for another look after thirty days', () => {
  const s = { id: 'sc-post-matric', name: 'SC scheme', stateRun: true, checked: '2027-02-01', byState: { Karnataka: [{ deadline: '2027-01-31', checked: '2026-12-22' }], Delhi: [{ nsp: 'x', deadline: '2027-02-15' }] } };
  const d = due([s], '2027-02-01'); assert.equal(d.length, 1); assert.match(d[0].name, /SC scheme.*Karnataka/); assert.match(d[0].url, /ssp\.karnataka\.gov\.in/); assert.deepEqual(due([s], '2027-01-10'), []);
});
