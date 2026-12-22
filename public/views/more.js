import { h, put, btn, go, out, link, panel, copy, share, dateText } from '../lib/ui.js';
import { ctx, S } from '../lib/ctx.js';
import { sheetRows, sheetText, BY_HAND } from '../lib/forms.js';
import { ahead, laterLevels } from '../lib/ahead.js';
import { LEVELS, COURSES } from '../lib/match.js';
import { tray } from '../lib/tray.js';
import { label } from './matches.js';

/* ---------- Form sheet ---------- */
export function sheet(view) {
  const p = S().profile, rows = sheetRows(p), missing = rows.flatMap(g => g.rows).filter(r => !r.value).length;
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'Form sheet'), h('p', { className: 'lead no-print' }, 'Tap a line to copy it. Or print the sheet and take it to a cyber café, so nobody has to guess your spelling.')),
    h('div', { className: 'row no-print' }, btn('Print', () => print(), 'main'), btn('Copy everything', () => copy(sheetText(p))), missing ? go(`Fill in ${missing} missing`, '#profile/form') : null),
    h('div', { className: 'panel stack sheet' }, rows.map(g => h('section', {}, h('h2', {}, g.title), h('ul', { className: 'copies' }, g.rows.map(r => h('li', {}, r.value ? h('button', { type: 'button', onclick: () => copy(r.copy, `${r.label} copied`) }, h('span', { className: 'soft' }, r.label), h('strong', {}, r.value)) : h('div', { className: 'blank' }, h('span', { className: 'soft' }, r.label), h('span', { className: 'gap' })))))))),
    h('div', { className: 'panel stack sheet by-hand' }, h('h2', {}, 'Write these by hand, only on the printed sheet'), h('p', { className: 'soft' }, 'Vazifa does not store them.'), h('ul', { className: 'copies' }, BY_HAND.map(t => h('li', {}, h('div', { className: 'blank' }, h('span', { className: 'soft' }, t), h('span', { className: 'gap' }))))) ),
    h('div', { className: 'panel stack sheet' }, h('h2', {}, 'At the cyber café'), h('ul', { className: 'dots' }, ['Type your own password and OTP. Do not say them aloud.', 'Read the preview before you press submit.', 'Ask for a printout or photo that shows your application number.', 'Log out, then delete your files from the downloads folder.', 'Take this sheet home with you.', ['A Common Service Centre fills in a whole National Scholarship Portal form for a fixed ₹30, tax included. ', link('Find one near you', 'https://locator.csccloud.in/')]].map(t => h('li', {}, t)))));
}

/* ---------- Plan ahead ---------- */
const pick = {};
export function planAhead(view) {
  const p = S().profile, later = laterLevels(p.level); if (pick.of !== p) { for (const k of Object.keys(pick)) delete pick[k]; pick.of = p; }
  if (!p.level) return put(view, h('h1', {}, 'Plan ahead'), h('p', { className: 'lead' }, 'Answer the quick questions first, so we know where you are now.'), h('div', { className: 'row' }, go('Open the box', '#start', 'main')));
  if (!later.length) return put(view, h('h1', {}, 'Plan ahead'), h('p', { className: 'lead' }, 'You are at the last stage Vazifa covers. Ask your university’s fellowship office about awards after a PhD.'));
  if (!later.includes(pick.level)) pick.level = later.includes('ug') ? 'ug' : later[0];
  const box = tray(ctx.all, { words: 'OPEN TO YOU THEN' }), res = h('div', { className: 'stack wide-gap', role: 'status' }), school = /^class/.test(p.level);
  const marks = h('output', {}, `${pick.marks ?? p.marks12 ?? 75}%`), slider = h('input', { type: 'range', min: 40, max: 100, value: pick.marks ?? p.marks12 ?? 75, ariaLabel: 'Class 12 marks', oninput: e => { pick.marks = Number(e.target.value); marks.textContent = `${pick.marks}%`; draw(); } });
  const course = h('label', {}, 'Course', h('select', { onchange: e => { pick.course = e.target.value || null; draw(); } }, h('option', { value: '' }, 'Not decided'), Object.entries(COURSES).filter(([k]) => k !== 'trade').map(([v, t]) => h('option', { value: v, selected: pick.course === v }, t))));
  const degree = h('label', {}, 'Class 12 marks you expect', marks, slider);
  function draw() {
    const higher = ['diploma', 'ug', 'pg', 'phd'].includes(pick.level), next = { level: pick.level, course: higher ? pick.course : null }, at = marks12 => ahead(ctx.all, p, { ...next, marks12 });
    // Few scholarships have a marks rule, so the slider only shows when moving it changes something for this student.
    const matters = school && pick.level === 'ug' && at(40).then !== at(100).then; course.hidden = !higher; degree.hidden = !matters;
    const r = matters ? at(pick.marks ?? p.marks12 ?? 75) : ahead(ctx.all, p, next), all = new Set(r.opens.map(x => x.s.id)); box.update(all);
    put(res, h('p', { className: 'lead' }, r.opens.length ? `${r.opens.length} that ${r.opens.length === 1 ? 'is' : 'are'} closed to you today could open.` : 'Nothing new opens at that stage with your answers.'),
      h('div', { className: 'tiles' }, r.opens.map(({ s, m }) => h('a', { className: 'tile', href: `#s/${s.id}` }, label(s), h('span', { className: 'cap' }, h('strong', {}, s.name), h('span', { className: 'soft' }, m.checks.filter(c => c.result === 'unknown').length ? `Also depends on: ${m.checks.filter(c => c.result === 'unknown').map(c => c.label.toLowerCase()).join(', ')}` : s.amountText))))));
  }
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'Plan ahead'), h('p', { className: 'lead' }, 'See what opens at your next stage, so you can get ready. This uses this year’s rules. Dates and rules can change by then.')),
    h('div', { className: 'asking' }, h('div', { className: 'boxed' }, box.el), h('div', { className: 'panel stack' }, h('label', {}, 'What comes next for you?', h('select', { onchange: e => { pick.level = e.target.value; draw(); } }, later.map(l => h('option', { value: l, selected: pick.level === l }, l === 'ug' ? 'A degree' : l === 'diploma' ? 'A diploma' : l === 'pg' ? 'A postgraduate course' : l === 'phd' ? 'A PhD' : LEVELS[l])))), course, degree)), res);
  draw();
}

