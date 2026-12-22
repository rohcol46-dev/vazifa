// Reads the public list of schemes on the National Scholarship Portal. Nothing else is read automatically.
import { daysBetween } from '../public/lib/match.js';
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const clean = t => t.replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (m, n) => NAMED[n] ?? m).replace(/\s+/g, ' ').trim();
const iso = t => t.split('-').reverse().join('-');

export function parseNSP(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').split('<div class="row mb-4 border-1 border-bottom">').slice(1).flatMap(b => {
    const name = b.match(/<h6>([\s\S]*?)<\/h6>/), end = b.match(/Student Application\s+Open till :\s*(\d\d-\d\d-\d{4})/), g = b.match(/href="([^"]+)"[^>]*>\s*Specifications/);
    return name && end ? [{ name: clean(name[1]), deadline: iso(end[1]), guideline: g ? new URL(g[1], 'https://scholarships.gov.in/').href : null }] : [];
  });
}

// A half-loaded page must not make open schemes look as if they had gone.
export function believable(existing, live, today) {
  if (!live?.length) return false; const open = existing.filter(s => s.nspName && s.deadline >= today), names = new Set(live.map(n => n.name));
  return open.filter(s => names.has(s.nspName)).length >= open.length / 2;
}
// One missed day is nothing. After ten, a person has to look.
export const needsHelp = (updated, today) => daysBetween(updated, today) > 10;
// Everything that is not on the portal was read by a person, and needs reading again now and then.
export const due = (list, today) => list.filter(s => !s.nspName && daysBetween(s.checked, today) > 30).sort((a, b) => a.checked < b.checked ? -1 : 1);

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
    return { ...s, deadline: n.deadline, guideline: n.guideline || s.guideline, checked: today, notes: s.notes.filter(x => x !== GONE) };
  });
  for (const n of live) if (!known.has(n.name) && n.deadline >= today) report.unknown.push(n.name);
  return { scholarships, report };
}
