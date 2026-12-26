/* Acts: status bar, alarm banner, shutdown, old and new screen, workbench, loop check, handover, and the clockwork of the page */
(() => {
'use strict';
const LIVE = '';                                   // https address of the running Ignition project. Empty: the button offers a demo
const MAIL = ['kilarusaikiran11', 'gmail.com'];    // put together in the browser, so address collectors do not find it
const {$, $$, page, TAGS, calm, clamp, mix, fmt, name, hms, set, on, X, SAFE, T, step, steady, slow, loop, val, keep, A, alarmOf, raise, clear, ack, watch, book, log, push, reset, C, tx, plate, SHAPE, badge, mark, lock, shade, word, outline, fluid, SYM, split, stage, face} = SITE;
const icon = (p, un) => `<svg class="${un ? 'un' : ''}" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SHAPE[p][0]}" fill="var(--p${p})"/><text y="${SHAPE[p][1]}" font-size="9.4" font-weight="800" text-anchor="middle" fill="${SHAPE[p][2]}">${p}</text></svg>`;

/* ---------------------------------------------------------------- status bar: active alarms by priority, as on every operator screen */
const state = $('.state'), banner = $('.alarms'), NAMES = ['', 'critical', 'high', 'medium', 'low'], shortcut = $('link[rel=icon]'), title = document.title;
function bar() {
  const n = [1, 2, 3, 4].map(p => A.filter(a => a.on && a.p === p)), all = n.flat().length, say = X.trip ? `ESD-${X.trip} active` : all ? `${all} active alarm${all > 1 ? 's' : ''}` : steady() ? 'All normal' : 'Starting up';
  state.innerHTML = n.map((L, i) => `<span class="n${L.length ? ' hot' : ''}${L.some(a => !a.ack) ? ' un' : ''}"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SHAPE[i + 1][0]}" ${L.length ? `fill="var(--p${i + 1})"` : 'fill="none" stroke="#6e6e73" stroke-width="2"'}/></svg>${L.length}<span class="sr"> ${NAMES[i + 1]}, </span></span>`).join('') + `<b>${say}</b>`;
  $('.four').innerHTML = n.map((L, i) => `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SHAPE[i + 1][0]}" ${L.length ? `fill="var(--p${i + 1})"` : 'fill="none" stroke="#8e8e93" stroke-width="1.4"'}/><text y="${SHAPE[i + 1][1]}" font-size="9.4" font-weight="800" text-anchor="middle" fill="${L.length ? SHAPE[i + 1][2] : '#8e8e93'}">${i + 1}</text></svg>`).join('');
  const first = A.find(a => a.first) || A[0]; document.title = first ? `(${all}) ${first.tag} ${first.text}` : title; shortcut.href = first && first.on ? 'icon-alarm.svg' : 'icon.svg';
}
/* all alarms flash in step, as on a real system */
const inStep = () => document.getAnimations?.().forEach(a => { if (a.animationName === 'blink' && a.startTime && a.effect.getComputedTiming().duration === 1000) a.startTime = 0 });
/* the banner carries the alarm that came first: that one tells why */
let phase = 'normal', refused = '';
const goTo = t => { if (t === 'HS-9041' || /^C-/.test(t)) return $('#shutdown').scrollIntoView(); if (t === 'LIT-6031') return $('#before').scrollIntoView(); const loop1 = /^(UA|LIT)/.test(t), y = stage.el.offsetTop + (stage.el.offsetHeight - innerHeight) * (loop1 ? .95 : .41); scrollTo({top: y, behavior: calm ? 'auto' : 'smooth'}) };
const REFUSED = {latched: 'Reset refused. <b>HS-9041</b>is still pushed in. Pull it out.', level: 'Reset refused. <b>V-101</b>is still too full. Take <b>LIC-1020</b>to automatic.'};
function pill() {
  const a = A.find(q => q.first) || [...A].sort((p, q) => p.p - q.p || p.at - q.at)[0]; if (A.length < 2) page.classList.remove('listed'); page.classList.toggle('ringing', !!a && (!!X.trip || A.some(q => !q.ack) || page.classList.contains('listed'))); if (!a) return; const more = A.length - 1, open = A.some(q => !q.ack), back = X.trip && X.age >= SAFE;
  banner.innerHTML = `<div class="${refused ? 'shake' : ''}">${a.on ? icon(a.p, !a.ack) : '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="6.5" fill="none" stroke="#98989d" stroke-width="2"/></svg>'}<time>${hms(a.at)}</time><button class="to" type="button" title="Go to the screen">${refused ? REFUSED[refused] : `<b>${a.tag}</b>${a.text}${a.on ? '' : ', cleared'}`}</button>${refused ? '' : `${a.first && a.on ? '<i>First out</i>' : ''}${more ? `<button class="more" type="button" aria-label="Alarm list" aria-expanded="${page.classList.contains('listed')}"><span>+${more}</span><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>` : ''}`}<em></em>${open || back ? `<span class="btns">${open ? '<button class="ack" type="button">Acknowledge</button>' : ''}${back ? '<button class="rst" type="button">Reset</button>' : ''}</span>` : ''}<div class="list"><ol>${more ? [...A].sort((p, q) => (q.on - p.on) || p.p - q.p || p.at - q.at).map(q => `<li><button type="button" data-t="${q.tag}">${q.on ? icon(q.p, !q.ack) : '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="6.5" fill="none" stroke="#98989d" stroke-width="2"/></svg>'}<time>${hms(q.at)}</time><b>${q.tag}</b><span>${q.text}${q.on ? '' : ', cleared'}</span></button></li>`).join('') : ''}</ol></div></div>`;
  const b = $('.ack', banner), r = $('.rst', banner); if (b) b.onclick = () => { ack(); const q = $('.rst', banner); q && q.focus({preventScroll: true}) }; const m = $('.more', banner); if (m) m.onclick = () => { page.classList.toggle('listed'); pill() }; $$('.list button', banner).forEach(q => q.onclick = () => { page.classList.remove('listed'); goTo(q.dataset.t) });
  $('.to', banner).onclick = () => goTo(refused === 'level' ? 'LIT-1020' : a.tag);
  if (r) r.onclick = () => { const no = reset(); if (!REFUSED[no]) return; refused = no; pill(); if (no === 'latched') nudge(); clearTimeout(pill.t); pill.t = setTimeout(() => { refused = ''; pill() }, 5200) };
}
on('alarm', () => { bar(); pill(); requestAnimationFrame(inStep) }); state.onclick = () => { if (A.length > 1) { page.classList.toggle('listed'); pill() } }; document.addEventListener('click', e => { if (e.target.isConnected && !banner.contains(e.target) && !state.contains(e.target) && page.classList.contains('listed')) { page.classList.remove('listed'); pill() } }); on('esd', () => { refused = ''; bar(); pill() });

/* ---------------------------------------------------------------- shutdown */
const strip = $('.strip'), big = $('#shutdown h2'), sub = $('#shutdown .lead'), ask = [big.innerHTML, sub.innerHTML]; let stripUp = () => {}, nudge = () => {}, cover = false, covered = 0, moved = -1;
const P = (pts, w = 5, c = 'ln') => `<path class="${c}" pathLength="1" d="M${pts.map(p => p.join(' ')).join('L')}" fill="none" stroke="var(--mx-pipe)" stroke-width="${w}" stroke-linejoin="round"/>`, dash = (d, t) => `<path class="sig" d="${d}"/><path class="ping" pathLength="1" d="${d}" style="--t:${t}s"/>`;
function makeStrip() {
  const wide = strip.clientWidth > 720;
  const valve = (id, x, y, r, k, lx, ly, a, qx, qy) => `<g class="hot" data-tag="${id}"><g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 0V-20" stroke="${C.l}" stroke-width="1.3"/><path d="M-10 -33H10V-20H-10ZM-10 -26.5H10" fill="#111112" stroke="${C.l}" stroke-width="1.4"/><path class="b" data-v="${id}" d="M-14 -7L-14 7L14 -7L14 7Z" stroke="${C.l}" stroke-width="1.5" stroke-linejoin="round"/><circle class="b" data-v="${id}" r="3.6" stroke="${C.l}" stroke-width="1.2"/></g>` + tx(lx, ly, name(id), 13, C.t, 600, a) + tx(lx, ly + 16, '', 12, C.d, 700, a, 'w-' + id) + lock(qx, qy, 1.15) + '</g>';
  const comp = (i, x, y, lx, ly, a) => `<g class="cg hot" data-tag="C_20${i + 1}"><g transform="translate(${x} ${y})"><circle class="c" r="21" stroke="${C.l}" stroke-width="1.8"/><path class="cl" d="M-12.5 -16.8L18.6 -9.4M-12.5 16.8L18.6 9.4" stroke-width="1.8"/></g>${tx(x + lx, y + ly, `C-20${i + 1}`, 13, C.t, 600, a, 'gap')}${badge(x + 21, y - 17, 1.05)}<g class="lc">${lock(x + 21, y + 17, .95)}</g></g>`;
  const vessel = (k, x, y, w, h, tag, f, inner = '') => `<g transform="translate(${x} ${y})"><path d="${outline(k, w, h)}" fill="var(--mx-eq-in)"/><path d="${fluid(k, w, h, f)[0]}" fill="var(--mx-level)"/><path d="${fluid(k, w, h, f)[1]}" stroke="var(--mx-face)" fill="none"/>${inner}<path d="${outline(k, w, h)}" fill="none" stroke="var(--mx-eq-line)" stroke-width="1.8"/>${tag ? tx(w / 2, h * .42, tag, 13, C.t, 600) : ''}</g>`;
  const read = (x, y, c, u, l, a = 'middle', al = '') => `<g class="${al}"${al ? ' data-tag="PIT_1001"' : ''}>` + tx(x, y, '', 30, C.v, 600, a, 'n ' + c) + tx(x, y + 21, u, 13, C.d, 400, a) + tx(x, y + 39, l, 13, C.f, 400, a) + (al ? badge(a === 'start' ? x + 76 : x + 46, y - 11, 1.15) : '') + '</g>';
  const flare = (x, y, h) => `<path class="ln" pathLength="1" d="M${x} ${y}V${y - h}" stroke="var(--mx-pipe)" stroke-width="4"/><path d="M${x - 8} ${y - h}H${x + 8}V${y - h - 9}H${x - 8}Z" fill="#111112" stroke="${C.l}" stroke-width="1.6"/><g transform="translate(${x} ${y - h - 11})"><path class="fl" d="M0 0C-13 -9 -10 -22 -2 -40C1 -27 13 -20 11 -9C10 -3 5 0 0 0Z"/></g>` + tx(x + 18, y - h - 8, 'Flare', 13, C.d, 400, 'start');
  const knob = (x, y, lx, ly, a, bx, by) => `<g class="hs" role="button" tabindex="0" transform="translate(${x} ${y})"><rect class="plate" width="92" height="92" rx="15"/><circle class="halo" cx="46" cy="46" r="38"/><circle class="seat" cx="46" cy="46" r="33"/><g class="cap2"><circle class="mush" cx="46" cy="46" r="27"/><path class="turn1" d="M31 40A17 17 0 0 1 58 34M61 52A17 17 0 0 1 34 58" fill="none"/></g><g class="cover"><rect x="5" y="5" width="82" height="82" rx="11"/><path d="M18 70L64 18M34 74L74 30" /></g><path class="hinge" d="M22 4H34M58 4H70"/></g>` + tx(lx, ly, 'HS-9041', 13, C.t, 600, a) + tx(lx, ly + 16, '', 12, C.d, 700, a, 'w-hs') + `<g class="hb">${badge(bx, by, 1.15)}${tx(bx + 15, by + 4.5, 'FIRST OUT', 11.5, C.t, 800, 'start', 'fo')}</g>`;
  if (wide) {
    const y = 236, tray = [44, 60, 76, 92].map((q, i) => `<path d="M${i % 2 ? 0 : 12} ${q}H${i % 2 ? 34 : 46}" stroke="var(--mx-in-line)" stroke-width="1.4"/>`).join('');
    strip.innerHTML = `<svg viewBox="0 -14 1200 432" class="mxt" role="group" aria-label="The plant from the wells to the pipeline with its shutdown valves">` + dash('M106 24H952V185', .05) + dash('M170 24V185', .1) + dash('M506 24V136', .24) + dash('M620 24V137M620 179V215M620 257V293', .3)
      + P([[0, y], [540, y]]) + [-78, 0, 78].map(q => P([[540, y], [540, y + q], [700, y + q], [700, y]])).join('') + P([[700, y], [1188, y]]) + `<path d="M1200 ${y}L1182 ${y - 7}V${y + 7}Z" fill="var(--mx-pipe)"/>` + P([[470, y], [470, 84], [1040, 84]], 4) + flare(1040, 86, 26)
      + vessel('h', 262, y - 36, 176, 72, 'V-100', .34) + vessel('v', 790, y - 92, 46, 142, '', .13, tray) + tx(813, y - 104, 'T-301', 13, C.t, 600)
      + valve('ESDV_1001', 170, y, 0, 1.55, 200, y - 54, 'start', 143, y - 41) + valve('BDV_1002', 470, 150, 90, 1.35, 440, 146, 'end', 506, 178) + valve('ESDV_7001', 952, y, 0, 1.55, 982, y - 54, 'start', 925, y - 41)
      + [0, 1, 2].map(i => comp(i, 620, y - 78 + 78 * i, -48, -9, 'middle')).join('') + knob(14, -8, 60, 105, 'middle', 122, 4)
      + tx(0, y - 16, 'From the wells', 13, C.d, 400, 'start') + tx(1200, y - 20, 'To the pipeline', 13, C.d, 400, 'end') + read(350, 366, 'r-p', 'psig', 'Inlet pressure', 'middle', 'pa hot') + read(620, 366, 'r-s', 'rpm', 'Compressor speed') + read(952, 366, 'r-f', 'MMSCFD', 'Sales gas') + '</svg>';
  } else {
    const x = 96;
    strip.innerHTML = `<svg viewBox="0 -124 360 668" class="mxt" role="group" aria-label="The plant from the wells to the pipeline with its shutdown valves">` + dash('M134 -70H6V52H84', .05) + dash('M6 52V420H84', .3) + P([[x, 0], [x, 232]]) + [-62, 0, 62].map(q => P([[x, 232], [x + q, 232], [x + q, 334], [x, 334]])).join('') + P([[x, 334], [x, 524]]) + `<path d="M${x} 540L${x - 7} 522H${x + 7}Z" fill="var(--mx-pipe)"/>` + P([[x, 200], [306, 200], [306, 132]], 4) + flare(306, 134, 34)
      + valve('ESDV_1001', x, 52, 90, 1.4, x + 60, 48, 'start', x - 26, 52) + vessel('h', 22, 98, 148, 64, 'V-100', .34) + valve('BDV_1002', 264, 200, 0, 1.2, 264, 228, 'middle', 238, 176) + valve('ESDV_7001', x, 420, 90, 1.4, x + 60, 416, 'start', x - 26, 420)
      + [0, 1, 2].map(i => comp(i, x - 62 + 62 * i, 274, 8, 42, 'start')).join('') + knob(134, -116, 238, -76, 'start', 246, -101) + tx(x + 14, 12, 'From the wells', 13, C.d, 400, 'start') + tx(x + 14, 542, 'To the pipeline', 13, C.d, 400, 'start')
      + read(354, 300, 'r-s', 'rpm', 'Compressor speed', 'end') + read(182, 128, 'r-p', 'psig', 'Pressure', 'start', 'pa hot') + read(354, 478, 'r-f', 'MMSCFD', 'Sales gas', 'end') + '</svg>';
  }
  const E = c => $(c, strip), bodies = $$('.b', strip), groups = $$('.cg', strip), fl = E('.fl'), hs = E('.hs'), hb = E('.hb'), pa = E('.pa');
  const paint = () => { const mine = X.trip === 1; hs.classList.toggle('lift', cover || X.latch || mine); hs.classList.toggle('in', X.latch); hs.classList.toggle('lit', mine); const s = X.latch ? 'PUSHED IN' : mine ? 'PULLED OUT' : cover ? 'READY' : 'COVER CLOSED'; set(E('.w-hs'), 'text', s); hs.setAttribute('aria-label', X.latch ? 'Emergency push button is pushed in. Pull it out' : cover ? 'Cover is open. Push to shut down the plant' : 'Emergency push button. Lift the cover'); hb.classList.toggle('show1', A.some(a => a.first && a.tag === 'HS-9041')) };
  const wiggle = () => { hs.classList.remove('shake'); void hs.getBoundingClientRect(); hs.classList.add('shake') };
  const press = () => {
    clearTimeout(covered);
    if (X.trip === 1) { if (!X.latch || X.age < SAFE) return wiggle(); X.latch = false; log('HS-9041 pulled out'); refused = ''; paint(); pill(); return }
    if (!X.trip && !steady()) return wiggle(); if (!cover) { cover = true; paint(); covered = setTimeout(() => { if (X.trip !== 1) { cover = false; paint() } }, 7000); return }
    if (push()) { paint(); const r = strip.getBoundingClientRect(), far = Math.min(r.bottom - innerHeight + 12, r.top - (innerWidth < 700 ? 150 : 110)); if (r.bottom > innerHeight + 8 && far > 20) { moved = scrollY + far; scrollTo({top: moved, behavior: calm ? 'auto' : 'smooth'}) } else moved = -1 }
  };
  hs.onclick = press; hs.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press() } }; nudge = () => { wiggle(); const r = hs.getBoundingClientRect(); if (r.top < 100 || r.bottom > innerHeight) strip.scrollIntoView({block: 'center', behavior: 'smooth'}) };
  on('esd', () => { if (!X.trip) { X.latch = false; setTimeout(() => { cover = false; paint() }, 900) } paint() });
  stripUp = () => {
    const pos = {ESDV_1001: X.in, BDV_1002: X.blow, ESDV_7001: X.out}; bodies.forEach(b => set(b, 'fill', shade(pos[b.dataset.v]))); for (const k in pos) set(E('.w-' + k), 'text', word(pos[k]));
    groups.forEach((g, i) => { const r = X.trip ? X.age < .4 + i * .09 : X.comp[i] > 120; set($('.c', g), 'fill', r ? C.on : C.off); set($('.cl', g), 'stroke', r ? '#111' : '#d1d1d6'); mark(g, alarmOf(`C-20${i + 1}`)) });
    const sp = (X.comp[0] + X.comp[1] + X.comp[2]) / 3; set(E('.r-p'), 'text', fmt(val('PIT_1001'))); set(E('.r-s'), 'text', fmt(sp)); set(E('.r-f'), 'text', fmt((92.6 + slow(T.now, 9) * .8) * clamp(X.out * 1.02) * sp / 988, 1)); mark(pa, alarmOf('PIT-1001')); mark(hb, alarmOf('HS-9041'));
    const f = X.flame, z = .34 + f * 1.25 + (f > .05 ? Math.sin(T.now * 9) * .05 + Math.sin(T.now * 23) * .03 : 0); set(fl, 'transform', `scale(${(.5 + z * .5).toFixed(3)} ${z.toFixed(3)})`); set(fl, 'fill', f > .03 ? 'var(--p2)' : 'none'); set(fl, 'stroke', f > .03 ? 'var(--p2)' : C.l); set(fl, 'stroke-width', f > .03 ? 0 : 3.4);
  };
  $$('.hot', strip).forEach(g => { const b = g.getBBox(), h = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); for (const [k, v] of Object.entries({x: b.x - 7, y: b.y - 6, width: b.width + 14, height: b.height + 12, rx: 9})) h.setAttribute(k, v); h.classList.add('hit'); g.prepend(h) });
  paint(); stripUp();
}
const say = (h, l) => [[big, h], [sub, l]].forEach(([e, t]) => { e.classList.remove('up', 'in'); split(e, t); void e.offsetWidth; e.classList.add('in') });
function follow() {
  const p = X.trip ? (X.age < SAFE ? 'down' : 'safe') : steady() ? 'normal' : 'up'; if (p === 'down') { const t = `${X.age.toFixed(1)} s`; set(big, 'text', t); const e = $('em', banner); e && set(e, 'text', t) }
  if (p === phase) return; const before = phase; phase = p; delete big.$text; big.classList.toggle('counting', p === 'down'); bar(); pill();
  const two = X.trip === 2;
  if (p === 'down') say('0.0 s', two ? 'V-101 is full. The compressors stop before liquid reaches&nbsp;them.' : 'Valves close, compressors stop, the gas goes to the&nbsp;flare.');
  if (p === 'safe') { log(two ? 'Compressors stopped, PV-1022 relieves to the flare' : 'ESD-1 from HS-9041, plant safe in 11.0 s'); say(two ? 'LIC-1020 was in\u00a0manual.' : 'Safe in 11\u00a0seconds.', ''); steps(); if (moved >= 0 && Math.abs(scrollY - moved) < 40) scrollTo({top: $('#shutdown').offsetTop - (innerWidth < 700 ? 64 : 0), behavior: calm ? 'auto' : 'smooth'}); moved = -1 }
  if (p === 'up') say('Starting\u00a0up.', 'Pressure first, then one compressor after the\u00a0other.');
  if (p === 'normal') { say('Back to\u00a0gray.', 'Nothing to look at. That is the\u00a0point.'); setTimeout(() => phase === 'normal' && say(...ask), 5200) }
}

