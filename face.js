/* Faceplates: every instrument opens in place, with its limits, its last three minutes and its wiring, as on the real system */
(() => {
'use strict';
const {$, $$, page, TAGS, ILK, past, calm, clamp, fmt, name, set, on, X, T, loop, mode, turn, val, opened, output, alarmOf, SHAPE} = SITE;
const card = document.createElement('div'); card.className = 'face'; card.hidden = true; card.setAttribute('role', 'dialog'); card.tabIndex = -1; page.append(card);
let now = null, from = null, ups = [], y0 = 0;
const shape = (p, on) => `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SHAPE[p][0]}" ${on ? `fill="var(--p${p})"` : 'fill="none" stroke="#7c7c80" stroke-width="2"'}/></svg>`;
const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, live = (k, c) => `<div><dt>${k}</dt><dd class="${c}"></dd></div>`, wired = a => a.io ? row('Wired to', `${a.io[0]}<i>${a.io[1]}</i>`) : '', FAIL = {FC: 'Closed', FO: 'Open', FL: 'In last position'};
const put = (c, f) => ups.push(() => { const e = $(c, card); e && set(e, 'text', f()) });
const big = (f, u = '') => { put('.big b', f); return `<p class="big"><b></b>${u ? ` ${u}` : ''}</p>` };
/* line of the last three minutes, with the limits that are near */
function trend(f, lines = [], dec = 0, least = 1) {
  ups.push(() => {
    const V = past.map(f); V.push(f(null)); let a = Math.min(...V), b = Math.max(...V); if (b - a < least) { const m = (a + b) / 2; a = m - least / 2; b = m + least / 2 } const pad = (b - a) * .14, lo = a - pad, hi = b + pad, y = v => (60 - (v - lo) / (hi - lo) * 60).toFixed(1), x = i => (i / (V.length - 1) * 280).toFixed(1);
    $('.trd .ln1', card).setAttribute('d', V.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('')); $('.trd .ln2', card).setAttribute('d', lines.filter(v => v != null && v > lo && v < hi).map(v => `M0 ${y(v)}H280`).join('')); $('.trd circle', card).setAttribute('cy', y(V[V.length - 1])); set($('.trd small b', card), 'text', `${fmt(a, dec)} to ${fmt(b, dec)}`);
  });
  return '<div class="trd"><svg viewBox="0 0 280 60" preserveAspectRatio="none" aria-hidden="true"><path class="ln2"/><path class="ln1"/><circle cx="280" r="0"/></svg><small><span>Last 3 minutes</span><b></b></small></div>';
}
/* the four limits with the shape of their priority. The one that is reached gets its color */
function limits(t, a) {
  const L = ['LL', 'L', 'H', 'HH'].filter(k => a[k] != null && a.al && a.al[k]); if (!L.length) return ''; ups.push(() => { const n = alarmOf(name(t)), is = n && n.on ? n.is : ''; L.forEach((k, i) => { const e = $$('.lim span', card)[i]; if (e.$is === (is === k)) return; e.$is = is === k; e.classList.toggle('hit1', is === k); e.firstElementChild.outerHTML = shape(a.al[k][0], is === k) }) });
  return `<p class="lim">${L.map(k => `<span>${shape(a.al[k][0])}<b>${fmt(a[k])}</b>${k}</span>`).join('')}</p>`;
}
const range = a => { const at = v => clamp((v - a.lo) / (a.hi - a.lo)) * 280, L = at(a.L ?? a.lo), H = at(a.H ?? a.hi); return `<svg class="rng" viewBox="-6 0 292 18" aria-hidden="true"><rect width="280" height="5" rx="1.5" fill="var(--mx-range)"/><rect x="${L}" width="${H - L}" height="5" fill="var(--mx-range-ok)"/><path class="ptr" d="M-6 16H6L0 6Z" fill="#f5f5f7"/></svg>` };
/* what the alarm list of the project tells the operator to do */
const response = (t, a) => { ups.push(() => { const n = alarmOf(t), e = $('.todo', card), k = n && n.on ? n.is || 'SHUTDOWN' : ''; if (e.$k === k) return; e.$k = k; const q = k && a.al && a.al[k]; e.hidden = !q; e.innerHTML = q ? `<b>${n.text}</b>${q[2]}.` : '' }); return '<p class="todo" hidden></p>' };
const held = a => { if (!a.ilk) return ''; ups.push(() => { const u = X.trip === 1 ? 'UA_9101' : X.trip === 2 ? 'UA_9107' : '', e = $('.held', card), k = u && a.ilk.includes(u) ? u : ''; if (e.$k === k) return; e.$k = k; e.innerHTML = k ? `<i class="pad"></i>${name(k)}, ${ILK[k][3]}` : `${a.ilk.length}, all healthy` }); return '<div><dt>Interlocks</dt><dd class="held"></dd></div>' };

const VIEW = {
  Analog(t, a) {
    const ma = t => 4 + 16 * (val(t) - a.lo) / (a.hi - a.lo); put('.ma', () => `${ma(t).toFixed(2)} mA`); ups.push(() => $('.ptr', card).setAttribute('transform', `translate(${(clamp((val(t) - a.lo) / (a.hi - a.lo)) * 280).toFixed(1)} 0)`));
    return big(() => fmt(val(t), a.dec), a.eu) + range(a) + limits(t, a) + trend(e => e ? val(t, e.t, e) : val(t), [a.LL, a.L, a.H, a.HH], a.dec, (a.hi - a.lo) * .012) + response(name(t), a) + `<dl>${live('Current', 'ma')}${row('Range', `${fmt(a.lo)} to ${fmt(a.hi)} ${a.eu}`)}${wired(a)}</dl>`;
  },
  Loop(t, a) {
    const p = TAGS[a.pv], mine = t === 'LIC_1020', sp = () => mine ? loop.sp : a.sp, pc = v => clamp((v - p.lo) / (p.hi - p.lo)) * 100, bars = [['PV', () => val(a.pv), p.eu, p.dec, pc], ['SP', sp, p.eu, p.dec, pc], ['OP', () => output(t), '%', 1, v => v]];
    bars.forEach(([n, f, , d, q]) => ups.push(() => { const e = $(`.b-${n}`, card), v = f(); set($('b', e), 'text', fmt(v, d)); $('i', e).style.transform = `scaleY(${(q(v) / 100).toFixed(4)})` }));
    ups.push(() => { const auto = !mine || loop.auto; $$('.seg button', card).forEach((b, i) => b.setAttribute('aria-pressed', auto === !i)); if (mine) { set($('.step span', card), 'text', auto ? 'Setpoint' : 'Output'); set($('.step b', card), 'text', auto ? `${fmt(loop.sp, 1)} %` : `${fmt(loop.op)} %`) } });
    return `<div class="bars">${bars.map(([n, , u]) => `<div class="b-${n}"><s><i></i></s><small>${n}</small><b></b><small>${u}</small></div>`).join('')}</div><div class="seg" role="group" aria-label="Mode"><button type="button" data-m="1"${mine ? '' : ' disabled'}>Auto</button><button type="button" data-m="0"${mine ? '' : ' disabled'}>Manual</button></div>`
      + (mine ? '<div class="step"><span></span><button type="button" data-d="-1" aria-label="Lower">&minus;</button><b></b><button type="button" data-d="1" aria-label="Raise">+</button></div>' : '<p class="hint1">Only LIC-1020 is yours to operate.</p>')
      + trend(e => a.pv === 'LIT_1020' ? e ? e.pv : loop.pv : e ? val(a.pv, e.t, e) : val(a.pv), [a.sp], p.dec, (p.hi - p.lo) * .02) + response(name(a.pv), p) + `<dl>${row('Valve', `${name(a.cv)}, ${a.size} in, fails ${a.fail === 'FC' ? 'closed' : 'open'}`)}${row('Tuning', `Gain ${a.gain}, reset ${a.ti} min`)}</dl>`;
  },
  Valve(t, a) {
    const o = () => opened(t); ups.push(() => { $('.pos i', card).style.transform = `scaleX(${o().toFixed(3)})`; $$('.zs span', card).forEach((e, i) => e.classList.toggle('on', i ? o() <= 0 : o() >= 1)) });
    return big(() => o() >= 1 ? 'Open' : o() <= 0 ? 'Closed' : `${fmt(o() * 100)} %`) + '<div class="pos"><i></i></div><p class="zs"><span>ZSO</span><span>ZSC</span></p>' + `<dl>${held(a)}${row('Fails', FAIL[a.fail])}${row('Full stroke', `${a.sec} s`)}${row('Type', `${a.size} in ${a.kind}, ${a.act}`)}${wired(a)}</dl>`;
  },
  Control(t, a) { const k = Object.keys(TAGS).find(q => TAGS[q].cv === t); ups.push(() => $('.pos i', card).style.transform = `scaleX(${(output(k) / 100).toFixed(3)})`); return big(() => fmt(output(k)), '%') + '<div class="pos"><i></i></div>' + `<dl>${row('Output of', name(k))}${row('Fails', FAIL[a.fail])}${row('Size', `${a.size} in`)}${wired(a)}</dl>` },
  State(t, a) { return big(() => a.txt.charAt(0) + a.txt.slice(1).toLowerCase()) + `<dl>${row('Other state', a.other.charAt(0) + a.other.slice(1).toLowerCase())}${wired(a)}</dl>` },
  Gas(t, a) { const lel = t === 'AIT_9001'; return big(() => '0', lel ? '%LEL' : 'ppm') + `<p class="lim"><span>${shape(2)}<b>${lel ? 20 : 10}</b>H</span><span>${shape(1)}<b>${lel ? 40 : 20}</b>HH</span></p><dl>${row('Votes for', `${lel ? 'UA-9103' : 'UA-9104'}, two needed`)}${wired(a)}</dl>` },
  Meter(t, a) {
    const f = $('[data-tag=FQI_1000]'), rate = () => $('.r', f).textContent; put('.today', () => `${$('.d', f).textContent} MSCF`);
    return big(rate, 'MSCFD') + trend(e => (e ? 105000 * e.inflow : +rate().replace(/,/g, '')), [], 0, 9000) + `<dl>${live('Today', 'today')}${row('Yesterday', '104,446 MSCF')}${row('Contract day', '09:00 to 09:00')}${row('Orifice', `${a.bore} in, run ${a.pipe} in`)}</dl>`;
  },
  Chromatograph() { const G = [['Methane', 79.16], ['Ethane', 7.2], ['Propane', 5.2], ['Butanes', 2.4], ['Pentanes', .75], ['Hexanes and heavier', .4], ['Nitrogen', 1.63], ['Carbon dioxide', 3.26]]; return big(() => $('[data-tag=GC_1045] .v').textContent, 'BTU/scf') + `<dl class="gas">${G.map(([n, v]) => `<div style="--w:${v / 79.16}">` + `<dt>${n}</dt><dd>${v.toFixed(2)}</dd></div>`).join('')}${row('Total', '100.00 mol%')}</dl>` },
  Compressor(t, a) { const i = +t[4] - 1; return big(() => fmt(X.comp[i]), 'rpm') + trend(e => (e ? e.comp : X.comp)[i], [], 0, 120) + response(name(t), a) + `<dl>${held(a)}${row('Driver', a.drive)}${row('Power', `${fmt(a.hp)} hp`)}${row('Type', a.frame.replace('4-throw reciprocating, ', '4-throw, '))}</dl>` }
};
const kind = t => t === 'GC_1045' ? 'Chromatograph' : t === 'FQI_1000' ? 'Meter' : /^AIT_90/.test(t) ? 'Gas' : /^C_/.test(t) ? 'Compressor' : TAGS[t].pv ? 'Loop' : TAGS[t].sec ? 'Valve' : TAGS[t].txt ? 'State' : TAGS[t].eu ? 'Analog' : 'Control';

const up = () => { if (now) for (const f of ups) f() };
function show(tag, el) {
  if (now) { const same = from === el; hide(true); if (same) return } now = tag; from = el; ups = []; const a = TAGS[tag] || {d: 'Inlet gas chromatograph'}, k = kind(tag), body = VIEW[k](tag, a);
  card.innerHTML = `<header><div><b id="face-t">${name(tag)}</b><span>${a.d}</span></div><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2L12 12M12 2L2 12"/></svg></button></header>${body}`; card.setAttribute('aria-labelledby', 'face-t'); card.hidden = false; el.classList.add('sel'); up(); y0 = scrollY;
  const r = el.getBoundingClientRect(), sheet = innerWidth < 700, w = card.offsetWidth, h = card.offsetHeight; let x = 0, y = 0;
  if (sheet) { x = (innerWidth - w) / 2; y = innerHeight - h - 12 } else { x = r.right + 16; if (x + w > innerWidth - 16) x = r.left - w - 16; if (x < 16) x = clamp(r.left + r.width / 2 - w / 2, 16, innerWidth - w - 16); y = clamp(r.top + r.height / 2 - h * .4, page.classList.contains('ringing') ? 108 : 60, innerHeight - h - 14) }
  card.style.left = `${x}px`; card.style.top = `${Math.max(y, 56)}px`; page.classList.toggle('sheeted', sheet);
  if (!calm) { const q = move(r); card.animate([q, {transform: 'none', opacity: 1, borderRadius: '22px'}], {duration: 520, easing: 'cubic-bezier(.22, 1.18, .36, 1)'}); [...card.children].forEach((e, i) => e.animate([{opacity: 0, filter: 'blur(6px)', transform: 'translateY(8px)'}, {opacity: 1, filter: 'none', transform: 'none'}], {duration: 420, delay: 90 + i * 34, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards'})) }
  card.focus({preventScroll: true});
}
const move = r => { const c = {x: parseFloat(card.style.left), y: parseFloat(card.style.top), w: card.offsetWidth, h: card.offsetHeight}; return {transform: `translate(${r.left - c.x}px, ${r.top - c.y}px) scale(${r.width / c.w}, ${r.height / c.h})`, opacity: .15, borderRadius: '40px'} };
function hide(fast) {
  if (!now) return; const el = from; now = from = null; el.classList.remove('sel'); page.classList.remove('sheeted'); const end = () => { if (!now) card.hidden = true };
  if (calm || fast) return end(); [...card.children].forEach(e => e.animate([{opacity: 1}, {opacity: 0}], {duration: 110, fill: 'forwards'})); const a = card.animate([{transform: 'none', opacity: 1}, {...move(el.getBoundingClientRect()), opacity: 0}], {duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards'}); a.onfinish = () => { end(); a.cancel() };
}
card.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'x') return hide(); if (b.dataset.m) mode(b.dataset.m === '1'); if (b.dataset.d) turn(+b.dataset.d); up() };
document.addEventListener('click', e => { if (card.contains(e.target) || !e.target.isConnected) return; const g = e.target.closest?.('[data-tag]'); if (g && +getComputedStyle(g).opacity > .5) show(g.dataset.tag, g); else hide() });
addEventListener('keydown', e => { if (e.key === 'Escape') hide() }); addEventListener('scroll', () => { if (now && Math.abs(scrollY - y0) > 40) hide() }, {passive: true}); addEventListener('resize', () => hide(true)); on('alarm', up); on('loop', up);
SITE.face = {up, show, hide};
})();
