(() => {
'use strict';
const {$, $$, fmt, keep} = KIT, form = $('form'), G = GASFLOW, big = s => s[0].toUpperCase() + s.slice(1), SHOWN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 18, 17];
const KIND = {'Pipeline gas': {methane: 95.4, nitrogen: .8, 'carbon dioxide': .9, ethane: 2.3, propane: .4, isobutane: .06, 'n-butane': .08, isopentane: .02, 'n-pentane': .02, 'n-hexane': .02}, 'Rich well gas': {methane: 76.5, nitrogen: 1.4, 'carbon dioxide': 1.1, ethane: 11.2, propane: 6.1, isobutane: .8, 'n-butane': 1.7, isopentane: .4, 'n-pentane': .4, 'n-hexane': .4}, 'Pure methane': {methane: 100}};
const field = i => `<label>${big(G.names[i])}<span class="in"><input data-c="${i}" inputmode="decimal" placeholder="0"><span>%</span></span></label>`; $('#comp').innerHTML = SHOWN.map(field).join(''); $('#rare').innerHTML = G.names.map((_, i) => i).filter(i => !SHOWN.includes(i)).map(field).join('');
$('#kinds').innerHTML = Object.keys(KIND).map(k => `<button type="button" class="chip">${k}</button>`).join(''); const comp = $$('[data-c]'), mixed = c => { comp.forEach(e => e.value = c[G.names[e.dataset.c]] || ''); work() }; $$('#kinds button').forEach(b => b.onclick = () => mixed(KIND[b.textContent]));
const num = e => { const t = e.value.trim().replace(',', '.'); return t === '' ? (e.dataset.c ? 0 : NaN) : Number(t) };
function work() {
  const F = Object.fromEntries($$('[name]', form).map(e => [e.name, e.tagName === 'SELECT' ? e.value : num(e)])), x = Array(21).fill(0); comp.forEach(e => x[e.dataset.c] = num(e)); const sum = x.reduce((a, b) => a + b, 0);
  try {
    if (Object.values(F).some(v => typeof v === 'number' && isNaN(v)) || x.some(isNaN)) throw new Error('One of the fields has no number in it.'); const r = G.orifice(G.gas(x), {...F, base: {p: F.pb, t: F.tb}});
    $('#q').textContent = fmt(r.mscfd, r.mscfd < 100 ? 2 : r.mscfd < 10000 ? 1 : 0); $('#hint').textContent = [Math.abs(sum - 100) > .05 ? `The gas adds up to ${fmt(sum, 2)}%. It is scaled to 100%.` : '', ...r.hints].filter(Boolean).join(' ');
    $('#steps').innerHTML = [['Flow per hour', fmt(r.scfh, 0) + ' SCF'], ['Mass', fmt(r.lbh, 0) + ' lb/h'], ['Beta, ratio of the bores', fmt(r.beta, 5)], ['Discharge coefficient', fmt(r.Cd, 5)], ['Expansion factor', fmt(r.Y, 5)], ['Reynolds number', fmt(r.Re, 0)], ['Z at the meter', fmt(r.Zf, 5)], ['Z at contract conditions', fmt(r.Zb, 5)], ['Density at the meter', fmt(r.rho, 4) + ' lb/ft³'], ['Relative density of the gas', fmt(r.gravity, 4)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); keep.set('flow', {F, x});
  } catch (e) { $('#q').textContent = '-'; $('#steps').innerHTML = ''; $('#hint').textContent = big(e.message.replace(/\.$/, '')) + '.' }
}
const old = keep.get('flow'); if (old) { for (const k in old.F) if (form.elements[k] && old.F[k] !== null) form.elements[k].value = old.F[k]; comp.forEach(e => e.value = old.x[e.dataset.c] || ''); work() } else mixed(KIND['Pipeline gas']); form.addEventListener('input', work); form.addEventListener('submit', e => e.preventDefault());
})();
