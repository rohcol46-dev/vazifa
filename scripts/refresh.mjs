// Updates last dates from the National Scholarship Portal. Run by hand, or once a day by the publishing workflow.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { parseNSP, merge, believable, needsHelp, due } from './sources.mjs';
import { todayInIndia } from '../public/lib/match.js';

const file = new URL('../public/data/scholarships.json', import.meta.url), tmp = new URL('../public/data/scholarships.tmp.json', import.meta.url), today = todayInIndia();
const data = JSON.parse(await readFile(file, 'utf8'));
let live = null;
try {
  const r = await fetch('https://scholarships.gov.in/All-Scholarships', { signal: AbortSignal.timeout(40000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; vazifa-refresh)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const found = parseNSP(await r.text()); if (!believable(data.scholarships, found, today)) throw new Error(`only ${found.length} schemes found, so the page may have changed or loaded in part`);
  live = found; console.log(`National Scholarship Portal: ${live.length} schemes read`);
} catch (e) { console.log(`National Scholarship Portal could not be read (${e.message}). The list was left as it was.`); }
if (live) {
  const { scholarships, report } = merge(data.scholarships, live, today);
  await writeFile(tmp, JSON.stringify({ updated: today, scholarships }, null, 1) + '\n'); await rename(tmp, file);
  console.log(`Last dates changed: ${report.changed.length}`, report.changed);
  if (report.missing.length) console.log('No longer on the portal (marked in the app):', report.missing);
  if (report.rules.length) console.log('The rules document changed. Read the new one and compare it with our rules:', report.rules);
  if (report.unknown.length) console.log('On the portal but not in Vazifa (a person needs to read the guideline first):', report.unknown);
}
const look = due(data.scholarships, today); if (look.length) console.log('Read these pages again, then change "checked" and the dates in public/data/scholarships.json:', look.map(s => `${s.name} (last read ${s.checked}) ${s.url} ${s.guideline || ''}`));
if (!live && needsHelp(data.updated, today)) {
  // Ends with an error on purpose: GitHub then emails the owner.
  console.log(`The dates were last read on ${data.updated}. Open scholarships.gov.in/All-Scholarships and see what changed.`); process.exitCode = 1;
}
