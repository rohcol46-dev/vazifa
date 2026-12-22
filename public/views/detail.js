import { h, put, btn, go, out, link, panel, fold, toast, icon, copy, share, whatsapp, dateText, redraw, reveal } from '../lib/ui.js';
import { daysBetween } from '../lib/match.js';
import { ctx, S, commit, keep, drop, look, byId, today } from '../lib/ctx.js';
import { STORY, checkDraft, outline, cliches } from '../lib/essay.js';
import { pickWriter, promptText, writeServer, writeBuiltin } from '../lib/ai.js';
import { LANGS, noteFor, spoken, pickVoice, langFor } from '../lib/parents.js';
import { linkFor } from '../lib/states.js';
import { reportLink } from '../lib/forms.js';
import { label, when, fits, never } from './matches.js';
import { progress, preview, again } from './after.js';

const WORD = { pass: 'Yes', fail: 'No', unknown: 'Not answered' }, MARK = { pass: 'yes', fail: 'no', unknown: 'ask' };
export const ticks = (docs, changed) => h('div', {}, docs.map(d => h('label', { className: 'tick' }, h('input', { type: 'checkbox', checked: d.have, onchange: e => { S().have = e.target.checked ? [...new Set([...S().have, d.name])] : S().have.filter(x => x !== d.name); commit(); changed?.(); } }), h('span', {}, d.name, d.count > 1 ? h('small', {}, `Needed for ${d.count}`) : null))));

export function detail(view, id) {
  const s = byId(id); if (!s) return put(view, h('h1', {}, 'Not in the list any more'), h('p', { className: 'lead' }, 'This scholarship has been taken off the list. It may have closed.'), h('div', { className: 'row' }, go('See my matches', '#matches', 'main')));
  const m = look(s), to = linkFor(s, S().profile), known = S().profile.level, acts = h('div', { className: 'acts' }), write = writer(s, () => redraw(drawActs));
  // The page made for sharing shows this scholarship in WhatsApp, with its own picture.
  const page = ctx.config.ai ? s.url : ctx.config.pages ? new URL(`s/${s.id}.html`, location.href).href : location.href; document.title = `${s.short} | Vazifa`;
  const sharing = btn('Share', () => share({ title: s.name, text: `${s.name}. ${s.amountText}.`, url: page })), official = out('Open the official page', to.url, 'main');
  // Only these buttons change when you save, so whatever you are typing further down stays as it is.
  const sent = h('div'), before = preview(s), draw = () => { drawActs(); drawSteps(); }, taken = back => ({ text: 'Undo', run: () => { back(); if (acts.isConnected) { draw(); write.kept(); } else ctx.render(true); } });
  function drawActs() {
    const mine = S().saved[s.id], off = () => {
      const n = mine.drafts.length; if (n && !confirm(`This also deletes the ${n === 1 ? 'answer' : `${n} answers`} you saved for it. Take it off My list?`)) return;
      const back = drop(s.id); redraw(draw); write.kept(); toast(`${s.short} taken off My list`, taken(back));
    };
    const apply = () => { mine.status = 'applied'; commit(); draw(); toast(`${s.short} marked as applied`, taken(() => { mine.status = 'todo'; commit(); })); reveal(sent.querySelector('h2')); };
    put(acts, !mine ? btn('Save', () => { keep(s); toast(`${s.short} saved to My list`); redraw(draw); }, '', { 'data-k': 'keep' }) : mine.status === 'todo' ? btn('I have applied', apply, '', { 'data-k': 'keep' }) : null, sharing, official, mine ? btn('Take off My list', off, 'plain') : null);
  }
  // The steps come first once the form is sent. Until then they wait, folded, with the other help.
  function drawSteps() { const mine = S().saved[s.id], on = !!mine && mine.status !== 'todo'; sent.hidden = !on; before.hidden = on; put(sent, on ? progress(s, () => redraw(draw)) : null); if (on) sent.querySelector('h2').tabIndex = -1; }
  draw();
  put(view,
    h('p', {}, h('a', { href: '#matches', onclick: e => { if (history.state?.k > 1) { e.preventDefault(); history.back(); } } }, 'Back')),
    h('div', { className: 'deck' }, h('div', { className: 'boxtop' }, label(s)),
      h('div', { className: 'panel stack' }, h('div', {}, h('h1', { className: 'plain-title' }, s.name), h('p', { className: 'soft' }, s.provider)), h('p', { className: 'pay' }, s.amountText), when(s, m), known && m.status !== 'closed' ? never(s) : null, m.status === 'closed' ? again(s) || h('p', {}, 'It may open again next year. Save it so you can find it quickly.') : null, known ? m.status === 'no' ? h('p', { className: 'fits' }, icon('no'), h('span', {}, 'You do not meet every rule. See which one below.')) : fits(m) : null,
        acts,
        h('p', { className: 'soft small' }, `Goes to ${to.name}, ${new URL(to.url).hostname}`))),
    sent,
    h('div', { className: 'split' }, h('div', { className: 'stack wide-gap' }, panel('How you match', known ? null : h('p', {}, link('Answer the quick questions', '#start'), ' to see how you match.'), h('ul', { className: 'checks' }, m.checks.map(c => h('li', { className: c.result }, h('i', { role: 'img', ariaLabel: c.read ? 'Check this yourself' : WORD[c.result] }, icon(MARK[c.result])), h('div', {}, h('strong', {}, c.label), h('span', { className: 'soft' }, c.detail))))), known && m.checks.some(c => c.result === 'unknown' && !c.read) ? h('p', {}, link('Answer the missing questions', '#profile')) : null),
    s.notes.length || s.guideline ? panel('Check these yourself', h('ul', { className: 'dots' }, s.notes.map(n => h('li', {}, n))), s.guideline ? h('p', {}, link('Read the official rules', s.guideline)) : null) : null),
    h('div', { className: 'stack wide-gap' }, fold('Papers to keep ready', `${s.docs.length} usually asked for`, h('p', { className: 'soft' }, 'The official page has the final list. Tick what you already have.'), ticks(s.docs.map(name => ({ name, have: S().have.includes(name) })))),
    before, write.el, family(s),
    fold('Fill in the form', 'Copy your details, or print them', h('p', {}, 'Your form sheet has every detail laid out the way forms ask for it. Tap to copy, or print it for a cyber café.'), h('div', { className: 'row' }, go('Open my form sheet', '#sheet'))))),
    h('p', { className: daysBetween(s.checked, today()) > 30 && daysBetween(ctx.updated, today()) <= 14 ? 'notice' : 'small' }, `We last checked this on ${dateText(s.checked)}. Dates and rules can change, so trust the official page. `, ctx.config.report ? link('Report a mistake', reportLink(ctx.config.report, `Mistake in ${s.id}`)) : null));
}