/* ---------- About ---------- */
export function about(view, at) {
  const sources = [...new Map(ctx.all.map(s => [s.source, new URL(s.url).origin + '/'])).entries()];
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'About Vazifa'), h('p', { className: 'lead' }, `Vazifa means scholarship. It checks you against ${ctx.all.length} scholarships in India, shows why each one fits, and helps you apply. It is free, has no adverts and never asks you to pay.`)),
    h('div', { className: 'more' },
      panel('Your privacy', h('ul', { className: 'dots' }, ['There is no account and no tracking.', 'Your answers, saved scholarships and drafts stay in this browser.', 'Messages you check are read on this device only.', 'Sharing, WhatsApp and copying only happen when you press the button.', 'The company that hosts this website can see that your device opened it, as with any website.'].map(t => h('li', {}, t))), h('p', {}, h('a', { href: 'privacy.html' }, 'Read the full privacy page'))),
      panel('What a match means', h('p', {}, 'You pass the rules we could check. It is not a promise. The provider reads your application and decides.'), h('p', {}, 'Vazifa is not a government website and is not connected with any provider listed here. If anything here differs from the official page, trust the official page.')),
      panel('Where the list comes from', h('p', {}, `We read each scheme’s own official page and wrote the rules in our own words. The list was last checked on ${dateText(ctx.updated)}. Facts belong to their sources:`), h('ul', { className: 'dots' }, sources.map(([n, u]) => h('li', {}, link(n, u))))),
      panel('What is not here', h('p', {}, 'Most schemes that only one state runs, most company scholarships, college funds, PhD fellowships and loans. These sites list many more:'), h('ul', { className: 'dots' }, [['myScheme, by the Government of India', 'https://www.myscheme.gov.in/'], ['Buddy4Study', 'https://www.buddy4study.com/'], ['Vidyasaarathi', 'https://www.vidyasaarathi.co.in/']].map(([n, u]) => h('li', {}, link(n, u))))),
      h('section', { className: 'panel stack', id: 'extension', tabIndex: -1 }, h('h2', {}, 'The form filler for Chrome and Edge'), h('p', {}, 'For computers only. It fills empty boxes it recognises and outlines them, so you can check. It never touches Aadhaar, bank, password, OTP or captcha boxes, never ticks a declaration and never submits.'), ctx.config.extension ? h('div', { className: 'row' }, out('Get the extension', ctx.config.extension, 'main')) : h('p', {}, 'How to add it:'),
        ctx.config.extension ? h('p', {}, 'After adding it, come back to Vazifa and press its icon to copy your details in. On an application form, press the icon again.') : h('ol', { className: 'dots' }, [['Download ', h('a', { href: 'vazifa-extension.zip', download: '' }, 'the extension'), ' and unzip it.'], ['Open chrome://extensions, or edge://extensions in Edge.'], ['Turn on Developer mode, press Load unpacked and choose the unzipped folder.'], ['Come back to Vazifa and press the Vazifa icon to copy your details in.'], ['On an application form, press the icon again.']].map(t => h('li', {}, t))), h('p', {}, h('a', { href: 'practice.html' }, 'Try it on a practice form'))),
      ctx.config.ai ? null : panel('Tell a friend', h('p', {}, 'Vazifa is free for everyone. Sharing it does not share your answers.'), h('div', { className: 'row' }, btn('Share Vazifa', () => share({ title: 'Vazifa', text: 'See which scholarships in India fit you. Free, with no account.', url: new URL('./', location.href).href }), 'main'))),
      panel('Fonts', h('p', {}, 'Lettering adapted from Erica One, copyright 2011 LatinoType Limitada. Text in National Park, copyright 2025 The National Park Project Authors. Both are used under the ', h('a', { href: 'fonts/OFL.txt' }, 'SIL Open Font License'), '.')),
      ctx.config.report ? panel('Found a mistake?', h('p', {}, 'Tell us which scholarship and what is wrong. The page is public, so leave out personal details.'), h('div', { className: 'row' }, h('a', { className: 'btn main', href: ctx.config.report, target: '_blank', rel: 'noopener noreferrer' }, h('span', {}, 'Report it')))) : null));
  return at === 'extension' ? view.querySelector('#extension') : null;
}
