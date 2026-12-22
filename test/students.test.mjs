import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readBackup, clean } from '../public/lib/backup.js';
import { pick } from '../extension/keep.js';
const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)); }, removeItem: k => { box.delete(k); } };
const store = await import('../public/lib/store.js'), { who, full } = await import('../public/lib/store.js');
beforeEach(() => { store.wipe(); box.clear(); });
const fill = (name, x = {}) => { Object.assign(store.get().profile, { name, level: 'ug', flags: [], ...x }); store.get().saved[`for-${name.toLowerCase()}`] = { status: 'todo', drafts: [] }; store.save(); };

test('one device can hold several students, and their answers never mix', () => {
  fill('Asha'); store.add(); assert.equal(store.get().profile.name, undefined); assert.deepEqual(store.get().saved, {}); fill('Ravi', { level: 'class11' });
  assert.deepEqual(store.others().map(who), ['Asha']); store.turnTo(0); assert.equal(who(store.get()), 'Asha'); assert.deepEqual(Object.keys(store.get().saved), ['for-asha']); assert.deepEqual(store.others().map(who), ['Ravi']); assert.equal(store.others()[0].profile.level, 'class11');
});
test('the form filler sees only the student who is on screen', () => { fill('Asha'); store.add(); fill('Ravi'); assert.equal(pick(box.get('vazifa:v1')).profile.name, 'Ravi'); assert.doesNotMatch(box.get('vazifa:v1'), /Asha/); });
test('removing one student leaves the others, and can be taken back', () => {
  fill('Asha'); store.add(); fill('Ravi'); const back = store.leave(); assert.equal(who(store.get()), 'Asha'); assert.equal(store.others().length, 0); back(); assert.equal(who(store.get()), 'Ravi'); assert.deepEqual(store.others().map(who), ['Asha']);
  store.leave(); store.leave(); assert.equal(store.get().profile.level, undefined, 'the last one leaves an empty profile'); assert.equal(store.others().length, 0);
});
test('pressing "add" twice does not pile up empty students', () => { fill('Asha'); store.add(); store.add(); assert.equal(store.others().length, 1); });
test('a student without a name can still be told apart', () => { assert.equal(who({ profile: { level: 'class11', state: 'Odisha' } }), 'Class 11, Odisha'); assert.equal(who({ profile: {} }), 'New student'); });
test('a copy holds every student, comes back whole, and an old copy with one student still works', () => {
  fill('Asha'); store.add(); fill('Ravi'); const r = readBackup(JSON.stringify(full())); assert.equal(r.ok, true); assert.equal(who(r.state), 'Ravi'); assert.deepEqual(r.others.map(who), ['Asha']);
  assert.deepEqual(readBackup('{"profile":{"name":"Old"}}').others, []);
});
test('bringing back a copy with one student does not wipe the others on this device', () => {
  fill('Asha'); store.add(); fill('Ravi'); const one = readBackup('{"profile":{"name":"Meena","level":"ug"}}'); store.replace(one.state, one.others); assert.equal(who(store.get()), 'Meena'); assert.deepEqual(store.others().map(who), ['Asha']);
  const two = readBackup('{"profile":{"name":"A"},"others":[{"profile":{"name":"B"}}]}'); store.replace(two.state, two.others); assert.deepEqual([who(store.get()), ...store.others().map(who)], ['A', 'B']);
});
test('damaged or endless lists of students are cut down to size', () => {
  const r = readBackup(JSON.stringify({ profile: {}, others: [1, null, 'x', { profile: { level: 'wizard', name: 'Ok' } }, ...Array.from({ length: 500 }, () => ({ profile: { name: 'N' } }))] })); assert.ok(r.others.length <= 60); assert.equal(who(r.others[0]), 'Ok'); assert.equal(r.others[0].profile.level, undefined);
});
test('deleting everything deletes every student', () => { fill('Asha'); store.add(); fill('Ravi'); store.wipe(); assert.equal(store.others().length, 0); assert.doesNotMatch([...box.values()].join(), /Asha|Ravi/); });
test('the new things we keep survive a copy: the application number, "college verified" and a guessed income', () => {
  const s = clean({ profile: { income: 300000, incomeGuess: true, flags: [] }, saved: { a: { status: 'verified', ref: ' MH2026001 ', drafts: [] }, b: { status: 'applied', ref: 5, drafts: [] } } }); assert.equal(s.saved.a.status, 'verified'); assert.equal(s.saved.a.ref, 'MH2026001'); assert.ok(!('ref' in s.saved.b)); assert.equal(s.profile.incomeGuess, true);
  assert.ok(!('incomeGuess' in clean({ profile: { incomeGuess: true } }).profile), 'a guess without a figure means nothing'); assert.ok(!('incomeGuess' in clean({ profile: { income: 1, incomeGuess: 'yes' } }).profile));
});
test('bringing back a copy can be undone exactly, for one student or for several', () => {
  fill('Asha'); store.add(); fill('Ravi'); const back = store.hold(); const two = readBackup('{"profile":{"name":"A"},"others":[{"profile":{"name":"B"}},{"profile":{"name":"C"}}]}'); store.replace(two.state, two.others); back(); assert.deepEqual([who(store.get()), ...store.others().map(who)], ['Ravi', 'Asha']);
  store.wipe(); fill('Solo'); const only = store.hold(); store.replace(two.state, two.others); only(); assert.equal(who(store.get()), 'Solo'); assert.equal(store.others().length, 0); assert.doesNotMatch([...box.values()].join(), /"B"|"C"/);
});
test('with Vazifa open in two tabs, the older tab takes over what the newer one saved and does not write over it', async () => {
  fill('Asha'); const tab = await import('../public/lib/store.js?another-tab'); assert.equal(who(tab.get()), 'Asha'); assert.equal(store.catchUp(), false, 'nothing new yet');
  tab.get().profile.state = 'Bihar'; tab.get().saved.late = { status: 'todo', drafts: [] }; tab.save(); assert.equal(store.catchUp(), true); assert.equal(store.get().profile.state, 'Bihar'); assert.ok(store.get().saved.late); assert.equal(store.catchUp(), false, 'only once');
  store.get().profile.year = 2; store.save(); assert.equal(store.catchUp(), false, 'what this tab saved itself is not news'); assert.equal(JSON.parse(box.get('vazifa:v1')).saved.late.status, 'todo');
  tab.catchUp(); tab.add(); tab.get().profile.name = 'Ravi'; tab.save(); assert.equal(store.catchUp(), true); assert.deepEqual([who(store.get()), ...store.others().map(who)], ['Ravi', 'Asha']);
  tab.wipe(); assert.equal(store.catchUp(), true); assert.equal(store.get().profile.name, undefined); assert.equal(store.others().length, 0);
});
test('when the browser stops answering, what is on screen is kept', () => {
  fill('Asha'); const real = globalThis.localStorage; try { globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } }; assert.equal(store.save(), false); assert.equal(store.catchUp(), false); assert.equal(who(store.get()), 'Asha'); } finally { globalThis.localStorage = real; }
});
