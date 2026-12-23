// Matching rules. A check can pass, fail or be "unknown" (we lack the answer); unknown is never treated as a pass.
import { forStudent } from './states.js';
export const LEVELS = { class9: 'Class 9', class10: 'Class 10', class11: 'Class 11', class12: 'Class 12', iti: 'ITI', diploma: 'Diploma / Polytechnic', ug: 'Degree (UG)', pg: 'Postgraduate (PG)', phd: 'PhD', professional: 'CA / CS / CMA' };
export const COURSES = { science: 'Science', commerce: 'Commerce', arts: 'Arts / Humanities', engineering: 'Engineering (BE / BTech / MTech)', computer: 'Computer applications / IT (BCA, MCA)', mbbs: 'MBBS', dental: 'Dental (BDS)', nursing: 'Nursing', pharmacy: 'Pharmacy', ayush: 'Ayurveda / Homeopathy / Unani', alliedhealth: 'Physiotherapy / allied health', agriculture: 'Agriculture', veterinary: 'Veterinary', law: 'Law', architecture: 'Architecture / Planning', design: 'Design / Fine arts', management: 'Management (BBA, MBA)', hotel: 'Hotel management', education: 'Teaching (BEd, DEd)', socialwork: 'Social work', journalism: 'Journalism / Media', cacs: 'CA / CS / CMA', trade: 'Technical trade (ITI)', other: 'Something else' };
export const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
export const CATEGORIES = ['General', 'EWS', 'OBC', 'EBC', 'DNT', 'SC', 'ST'];
export const GENDERS = { female: 'Female', male: 'Male', transgender: 'Transgender' };
export const FLAGS = {
  disability: 'I have a disability certificate for 40% or more',
  lateral: 'I joined straight into second year (lateral entry)',
  orphan: 'I am an orphan, or lost a parent to Covid-19',
  martyrWard: 'My parent in the armed or central forces died or was disabled in service',
  exServiceFamily: 'My parent, wife or husband served in the armed forces or Coast Guard',
  capfWard: 'My parent serves or served in the CAPF or Assam Rifles',
  policeMartyrWard: 'My parent in the state police was martyred',
  railwayWard: 'My parent serves or served in the Railway Protection Force (RPF or RPSF)',
  labourWard: 'My parent is a beedi, cinema or mine worker',
  labourCard: 'My parent is a registered construction or unorganised worker',
  farmerFamily: 'My parent is a farmer or a farm worker',
  nmmsExam: 'I passed my state’s NMMS exam in Class 8',
  abroadOffer: 'I have an offer from a university abroad',
};
export const SCHOOLS = { government: 'Both in a government school or college', other: 'One or both in a private or aided school' };
export const YEARS = { iti: 2, diploma: 3, ug: 5, pg: 3, phd: 5 };

export const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
export const todayInIndia = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

