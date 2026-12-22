// Looks for warning signs in a forwarded message. Runs on the device. It can raise doubts but never clears a message.
import { dateText } from './words.js';
const OWN = { azimpremji: 'azimpremjifoundation.org', vidyadhan: 'vidyadhan.org', buddy4study: 'buddy4study.com', vidyasaarathi: 'vidyasaarathi.co.in' };
const SHORT = /^(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|goo\.gl|shorturl\.at|ow\.ly|tiny\.cc|rebrand\.ly|t\.ly|s\.id|t\.co|lnkd\.in|v\.gd|short\.gy)$/, CHAT = /^(?:wa\.me|chat\.whatsapp\.com|api\.whatsapp\.com|t\.me|telegram\.me)$/, FORM = /^(?:forms\.gle|docs\.google\.com)$/;
const TLD = 'in|com|org|net|xyz|top|online|site|co|info|biz|ly|me|cc|gd|at|link|club|shop|live|store|app|dev|io|gle|page|website|space|fun|icu|click|vip|pro|tk|ml|ga|cf|gq|gy';
const LINK = new RegExp(`https?:\\/\\/[^\\s<>"'’”]{3,300}|(?<![@\\w.-])(?:[a-z0-9-]{1,63}\\.){1,6}(?:${TLD})(?![\\w-]|\\.[a-z])(?:\\/[^\\s<>"'’”]{0,300})?`, 'g');

