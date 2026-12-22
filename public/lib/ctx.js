// What every screen shares: the list, the settings, and the student's own data.
import * as store from './store.js';
import { evaluate, todayInIndia } from './match.js';
import { forStudent } from './states.js';
import { $, toast } from './ui.js';
export const ctx = { all: [], updated: '', config: {}, ai: null, builtin: 'unavailable', install: null, render: () => {}, known: [] };
export const S = store.get, today = () => todayInIndia();
// Each scholarship as this student sees it: a scheme that the states run has the date of their own state.
export const every = () => ctx.all.map(s => forStudent(s, S().profile)), byId = id => { const s = ctx.all.find(x => x.id === id); return s && forStudent(s, S().profile); }, look = s => evaluate(s, S().profile, today());
export const ready = () => !!S().profile.level && S().profile.flags !== null;
export function count() { const n = Object.values(S().saved).length, c = $('#count'); c.hidden = !n; c.textContent = n; }
export function commit() { if (!store.save()) toast('Your browser is blocking storage, so this will be lost when you close the page.'); count(); }
export function keep(s) { S().saved[s.id] ??= { status: 'todo', name: s.name, drafts: [] }; S().skipped = S().skipped.filter(x => x !== s.id); commit(); }
export function drop(id) { const was = S().saved[id]; delete S().saved[id]; commit(); return () => { S().saved[id] = was; commit(); }; }
// Undo may be pressed after moving to another page, so it draws whichever page is open now.
export const undo = run => ({ text: 'Undo', run: () => { run(); ctx.render(true); } });
// Goes back if that is where you came from. That way the phone's own Back button and ours always agree.
export function goBack(...to) { if (to.includes(history.state?.from)) history.back(); else { history.replaceState(history.state, '', to[0]); ctx.render('top'); } }
export function skip(s) { if (!S().skipped.includes(s.id)) S().skipped.push(s.id); commit(); }
export function unskip(id) { S().skipped = id ? S().skipped.filter(x => x !== id) : []; commit(); }
