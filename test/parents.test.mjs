import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, DOC_NAMES, note, spoken, pickVoice, langFor } from '../public/lib/parents.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('./fixtures/list.json', import.meta.url)));
const SCRIPT = { hi: /[\u0900-\u097f]/g, mr: /[\u0900-\u097f]/g, bn: /[\u0980-\u09ff]/g, gu: /[\u0a80-\u0aff]/g, ta: /[\u0b80-\u0bff]/g, te: /[\u0c00-\u0c7f]/g, kn: /[\u0c80-\u0cff]/g, ml: /[\u0d00-\u0d7f]/g };
const by = id => all.find(s => s.id === id);

test('eight Indian languages, each shown in its own script', () => {
  assert.deepEqual(Object.keys(LANGS).sort(), ['en', ...Object.keys(SCRIPT)].sort());
  for (const [k, re] of Object.entries(SCRIPT)) assert.match(LANGS[k].native, new RegExp(re.source));
});
test('every document in the list has a name in every language, in the right script', () => {
  for (const d of new Set(all.flatMap(s => s.docs))) for (const [k, re] of Object.entries(SCRIPT)) { const t = DOC_NAMES[d]?.[k]; assert.ok(t, `${d} ${k}`); assert.ok((t.match(re) || []).length >= 2, `${d} ${k} ${t}`); }
});
test('the note carries the name, amount, last date, documents, a warning and the official page', () => {
  for (const k of Object.keys(LANGS)) for (const s of all) {
    const t = note(s, k, { url: s.url }); assert.ok(t.includes(s.name) && t.includes(s.url) && t.includes('OTP'), `${k} ${s.id}`); assert.doesNotMatch(t, /undefined|null|NaN|Invalid/);
    if (s.amount) assert.ok(t.includes('₹' + s.amount.toLocaleString('en-IN')), `${k} ${s.id}`);
    if (s.deadline) assert.ok(t.includes(s.deadline.slice(0, 4)) && t.includes(String(Number(s.deadline.slice(8)))), `${k} ${s.id}`);
    if (k !== 'en') for (const d of s.docs) assert.ok(t.includes(DOC_NAMES[d][k]), `${k} ${d}`);
  }
});
test('it never promises the money, and never invents an amount or a date', () => {
  assert.match(note(by('nsp-csss'), 'en', {}), /if selected/i); assert.doesNotMatch(note(by('nsp-police-pmss'), 'hi', {}), /₹/);
  assert.match(note(by('apf-girls'), 'en', {}), /10 January 2027.*31 January 2027/s); assert.match(note(by('sc-post-matric'), 'en', {}), /last date is not fixed/i);
});
test('reading aloud leaves out the web address', () => assert.doesNotMatch(spoken(by('nsp-csss'), 'hi', { url: 'https://scholarships.gov.in' }), /https?:/));
test('uses a voice that matches the language, preferring one that works offline', () => {
  const v = [{ lang: 'en-IN', localService: true }, { lang: 'hi-IN', localService: false }, { lang: 'hi_IN', localService: true, name: 'offline' }];
  assert.equal(pickVoice(v, 'hi').name, 'offline'); assert.equal(pickVoice(v, 'ta'), null);
});
test('starts in the language of the home state', () => assert.deepEqual(['Tamil Nadu', 'Maharashtra', 'Bihar', undefined].map(langFor), ['ta', 'mr', 'hi', 'hi']));
