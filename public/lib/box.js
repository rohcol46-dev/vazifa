// The first screen: a box with one stick per scholarship. Each answer takes away the ones that cannot fit.
import { LEVELS, COURSES, YEARS, STATES, GENDERS, CATEGORIES, FLAGS, evaluate } from './match.js';
const pairs = d => Array.isArray(d) ? d.map(x => [x, x]) : Object.entries(d), college = p => ['diploma', 'ug', 'pg', 'phd'].includes(p.level);
// Only one scheme asks about an offer from abroad, so only the students it is for are asked.
const abroad = p => p.state === 'Odisha' && ['SC', 'ST'].includes(p.category) && ['ug', 'pg', 'phd'].includes(p.level);
export const QUESTIONS = [
  { key: 'level', type: 'chips', ask: 'What are you studying now?', options: () => pairs(LEVELS) },
  { key: 'course', type: 'select', ask: 'Which course?', options: () => pairs(COURSES).filter(([k]) => k !== 'trade'), when: college },
  { key: 'year', type: 'chips', ask: 'Which year are you in?', options: p => Array.from({ length: YEARS[p.level] }, (_, i) => [i + 1, `Year ${i + 1}`]), when: p => !!YEARS[p.level] },
  { key: 'state', type: 'select', ask: 'Which state is home?', hint: 'Where your family lives, not where you study.', options: () => pairs(STATES) },
  { key: 'gender', type: 'chips', ask: 'What is your gender?', hint: 'Some scholarships are only for girls.', options: () => pairs(GENDERS) },
  { key: 'category', type: 'chips', ask: 'Which category are you in?', hint: 'As on your caste certificate. Choose General if you have none.', options: () => pairs(CATEGORIES) },
  { key: 'income', type: 'money', ask: 'What does your family earn in a year?', hint: 'Everyone together. A close guess is fine for now.', max: 1000000, step: 25000 },
  { key: 'flags', type: 'many', ask: 'Tick anything that is true', hint: 'Some scholarships are only for these situations.', options: p => pairs(FLAGS).filter(([k]) => (k !== 'lateral' || p.year === 2) && (k !== 'abroadOffer' || abroad(p))) },
];
export const questionsFor = p => QUESTIONS.filter(q => !q.when || q.when(p));
// The first answer decides how many questions there are, so the total is only shown after it.
export const countText = (p, at) => p.level ? `Question ${at + 1} of ${questionsFor(p).length}` : `Question ${at + 1}`;
export const stillLit = (all, p, today) => new Set(all.filter(s => !['no', 'closed'].includes(evaluate(s, p, today).status)).map(s => s.id));
