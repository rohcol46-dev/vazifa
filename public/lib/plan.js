import { dateText } from './words.js';
const day = (iso, add = 0) => new Date(Date.parse(iso) + add * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
const esc = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const bytes = t => new TextEncoder().encode(t).length;

function fold(line) {
  const out = []; let cur = '';
  for (const ch of line) { if (bytes(cur + ch) > 74) { out.push(cur); cur = ' '; } cur += ch; }
  return [...out, cur].join('\r\n');
}

const stampOf = now => now.toISOString().replace(/[-:]|\.\d+/g, ''), calendar = events => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vazifa//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR', ''].map(fold).join('\r\n');
function kit(now) {
  const stamp = stampOf(now);
  const alarm = (days, text) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-P${days}D`, `DESCRIPTION:${esc(text)}`, 'END:VALARM'];
  const event = (id, date, title, s, alarms, text = `Apply at ${s.url}`) => ['BEGIN:VEVENT', `UID:${id}@vazifa.app`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(date)}`, `DTEND;VALUE=DATE:${day(date, 1)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(text)}`, `URL:${s.url}`, ...alarms, 'END:VEVENT'];
  return { stamp, alarm, event };
}

// Last dates for forms still to send. For forms already sent, the date by which the school or college must verify them.
export function toICS(saved, now = new Date()) {
  const { stamp, alarm, event } = kit(now);
  return calendar([
    ...saved.filter(s => s.applied && s.verifyBy).flatMap(s => event(`${s.id}-verify`, s.verifyBy, `Last day to get verified: ${s.name}`, s, [...alarm(7, `Ask your school or college to verify your form: ${s.name}`), ...alarm(1, `Last day tomorrow to verify: ${s.name}`)], 'Your school or college has to verify the form on the National Scholarship Portal.')),
    ...saved.filter(s => s.deadline && !s.applied).flatMap(s => [
      ...(s.opens && day(s.opens) >= stamp.slice(0, 8) ? event(`${s.id}-opens`, s.opens, `Opens today: ${s.name}`, s, []) : []),
      ...event(s.id, s.deadline, `Last day: ${s.name}`, s, [...alarm(7, `7 days left: ${s.name}`), ...alarm(1, `Last day tomorrow: ${s.name}`)])])]);
}
// Schemes that opened on a known day this year may open around the same day next year. It is only a nudge to look.
export function againICS(s, now = new Date()) {
  if (!s.opened) return null; const { stamp, event } = kit(now), next = new Date(`${s.opened}T12:00:00Z`); do next.setUTCFullYear(next.getUTCFullYear() + 1); while (next.toISOString().slice(0, 10).replaceAll('-', '') <= stamp.slice(0, 8));
  return calendar(event(`${s.id}-again`, next.toISOString().slice(0, 10), `Look if it is open again: ${s.name}`, s, [], `Last time it opened on ${dateText(s.opened)}. The day can change, so look at ${s.url}`));
}

export function neededDocs(saved, have = []) {
  const count = new Map();
  for (const s of saved) for (const d of new Set(s.docs)) count.set(d, (count.get(d) || 0) + 1);
  return [...count].map(([name, n]) => ({ name, count: n, have: have.includes(name) })).sort((a, b) => a.have - b.have || b.count - a.count);
}
