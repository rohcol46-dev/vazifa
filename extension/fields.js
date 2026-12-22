// Decides what a form field is asking for. Runs inside web pages, so it is a plain script, not a module.
(() => {
  const words = d => {
    const human = [d.label, d.placeholder].filter(Boolean).join(' ');
    const t = human.trim() || [d.name, d.id].filter(Boolean).join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.]+/g, ' ').replace(/\b(txt|ddl|input|field|frm)\b/gi, ' ');
    return t.toLowerCase().replace(/[’']/g, "'").replace(/\(?\bas (per|in|on)\b[^)]*\)?/g, ' ').replace(/[*:]/g, ' ').replace(/\s+/g, ' ').trim();
  };
  const SECRET = /pass ?word|\bpin\b(?! ?code)|\botp\b|one.?time|captcha|security (code|question)|a+dha+r|\buid(ai)?\b|\bvid\b|\bpan\b|passport|bank|account|a\/c|ifsc|\bupi\b|\bcvv\b|card (no|num)|declar|agree|consent|terms|signature/;
  const isBlocked = d => ['password', 'hidden', 'file', 'submit', 'button', 'reset', 'image', 'checkbox'].includes(d.type) || SECRET.test(words(d));

  const PCT = /%|percent/;
  const RULES = [
    ['fatherName', t => /father/.test(t) && /name/.test(t)], ['motherName', t => /mother/.test(t) && /name/.test(t)],
    ['income', t => /income/.test(t) && !/certificate|source|proof|number|\bno\b|date/.test(t)],
    [null, t => /father|mother|guardian|parent|spouse|sibling|emergency|refer/.test(t)],
    ['email', t => /e-? ?mail/.test(t)], ['dob', t => /date of birth|birth ?date|\bdob\b/.test(t)],
    ['phone', t => /mobile|phone|contact (no|num)|whats ?app/.test(t)],
    ['marks10', t => PCT.test(t) && /\b(class|std)?\.? ?(10|10th|x|xth|ssc|sslc|matric)\b/.test(t) && !/12|xii/.test(t)],
    ['marks12', t => PCT.test(t) && /\b(12|12th|xii|hsc|intermediate|puc)\b/.test(t) && !/\b10/.test(t)],
    ['pincode', t => /pin ?code|postal code|\bzip\b/.test(t)], ['gender', t => /\bgender\b|\bsex\b/.test(t)],
    ['category', t => /\bcaste\b|social category|^category|reservation category/.test(t) && !/certificate|sub/.test(t)],
    ['institute', t => /name/.test(t) && /institut|college|university|school/.test(t)],
    ['courseName', t => /^(name of )?(the )?(course|degree|programme|program)( name)?$/.test(t)],
    ['address', t => /address/.test(t) && !/ip |web/.test(t)], ['district', t => /\bdistrict\b/.test(t) && !/code/.test(t)],
    ['state', t => /^(home |domicile |permanent )?state( of (domicile|residence)| ?\/ ?ut| name)?$/.test(t)],
    ['name', t => /^(full |student'?s? |applicant'?s? |candidate'?s? )*name( of (the )?(applicant|student|candidate))?$/.test(t.replace(/\(.*?\)/g, '').trim())],
  ];
  const classify = d => { if (isBlocked(d)) return null; const t = words(d); return t ? (RULES.find(([, ok]) => ok(t)) || [null])[0] : null; };

  // A label's own words. Skips controls nested inside it, or a dropdown's options would count as the label.
  const labelText = n => { const walk = x => !x ? '' : x.nodeType === 3 ? x.textContent : ['SELECT', 'TEXTAREA', 'BUTTON', 'SCRIPT', 'STYLE'].includes(x.tagName) ? ' ' : [...(x.childNodes || [])].map(walk).join(''); return walk(n).replace(/\s+/g, ' ').trim(); };

  const tokens = t => String(t).toLowerCase().replace(/&/g, ' and ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  function pickOption(options, value) {
    const want = tokens(value).join(' '), exact = options.findIndex(o => tokens(o).join(' ') === want);
    if (exact >= 0) return exact;
    const hits = options.flatMap((o, i) => { const have = tokens(o); return tokens(value).every(v => have.includes(v)) ? [i] : []; });
    return hits.length === 1 ? hits[0] : -1;
  }
  function valueFor(key, p, d) {
    const v = p[key]; if (v === null || v === undefined || v === '') return null;
    if (key !== 'dob' || d.type === 'date') return String(v);
    const [y, m, day] = v.split('-'), hint = `${d.label} ${d.placeholder}`.toLowerCase();
    if (/yyyy.mm/.test(hint)) return v;
    return (/mm.dd/.test(hint) ? [m, day, y] : [day, m, y]).join(/dd-|mm-/.test(hint) ? '-' : '/');
  }
  globalThis.VazifaFields = { classify, isBlocked, pickOption, valueFor, labelText };
})();
