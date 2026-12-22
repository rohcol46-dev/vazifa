// What happens once a form is sent: the steps, the application number, and a message for the office that has to verify it.
import { h, btn, out, link, panel, fold, copy, whatsapp, download, dateText } from '../lib/ui.js';
import { S, commit } from '../lib/ctx.js';
import { afterSteps, letter, office, onNational } from '../lib/after.js';
import { stepEl } from '../lib/stick.js';
import { againICS } from '../lib/plan.js';
const SAY = { done: 'Done', now: 'Now', later: 'Later' };

// "Verified" is a step of the national portal, so other scholarships do not offer it.
export function picker(s, changed, props = {}) {
  const mine = S().saved[s.id], all = { todo: 'To do', applied: 'Applied', verified: 'Verified', won: 'Won it', lost: 'Not selected' };
  return h('select', { ...props, onchange: e => { mine.status = e.target.value; commit(); changed(); } }, Object.entries(all).filter(([k]) => k !== 'verified' || onNational(s) || mine.status === k).map(([v, t]) => h('option', { value: v, selected: mine.status === v }, t)));
}
const relay = (s, status) => h('ol', { className: 'relay' }, afterSteps(s, status, S().profile.level).map(x => h('li', { className: x.state }, h('span', { role: 'img', ariaLabel: SAY[x.state] }, stepEl(x.state)),
  h('div', { className: 'stack' }, h('div', {}, h('strong', {}, x.title), h('p', {}, x.text)), x.link && ['verified', 'won'].includes(status) ? h('ul', { className: 'dots' }, [x.link, x.more].filter(Boolean).map(l => h('li', {}, link(l.text, l.url)))) : null))));

// Many schemes run every year. This only works where we know the day it opened last time.
export const again = s => s.opened ? h('div', { className: 'stack' }, h('p', {}, `It last opened on ${dateText(s.opened)}, and may open around the same time next year.`), h('div', { className: 'row' }, btn('Remind me next year', () => download(`${s.id}-next-year.ics`, againICS(s), 'text/calendar')))) : null;

// Shown near the top once the form is sent.
export function progress(s, changed) {
  const mine = S().saved[s.id], p = S().profile, at = office(p.level), sent = mine.status !== 'lost', note = h('p', { className: 'note-text' }), send = out('Send on WhatsApp', '#', 'main');
  const write = () => { const t = letter(s, p, mine.ref); note.textContent = t; send.href = whatsapp(t); }; write();
  return panel('After you apply', h('label', { className: 'narrow' }, 'Where is your form now?', picker(s, changed, { 'data-k': 'where' })),
    sent ? relay(s, mine.status) : h('p', {}, 'Not selected this time. It says nothing about the next one. ', link('Look for others in your matches', '#matches'), '.'),
    sent ? h('label', { className: 'narrow' }, 'Application number', h('small', {}, 'Kept only on this device, so you can find it later.'), h('input', { value: mine.ref ?? '', maxLength: 60, autocomplete: 'off', spellcheck: false, oninput: e => { const v = e.target.value.trim(); if (v) mine.ref = v; else delete mine.ref; commit(); write(); } })) : null,
    mine.status === 'applied' && onNational(s) ? h('details', {}, h('summary', {}, `A message for your ${at} office`), h('div', { className: 'stack' }, note, h('div', { className: 'row' }, btn('Copy', () => copy(note.textContent)), send))) : null,
    ['won', 'lost'].includes(mine.status) ? again(s) : null);
}
// The same steps for someone who has not applied yet, so nothing later comes as a surprise.
export const preview = s => fold('After you apply', onNational(s) ? `Your ${office(S().profile.level)} has to verify the form` : 'What happens next', relay(s, 'todo'));