/* the way back, step by step. The next one is white */
function steps() {
  if (phase !== 'safe') return; const L = [['Acknowledge.', !A.some(a => !a.ack)], X.trip === 2 ? ['Take LIC-1020 to automatic.', loop.auto && loop.pv < 82] : ['Pull the button out.', !X.latch], ['Reset.', false]], next = L.findIndex(q => !q[1]), key = L.map(q => +q[1]).join(); if (sub.$k === key && sub.firstElementChild?.className) return; sub.$k = key;
  if (!$('.st', sub)) { sub.classList.remove('up', 'in'); sub.innerHTML = L.map(([t], i) => `<span class="w st" style="--i:${i * 2}">${/LIC/.test(t) ? `<a href="#plant">${t}</a>` : t}</span>`).join(' '); const go = $('a', sub); if (go) go.onclick = e => { e.preventDefault(); goTo('LIT-1020') }; void sub.offsetWidth; sub.classList.add('in') } $$('.st', sub).forEach((e, i) => { e.classList.toggle('ok', L[i][1]); e.classList.toggle('next', i === next) });
}
['alarm', 'loop', 'esd', 'log'].forEach(w => on(w, steps));

/* ---------------------------------------------------------------- the old screen and the new one, same plant.
   TK-603 is live: once it is found, its alarm counts on the whole page, and the pump takes the level down until it clears */
