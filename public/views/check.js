import { h, put, btn, link, panel, copy, icon, whatsapp, out, calm } from '../lib/ui.js';
import { ctx } from '../lib/ctx.js';
import { checkMessage, headline, warningText } from '../lib/scam.js';
const EXAMPLE = 'Govt of India National Student Laptop Scheme 2026! Free laptop for all students. Pay Rs 199 registration fee. Apply now: http://laptop-gov.in.apply-now.xyz Forward to 10 groups';

let last = ''; // Only while Vazifa stays open, so Back brings you back to the result.
export function check(view, _, shared) {
  const box = h('textarea', { rows: 6, placeholder: 'Paste the message or link here' }), res = h('div', { className: 'stack wide-gap', role: 'status' });
  const clear = btn('Clear', () => { box.value = last = ''; put(res); clear.hidden = true; box.focus(); }, 'plain');
  const run = quiet => { const r = checkMessage(box.value, ctx.all); last = box.value; clear.hidden = !r; put(res, r ? result(r) : h('p', { className: 'lead' }, 'Paste a message first.')); if (r && quiet !== true) { res.querySelector('h2').focus({ preventScroll: true }); res.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); } };
  const pasteIn = btn('Paste', async () => { try { box.value = await navigator.clipboard.readText(); run(); } catch { box.focus(); } });
  put(view, h('div', { className: 'stack head' }, h('h1', {}, 'Is this message real?'), h('p', { className: 'lead' }, 'Paste a scholarship message from WhatsApp or SMS. Vazifa looks for the tricks scammers use. The message never leaves this device.')),
    h('div', { className: 'panel stack' }, h('label', {}, 'Message or link', box), h('div', { className: 'row' }, btn('Check it', run, 'main'), navigator.clipboard?.readText ? pasteIn : null, btn('Try an example', () => { box.value = EXAMPLE; run(); }, 'plain'), clear)), res,
    h('div', { className: 'more' }, panel('If money or an OTP is already gone', h('p', {}, 'Act quickly. Call the cyber crime helpline first, then your bank.'), h('div', { className: 'row' }, h('a', { className: 'btn main', href: 'tel:1930' }, h('span', {}, 'Call 1930')), out('Report it online', 'https://cybercrime.gov.in/'))),
      panel('Ask the government’s fact checkers', h('p', {}, 'PIB Fact Check looks at messages about government schemes. Send yours to them on WhatsApp at +91 87997 11259.'), h('p', {}, link('PIB Fact Check', 'https://factcheck.pib.gov.in/')))));
  clear.hidden = true; if (shared || last) { box.value = shared || last; run(!shared); }
}
function result(r) {
  const warn = warningText(r);
  return [h('section', { className: `panel stack verdict ${r.level}` }, h('h2', { tabIndex: -1 }, headline(r)),
    r.signs.length ? h('ul', { className: 'signs' }, r.signs.map(s => h('li', {}, h('q', {}, s.quote), h('p', {}, s.why)))) : h('p', {}, 'New tricks appear all the time, and this check only knows the common ones. Find the same scheme on an official website before you share any details.'),
    r.signs.length ? h('div', { className: 'row' }, out('Warn others on WhatsApp', whatsapp(warn), 'main'), btn('Copy the warning', () => copy(warn))) : null),
  r.links.length ? panel('Where the links go', h('ul', { className: 'checks' }, r.links.map(l => h('li', { className: l.kind === 'official' ? 'pass' : l.kind === 'other' ? 'unknown' : 'fail' }, h('i', {}, icon(l.kind === 'official' ? 'yes' : l.kind === 'other' ? 'ask' : 'no')), h('div', {}, h('strong', { className: 'host' }, l.host), h('span', {}, l.why)))))) : null,
  r.known.length ? panel(r.known.length > 1 ? 'We list schemes with this name' : 'We list a scheme with this name', h('p', {}, 'Compare the message with the real one.'), h('ul', { className: 'dots' }, r.known.map(k => h('li', {}, link(k.name, `#s/${k.id}`), `. ${k.when}.`)))) : null].filter(Boolean);
}
