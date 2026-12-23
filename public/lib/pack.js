// A box that a teacher packs for a class. It says which class, course, year and state, and nothing about any student. All of it sits in the address after the #, which browsers never send.
import { LEVELS, COURSES, STATES, YEARS, evaluate } from './match.js';
import { forStudent } from './states.js';
import { dateText } from './words.js';
export const slug = t => t.toLowerCase().replace(/[^a-z]+/g, '-');
const PLACE = new Map(STATES.map(s => [slug(s), s])), HIGHER = ['diploma', 'ug', 'pg', 'phd'];
const tidy = ({ level, state, course, year }) => ({ level, ...(state && { state }), ...(course && HIGHER.includes(level) && { course }), ...(year && year <= YEARS[level] && { year }) });
export const pack = p => { const b = tidy(p); return [b.level, b.state && slug(b.state), b.course, b.year].filter(Boolean).join('.'); };
export function unpack(text) {
  const b = {}; for (const t of String(text ?? '').split('.')) if (Object.hasOwn(LEVELS, t)) b.level ??= t; else if (PLACE.has(t)) b.state ??= PLACE.get(t); else if (Object.hasOwn(COURSES, t)) b.course ??= t; else if (/^[1-9]$/.test(t)) b.year ??= Number(t);
  return b.level ? tidy(b) : null;
}
export const title = b => [b.level === 'ug' && b.course ? COURSES[b.course].replace(/ \(.*/, '') : LEVELS[b.level].replace(/ \(.*| \/ Poly.*/, ''), b.year && `year ${b.year}`].filter(Boolean).join(', ');

const SPECIAL = { orphan: 'orphans', martyrWard: 'children of forces members killed or disabled in service', exServiceFamily: 'families of ex-servicemen', capfWard: 'children of CAPF and Assam Rifles staff', policeMartyrWard: 'children of martyred police', railwayWard: 'children of railway police (RPF, RPSF)', labourWard: 'children of beedi, cinema and mine workers', labourCard: 'children of registered workers', farmerFamily: 'children of farmers and farm workers', nmmsExam: 'those who passed the NMMS exam', abroadOffer: 'those with an offer from abroad' };
const people = r => [r.genders && (r.genders.includes('male') ? 'boys' : 'girls'), r.categories && `${r.categories.join(', ')} students`, r.disability && 'students with a disability', r.flagsAny?.map(f => SPECIAL[f]).join(', or ')].filter(Boolean);
function whom(r) {
  const who = people(r), any = r.anyOf ? people(r.anyOf).join(' or ') : '', first = [...who, any].filter(Boolean).join(', ') || 'everyone', marks = r.marks || {}, least = marks.c10 || marks.c12 || marks.qual || marks.prev;
  const all = [first[0].toUpperCase() + first.slice(1), r.incomeMax && `family income up to ₹${r.incomeMax / 1e5} lakh`, least && `${least}% marks`]; return all.filter(Boolean).join('. ').replace(/\. ([a-z\d])/g, ', $1');
}
// How few students in a class it suits. The poster has room for some, so the ones that suit most of the class are kept.
const few = ({ rare, rules: r }) => (rare ? 5 : 0) + (r.flagsAny ? 4 : r.disability ? 3 : 0) + (r.categories ? 1 : 0) + (r.genders ? .5 : 0) - (r.states && r.states.length < 4 ? .5 : 0);
// What somebody in that class could still get. Who exactly depends on answers that only the student gives.
export function packed(all, b, today) {
  return all.map(s => ({ s: forStudent(s, b), m: evaluate(s, { ...b, flags: null }, today) })).filter(r => !['no', 'closed'].includes(r.m.status))
    .sort((a, c) => (a.s.deadline || '9') < (c.s.deadline || '9') ? -1 : (a.s.deadline || '9') > (c.s.deadline || '9') ? 1 : 0).map(({ s, m }) => ({ s, m, few: few(s), who: whom(s.rules), when: s.deadline ? dateText(s.deadline) : s.dateNote || 'Ask your office for the last date' }));
}