const versus = $('.versus'), edge = $('input', versus), tank = {ft: 20.6, found: false}; let cut = 100, aim = 100, peeked = false, seen1 = 45, tankUp = () => {}, peek = [];
function makeVersus() {
  const wide = versus.clientWidth > 640, W = wide ? 1200 : 360, H = wide ? 500 : 470, w = wide ? 138 : 98, h = wide ? 196 : 150, y = wide ? 118 : 96, base = y + h, head = base + (wide ? 62 : 60), low = head + (wide ? 0 : 74), z = wide ? 1 : .8;
  const all = wide ? [[48, '601', 11.6], [208, '602', 7.9], [368, '603'], [700, '604', 9.4], [860, '605', 13.1]] : [[13, '603'], [131, '601', 11.6], [249, '602', 7.9]], pumps = wide ? [[598, 'P-621A', 0, 3], [1100, 'P-622A', 3, 5]] : [[262, 'P-621A', 0, 3]], x3 = all.find(q => !q[2])[0], fill = ft => h * ft / 24, inner = h - 44, bar = ft => inner * ft / 24;
  seen1 = (x3 + w / 2 + 48 * z) / W * 100;
  const lines = f => pumps.map(([px, , a, b], k) => all.slice(a, b).map(([x], i) => f(`M${x + w / 2} ${base}V${head}`, a + i)).join('') + f(`M${all[a][0] + w / 2} ${head}H${wide ? px : px}${wide ? '' : `V${low}`}`, 4 - k) + (all[b - 1][0] + w / 2 > px ? f(`M${px} ${head}H${all[b - 1][0] + w / 2}`, 4 - k) : '') + f(`M${px} ${low}V${low - (wide ? 50 : 0)}H${px + (wide ? 62 : 78)}`, 4 - k)).join('');
  const text = ft => (ft || tank.ft).toFixed(1), c = q => q[2] ? '' : 1;
  const now = all.map(q => { const [x, t, ft] = q, s1 = fill(ft || tank.ft), m = x + w / 2, l = c(q); return `<path d="M${x} ${y}L${m} ${y - 22}L${x + w} ${y}" fill="var(--mx-eq-in)" stroke="var(--mx-eq-line)" stroke-width="1.8"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--mx-eq-in)"/><rect class="${l && 'lv'}" x="${x}" y="${base - s1}" width="${w}" height="${s1}" fill="var(--mx-level)"/><path class="${l && 'ls'}" d="M${x} ${base - s1}H${x + w}" stroke="var(--mx-face)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="var(--mx-eq-line)" stroke-width="1.8"/><g class="${l && 'tg'}"><rect class="pl" x="${m - 46 * z}" y="${y + h / 2 - 25 * z}" width="${92 * z}" height="${50 * z}" rx="5" fill="var(--mx-value-bg)" stroke="var(--mx-border2)"/>${tx(m, y + h / 2 + 3 * z, text(ft) + ' ft', 21 * z, '#fff', 700, 'middle', l && 'tv')}${tx(m, y + h / 2 + 18 * z, 'NORMAL', 10.5 * z, C.d, 700, 'middle', l && 'ts')}${l && badge(m + 46 * z, y + h / 2 - 25 * z, 1.35 * z)}</g>${tx(m + (wide ? 10 : 8), base + 22, `TK-${t}`, 13.5 * z, C.t, 700, 'start')}` }).join('');
  const arrow = (px, f) => { const ax = px + (wide ? 62 : 78), ay = low - (wide ? 50 : 0); return `<path d="M${ax + 12} ${ay}l-15 -7v14z" fill="${f}"/>` };
  $('.new', versus).innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="mxt" aria-hidden="true"><rect width="${W}" height="${H}" fill="#050506"/>` + lines(d => `<path d="${d}" stroke="var(--mx-pipe)" stroke-width="5" stroke-linecap="square" fill="none"/>`) + now + pumps.map(([px, t]) => arrow(px, 'var(--mx-pipe)') + `<g transform="translate(${px} ${low})"><circle r="24" fill="#f5f5f7" stroke="${C.l}" stroke-width="2"/><circle r="6" fill="none" stroke="#111" stroke-width="2"/></g>${tx(px, low + 44, t, 13.5 * z, C.t, 700)}${tx(px, low + (wide ? 60 : 58), 'RUN', 12 * z, C.d, 700)}`).join('') + tx(W - 24, 40, 'Today', 15, C.d, 600, 'end') + '</svg>';
  /* and this is how it looked for twenty years */
  const arial = (x, y0, t, q, f, a = 'middle', k = '') => `<text x="${x}" y="${y0}" font-family="Arial, Helvetica, sans-serif" font-size="${q}" font-weight="700" fill="${f}" text-anchor="${a}" class="${k}">${t}</text>`, bevel = (x, y0, bw, bh, t, q = 13) => `<g><rect x="${x}" y="${y0}" width="${bw}" height="${bh}" fill="#c0c0c0"/><path d="M${x} ${y0 + bh}V${y0}H${x + bw}" fill="none" stroke="#fff" stroke-width="3"/><path d="M${x + bw} ${y0}V${y0 + bh}H${x}" fill="none" stroke="#404040" stroke-width="3"/>${arial(x + bw / 2, y0 + bh / 2 + q * .36, t, q, '#000')}</g>`;
  const paintbox = ['#ff2020', '#00d000', '#2060ff', '#ff30ff', '#ffe000'], pipes = ['#00b000', '#d0a000', '#c000c0', '#00a0d0', '#e06000'], wy = y + 26;
  const then = all.map((q, i) => { const [x, t, ft] = q, s1 = bar(ft || tank.ft), l = c(q), m = x + w * .72; return `<ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="15" fill="url(#roof)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#steel)"/><ellipse cx="${x + w / 2}" cy="${base}" rx="${w / 2}" ry="13" fill="url(#steel)"/><rect x="${x + w * .14}" y="${wy}" width="${w * .3}" height="${inner}" fill="#101010" stroke="#fff"/><rect class="${l && 'ob'}" x="${x + w * .14 + 2}" y="${wy + inner - s1}" width="${w * .3 - 4}" height="${s1 - 2}" fill="${paintbox[+t[2] - 1]}"/><rect class="${l && 'ob'}" x="${x + w * .14 + 3}" y="${wy + inner - s1}" width="5" height="${s1 - 2}" fill="#fff" opacity=".45"/>${arial(m, y + 44, 'TANK', 12 * z, '#000080')}${arial(m, y + 60, t, 15 * z, '#000080')}<rect x="${x + w * .49}" y="${y + 74}" width="${w * .46}" height="${28 * z}" fill="#000" stroke="#808080" stroke-width="2"/><text class="${l && 'ov'}" x="${m}" y="${y + 74 + 21 * z}" font-family="Courier New, monospace" font-size="${20 * z}" font-weight="700" fill="#00ff40" text-anchor="middle">${text(ft)}</text>${arial(m, y + 74 + 46 * z, 'FEET', 11 * z, '#c00000')}<g class="lamp" style="--n:${i}"><circle cx="${m}" cy="${y + h - 38 * z}" r="${9 * z}" fill="${i % 2 ? '#ff0000' : '#00ff00'}" stroke="#303030" stroke-width="2"/></g>` }).join('');
  const thick = (d, i) => `<path d="${d}" stroke="#202020" stroke-width="17" fill="none"/><path d="${d}" stroke="${pipes[i % 5]}" stroke-width="13" fill="none"/><path d="${d}" stroke="#fff" stroke-width="3.4" fill="none" opacity=".65"/>`;
  $('.old', versus).innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="steel"><stop offset="0" stop-color="#6a6a6a"/><stop offset=".28" stop-color="#fdfdfd"/><stop offset=".6" stop-color="#b8b8b8"/><stop offset="1" stop-color="#585858"/></linearGradient><linearGradient id="roof"><stop offset="0" stop-color="#8a8a8a"/><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#707070"/></linearGradient><radialGradient id="ball" cx=".35" cy=".3"><stop offset="0" stop-color="#e8ffe8"/><stop offset=".4" stop-color="#00e000"/><stop offset="1" stop-color="#005800"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#007b7b"/>` + lines(thick) + then
    + all.map(([x], i) => `<path d="M${x + w / 2 - 13} ${base + 20}L${x + w / 2 + 13} ${base + 46}M${x + w / 2 - 13} ${base + 20}h26l-26 26h26z" fill="${i === 1 ? '#ff0000' : '#00ff00'}" stroke="#000" stroke-width="2"/>`).join('')
    + pumps.map(([px], i) => arrow(px, '#ffff00') + `<g transform="translate(${px} ${low})"><rect x="-34" y="26" width="68" height="13" fill="#505050" stroke="#000"/><circle r="33" fill="url(#ball)" stroke="#003000" stroke-width="2"/><g class="fan"><path d="M0 0C-7 -11 -5 -23 2 -27C9 -21 7 -9 0 0ZM0 0C11 -7 23 -5 27 2C21 9 9 7 0 0ZM0 0C7 11 5 23 -2 27C-9 21 -7 9 0 0ZM0 0C-11 7 -23 5 -27 -2C-21 -9 -9 -7 0 0Z" fill="#ffff00" stroke="#000"/></g></g>${arial(px, low + 56, 'RUNNING', 14 * z, '#00ff00', 'middle', 'blink')}`).join('')
    + `<rect width="${W}" height="${wide ? 34 : 30}" fill="#000080"/>${arial(12, wide ? 23 : 20, wide ? 'COTTONWOOD GAS PLANT - TANK FARM OVERVIEW' : 'TANK FARM OVERVIEW', wide ? 16 : 12, '#fff', 'start')}${arial(W - 12, wide ? 23 : 20, wide ? 'OPERATOR: GUEST' : 'GUEST', wide ? 14 : 11, '#ffff00', 'end')}`
    + (wide ? ['OVERVIEW', 'TANKS', 'TRENDS', 'ALARMS', 'REPORTS', 'SETUP', 'HELP'].map((q, i) => bevel(14 + i * 118, H - 44, 108, 32, q)).join('') + `<rect x="850" y="${H - 46}" width="336" height="36" fill="#ffff00" stroke="#000" stroke-width="2"/>${arial(1018, H - 22, '*** 14 ALARMS ACTIVE ***', 18, '#ff0000', 'middle', 'blink')}` : ['TANKS', 'ALARM', 'HELP'].map((q, i) => bevel(8 + i * 70, H - 36, 64, 26, q, 11)).join('') + `<rect x="222" y="${H - 38}" width="132" height="30" fill="#ffff00" stroke="#000" stroke-width="2"/>${arial(288, H - 18, '14 ALARMS', 15, '#ff0000', 'middle', 'blink')}`) + '</svg>';
  versus.style.aspectRatio = `${W}/${H}`; const E = k => $(k, versus), old = $$('.ob', versus);
  tankUp = () => { const s1 = fill(tank.ft), s2 = bar(tank.ft), high = tank.ft > 20, top = (base - s1).toFixed(1); set(E('.lv'), 'y', top); set(E('.lv'), 'height', s1.toFixed(1)); set(E('.ls'), 'd', `M${x3} ${top}H${x3 + w}`); set(E('.tv'), 'text', text() + ' ft'); set(E('.ts'), 'text', high ? 'HIGH' : 'NORMAL'); set(E('.ts'), 'fill', high ? '#fff' : C.d); mark(E('.tg'), alarmOf('LIT-6031') || (high ? {on: true, ack: true, p: 3} : null)); old.forEach(e => { set(e, 'y', (wy + inner - s2).toFixed(1)); set(e, 'height', (s2 - 2).toFixed(1)) }); set(E('.ov'), 'text', text()) }; tankUp();
}
const still1 = () => { peek.forEach(clearTimeout); peeked = true }; edge.onpointerdown = edge.onkeydown = still1; edge.oninput = () => { still1(); aim = +edge.value; if (aim < seen1 && !tank.found) { tank.found = true; log('TK-603 found high on the new screen'); raise('LIT-6031', 3, 'TK-603 level high') } };
const versusUp = dt => { if (tank.found && tank.ft > 16.2) { tank.ft -= dt * .02; if (tank.ft < 19.8) clear('LIT-6031') } if (Math.abs(aim - cut) < .02) return; cut = mix(cut, aim, 1 - Math.exp(-dt * 14)); versus.style.setProperty('--x', cut.toFixed(2) + '%') };
new IntersectionObserver(L => { if (!L[0].isIntersecting || peeked || calm) return; peeked = true; const go = (v, t) => peek.push(setTimeout(() => { aim = v; edge.value = v }, t)); go(56, 700); go(74, 2100) }, {threshold: .6}).observe(versus);

