// Everything the student tells us, on this device only. The student on screen has a key of their own, which is the only one the form filler reads.
import { clean, fresh, students, MANY } from './backup.js';
import { LEVELS } from './match.js';
const KEY = 'vazifa:v1', MORE = 'vazifa:others';
const read = (k, use, none) => { try { return use(JSON.parse(localStorage.getItem(k) || 'null')); } catch { return none(); } }, both = () => [localStorage.getItem(KEY), localStorage.getItem(MORE)];
let state, more, seen; const load = () => { state = read(KEY, x => clean(x || {}), fresh); more = read(MORE, students, () => []); try { seen = both(); } catch { seen = [null, null]; } }; load();
export const get = () => state, others = () => more;
export const who = s => s.profile.name?.trim() || [LEVELS[s.profile.level], s.profile.state].filter(Boolean).join(', ') || 'New student';
const put = (i, x) => { const k = [KEY, MORE][i], t = x && JSON.stringify(x); if (t) localStorage.setItem(k, t); else localStorage.removeItem(k); seen[i] = t; };
export function save(all = false) { try { put(0, state); if (all) put(1, more.length ? more : null); return true; } catch { return false; } }
// Vazifa may be open in two tabs. The tab you come back to first takes over what the other one saved, so it never writes older answers over newer ones.
export function catchUp() { try { if (both().every((t, i) => t === seen[i])) return false; } catch { return false; } load(); return true; }
const empty = s => !s.profile.level && !s.profile.name && !Object.keys(s.saved).length;

export const room = () => more.length < MANY;
export function add() { if (!empty(state) && room()) { more = [...more, state]; state = fresh(); } return save(true); }
export function turnTo(i) { const next = more[i]; if (!next) return false; more = more.flatMap((s, j) => j === i ? empty(state) ? [] : [state] : [s]); state = next; return save(true); }
// Remembers everyone as they are now. Calling the answer puts them all back.
export const hold = () => { const was = [state, more]; return () => { [state, more] = was; save(true); }; };
// Takes the student on screen off this device. The answer puts them back.
export function leave() { const back = hold(); state = more.at(-1) || fresh(); more = more.slice(0, -1); save(true); return back; }
// A copy with one student replaces the one on screen. A copy with several replaces everyone.
export function replace(next, list = []) { state = next; if (list.length) more = list; return save(true); }
export const full = () => more.length ? { ...state, others: more } : state;
export function wipe() { state = fresh(); more = []; try { put(0, null); put(1, null); } catch { /* storage is blocked, so nothing was kept */ } }
