// Plan ahead: which scholarships open at the next stage. Uses this year's rules and ignores this year's dates.
import { evaluate } from './match.js';
import { forStudent } from './states.js';
const NEXT = { class9: ['class10', 'class11', 'class12', 'iti', 'diploma', 'ug'], class10: ['class11', 'class12', 'iti', 'diploma', 'ug'], class11: ['class12', 'iti', 'diploma', 'ug'], class12: ['iti', 'diploma', 'ug'], iti: ['diploma', 'ug'], diploma: ['ug'], ug: ['pg', 'phd'], pg: ['phd'], phd: [], professional: ['pg'] };
export const laterLevels = level => NEXT[level] || [];
export function ahead(all, p, { level, course, marks12, marksPrev }) {
  const next = { ...p, level, course: course || null, year: 1, marks12: marks12 ?? p.marks12, marksPrev: marksPrev ?? null }, fits = q => all.map(s => ({ s: forStudent(s, q), m: evaluate(s, q, null) })).filter(r => r.m.status !== 'no');
  const now = new Set(fits(p).map(r => r.s.id)), then = fits(next);
  return { now: now.size, then: then.length, opens: then.filter(r => !now.has(r.s.id)).sort((a, b) => (a.m.status === 'check') - (b.m.status === 'check') || (b.s.amount || 0) - (a.s.amount || 0)) };
}
