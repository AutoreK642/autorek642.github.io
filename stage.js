/* Stage: the inlet screen of the project under a camera that follows the scroll position, and the loop at the end of the zoom */
(() => {
'use strict';
const {$, $$, calm, clamp, mix, span, ease, fmt, set, on, tell, X, loop, mode, sett, A, SYM} = SITE;
const stage = $('#plant'), pin = $('.pin'), sheet = $('#sheet'), cam = $('#cam'), hour = $('#hour'), caps = $$('.cap'), grip = $('.grip'), am = $('.am'), look = $$('*', caps[1]), told = look.map(e => e.innerHTML), lead = $('h2', caps[0]), runs = lead.innerHTML;
let W = 0, H = 0, ring = 0, phone = false, frames = [], home = null, lastBuild = -1, shown = -1, end = null; const build = [];
const group = i => { const [h, up, quick] = SYM[i.k](i); const hot = i.k !== 'VesselLevel' && i.k !== 'OffPage'; return {html: `<g class="live mxt${hot ? ' hot' : ''}"${hot ? ` data-tag="${i.path}"` : ''} transform="translate(${i.b[0]} ${i.b[1]})">${hot ? `<rect class="hit" x="-4" y="-4" width="${i.b[2] + 8}" height="${i.b[3] + 8}" rx="7"/>` : ''}${h}</g>`, up, quick, i} };
const L = PLANT.live.map(group), under = L.filter(q => q.i.k === 'VesselLevel'), over = L.filter(q => q.i.k !== 'VesselLevel');
cam.innerHTML = under.map(q => q.html).join('') + `<g class="mxt">${PLANT.svg}</g>` + over.map(q => q.html).join('');
const nodes = $$('.live', cam), parts = [...under, ...over].map((q, n) => ({...q, g: nodes[n]})), focus = parts.find(q => q.i.path === 'LIC_1020');
/* one black sheet dims everything behind the label at the end of the zoom: cheaper than fading 45 groups */
const dark = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); for (const [k, v] of Object.entries({x: -3000, y: -3000, width: 8000, height: 8000, opacity: 0, 'pointer-events': 'none'})) dark.setAttribute(k, v); focus.g.classList.add('last'); cam.append(dark, focus.g);
{
  const first = e => { const m = /translate\((-?[\d.]+)/.exec(e.getAttribute('transform') || '') || /M\s*(-?[\d.]+)/.exec(e.getAttribute('d') || ''); return +(m ? m[1] : e.getAttribute('cx') || e.getAttribute('x') || 0) };
  const at = (e, from, len, kind) => { const a = from + clamp(first(e) / 1372) * .13; build.push({e, kind, a, b: a + len}) };
  const ends = $$('.pipe', cam).map(e => { at(e, .01, .07, 'draw'); return [...e.getAttribute('d').match(/-?[\d.]+/g).slice(-2).map(Number), build[build.length - 1].b] });
  // an arrow comes when its pipe has arrived
  $$('.head', cam).forEach(e => { const m = /translate\((-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(e.getAttribute('transform') || ''), p = m && ends.find(q => Math.hypot(q[0] - m[1], q[1] - m[2]) < 16); p ? build.push({e, a: p[2] - .012, b: p[2] + .008}) : at(e, .055, .03) });
  $$('.eq', cam).forEach(e => at(e, .02, .05)); $$('.g-text > *, .g-service > *, .g-leads > *', cam).forEach(e => at(e, .06, .05));
  parts.forEach(q => { if (/gathering trunk/i.test(q.i.text || '')) return; /* the line from the first page ends here, so this one is there from the start */ const v = q.i.k === 'VesselLevel', a = (v ? .03 : .06) + clamp(q.i.b[0] / 1372) * .13; build.push({e: q.g, a, b: a + (v ? .06 : .05)}) });
}
function fit() {
  const r = sheet.getBoundingClientRect(); W = r.width; H = r.height; phone = W / H < 1.05; sheet.setAttribute('viewBox', `0 0 ${W} ${H}`); hour.setAttribute('viewBox', `0 0 ${W} ${H}`); lastBuild = -1;
  const f = (p, cx, cy, w, h, sx, sy) => ({p, cx, cy, k: Math.min(W / w, H / h), sx, sy});
  frames = phone
    ? [f(0, 172, 215, 342, 477, .5, .34), f(.16, 575, 310, 400, 560, .5, .34), f(.30, 800, 300, 470, 640, .5, .36), f(.44, 800, 300, 470, 640, .5, .36), f(.56, 890, 345, 350, 480, .5, .36), f(.66, 890, 345, 350, 480, .5, .36), f(.77, 1030, 392, 158, 216, .5, .28), f(1, 1030, 392, 158, 216, .5, .28)]
    : [f(0, 700, 339, 1440, 890, .5, .425), f(.43, 700, 339, 1440, 890, .5, .425), f(.55, 890, 345, 860, 470, .63, .46), f(.66, 890, 345, 860, 470, .63, .46), f(.77, 1030, 392, 330, 190, .74, .43), f(1, 1030, 392, 330, 190, .74, .43)];
  shown = -1; { const r = ring; ring = 0; home = view(0); ring = r }
}
function view(p) {
  let j = 0; while (j < frames.length - 2 && p > frames[j + 1].p) j++; const a = frames[j], b = frames[j + 1], t = ease(span(p, a.p, b.p)), k = a.k * (b.k / a.k) ** t;
  let x = mix(a.sx, b.sx, t) * W - mix(a.cx, b.cx, t) * k, y = mix(a.sy, b.sy, t) * H - mix(a.cy, b.cy, t) * k, z = k;
  if (ring) { const near = span(p, .48, .58), q = 1 - (phone ? 0 : .088) * ring * (1 - near), foot = H * .768; z *= q; x = W / 2 + (x - W / 2) * q; y = foot + (y - foot) * q + (phone ? mix(W < 700 ? 84 : 46, W < 700 ? 34 : 0, span(p, .68, .77)) : 56 * near * (1 - span(p, .67, .76))) * ring }      // room for the alarm banner
  return {k: z, x, y};
}
const WHEN = [[.17, .22, .29, .33], [.34, .38, .44, .48], [.54, .59, .64, .68], [.77, .83, 2, 3]];
function draw(p, early = 0) {
  const c = view(p); SITE.stage.moved?.(c, home); cam.setAttribute('transform', `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) scale(${c.k.toFixed(4)})`);
  const q = Math.min(p + early, .32); if (q !== lastBuild) { lastBuild = q; for (const s of build) { const k = span(q, s.a, s.b); s.kind ? s.e.style.strokeDashoffset = 1 - k : s.e.style.opacity = k } }
  const veil = span(p, .70, .79) * .94; set(dark, 'opacity', veil.toFixed(3)); pin.classList.toggle('dimmed', veil > .4);
  let top = 0; caps.forEach((e, i) => { const [a, b, d, z] = WHEN[i], u = ease(span(p, a, b)), v = ease(span(p, d, z)), k = Math.min(u, 1 - v); e.style.opacity = k; e.style.filter = k < 1 && k > 0 ? `blur(${((1 - k) * 7).toFixed(1)}px)` : ''; e.style.transform = `translateY(${((1 - u) * 40 - v * 28).toFixed(1)}px)`; top = Math.max(top, k) });
  pin.style.setProperty('--veil', phone ? top : top * span(p, .5, .56)); end = {c, k: ease(span(p, .78, .89))}; pin.classList.toggle('ready', p > .88); trend();
}
/* the line of the last hour rides on the edge of the label. The dashed line is the setpoint, the handle SP moves it */
let scale = null, held = false, zoomed = 0;
function trend() {
  if (!end || !end.k) { hour.style.opacity = 0; scale = null; zoomed = 0; return } hour.style.opacity = 1;
  const {c, k} = end, [bx, by, bw, bh] = focus.i.b, x1 = phone ? Math.min(W * .86, c.x + (bx + bw - 7) * c.k) : c.x + bx * c.k - 1, foot = c.y + (by + bh) * c.k, mid = phone ? foot + H * .13 : c.y + (by + bh * .5) * c.k, far = Math.max(...loop.hist.map(h => Math.abs(h[0] - 48)), Math.abs(loop.sp - 48)), room = phone ? H * .1 : mid - (ring > .5 ? 122 : 76), want = Math.min(phone ? H * .0105 : bh * c.k * .046, room / Math.max(far, 1)), u = zoomed = zoomed ? mix(zoomed, want, .12) : want, y = v => mid - (v - 48) * u, N = loop.hist.length; scale = {mid, u, y, x1};
  let d = '', s = ''; loop.hist.forEach(([v, sp], i) => { const x = (x1 * i / (N - 1)).toFixed(1), q = i ? 'L' : 'M'; d += `${q}${x} ${y(v).toFixed(1)}`; if (i % 4 === 0 || i === N - 1) s += `${q}${x} ${y(sp).toFixed(1)}` });
  $('.pv', hour).setAttribute('d', d); $('.sp', hour).setAttribute('d', s); const dot = $('circle', hour); dot.setAttribute('cx', x1); dot.setAttribute('cy', y(loop.pv)); $('.leg', hour).setAttribute('d', phone ? `M${x1} ${y(loop.pv)}V${foot}` : ''); hour.style.clipPath = `inset(0 ${(100 - 100 * k - (k === 1 ? 5 : 0)).toFixed(2)}% 0 0)`;
  grip.style.transform = `translate(${phone ? 14 : Math.max(24, W * .07 - 60)}px, ${(y(loop.sp) - 17).toFixed(1)}px)`; set($('b', grip), 'text', loop.auto ? fmt(loop.sp, 1) : fmt(loop.op)); set($('i', grip), 'text', loop.auto ? 'SP' : 'OP'); set(grip, 'aria-valuenow', (loop.auto ? loop.sp : loop.op).toFixed(1)); set(grip, 'aria-label', loop.auto ? 'Setpoint of LIC-1020 in percent' : 'Output of LIC-1020 in percent');
  const ax = c.x + (bx + 94.5) * c.k, ay = c.y + (by + 3.6) * c.k; am.style.cssText = `left:${ax - 8}px;top:${ay - 8}px;width:${13.5 * c.k + 16}px;height:${11.4 * c.k + 16}px`;
}
const move = v => { sett(v); pin.classList.add('used') };
grip.onpointerdown = e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); held = loop.auto ? e.clientY - scale.y(loop.sp) : [e.clientY, loop.op]; grip.classList.add('held') };
grip.onpointermove = e => { if (held === false || !scale) return; if (loop.auto !== !Array.isArray(held)) return; move(loop.auto ? 48 + (scale.mid - (e.clientY - held)) / scale.u : held[1] + (held[0] - e.clientY) / 3) };
grip.onpointerup = grip.onpointercancel = () => { held = false; grip.classList.remove('held') };
grip.onkeydown = e => { const k = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key]; if (k) { e.preventDefault(); move(loop.auto ? loop.sp + k : loop.op + 5 * k) } };
am.onclick = () => mode(!loop.auto); on('loop', () => { am.setAttribute('aria-label', loop.auto ? 'LIC-1020 is in automatic. Switch to manual' : 'LIC-1020 is in manual. Switch to automatic'); focus.up(focus.g); { const d = $('.todo1'), t = loop.auto ? d.dataset.auto : d.dataset.manual; if (d.innerHTML !== t) d.innerHTML = t } set($('.cap .hint'), 'text', loop.auto ? $('.cap .hint').dataset.auto : $('.cap .hint').dataset.manual) });
/* the text of the second step tells the truth, whatever the plant does */
let bad = false; const mine = a => a.on && /^(PIT-10|LIT-1020)/.test(a.tag), truth = () => { lead.innerHTML = X.trip === 1 ? 'A gas plant. You shut&nbsp;it&nbsp;down.' : X.trip ? 'A gas plant. It shut itself&nbsp;down.' : runs; const n = !!X.trip || A.some(mine); if (n === bad) return; bad = n; const first = A.find(a => a.first) || A.find(mine); if (n) { look[0].innerHTML = 'Look for color. There&nbsp;it&nbsp;is.'; look[1].innerHTML = `${first.tag} came first. You knew where to look before you read a&nbsp;word.` } else look.forEach((e, i) => e.innerHTML = told[i]) }; on('alarm', truth); on('esd', truth);
on('alarm', () => parts.forEach(q => q.up && q.up(q.g)));

let smooth = null, soon = 0;
SITE.stage = {fit, camera: () => ({now: view(Math.max(0, shown)), home}), calm, el: stage, frame(beat, dt) {
  const p = calm ? .3 : clamp((scrollY - stage.offsetTop) / (stage.offsetHeight - innerHeight)), e0 = calm ? 0 : clamp((scrollY - stage.offsetTop) / innerHeight + .62, 0, .62) * .2; smooth = smooth === null || Math.abs(p - smooth) > .3 || calm ? p : Math.abs(p - smooth) < 2e-5 ? p : mix(smooth, p, 1 - Math.exp(-dt * 13));
  const want = document.body.classList.contains('ringing') ? 1 : 0, was = ring; ring = Math.abs(want - ring) < .002 || calm ? want : mix(ring, want, 1 - Math.exp(-dt * 7)); const moved = smooth !== shown || ring !== was || Math.abs(e0 - soon) > 1e-4; if (moved) soon = mix(soon, e0, 1 - Math.exp(-dt * 13)); if (moved) { shown = smooth; draw(smooth, soon) } if (beat || X.moving) for (const q of parts) if (q.up && (beat || q.quick)) q.up(q.g); if (!moved && end && end.k) { trend(); focus.up(focus.g) }
}};
for (const q of parts) q.up && q.up(q.g);
})();
