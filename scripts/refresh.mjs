// Updates last dates from the National Scholarship Portal. Run by hand, or once a day by the publishing workflow.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { parseNSP, parseStates, merge, mergeStates, believable, believableStates, needsHelp, due } from './sources.mjs';
import { todayInIndia } from '../public/lib/match.js';

const file = new URL('../public/data/scholarships.json', import.meta.url), tmp = new URL('../public/data/scholarships.tmp.json', import.meta.url), today = todayInIndia();
const data = JSON.parse(await readFile(file, 'utf8')); let { updated, scholarships } = data;
async function read(url, more = {}) {
  const r = await fetch(url, { ...more, signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; vazifa-refresh)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text();
}
// Central schemes. The date the app shows for the whole list is the day this part was last read.
try {
  const live = parseNSP(await read('https://scholarships.gov.in/All-Scholarships')); if (!believable(scholarships, live, today)) throw new Error(`only ${live.length} schemes found, so the page may have changed or loaded in part`);
  const { scholarships: next, report } = merge(scholarships, live, today); scholarships = next; updated = today;
  console.log(`Central schemes: ${live.length} read. Last dates changed: ${report.changed.length}`, report.changed);
  if (report.missing.length) console.log('No longer on the portal (marked in the app):', report.missing);
  if (report.rules.length) console.log('The rules document changed. Read the new one and compare it with our rules:', report.rules);
  if (report.unknown.length) console.log('On the portal but not in Vazifa (a person needs to read the guideline first):', report.unknown);
} catch (e) { console.log(`Central schemes could not be read (${e.message}). Their dates were left as they were.`); }
// Schemes that each state runs. The portal shows this list when its filter is set to centrally sponsored schemes.
try {
  const rows = parseStates(await read('https://scholarships.gov.in/centralsOrsponsoredOrstate', { method: 'POST', body: new URLSearchParams({ central_sponsored_state: 'sponserscheme' }) })); if (!believableStates(scholarships, rows)) throw new Error(`only ${rows.length} dates found, so the page may have changed or loaded in part`);
  const r = mergeStates(scholarships, rows, today); scholarships = r.scholarships; console.log(`State dates: ${rows.length} read. Changed: ${r.changed.length}`, r.changed);
} catch (e) { console.log(`State dates could not be read (${e.message}). They were left as they were.`); }
if (scholarships !== data.scholarships) { await writeFile(tmp, JSON.stringify({ updated, scholarships }, null, 1) + '\n'); await rename(tmp, file); }

const look = due(scholarships, today); if (look.length) console.log('Read these pages again, then change "checked" and the dates in public/data/scholarships.json:', look.map(s => `${s.name} (last read ${s.checked}) ${s.url} ${s.guideline || ''}`));
const states = scholarships.filter(s => s.stateRun).map(s => s.checked).sort()[0];
if (needsHelp(updated, today) || (states && needsHelp(states, today))) {
  // Ends with an error on purpose: GitHub then emails the owner.
  console.log(`Central dates were last read on ${updated}, state dates on ${states}. Open scholarships.gov.in/All-Scholarships and see what changed.`); process.exitCode = 1;
}