/* ---------------------------------------------------------------- the workbench in one gesture */
const bench = $('.bench'), place = $('#place'), note = $('#change .note'), told = note.textContent; let benchUp = () => {};
function makeBench() {
  const wide = bench.clientWidth > 720, V = wide ? [1080, 340] : [360, 392], top = wide ? 74 : 8, K = wide ? 1.62 : 1.36, w = 84 * K, h = 46 * K;
  const runs = wide ? [[[0, 285], [330, 285]], [[440, 240], [440, 110], [730, 110], [730, 285], [1066, 285]]] : [[[0, 345], [34, 345]], [[96, 310], [96, 168], [262, 168], [262, 345], [348, 345]]];
  const vs = wide ? [330, 240, 220, 90] : [34, 310, 126, 70], home = wide ? [860, 88] : [178, 18], old = [150, 130, 215];
  const lab = (x, y, i, c = '') => `<g class="${c}" transform="translate(${x} ${y}) scale(${K})">${i}</g>`, O = SYM.Analog({path: 'PIT_1011'}), N = SYM.Analog({path: 'PIT_1043', meta: {...TAGS.PIT_1042}, read: () => val('PIT_1042'), quiet: true});
  bench.innerHTML = `<svg viewBox="0 ${top} ${V[0]} ${V[1] - top}" class="mxt" role="img" aria-label="A pipe and a vessel. A new transmitter can be dragged to the pipe">` + runs.map(r => P(r, 6)).join('') + `<path d="M${V[0]} ${wide ? 285 : 345}l-18 -7v14z" fill="var(--mx-pipe)"/>`
    + `<g transform="translate(${vs[0]} ${vs[1]})"><path d="${outline('h', vs[2], vs[3])}" fill="var(--mx-eq-in)"/><path class="a" fill="var(--mx-level)"/><path class="s" stroke="var(--mx-face)" fill="none"/><path d="${outline('h', vs[2], vs[3])}" fill="none" stroke="var(--mx-eq-line)" stroke-width="2"/>${tx(vs[2] / 2, vs[3] * .37, 'V-101', wide ? 15 : 13, C.t, 700)}</g>`
    + (wide ? `<path d="M${old[2]} ${old[1] + h}V285" stroke="var(--mx-lead)" stroke-width="1.6"/>` + lab(old[0], old[1], O[0], 'old1') : '') + `<rect class="home" x="${home[0]}" y="${home[1]}" width="${w}" height="${h}" rx="7" fill="none" stroke="#48484a" stroke-width="1.6" stroke-dasharray="6 6"/>`
    + `<path class="lead1" stroke="var(--mx-text2)" stroke-width="1.8" fill="none"/><circle class="tap" r="6.5" fill="#000" stroke="var(--ink)" stroke-width="2" display="none"/><g class="grab" tabindex="-1">${lab(0, 0, N[0])}</g></svg>`;
  const svg = $('svg', bench), g = $('.grab', bench), lead = $('.lead1', bench), tap = $('.tap', bench), inner = g.firstChild, vt = $('.v', inner), pt = $('.pt', inner), oldg = $('.old1', bench), fa = $('.a', svg), fs = $('.s', svg), block = [vs, ...(wide ? [[old[0], old[1], w, h]] : [])]; let at = [...home], goal = null, held = null, fixed = false, hit = null;
  const reach = wide ? 150 : 104, near = (cx, cy) => { let m = null; runs.forEach(r => r.slice(1).forEach((b, i) => { const a = r[i], hor = a[1] === b[1], x = hor ? clamp(cx, Math.min(a[0], b[0]) + 8, Math.max(a[0], b[0]) - 8) : a[0], y = hor ? a[1] : clamp(cy, Math.min(a[1], b[1]) + 8, Math.max(a[1], b[1]) - 8), d = Math.hypot(cx - x, cy - y), square = hor ? Math.abs(cx - x) < w * .42 : Math.abs(cy - y) < h * .42; if (square && (!m || d < m.d)) m = {d, x, y, hor} })); return m && m.d < reach ? m : null };
  const put = () => {
    g.setAttribute('transform', `translate(${at[0]} ${at[1]})`); hit = near(at[0] + w / 2, at[1] + h / 2); const yes = hit && (held || fixed); tap.setAttribute('display', yes && held ? 'inline' : 'none'); if (!yes) { lead.setAttribute('d', ''); return } tap.setAttribute('cx', hit.x); tap.setAttribute('cy', hit.y);
    lead.setAttribute('d', hit.hor ? `M${hit.x} ${hit.y}V${hit.y < at[1] ? at[1] : at[1] + h}` : `M${hit.x} ${hit.y}H${hit.x < at[0] ? at[0] : at[0] + w}`); lead.setAttribute('stroke-dasharray', held ? '5 5' : 'none');
  };
  const point = e => { const m = svg.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] };
  const drop = () => {
    held = null; g.classList.remove('held'); const c = [at[0] + w / 2, at[1] + h / 2]; hit = near(...c); const gap = wide ? 34 : 24; let t = null;
    if (hit) {
      const inside = t => t[0] >= 0 && t[1] >= top + 2 && t[0] + w <= V[0] && t[1] + h <= V[1] - 2, free = t => !block.some(b => t[0] < b[0] + b[2] + 12 && t[0] + w + 12 > b[0] && t[1] < b[1] + b[3] + 8 && t[1] + h + 8 > b[1]);
      const open = t => !runs.some(q => q.slice(1).some((b, i) => { const a = q[i]; return Math.min(a[0], b[0]) < t[0] + w + 8 && Math.max(a[0], b[0]) > t[0] - 8 && Math.min(a[1], b[1]) < t[1] + h + 8 && Math.max(a[1], b[1]) > t[1] - 8 }));
      const side = hit.hor ? c[1] <= hit.y : c[0] <= hit.x; for (let k = 0; k < 40 && !t; k++) for (const s of [side, !side]) for (const m of k ? [k * 9, -k * 9] : [0]) { const q = hit.hor ? [at[0] + m, s ? Math.min(at[1], hit.y - gap - h) : Math.max(at[1], hit.y + gap)] : [s ? Math.min(at[0], hit.x - gap - w) : Math.max(at[0], hit.x + gap), at[1] + m]; if (!t && inside(q) && free(q) && open(q) && near(q[0] + w / 2, q[1] + h / 2)) t = q }
    }
    fixed = !!t; goal = t || [...home]; if (fixed) log('PIT-1043 added and live'); show();
  };
  const show = () => { page.classList.toggle('placed', fixed); $('.home', bench).setAttribute('display', fixed || held ? 'inline' : 'none'); place.textContent = fixed ? 'Undo' : 'Place it for me'; note.textContent = fixed ? 'PIT-1043 is live. Range, alarms and history came with it.' : told; beat() };
  g.onpointerdown = e => { e.preventDefault(); g.setPointerCapture(e.pointerId); const p = point(e); held = [p[0] - at[0], p[1] - at[1]]; goal = null; fixed = false; g.classList.add('held'); $('.home', bench).setAttribute('display', 'inline'); put() };
  g.onpointermove = e => { if (!held) return; const p = point(e); at = [clamp(p[0] - held[0], -10, V[0] - w + 10), clamp(p[1] - held[1], top - 10, V[1] - h + 10)]; put() };
  g.onpointerup = g.onpointercancel = () => held && drop();
  place.onclick = () => { if (fixed) { fixed = false; goal = [...home]; log('PIT-1043 removed again') } else { fixed = true; goal = wide ? [850 - w / 2, 285 - 34 - h] : [178 - w / 2, 168 + 34]; log('PIT-1043 added and live') } show() };
  const beat = () => { N[1](inner); mark(inner, fixed ? alarmOf('PIT-1042') : null); if (!fixed) { set(vt, 'text', '- - -'); set(pt, 'display', 'none') } else set(pt, 'display', 'inline'); if (oldg) O[1](oldg); const [a, s] = fluid('h', vs[2], vs[3], val('LIT_1020') / 100); set(fa, 'd', a); set(fs, 'd', s) };
  benchUp = (tick, dt) => { if (goal) { const k = 1 - Math.exp(-dt * 13); at = at.map((v, i) => mix(v, goal[i], k)); if (Math.hypot(at[0] - goal[0], at[1] - goal[1]) < .3) { at = goal; goal = null } put() } if (tick) beat() };
  $('.home', bench).setAttribute('display', 'none'); put(); beat(); note.textContent = told; place.textContent = 'Place it for me'; page.classList.remove('placed');
}

