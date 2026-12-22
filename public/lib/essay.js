import { LEVELS, COURSES, GENDERS, rupees } from './match.js';

export const STORY = [
  ['family', 'Who is at home, and what work do they do?', 'My father drives an auto. My mother stitches blouses at home. I have a younger brother in Class 8.'],
  ['need', 'What does studying cost you, and what is hard to pay for?', 'Hostel is ₹6,500 a month. We took a loan for the first-year fee.'],
  ['proud', 'What have you done that you are proud of?', 'I taught maths to children in my lane every evening for a year.'],
  ['goal', 'What do you want to do after this course, and why?', 'I want to work on low-cost water pumps, because our village well runs dry in April.'],
];

// Only what an essay needs. Name, phone, email, address, date of birth and ID numbers never leave the browser.
export function facts({ profile: p, scholarship: s }) {
  const st = p.story || {}, has = v => v !== null && v !== undefined && v !== '';
  return [
    has(p.level) && `Studying: ${LEVELS[p.level]}${p.year ? `, year ${p.year}` : ''}${p.course ? `, ${COURSES[p.course]}` : ''}`,
    has(p.gender) && `Gender, for grammar only: ${GENDERS[p.gender]}`,
    has(p.state) && `Home state: ${p.state}`,
    has(p.income) && `Family income: ${p.incomeGuess ? 'about ' : ''}${rupees(p.income)} a year`,
    has(p.marks10) && `Class 10 marks: ${p.marks10}%`, has(p.marks12) && `Class 12 marks: ${p.marks12}%`, has(p.marksPrev) && `Last year's marks: ${p.marksPrev}%`,
    ...STORY.map(([k, q]) => has(st[k]) && `${q} ${st[k]}`),
    `Scholarship: ${s.name}, from ${s.provider}. Award: ${s.amountText}`,
  ].filter(Boolean).join('\n');
}

const SCRIPT = { Hindi: 'Devanagari script', Marathi: 'Devanagari script' };
export function buildMessages(a) {
  const script = a.language === 'English' ? '' : ` (in ${SCRIPT[a.language] || `${a.language} script`}, never in English letters)`;
  return [
    { role: 'system', content: `You help an Indian student draft a scholarship answer in their own voice.
Rules:
- Use only the facts given. Never invent people, events, awards, illnesses, amounts, dates or numbers.
- Copy every number exactly as it is written in the facts.
- Do not guess how the family copes, what anyone feels, or what they would do with the money.
- If a useful detail is missing, leave a gap in square brackets, like [monthly hostel cost]. Use at most three gaps.
- Write in ${a.language}${script}, first person, in plain everyday words. Prefer one concrete detail over general statements. No clichés, no flattery, no headings.
- Do not include the student's name or contact details.
- Answer the question directly in about ${a.words} words. Output only the answer.` },
    { role: 'user', content: `Question: ${a.question}\nLength: about ${a.words} words\n\nFacts about me:\n${facts(a)}` },
  ];
}

const WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
const SCALE = { thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, crore: 1e7, crores: 1e7, 'हज़ार': 1e3, 'हजार': 1e3, 'लाख': 1e5, 'करोड़': 1e7 };
const latin = t => t.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966);

function numbers(text) {
  const out = [], re = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?|\\b(?:${Object.keys(WORDS).join('|')})\\b)(?:\\s*(${Object.keys(SCALE).join('|')}))?`, 'gi');
  for (const m of latin(text).matchAll(re)) {
    const raw = m[1].replace(/,+$/, ''), base = WORDS[raw.toLowerCase()] ?? Number(raw.replace(/,/g, ''));
    out.push({ raw, value: Math.round(base * (SCALE[(m[2] || '').toLowerCase()] || 1) * 100) / 100 });
  }
  return out;
}

export function checkDraft(text, a) {
  const known = new Set(numbers(`${facts(a)}\n${a.question}`).map(n => n.value));
  return {
    words: (text.match(/\S+/g) || []).length,
    gaps: text.match(/\[[^\]\n]+\]/g) || [],
    invented: [...new Set(numbers(text.replace(/\[[^\]\n]+\]/g, ' ')).filter(n => !known.has(n.value)).map(n => n.raw))],
  };
}

export function outline(a) {
  const st = a.profile.story || {}, or = (k, gap) => (st[k] || '').trim() || `[${gap}]`;
  return [
    or('family', 'who is at home and what work they do'),
    `${or('need', 'what is hard to pay for, with the real amount')} This scholarship would pay for [the exact cost it would cover].`,
    `${or('proud', 'something you did, and what changed because of it')}`,
    `${or('goal', 'what you want to do after this course, and why')}`,
  ].join('\n\n');
}

// Phrases that say nothing about this one student. Each comes with something to write instead.
const WORN = [
  [/(?:ever )?since (?:my )?childhood|(?:ever )?since i was (?:a (?:child|kid)|young|small)/gi, 'Say when it really started, and what happened that day.'],
  [/hard ?-?work(?:ing| and dedication)?|dedicated student/gi, 'Show it instead: how many hours, doing what, for how long.'],
  [/financial (?:constraints?|problems?|difficult(?:y|ies)|crisis)|poor financial (?:condition|background)/gi, 'Name the cost and the amount, such as hostel at ₹6,500 a month.'],
  [/(?:make|making) my (?:parents|family) proud/gi, 'Say what will change at home when you finish this course.'],
  [/bright future|better future|fulfil+ my dreams?|achieve my (?:dreams?|goals?)/gi, 'Name the job, place or problem you want to work on.'],
  [/serve (?:the|my) (?:nation|country|society)|contribute to (?:the )?society|give back to society/gi, 'Say who you would help first, and how.'],
  [/burden on my (?:parents|family)/gi, 'Say what they pay for now, and what this money would replace.'],
  [/(?:always been|very|deeply) passionate|passion for/gi, 'Describe one thing you made, fixed or read because you wanted to.'],
  [/esteemed (?:organi[sz]ation|institution|foundation|trust)|kindly consider my application|golden opportunity/gi, 'Cut this line and use the words for one more fact about you.'],
];
export const cliches = text => WORN.flatMap(([re, tip]) => [...text.matchAll(re)].slice(0, 1).map(m => ({ phrase: m[0], tip, at: m.index }))).sort((a, b) => a.at - b.at).map(({ phrase, tip }) => ({ phrase, tip }));
