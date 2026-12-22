// The one thing to do next, so a long list never feels like a wall.
import { whenText } from './match.js';
import { neededDocs } from './plan.js';
const SLOW = ['Income certificate', 'Caste certificate', 'Domicile certificate', 'Disability certificate or UDID card'];
const longDate = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const lower = d => /^(Aadhaar|UDID|Class)/.test(d) ? d : d[0].toLowerCase() + d.slice(1), many = (k, one, more = `${one}s`) => `${k} ${k === 1 ? one : more}`;
export function nextStep({ list, have }) {
  if (!list.length) return { kind: 'find', title: 'Find something to apply for', text: 'Save a scholarship from your matches and your next step will show up here.' };
  const open = list.filter(x => x.status === 'todo' && x.m.status !== 'closed').sort((a, b) => (a.m.daysLeft ?? 9999) - (b.m.daysLeft ?? 9999)), ready = open.filter(x => !x.m.opensIn);
  if (!open.length) return { kind: 'done', title: 'Nothing left to apply for', text: 'Look through your matches again. New last dates are added as schemes open.' };
  const rush = ready.find(x => x.m.daysLeft !== null && x.m.daysLeft <= 3);
  if (rush) return { kind: 'apply', s: rush.s, title: `Apply to ${rush.s.short} today`, text: `${whenText(rush.s, rush.m)}. Websites slow down on the last day, so do not wait.` };
  const docs = neededDocs(open.map(x => x.s), have).filter(d => !d.have), slow = docs.find(d => SLOW.includes(d.name));
  if (slow) return { kind: 'doc', doc: slow.name, title: `Get your ${lower(slow.name)}`, text: `${slow.count < open.length ? `${slow.count} of your ${open.length} scholarships ${slow.count === 1 ? 'needs' : 'need'}` : open.length === 1 ? 'Your scholarship needs' : open.length === 2 ? 'Both of your scholarships need' : `All ${open.length} of your scholarships need`} it. Offices can take days to issue one, so start here.` };
  const ask = open.find(x => x.m.status === 'check');
  if (ask) { const q = ask.m.checks.filter(c => c.result === 'unknown'); return { kind: 'answer', s: ask.s, title: `Answer ${many(q.length, 'question')} about ${ask.s.short}`, text: `We still need to know: ${q.map(c => lower(c.label)).join(', ')}.` }; }
  if (docs.length) { const first = ready[0] || open[0], left = first.s.docs.filter(d => !have.includes(d)); if (left.length) return { kind: 'doc', doc: left[0], s: first.s, title: `Collect ${many(left.length, 'paper')} for ${first.s.short}`, text: `${left.map(lower).join(', ')}.`.replace(/^./, c => c.toUpperCase()) }; }
  if (!ready.length) return { kind: 'register', s: open[0].s, title: `Register for ${open[0].s.short} now`, text: `You can submit from ${longDate(open[0].s.opens)}. Your papers are ready.` };
  return { kind: 'apply', s: ready[0].s, title: `Apply to ${ready[0].s.short}`, text: `Your papers are ready. ${whenText(ready[0].s, ready[0].m)}.` };
}
