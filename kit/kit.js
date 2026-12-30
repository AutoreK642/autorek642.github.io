/* Small helpers for the pages beside the first one. Nothing here talks to another server. */
window.KIT = (() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const fmt = (v, d = 0) => Number(v).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}), esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('still');
/* the shapes of the alarm priorities, so nobody depends on color alone */
const SHAPE = {1: ['M-7.5 -7.5H7.5V7.5H-7.5Z', 3.6, '#fff', '#ff3b30'], 2: ['M0 -9L9 7H-9Z', 4.8, '#000', '#ff9f0a'], 3: ['M0 9L9 -7H-9Z', 1.4, '#000', '#ffd60a'], 4: ['M0 -8A8 8 0 1 1 0 8A8 8 0 1 1 0 -8Z', 3.6, '#fff', '#bf5af2']};
const sign = (p, z = 18, on = true) => `<svg width="${z}" height="${z}" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SHAPE[p][0]}" fill="${on ? SHAPE[p][3] : 'none'}" stroke="${on ? '#000' : '#98989d'}" stroke-width="1.2"/><text y="${SHAPE[p][1]}" font-size="9.4" font-weight="800" text-anchor="middle" fill="${on ? SHAPE[p][2] : '#98989d'}">${p}</text></svg>`;
let bubble, gone;
function toast(t) { bubble ??= document.body.appendChild(Object.assign(document.createElement('div'), {className: 'toast'})); bubble.setAttribute('role', 'status'); bubble.textContent = t; requestAnimationFrame(() => bubble.classList.add('on')); clearTimeout(gone); gone = setTimeout(() => bubble.classList.remove('on'), 2600) }
async function copy(t, said = 'Copied') { try { await navigator.clipboard.writeText(t) } catch { const a = document.body.appendChild(Object.assign(document.createElement('textarea'), {value: t})); a.select(); document.execCommand('copy'); a.remove() } toast(said) }
async function share(text, url = location.href.split('#')[0]) { const all = {text, url}; if (navigator.share && matchMedia('(pointer: coarse)').matches) try { return await navigator.share(all) } catch (e) { if (e.name === 'AbortError') return } copy(text + '\n' + url, 'Copied. Paste it wherever you like') }
function save(name, data, type = 'text/plain') { const a = document.createElement('a'), b = data instanceof Blob ? data : new Blob([data], {type}); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
/* a file: dropped anywhere on the page, chosen, or pasted */
function files(box, take, pasted) {
  const input = $('input[type=file]', box), get = L => { const f = [...L || []][0]; if (f) take(f) }; let n = 0;
  input.addEventListener('change', () => { get(input.files); input.value = '' });
  addEventListener('dragenter', e => { e.preventDefault(); n++; box.classList.add('over') }); addEventListener('dragover', e => e.preventDefault());
  addEventListener('dragleave', () => { if (--n <= 0) { n = 0; box.classList.remove('over') } }); addEventListener('drop', e => { e.preventDefault(); n = 0; box.classList.remove('over'); get(e.dataTransfer.files) });
  addEventListener('paste', e => { if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return; const f = [...e.clipboardData?.files || []]; if (f.length) get(f); else pasted?.(e.clipboardData.getData('text')) });
}
/* remembers small things on this device only */
const keep = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }};
if (!window.top || window.top === window) console.log('%cYou opened the panel door.%c\nWiring is by hand, no framework, terminals are labeled.\nPlease close it again, dust gets in.', 'font: 600 15px -apple-system, sans-serif', 'font: 13px -apple-system, sans-serif; line-height: 1.6');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js');
if (!calm) {
  const words = e => { const w = e.textContent.split(/[ \n]+/).filter(Boolean); e.setAttribute('aria-label', w.join(' ')); e.innerHTML = w.map((t, i) => `<span class="w2" aria-hidden="true" style="--i:${i}">${esc(t)}</span>`).join(' ') }, S = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { S.unobserve(e.target); e.target.classList.add('in') } }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
  $$('.say h2, .feat h2, .text > h2').forEach(h => { words(h); S.observe(h) }); $$('.top .lead, .top .act, .top .kick, .say .lead, .say .act, .text > p, .text > ul, .feat p, .more li').forEach(e => { e.classList.add('rv'); e.style.setProperty('--i', [...e.parentElement.children].indexOf(e) % 4); S.observe(e) });
}
/* the headline of a sheet hangs in the line as on the first one */
const top1 = $('.top'), h1 = top1 && $('h1', top1); if (h1) {
  const w = SHEET.hollow(h1), a = SHEET.run('h', top1), b = SHEET.run('h', top1);
  const fit = () => { const T = top1.getBoundingClientRect(), f = parseFloat(getComputedStyle(h1).fontSize), t = Math.max(4, Math.round(f * .08)), A = w[0].getBoundingClientRect(), Z = w[w.length - 1].getBoundingClientRect(), y1 = A.top - T.top + f * .56, J = SHEET.joint(w[w.length - 1], top1), y2 = J.y, x2 = J.x, end = SHEET.timing(w, .26, f * 1.25); for (const e of [a, b]) { e.style.setProperty('--pw', t + 'px'); e.style.height = t + 'px' }
    Object.assign(a.style, {left: 0, top: y1 - t / 2 + 'px', width: A.left - T.left + f * .045 + 'px'}); Object.assign(b.style, {left: x2 + 'px', top: y2 - t / 2 + 'px', width: 'auto', right: 0}); a.style.setProperty('--t', '.14s'); a.style.setProperty('--d', '.12s'); b.style.setProperty('--d', end.toFixed(2) + 's'); b.style.setProperty('--t', '.32s') };
  fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit); SHEET.io.observe(top1); requestAnimationFrame(() => requestAnimationFrame(() => top1.classList.add('full'))) }
SHEET.saw('sheets', document.querySelector('link[rel=canonical]').href.split('/').filter(Boolean).pop());
/* the arrow at the end leads to the place on the first page that belongs to this one: always the same, see BACK in tools/pages.py */
$$('.more .branch').forEach(SHEET.tap);
return {$, $$, clamp, mix, fmt, esc, calm, SHAPE, sign, toast, copy, share, save, files, keep};
})();
