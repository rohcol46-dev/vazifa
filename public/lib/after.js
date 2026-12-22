// What happens to a form once it is sent. On the national portal most of the work is still to come, and a form that the college never verifies is lost.
import { dateText } from './words.js';
export const office = level => /^class/.test(level || '') ? 'school' : level === 'iti' ? 'institute' : 'college';
export const onNational = s => !!(s.nspName || s.onPortal);
const PAID = { text: 'See if the money has been sent', url: 'https://pfms.nic.in/SitePages/KnowYourPayment_Dw_NewNew.aspx' }, LINKED = { text: 'See if Aadhaar is linked to your bank account', url: 'https://myaadhaar.uidai.gov.in/' };
// Which step is under way at each status. Steps before it are done, steps after it are still to come.
const AT = { todo: -1, applied: 1, verified: 2, won: 3 }, by = (iso, before, after = '') => iso ? `${before}${dateText(iso)}${after}` : '';

export function afterSteps(s, status, level) {
  if (status === 'lost') return []; const at = office(level), now = AT[status] ?? -1;
  const steps = onNational(s) ? [
    { key: 'sent', title: 'You send the form', text: `Keep the application number. Then take a printout and your papers to your ${at} office.` },
    { key: 'college', title: `Your ${at} verifies it`, text: `${by(s.verifyBy, 'The last date is ', '. ')}The portal will not remind your ${at}, so go and ask. A form that is not verified in time goes no further.` },
    { key: 'office', title: 'The government office verifies it', text: `${by(s.finalBy, 'The last date is ', '. ')}Watch for an SMS. If your form is marked “defective”, open it on the portal, correct it and send it again${by(s.fixBy, ' by ')}.` },
    { key: 'paid', title: 'The money comes to your bank account', text: 'Only selected students are paid. It goes to the bank account linked to your Aadhaar, so keep that account open.', link: PAID, more: LINKED },
  ] : [
    { key: 'sent', title: 'You send the form', text: 'Keep the application number, or a photo of the page that says it was sent.' },
    { key: 'answer', title: 'They choose', text: 'Look at your email and SMS every week, and answer quickly if they ask for a paper, a test or an interview.' },
    { key: 'paid', title: 'The money is paid', text: 'A real provider never asks you to pay a fee to receive it.' },
  ];
  const last = steps.length - 1, here = Math.min(now, status === 'won' ? last : last - 1);
  return steps.map((x, i) => ({ ...x, state: now < 0 || i > here ? 'later' : i === here ? 'now' : 'done' }));
}

// The line under a saved scholarship once its form is sent.
export function statusText(s, status, level) {
  if (status === 'applied') return !onNational(s) ? 'Waiting for their answer' : s.verifyBy ? `Get it verified by ${dateText(s.verifyBy)}` : `Ask your ${office(level)} to verify it`;
  if (status === 'verified') return s.finalBy ? `The government office checks it until ${dateText(s.finalBy)}` : 'The government office checks it next';
  return status === 'won' ? 'See that the money has arrived' : status === 'lost' ? 'Look for others in your matches' : '';
}

// A message to the office that has to verify the form. Anything we do not know is left as a gap to fill in.
export function letter(s, p, ref) {
  const gap = '__________', at = office(p.level);
  return [`Respected Sir or Madam,`, '', `I have applied for ${s.name} on the National Scholarship Portal. Please verify my form in the ${at}’s login${by(s.verifyBy, '. The last date is ')}.`, '',
    `Application number: ${ref?.trim() || gap}`, `Name: ${p.name || gap}`, `Class or course: ${p.courseName || gap}`, '', 'I can bring my papers to the office. Please tell me if anything needs to be corrected.', '', 'Thank you.'].join('\n');
}
