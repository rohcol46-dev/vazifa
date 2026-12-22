// "Now or never": scholarships that a student can get this year, but not from next year on, because of their class, year or age.
import { LEVELS, YEARS, evaluate } from './match.js';
const UP = { class9: ['class10'], class10: ['class11', 'iti', 'diploma'], class11: ['class12'], class12: ['iti', 'diploma', 'ug'] };
const shut = (s, p, today) => evaluate(s, p, today).checks.filter(c => c.result === 'fail').map(c => c.key);
export function onlyNow(s, p, today) {
  const dob = p.dob && `${Number(p.dob.slice(0, 4)) - 1}${p.dob.slice(4)}`, base = { ...p, ...(dob && { dob }) }, year = p.year && p.year < YEARS[p.level] && p.year + 1;
  const next = UP[p.level]?.map(level => ({ ...base, level, year: 1, course: null, marksPrev: null })) || (year ? [{ ...base, year, marksPrev: null }] : []);
  if (!next.length || shut(s, p, today).length) return null;
  const why = next.map(n => shut(s, n, today)); if (!why.every(w => w.length)) return null;
  if (why.every(w => w.includes('level') || w.includes('year'))) return `${UP[p.level] ? next.length > 1 ? `After ${LEVELS[p.level]}` : `Next year you will be in ${LEVELS[next[0].level]}, and then` : `Next year you will be in year ${year}, and then`} it is closed to you.`;
  return why.every(w => w.includes('age')) ? 'Next year you will be past its age limit.' : null;
}
