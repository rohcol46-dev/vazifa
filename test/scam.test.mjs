import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkMessage, headline, checkLink, warningText } from '../public/lib/scam.js';
const { scholarships: all } = JSON.parse(readFileSync(new URL('./fixtures/list.json', import.meta.url)));
const run = t => checkMessage(t, all), signs = t => run(t).signs.map(s => s.key);

test('catches the fake laptop scheme that PIB warned about, and shows the words it reacted to', () => {
  const r = run('🎉 Govt of India National Student Laptop Scheme 2026! Free laptop for all students. Apply now: http://laptop-gov.in.apply-now.xyz/form Forward to 10 groups');
  assert.equal(r.level, 'danger'); const k = r.signs.map(s => s.key); for (const x of ['fake', 'forward', 'lookalike']) assert.ok(k.includes(x), x);
  assert.ok(r.signs.every(s => s.quote && s.why)); assert.match(r.signs.find(s => s.key === 'fake').why, /PIB/);
});
test('asking for a fee, an OTP or a PIN is always a danger sign', () => {
  for (const t of ['Pay ₹499 registration fee by UPI to get your scholarship', 'Your scholarship is approved. Share the OTP you received', 'Processing charge Rs. 250 only', 'छात्रवृत्ति पाने के लिए ₹500 शुल्क जमा करें', 'Enter your UPI PIN to receive ₹10,000', 'OTP bhejo turant'])
    assert.equal(run(t).level, 'danger', t);
});
test('a real warning that says "never share your OTP" or "there is no fee" is not treated as asking for one', () => {
  for (const t of ['Never share your OTP with anyone', 'There is no application fee for this scholarship', 'Do not pay any fee to anyone', 'No registration fee. Apply on https://scholarships.gov.in']) assert.deepEqual(signs(t).filter(k => ['fee', 'secret'].includes(k)), [], t);
});
test('a genuine notice raises no signs and points to our own checked record', () => {
  const r = run('AICTE Pragati scholarship applications are open till 31-12-2026 on https://scholarships.gov.in');
  assert.equal(r.level, 'none'); assert.ok(r.known.some(k => k.id === 'nsp-pragati-degree')); assert.equal(r.links[0].kind, 'official');
});
test('sees through look-alike addresses', () => {
  const kind = u => checkLink(u, all).kind;
  assert.equal(kind('https://scholarships.gov.in/x'), 'official'); assert.equal(kind('https://pmsonline.bihar.gov.in'), 'official'); assert.equal(kind('https://www.federal.bank.in/x'), 'official'); assert.equal(kind('https://scholarships.gov.in:443/x'), 'official');
  for (const u of ['https://scholarships.gov.in.apply.com', 'http://scholarship-gov.in', 'https://nsp-gov-in.online', 'https://scholarships.gov.in@evil.site/x', 'https://xn--scholarshps-ubb.gov.co', 'http://gov.in-form.top']) assert.equal(kind(u), 'lookalike', u);
  for (const u of ['https://bit.ly/3abc', 'tinyurl.com/abc', 'https://cutt.ly/x']) assert.equal(kind(u), 'hidden', u);
  assert.equal(kind('https://wa.me/919999999999'), 'chat'); assert.equal(kind('https://example.com/apply'), 'other');
});
test('finds links without http, and shows the part of the address that matters', () => {
  const r = run('apply at scholarships.gov.in.apply-now.xyz/form today'); assert.equal(r.links.length, 1); assert.equal(r.links[0].owner, 'apply-now.xyz');
  assert.equal(checkLink('https://a.b.example.co.in/x', all).owner, 'example.co.in');
  assert.equal(run('Last date is 31.12.2026. Marks 60.5% needed. Class 9.Apply soon').links.length, 0);
});
test('it never tells anyone that a message is safe', () => {
  for (const t of ['hello', 'Pragati on https://scholarships.gov.in', 'Pay ₹500 fee', 'Join https://wa.me/91999']) assert.doesNotMatch(headline(run(t)), /\bsafe\b|genuine|verified/i, t);
  assert.match(headline(run('hello')), /does not (prove|mean)/i);
});
test('the warning to send on says what was found and where to get help, without repeating the bad link', () => {
  const t = warningText(run('Pay ₹499 fee at http://laptop-gov.in.apply-now.xyz/form')); assert.match(t, /1930/); assert.match(t, /cybercrime\.gov\.in/); assert.doesNotMatch(t, /apply-now\.xyz\/form|https?:\/\/laptop/);
});
test('empty and enormous messages are handled quickly', () => {
  assert.equal(checkMessage('   ', all), null); const t = Date.now(); run('pay fee otp http://a.b '.repeat(20000)); run('a.'.repeat(60000)); run('न'.repeat(100000)); assert.ok(Date.now() - t < 1500, `${Date.now() - t} ms`);
});
test('a notice that says there is nothing to pay is not mistaken for a demand', () => {
  for (const t of ['Application fee: Nil. Apply on https://scholarships.gov.in', 'Application fees are not charged by the Foundation.', 'Registration fee - zero', 'The scholarship covers tuition fees of Rs. 50,000 per year.']) assert.equal(run(t).level, 'none', t);
  assert.equal(run('Processing fee will be refunded with your scholarship').level, 'danger');
});
test('claiming to be the government while linking somewhere else is a warning sign', () => {
  for (const t of ['PM Modi Scholarship Yojana 2026: ₹75,000 for all students. Apply https://pm-scholarship.in/apply', 'सरकार की नई छात्रवृत्ति योजना, आवेदन करें http://sarkari-yojna.online']) { assert.notEqual(run(t).level, 'none', t); assert.ok(signs(t).includes('claims'), t); }
  assert.ok(!signs('Govt of India scholarship, apply on https://scholarships.gov.in').includes('claims')); assert.ok(!signs('Our college scholarship cell has moved to example.com').includes('claims'));
});
