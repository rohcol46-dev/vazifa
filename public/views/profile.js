import { h, put, btn, link, panel, fold, toast, download, redraw } from '../lib/ui.js';
import { ctx, S, commit, ready } from '../lib/ctx.js';
import * as store from '../lib/store.js';
import { readBackup } from '../lib/backup.js';
import { STORY } from '../lib/essay.js';
import { LEVELS, COURSES, STATES, CATEGORIES, GENDERS, FLAGS, SCHOOLS, YEARS, rupees } from '../lib/match.js';
import { whose } from './matches.js';
const FORM = ['name', 'fatherName', 'motherName', 'phone', 'email', 'institute', 'courseName', 'disability', 'address', 'district', 'pincode'], has = v => v !== undefined && v !== null && v !== '';

export function installHelp() {
  const mac = /iphone|ipad|ipod/i.test(navigator.userAgent), open = matchMedia('(display-mode: standalone)').matches; if (open) return null;
  if (ctx.install) return panel('Keep Vazifa handy', h('p', {}, 'Install it and it opens like any other app, even without internet. On an Android phone you can also share a WhatsApp message to Vazifa to check it.'), h('div', { className: 'row' }, btn('Install Vazifa', async () => { const e = ctx.install; ctx.install = null; await e.prompt(); ctx.render(true); }, 'main')));
  return mac ? panel('Keep Vazifa handy', h('p', {}, 'In Safari, tap the Share button, then “Add to Home Screen”. It then works without internet too.')) : null;
}