/* ---------------------------------------------------------------- loop check: 4 to 20 mA on one end, the value on the other */
const wire = $('.wire'), dial = $('.turn input'), radio = $('.radio'), room = $('.room svg'), FIVE = [4, 8, 12, 16, 20], done = new Set(), WORDS = {4: 'Four milliamps.', 8: 'Eight milliamps.', 12: 'Twelve milliamps.', 16: 'Sixteen milliamps.', 20: 'Twenty milliamps.'};
{
  let ma = 12; const lbl = SYM.Analog({path: 'PIT_1043', meta: {...TAGS.PIT_1042, dec: 0}, quiet: true, read: () => clamp((ma - 4) / 16) * 1000}); room.innerHTML = lbl[0] + '<g class="bad" transform="translate(75 9) scale(.95)" display="none"><path d="M-3.3 -8H3.3L8 -3.3V3.3L3.3 8H-3.3L-8 3.3V-3.3Z" fill="#f5f5f7"/><text y="3.5" font-size="10.5" font-weight="800" text-anchor="middle">?</text></g>';
  $('.turn ol').innerHTML = FIVE.map(v => `<li style="--v:${(v - 3.2) / 17.6}"><i></i>${v}</li>`).join(''); const ticks = $$('.turn li');
  const turn = user => {
    let v = +dial.value; const near = FIVE.find(f => Math.abs(f - v) < .32); if (near) v = near; ma = v; dial.value = v; dial.style.setProperty('--v', (v - 3.2) / 17.6); set($('.field b'), 'text', v.toFixed(2)); const dead = v < 3.6 || v > 20.5, psi = Math.round(clamp((v - 4) / 16) * 1000), a4 = TAGS.PIT_1042, in4 = psi <= a4.LL ? 'LL' : psi <= a4.L ? 'L' : psi >= a4.HH ? 'HH' : psi >= a4.H ? 'H' : '', heard = {LL: ', low-low alarm', L: ', low alarm', H: ', high alarm', HH: ', high-high alarm', '': ''}[in4];
    lbl[1](room); $('.bad', room).setAttribute('display', dead ? 'inline' : 'none'); mark(room, dead ? null : {on: true, ack: true, p: in4 ? a4.al[in4][0] : 0}); if (dead) { set($('.v', room), 'text', '- - -') }
    if (near && user) { done.add(near); ticks[FIVE.indexOf(near)].classList.add('ok') }
    const all = done.size === 5; radio.innerHTML = dead ? `<span>${v < 3.6 ? 'I pulled the wire.' : 'More than twenty.'}</span><span>I lost you. Bad PV.</span>` : all && !wire.$done ? '<span>Last one?</span><span>All five good. That loop is checked. 490 to go.</span>' : `<span>${near ? WORDS[near] : `${v.toFixed(1)}, still turning.`}</span><span>${near ? `I see ${fmt(psi)} psig${heard}. Good.` : `I see ${fmt(psi)}.`}</span>`;
    if (all && !wire.$done) { wire.$done = true; log('PIT-1043 loop checked at 4, 8, 12, 16 and 20 mA') }
  };
  dial.oninput = () => turn(true); turn(false);
}