/* ---------- A note for parents ---------- */
function family(s) {
  let k = langFor(S().profile.state); const p = S().profile, text = h('p', { className: 'note-text' }), en = h('p', { className: 'note-text soft' }, noteFor(s, 'en', p)), say = h('p', { className: 'soft small', role: 'status' }), synth = globalThis.speechSynthesis;
  const send = out('Send on WhatsApp', '#', 'main'), read = btn('Read aloud', () => {
    if (synth.speaking) { synth.cancel(); return; }
    const v = pickVoice(synth.getVoices(), k); if (!v) { say.textContent = `This device has no ${LANGS[k].name} voice. You can add one in its text-to-speech settings.`; return; }
    const u = new SpeechSynthesisUtterance(spoken(s, k)); u.voice = v; u.lang = v.lang; u.rate = .9; u.onend = u.onerror = () => { read.firstChild.textContent = 'Read aloud'; }; read.firstChild.textContent = 'Stop reading'; say.textContent = v.localService ? '' : 'This voice works over the internet.'; synth.speak(u);
  });
  const draw = () => { synth?.cancel(); const t = noteFor(s, k, p); text.textContent = t; text.lang = LANGS[k].tag; send.href = whatsapp(t); say.textContent = ''; read.firstChild.textContent = 'Read aloud'; };
  draw();
  return fold('Tell your parents', 'A short note in their language', h('label', {}, 'Language', h('select', { onchange: e => { k = e.target.value; draw(); } }, Object.entries(LANGS).map(([v, l]) => h('option', { value: v, selected: v === k }, v === 'en' ? l.native : `${l.native} (${l.name})`)))),
    text, h('div', { className: 'row' }, synth ? read : null, btn('Copy', () => copy(text.textContent)), send), say, h('p', { className: 'soft small' }, 'A machine wrote this translation. Ask someone who reads the language to look at it before you rely on it.'), h('details', {}, h('summary', {}, 'What it says in English'), en));
}

