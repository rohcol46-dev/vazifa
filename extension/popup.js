import { pick } from './keep.js';
const $ = id => document.getElementById(id), show = (id, text) => { $(id).textContent = text; $(id).hidden = !text; }, store = chrome.storage.local;
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }), run = o => chrome.scripting.executeScript({ target: { tabId: tab.id }, ...o });

// Pressing the icon lets the extension look at this one tab, and only until you leave the page.
let here = null, blocked = false;
try { [{ result: here }] = await run({ func: () => document.querySelector('meta[name="application-name"]')?.content === 'Vazifa' ? { raw: localStorage.getItem('vazifa:v1') } : null }); } catch { blocked = true; }
await draw();

async function draw() {
  const { profile, answers = [] } = await store.get(['profile', 'answers']), found = here && pick(here.raw);
  $('copy').hidden = !found; $('fill').hidden = !!here || !profile || blocked; $('forget').hidden = !profile;
  show('who', here ? found ? `Copy ${found.profile.name ? `the details of ${found.profile.name}` : 'your details'} into this extension, so it can type them into forms.` : 'Fill in your profile on this page first. Then press this icon again.'
    : blocked ? 'The browser does not allow extensions on this page.' : profile ? `Fills empty boxes for ${profile.name || 'you'}. You check and submit.` : 'Open Vazifa in this browser and press this icon there first, to copy your details in.');
  $('answers').hidden = !!here || !answers.length;
  $('list').replaceChildren(...answers.map(a => { const b = Object.assign(document.createElement('button'), { textContent: a.q }); b.addEventListener('click', async () => { await navigator.clipboard.writeText(a.text); b.textContent = 'Copied'; setTimeout(() => { b.textContent = a.q; }, 1200); }); return b; }));
}
$('copy').addEventListener('click', async () => { await store.set(pick(here.raw)); await draw(); show('result', 'Copied. Open an application form and press this icon there.'); });
$('forget').addEventListener('click', async () => { await store.clear(); await draw(); show('result', 'Your details are deleted from this extension.'); });
$('fill').addEventListener('click', async () => {
  try {
    const { profile } = await store.get('profile'), target = { tabId: tab.id, allFrames: true };
    await chrome.scripting.executeScript({ target, files: ['fields.js', 'fill.js'] });
    const runs = await chrome.scripting.executeScript({ target, func: p => globalThis.VazifaFill(p), args: [profile] });
    const n = runs.reduce((a, r) => a + (r.result?.filled.length || 0), 0), unsure = [...new Set(runs.flatMap(r => r.result?.unsure || []).filter(Boolean))];
    show('result', `${n ? `Filled ${n} ${n === 1 ? 'box and outlined it' : 'boxes and outlined them'} in blue. Check each one.` : 'Found no empty boxes to fill on this page.'}${unsure.length ? ` Do these yourself: ${unsure.join(', ')}.` : ''}`);
  } catch { show('result', 'The browser did not allow filling on this page.'); }
});
