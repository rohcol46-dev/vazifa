// The form sheet: a student's details, laid out the way application forms ask for them.
import { LEVELS, GENDERS, rupees } from './match.js';
const has = v => v !== null && v !== undefined && v !== '';
export const BY_HAND = ['Aadhaar number', 'Bank account number', 'IFSC code'];
export function sheetRows(p) {
  const row = (label, raw, show = raw, copy = raw) => ({ label, value: has(raw) ? String(show) : null, copy: has(raw) ? String(copy) : null }), pct = (l, v) => row(l, v, `${v}%`);
  const dob = has(p.dob) ? p.dob.split('-').reverse().join('/') : null;
  return [
    { title: 'Student', rows: [row('Full name', p.name), row('Date of birth', dob), row('Gender', p.gender, GENDERS[p.gender], GENDERS[p.gender]), row('Category', p.category), ...(p.disability || p.flags?.includes('disability') ? [pct('Disability', p.disability)] : []), row('Mobile number', p.phone), row('Email', p.email)] },
    { title: 'Family', rows: [row('Father’s name', p.fatherName), row('Mother’s name', p.motherName), p.incomeGuess ? row('Family income in a year, as on your income certificate', null) : row('Family income in a year', p.income, has(p.income) && rupees(p.income))] },
    { title: 'Studies', rows: [row('School or college', p.institute), row('Course', p.courseName), row('Level', p.level && `${LEVELS[p.level]}${p.year ? `, year ${p.year}` : ''}`), pct('Class 10 marks', p.marks10), pct('Class 12 marks', p.marks12), ...(has(p.marksPrev) ? [pct('Last year or semester marks', p.marksPrev)] : [])] },
    { title: 'Address', rows: [row('Address', p.address), row('District', p.district), row('State', p.state), row('Pin code', p.pincode)] },
  ];
}
export const sheetText = p => sheetRows(p).flatMap(g => g.rows).filter(r => r.value).map(r => `${r.label}: ${r.value}`).join('\n');
// Where a mistake is reported. The address may be a GitHub page or any online form.
export function reportLink(page, title) { const u = new URL(page); u.searchParams.set('title', title); return u.href; }
