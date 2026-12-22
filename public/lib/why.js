// Searching the whole list, and saying why a scholarship is not for this student.
import { LEVELS, COURSES, GENDERS, evaluate } from './match.js';
const plain = t => t.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = s => { const r = s.rules, g = r.genders || r.anyOf?.genders || []; return plain([s.name, s.short, s.provider, s.source, s.amountText, ...(s.find || []), ...(r.levels || []).map(k => LEVELS[k]), ...(r.courses || []).map(k => COURSES[k]), ...(r.states || []), ...(r.categories || r.anyOf?.categories || []),
  ...g.map(k => GENDERS[k]), g.length && !g.includes('male') ? 'girls girl women' : '', r.disability || r.anyOf?.disability ? 'disability disabled handicapped divyang' : '', r.flagsAny?.some(f => /Ward|Service/.test(f)) ? 'parent' : '', ...(s.stateRun ? Object.keys(s.byState || {}) : [])].join(' ')); };
const memo = new WeakMap(), text = s => { let t = memo.get(s); if (!t) memo.set(s, t = ` ${words(s)}`); return t; };
// Every word typed has to be the start of a word in the scholarship.
export function search(all, q) { const want = plain(q).split(' ').filter(Boolean); return want.length ? all.filter(s => want.every(w => text(s).includes(` ${w}`))) : all; }

export const reasons = m => m.checks.filter(c => c.result === 'fail').map(c => { const many = c.key === 'state' && c.detail.split(', ').length; return many > 4 ? `Open in ${many} states, but not in yours` : c.key === 'situation' ? `Only if this is true for you: ${c.detail}` : c.detail; });

const BECAUSE = { level: n => `${n === 1 ? 'is' : 'are'} for another class or course level`, course: n => `${n === 1 ? 'is' : 'are'} for other courses`, year: n => `${n === 1 ? 'is' : 'are'} for another year of study`, state: n => `${n === 1 ? 'is' : 'are'} for students from other states`, gender: n => `${n === 1 ? 'is' : 'are'} for another gender`, category: n => `${n === 1 ? 'is' : 'are'} for other categories`, group: n => `${n === 1 ? 'is' : 'are'} for other groups`,
  income: n => `${n === 1 ? 'has' : 'have'} a lower income limit`, disability: n => `${n === 1 ? 'is' : 'are'} for students with a disability`, age: n => `${n === 1 ? 'has' : 'have'} an age limit`, school: n => `${n === 1 ? 'is' : 'are'} for students of government schools`, situation: n => `${n === 1 ? 'is' : 'are'} for a special situation, such as a parent in the forces`, marks: n => `${n === 1 ? 'asks' : 'ask'} for higher marks`, closed: n => `${n === 1 ? 'has' : 'have'} closed for this year` };
// Each scholarship is counted once, under the first rule that stops it.
export function tally(all, p, today) {
  const count = {}; for (const s of all) { const m = evaluate(s, p, today); if (m.status !== 'no' && m.status !== 'closed') continue; const k = m.checks.find(c => c.result === 'fail')?.key || 'closed', key = /^marks/.test(k) ? 'marks' : k; count[key] = (count[key] || 0) + 1; }
  return Object.entries(count).map(([key, n]) => ({ key, n, text: `${n} ${BECAUSE[key](n)}` })).sort((a, b) => b.n - a.n);
}
