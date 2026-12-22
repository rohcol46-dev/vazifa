import { toDOM, INK } from './label.js';
// Builds elements with textContent only, so scholarship, message or student text can never run as code.
const real = kids => kids.flat(4).filter(x => x !== null && x !== undefined && x !== false && x !== '');
export const put = (el, ...kids) => el.replaceChildren(...real(kids));
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (/^aria[A-Z]/.test(k)) el.setAttribute(`aria-${k.slice(4).toLowerCase()}`, v);
    else if (k in el && !['list', 'form', 'type'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...real(kids));
  return el;
}
export const $ = s => document.querySelector(s);
// Draws a screen again and puts the keyboard back on the control it was on. Such controls carry a data-k name.
export function redraw(draw) {
  const k = document.activeElement?.getAttribute('data-k'); draw(); if (k) $(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  if (document.activeElement === document.body) ($('[data-k=first]') || $('#view')).focus({ preventScroll: true });
}
// Goes to one part of a page, for the eyes and for the keyboard.
export function reveal(el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }
export const btn = (text, onclick, kind = '', more = {}) => h('button', { className: `btn ${kind}`, type: 'button', onclick, ...more }, h('span', {}, text));
export const go = (text, href, kind = '', more = {}) => h('a', { className: `btn ${kind}`, href, ...more }, h('span', {}, text));
export const out = (text, href, kind = '') => go(text, href, kind, { target: '_blank', rel: 'noopener noreferrer' });
export const link = (text, href) => h('a', { href, ...(/^https?:/.test(href) && { target: '_blank', rel: 'noopener noreferrer' }) }, text);
export const panel = (title, ...kids) => h('section', { className: 'panel stack' }, title ? h('h2', {}, title) : null, kids);
export const fold = (title, note, ...kids) => h('details', { className: 'panel fold' }, h('summary', {}, h('h2', {}, title), note ? h('span', { className: 'soft' }, note) : null), h('div', { className: 'stack' }, kids));

const LINE = { fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, both = (d, fill) => [['path', { d, fill, transform: 'translate(.9 .7)', class: 'tint' }], ['path', { d, ...LINE }]];
const ICONS = {
  matches: [...both('M4.5 19.5L15 9l1.6 1.6L6 21.2Z', '#ffe2a3'), ...both('M15.4 10.4c-1.6-1.8-1.3-4 .4-5.2 0 1 .7 1.2 1 .3.3-1 .1-1.8 1-3 2.400 2 4.400 4.400 3.100 7.200-1 2.300-3.800 2.600-5.500.7Z', '#d8341c')],
  list: [...both('M3 9h18v11H3Z', '#8ed0e2'), ['path', { d: 'M3 14h18M7 9V5M10.500 9V4M14 9V5.500M17.500 9V4', ...LINE }]],
  check: [...both('M3 4h18v12H11l-5 5v-5H3Z', '#ff9db0'), ['path', { d: 'M12 7v4M12 13.400v.1', ...LINE, 'stroke-width': 2.4 }]],
  profile: [...both('M3 5h18v14H3Z', '#ffffff'), ...both('M6 15.500c0-3 5-3 5 0ZM8.500 8a1.900 1.900 0 1 0 .01 0Z', '#0b7a5a'), ['path', { d: 'M14 10h4M14 14h4', ...LINE }]],
  yes: [['path', { d: 'M4 13l5 5L20 6', ...LINE, 'stroke-width': 3.4, stroke: 'currentColor' }]], no: [['path', { d: 'M5 5l14 14M19 5L5 19', ...LINE, 'stroke-width': 3.4, stroke: 'currentColor' }]], ask: [['path', { d: 'M8 8.500a4 4 0 1 1 5.500 3.800c-1 .5-1.500 1.200-1.500 2.400M12 19v.2', ...LINE, 'stroke-width': 3.200, stroke: 'currentColor' }]],
};
export const icon = name => toDOM(['svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' }, ...ICONS[name]]);

// A plain message goes by itself. One with a button waits until it is pressed, closed or replaced, so nobody has to hurry.
let timer;
export function toast(text, action) {
  const t = $('#toast'), press = run => () => { t.replaceChildren(); run?.(); if (document.activeElement === document.body) $('#view').focus({ preventScroll: true }); }; clearTimeout(timer);
  t.replaceChildren(h('span', {}, text), ...(action ? [h('button', { type: 'button', onclick: press(action.run) }, action.text), h('button', { type: 'button', className: 'shut', ariaLabel: 'Close', onclick: press() }, icon('no'))] : []));
  if (!action) timer = setTimeout(() => t.replaceChildren(), 3500);
}
// After moving to another page the message stays a little longer, then goes, unless the keyboard is on it.
export function settle() { const t = $('#toast'); if (!t.querySelector('button')) return; clearTimeout(timer); timer = setTimeout(() => { if (!t.contains(document.activeElement)) t.replaceChildren(); }, 7000); }
export function download(name, text, type) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
export async function copy(text, said = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(said); return true; } catch {
    const t = h('textarea', { value: text, className: 'offscreen', ariaHidden: 'true' }); document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); toast(ok ? said : 'Could not copy. Select the text and copy it yourself.'); return ok;
  }
}
export async function share(data) { try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e.name === 'AbortError') return; } copy([data.text, data.url].filter(Boolean).join('\n'), 'Copied. Paste it anywhere to share.'); }
export const whatsapp = text => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export { dateText } from './words.js';
