/* Hollow headlines that fill, and the switch for everything that is out of view */
const SHEET = (() => {
  'use strict';
  addEventListener('pageshow', () => setTimeout(() => document.documentElement.classList.add('here'), 900)); addEventListener('pagehide', () => document.documentElement.classList.remove('here'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still/.test(location.search);
  /* splits a headline into words. The gas needs its time for every word, as long as the word is */
  function hollow(h) { const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 1) return walk(c); if (c.nodeType !== 3 || !c.data.trim()) return; const f = document.createDocumentFragment(); c.data.split(/([ \n\t]+)/).forEach(w => { if (!w.trim() || /^[ \n\t]+$/.test(w)) return f.append(w && ' '); const s = document.createElement('span'); s.className = 'fw'; s.dataset.w = w; s.textContent = w; f.append(s) }); c.replaceWith(f) }); walk(h); return [...h.querySelectorAll('.fw')] }
  /* speed in widths of the headline's own letters, so a large screen does not take longer than a small one */
  function timing(words, start, em) { let t = start; for (const w of words) { const d = w.offsetWidth / em / 9.5; w.style.setProperty('--d', t.toFixed(3) + 's'); w.style.setProperty('--t', d.toFixed(3) + 's'); t += d } return t }
  /* the middle of the last sign of a headline, usually its full stop. The line leaves from there, behind the letter */
  const pen = document.createElement('canvas').getContext('2d');
  function joint(w, box) { const c = getComputedStyle(w), r = w.getBoundingClientRect(), b = box.getBoundingClientRect(), q = w.dataset.w.slice(-1), ls = parseFloat(c.letterSpacing) || 0; pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const m = pen.measureText(q), d = pen.measureText('.'), x0 = r.right - b.left - m.width - ls, base = r.top - b.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; return {x: x0 + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y: base - (d.actualBoundingBoxAscent - d.actualBoundingBoxDescent) / 2, r: (d.actualBoundingBoxRight + d.actualBoundingBoxLeft) / 2} }
  const run = (kind, box, css = {}) => { const e = document.createElement('i'); e.className = 'ppe ' + kind; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i></i>'; Object.assign(e.style, css); box.append(e); return e };
  const io = new IntersectionObserver(L => L.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)), {rootMargin: '80px'});
  const seen = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); e.target.querySelector('.ppe')?.classList.add('full'); seen.unobserve(e.target) } }), {rootMargin: '0px 0px -16% 0px'});
  const tap = t => { const r = run('h', t); t.prepend(r); if (calm) { t.classList.add('on'); r.classList.add('full') } else seen.observe(t); io.observe(t); if (!t.matches('.wide1') && !t.querySelector('.huge')) t.insertAdjacentHTML('beforeend', `<svg class="bow" viewBox="0 0 46 60" aria-hidden="true"><path d="M23 44V24M14 10H32V24H14Z"/><path class="bt" d="M5 34V54L41 34V54Z"/><text x="23" y="3" text-anchor="middle">XV-0001</text></svg>`) };
  /* pages somebody has opened in this visit, kept in this tab only: they get a check mark in the menu */
  const seenOf = () => { try { return JSON.parse(sessionStorage.getItem('line')) || {} } catch { return {} } }, saw = (kind, id) => { const o = seenOf(), L = o[kind] ||= []; if (!L.includes(id)) { L.push(id); try { sessionStorage.setItem('line', JSON.stringify(o)) } catch {} } };
  /* the menu. Without a script its link leads to the list of all sheets */
  const menu = document.getElementById('menu'); if (menu?.showModal) {
    const cols = menu.querySelector('.cols'), main = run('h', cols, {left: 'calc(var(--mx) * -1)', top: 0}); for (const c of cols.children) if (c.matches('.col')) run('v', c, {left: 0, top: 0, height: '30px'}); const pipes = [main, ...menu.querySelectorAll('.ppe.v')];
    const shut = () => { menu.close(); pipes.forEach(p => p.classList.remove('full')) }, open = e => { e.preventDefault(); if (menu.open) return; menu.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => pipes.forEach(p => p.classList.add('full')))) };
    document.querySelectorAll('a.menu').forEach(a => { a.setAttribute('role', 'button'); a.setAttribute('aria-haspopup', 'dialog'); a.addEventListener('click', open); a.addEventListener('keydown', e => { if (e.key === ' ') open(e) }) });
    menu.addEventListener('click', e => { const a = e.target.closest('a'); if (a ? a.origin === location.origin && a.pathname === location.pathname : !e.target.closest('.col') || e.target.closest('.shut')) shut(); if (a?.search === '?tour' && a.pathname === location.pathname && window.TOUR) { e.preventDefault(); TOUR.start() } });
    menu.addEventListener('close', () => pipes.forEach(p => p.classList.remove('full'))); addEventListener('pagehide', () => menu.open && shut());
  }
  return {calm, hollow, timing, joint, run, tap, io, seen: seenOf, saw};
})();