export function profile(view, at) {
  const p = S().profile, first = !ready(), again = () => redraw(() => profile(view)); p.story ??= {}; p.flags ??= [];
  const set = (k, v, o = p) => { if (!has(v)) delete o[k]; else o[k] = v; commit(); tell(); };
  const small = t => t ? h('small', {}, t) : null;
  const text = (k, label, hint, o = {}) => h('label', {}, label, small(hint), h('input', { value: p[k] ?? '', type: o.type || 'text', inputMode: o.mode || '', autocomplete: o.auto || 'off', max: o.max, oninput: e => set(k, e.target.value.trim()) }));
  const num = (k, label, hint, max) => { const say = h('small', {}, k === 'income' && p[k] ? rupees(p[k]) : ''); return h('label', {}, label, small(hint), say, h('input', { value: p[k] ?? '', inputMode: 'decimal', autocomplete: 'off', oninput: e => {
    const t = e.target.value.replace(/[,\s₹%]/g, ''), v = t === '' ? null : Number(t), bad = v !== null && (!Number.isFinite(v) || v < 0 || v > max); e.target.setAttribute('aria-invalid', bad); if (k === 'income') { delete p.incomeGuess; guess.hidden = true; }
    say.textContent = bad ? (max === 100 ? 'Enter a percentage from 0 to 100. For CGPA, use your university’s conversion.' : 'Enter an amount in rupees, digits only.') : k === 'income' && v ? rupees(v) : ''; set(k, bad ? null : v); } })); };
  const choose = (k, label, opts, hint, after) => h('label', {}, label, small(hint), h('select', { onchange: e => { set(k, e.target.value || null); after?.(); } }, h('option', { value: '' }, 'Choose'), (Array.isArray(opts) ? opts.map(x => [x, x]) : Object.entries(opts)).map(([v, t]) => h('option', { value: v, selected: p[k] === v }, t))));
  // The slider only gives a round figure. Forms need the exact one, so it stays a guess until the student says otherwise.
  const guess = h('label', { className: 'tick tip wide', hidden: !p.incomeGuess }, h('input', { type: 'checkbox', onchange: e => { if (e.target.checked) delete p.incomeGuess; else p.incomeGuess = true; commit(); } }), h('span', {}, 'This is your guess from the questions. Type the exact figure, or tick here if it is already exact.'));
  const yearBox = h('div'), drawYear = () => { const max = YEARS[p.level]; if (!max || p.year > max) set('year', null);
    put(yearBox, max ? h('label', {}, 'Year', h('select', { onchange: e => set('year', Number(e.target.value) || null) }, h('option', { value: '' }, 'Choose'), Array.from({ length: max }, (_, i) => h('option', { value: i + 1, selected: p.year === i + 1 }, `Year ${i + 1}`)))) : ''); };
  const group = (title, note, ...kids) => h('fieldset', { className: 'panel stack' }, h('legend', {}, h('h2', {}, title)), note ? h('p', { className: 'soft' }, note) : null, h('div', { className: 'two' }, kids));

  // The two long parts are optional, so they stay folded and say how much of them is done.
  const story = fold('Your story', ' ', h('p', { className: 'soft' }, 'For the written answers. Rough notes are fine, in any language. Real details make a strong answer.'), STORY.map(([k, q, eg]) => h('label', {}, q, h('textarea', { value: p.story[k] || '', rows: 3, placeholder: `For example: ${eg}`, oninput: e => set(k, e.target.value, p.story) }))));
  const form = fold('For filling in forms', ' ', h('p', { className: 'soft' }, 'These go on your form sheet and into the browser extension. Vazifa never asks for Aadhaar, bank details, passwords or OTPs.'),
    h('div', { className: 'two' }, text('name', 'Your name', 'As on your marksheet.', { auto: 'name' }), text('fatherName', 'Father’s name'), text('motherName', 'Mother’s name'), text('phone', 'Mobile number', null, { type: 'tel', mode: 'tel', auto: 'tel' }), text('email', 'Email', null, { type: 'email', mode: 'email', auto: 'email' }), text('institute', 'School or college name'), text('courseName', 'Course name', 'As your college writes it.'), num('disability', 'Disability (%)', 'As on your certificate. Leave blank if you have none.', 100), text('address', 'Address'), text('district', 'District'), text('pincode', 'Pin code', null, { mode: 'numeric', auto: 'postal-code' })));
  const tell = () => { for (const [el, done, of, word] of [[story, STORY.filter(([k]) => has(p.story[k]?.trim())).length, STORY.length, 'answered'], [form, FORM.filter(k => has(p[k])).length, FORM.length, 'filled in']]) el.querySelector('summary .soft').textContent = done ? `${done} of ${of} ${word}` : 'Optional'; };
  tell(); drawYear();

  put(view, h('div', { className: 'stack head' }, h('h1', {}, first ? 'About you' : 'Your profile'), h('p', { className: 'lead' }, 'Saved on this device as you type. Leave anything blank and we will show it as a question instead of guessing.'), whose()),
    h('form', { className: 'stack wide-gap', onsubmit: e => { e.preventDefault(); if (!p.level) return toast('Choose what you are studying first'); location.hash = '#matches'; } },
      group('Studies', null, choose('level', 'What are you studying now?', LEVELS, null, drawYear), yearBox, choose('course', 'Course or stream', COURSES), choose('school', 'Where did you do Class 10 and 12?', SCHOOLS, 'Some scholarships are only for government school students.'), num('marks10', 'Class 10 marks (%)', null, 100), num('marks12', 'Class 12 marks (%)', 'Leave blank if you have not finished it.', 100), num('marksPrev', 'Last year or semester marks (%)', 'Leave blank in your first year. For PG, your degree marks.', 100)),
      group('You and your family', null, choose('gender', 'Gender', GENDERS), choose('category', 'Category', CATEGORIES, 'Choose General if you have no caste certificate.'), choose('state', 'Home state', STATES, 'Where your family lives, not where you study.'), num('income', 'Family income in a year (₹)', 'As on your income certificate.', 1e9), guess, text('dob', 'Date of birth', null, { type: 'date', auto: 'bday' })),
      h('fieldset', { className: 'panel stack' }, h('legend', {}, h('h2', {}, 'Tick anything that is true')), h('p', { className: 'soft' }, 'Some scholarships are only for these situations.'), h('div', {}, Object.entries(FLAGS).map(([v, t]) => h('label', { className: 'tick' }, h('input', { type: 'checkbox', checked: p.flags.includes(v), onchange: e => set('flags', e.target.checked ? [...p.flags, v] : p.flags.filter(x => x !== v)) }), h('span', {}, t))))),
      story, form,
      h('div', { className: 'row' }, h('button', { className: 'btn main big', type: 'submit' }, h('span', {}, 'Show my matches')))),
    h('div', { className: 'more' }, installHelp(), students(again),
      panel('Fill forms faster on a computer', h('p', {}, 'The free Vazifa extension for Chrome and Edge types these details into application forms. You check and submit.'), h('p', {}, link('How to add it', '#about/extension'), ' or ', h('a', { href: 'practice.html' }, 'try it on a practice form'), '.')),
      copies(again)));
  const part = { story, form }[at]; if (part) part.open = true; return part ? part.querySelector('summary') : at === 'students' ? view.querySelector('#students') : null;
}

