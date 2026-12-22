import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toICS, neededDocs } from '../public/lib/plan.js';

const saved = [
  { id: 'a', name: 'Pragati, for girls; degree', deadline: '2026-12-31', url: 'https://x.in/a', docs: ['Income certificate', 'Class 12 marksheet'] },
  { id: 'b', name: 'B', deadline: '2027-01-10', url: 'https://x.in/b', docs: ['Income certificate', 'Fee receipt'] },
];
test('calendar file has one event per deadline with reminders before it', () => {
  const ics = toICS(saved, new Date('2026-12-22T06:00:00Z'));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 4);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261231') && ics.includes('DTEND;VALUE=DATE:20270101'));
  assert.ok(ics.includes('Pragati\\, for girls\\; degree'));
  assert.ok(ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
});
test('document list puts the one needed most often first and remembers what you have', () => {
  const d = neededDocs(saved, ['Fee receipt']);
  assert.deepEqual(d[0], { name: 'Income certificate', count: 2, have: false });
  assert.equal(d.at(-1).name, 'Fee receipt');
  assert.equal(d.at(-1).have, true);
});
test('calendar: a round that opens later gets its opening day too, and no date means no event', () => {
  const ics = toICS([{ id: 'o', name: 'O', opens: '2027-01-10', deadline: '2027-01-31', url: 'https://x.in', docs: [] }, { id: 'n', name: 'N', deadline: null, url: 'https://x.in', docs: [] }], new Date('2026-12-22T06:00:00Z'));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2); assert.ok(ics.includes('20270110') && ics.includes('Opens today')); assert.ok(!ics.includes('UID:n@'));
});
