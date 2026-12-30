/* Reads an Ignition tag export (JSON) and looks for alarms that deserve a second look. General rules, no server. */
globalThis.CHECK = (() => {
'use strict';
const PRI = ['Diagnostic', 'Low', 'Medium', 'High', 'Critical'], NUM = /^(Float|Int|Double|Long)/, LIMIT = /^(AboveValue|BelowValue)$/, bound = v => v && typeof v === 'object' && 'bindType' in v, low = t => String(t).toLowerCase();
/* a tiny reader for the conditions people write into "enabled": names in braces with and, or, not. Nothing is executed */
function logic(t, look) {
  const T = t.match(/\{[^}]*\}|&&|\|\||!=|[!()]|true|false|[^\s]+/gi) || []; let i = 0;
  const or = () => { let a = and(); while (T[i] === '||') { i++; const b = and(); a = a === true || b === true ? true : a === false && b === false ? false : undefined } return a }, and = () => { let a = not(); while (T[i] === '&&') { i++; const b = not(); a = a === false || b === false ? false : a === true && b === true ? true : undefined } return a };
  const not = () => { if (T[i] === '!') { i++; const a = not(); return a === undefined ? a : !a } if (T[i] === '(') { i++; const a = or(); if (T[i++] !== ')') throw 0; return a } const x = T[i++]; if (x === undefined) throw 0; if (/^(true|false)$/i.test(x)) return low(x) === 'true'; if (x[0] !== '{') throw 0; const v = look(x.slice(1, -1)); return v === undefined ? v : v === true || v === 1 || low(v) === 'true' };
  try { const v = or(); return i === T.length ? v : undefined } catch { return undefined }
}
function merge(a, b) {      // a: from the type, b: what the instance changes
  const o = {...a, ...b, parameters: {...a.parameters, ...b.parameters}}, by = (x, y, f) => { const m = new Map((x || []).map(t => [low(t.name), t])); (y || []).forEach(t => m.set(low(t.name), m.has(low(t.name)) ? f(m.get(low(t.name)), t) : t)); return [...m.values()] };
  for (const k in b.parameters) o.parameters[k] = {...a.parameters?.[k], ...(typeof b.parameters[k] === 'object' ? b.parameters[k] : {value: b.parameters[k]})};
  o.tags = by(a.tags, b.tags, merge); o.alarms = by(a.alarms, b.alarms, (x, y) => ({...x, ...y})); return o;
}
function run(data) {
  const roots = Array.isArray(data) ? data : [data], types = new Map(), S = {tags: 0, devices: 0, templates: 0, missing: new Set(), analog: 0}, A = [], bare = [];
  const gather = (n, p) => { for (const c of n.tags || []) { const q = p ? p + '/' + c.name : c.name; if (c.tagType === 'UdtType') { types.set(low(q), c); S.templates++ } else if (c.tagType === 'Folder') gather(c, q) } }, find = n => { if (n.name === '_types_') gather(n, ''); else (n.tags || []).forEach(find) }; roots.forEach(find);
  const whole = (n, deep = 0) => { if (!n.typeId || deep > 12) return n; const t = types.get(low(n.typeId).replace(/^.*_types_\//, '')); if (!t) { S.missing.add(n.typeId); return n } const m = merge(whole(t, deep + 1), n); m.typeId = n.typeId; return m };
  const only = roots.every(r => { let any = false; (function go(n) { if (n.tagType !== 'UdtType' && n.name !== '_types_') { if (/^(UdtInstance|AtomicTag)$/.test(n.tagType)) any = true; (n.tags || []).forEach(go) } })(r); return !any });      // a file with templates alone
  function walk(n, p, par, sib, params) {
    if (n.name === '_types_' && !only) return; const q = n.name ? (p ? p + '/' : '') + n.name : p;
    if (n.tagType === 'UdtInstance' || n.tagType === 'UdtType') { const m = whole(n); S.devices++; params = {...params}; for (const k in m.parameters) params[k] = m.parameters[k]?.value ?? m.parameters[k]; params.InstanceName = n.name; const b = bare.length, a = A.length; (m.tags || []).forEach(c => walk(c, q, m, m.tags, params)); if (bare.length > b) { bare.length = b; if (A.length === a) bare.push(q) } return }      // a device counts once, and only when none of its tags has an alarm
    if (n.tags && n.tagType !== 'AtomicTag') { n.tags.forEach(c => walk(c, q, n, n.tags, params)); return } if (n.tagType !== 'AtomicTag' && !n.dataType && !n.alarms) return;
    S.tags++; const num = NUM.test(n.dataType || 'Int4') && !n.enumeration, real = /^(Float|Double)/.test(n.dataType || ''), L = (n.alarms || []).map(a => one(a, n, q, sib, params, num, real)); if (num && (n.engUnit || n.engHigh !== undefined || real) && n.valueSource !== 'memory' && n.valueSource !== 'expr') { S.analog++; if (!L.length) bare.push(q) } A.push(...L);
  }
  function one(a, n, path, sib, params, num, real) {
    const look = r => { r = r.trim(); let m; if (m = /^\[\.\]([^/]+)$/.exec(r)) { const t = (sib || []).find(x => low(x.name) === low(m[1])); if (!t) return undefined; return bound(t.value) ? get(t.value) : /^(opc|expr|query|reference|derived)$/.test(t.valueSource || '') ? undefined : t.value } return params && r in params ? get(params[r]) : undefined };
    const get = v => { if (!bound(v)) return v; const t = String(v.value ?? v.binding ?? ''); if (v.bindType === 'Tag') return look(t); if (v.bindType === 'Parameter' || /^\{[^{}]+\}$/.test(t)) return look(t.replace(/^\{|\}$/g, '')); return undefined };
    const some = v => bound(v) || v !== undefined && v !== null && String(v).trim() !== '', on = a.enabled === undefined ? true : bound(a.enabled) ? logic(String(a.enabled.value), look) ?? get(a.enabled) ?? true : a.enabled !== false, pr = a.priority === undefined ? 'Low' : get(a.priority);
    const p = typeof pr === 'number' ? PRI[pr] : PRI.find(x => low(x) === low(pr)), sp = a.setpointA === undefined ? undefined : get(a.setpointA), eng = k => n[k] === undefined ? undefined : get(n[k]);
    return {path, name: a.name || 'Alarm', mode: a.mode || 'Equality', on: on !== false && on !== 0, p, sp: sp === undefined || sp === '' || isNaN(sp) ? undefined : +sp, given: a.setpointA !== undefined, fixed: a.setpointA !== undefined && !bound(a.setpointA), ondelay: bound(a.timeOnDelaySeconds) ? 1 : +a.timeOnDelaySeconds || 0, off: bound(a.timeOffDelaySeconds) ? 1 : +a.timeOffDelaySeconds || 0, dead: bound(a.deadband) ? 1 : +a.deadband || 0, text: some(a.label) || some(a.displayPath) || some(a.notes), ack: a.ackMode || 'Manual', num, real, lo: eng('engLow'), hi: eng('engHigh'), unit: bound(n.engUnit) ? '' : n.engUnit || ''};
  }
  roots.forEach(r => walk(r, '', null, null, {})); return {S, A, bare, only, F: judge(A, bare)};
}
const val = a => a.sp === undefined ? '' : `${a.sp}${a.unit ? ' ' + a.unit : ''}`;
function judge(A, bare) {
  const F = [], add = (id, w, title, why, rows, all) => rows.length && F.push({id, w, title, why, rows, all: !!all}), on = A.filter(a => a.on), lim = on.filter(a => LIMIT.test(a.mode)), tags = new Map(); on.forEach(a => tags.set(a.path, [...tags.get(a.path) || [], a])); const R = a => PRI.indexOf(a.p);
  const cross = [], step = [], twin = []; for (const L of tags.values()) { const U = L.filter(a => a.mode === 'AboveValue' && a.sp !== undefined).sort((a, b) => a.sp - b.sp), D = L.filter(a => a.mode === 'BelowValue' && a.sp !== undefined).sort((a, b) => b.sp - a.sp);
    if (U.length && D.length && D[0].sp >= U[0].sp) cross.push({a: D[0], t: `${D[0].name} below ${val(D[0])}, ${U[0].name} above ${val(U[0])}`}); for (const Q of [U, D]) for (let i = 1; i < Q.length; i++) if (Q[i].sp === Q[i - 1].sp) twin.push({a: Q[i], t: `${Q[i - 1].name} and ${Q[i].name} both at ${val(Q[i])}`}); else if (R(Q[i]) >= 0 && R(Q[i - 1]) > R(Q[i])) step.push({a: Q[i], t: `${Q[i - 1].name} at ${val(Q[i - 1])} is ${Q[i - 1].p}, ${Q[i].name} at ${val(Q[i])} only ${Q[i].p}`}) }
  add('cross', 1, 'Always in alarm', 'The low limit is above the high limit. One of the two is always active.', cross);
  add('never', 1, 'Can never come', 'The limit lies outside the range of the measurement, so the value never gets there.', lim.filter(a => a.sp !== undefined && a.hi !== undefined && (a.mode === 'AboveValue' ? a.sp >= a.hi : a.sp <= (a.lo ?? 0))).map(a => ({a, t: `${a.name} at ${val(a)}, range ${a.lo ?? 0} to ${a.hi}`})));
  const same = new Map(); lim.filter(a => a.fixed && a.sp !== undefined).forEach(a => { const k = a.mode + a.sp; same.set(k, [...same.get(k) || [], a]) }); for (const L of same.values()) if (L.length >= 5 && L.length > lim.length * .5) add('same', 1, 'The same limit everywhere', `${L.length} alarms have the limit ${L[0].sp}. That looks like a value nobody has set yet.`, L.map(a => ({a, t: `${a.name} at ${val(a)}`})));
  add('equal', 1, 'Compares a measurement with one exact number', 'A measured value hardly ever hits a number exactly, so this alarm will rarely come.', on.filter(a => a.real && a.mode === 'Equality').map(a => ({a, t: `${a.name} when equal to ${a.sp ?? 0}`})));
  add('zero', 1, 'No limit set', 'Without a limit Ignition takes 0.', lim.filter(a => !a.given).map(a => ({a, t: a.name})));
  add('chatter', 2, 'Can chatter', 'No delay and no deadband. When the value moves around the limit, the alarm comes and goes and fills the list.', lim.filter(a => a.num && !a.ondelay && !a.off && !a.dead).map(a => ({a, t: `${a.name}${a.sp === undefined ? '' : ' at ' + val(a)}`})));
  add('step', 2, 'The worse alarm has the lower priority', 'The limit further out should not be less important than the one before it.', step); add('twin', 2, 'Two alarms at the same limit', 'Both come at the same moment and say the same thing.', twin);
  add('text', 2, 'Says nothing', 'No label, no display path, no notes. The operator sees a name and has to know what it means.', on.filter(a => !a.text).map(a => ({a, t: a.name})));
  add('auto', 2, 'Important, but nobody has to acknowledge it', 'High and Critical alarms that acknowledge themselves can come and go unseen.', on.filter(a => R(a) >= 3 && a.ack !== 'Manual').map(a => ({a, t: `${a.name}, ${a.p}, acknowledge: ${a.ack}`})));
  const n = PRI.map(p => on.filter(a => a.p === p).length), known = n.reduce((a, b) => a + b, 0), top = Math.max(...n), urgent = n[3] + n[4];
  if (known >= 10 && top / known > .9 && n[1] !== top) F.push({id: 'flat', w: 2, title: 'All equally important', why: `${Math.round(top / known * 100)}% of the alarms have the priority ${PRI[n.indexOf(top)]}. When many come at once, nobody knows where to start.`, rows: []});
  else if (known >= 20 && urgent / known > .2) F.push({id: 'urgent', w: 2, title: 'Too many urgent alarms', why: `${Math.round(urgent / known * 100)}% are High or Critical. A common guide is about 5% high, 15% medium and 80% low.`, rows: on.filter(a => R(a) >= 3).map(a => ({a, t: `${a.name}, ${a.p}`}))});
  add('off', 3, 'Switched off', 'Is there a reason written down for each, and somebody who looks at them again?', A.filter(a => !a.on).map(a => ({a, t: a.name}))); add('bare', 3, 'Measurements without any alarm', 'Often right: not everything needs one. Is it on purpose?', bare.map(p => ({a: {path: p}, t: ''})));
  return F.sort((a, b) => a.w - b.w || b.rows.length - a.rows.length);
}
/* an invented export with known mistakes, for trying it out and for the test */
function example() {
  const al = (name, mode, sp, priority, o = {}) => ({name, mode, setpointA: sp, priority, ackMode: 'Manual', timeOnDelaySeconds: 5, timeOffDelaySeconds: 2, label: {bindType: 'Parameter', value: '{Text}'}, ...o}), T = (n, lo, hi, u, alarms, o = {}) => ({name: n, tagType: 'AtomicTag', dataType: 'Float4', valueSource: 'opc', engLow: lo, engHigh: hi, engUnit: u, alarms, ...o});
  const type = {name: 'Transmitter', tagType: 'UdtType', parameters: {Text: {dataType: 'String', value: ''}}, tags: [{...T('PV', 0, 100, '%', [al('HH', 'AboveValue', 90, 'High'), al('H', 'AboveValue', 80, 'Medium'), al('L', 'BelowValue', 20, 'Medium'), al('LL', 'BelowValue', 10, 'High')])}, {name: 'Fault', tagType: 'AtomicTag', dataType: 'Boolean', valueSource: 'opc', alarms: [{name: 'Fault', mode: 'Equality', setpointA: 1, priority: 'Low', timeOnDelaySeconds: 10, label: 'Transmitter fault'}]}]};
  const dev = (n, text, lo, hi, u, sp, o = {}) => ({name: n, tagType: 'UdtInstance', typeId: 'Transmitter', parameters: {Text: {dataType: 'String', value: text}}, tags: [{name: 'PV', tagType: 'AtomicTag', engLow: lo, engHigh: hi, engUnit: u, alarms: ['HH', 'H', 'L', 'LL'].map((k, i) => ({name: k, setpointA: sp[i], ...(o[k] || {})}))}]});
  return {name: '', tagType: 'Provider', tags: [{name: '_types_', tagType: 'Folder', tags: [type]}, {name: 'Inlet', tagType: 'Folder', tags: [dev('PIT_101', 'Inlet pressure', 0, 1500, 'psig', [1200, 1100, 700, 600]), dev('LIT_102', 'Slug catcher level', 0, 100, '%', [90, 80, 20, 10], {HH: {priority: 'Low'}}), dev('TIT_103', 'Inlet temperature', 0, 200, '°F', [220, 150, 40, 30]), dev('FIT_104', 'Inlet flow', 0, 120, 'MMSCFD', [110, 100, 105, 5]), T('AIT_105', 0, 20, 'ppm', [al('Alarm', 'AboveValue', 4, 'Critical', {timeOnDelaySeconds: 0, timeOffDelaySeconds: 0, label: undefined, ackMode: 'Auto'})])]},
    {name: 'Tanks', tagType: 'Folder', tags: [...[1, 2, 3].map(i => dev('LIT_60' + i, 'Tank ' + i + ' level', 0, 24, 'ft', [22, 20, 3, 2], i === 3 ? {LL: {enabled: false}, L: {setpointA: 2}, HH: {setpointA: 20}} : {})), T('TIT_604', 0, 200, '°F', []), T('PIT_605', 0, 16, 'oz', [al('H', 'AboveValue', 12, 'High', {timeOnDelaySeconds: 0, timeOffDelaySeconds: 0})]), T('AIT_606', 0, 100, '%LEL', [{name: 'Alarm', priority: 'High'}])]}]};
}
return {run, example, PRI, logic};
})();
