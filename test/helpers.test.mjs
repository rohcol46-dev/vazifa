import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, STATES, LEVELS } from '../public/lib/match.js';
import { ahead, laterLevels } from '../public/lib/ahead.js';
import { nextStep } from '../public/lib/next.js';
import { sheetRows, BY_HAND, sheetText } from '../public/lib/forms.js';
import { clean, readBackup } from '../public/lib/backup.js';
import { portalFor, linkFor } from '../public/lib/states.js';
import { reportLink } from '../public/lib/forms.js';
import { pickWriter, promptText } from '../public/lib/ai.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('./fixtures/list.json', import.meta.url))), TODAY = '2026-12-22', by = id => all.find(s => s.id === id);
const girl12 = { level: 'class12', course: 'science', gender: 'female', category: 'General', state: 'Karnataka', income: 280000, marks10: 80, flags: [], school: 'government' };

test('plan ahead: a Class 12 student sees what opens when she starts engineering', () => {
  const r = ahead(all, girl12, { level: 'ug', course: 'engineering' }); assert.equal(r.now, 0);
  const ids = r.opens.map(x => x.s.id); for (const id of ['nsp-pragati-degree', 'nsp-csss', 'federal-hormis', 'apf-girls', 'ffe']) assert.ok(ids.includes(id), id); assert.equal(r.then, ids.length);
});
test('plan ahead ignores this year’s last dates, and marks matter', () => {
  const s = [{ id: 'x', deadline: '2020-01-01', rules: { levels: ['ug'], marks: { c12: 70 } } }];
  assert.equal(ahead(s, girl12, { level: 'ug' }).opens.length, 1); assert.equal(ahead(s, girl12, { level: 'ug', marks12: 69 }).opens.length, 0); assert.equal(ahead(s, girl12, { level: 'ug', marks12: 70 }).opens.length, 1);
});
test('plan ahead only offers later stages', () => {
  assert.deepEqual(laterLevels('class12'), ['iti', 'diploma', 'ug']); assert.deepEqual(laterLevels('ug'), ['pg', 'phd']); assert.ok(!laterLevels('class9').includes('class9')); assert.deepEqual(laterLevels('phd'), []);
  for (const l of Object.keys(LEVELS)) assert.ok(laterLevels(l).every(x => x in LEVELS), l);
});

const item = (id, status = 'todo', p = {}) => ({ s: by(id), status, m: evaluate(by(id), { level: 'ug', year: 1, course: 'engineering', gender: 'female', category: 'General', state: 'Karnataka', income: 280000, marks12: 80, flags: [], school: 'government', ...p }, TODAY) });
test('one next step: the slow papers first, while there is time', () => {
  const r = nextStep({ list: [item('nsp-csss'), item('federal-hormis')], have: [] }); assert.equal(r.kind, 'doc'); assert.equal(r.doc, 'Income certificate'); assert.match(r.text, /^Both of your scholarships need it\./);
});
test('one next step: with three days or less left, apply now', () => {
  const x = item('nsp-csss'); x.m = { ...x.m, daysLeft: 2 }; const r = nextStep({ list: [item('apf-girls'), x], have: [] }); assert.equal(r.kind, 'apply'); assert.equal(r.s.id, 'nsp-csss');
});
test('one next step: an unanswered question comes before the remaining papers', () => {
  const r = nextStep({ list: [item('nsp-csss', 'todo', { income: null })], have: ['Income certificate'] }); assert.equal(r.kind, 'answer');
});
test('one next step: papers ready means apply; a form sent on the portal still has to be verified; elsewhere, look for more; an empty list says so', () => {
  const s = by('nsp-csss'); assert.equal(nextStep({ list: [item('nsp-csss')], have: s.docs }).kind, 'apply'); assert.equal(nextStep({ list: [item('nsp-csss', 'applied')], have: [] }).kind, 'verify'); assert.equal(nextStep({ list: [item('federal-hormis', 'applied')], have: [] }).kind, 'done'); assert.equal(nextStep({ list: [], have: [] }).kind, 'find');
});
test('one next step: a round that is not open yet is not something to apply to today', () => {
  const r = nextStep({ list: [item('apf-girls')], have: by('apf-girls').docs }); assert.equal(r.kind, 'register'); assert.match(r.text, /10 January 2027/);
});