/* ---------- Writing an answer ---------- */
let busy = null; export const stopWriting = () => { busy?.abort(); globalThis.speechSynthesis?.cancel(); };
const LANG = ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Bengali', 'Kannada', 'Gujarati', 'Malayalam'];
function writer(s, changed) {
  const q = h('textarea', { placeholder: 'For example: Why do you need this scholarship?', rows: 3 }), n = h('select', {}, [100, 150, 200, 300, 500].map(v => h('option', { value: v, selected: v === 200 }, `About ${v} words`))), lang = h('select', { onchange: () => tools() }, LANG.map(v => h('option', {}, v)));
  const text = h('textarea', { ariaLabel: 'Your answer', rows: 11 }), report = h('div', { className: 'stack', role: 'status' }), area = h('div', { className: 'stack', hidden: true }), bar = h('div', { className: 'row' }), about = h('p', { className: 'soft small' });
  const args = () => ({ profile: S().profile, scholarship: s, question: q.value.trim() || 'Why do you need this scholarship?', words: Number(n.value), language: lang.value }), how = () => pickWriter({ server: ctx.ai, builtin: ctx.builtin, language: lang.value });
  const waiting = h('p', { className: 'tip' }, 'This answer is not saved in My list yet. Press “Save this answer” when it is ready.');
  // What you type is kept on this device as you go, so moving to another page or closing the app loses nothing.
  const remember = () => { const all = S().unsaved ??= {}, on = !!text.value.trim(); if (on) all[s.id] = { q: q.value, text: text.value }; else delete all[s.id]; waiting.hidden = !on; commit(); };
  const offerBack = (asked, was) => { if (was.trim() && was !== text.value) toast('Your earlier text was replaced', { text: 'Undo', run: () => { busy?.abort(); q.value = asked; show(was); remember(); } }); };
  const swap = (t, asked = q.value) => { const was = text.value, before = q.value; q.value = asked; show(t); remember(); offerBack(before, was); };
  const review = () => { const a = args(), r = checkDraft(text.value, a), worn = cliches(text.value); put(report, [
    h('p', { className: 'soft' }, `${r.words} words`), r.gaps.length ? h('p', { className: 'alarm' }, `Fill in: ${r.gaps.join(', ')}`) : null,
    r.invented.length ? h('p', { className: 'alarm' }, `You never told us ${r.invented.length > 1 ? 'these numbers' : 'this number'}: ${r.invented.join(', ')}. Check or remove ${r.invented.length > 1 ? 'them' : 'it'}.`) : null,
    worn.length ? h('div', { className: 'stack' }, h('h3', {}, 'Phrases every reader has seen before'), h('ul', { className: 'dots' }, worn.map(c => h('li', {}, h('strong', {}, `“${c.phrase}” `), c.tip)))) : null,
    a.language !== 'English' && ctx.ai?.available ? h('p', {}, `The AI makes more mistakes in ${a.language}. Ask someone who writes it well to read this.`) : null, h('p', { className: 'soft small' }, 'We can only spot numbers and phrases. Read every line and make sure it is true.')].filter(Boolean)); };
  text.addEventListener('input', () => { review(); remember(); }); q.addEventListener('input', () => { if (text.value.trim()) remember(); });
  const show = t => { area.hidden = false; text.value = t; review(); };
  const stop = btn('Stop', () => busy?.abort(), '', { hidden: true });
  const write = btn('Write a draft', async () => {
    const a = args(), using = how(), me = busy = new AbortController(), was = text.value; let raw = '', failed = ''; area.hidden = false; text.value = ''; offerBack(q.value, was); put(report); write.disabled = true; write.firstChild.textContent = 'Writing…'; stop.hidden = false;
    try {
      const parts = using === 'server' ? writeServer(a, { signal: me.signal }) : writeBuiltin(a, { signal: me.signal, onprogress: v => { if (v < 1) put(report, h('p', {}, `Chrome is downloading its AI: ${Math.round(v * 100)}%. This happens once.`)); } });
      for await (const x of parts) { if (me.signal.aborted) break; raw += x; text.value = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart(); text.scrollTop = text.scrollHeight; }
      if (!text.value.trim()) throw new Error('The AI sent back an empty answer');
    } catch (e) { if (e.name !== 'AbortError') { failed = e.message; if (!text.value) text.value = outline(a); } }
    write.disabled = false; write.firstChild.textContent = 'Write again'; stop.hidden = true; if (text.value) { review(); remember(); } if (failed) report.prepend(h('p', { className: 'alarm' }, `${failed}. Here is an outline from your own words instead.`));
  }, 'main');
  const own = btn('Start from my own words', () => swap(outline(args()))), paste = btn('Copy for an AI chat', () => copy(promptText(args()), 'Copied. Paste it into any AI chat, then bring the answer back here.'));
  function tools() {
    const w = how(); write.firstChild.textContent = w === 'download' ? 'Get Chrome’s AI and write' : 'Write a draft'; own.classList.toggle('main', w === 'none');
    put(bar, w === 'none' ? [own, paste] : [write, own, paste, stop]);
    about.textContent = { server: ctx.ai?.local ? `The AI on this computer writes it (${ctx.ai.model}). Nothing goes online, and your name and contact details are left out.` : `Your studies, gender, home state, income, marks and story go to ${ctx.ai?.host}. Your name and contact details are left out.`,
      builtin: 'Chrome’s own AI writes it on this computer. Nothing goes online.', download: 'Chrome can write it on this computer. It first downloads its AI, which needs 22 GB of free space. After that nothing goes online.',
      none: 'Start with an outline made from your own words. Or copy a ready set of instructions into an AI chat you already use. That copy has your studies, gender, home state, income, marks and story, but not your name or contact details.' }[w];
  }
  tools(); ctx.known.forEach(p => p.then(() => { if (!write.disabled) tools(); }));
  const save = btn('Save this answer', () => {
    if (!text.value.trim()) return toast('There is nothing to save yet'); keep(s); const a = args(), mine = S().saved[s.id]; mine.drafts = [...mine.drafts.filter(d => d.q !== a.question), { q: a.question, text: text.value }];
    delete S().unsaved?.[s.id]; waiting.hidden = true; commit(); kept(); changed(); toast('Answer saved in My list');
  });
  const list = h('div', { className: 'stack kept' });
  const saved1 = d => h('details', {}, h('summary', {}, d.q), h('div', { className: 'stack' }, h('p', { className: 'note-text' }, d.text),
    h('div', { className: 'row' }, btn('Edit', () => { swap(d.text, d.q); text.focus(); }), btn('Copy', () => copy(d.text)), btn('Delete', () => remove(d)))));
  function remove(d) {
    const all = S().saved[s.id].drafts, set = v => { if (S().saved[s.id]) S().saved[s.id].drafts = v; commit(); kept(); };
    set(all.filter(x => x !== d)); toast('Answer deleted', { text: 'Undo', run: () => set(all) });
  }
  function kept() {
    const mine = S().saved[s.id]?.drafts || []; el.querySelector('summary .soft').textContent = mine.length ? `${mine.length} saved` : 'For the “why do you need this” question';
    put(list, mine.length ? [h('h3', {}, 'Saved answers'), mine.map(saved1)] : null);
  }
  const told = STORY.filter(([k]) => S().profile.story?.[k]).length; area.append(waiting, text, report, h('div', { className: 'row' }, save, btn('Copy', () => copy(text.value))));
  const el = fold('Write an answer', 'For the “why do you need this” question',
    told < 3 ? h('p', { className: 'tip' }, 'An answer is only as good as your story. ', link(`Tell us ${told ? 'the rest of it' : 'yours'}`, '#profile/story'), ' first. It takes a few minutes.') : null, h('label', {}, 'Question on the form', q), h('div', { className: 'two' }, h('label', {}, 'Length', n), h('label', {}, 'Language', lang)), about, bar, area, list);
  el.classList.add('writer'); kept(); waiting.hidden = true; const left = S().unsaved?.[s.id]; if (left) { q.value = left.q; show(left.text); waiting.hidden = false; el.open = true; }
  return { el, kept };
}
