// qr.js — مولّد QR حقيقي داخل المتصفح (Byte mode, ECC مستوى M, إصدارات 1–10)
// بلا أي API خارجي. يُرجع SVG جاهزاً للعرض والمسح.
// نسخة الموقع: 20270101-phase1
const EXP = new Array(512), LOG = new Array(256);
{ let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const gmul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
function rsGen(n) { let p = [1]; for (let i = 0; i < n; i++) { const q = new Array(p.length + 1).fill(0); for (let j = 0; j < p.length; j++) { q[j] ^= gmul(p[j], EXP[i]); q[j + 1] ^= p[j]; } p = q; } return p; }
function rsEc(data, n) { const g = rsGen(n), res = new Array(n).fill(0); for (const b of data) { const f = b ^ res.shift(); res.push(0); if (f) for (let i = 0; i < n; i++) res[i] ^= gmul(g[n - 1 - i], f); } return res; }
// [ecPerBlock, [[blocks, dataCwPerBlock], ...]] لمستوى M
const BLOCKS = {
  1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]], 4: [18, [[2, 32]]],
  5: [24, [[2, 43]]], 6: [16, [[4, 27]]], 7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]],
  9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]]
};
const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
const REMAINDER = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };

function dataCodewords(bytes, version) {
  const totalData = BLOCKS[version][1].reduce((s, [n, d]) => s + n * d, 0);
  const bits = [];
  const push = (v, len) => { for (let i = len - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  push(0b0100, 4);                       // Byte mode
  push(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const cap = totalData * 8;
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; out.length < totalData; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}
function interleave(data, version) {
  const [ecLen, groups] = BLOCKS[version];
  const blocks = []; let off = 0;
  for (const [n, d] of groups) for (let i = 0; i < n; i++) { const blk = data.slice(off, off + d); off += d; blocks.push({ data: blk, ec: rsEc(blk, ecLen) }); }
  const out = [];
  const maxD = Math.max(...blocks.map(b => b.data.length));
  for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.data.length) out.push(b.data[i]);
  for (let i = 0; i < ecLen; i++) for (const b of blocks) out.push(b.ec[i]);
  return out;
}
const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => (r * c) % 2 + (r * c) % 3 === 0, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0,
  (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0
];
function formatBits(mask) { // ECC M = 00
  const data = mask; let d = data << 10;
  for (let i = 14; i >= 10; i--) if (d & (1 << i)) d ^= 0x537 << (i - 10);
  return ((data << 10) | d) ^ 0x5412;
}
function versionBits(v) {
  let d = v << 12;
  for (let i = 17; i >= 12; i--) if (d & (1 << i)) d ^= 0x1f25 << (i - 12);
  return (v << 12) | d;
}
function buildMatrix(version, codewords, mask) {
  const size = version * 4 + 17;
  const m = Array.from({ length: size }, () => new Array(size).fill(null));
  const set = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) m[r][c] = v; };
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const dark = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
        (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      set(r0 + r, c0 + c, dark ? 1 : 0);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0 ? 1 : 0); set(i, 6, i % 2 === 0 ? 1 : 0); }
  const centers = ALIGN[version];
  for (const r of centers) for (const c of centers) {
    if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++)
      set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
  }
  set(size - 8, 8, 1); // dark module
  // حجز مناطق معلومات الصيغة والإصدار
  for (let i = 0; i < 9; i++) { if (m[8][i] === null) m[8][i] = 0; if (m[i][8] === null) m[i][8] = 0; }
  for (let i = 0; i < 8; i++) { m[8][size - 1 - i] = 0; m[size - 1 - i][8] = 0; }
  if (version >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { m[i][size - 11 + j] = 0; m[size - 11 + j][i] = 0; }
  // وضع البيانات متعرجاً من أسفل اليمين
  const bits = [];
  for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
  for (let i = 0; i < REMAINDER[version]; i++) bits.push(0);
  let bi = 0, upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col = 5;
    for (let k = 0; k < size; k++) {
      const r = upward ? size - 1 - k : k;
      for (const c of [col, col - 1]) {
        if (m[r][c] === null) {
          let v = bi < bits.length ? bits[bi++] : 0;
          if (MASKS[mask](r, c)) v ^= 1;
          m[r][c] = v;
        }
      }
    }
    upward = !upward;
  }
  // معلومات الصيغة
  const fb = formatBits(mask);
  const fbit = i => (fb >>> i) & 1;
  for (let i = 0; i <= 5; i++) m[8][i] = fbit(i);
  m[8][7] = fbit(6); m[8][8] = fbit(7); m[7][8] = fbit(8);
  for (let i = 9; i < 15; i++) m[14 - i][8] = fbit(i);
  for (let i = 0; i < 8; i++) m[size - 1 - i][8] = fbit(i);
  for (let i = 8; i < 15; i++) m[8][size - 15 + i] = fbit(i);
  m[size - 8][8] = 1;
  if (version >= 7) {
    const vb = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const v = (vb >>> i) & 1;
      m[Math.floor(i / 3)][size - 11 + (i % 3)] = v;
      m[size - 11 + (i % 3)][Math.floor(i / 3)] = v;
    }
  }
  return m;
}
function penalty(m) {
  const size = m.length; let score = 0;
  const lines = [];
  for (let r = 0; r < size; r++) lines.push(m[r]);
  for (let c = 0; c < size; c++) lines.push(m.map(row => row[c]));
  for (const line of lines) { // قاعدة 1: تتابعات
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && line[i] === line[i - 1]) run++;
      else { if (run >= 5) score += 3 + (run - 5); run = 1; }
    }
    const s = line.join(''); // قاعدة 3: نمط يشبه العين
    for (let i = 0; i + 11 <= size; i++) {
      const w = s.slice(i, i + 11);
      if (w === '10111010000' || w === '00001011101') score += 40;
    }
  }
  for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) // قاعدة 2
    if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) score += 3;
  const dark = m.flat().reduce((a, b) => a + b, 0); // قاعدة 4
  const pct = dark * 100 / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(String(text))];
  for (let v = 1; v <= 10; v++) {
    const totalData = BLOCKS[v][1].reduce((s, [n, d]) => s + n * d, 0);
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    if (headerBits + bytes.length * 8 > totalData * 8) continue;
    const cw = interleave(dataCodewords(bytes, v), v);
    let best = null, bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const m = buildMatrix(v, cw, mask), s = penalty(m);
      if (s < bestScore) { bestScore = s; best = m; }
    }
    return best;
  }
  return null;
}
export function qrSvg(text, px = 220) {
  const m = qrMatrix(text);
  if (!m) return '';
  const n = m.length, quiet = 4, total = n + quiet * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (m[r][c]) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${total} ${total}" role="img" aria-label="رمز QR"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#111827"/></svg>`;
}
export default qrSvg;
