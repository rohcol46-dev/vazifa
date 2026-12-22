// Chooses what the extension keeps from a Vazifa page: only the details that forms ask for, and the saved answers.
// An income that was only guessed on the slider stays out, so it never lands in a real form.
const TEXT = ['name', 'fatherName', 'motherName', 'phone', 'email', 'institute', 'courseName', 'address', 'district', 'pincode', 'dob', 'gender', 'category', 'state'], NUMBERS = ['income', 'marks10', 'marks12'];
export function pick(raw) {
  let s; try { s = JSON.parse(raw); } catch { return null; }
  const p = s?.profile, profile = {}; if (!p || typeof p !== 'object') return null;
  for (const k of TEXT) if (Object.hasOwn(p, k) && typeof p[k] === 'string' && p[k].trim()) profile[k] = p[k].slice(0, 300);
  for (const k of NUMBERS) if (Object.hasOwn(p, k) && Number.isFinite(p[k]) && !(k === 'income' && p.incomeGuess)) profile[k] = p[k];
  const answers = Object.values(s.saved && typeof s.saved === 'object' ? s.saved : {}).flatMap(x => Array.isArray(x?.drafts) ? x.drafts : []).filter(d => typeof d?.q === 'string' && typeof d?.text === 'string').slice(0, 50).map(d => ({ q: d.q.slice(0, 300), text: d.text.slice(0, 20000) }));
  return Object.keys(profile).length ? { profile, answers } : null;
}
