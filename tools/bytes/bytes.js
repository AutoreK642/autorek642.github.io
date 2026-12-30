(() => {
'use strict';
const {$, $$, fmt} = KIT, ORDER = [['ABCD', [0, 1, 2, 3], 'nothing swapped'], ['CDAB', [2, 3, 0, 1], 'registers swapped'], ['BADC', [1, 0, 3, 2], 'bytes swapped'], ['DCBA', [3, 2, 1, 0], 'both swapped']], hex = (v, n = 4) => v.toString(16).toUpperCase().padStart(n, '0'); let base = 16;
/** text -> two registers. Takes 0000 4291, 0x4291,0x0000, 42 91 00 00, 42910000 and decimal pairs */
function parse(t, b) {
  let p = t.trim().split(/[\s,;|/]+/).filter(Boolean); if (!p.length) return 'Type two registers.'; const h = p.map(x => x.replace(/^0x|h$/gi, ''));
  if (b === 16) { if (h.some(x => !/^[0-9a-f]+$/i.test(x))) return 'Only 0 to 9 and A to F.'; if (h.length === 1 && h[0].length === 8) return [parseInt(h[0].slice(0, 4), 16), parseInt(h[0].slice(4), 16)]; if (h.length === 4 && h.every(x => x.length <= 2)) { const q = h.map(x => parseInt(x, 16)); return [q[0] * 256 + q[1], q[2] * 256 + q[3]] } if (h.length !== 2 || h.some(x => x.length > 4)) return 'Two registers with up to four digits each, please.'; return h.map(x => parseInt(x, 16)) }
  if (p.length !== 2 || p.some(x => !/^-?\d+$/.test(x))) return 'Two whole numbers, please.'; p = p.map(Number); if (p.some(x => x < -32768 || x > 65535)) return 'A register goes from 0 to 65,535.'; return p.map(x => x & 0xffff);
}
const dv = new DataView(new ArrayBuffer(4)), read = B => { B.forEach((b, i) => dv.setUint8(i, b)); return {f: dv.getFloat32(0), i: dv.getInt32(0), u: dv.getUint32(0)} }, sane = f => f === 0 || Number.isFinite(f) && Math.abs(f) >= 1e-4 && Math.abs(f) < 1e8;
const show = f => Number.isNaN(f) ? 'not a number' : !Number.isFinite(f) ? (f > 0 ? 'infinite' : '-infinite') : f === 0 ? '0' : Math.abs(f) >= 1e8 || Math.abs(f) < 1e-4 ? f.toExponential(4) : String(+f.toPrecision(7));
function decode(regs, want) {
  const B = [regs[0] >> 8, regs[0] & 255, regs[1] >> 8, regs[1] & 255], R = ORDER.map(([n, o, w]) => ({n, w, ...read(o.map(i => B[i]))})); let best = null;
  if (want !== null) { const near = v => Number.isFinite(v) ? Math.abs(v - want) / Math.max(1e-6, Math.abs(want)) : Infinity, L = R.flatMap(r => ['f', 'i', 'u'].map(k => ({r, k, e: near(r[k])}))).sort((a, b) => a.e - b.e); if (L[0].e < .5) best = L[0] }
  else { const L = R.filter(r => r.f && sane(r.f)); if (L.length === 1) best = {r: L[0], k: 'f'} } return {B, R, best};
}
function work() {
  $$('[data-b]').forEach(b => b.setAttribute('aria-checked', +b.dataset.b === base)); const p = parse($('#reg').value, base), w = $('#want').value.trim().replace(',', '.'), want = w === '' || isNaN(w) ? null : +w; if (typeof p === 'string') { $('#said').textContent = p; $('#out').innerHTML = ''; $('.bytes').innerHTML = ''; return }
  const {B, R, best} = decode(p, want); $('.bytes').innerHTML = B.map((b, i) => `<b>${hex(b, 2)}<small>${'ABCD'[i]}</small></b>`).join('');
  $('#out').innerHTML = R.map(r => { const hit = best && best.r === r, c = (k, t, dim) => `<td class="${hit && best.k === k ? 'hit' : dim ? 'dimmed' : ''}">${t}</td>`; return `<tr class="${hit ? 'hit' : ''}"><td class="mono">${r.n}</td>${c('f', show(r.f), !sane(r.f))}${c('i', fmt(r.i))}${c('u', r.u === r.i ? '' : fmt(r.u))}<td class="dimmed">${r.w}</td></tr>` }).join('');
  $('#said').textContent = best ? want !== null ? `${best.r.n} comes closest: ${best.k === 'f' ? show(best.r.f) : fmt(best.r[best.k])}.` : `Only ${best.r.n} gives an ordinary number: ${show(best.r.f)}.` : want !== null ? 'None of them comes near that value. Is it scaled, or are these other registers?' : 'More than one makes sense. Type what you expect.'; if (!B.some(Boolean)) $('#said').textContent = 'All zero. Every order reads 0.';
}
function back() {
  const v = Number($('#val').value.trim().replace(',', '.')), i = $('#kind').value === 'i'; if ($('#val').value.trim() === '' || isNaN(v) || i && (v < -2147483648 || v > 4294967295 || v % 1)) { $('#back').innerHTML = `<tr><td colspan="4" class="dimmed">${i ? 'A whole number up to 4,294,967,295, please.' : 'A number, please.'}</td></tr>`; return }
  if (i) dv.setUint32(0, v >>> 0); else dv.setFloat32(0, v); const B = [0, 1, 2, 3].map(k => dv.getUint8(k)); $('#back').innerHTML = ORDER.map(([n, o]) => { const q = o.map(k => B[k]), a = q[0] * 256 + q[1], b = q[2] * 256 + q[3]; return `<tr><td class="mono">${n}</td><td class="mono">${hex(a)}</td><td class="mono">${hex(b)}</td><td>${a}, ${b}</td></tr>` }).join('');
}
$$('[data-b]').forEach(b => b.onclick = () => { base = +b.dataset.b; work() }); $('#reg').addEventListener('input', () => { const t = $('#reg').value; if (/[a-f]|0x/i.test(t)) base = 16; else if (/(^|[\s,;])\d{5}([\s,;]|$)|-/.test(t)) base = 10; work() }); $('#want').addEventListener('input', work); $('#val').addEventListener('input', back); $('#kind').addEventListener('change', back); work(); back(); window.BYTES = {parse, decode};
})();
