/* Thirty seconds for somebody in a hurry: the first page shows itself. Any touch, key or turn of the wheel hands over to the visitor, right where the tour is */
window.TOUR = (() => {
'use strict';
const {$, clamp, mix, page, X, SAFE, ack, reset, act} = SITE, root = document.documentElement, LONG = 30; let t = 0, ready = true, last = 0, on = false, step = -1, from = 0;
const box = document.createElement('div'); box.className = 'tour'; box.hidden = true; box.innerHTML = '<i class="cut"></i><p class="cap3" role="status"></p><button class="stop" type="button">Stop<span class="lg">, I look around myself</span></button><div class="run3" aria-hidden="true"><i></i></div>'; document.body.append(box);
const cut = $('.cut', box), cap = $('.cap3', box), bar = $('.run3 i', box), jump = y => scrollTo({top: y, behavior: 'instant'}), at = (id, k = 0) => { const e = $(id); return e.offsetTop + (e.classList.contains('fits') ? innerHeight * .18 : k) }, plant = p => $('#plant').offsetTop + ($('#plant').offsetHeight - innerHeight) * p;
const say = s => { cap.classList.remove('in'); if (s) setTimeout(() => { cap.textContent = s; cap.classList.add('in') }, 170) }, show = (id, k) => { cut.classList.add('on'); setTimeout(() => { jump(at(id, k)); setTimeout(() => cut.classList.remove('on'), 60) }, 170) };
/* [second, what happens]. The scenes glide where the pipe goes on, and cut where it does not */
const S = [
  [0, () => { jump(0); act.openUp(); say('') }],
  [2.7, () => { from = scrollY; box.classList.add('far') }, k => jump(mix(from, plant(.24), k)), 2.6],
  [4.9, () => say('A gas plant, live in your browser. Gray, so all is well.')],
  [9.2, () => { show('#shutdown', 26); say('') }],
  [10, () => { if ((ready = !X.trip && SITE.steady())) act.press(); else say('You shut it down already. It needs a moment to come back.') }], [10.7, () => { if (ready) { act.press(); say('One push. Now there is color.') } }],
  [16.2, () => { act.wipe(100); show('#before'); say('Your old screen, rebuilt. Same plant, same tags.') }], [17.3, () => act.wipe(52)], [18.5, () => act.wipe(18)],
  [20.6, () => { show('#three'); say('There is more: three plants on one pipe,') }], [23.2, () => { show('#years'); say('and the same upset in five control rooms.') }],
  [25.6, () => { show('#record', innerHeight * .06); say(innerWidth > 760 ? 'Ignition Core certified, on site since 2024.' : '') }],
  [30, () => { show('#contact', 0); setTimeout(() => end(true), 420) }]];
let glide = null; const calmDown = () => { if (X.trip !== 1) return; if (X.age < SAFE) return setTimeout(calmDown, 700); if (X.latch) act.press(); ack(); reset() };
function frame(now) { if (!on) return; t += Math.min(.1, (now - last) / 1000); last = now; while (step + 1 < S.length && t >= S[step + 1][0]) { const q = S[++step]; q[1](); if (q[2]) glide = [q[0], q[2], q[3]] ; if (!on) return }
  if (glide) { const k = clamp((t - glide[0]) / glide[2]); glide[1](k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k >= 1) glide = null } bar.style.transform = `translateX(${(Math.min(1, t / LONG) - 1) * 100}%)`; if (t > 21.8 && X.trip === 1 && X.age >= SAFE) calmDown(); requestAnimationFrame(frame) }
const hands = ['wheel', 'touchstart', 'keydown', 'pointerdown'], mine = e => { if (e.type === 'keydown' && /^(Shift|Alt|Meta|Control|Tab)$/.test(e.key)) return; if (e.target.closest?.('.stop') && e.type !== 'wheel') { if (e.type === 'keydown' && e.key !== 'Escape') return; if (e.type !== 'keydown') return } end() };
function start() { if (on) return; t = 0; step = -1; glide = null; on = true; box.hidden = false; box.classList.remove('far'); page.classList.add('touring'); void box.offsetWidth; box.classList.add('in'); last = performance.now(); setTimeout(() => hands.forEach(h => addEventListener(h, mine, {passive: true, capture: true})), 60); requestAnimationFrame(frame) }
function end(done) { if (!on) return; on = false; hands.forEach(h => removeEventListener(h, mine, {capture: true})); page.classList.remove('touring'); box.classList.remove('in'); cut.classList.remove('on'); cap.classList.remove('in'); setTimeout(() => { if (!on) box.hidden = true }, 500); const r = $('#shutdown').getBoundingClientRect(); /* a plant that was shut down for the show starts up again, unless the visitor stands in front of it */ if (done) $('#contact .lead').innerHTML = 'That was thirty seconds. The whole plant is still up there, or hand over to&nbsp;me.'; if (done || r.bottom < 100 || r.top > innerHeight - 100) calmDown() }
$('.stop', box).onclick = () => end(); const half = $('#half'); half.onclick = start; if (act.calm) half.hidden = true;
if (/[?&]tour/.test(location.search)) { history.replaceState(null, '', location.pathname); if (!act.calm) addEventListener('load', () => setTimeout(start, 500)) }
return {start, end, on: () => on, t: () => t};
})();
