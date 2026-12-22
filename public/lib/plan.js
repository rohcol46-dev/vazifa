const day = (iso, add = 0) => new Date(Date.parse(iso) + add * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
const esc = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
const bytes = t => new TextEncoder().encode(t).length;

function fold(line) {
  const out = []; let cur = '';
  for (const ch of line) { if (bytes(cur + ch) > 74) { out.push(cur); cur = ' '; } cur += ch; }
  return [...out, cur].join('\r\n');
}

export function toICS(saved, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const alarm = (days, text) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-P${days}D`, `DESCRIPTION:${esc(text)}`, 'END:VALARM'];
  const event = (id, date, title, s, alarms) => ['BEGIN:VEVENT', `UID:${id}@vazifa.app`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(date)}`, `DTEND;VALUE=DATE:${day(date, 1)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`Apply at ${s.url}`)}`, `URL:${s.url}`, ...alarms, 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vazifa//EN', 'CALSCALE:GREGORIAN',
    ...saved.filter(s => s.deadline).flatMap(s => [
      ...(s.opens && day(s.opens) >= stamp.slice(0, 8) ? event(`${s.id}-opens`, s.opens, `Opens today: ${s.name}`, s, []) : []),
      ...event(s.id, s.deadline, `Last day: ${s.name}`, s, [...alarm(7, `7 days left: ${s.name}`), ...alarm(1, `Last day tomorrow: ${s.name}`)])]),
    'END:VCALENDAR', ''].map(fold).join('\r\n');
}

export function neededDocs(saved, have = []) {
  const count = new Map();
  for (const s of saved) for (const d of new Set(s.docs)) count.set(d, (count.get(d) || 0) + 1);
  return [...count].map(([name, n]) => ({ name, count: n, have: have.includes(name) })).sort((a, b) => a.have - b.have || b.count - a.count);
}