const blank = v => v === null || v === undefined || v === '';
const list = (a, dict) => a.map(x => (dict && dict[x]) || x).join(', ');
const inList = (value, allowed) => blank(value) ? 'unknown' : allowed.includes(value) ? 'pass' : 'fail';
const groups = low => { if (low.say || low.ask) return low.say || low.ask; const all = [...(low.categories || []), ...(low.disability ? ['disabled'] : [])]; return `${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ` : ''}${all.at(-1)} students`; };
const atLeast = (value, min) => blank(value) ? 'unknown' : value >= min ? 'pass' : 'fail';

function previousMarks(p) {
  if (!blank(p.marksPrev)) return p.marksPrev;
  if (p.level === 'class11') return p.marks10;
  if (['ug', 'professional'].includes(p.level) && p.year === 1) return p.marks12;
  if (['iti', 'diploma'].includes(p.level) && p.year === 1) return p.marks10;
  return null;
}

// The exam that got you into this course.
const qualifyingMarks = p => ['pg', 'phd'].includes(p.level) ? p.marksPrev : ['diploma', 'iti', 'class11', 'class12'].includes(p.level) ? p.marks10 : p.marks12;

// today = null leaves dates out of it, for planning ahead.
export function evaluate(any, p, today = todayInIndia()) {
  const s = forStudent(any, p), r = s.rules, flags = p.flags || [], checks = [];
  // The quiz asks with one tick. A percentage typed in the profile is more exact, so it wins.
  const disability = !blank(p.disability) ? p.disability : !p.flags ? null : flags.includes('disability') ? 40 : 0;
  // "read" marks a check that only the student can settle, by reading the rule. There is no answer missing.
  const add = (key, label, result, detail, read = false) => checks.push({ key, label, result, detail, ...(read && { read }) });
  if (r.levels) add('level', 'Class or course level', inList(p.level, r.levels), `For ${list(r.levels, LEVELS)}`);
  if (r.only) add('only', r.only.label, 'unknown', r.only.text, true);
  if (r.years) {
    const lateral = r.lateral && p.year === 2 && flags.includes('lateral');
    add('year', 'Year of study', lateral ? 'pass' : inList(p.year, r.years), `For year ${r.years.join(' or ')}${r.lateral ? ', or year 2 if you joined by lateral entry' : ''}`);
  }
  // Some courses count only at one level: an MTech, for example, but not a BTech.
  const courses = r.courses?.filter(c => !r.coursesLess?.[p.level]?.includes(c)); if (courses) add('course', 'Course', inList(p.course, courses), `For ${list(courses, COURSES)}`);
  if (r.genders) add('gender', 'Gender', inList(p.gender, r.genders), `For ${list(r.genders, GENDERS).toLowerCase()} students`);
  if (r.categories) add('category', 'Category', inList(p.category, r.categories), `For ${list(r.categories)}`);
  if (r.states) add('state', 'State', inList(p.state, r.states), `For ${list(r.states)}`);
  if (r.incomeMax) {
    // Some students are let off the limit. The tick is broader than the official wording, so they are asked to check, not told yes.
    const free = r.incomeFree, within = (r.incomeStrict ? p.income < r.incomeMax : p.income <= r.incomeMax) && !(r.incomeOver && p.income <= r.incomeOver), spared = !!free && free.flags.some(f => f === 'disability' ? disability >= 40 : flags.includes(f));
    add('income', 'Family income', blank(p.income) ? 'unknown' : within ? 'pass' : free && (spared || !p.flags) ? 'unknown' : 'fail', `${r.incomeOver ? `Over ${rupees(r.incomeOver)}, and up to` : r.incomeStrict ? 'Less than' : 'Up to'} ${rupees(r.incomeMax)} a year${free ? `. ${free.text}` : ''}`, !blank(p.income) && spared);
  }
  // Some groups need fewer marks. If we cannot know whether a student is in that group, a figure between the two limits stays a question.
  const m = r.marks || {}, low = m.lower, eased = !!low && (low.categories?.includes(p.category) || low.levels?.includes(p.level) || (low.disability && disability >= low.disability)), either = !!low && !eased && !!(low.ask || (low.categories && blank(p.category)) || (low.disability && disability === null));
  const marks = (k, key, label, value) => {
    if (!m[k]) return; const less = low?.[k], full = atLeast(value, m[k]), between = less && full === 'fail' && value >= less;
    add(key, label, between ? eased ? 'pass' : either ? 'unknown' : 'fail' : full, `At least ${m[k]}%${less ? `, or ${less}% for ${groups(low)}` : ''}`, !!(between && !eased && low.ask));
  };
  marks('c10', 'marks10', 'Class 10 marks', p.marks10); marks('c12', 'marks12', 'Class 12 marks', p.marks12); marks('qual', 'marksQual', 'Marks in the exam before this course', qualifyingMarks(p)); marks('prev', 'marksPrev', 'Last class or year marks', previousMarks(p));
  if (r.disability) add('disability', 'Disability', atLeast(disability, r.disability), `At least ${r.disability}% disability`);
  if (r.ageMax) add('age', 'Age', blank(p.dob) ? 'unknown' : daysBetween(p.dob, today || todayInIndia()) / 365.25 < r.ageMax ? 'pass' : 'fail', `Under ${r.ageMax} years`);
  if (r.school) { const got = inList(p.school, r.school), maybe = got === 'fail' && !!r.schoolMaybe; add('school', 'School for Class 10 and 12', maybe ? 'unknown' : got, `${list(r.school, SCHOOLS)}${r.schoolMaybe ? `. ${r.schoolMaybe}` : ''}`, maybe); }
  if (r.flagsAny) add('situation', 'Your situation', !p.flags ? 'unknown' : r.flagsAny.some(f => flags.includes(f)) ? 'pass' : 'fail', r.flagsAny.map(f => FLAGS[f]).join(', or '));
  if (r.anyOf) {
    const a = r.anyOf, got = [], words = [];
    if (a.genders) { got.push(inList(p.gender, a.genders)); words.push(list(a.genders, GENDERS)); }
    if (a.categories) { got.push(inList(p.category, a.categories)); words.push(list(a.categories)); }
    if (a.disability) { got.push(atLeast(disability, a.disability)); words.push(`${a.disability}% or more disability`); }
    add('group', 'Any one of these groups', got.includes('pass') ? 'pass' : got.includes('unknown') ? 'unknown' : 'fail', words.join(', or '));
  }
  const daysLeft = today && s.deadline ? daysBetween(today, s.deadline) : null, opensIn = today && s.opens ? Math.max(0, daysBetween(today, s.opens)) : 0;
  const status = daysLeft !== null && daysLeft < 0 ? 'closed' : checks.some(c => c.result === 'fail') ? 'no' : checks.some(c => c.result === 'unknown') ? 'check' : 'eligible';
  return { status, daysLeft, opensIn, checks, passed: checks.filter(c => c.result === 'pass').length, total: checks.length };
}

export const moneyText = s => s.amount ? rupees(s.amount) : /fee/i.test(s.amountText || '') ? 'Help with fees' : 'See the portal';
export function whenText(s, m) {
  const d = m.daysLeft; if (d === null) return s.dateNote || 'Date not announced';
  if (d < 0) return 'Closed';
  if (m.opensIn > 0) return m.opensIn === 1 ? 'Opens tomorrow' : `Opens in ${m.opensIn} days`;
  return d === 0 ? 'Closes today' : d === 1 ? 'Closes tomorrow' : `${d} days left`;
}

const later = (a, b) => (a.m.daysLeft ?? Infinity) === (b.m.daysLeft ?? Infinity) ? 0 : (a.m.daysLeft ?? Infinity) - (b.m.daysLeft ?? Infinity);
export function rank(all, p, today = todayInIndia(), by = 'amount') {
  // Schemes that only a handful of students can use come last among the ones that need a closer look.
  const sure = r => r.m.status === 'eligible' ? 0 : r.s.rare ? 2 : 1, amount = r => r.s.amount || 0;
  return all.map(s => ({ s: forStudent(s, p), m: evaluate(s, p, today) })).filter(r => ['eligible', 'check'].includes(r.m.status))
    .sort((a, b) => by === 'deadline' ? later(a, b) || sure(a) - sure(b) || amount(b) - amount(a) : sure(a) - sure(b) || amount(b) - amount(a) || later(a, b));
}

// Closed for this year, but they would have fitted. Most schemes run every year, so these are worth getting ready for.
export const missed = (all, p, today = todayInIndia()) => all.map(s => forStudent(s, p)).filter(s => s.deadline && s.deadline < today).map(s => ({ s, m: evaluate(s, p, today) })).filter(r => evaluate(r.s, p, null).status !== 'no').sort((a, b) => a.s.deadline < b.s.deadline ? 1 : -1);

// From 2026-27 the government portal allows one merit scheme plus any number of welfare schemes.
export function meritConflict(saved) {
  const merit = saved.filter(s => s.nspKind === 'merit');
  return merit.length > 1 ? merit : [];
}