/* ---------------------------------------------------------------- shift handover: what you did, and what you leave open */
const hand = $('.hand'), chicago = () => { const c = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/Chicago'})); c.setHours(c.getHours() - 9); return c };
let days = 412; on('esd', () => { if (X.trip) days = 0 });
function handover() {
  const h = new Date().getHours(), g = chicago(), un = A.filter(a => !a.ack).length, open = [X.trip && `ESD-${X.trip} is still active.`, !loop.auto && 'LIC-1020 is in manual.', un && `${un} alarm${un > 1 ? 's' : ''} not acknowledged.`].filter(Boolean);
  $('header b', hand).textContent = `${h >= 6 && h < 18 ? 'Day' : 'Night'} shift`; $('header span', hand).textContent = `Gas day ${g.toLocaleDateString('en-US', {month: 'long', day: 'numeric'})}, hour ${g.getHours() + 1} of 24`;
  const L = book.slice(-9); $('ol', hand).innerHTML = L.length ? L.map(l => `<li><time>${hms(l.at)}</time>${l.text}</li>`).join('') : '<li class="none">Nothing happened. That is a good shift.</li>'; $('footer', hand).innerHTML = `<span>${open.length ? `<b>Open:</b> ${open.join(' ')}` : 'No open points.'}</span><span>${days} days without a trip</span>`;
  const body = `Hello Sai,\n\n${book.length ? 'I was on shift at your plant:\n' + book.map(l => `${hms(l.at)}  ${l.text}`).join('\n') : 'I was on shift at your plant, and nothing happened.'}\n\nAbout our own plant:\n\n`; $('#mail').href = `mailto:${MAIL.join('@')}?subject=${encodeURIComponent('Shift handover')}&body=${encodeURIComponent(body)}`;
}
['log', 'alarm', 'loop', 'esd'].forEach(w => on(w, handover));

/* ---------------------------------------------------------------- opening, rail, small things */
const hero = $('.hero'), feed = $('.feed'), start = $('.start'), xv = $('.start .st'), cue = $('span', start); let opened1 = false;
function line() { const r = hero.getBoundingClientRect(), b = $('.start .body').getBoundingClientRect(), y = b.top - r.top + b.height / 2; feed.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); $$('path', feed).forEach(p => p.setAttribute('d', `M0 ${y}H${r.width}`)) }
// the valve and the words below it follow the plant: open leads to the plant, closed leads to the shutdown
const valve = () => { const shut = X.trip === 1, t = shut ? 'Closed by ESD-1' : 'See the plant'; xv.textContent = shut ? 'CLOSED' : 'OPEN'; if (cue.textContent === t) return; cue.textContent = t; if (!calm) cue.animate([{opacity: 0}, {opacity: 1}], {duration: 500, easing: 'ease-out'}) };
on('esd', () => { if (opened1) valve() });
function openUp() { if (opened1) return; opened1 = true; page.classList.add('open'); log('XV-0001 opened'); xv.textContent = 'TRAVEL'; setTimeout(valve, 600) }
start.onclick = () => {
  if (opened1 && X.trip === 1) { $('#shutdown').scrollIntoView(); return }
  openUp(); if (calm) { stage.el.scrollIntoView(); return } const y0 = scrollY, y1 = stage.el.offsetTop + (stage.el.offsetHeight - innerHeight) * .235, t0 = performance.now(); let stop = false; const end = () => stop = true;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, end, {once: true, passive: true})); document.documentElement.style.scrollBehavior = 'auto';
  const go = t => { const k = clamp((t - t0 - 650) / 5200); if (stop || k >= 1) { document.documentElement.style.scrollBehavior = ''; return } scrollTo(0, mix(y0, y1, k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2)); requestAnimationFrame(go) }; requestAnimationFrame(go);
};
const rail = $('.rail'), secs = $$('main > section');
rail.innerHTML = secs.map(s => `<a href="#${s.id}" aria-label="${s.dataset.name}"><svg viewBox="0 0 16 22" aria-hidden="true"><path d="M2 2H14L2 20H14Z"/></svg><span>${s.dataset.name}</span></a>`).join(''); const stops = $$('a', rail);
function scrolled() {
  const y = scrollY, h = innerHeight; if (y > h * .06) openUp(); page.classList.toggle('past', y > stage.el.offsetTop + stage.el.offsetHeight - h * .5); secs.forEach((s, i) => stops[i].classList.toggle('on', i === 0 ? opened1 : s.offsetTop < y + h * .55));
  const n = stops.filter(s => s.classList.contains('on')).length, r = rail.getBoundingClientRect(), l = stops[Math.max(0, n - 1)].getBoundingClientRect(); rail.style.setProperty('--at', r.height ? ((l.top + 11 - r.top) / r.height).toFixed(3) : 0); where();
}
const trail = $('.trail'), clock = $('.clock'), PLACE = {shutdown: ['L2', 'Shutdown'], before: ['L2', 'Tank farm'], change: ['', 'Workbench'], check: ['L4', 'Loop check'], project: ['', 'The project'], record: ['', 'My record'], contact: ['', 'Shift handover']}; let here = '';
function where() {
  const y = scrollY + innerHeight * .5, s = [...secs].reverse().find(q => q.offsetTop <= y), p = s === stage.el ? (scrollY - stage.el.offsetTop) / (stage.el.offsetHeight - innerHeight) : 0, w = s === stage.el ? p < .12 ? null : p < .5 ? ['L2', 'Inlet'] : p < .72 ? ['L3', 'V-101'] : ['L4', 'LIC-1020'] : PLACE[s.id], k = w ? w.join(' ') : '';
  if (k === here) return; here = k; trail.innerHTML = w ? `<span>${w[0] ? `<i>${w[0]}</i>` : ''}${w[1]}</span>` : '';
}
const live = $('#live'), liveNote = $('#livenote'); live.href = `mailto:${MAIL.join('@')}?subject=${encodeURIComponent('Live demo of your SCADA project')}&body=${encodeURIComponent('Hello Sai,\n\nI would like to see your Ignition project live. These times suit me:\n\n')}`;
if (LIVE) fetch(new URL('/StatusPing', LIVE), {mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000)}).then(() => { live.href = LIVE; live.target = '_blank'; live.rel = 'noopener'; live.textContent = 'Open the live project'; liveNote.textContent = 'It is running right now. You can look at everything, and only I can operate it.' }).catch(() => { liveNote.textContent = 'The live project is not running right now. I start it for you, and you tell me what to do with the plant.' });
$$('.part > *').forEach(e => { e.classList.add('up'); if (e.tagName === 'H2') split(e) });
const seen = new IntersectionObserver(L => L.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.classList.add('in'); $$('dd[data-n]', e.target).forEach(d => { const n = +d.dataset.n, t0 = performance.now(); if (!n || calm) return; const f = t => { const k = clamp((t - t0) / 1500); d.textContent = fmt(n * (1 - (1 - k) ** 4)); k < 1 && requestAnimationFrame(f) }; requestAnimationFrame(f) }) }), {rootMargin: '0px 0px -2% 0px', threshold: .05}); $$('.up').forEach(e => seen.observe(e));

