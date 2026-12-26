/* Core: one small plant runs behind the whole page, with its alarms and its log. Every drawing reads the same values. */
window.SITE = (() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], page = document.body, TAGS = PLANT.tags;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search === '?still';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, span = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const fmt = (v, d = 0) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}), name = t => t.replace('_', '-'), hms = d => d.toLocaleTimeString('en-GB');
const set = (e, k, v) => { if (e['$' + k] !== v) { e['$' + k] = v; k === 'text' ? e.textContent = v : e.setAttribute(k, v) } };
const heard = {}, on = (what, f) => (heard[what] ??= []).push(f), tell = (what, x) => (heard[what] || []).forEach(f => f(x));

/* ---------------------------------------------------------------- the process. ESD-1 isolates and blows down the plant, ESD-2 stops the compressors */
const FULL = 988, SAFE = 11, X = {trip: 0, latch: false, age: 99, in: 1, out: 1, blow: 0, relief: 0, comp: [FULL, FULL, FULL], press: 1, flow: 1, inflow: 1, flame: 0, moving: false};
const T = {now: Date.now() / 1000}, seeds = {}, seed = t => seeds[t] ??= [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
const slow = (t, s) => .6 * Math.sin(t / 410 + s) + .4 * Math.sin(t / 163 + 2.3 * s), fast = (t, s) => .55 * Math.sin(t / 11.7 + 1.7 * s) + .45 * Math.sin(t / 4.9 + 3.1 * s);
const steady = () => !X.trip && X.in === 1 && X.press === 1 && X.comp.every(c => c === FULL);
function step(dt) {
  X.age += dt; const a = X.age, sum = () => X.in + X.out + X.blow + X.relief + X.press + X.flame + X.comp[0] + X.comp[1] + X.comp[2], was = sum(), k = r => 1 - Math.exp(-dt / r);
  X.comp = X.comp.map((c, i) => X.trip ? a > .4 + i * .09 ? c < 3 ? 0 : c * (1 - k(1.5 + i * .1)) : c : X.in > .45 && a > 1.5 + i * 1.25 ? c > FULL - 3 ? FULL : c + (FULL - c) * k(.8) : c); const run = (X.comp[0] + X.comp[1] + X.comp[2]) / 3 / FULL;
  if (X.trip === 1) { X.in = Math.min(X.in, 1 - clamp((a - .35) / 9)); X.out = Math.min(X.out, 1 - clamp((a - .6) / 9)); X.blow = Math.max(X.blow, clamp((a - .5) / 4)); X.press = Math.max(.004, X.press * Math.exp(-dt * X.blow / 8)) }
  else {
    X.blow = Math.max(0, X.blow - dt / 2.4); X.in = Math.min(1, X.in + dt / 4); X.out = Math.min(1, X.out + dt / 4);
    if (X.trip) X.press += dt * .045 * (X.in - run - X.relief); else { X.press += (1 - X.press) * k(1.3 / Math.max(X.in, .05)); if (Math.abs(1 - X.press) < .004) X.press = 1 }      // nobody takes the gas away: the pressure rises until PIC-1022 opens to the flare
  }
  X.relief += (clamp((X.press * 441 - 520) / 8) - X.relief) * k(.5); if (X.relief < .003) X.relief = 0; X.flow = X.in * run; X.inflow = X.in * clamp(run + X.relief);
  X.flame += (Math.max(X.blow * X.press, X.relief * .75) - X.flame) * k(.5); if (X.flame < .004) X.flame = 0; X.moving = Math.abs(was - sum()) > 1e-6; control(dt);
}
/* LIC-1020: a level with its controller. Time runs 90 times faster in this loop, so the answer to a new setpoint is visible */
const loop = {pv: 48, sp: 48, op: 42, i: 0, auto: true, hist: [], wait: 0, lo: 38, hi: 60};
function control(dt) {
  for (let left = Math.min(dt, .2); left > 0; left -= .02) {
    const h = Math.min(left, .02); loop.t = (loop.t || 0) + h; const d = 42 * (X.in - 1) + X.in * (2.4 * Math.sin(loop.t / 6.1) + 1.5 * Math.sin(loop.t / 2.7 + 1) + (loop.auto ? 0 : 6)), e = loop.pv - loop.sp;
    if (loop.auto) { loop.i = clamp(loop.i + 8 * e * h, -60, 60); loop.op = clamp(42 + 9 * e + loop.i, 0, 100) }
    loop.pv = clamp(loop.pv + .12 * (d - loop.op + 42) * h, 4, 96); loop.wait += h; if (loop.wait >= .06) { loop.wait = 0; loop.hist.push([loop.pv, loop.sp]); if (loop.hist.length > 640) loop.hist.shift() }
  }
}
function mode(auto) { if (loop.auto === auto) return; loop.auto = auto; if (auto) loop.i = loop.op - 42 - 9 * (loop.pv - loop.sp); log(`LIC-1020 to ${auto ? 'automatic' : 'manual'}`); tell('loop') }      // back to automatic without a bump
/* the operator moves the setpoint in automatic and the valve in manual */
const sett = v => { const k = loop.auto ? 'sp' : 'op', o = Math.round(loop[k] * 2) / 2; loop[k] = loop.auto ? clamp(Math.round(v * 2) / 2, loop.lo, loop.hi) : clamp(Math.round(v), 0, 100); change(`LIC-1020 ${loop.auto ? 'setpoint' : 'output'}`, o, loop[k]); tell('loop') }, turn = d => sett(loop.auto ? loop.sp + d : loop.op + 5 * d);
/* the state of the last three minutes, for the trends of the faceplates */
const past = [], keep = () => { past.push({t: T.now, press: X.press, flow: X.flow, inflow: X.inflow, comp: X.comp, relief: X.relief, pv: loop.pv, sp: loop.sp, op: loop.op}); if (past.length > 360) past.shift() };
for (let i = 360; i--;) { control(.2); control(.2); control(.1); keep(); past[past.length - 1].t -= i * .5 }
function val(tag, t = T.now, s = null) {
  if (tag === 'LIT_1020') return s ? s.pv : loop.pv; const q = s || X, a = TAGS[tag], n = Math.max(a.noise, (a.hi - a.lo) * .0009), h = seed(tag); let v = a.norm + slow(t, h) * n * (tag[0] === 'L' ? 7 : 2.4) + fast(t, h) * n * 1.1;
  if (/^PIT/.test(tag)) v *= q.press; if (/^PDIT/.test(tag)) v *= q.flow ** 2; return clamp(v, a.lo, a.hi);
}
const MOVES = {ESDV_1001: () => X.in, BDV_1002: () => X.blow, ESDV_7001: () => X.out}, opened = t => MOVES[t] ? MOVES[t]() : TAGS[t].open ? 1 : 0;
const loopOf = cv => Object.keys(TAGS).find(k => TAGS[k].cv === cv), output = k => { if (k === 'LIC_1020') return loop.op; if (k === 'PIC_1022') return X.relief * 100; const l = TAGS[k]; return clamp(l.op + (l.op ? (val(l.pv) - l.sp) * 1.7 : 0), 0, 100) };

/* ---------------------------------------------------------------- alarms: they flash until somebody acknowledges them, and stay until the cause is gone.
   Limits and priorities come from the alarm list of the project, where the consequence decides about the priority */
const A = [], alarmOf = tag => A.find(a => a.tag === tag);
function raise(tag, p, text, first) {
  let a = alarmOf(tag); if (a && a.on && a.text === text) return; if (!a) A.push(a = {tag, p, ack: false, at: new Date()}); else if (!a.on || p < a.p) { a.ack = false; a.at = new Date() }
  if (first && !A.some(q => q.first)) a.first = true; a.on = true; a.p = p; a.text = text; tell('alarm');
}
function clear(tag) { const a = alarmOf(tag); if (!a || !a.on) return; a.on = false; if (a.ack) A.splice(A.indexOf(a), 1); tell('alarm') }
function ack() { const n = A.filter(a => !a.ack).length; if (!n) return; A.forEach(a => a.ack = true); for (let i = A.length; i--;) if (!A[i].on) A.splice(i, 1); log(n > 1 ? `${n} alarms acknowledged` : '1 alarm acknowledged'); tell('alarm') }
const WATCH = {PIT_1001: 'Inlet pressure', PIT_1011: 'Slug catcher pressure', PIT_1022: 'Separator pressure', PIT_1042: 'Suction pressure', LIT_1020: 'Separator level'}, SAY = {HH: 'high-high', H: 'high', L: 'low', LL: 'low-low'};
function watch() {
  if (!X.trip && loop.pv > TAGS.LIT_1020.HH) { X.trip = 2; X.age = 0; page.classList.add('trip'); log('ESD-2 from UA-9107, V-101 level high-high'); raise('UA-9107', 2, 'V-101 level high-high', true); tell('esd') }
  if (X.trip === 1) raise('HS-9041', 1, 'ESD push button', true); else clear('HS-9041'); if (!X.trip) clear('UA-9107');
  ['C-201', 'C-202', 'C-203'].forEach((t, i) => X.trip && X.age > .5 + i * .1 ? raise(t, 2, 'Compressor shutdown') : !X.trip && X.comp[i] > 900 && clear(t));
  for (const k in WATCH) {
    const a = TAGS[k], v = val(k), t = name(k), n = alarmOf(t), was = n && n.on ? n.is : '', d = (a.hi - a.lo) * .01, is = ['HH', 'LL', 'H', 'L'].find(s => a.al[s] && a[s] != null && (s[0] === 'H' ? v > a[s] - (was === s ? d : 0) : v < a[s] + (was === s ? d : 0)));
    if (is) { raise(t, a.al[is][0], `${WATCH[k]} ${SAY[is]}`); alarmOf(t).is = is } else clear(t);
  }
}
/* ---------------------------------------------------------------- what the visitor does goes into the log, for the handover */
const book = [], log = text => { book.push({at: new Date(), text}); tell('log') };
function change(what, from, to) { if (from === to) return; const l = book[book.length - 1], old = l && l.what === what; if (!old) book.push({what, from}); const e = book[book.length - 1]; e.at = new Date(); e.text = `${what} ${fmt(e.from, 1)} to ${fmt(to, 1)} %`; tell('log') }
function push() { if (X.trip === 1 || !X.trip && !steady()) return false; X.trip = 1; X.latch = true; X.age = 0; page.classList.add('trip', 'esd1'); watch(); tell('esd'); return true }
function reset() {
  if (!X.trip || X.age < SAFE) return 'busy'; if (X.latch) { log('Reset refused, HS-9041 still pushed in'); return 'latched' } if (loop.pv > TAGS.LIT_1020.HH - 4) { log('Reset refused, V-101 level still high-high'); return 'level' }
  log(`ESD-${X.trip} reset, plant started again`); X.trip = 0; X.age = 0; page.classList.remove('trip', 'esd1'); tell('esd'); return 'ok';
}

/* ---------------------------------------------------------------- symbols of the project, in gray */
const C = {t: 'var(--mx-text)', d: 'var(--mx-text2)', f: 'var(--mx-text3)', v: 'var(--mx-value)', l: 'var(--mx-line)', on: 'var(--mx-on)', off: 'var(--mx-off)'}, BODY = 'M14 33L14 47L42 33L42 47Z';
const tx = (x, y, s, z, f = C.t, w = 400, a = 'middle', c = '') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" text-anchor="${a}" fill="${f}" class="${c}">${s}</text>`;
const plate = (x, y, w, h) => `<rect class="pl" x="${x + .7}" y="${y + .7}" width="${w - 1.4}" height="${h - 1.4}" rx="3.5" fill="var(--mx-value-bg)" stroke="var(--mx-border2)" stroke-width=".9"/>`;
const SHAPE = {1: ['M-7.5 -7.5H7.5V7.5H-7.5Z', 3.6, '#fff'], 2: ['M0 -9L9 7H-9Z', 4.8, '#000'], 3: ['M0 9L9 -7H-9Z', 1.4, '#000'], 4: ['M0 -8A8 8 0 1 1 0 8A8 8 0 1 1 0 -8Z', 3.6, '#fff']};
const badge = (x, y, k = 1, p = 0) => `<g class="bd" transform="translate(${x} ${y}) scale(${k})"${p ? '' : ' display="none"'}><path d="${p ? SHAPE[p][0] : ''}" fill="${p ? `var(--p${p})` : 'none'}" stroke="#000" stroke-width="1.2"/><text y="${p ? SHAPE[p][1] : 0}" font-size="9.4" font-weight="800" text-anchor="middle" fill="${p ? SHAPE[p][2] : '#000'}">${p || ''}</text></g>`;
/* shape, number and color of the priority, flashing while it is not acknowledged */
function mark(g, a) {
  const b = $('.bd', g), p = a && a.on ? a.p : 0, key = p + (p && !a.ack ? 'u' : ''); if (!b || g.$m === key) return; g.$m = key; const [s, t] = b.children, pl = $('.pl', g); b.setAttribute('display', p ? 'inline' : 'none'); b.classList.toggle('un', !!p && !a.ack);
  if (p) { s.setAttribute('d', SHAPE[p][0]); s.setAttribute('fill', `var(--p${p})`); t.setAttribute('y', SHAPE[p][1]); t.setAttribute('fill', SHAPE[p][2]); t.textContent = p } if (pl) { pl.setAttribute('stroke', p ? `var(--p${p})` : 'var(--mx-border2)'); pl.setAttribute('stroke-width', p ? 2 : .9) }
}
/* an interlock holds this device: closed padlock, white because color belongs to alarms */
const lock = (x, y, k = 1) => `<g class="lk" transform="translate(${x} ${y}) scale(${k})"><rect x="-7" y="-7" width="14" height="14" rx="2.8" fill="#f5f5f7" stroke="#000" stroke-width="1.3"/><path d="M-2.5 -.4V-2.3A2.5 2.5 0 0 1 2.5 -2.3V-.4" fill="none" stroke="#000" stroke-width="1.5"/><rect x="-4" y="-.8" width="8" height="5.4" rx=".9" fill="#000"/></g>`;
const shade = o => o >= 1 ? '#f5f5f7' : o <= 0 ? '#3a3a3c' : `rgb(${[245, 245, 247].map((c, i) => Math.round(mix([72, 72, 76][i], c, o))).join(' ')})`, word = o => o >= 1 ? 'OPEN' : o <= 0 ? 'CLOSED' : 'TRAVEL';
function outline(k, w, h) {
  if (k === 'h') { const e = h / 4; return `M${e} 0H${w - e}A${e} ${h / 2} 0 0 1 ${w - e} ${h}H${e}A${e} ${h / 2} 0 0 1 ${e} 0Z` }
  if (k === 'v') { const e = w / 4; return `M0 ${e}A${w / 2} ${e} 0 0 1 ${w} ${e}V${h - e}A${w / 2} ${e} 0 0 1 0 ${h - e}Z` }
  const e = w / 4; return `M0 0V${h - e}A${w / 2} ${e} 0 0 0 ${w} ${h - e}V0Z`;
}
/* liquid in a vessel, worked out from the outline itself, so it never leaves the vessel */
function fluid(k, w, h, f) {
  f = clamp(f); if (!f) return ['M0 0', 'M0 0']; const q = t => Math.sqrt(Math.max(0, 1 - t * t)), y = h * (1 - f);
  if (k === 'h') { const e = h / 4, a = e - e * q((y - h / 2) / (h / 2)); return [`M${a} ${y}A${e} ${h / 2} 0 0 0 ${e} ${h}H${w - e}A${e} ${h / 2} 0 0 0 ${w - a} ${y}Z`, `M${a} ${y}H${w - a}`] }
  const e = w / 4, c = w / 2;
  if (y >= h - e) { const a = c - c * q((y - h + e) / e); return [`M${a} ${y}A${c} ${e} 0 0 0 ${w - a} ${y}Z`, `M${a} ${y}H${w - a}`] }
  if (k === 'b' || y >= e) return [`M0 ${y}V${h - e}A${c} ${e} 0 0 0 ${w} ${h - e}V${y}Z`, `M0 ${y}H${w}`];
  const a = c - c * q((e - y) / e); return [`M${a} ${y}A${c} ${e} 0 0 0 0 ${e}V${h - e}A${c} ${e} 0 0 0 ${w} ${h - e}V${e}A${c} ${e} 0 0 0 ${w - a} ${y}Z`, `M${a} ${y}H${w - a}`];
}
const SYM = {
  Analog(i) {
    const gas = i.m === 'HHV', a = gas ? {eu: 'BTU/scf', lo: 900, hi: 1400, dec: 1, L: 950, H: 1250} : i.meta || TAGS[i.path], long = a.eu.length > 4, L = a.L ?? a.lo, H = a.H ?? a.hi, at = v => clamp((v - a.lo) / (a.hi - a.lo)) * 70, tag = name(i.path);
    return [plate(0, 0, 84, 46) + tx(7, 12.6, tag, 9.4, C.d, 600, 'start') + tx(long ? 46 : 52, 28.4, '', 14, C.v, 700, 'end', 'v') + tx(long ? 48 : 54.5, 28.4, a.eu, long ? 6.9 : 8.4, C.d, 400, 'start')
      + `<rect x="7" y="34" width="70" height="3.6" rx=".8" fill="var(--mx-range)"/><rect x="${7 + at(L)}" y="34" width="${Math.max(1, at(H) - at(L))}" height="3.6" fill="var(--mx-range-ok)"/><path class="pt" d="M-3.4 5.2L3.4 5.2L0 0Z" fill="${C.t}"/>` + badge(75, 9, .95),
    g => { const v = gas ? 1184.6 + slow(T.now, 3) * 1.6 : i.read ? i.read() : val(i.path), s = fmt(v, a.dec), t = $('.v', g); set(t, 'text', s); set(t, 'font-size', s.length > 6 ? 10.4 : s.length > 5 ? 12 : 14); set($('.pt', g), 'transform', `translate(${(7 + at(v)).toFixed(1)} 37)`); if (!i.quiet) mark(g, alarmOf(tag)) }];
  },
  Discrete(i) { return [plate(0, 0, 84, 36) + tx(7, 12.6, name(i.path), 9.4, C.d, 600, 'start') + '<rect x="5" y="17" width="74" height="14.5" rx="2.5" fill="var(--mx-panel2)"/>' + tx(42, 27.8, TAGS[i.path].txt, 9.8, C.v, 700)] },
  Detector(i) { return [plate(0, 0, 60, 36) + tx(6, 12.2, name(i.path), 8.8, C.d, 600, 'start') + tx(29, 27.8, '0', 13, C.v, 700, 'end') + tx(31.5, 27.8, i.path === 'AIT_9001' ? '%LEL' : 'ppm', 7.8, C.d, 400, 'start')] },
  Loop(i) {
    const l = TAGS[i.path], a = TAGS[l.pv], mine = i.path === 'LIC_1020', row = (y, n, c, f, z) => tx(6, y, n, 8, C.f, 600, 'start') + tx(66, y, '', z, f, 700, 'end', c);
    return [plate(0, 0, 112, 52) + tx(6, 12.4, name(i.path), 9.4, C.d, 600, 'start') + `<rect class="mb" x="94.5" y="3.6" width="13.5" height="11.4" rx="2" fill="var(--mx-panel2)" stroke="var(--mx-border2)" stroke-width=".8"/>` + tx(101.2, 12.6, 'A', 9, C.t, 800, 'middle', 'ml')
      + row(25.4, 'PV', 'pv', C.v, 12.6) + tx(69, 25.4, a.eu, 8, C.d, 400, 'start') + row(36.8, 'SP', 'sp', C.d, 10.4) + row(47.6, 'OP', 'op', C.d, 10.4) + tx(69, 47.6, '%', 8, C.d, 400, 'start') + badge(83, 9.4, .95),
    g => { const m = mine && !loop.auto; set($('.pv', g), 'text', fmt(val(l.pv), a.dec)); set($('.sp', g), 'text', fmt(mine ? loop.sp : l.sp, a.dec)); set($('.op', g), 'text', fmt(output(i.path), 1)); set($('.ml', g), 'text', m ? 'M' : 'A'); set($('.ml', g), 'fill', m ? '#000' : C.t); set($('.mb', g), 'fill', m ? '#f5f5f7' : 'var(--mx-panel2)'); mark(g, alarmOf(name(l.pv))) }, mine];
  },
  OnOffValve(i) {
    const m = TAGS[i.path].act === 'motor', v = i.v, held = i.path === 'ESDV_1001' || i.path === 'BDV_1002';
    return [`<g${v ? ' transform="translate(0 -10)"' : ''}><g${v ? ' transform="rotate(90 28 40)"' : ''}><path d="M28 40V20" stroke="${C.l}" stroke-width="1.3"/><path d="${m ? 'M37 13A9 9 0 1 1 19 13A9 9 0 1 1 37 13Z' : 'M18 7H38V20H18ZM18 13.5H38'}" fill="var(--mx-panel)" stroke="${C.l}" stroke-width="1.4"/><path class="b" d="${BODY}" stroke="${C.l}" stroke-width="1.5" stroke-linejoin="round"/><circle class="b" cx="28" cy="40" r="3.6" stroke="${C.l}" stroke-width="1.2"/></g>`
      + (m ? tx(v ? 55 : 28, v ? 43.4 : 16.4, 'M', 9, C.t, 700) : '') + tx(v ? 36 : 28, v ? 62 : 57.4, name(i.path), v ? 8.3 : 8.8, C.t, 600, v ? 'start' : 'middle') + tx(v ? 44 : 42, v ? 24 : 14, '', 7.8, C.v, 700, 'start', 's') + (held ? v ? lock(9, 30, .95) : lock(7, 25, .95) : '') + '</g>',
    g => { const o = opened(i.path); $$('.b', g).forEach(b => set(b, 'fill', shade(o))); set($('.s', g), 'text', word(o)) }, true];
  },
  ControlValve(i) {
    const v = i.v, k = loopOf(i.path);
    return [`<g${v ? ' transform="translate(0 -10)"' : ''}><g${v ? ' transform="rotate(90 28 40)"' : ''}><path d="M28 40V17" stroke="${C.l}" stroke-width="1.3"/><path d="M16 17A12 11 0 0 1 40 17Z" fill="var(--mx-panel)" stroke="${C.l}" stroke-width="1.4"/><path d="${BODY}" fill="${C.off}"/><path class="p" fill="${C.on}"/><path d="${BODY}" fill="none" stroke="${C.l}" stroke-width="1.5" stroke-linejoin="round"/></g>`
      + tx(v ? 46 : 44, v ? 22 : 27, '', 10, C.v, 700, 'start', 's') + tx(v ? 38 : 28, v ? 62 : 57.4, name(i.path), 8.8, C.t, 600, v ? 'start' : 'middle') + '</g>',
    g => { const p = output(k), x = 14 + .28 * p, a = 26 + x / 2, b = 54 - x / 2; set($('.p', g), 'd', p <= 50 ? `M14 33L${x} ${a}V${b}L14 47Z` : `M14 33L28 40L14 47ZM28 40L${x} ${b}V${a}Z`); set($('.s', g), 'text', fmt(p) + '%') }, i.path === 'LV_1020'];
  },
  Meter(i) {
    const base = 41000 + (T.now % 86400) * 1.2, t0 = T.now, row = (y, n, c, z, u, s = '') => tx(7, y, n, 8, C.f, 600, 'start') + tx(87, y, s, z, C.v, 700, 'end', c) + tx(90, y, u, 7.6, C.d, 400, 'start');
    return [plate(0, 0, 126, 66) + tx(7, 13, name(i.path), 9.4, C.d, 600, 'start') + tx(119, 13, 'Orifice', 7.8, C.d, 400, 'end') + row(29, 'RATE', 'r', 12.6, 'MSCFD') + row(43, 'TODAY', 'd', 10, 'MSCF') + row(56.5, 'YEST', 'y', 10, 'MSCF', '104,446'),
    g => { set($('.r', g), 'text', fmt((105000 + slow(T.now, 5) * 900 + fast(T.now, 5) * 160) * X.inflow)); set($('.d', g), 'text', fmt(base + (T.now - t0) * 1.21)) }];
  },
  OffPage(i) { return [`<path d="M2 2.5H134L148 15L134 27.5H2Z" fill="var(--mx-value-bg)" stroke="var(--mx-pipe)" stroke-width="1.2" stroke-linejoin="round"/>` + tx(10, 18.2, i.text, 9, C.t, 600, 'start')] },
  VesselLevel(i) {
    const water = !!i.path2, {shape: k, w, h} = i;
    return [`<path d="${outline(k, w, h)}" fill="var(--mx-eq-in)"/><path class="a" fill="var(--mx-level${water ? 2 : ''})"/><path class="s" fill="none" stroke="var(--mx-face)" stroke-width="1"/>`, g => { const [a, s] = fluid(k, w, h, val(i.path) / 100); set($('.a', g), 'd', a); set($('.s', g), 'd', s) }, i.path === 'LIT_1020'];
  }
};
/* words come up one after the other, out of a slight blur */
function split(e, html) { if (html !== undefined) e.innerHTML = html; const w = e.textContent.split(/[ \n]+/).filter(Boolean); e.setAttribute('aria-label', w.join(' ')); e.innerHTML = w.map((t, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${t}</span>`).join(' '); return e }
return {$, $$, page, TAGS, ILK: PLANT.ilk, past, keep, calm, clamp, mix, span, ease, fmt, name, hms, set, on, tell, X, SAFE, FULL, T, step, steady, slow, fast, loop, mode, turn, sett, val, opened, output, A, alarmOf, raise, clear, ack, watch, book, log, push, reset, C, tx, plate, SHAPE, badge, mark, lock, shade, word, outline, fluid, SYM, split};
})();