/* ---------- More than one student ---------- */
function students(again) {
  const more = store.others(), name = store.who(S()), many = more.length > 0;
  const add = () => { store.add(); commit(); location.hash = '#start'; toast(`${name} is kept on this device. Now answer for the next student.`); };
  const remove = () => { const back = store.leave(); commit(); again(); toast(`${name} removed from this device`, { text: 'Undo', run: () => { back(); commit(); ctx.render(true); } }); };
  const turn = i => { store.turnTo(i); commit(); again(); toast(`Now showing ${store.who(S())}`); };
  return h('section', { className: 'panel stack', id: 'students', tabIndex: -1, 'data-k': 'first' }, h('h2', {}, many ? 'Students on this device' : 'Is there another student at home?'),
    h('p', {}, many ? 'Each one has their own answers, list and drafts.' : 'A brother, sister or classmate can have their own answers, list and drafts on this device.'),
    many ? h('ul', { className: 'people' }, h('li', {}, h('div', {}, h('strong', {}, name), h('span', { className: 'soft' }, 'On screen now')), btn('Remove', remove, '', { ariaLabel: `Remove ${name}` })), more.map((s, i) => h('li', {}, h('strong', {}, store.who(s)), btn('Switch', () => turn(i), '', { ariaLabel: `Switch to ${store.who(s)}` })))) : null,
    h('div', { className: 'row' }, btn('Add a student', add, '', { disabled: !store.room() })));
}

/* ---------- Copies ---------- */
function copies(again) {
  const many = store.others().length > 0, something = () => S().profile.level || Object.keys(S().saved).length || many;
  const restore = h('input', { type: 'file', accept: 'application/json,.json', className: 'offscreen', tabIndex: -1, ariaHidden: 'true', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const r = readBackup(f.size > 2e6 ? '' : await f.text()); if (!r.ok) return toast(r.error);
    if (something() && !confirm(r.others.length ? `Replace everyone on this device with the ${r.others.length + 1} students in this copy?` : `Replace ${store.who(S())} with ${store.who(r.state)} from this copy?`)) return;
    const back = store.hold(); store.replace(r.state, r.others); commit(); again(); toast('Your copy is back', { text: 'Undo', run: () => { back(); commit(); ctx.render(true); } }); } });
  return panel('Your data', h('p', {}, `Everything stays in this browser. Clearing your browser data deletes it, so keep a copy. ${many ? 'A copy holds every student on this device. ' : ''}On a shared computer, delete it when you finish.`),
    h('div', { className: 'row' }, btn('Download a copy', () => download('vazifa-backup.json', JSON.stringify(store.full(), null, 1), 'application/json')), btn('Restore a copy', () => restore.click()), restore,
      btn('Delete everything', () => { if (confirm(`Delete ${many ? 'every student’s' : 'your'} profile, saved scholarships and answers from this browser? This cannot be undone.`)) { store.wipe(); commit(); toast('Deleted'); location.hash = '#start'; } }, 'danger')));
}