const eg = $('.eg'), EG = SYM.Analog({path: 'PIT_1011'}); eg.innerHTML = EG[0];

/* ---------------------------------------------------------------- clockwork */
const inView = e => { const r = e.getBoundingClientRect(); return r.bottom > -60 && r.top < innerHeight + 60 }; let last = performance.now(), tick = 0, look = 0, wideWas = null;
function size() { stage.fit(); line(); const w = `${strip.clientWidth > 720}${versus.clientWidth > 640}`; if (w !== wideWas) { wideWas = w; makeStrip(); makeBench(); makeVersus() } scrolled() }
function frame(t) {
  const lost = page.classList.contains('nocomm'), dt = clamp((t - last) / 1000, 0, .1); last = t; if (lost) { versusUp(dt); requestAnimationFrame(frame); return } T.now = Date.now() / 1000; step(dt); tick += dt; look += dt; const beat = tick > .5; if (beat) { tick = 0; keep(); if (A.some(a => !a.ack)) inStep(); face.up(); set(clock, 'text', hms(new Date())); if (inView(eg)) EG[1](eg); if (inView(versus)) tankUp() } else if (X.moving) face.up(); if (look > .15) { look = 0; watch() } follow();
  if (inView(stage.el)) stage.frame(beat, dt); if ((beat || X.moving || X.flame || X.trip) && inView(strip)) stripUp(); if (inView(bench)) benchUp(beat, dt); versusUp(dt); requestAnimationFrame(frame);
}
if (calm) page.classList.add('still'); size(); bar(); handover(); addEventListener('resize', size); addEventListener('scroll', scrolled, {passive: true}); document.fonts?.ready.then(line); setTimeout(line, 1900); requestAnimationFrame(frame);
addEventListener('offline', () => { page.classList.add('nocomm'); log('Communication lost, last values held') }); addEventListener('online', () => { page.classList.remove('nocomm'); log('Communication restored') });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});      // some browsers inside apps refuse this, the page works without it
})();