// The registered name at the end of an address. That is who really owns the page.
function ownerOf(host) {
  const p = host.split('.'), two = /^(?:co|org|net|gen|firm|ind|ac|edu|res|gov|nic|mil|bank)$/.test(p.at(-2)) && p.at(-1) === 'in' || /^(?:co|com|org|gov|ac)$/.test(p.at(-2)) && p.at(-1).length === 2;
  return p.slice(two ? -3 : -2).join('.');
}
export function checkLink(raw, all = []) {
  let u; try { u = new URL(/^https?:/i.test(raw) ? raw : `http://${raw}`); } catch { return { raw, host: raw, owner: raw, kind: 'lookalike', why: 'This address is broken or disguised.' }; }
  const host = u.hostname.replace(/^www\./, ''), owner = ownerOf(host), say = (kind, why) => ({ raw, host, owner, kind, why });
  if (u.username || u.password) return say('lookalike', `The part before the @ is a trick. This link really goes to ${owner}.`);
  if (/(^|\.)(gov|nic)\.in$/.test(host)) return say('official', 'A government website: the address ends in .gov.in or .nic.in.');
  if (all.some(s => [s.url, s.guideline].some(x => x && new URL(x).hostname.replace(/^www\./, '') === host))) return say('official', 'The website of a scholarship provider in our list.');
  if (/(^|\.)xn--/.test(host)) return say('lookalike', 'This address uses look-alike letters to copy another name.');
  if (/gov|(^|[.-])(nic|nsp)([.-]|$)/.test(host)) return say('lookalike', `It is made to look like a government website, but it belongs to ${owner}. Real ones end in .gov.in or .nic.in.`);
  const brand = Object.entries(OWN).find(([k, real]) => host.includes(k) && owner !== real); if (brand) return say('lookalike', `It uses the name of ${brand[1]}, but it belongs to ${owner}.`);
  if (/^[\d.]+$|^\[/.test(host)) return say('lookalike', 'It hides its name behind numbers.');
  if (SHORT.test(host)) return say('hidden', 'A short link. You cannot see where it goes until you open it.');
  if (CHAT.test(host)) return say('chat', 'It opens a private chat or group, not an application page.');
  if (FORM.test(host)) return say('form', 'Anyone can make a form like this. Never put Aadhaar or bank details in one.');
  return say('other', `It belongs to ${owner}, which is not a government website. Look for the same scheme on an official page first.`);
}

const NOT = /\b(?:no|not|never|don['’]?t|without|zero|nil|free of|beware|avoid|refuse|nobody|no one)\b|नहीं|मत |न दें|न बताए|ना |कभी न/i;
const MONEY = '(?:₹|rs\\.?|inr|rupees)\\s?';
const SIGNS = [
  { key: 'fake', level: 'danger', re: /national (?:student )?laptop (?:scheme|yojana)|student laptop scheme|national sports scholarship/gi, why: 'The government’s PIB Fact Check has called messages with this name fake.' },
  { key: 'fee', level: 'danger', guard: true, why: 'It asks for money. Scholarships pay you. You should never have to pay to get one.',
    re: new RegExp(`(?:registration|application|processing|admission|verification|security|handling|file|form|service|token)\\s(?:fees?|charges?|deposit|amount)|(?:pay|deposit|transfer)\\s(?:only\\s|just\\s)?${MONEY}\\d[\\d,]*|(?:fees?|charges?)\\s(?:of\\s|is\\s|only\\s|:\\s?|-\\s?)?${MONEY}\\d{2,4}(?![\\d,])|${MONEY}?\\d{2,5}\\s?(?:रुपये|रुपए|का)?\\s?(?:शुल्क|फीस|फ़ीस)|(?:शुल्क|फीस|फ़ीस)\\s(?:जमा|भेज|भर)|\\bpaise?\\s(?:bhej|jama|do\\b)`, 'gi') },
  { key: 'secret', level: 'danger', guard: true, why: 'It asks for a code or password. Anyone who has it can empty the bank account.',
    re: /(?:share|send|tell|give|enter|provide|forward|type)\s[^.!?\n]{0,30}\b(?:otp|cvv|upi pin|atm pin|m-?pin|password|one[- ]time password)\b|\botp\b\s?(?:bhej|batao|bata|share|send|भेज|बता)[^\s]*|(?:ओटीपी|OTP)\s?(?:भेज|बता|शेयर)[^\s]*/gi },
  { key: 'papers', level: 'danger', guard: true, why: 'It wants identity or bank papers sent in a chat. Upload them only on the official website.',
    re: /(?:send|share|whats ?app|reply with|forward)\s[^.!?\n]{0,40}\b(?:a+dha+r|pan card|bank (?:details|account|passbook)|passbook)\b|(?:आधार|पासबुक|बैंक)[^।.!?\n]{0,25}(?:भेज|शेयर)[^\s]*/gi },
  { key: 'remote', level: 'danger', guard: true, why: 'These apps let a stranger control your phone.', re: /any ?desk|team ?viewer|quick ?support|rust ?desk|\S{1,80}\.apk\b/gi },
  { key: 'won', level: 'careful', guard: true, why: 'You cannot be selected for something you never applied for. No honest scheme promises a place.', re: /congratulations?[^.!?\n]{0,50}(?:selected|won|winner|approved)|you (?:have been|are|were) (?:selected|shortlisted|approved)|scholarship (?:is|has been) (?:approved|sanctioned)|100% (?:sure|guarantee\w*|confirm\w*)|guaranteed scholarship|आपका चयन/gi },
  { key: 'gift', level: 'careful', why: 'A free gadget for everyone is a common bait. PIB called one such laptop message fake in June 2026.', re: /free (?:laptop|tablet|mobile|phone|scooty|recharge)|(?:muft|मुफ्त|मुफ़्त|फ्री) (?:laptop|लैपटॉप|मोबाइल|टैबलेट)/gi },
  { key: 'forward', level: 'careful', guard: true, why: 'Real schemes never depend on sending a message to other people.', re: /(?:forward|share|send)\s[^.!?\n]{0,30}(?:\d+|all|every|ten|five|your)\s(?:whats ?app )?(?:groups?|people|friends|contacts|students)|(?:सभी|\d+)\s(?:ग्रुप|लोगों|दोस्तों)[^।.!?\n]{0,20}(?:भेज|शेयर)[^\s]*/gi },
  { key: 'rush', level: 'careful', why: 'It hurries you so that you do not stop to check. Look up the real last date yourself.', re: /today only|only today|last chance|within \d+ (?:hours?|hrs?|minutes?)|hurry(?: up)?|limited (?:seats|slots)|\b(?:turant|jaldi|aaj hi)\b|तुरंत|जल्दी करें|आज ही/gi },
];
const LINK_SIGN = { lookalike: 'danger', hidden: 'careful', chat: 'careful', form: 'careful' };
const nice = q => q.replace(/\s+/g, ' ').trim().slice(0, 90);

export function checkMessage(input, all = []) {
  const text = String(input || '').slice(0, 20000); if (!text.trim()) return null;
  const signs = [], links = [...new Map([...text.matchAll(LINK)].map(m => m[0].replace(/[).,;:!?\]]+$/, '')).map(r => [r, checkLink(r, all)])).values()].slice(0, 12);
  for (const s of SIGNS) for (const m of text.matchAll(s.re)) {
    const from = Math.max(0, m.index - 28), lead = text.slice(from, m.index).split(/[.!?।\n]/).pop(), tail = text.slice(m.index + m[0].length, m.index + m[0].length + 14).split(/[.!?।\n]/)[0];
    if (s.guard && (NOT.test(lead + ' ' + m[0]) || /\b(?:nil|zero|not|no|free|none|waived)\b|नहीं|मत |न दें/i.test(tail))) continue;
    signs.push({ key: s.key, level: s.level, quote: nice(m[0]), why: s.why, at: m.index }); break;
  }
  for (const l of links) if (LINK_SIGN[l.kind]) signs.push({ key: l.kind, level: LINK_SIGN[l.kind], quote: l.host, why: l.why, at: text.indexOf(l.raw) });
  const gov = text.match(/\b(?:pm|govt|government|pradhan mantri|modi|ministry|sarkari?|central scheme|yojana)\b|सरकार|प्रधानमंत्री|मंत्रालय/i);
  if (gov && links.some(l => l.kind === 'other') && !links.some(l => l.kind === 'official')) { const l = links.find(x => x.kind === 'other'); signs.push({ key: 'claims', level: 'careful', quote: `${nice(gov[0])} … ${l.host}`, why: `It speaks for the government, but the link belongs to ${l.owner}. Government applications are on .gov.in or .nic.in pages.`, at: gov.index }); }
  signs.sort((a, b) => (a.level === 'careful') - (b.level === 'careful') || a.at - b.at);
  const low = text.toLowerCase(), known = all.filter(s => s.find?.some(f => new RegExp(`(^|[^a-z])${f.replace(/[-]/g, '[- ]')}([^a-z]|$)`).test(low))).slice(0, 4).map(s => ({ id: s.id, name: s.name, url: s.url, when: s.deadline ? `Last date ${dateText(s.deadline)}` : s.dateNote }));
  return { level: signs.some(s => s.level === 'danger') ? 'danger' : signs.length ? 'careful' : 'none', signs, links, known };
}
export const headline = r => ({ danger: 'This has the marks of a scam', careful: 'Be careful with this one', none: 'No warning signs found. That does not prove it is real' })[r.level];
export const warningText = r => ['Please check before you click. This scholarship message has warning signs:', ...[...new Set(r.signs.map(s => s.why.replaceAll(/([a-z0-9-]+)\.([a-z]{2,})(?=[.,\s]|$)/g, (m, a, b) => /^(gov|nic|in)$/.test(a) ? m : `${a}[.]${b}`)))].slice(0, 4).map(w => `- ${w}`),
  'Do not pay anyone and do not share an OTP.', 'If money is already gone, call 1930 at once or go to https://cybercrime.gov.in'].join('\n');
