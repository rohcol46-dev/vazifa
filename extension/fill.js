// Fills empty fields only. Never clicks, submits, ticks a declaration or uploads.
(() => {
  const F = globalThis.VazifaFields, text = F.labelText;
  function labelOf(el) {
    const own = el.labels?.length ? text(el.labels[0]) : '';
    const by = (el.getAttribute('aria-labelledby') || '').split(' ').map(i => text(document.getElementById(i))).join(' ').trim();
    if (own || by || el.getAttribute('aria-label')) return own || by || el.getAttribute('aria-label');
    const cell = el.closest('td')?.previousElementSibling, box = el.closest('.form-group, .field, .mb-3, .row > div'), near = box?.querySelector('label');
    return (near && !near.control ? text(near) : text(cell)).slice(0, 120);
  }
  const describe = (el, label = labelOf(el)) => ({ label, name: el.name || '', id: el.id || '', placeholder: el.placeholder || '', type: (el.type || '').toLowerCase() });
  const mark = el => { el.style.outline = '3px solid #2440b5'; el.style.outlineOffset = '2px'; };
  const fire = el => ['input', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));

  globalThis.VazifaFill = profile => {
    const filled = [], unsure = [], groups = new Map();
    for (const el of document.querySelectorAll('input, select, textarea')) {
      if (el.disabled || el.readOnly || !el.getClientRects().length) continue;
      if (el.type === 'radio') { if (el.name) groups.set(el.name, [...(groups.get(el.name) || []), el]); continue; }
      const d = describe(el), key = F.classify(d); if (!key) continue;
      const value = F.valueFor(key, profile, d); if (value === null) { unsure.push(d.label || d.name); continue; }
      if (el.tagName === 'SELECT') {
        if (el.selectedIndex > 0) continue;
        const i = F.pickOption([...el.options].map(o => o.text), value); if (i < 0) { unsure.push(d.label || d.name); continue; }
        el.selectedIndex = i;
      } else {
        if (el.value.trim()) continue;
        if (el.maxLength > 0 && value.length > el.maxLength) { unsure.push(d.label || d.name); continue; }
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
      }
      fire(el); mark(el); filled.push(key);
    }
    for (const radios of groups.values()) {
      if (radios.some(r => r.checked)) continue;
      const d = { ...describe(radios[0], text(radios[0].closest('fieldset')?.querySelector('legend')) || radios[0].name), type: 'radio' }, key = F.classify(d);
      const value = key && F.valueFor(key, profile, d); if (!value) continue;
      const i = F.pickOption(radios.map(labelOf), value); if (i < 0) { unsure.push(d.label); continue; }
      radios[i].checked = true; fire(radios[i]); mark(radios[i]); filled.push(key);
    }
    return { filled, unsure };
  };
})();
