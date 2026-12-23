// Reads two public lists on the National Scholarship Portal: central schemes, and the ones each state runs. Nothing else is read automatically.
import { daysBetween, STATES } from '../public/lib/match.js';
import { portalFor } from '../public/lib/states.js';
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const clean = t => t.replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (m, n) => NAMED[n] ?? m).replace(/\s+/g, ' ').trim();
const ROW = '<div class="row mb-4 border-1 border-bottom">', bare = html => html.replace(/<!--[\s\S]*?-->/g, '');

// The portal prints up to five dates for a scheme. Only the ones that are really there are kept.
const LINES = { deadline: 'Student Application\\s+(?:Open till|Closed on)', opened: 'Scheme\\s+Open from', fixBy: 'Defective Application Verification\\s+(?:Open till|Closed on)', verifyBy: 'Institute Verification\\s+(?:Open till|Closed on)', finalBy: 'DNO/SNO/MNO Verification\\s+(?:Open till|Closed on)' };
const DATES = Object.entries(LINES).map(([k, t]) => [k, new RegExp(`${t}\\s*:\\s*(\\d\\d-\\d\\d-\\d{4})`)]), KEPT = Object.keys(LINES).slice(1);
const dates = b => Object.fromEntries(DATES.map(([k, re]) => [k, b.match(re)?.[1].split('-').reverse().join('-')]).filter(([, v]) => v));
const title = b => { const m = b.match(/<h6>([\s\S]*?)<\/h6>/); return m && clean(m[1]); };

export function parseNSP(html) {
  return bare(html).split(ROW).slice(1).flatMap(b => {
    const name = title(b), d = dates(b), g = b.match(/href="([^"]+)"[^>]*>\s*Specifications/);
    return name && d.deadline ? [{ name, ...d, guideline: g && !/(^|\/)null$/.test(g[1]) ? new URL(g[1], 'https://scholarships.gov.in/').href : null }] : [];
  });
}

/* ---------- Schemes that each state runs ---------- */
const letters = t => t.toLowerCase().replace(/\b(the|and|islands?|state|ut|of|nct)\b/g, '').replace(/[^a-z]/g, ''), STATE = new Map(STATES.map(s => [letters(s), s]));
const GROUPS = [['SC', /\bscs?\b|scheduled castes?/], ['ST', /\bsts?\b|scheduled tribes?/], ['OBC', /\bobcs?\b|other backward/], ['EBC', /\bebcs?\b|economically backward/], ['DNT', /\bdnts?\b/]], BACKWARD = ['OBC', 'EBC', 'DNT'];
// Schemes for cleaners’ children, for transgender students and for small classes have names that look alike, but other rules.
const OTHER = /unclean|clean|hazard|transgender|class(?:es)?\s*(?:i|1)\b/;
function belongs(name) {
  const t = name.toLowerCase(), when = /\bpre[\s-]*matric/.test(t) ? 'pre' : /\bpost[\s-]*matric/.test(t) ? 'post' : null; if (!when || OTHER.test(t)) return [];
  const who = GROUPS.filter(([, re]) => re.test(t)).map(([g]) => g), back = who.filter(g => BACKWARD.includes(g));
  return [...who.filter(g => !BACKWARD.includes(g)).map(g => ({ id: `${g.toLowerCase()}-${when}-matric` })), ...(back.length ? [{ id: `obc-${when}-matric`, ...(back.length < BACKWARD.length && { for: back }) }] : [])];
}
export function parseStates(html) {
  return bare(html).split(/<h7[^>]*accordion-header[^>]*>/).slice(1).flatMap(part => {
    const state = STATE.get(letters(clean(part.slice(0, part.indexOf('</h7>'))))); if (!state) return [];
    return part.split(ROW).slice(1).flatMap(b => {
      const nsp = title(b), d = dates(b), soon = !d.deadline && /Student Application\s*:\s*NOT YET OPENED/i.test(b); if (!nsp || (!d.deadline && !soon)) return [];
      return belongs(nsp).map(x => ({ ...x, state, nsp, ...(soon ? { soon } : d) }));
    });
  });
}
// Half a page must not make the dates of half the states vanish.
export const believableStates = (existing, rows) => { const known = existing.flatMap(s => Object.values(s.byState || {}).flat().filter(e => e.nsp)).length; return rows.length > 0 && rows.length >= known / 2; };
export function mergeStates(existing, rows, today) {
  const changed = [], say = e => e.soon ? 'not open yet' : e.deadline || 'no date';
  const scholarships = existing.map(s => {
    if (!s.stateRun) return s;
    // A date that a person read on the state’s own website stays until a person changes it.
    const by = Object.fromEntries(Object.entries(s.byState || {}).map(([state, list]) => [state, list.filter(e => !e.nsp)]).filter(([, list]) => list.length)), own = new Set(Object.keys(by));
    for (const { id, state, ...e } of rows) if (id === s.id && !own.has(state)) (by[state] ??= []).push(e);
    for (const [state, list] of Object.entries(by)) { list.sort((a, b) => (a.nsp || '') < (b.nsp || '') ? -1 : 1); const was = (s.byState?.[state] || []).map(say).sort().join(', ') || 'nothing', now = list.map(say).sort().join(', '); if (was !== now) changed.push(`${s.name}, ${state}: ${was} -> ${now}`); }
    return { ...s, checked: today, byState: Object.fromEntries(Object.entries(by).sort(([a], [b]) => a < b ? -1 : 1)) };
  });
  return { scholarships, changed };
}