test('the form sheet formats details the way forms ask, and shows what is missing', () => {
  const rows = sheetRows({ name: 'Asha Patil', dob: '2008-01-02', income: 350000, gender: 'female', level: 'ug', year: 1, course: 'engineering', state: 'Goa', marks12: 82.5 }).flatMap(g => g.rows), v = l => rows.find(r => r.label === l);
  assert.equal(v('Date of birth').value, '02/01/2008'); assert.equal(v('Family income in a year').copy, '350000'); assert.equal(v('Family income in a year').value, '₹3,50,000'); assert.equal(v('Class 12 marks').copy, '82.5'); assert.equal(v('Father’s name').value, null);
});
test('the form sheet never holds Aadhaar or bank details, even if they get into the profile', () => {
  const t = JSON.stringify(sheetRows({ name: 'A', aadhaar: '123412341234', account: '99887766', ifsc: 'SBIN0001', password: 'x' })) + sheetText({ name: 'A', aadhaar: '123412341234' });
  assert.doesNotMatch(t, /1234|9988|SBIN/); assert.ok(BY_HAND.some(x => /Aadhaar/.test(x)) && BY_HAND.some(x => /account/i.test(x)));
});

test('a backup comes back exactly as it was saved', () => {
  const s = { profile: { name: 'Asha', level: 'ug', year: 1, income: 350000, flags: ['orphan'], story: { need: 'fees' } }, saved: { 'nsp-csss': { status: 'applied', name: 'CSSS', drafts: [{ q: 'Why?', text: 'Because.' }] } }, skipped: ['ffe'], have: ['Photo'] };
  assert.deepEqual(readBackup(JSON.stringify(s)).state, s);
});
test('a wrong, broken or tampered backup is refused or cleaned, never trusted', () => {
  for (const bad of ['', 'hello', '[]', '{}', '{"a":1}', 'null', '{"profile":5}']) assert.equal(readBackup(bad).ok, false, bad);
  assert.equal(readBackup('x'.repeat(3e6)).ok, false);
  const c = clean(JSON.parse('{"profile":{"level":"wizard","income":"lots","year":99,"gender":"female","flags":["orphan","nope"],"evil":"x","name":{"a":1},"__proto__":{"admin":true}},"saved":{"__proto__":{"status":"won"},"a":{"status":"hacked","drafts":[{"q":"q","text":7},{"q":"ok","text":"t"}]}},"skipped":[1,"b"],"have":"x"}'));
  assert.deepEqual(c.profile, { gender: 'female', flags: ['orphan'], story: {} }); assert.deepEqual(c.saved, { a: { status: 'todo', drafts: [{ q: 'ok', text: 't' }] } }); assert.deepEqual(c.skipped, ['b']); assert.deepEqual(c.have, []); assert.equal({}.admin, undefined);
});
test('an answer that was typed but not saved yet survives, and is checked like everything else', () => {
  const s = { profile: { flags: [], story: {} }, saved: {}, skipped: [], have: [], unsaved: { 'nsp-csss': { q: 'Why?', text: 'My father drives an auto.' } } }; assert.deepEqual(readBackup(JSON.stringify(s)).state, s);
  const c = clean(JSON.parse('{"profile":{},"unsaved":{"__proto__":{"q":"x","text":"y"},"a b":{"q":"","text":"t"},"ok":{"q":"","text":"t","evil":1},"empty":{"q":"q","text":"  "},"bad":{"q":1,"text":"t"}}}')); assert.deepEqual(c.unsaved, { ok: { q: '', text: 't' } });
  assert.ok(!('unsaved' in clean({ profile: {} })));
});
test('someone who has not been asked about special situations stays "not asked"', () => { assert.equal(clean({ profile: {} }).profile.flags, null); assert.deepEqual(clean({ profile: { flags: [] } }).profile.flags, []); });

