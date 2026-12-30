(() => {
'use strict';
const {$, $$, fmt, esc, files, toast, save, calm} = KIT; let R = null, name = '';
const one = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b || a + 's'}`, MANY = 100;
function read(text, from) {
  if (/^\s*</.test(text)) return toast('This is XML. Please export the tags as JSON'); let j; try { j = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { return toast('This file is not JSON. Was it cut off?') }
  if (!j || typeof j !== 'object' || !JSON.stringify(j).includes('"tagType"')) return toast('No Ignition tags in this file'); name = from; show(CHECK.run(j));
}
function show(r) {
  R = r; const {S, A, F} = r, on = A.filter(a => a.on), hit = new Set(F.filter(f => f.w < 3).flatMap(f => f.rows.map(x => x.a))), n = [...hit].filter(a => a.name).length, bad = F.filter(f => f.w === 1).length;
  $('#start').hidden = true; $('#result').hidden = false; $('#n').textContent = fmt(n);
  $('#head').textContent = !A.length ? 'No alarms in this file.' : !n ? 'Nothing stands out.' : `of ${one(A.length, 'alarm')} deserve a second look.`; $('#sub').textContent = `${one(S.tags, 'tag')}${S.devices ? `, ${one(S.devices, r.only ? 'template' : 'device')}` : ''}. ${bad ? `${one(bad, 'finding')} marked with a dot can't be right.` : A.length ? 'No limit contradicts another one.' : ''}`;
  $('.spread').innerHTML = CHECK.PRI.map(p => { const k = on.filter(a => a.p === p).length; return `<div style="--w:${on.length ? k / on.length : 0}"><b class="num">${fmt(k)}</b>${p}<i></i></div>` }).reverse().join(''); $('.spread').hidden = !on.length;
  const M = [...S.missing]; $('#lost').hidden = !M.length; $('#lost').innerHTML = M.length ? `The file does not contain ${one(M.length, 'template')}: ${M.slice(0, 5).map(t => `<code>${esc(t)}</code>`).join(', ')}${M.length > 5 ? ' and more' : ''}. Alarms inside them are missing here. Export <code>_types_</code> too.` : '';
  $('.list').innerHTML = F.map((f, i) => `<details class="w${f.w}${f.rows.length ? '' : ' none'}" data-i="${i}"><summary><span class="c">${f.rows.length ? fmt(f.rows.length) : ''}</span><div><h3>${f.title}</h3><p>${f.why}</p></div></summary><ol></ol></details>`).join('');
  $$('.list details').forEach(d => d.addEventListener('toggle', () => { const f = F[+d.dataset.i], o = $('ol', d); if (!d.open || o.children.length) return; o.innerHTML = f.rows.slice(0, MANY).map(x => `<li><code>${esc(x.a.path)}</code><span>${esc(x.t)}</span></li>`).join('') + (f.rows.length > MANY ? `<li class="rest">And ${fmt(f.rows.length - MANY)} more. "Save the list" has them all.</li>` : '') }));
  const first = $('.list details:not(.none)'); if (first) first.open = true; scrollTo({top: 0, behavior: 'instant'}); $('#result').scrollIntoView({block: 'start', behavior: calm ? 'instant' : 'smooth'});
}
const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v };
$('#csv').onclick = () => { save((name || 'tags').replace(/\.json$/i, '') + '-alarm-check.csv', '\uFEFF' + [['Finding', 'Tag', 'Alarm', 'Priority', 'Detail', 'Why'], ...R.F.flatMap(f => f.rows.length ? f.rows.map(x => [f.title, x.a.path, x.a.name, x.a.p, x.t, f.why]) : [[f.title, '', '', '', '', f.why]])].map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv'); toast('Saved') };
$('#print').onclick = () => { $$('.list details').forEach(d => d.open = true); setTimeout(print, 60) }; $('#again').onclick = () => { $('#result').hidden = true; $('#start').hidden = false; scrollTo({top: 0}) };
files($('.drop'), f => f.text().then(t => read(t, f.name)), t => read(t, 'tags')); $('#eg').onclick = () => read(JSON.stringify(CHECK.example()), 'example'); window.ALARMTEST = {read, get: () => R};
})();
