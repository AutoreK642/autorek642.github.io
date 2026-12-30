/* How loud is a screen: counts colorful points, finds where the eye goes first, and shows the screen in gray. All of it on this computer. */
(() => {
'use strict';
const {$, $$, clamp, fmt, save, files, toast, calm} = KIT;
const FAM = [['Red', 29, '#ff3b30'], ['Orange', 64, '#ff9f0a'], ['Yellow', 104, '#ffd60a'], ['Green', 146, '#30d158'], ['Cyan', 198, '#64d2ff'], ['Blue', 260, '#0a84ff'], ['Purple', 322, '#bf5af2']], EDGE = [45, 82, 122, 170, 225, 292, 345], LIN = Float32Array.from({length: 256}, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4);
const srgb = y => Math.round(255 * (y <= .0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - .055)), SOFT = .055, now = $('.now'), then = $('.then'); let M = null;

/* one pass over the picture: chroma and color family of every point (OKLab, so that yellow and blue are judged as the eye does) */
function measure(img) {
  const k = Math.min(1, 1600 / img.width), W = Math.max(2, Math.round(img.width * k)), H = Math.max(2, Math.round(img.height * k)); now.width = then.width = W; now.height = then.height = H;
  const g = now.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); const px = g.getImageData(0, 0, W, H).data, N = W * H, A = new Float32Array(N), B = new Float32Array(N), Y = new Float32Array(N), hist = new Uint32Array(64);
  /* a photo of a dark monitor is judged as if it had been taken brighter */
  const lum = new Uint32Array(256); for (let j = 0; j < px.length; j += 28) lum[Math.max(px[j], px[j + 1], px[j + 2])]++; let seen = 0, w = 255; while (w > 24 && (seen += lum[w]) < px.length / 28 * .005) w--; const gain = Math.min(3, 1 / LIN[w]);
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    const r = LIN[px[j]] * gain, gr = LIN[px[j + 1]] * gain, b = LIN[px[j + 2]] * gain, l = Math.cbrt(.4122214708 * r + .5363325363 * gr + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * gr + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * gr + .6299787005 * b);
    A[i] = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s; B[i] = .0259040371 * l + .7827717662 * m - .808675766 * s; Y[i] = (.2126 * r + .7152 * gr + .0722 * b) / gain; hist[Math.min(63, Math.cbrt(Y[i]) * 64 | 0)]++;
  }
  /* neighbors are averaged, so the noise of a photo and the colored edges of letters don't count */
  const a = blur(A, W, H), b = blur(B, W, H), fam = new Int8Array(N).fill(-1), loud = new Float32Array(N), n = new Uint32Array(7); let all = 0;
  for (let i = 0; i < N; i++) { const c = Math.hypot(a[i], b[i]); if (c < SOFT) continue; let h = Math.atan2(b[i], a[i]) * 57.29578; if (h < 0) h += 360; let f = EDGE.findIndex(e => h < e); if (f < 0) f = 0; fam[i] = f; n[f]++; all++; loud[i] = clamp((c - SOFT) / .13) * (.4 + .6 * Math.cbrt(Y[i])) }
  let top = 0; hist.forEach((v, i) => { if (v > hist[top]) top = i });
  return {W, H, N, px, Y, fam, loud, n, share: all / N, back: ((top + .5) / 64) ** 3, spots: spots(loud, W, H)};
}
function blur(v, W, H) { const t = new Float32Array(v.length), o = new Float32Array(v.length); for (let y = 0; y < H; y++) for (let x = 0, i = y * W; x < W; x++, i++) t[i] = (v[x ? i - 1 : i] + v[i] + v[x < W - 1 ? i + 1 : i]) / 3; for (let i = 0; i < v.length; i++) o[i] = (t[i < W ? i : i - W] + t[i] + t[i >= v.length - W ? i : i + W]) / 3; return o }
/* where strong color stands out from its surroundings: up to three places */
function spots(loud, W, H) {
  const z = Math.max(4, Math.round(W / 96)), w = Math.ceil(W / z), h = Math.ceil(H / z), I = new Float64Array((w + 1) * (h + 1)), cell = new Float32Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cell[(y / z | 0) * w + (x / z | 0)] += loud[y * W + x] / z / z;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) I[(y + 1) * (w + 1) + x + 1] = cell[y * w + x] + I[y * (w + 1) + x + 1] + I[(y + 1) * (w + 1) + x] - I[y * (w + 1) + x];
  const box = (x, y, r) => { const a = Math.max(0, x - r), b = Math.max(0, y - r), c = Math.min(w, x + r + 1), d = Math.min(h, y + r + 1); return (I[d * (w + 1) + c] - I[b * (w + 1) + c] - I[d * (w + 1) + a] + I[b * (w + 1) + a]) / ((c - a) * (d - b)) };
  const L = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = box(x, y, 2) - .55 * box(x, y, 8); if (s > .05) L.push([s, x, y]) } L.sort((a, b) => b[0] - a[0]);
  const out = []; for (const [s, x, y] of L) { if (out.every(o => Math.hypot(o.cx - x, o.cy - y) > 12)) out.push({s, cx: x, cy: y, x: (x + .5) * z / W, y: (y + .5) * z / H}); if (out.length === 3) break } return out;
}
function paint(keep) {
  const g = then.getContext('2d'), im = g.createImageData(M.W, M.H), o = im.data, {px, Y, fam, loud, back} = M;
  for (let i = 0, j = 0; i < M.N; i++, j += 4) { o[j + 3] = 255; const f = fam[i]; if (f >= 0 && keep[f]) { o[j] = px[j]; o[j + 1] = px[j + 1]; o[j + 2] = px[j + 2]; continue } let y = Y[i]; if (f >= 0) { const l = Math.cbrt(y), b = Math.cbrt(back), k = .42 * Math.min(1, loud[i] * 1.4); y = (l + (b - l) * k) ** 3 } o[j] = o[j + 1] = o[j + 2] = srgb(y) } g.putImageData(im, 0, 0);
}
const WORD = [[.012, 'Quiet.', 'Somebody has thought about this screen. When color shows up here, it means something.'], [.06, 'Nearly quiet.', 'A little color is left. Does every bit of it mean that somebody has to act?'], [.18, 'A bit loud.', 'Color is used for decoration here. An alarm has to compete with it.'], [.4, 'Loud.', 'So much color is on this screen that an alarm is one spot among many.'], [2, 'This one shouts.', 'Nearly everything wants to be seen first. So nothing is.']];
let keep = [], shown = 0;
function show(img, alarm) {
  M = measure(img); const there = FAM.map((f, i) => ({i, f, s: M.n[i] / M.N})).filter(x => x.s > .0004).sort((a, b) => b.s - a.s); keep = FAM.map((_, i) => alarm ? alarm.keep.includes(i) : i < 3);
  const ar = M.W / M.H; $('.seen').style.setProperty('--ar', ar.toFixed(3)); $('#start').hidden = true; $('#result').hidden = false; const [, head, line] = WORD.find(w => M.share < w[0]); $('.verdict h2').textContent = head; $('.verdict .lead').textContent = `${line} ${there.length > 2 ? `There are ${there.length} different colors.` : ''}`; count(M.share * 100);
  $('.fam').innerHTML = there.map(x => `<button class="chip" aria-pressed="${keep[x.i]}" data-i="${x.i}"><i style="background:${x.f[2]}"></i>${x.f[0]} <small>${x.s < .01 ? 'under 1' : fmt(x.s * 100)}%</small></button>`).join(''); $('.which').hidden = !there.length; $$('.fam button').forEach(b => b.onclick = () => { const i = +b.dataset.i; keep[i] = !keep[i]; b.setAttribute('aria-pressed', keep[i]); then.animate?.([{opacity: .25}, {opacity: 1}], {duration: calm ? 0 : 420, easing: 'ease-out'}); paint(keep) });
  $('.spots').innerHTML = (M.spots.length > 1 ? `<svg viewBox="0 0 ${(100 * ar).toFixed(1)} 100" preserveAspectRatio="none"><path pathLength="1" d="${M.spots.map((s, i, A) => { const x = s.x * 100 * ar, y = s.y * 100, b = A[i - 1], bx = b && b.x * 100 * ar; return i ? `Q${((x + bx) / 2).toFixed(1)} ${(Math.min(y, b.y * 100) - 9 - Math.abs(x - bx) * .1).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}` }).join('')}"/></svg>` : '') + M.spots.map((s, i) => `<b style="left:${s.x * 100}%;top:${s.y * 100}%;--i:${i}"><i>${i + 1}</i></b>`).join('');
  const hit = alarm && M.spots.findIndex(s => Math.hypot((s.x - alarm.x) * M.W, (s.y - alarm.y) * M.H) < M.W * .075);
  $('.first').textContent = !M.spots.length ? '' : alarm ? hit === 0 ? `Your eye goes to place 1 first, and that is the alarm: ${alarm.text}.` : `Something is wrong on this screen: ${alarm.text}. ${hit > 0 ? `It is only place ${hit + 1}.` : 'It is not even among the three places the eye goes to first.'} Move the line to the left and look again.` : M.spots.length > 1 ? 'The rings show where the eye goes first. Is the most important thing on this screen among them?' : 'The ring shows where the eye goes first. Is that the most important thing on this screen?';
  paint(keep); slide(calm ? 50 : 100); if (!calm) { let t0; const id = ++shown, go = t => { if (id !== shown) return; t0 ??= t; const p = clamp((t - t0 - 1500) / 1500); slide(100 - 50 * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(go) }; requestAnimationFrame(go) }
  $('#result').scrollIntoView({block: 'start', behavior: calm ? 'instant' : 'smooth'});
}
function count(v) { const e = $('.pct'), d = v < 10 ? 1 : 0; if (calm) return e.textContent = fmt(v, d); let t0; const go = t => { t0 ??= t; const p = clamp((t - t0) / 1100); e.textContent = fmt(v * (1 - (1 - p) ** 4), d); if (p < 1) requestAnimationFrame(go) }; requestAnimationFrame(go) }
const line = $('.cmp input'), slide = v => { $('.cmp').style.setProperty('--x', v + '%'); line.value = v }; line.addEventListener('input', () => { shown++; slide(+line.value) });
const read = (src, alarm) => { const i = new Image(); i.onload = () => show(i, alarm); i.onerror = () => toast('This file is not a picture that the browser can read'); i.src = src };
const take = f => { if (!f.type.startsWith('image/')) return toast('Please choose a picture'); read(URL.createObjectURL(f)) };
files($('.drop'), take);
$('.eg3').innerHTML = LOUD.map((e, i) => `<button data-i="${i}"><img src="${e.src}" alt="">${e.name}</button>`).join(''); $$('.eg3 button').forEach(b => b.onclick = () => { const e = LOUD[+b.dataset.i]; read(e.src, e.alarm) });
$('#again').onclick = () => { shown++; $('#result').hidden = true; $('#start').hidden = false; scrollTo({top: 0, behavior: calm ? 'instant' : 'smooth'}) };
/* both versions in one picture, for sharing */
$('#save').onclick = () => {
  const {W, H} = M, side = W / H < 1.2, c = document.createElement('canvas'), g = c.getContext('2d'), m = Math.round(W * .03), z = Math.round(Math.max(18, W * .022)), foot = z * 3.4; c.width = side ? 2 * W + 3 * m : W + 2 * m; c.height = (side ? H + 2 * m : 2 * H + 3 * m) + foot; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(now, m, m); g.drawImage(then, side ? W + 2 * m : m, side ? m : H + 2 * m);
  g.fillStyle = '#f5f5f7'; g.font = `600 ${z * 1.25}px -apple-system, "Segoe UI", Arial`; g.textBaseline = 'middle'; const y = c.height - foot * .56, t = `${fmt(M.share * 100, M.share < .1 ? 1 : 0)}% of this screen is in color.`; g.fillText(t, m, y); g.font = `400 ${z}px -apple-system, "Segoe UI", Arial`; g.fillStyle = '#98989d'; g.textAlign = 'right'; g.fillText('autorek642.github.io/loud', c.width - m, y);
  c.toBlob(b => { save('how-loud-is-my-screen.png', b); toast('Saved') });
};
window.LOUDTEST = {show: read, get: () => M && {share: M.share, n: [...M.n].map(v => v / M.N), spots: M.spots}};
})();
