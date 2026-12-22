// Makes a QR code on this device, so no address is ever sent to a QR website. Bytes only, up to 213 of them, with the middle level of repair.
const BLOCKS = [, [10, 16], [16, 28], [26, 44], [18, 32, 32], [24, 43, 43], [16, 27, 27, 27, 27], [18, 31, 31, 31, 31], [22, 38, 38, 39, 39], [22, 36, 36, 36, 37, 37], [26, 43, 43, 43, 43, 44]];
const ALIGN = [, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const times = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function repair(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) g = [...g, 0].map((c, j) => c ^ times(g[j - 1] ?? 0, EXP[i]));
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= times(c, f); }); } return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
const check = (v, poly, len) => { let x = v << len; const top = 31 - Math.clz32(poly); for (let b = 31 - Math.clz32(x || 1); b >= top; b--) if (x >> b & 1) x ^= poly << b - top; return v << len | x; };

// How hard the pattern would be to scan. Lower is better.
function effort(m) {
  const n = m.length, turned = m.map((_, i) => m.map(r => r[i])); let p = 0;
  for (const g of [m, turned]) for (const row of g) { const s = row.join(''); for (const run of s.match(/0{5,}|1{5,}/g) || []) p += run.length - 2; for (const w of ['10111010000', '00001011101']) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) p += 40; }
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
  return p + Math.floor(Math.abs(m.flat().reduce((a, b) => a + b, 0) * 20 / (n * n) - 10)) * 10;
}
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], room = i => BLOCKS[i].slice(1).reduce((a, b) => a + b, 0), wide = i => i > 9 ? 16 : 8, v = BLOCKS.findIndex((b, i) => b && room(i) * 8 >= 4 + wide(i) + bytes.length * 8); if (v < 0) throw new Error('Too long for a QR code');
  const [ec, ...sizes] = BLOCKS[v], n = 17 + v * 4, bits = [], push = (x, len) => { for (let i = len - 1; i >= 0; i--) bits.push(x >> i & 1); };
  push(4, 4); push(bytes.length, wide(v)); bytes.forEach(b => push(b, 8)); for (let i = 0; i < 4 && bits.length < room(v) * 8; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; words.length < room(v); i++) words.push(i % 2 ? 17 : 236);
  let at = 0; const data = sizes.map(s => words.slice(at, at += s)), fix = data.map(d => repair(d, ec)), all = []; for (let i = 0; i < Math.max(...sizes); i++) for (const d of data) if (i < d.length) all.push(d[i]); for (let i = 0; i < ec; i++) for (const f of fix) all.push(f[i]);

  const m = Array.from({ length: n }, () => Array(n).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = x ? 1 : 0; };
  for (const [y, x] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let r = -4; r < 5; r++) for (let c = -4; c < 5; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(y + r, x + c, d !== 2 && d !== 4); }
  for (const y of ALIGN[v]) for (const x of ALIGN[v]) if (m[y][x] === null) for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(y + r, x + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  if (v > 6) { const info = check(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { set(Math.floor(i / 3), n - 11 + i % 3, info >> i & 1); set(n - 11 + i % 3, Math.floor(i / 3), info >> i & 1); } }
  const form = mask => { const f = check(mask, 0x537, 10) ^ 0x5412, one = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]; one.forEach(([r, c], i) => { const b = f >> 14 - i & 1; set(r, c, b); if (i < 7) set(n - 1 - i, 8, b); else set(8, n - 15 + i, b); }); set(n - 8, 8, 1); };
  form(0); const free = []; let up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) for (const x of [c, c - 1]) { const r = up ? n - 1 - i : i; if (m[r][x] === null) free.push([r, x]); } up = !up; }
  let best = null; for (let k = 0; k < 8; k++) { form(k); free.forEach(([r, c], i) => { set(r, c, ((all[i >> 3] ?? 0) >> 7 - (i & 7) & 1) ^ !MASKS[k](r, c)); }); const e = effort(m); if (!best || e < best.e) best = { e, m: m.map(r => [...r]) }; }
  return best.m;
}
// With the white edge that a phone needs around it.
export function qrTree(text) { const m = qr(text), n = m.length + 8; return ['svg', { viewBox: `0 0 ${n} ${n}`, class: 'qr', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges', xmlns: 'http://www.w3.org/2000/svg' }, ['path', { d: `M0 0h${n}v${n}h${-n}Z`, fill: '#ffffff' }], ['path', { d: m.flatMap((r, y) => r.map((x, c) => x ? `M${c + 4} ${y + 4}h1v1h-1z` : '')).join(''), fill: '#000000' }]]; }