/* ---------- Central schemes ---------- */
// A half-loaded page must not make open schemes look as if they had gone.
export function believable(existing, live, today) {
  if (!live?.length) return false; const open = existing.filter(s => s.nspName && s.deadline >= today), names = new Set(live.map(n => n.name));
  return open.filter(s => names.has(s.nspName)).length >= open.length / 2;
}
// One missed day is nothing. After ten, a person has to look.
export const needsHelp = (updated, today) => daysBetween(updated, today) > 10;
// Everything that is not on the portal was read by a person, and needs reading again now and then.
const byHand = s => [...(s.nspName ? [] : [s]), ...Object.entries(s.byState || {}).flatMap(([state, list]) => list.filter(e => !e.nsp).map(e => ({ id: s.id, name: `${s.name}, ${state}`, url: portalFor(state, e.for?.[0] || s.rules?.categories?.[0]).url, checked: e.checked })))];
export const due = (list, today) => list.flatMap(byHand).filter(s => daysBetween(s.checked, today) > 30).sort((a, b) => a.checked < b.checked ? -1 : 1);

const GONE = 'Not listed on the portal when we last looked. Confirm it is still open before you apply.';
// The portal moves its last dates. Rules, notes and amounts were checked by a person, so they are kept.
export function merge(existing, live, today) {
  const report = { changed: [], missing: [], unknown: [], rules: [] }; if (!live?.length) return { scholarships: existing, report };
  const byName = new Map(live.map(n => [n.name, n])), known = new Set(existing.map(s => s.nspName));
  const scholarships = existing.map(s => {
    if (!s.nspName) return s;
    const n = byName.get(s.nspName);
    if (!n) { if (s.deadline < today) return s; report.missing.push(s.name); return { ...s, notes: [GONE, ...s.notes.filter(x => x !== GONE)] }; }
    if (n.deadline !== s.deadline) report.changed.push(`${s.name}: ${s.deadline} -> ${n.deadline}`);
    if (n.guideline && n.guideline !== s.guideline) report.rules.push(`${s.name} ${n.guideline}`);
    return { ...s, deadline: n.deadline, ...Object.fromEntries(KEPT.map(k => [k, n[k] || s[k]]).filter(([, v]) => v)), guideline: n.guideline || s.guideline, checked: today, notes: s.notes.filter(x => x !== GONE) };
  });
  for (const n of live) if (!known.has(n.name) && n.deadline >= today) report.unknown.push(n.name);
  return { scholarships, report };
}
