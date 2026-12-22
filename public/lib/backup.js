// Everything read from storage or a backup file passes through here, so a damaged or tampered file cannot break the app.
import { LEVELS, COURSES, STATES, CATEGORIES, GENDERS, FLAGS, SCHOOLS } from './match.js';
const TEXT = ['name', 'fatherName', 'motherName', 'phone', 'email', 'institute', 'courseName', 'address', 'district', 'pincode'], PICK = { level: LEVELS, course: COURSES, gender: GENDERS, school: SCHOOLS, state: STATES, category: CATEGORIES };
const RANGE = { year: [1, 5], income: [0, 1e9], marks10: [0, 100], marks12: [0, 100], marksPrev: [0, 100], disability: [0, 100] }, STORY = ['family', 'need', 'proud', 'goal'], ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, str = (v, max) => typeof v === 'string' && v.trim() ? v.slice(0, max) : null, arr = v => Array.isArray(v) ? v : [];
export const fresh = () => ({ profile: { flags: null, story: {} }, saved: {}, skipped: [], have: [] });
export function clean(raw) {
  const r = obj(raw), p = obj(r.profile), out = fresh(), o = out.profile;
  for (const k of TEXT) { const v = str(p[k], 300); if (v) o[k] = v; }
  for (const [k, dict] of Object.entries(PICK)) if (typeof p[k] === 'string' && (Array.isArray(dict) ? dict.includes(p[k]) : Object.hasOwn(dict, p[k]))) o[k] = p[k];
  for (const [k, [lo, hi]] of Object.entries(RANGE)) if (Number.isFinite(p[k]) && p[k] >= lo && p[k] <= hi) o[k] = p[k];
  if (p.incomeGuess === true && o.income !== undefined) o.incomeGuess = true;
  if (/^\d{4}-\d\d-\d\d$/.test(p.dob) && !Number.isNaN(Date.parse(p.dob))) o.dob = p.dob;
  if (Array.isArray(p.flags)) o.flags = p.flags.filter(f => typeof f === 'string' && Object.hasOwn(FLAGS, f));
  for (const k of STORY) { const v = str(obj(p.story)[k], 4000); if (v) o.story[k] = v; }
  for (const [id, x] of Object.entries(obj(r.saved)).slice(0, 500)) if (ID.test(id)) {
    const v = obj(x), name = str(v.name, 200), ref = str(v.ref, 60)?.trim();
    out.saved[id] = { status: ['todo', 'applied', 'verified', 'won', 'lost'].includes(v.status) ? v.status : 'todo', ...(name && { name }), ...(ref && { ref }), drafts: arr(v.drafts).filter(d => typeof d?.q === 'string' && typeof d?.text === 'string').slice(0, 50).map(d => ({ q: d.q.slice(0, 2000), text: d.text.slice(0, 20000) })) };
  }
  // Answers typed but not saved yet, one for each scholarship.
  const wait = {}; for (const [id, x] of Object.entries(obj(r.unsaved)).slice(0, 100)) if (ID.test(id) && typeof x?.q === 'string' && str(x.text, 20000)) wait[id] = { q: x.q.slice(0, 2000), text: x.text.slice(0, 20000) }; if (Object.keys(wait).length) out.unsaved = wait;
  out.skipped = [...new Set(arr(r.skipped).filter(x => typeof x === 'string' && ID.test(x)))]; out.have = [...new Set(arr(r.have).filter(x => typeof x === 'string' && x.length <= 120))].slice(0, 200);
  return out;
}
export function readBackup(text) {
  const no = { ok: false, error: 'This is not a Vazifa backup file.' }; if (typeof text !== 'string' || text.length > 2e6) return no;
  let raw; try { raw = JSON.parse(text); } catch { return no; }
  return person(raw) ? { ok: true, state: clean(raw), others: students(raw.others) } : no;
}
// One device can hold several students: brothers and sisters, or a class.
export const MANY = 60;
const person = x => !!x && typeof x === 'object' && !Array.isArray(x) && !!x.profile && typeof x.profile === 'object' && !Array.isArray(x.profile);
export const students = list => arr(list).filter(person).slice(0, MANY).map(clean);