test('every state gets a working place to apply: its own portal or the national one', () => {
  for (const s of STATES) { const p = portalFor(s, 'SC'); assert.match(p.url, /^https:\/\/[a-z0-9.-]+\.(gov|nic|ac)\.in\//, s); assert.ok(p.name, s); }
  assert.equal(portalFor('Maharashtra').url, 'https://mahadbt2.maharashtra.gov.in/'); assert.equal(portalFor('Mizoram').own, false); assert.notEqual(portalFor('West Bengal', 'SC').url, portalFor('West Bengal', 'General').url);
});
test('nobody is sent to a state website that only serves other categories', () => {
  const at = (s, c) => portalFor(s, c);
  for (const s of ['Bihar', 'Chhattisgarh', 'Delhi', 'Jharkhand', 'Kerala']) for (const c of ['General', 'EWS']) assert.notEqual(at(s, c).url, at(s, 'SC').url, `${s} ${c}`);
  assert.equal(at('Kerala', 'General').url, 'https://dcescholarship.kerala.gov.in/'); assert.equal(at('Jharkhand', 'General').own, false); assert.equal(at('Jharkhand', 'OBC').own, true); assert.equal(at('Tamil Nadu', 'SC').own, false);
  assert.notEqual(at('Bihar', 'SC').url, at('Bihar', 'OBC').url); assert.equal(at('Bihar', undefined).own, true);
  // This site’s security certificate ran out on 25 November 2026, so browsers show a warning in place of the page.
  for (const c of ['General', 'SC', 'OBC', undefined]) assert.doesNotMatch(at('Bihar', c).url, /pmsonline/);
});
test('the link for reporting a mistake works with any kind of page', () => {
  assert.equal(reportLink('https://github.com/a/b/issues/new', 'Mistake in x'), 'https://github.com/a/b/issues/new?title=Mistake+in+x');
  assert.equal(reportLink('https://forms.example/f?usp=link', 'Mistake in x'), 'https://forms.example/f?usp=link&title=Mistake+in+x');
});
test('state-run schemes link to the student’s own state, others to their own page', () => {
  assert.equal(linkFor(by('sc-post-matric'), { state: 'Bihar', category: 'SC' }).url, portalFor('Bihar', 'SC').url); assert.equal(linkFor(by('ffe'), { state: 'Bihar' }).url, 'https://ffe.org/scholarships/'); assert.match(linkFor(by('sc-post-matric'), {}).url, /scholarships\.gov\.in/);
});

test('picks the most private way to write that is available', () => {
  assert.equal(pickWriter({ server: { available: true }, builtin: 'available', language: 'Hindi' }), 'server'); assert.equal(pickWriter({ builtin: 'available', language: 'English' }), 'builtin'); assert.equal(pickWriter({ builtin: 'downloadable', language: 'English' }), 'download');
  assert.equal(pickWriter({ builtin: 'available', language: 'Hindi' }), 'none'); assert.equal(pickWriter({ builtin: 'unavailable', language: 'English' }), 'none'); assert.equal(pickWriter({ language: 'English' }), 'none');
});
test('the text to paste into another AI has the rules, the question and no name or contact details', () => {
  const t = promptText({ profile: { name: 'Asha Patil', phone: '9876543210', level: 'ug', story: { need: 'Hostel is 6500' } }, scholarship: by('nsp-csss'), question: 'Why you?', words: 150, language: 'English' });
  assert.match(t, /never invent/i); assert.ok(t.includes('Why you?') && t.includes('Hostel is 6500')); assert.doesNotMatch(t, /Asha|98765/);
});
test('the form sheet leaves a line for a disability that was ticked, and never makes up the percentage', () => {
  const line = p => sheetRows(p).flatMap(g => g.rows).find(r => r.label === 'Disability');
  assert.equal(line({ flags: [] }), undefined); assert.equal(line({}), undefined); assert.equal(line({ flags: ['disability'] }).value, null); assert.equal(line({ flags: ['disability'], disability: 55 }).value, '55%');
});
test('a guessed income is never printed on the form sheet as if it were exact', () => {
  const rows = p => sheetRows(p).flatMap(g => g.rows).find(r => /income/i.test(r.label)); assert.equal(rows({ income: 300000, incomeGuess: true }).value, null); assert.match(rows({ income: 300000, incomeGuess: true }).label, /certificate/i); assert.equal(rows({ income: 312500 }).copy, '312500'); assert.doesNotMatch(sheetText({ income: 300000, incomeGuess: true }), /3,00,000/);
});
