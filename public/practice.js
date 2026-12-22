let submitted = 0; const f = document.getElementById('f'), out = document.getElementById('result');
f.addEventListener('submit', e => { e.preventDefault(); f.dataset.submitted = ++submitted; out.textContent = 'Nothing was sent. This is only for practice.'; });
document.getElementById('fill').addEventListener('click', () => {
  let p; try { p = JSON.parse(localStorage.getItem('vazifa:v1') || '{}').profile; } catch { /* storage is blocked */ }
  if (!p?.level) { out.textContent = 'Fill in your profile first.'; return; }
  const r = globalThis.VazifaFill(p);
  out.textContent = `Filled ${r.filled.length} boxes and outlined them. Check each one. ${r.unsure.length ? `Do these yourself: ${r.unsure.join(', ')}.` : ''}`;
});
