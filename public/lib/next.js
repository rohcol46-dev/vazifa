// The one thing to do next, so a long list never feels like a wall.
import { whenText, daysBetween } from './match.js';
import { neededDocs } from './plan.js';
import { office, onNational } from './after.js';
import { dateText } from './words.js';
const SLOW = ['Income certificate', 'Caste certificate', 'Domicile certificate', 'Disability certificate or UDID card'];
const longDate = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const lower = d => /^(Aadhaar|UDID|Class)/.test(d) ? d : d[0].toLowerCase() + d.slice(1), many = (k, one, more = `${one}s`) => `${k} ${k === 1 ? one : more}`;
// A form that was sent still has to be verified. Until then this is the step that people forget.
function chase(list, today, level) {
  const at = office(level), all = list.filter(x => x.status === 'applied' && onNational(x.s) && (!x.s.verifyBy || daysBetween(x.s.verifyBy, today) <= 14)).sort((a, b) => (a.s.verifyBy || '9') < (b.s.verifyBy || '9') ? -1 : 1), x = all.find(y => !y.s.verifyBy || y.s.verifyBy >= today) || all[0]; if (!x) return null;
  const { s } = x, late = s.verifyBy && s.verifyBy < today, by = s.verifyBy;
  return { kind: 'verify', s, by, late, title: `Ask your ${at} to verify your ${s.short} form`, text: late ? `The time for this ended on ${dateText(by)}. Ask the office today whether it was done.` : `${by ? `It has to be done by ${dateText(by)}. ` : ''}Nobody will remind them, and a form that is not verified goes no further.` };
}
export function nextStep({ list, have, today = '', level }) {
  if (!list.length) return { kind: 'find', title: 'Find something to apply for', text: 'Save a scholarship from your matches and your next step will show up here.' };
  const sent = chase(list, today, level), open = list.filter(x => x.status === 'todo' && x.m.status !== 'closed' && !x.s.soon).sort((a, b) => (a.m.daysLeft ?? 9999) - (b.m.daysLeft ?? 9999)), ready = open.filter(x => !x.m.opensIn);
  const rush = ready.find(x => x.m.daysLeft !== null && x.m.daysLeft <= 3);
  if (rush) return { kind: 'apply', s: rush.s, title: `Apply to ${rush.s.short} today`, text: `${whenText(rush.s, rush.m)}. Websites slow down on the last day, so do not wait.` };
  // Whichever ends first comes first: applying to one, or getting another one verified.
  if (sent && (!open.length || sent.late || (sent.by && !(open[0].s.deadline < sent.by)))) return sent;
  if (!open.length) {
    const done = list.filter(x => x.status === 'verified' && onNational(x.s) && (!x.s.finalBy || x.s.finalBy >= today)).sort((a, b) => (a.s.finalBy || '9') < (b.s.finalBy || '9') ? -1 : 1)[0], soon = list.find(x => x.status === 'todo' && x.s.soon);
    if (soon) return { kind: 'wait', s: soon.s, title: `Get ready for ${soon.s.short}`, text: `It is not open yet in your state. Keep your papers ready and look here again every week.` };
    if (done) return { kind: 'wait', s: done.s, title: `Watch your phone for news about ${done.s.short}`, text: `The government office looks at your form next${done.s.finalBy ? `, until ${dateText(done.s.finalBy)}` : ''}. If an SMS says it is defective, correct it and send it again${done.s.fixBy ? ` by ${dateText(done.s.fixBy)}` : ''}.` };
    return { kind: 'done', title: 'Nothing left to apply for', text: 'Look through your matches again. New last dates are added as schemes open.' };
  }
  const docs = neededDocs(open.map(x => x.s), have).filter(d => !d.have), slow = docs.find(d => SLOW.includes(d.name));
  if (slow) return { kind: 'doc', doc: slow.name, title: `Get your ${lower(slow.name)}`, text: `${slow.count < open.length ? `${slow.count} of your ${open.length} scholarships ${slow.count === 1 ? 'needs' : 'need'}` : open.length === 1 ? 'Your scholarship needs' : open.length === 2 ? 'Both of your scholarships need' : `All ${open.length} of your scholarships need`} it. Offices can take days to issue one, so start here.` };
  const missing = x => x.m.checks.filter(c => c.result === 'unknown' && !c.read), ask = open.find(x => missing(x).length);
  if (ask) { const q = missing(ask); return { kind: 'answer', s: ask.s, title: `Answer ${many(q.length, 'question')} about ${ask.s.short}`, text: `We still need to know: ${q.map(c => lower(c.label)).join(', ')}.` }; }
  if (docs.length) { const first = ready[0] || open[0], left = first.s.docs.filter(d => !have.includes(d)); if (left.length) return { kind: 'doc', doc: left[0], s: first.s, title: `Collect ${many(left.length, 'paper')} for ${first.s.short}`, text: `${left.map(lower).join(', ')}.`.replace(/^./, c => c.toUpperCase()) }; }
  if (!ready.length) return { kind: 'register', s: open[0].s, title: `Register for ${open[0].s.short} now`, text: `You can submit from ${longDate(open[0].s.opens)}. Your papers are ready.` };
  return apply(ready[0]);
}
const apply = x => ({ kind: 'apply', s: x.s, title: `Apply to ${x.s.short}`, text: `Your papers are ready. ${whenText(x.s, x.m)}.` });
