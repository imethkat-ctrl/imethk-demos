/* The note, the charts, the tables and the CSV all read from the same rows in data.js through pick() and total(). */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { rows, PRODUCTS, CAFES, CHANNELS, today, day, date } = DATA;
const COLOR = { Wholesale: '#2440E0', Online: '#A05A24', Market: '#1691A6' }, PAST = '#7F89A8';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const A = n => 'A$' + Math.round(n).toLocaleString('en-AU'), dm = d => `${date(d).getUTCDate()} ${MON[date(d).getUTCMonth()].slice(0, 3)}`, iso = d => date(d).toISOString().slice(0, 10);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const S = { range: 'month', ch: 'All', cmp: 'before', view: 'sales', sort: 'a', dir: -1, goal: 36000, table: false };
try { const g = +localStorage.getItem('moss-goal'); if (g >= 1000 && g <= 500000) S.goal = g; } catch { }

/* ---------- periods ---------- */
const RANGE = {
  month: { cur: [day(2026, 12, 1), today], before: [day(2026, 11, 1), day(2026, 11, 17)], year: [day(2025, 12, 1), day(2025, 12, 17)], say: 'so far this month', than: ['this time last month', 'this time last year'], key: ['Last month', 'Last year'], now: 'This month', done: 0 },
  last: { cur: [day(2026, 11, 1), day(2026, 11, 30)], before: [day(2026, 10, 1), day(2026, 10, 31)], year: [day(2025, 11, 1), day(2025, 11, 30)], say: 'in November', than: ['October', 'November last year'], key: ['October', 'November 2025'], now: 'November', done: 1 },
  weeks: { cur: [today - 83, today], before: [today - 167, today - 84], year: [today - 447, today - 364], say: 'in the last 12 weeks', than: ['the 12 weeks before', 'the same weeks last year'], key: ['The 12 weeks before', 'Last year'], now: 'Last 12 weeks', done: 1 },
  year: { cur: [day(2026, 1, 1), today], before: [day(2025, 1, 1), day(2025, 12, 17)], year: [day(2025, 1, 1), day(2025, 12, 17)], say: 'so far this year', than: ['this time last year', 'this time last year'], key: ['Last year', 'Last year'], now: 'This year', done: 0 }
};
const R = () => RANGE[S.range], old = () => R()[S.cmp], ci = () => S.cmp === 'before' ? 0 : 1;
const pick = ([a, b], ch = S.ch) => rows.filter(r => r.d >= a && r.d <= b && (ch === 'All' || r.ch === ch)), total = rs => rs.reduce((s, r) => s + r.a, 0);
const change = (now, was) => was ? Math.round((now - was) / was * 100) : null;
const chg = (now, was) => { const c = change(now, was); return c === null ? 'New' : c === 0 ? 'Same' : `${c > 0 ? 'Up' : 'Down'} ${Math.abs(c)}%`; };
/* shares that always add to 100 */
function shares(v) { const t = v.reduce((a, b) => a + b, 0) || 1, r = v.map(x => x / t * 100), f = r.map(Math.floor); let left = 100 - f.reduce((a, b) => a + b, 0); r.map((x, i) => [x - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => f[i]++); return f; }
function buckets() {
  const [a, b] = R().cur, out = [];
  if (S.range === 'year') for (let m = 1; m <= 12; m++) out.push({ from: day(2026, m, 1), to: Math.min(b, day(2026, m + 1, 1) - 1), tick: MON[m - 1].slice(0, 3), name: MON[m - 1] + (m === 12 ? ' so far' : '') });
  else if (S.range === 'weeks') for (let d = a; d <= b; d += 7) out.push({ from: d, to: d + 6, tick: dm(d), name: `Week from ${dm(d)}` });
  else for (let d = a; d <= b; d++) out.push({ from: d, to: d, tick: String(date(d).getUTCDate()), name: `${DOW[date(d).getUTCDay()]} ${dm(d)}` });
  return out;
}
const running = ([a, b], ch) => { const v = Array(b - a + 1).fill(0); pick([a, b], ch).forEach(r => v[r.d - a] += r.a); let t = 0; return v.map(x => t += x); };
const month = () => running(RANGE.month.cur, 'All');

/* ---------- the note ---------- */
function facts() {
  const now = pick(R().cur), was = pick(old()), t = total(now), w = total(was), parts = CHANNELS.map(c => ({ name: c, a: total(now.filter(r => r.ch === c)), w: total(was.filter(r => r.ch === c)) }));
  const prod = PRODUCTS.map((x, i) => { const n = now.filter(r => r.p === i), o = was.filter(r => r.p === i); return { i, name: x.name, size: x.size, q: n.reduce((s, r) => s + r.q, 0), a: total(n), w: total(o) }; });
  return { now, was, t, w, parts, prod };
}
function drawNote(F) {
  const fig = (v, t) => `<button type="button" data-view="${v}" aria-pressed="${S.view === v}">${t}</button>`, r = R(), d = F.t - F.w, where = { All: '', Wholesale: ' to cafes', Online: ' online', Market: ' at the market' }[S.ch];
  const out = [`${r.done ? 'You sold' : "You've sold"} ${fig('sales', A(F.t))}${where} ${r.say}.`, d ? `That's ${fig('diff', `${A(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`)} than ${r.than[ci()]}.` : `That's ${fig('diff', 'exactly the same')} as ${r.than[ci()]}.`];
  if (S.ch === 'All') { const top = [...F.parts].sort((a, b) => b.a - a.a)[0], s = top.a / F.t; out.push(`${fig('split', top.name)} did ${s >= .6 ? 'most of it' : s > .53 ? 'more than half of it' : s > .5 ? 'just over half of it' : s === .5 ? 'half of it' : 'the biggest part'}.`); }
  else out.push(`${fig('split', [...F.prod].sort((a, b) => b.a - a.a)[0].name)} sold the most.`);
  const m = month().at(-1), pc = Math.floor(m / S.goal * 100), left = day(2027, 1, 1) - 1 - today, plain = S.range === 'month' && S.ch === 'All', lead = plain ? '' : 'Overall this month, ';
  out.push(m >= S.goal ? `${plain ? "You've" : lead + "you've"} ${fig('goal', 'passed your goal')} of ${A(S.goal)} with ${left} days left.` : `${plain ? "You're" : lead + "you're"} ${fig('goal', `${pc}% of the way`)} to ${A(S.goal)} with ${left} days left.`);
  $('#note').innerHTML = out.map(x => `<span>${x}</span>`).join(' ');
}

/* ---------- drawing ---------- */
const nice = m => { const p = 10 ** Math.floor(Math.log10(m / 5)), s = [1, 2, 2.5, 5, 10].find(k => k * p * 5 >= m) * p; return Array.from({ length: Math.ceil(m / s) + 1 }, (_, i) => i * s); };
const short = (v, max) => max >= 10000 && v ? `${v / 1000}K` : v.toLocaleString('en-AU');
let tipAt = null;
/* Text is measured before it's placed, so labels never touch each other or run off the chart. */
const pen = document.createElement('canvas').getContext('2d'), wide = (t, bold) => { pen.font = bold ? '700 18px Inst, sans-serif' : '500 15px Inst, sans-serif'; return pen.measureText(t).width; };
function xLabels(all, W, H) { // all: [x, text]. Shows every one that fits, or every 2nd, 3rd and so on.
  for (let step = 1; ; step++) {
    const put = all.filter((_, i) => i % step === 0).map(([x, t]) => { const w = wide(t); return [Math.max(w / 2, Math.min(W - w / 2, x)), t, w]; });
    if (put.length < 2 || put.every((p, i) => !i || p[0] - p[2] / 2 - (put[i - 1][0] + put[i - 1][2] / 2) >= 12)) return put.map(([x, t]) => `<text x="${x.toFixed(1)}" y="${H - 9}" text-anchor="middle">${t}</text>`).join('');
  }
}
function frame(ticks, H, W, right = 8) {
  const L = 52, T = 26, B = 32, max = ticks.at(-1), y = v => T + (H - T - B) * (1 - v / max);
  const grid = ticks.map(t => `<line x1="${L}" x2="${W - right}" y1="${y(t)}" y2="${y(t)}" class="${t ? 'gl' : 'ax'}"/><text x="${L - 10}" y="${y(t) + 5}" text-anchor="end">${short(t, max)}</text>`).join('');
  return { L, T, B, y, grid, right };
}
function size() { const W = $('#plot').clientWidth; return [W, W < 560 ? 290 : Math.min(400, Math.max(300, innerHeight - 462))]; }
function hover(xs, W, H, f, tipHtml, sayText, marks) {
  const p = $('#plot'), tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; p.append(tip); let at = -1;
  const show = i => {
    if (i < 0) { tip.hidden = true; at = -1; $$('.hot', p).forEach(e => e.classList.remove('hot')); $('.cross', p)?.setAttribute('visibility', 'hidden'); $$('.pt', p).forEach(e => e.remove()); return; }
    at = i; tip.hidden = false; tip.innerHTML = tipHtml(i); const w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - w, xs[i] + (xs[i] > W * .6 ? -w - 16 : 16))) + 'px'; tip.style.top = f.T + 'px';
    $$('.hot', p).forEach(e => e.classList.remove('hot')); $(`[data-i="${i}"]`, p)?.classList.add('hot'); const c = $('.cross', p); if (c) { c.setAttribute('visibility', 'visible'); c.setAttribute('x1', xs[i]); c.setAttribute('x2', xs[i]); }
    $$('.pt', p).forEach(e => e.remove()); (marks?.(i) || []).forEach(([y, c]) => $('svg', p).insertAdjacentHTML('beforeend', `<circle class="pt" cx="${xs[i]}" cy="${y}" r="5.500" fill="${c}"/>`));
  };
  const near = e => { const x = e.clientX - p.getBoundingClientRect().left; let b = 0; xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[b] - x)) b = i; }); return b; };
  p.onpointermove = p.onpointerdown = e => show(near(e)); p.onpointerleave = e => { if (e.pointerType === 'mouse') show(-1); }; p.onblur = () => show(-1);
  p.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (e.key === 'Escape') return show(-1); if (!k) return; e.preventDefault(); show(Math.max(0, Math.min(xs.length - 1, at < 0 ? (k > 0 ? 0 : xs.length - 1) : at + k))); $('#live').textContent = sayText(at); };
  tipAt = show;
}
const row = (c, v, n, line) => `<p><i class="${line ? 'ln' : ''}" style="background:${c}"></i><b>${v}</b> ${n}</p>`;
const table = (head, body, foot) => $('#table').innerHTML = `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr></tfoot>` : ''}</table>`;
const legend = l => $('#legend').innerHTML = l.map(([c, n, line]) => `<li><i class="${line ? 'ln' : ''}" style="background:${c}"></i>${n}</li>`).join('');
const head = (t, s) => { $('#ct').textContent = t; $('#cs').textContent = s; };
const where = () => ({ All: '', Wholesale: ', wholesale', Online: ', online', Market: ', at the market' }[S.ch]);
const span = ([a, b]) => `${dm(a)} to ${dm(b)}`;

function sales(F) {
  const bs = buckets(), chs = S.ch === 'All' ? CHANNELS : [S.ch], vals = bs.map(b => chs.map(c => total(F.now.filter(r => r.ch === c && r.d >= b.from && r.d <= b.to)))), sums = vals.map(v => v.reduce((a, b) => a + b, 0));
  const [W, H] = size(), f = frame(nice(Math.max(...sums)), H, W), slot = (W - f.L - f.right) / bs.length, w = Math.min(24, Math.max(5, slot * .66)), xs = bs.map((_, i) => f.L + slot * (i + .5)), top = sums.indexOf(Math.max(...sums));
  const cols = bs.map((b, i) => { let base = 0; const live = vals[i].map((v, k) => [v, k]).filter(([v]) => v);
    return `<g class="col" data-i="${i}">` + live.map(([v, k], n) => { const y0 = f.y(base), y1 = f.y(base + v), last = n === live.length - 1, h = Math.max(1, y0 - y1 - (last ? 0 : 2)), r = last ? Math.min(4, h, w / 2) : 0, x = xs[i] - w / 2, y = last ? y1 : y1 + 2; base += v; return `<path fill="${COLOR[chs[k]]}" d="M${x} ${y + h}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y + h}z"/>`; }).join('') + '</g>'; }).join('');
  const lw = wide(A(sums[top]), 1) / 2, lx = Math.min(W - lw, Math.max(f.L + lw, xs[top]));
  $('#plot').innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${f.grid}${cols}<text class="val" x="${lx}" y="${f.y(sums[top]) - 9}" text-anchor="middle">${A(sums[top])}</text>${xLabels(bs.map((b, i) => [xs[i], b.tick]), W, H)}</svg>`;
  const unit = S.range === 'year' ? 'month' : S.range === 'weeks' ? 'week' : 'day'; head(`Sales each ${unit}${where()}`, `${span(R().cur)}. Best ${unit}: ${bs[top].name}.`); legend(chs.length > 1 ? chs.map(c => [COLOR[c], c]) : []);
  hover(xs, W, H, f, i => `<strong>${bs[i].name}</strong>` + (chs.length > 1 ? chs.map((c, k) => row(COLOR[c], A(vals[i][k]), c)).join('') + `<p class="t"><b>${A(sums[i])}</b> in all</p>` : row(COLOR[S.ch], A(sums[i]), S.ch)), i => `${bs[i].name}, ${A(sums[i])}`);
  table([unit[0].toUpperCase() + unit.slice(1), ...chs, ...(chs.length > 1 ? ['All'] : [])], bs.map((b, i) => [b.name, ...vals[i].map(A), ...(chs.length > 1 ? [A(sums[i])] : [])]), ['Total', ...chs.map((_, k) => A(vals.reduce((s, v) => s + v[k], 0))), ...(chs.length > 1 ? [A(F.t)] : [])]);
  $('#extra').innerHTML = '';
}
function lines({ now, was, wasName, nowName, color, ref, n, names, ticks, end }) {
  const [W, H] = size(), right = end ? Math.ceil(Math.max(wide(A(now.at(-1)), 1), wide(A(was.at(-1))))) + 18 : 24, f = frame(nice(Math.max(now.at(-1), was.at(-1), ref?.v || 0) * 1.02), H, W, right), x = i => f.L + (W - f.L - right) * (n < 2 ? 0 : i / (n - 1)), path = v => v.map((a, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${f.y(a).toFixed(1)}`).join('');
  const a = f.y(now.at(-1)), endX = x(now.length - 1); b = f.y(was.at(-1)), labX = x(n - 1) + 12;
  let aLab = a, bLab = b; if (end && Math.abs(a - b) < 21) { const mid = (a + b) / 2, up = a <= b ? -1 : 1; aLab = mid + up * 10.5; bLab = mid - up * 10.5; const low = Math.max(aLab, bLab) - (H - f.B - 6); if (low > 0) { aLab -= low; bLab -= low; } }
  $('#plot').innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${f.grid}<path d="${path(now)}L${endX} ${f.y(0)}L${f.L} ${f.y(0)}z" fill="${color}" opacity=".1"/>` +
    (ref ? `<line class="ref" x1="${f.L}" x2="${W - right}" y1="${f.y(ref.v)}" y2="${f.y(ref.v)}"/><text class="reft" x="${W - right}" y="${f.y(ref.v) - 8}" text-anchor="end">${ref.t}</text>` : '') +
    `<path class="ser" d="${path(was)}" stroke="${PAST}"/><path class="ser now" d="${path(now)}" stroke="${color}"/><line class="cross" y1="${f.T}" y2="${H - f.B}" visibility="hidden"/>` +
    `<circle class="dot" cx="${x(was.length - 1)}" cy="${b}" r="4.500" fill="${PAST}"/><circle class="dot" cx="${endX}" cy="${a}" r="6" fill="${color}"/>` +
    (end ? `<text class="val" x="${labX}" y="${aLab + 5}">${A(now.at(-1))}</text>` : `<text class="val" x="${endX - 4}" y="${a - 14}" text-anchor="end">${A(now.at(-1))}</text>`) + (end ? `<text x="${labX}" y="${bLab + 5}">${A(was.at(-1))}</text>` : '') +
    xLabels(ticks.map(([i, t]) => [x(i), t]), W, H) + '</svg>';
  hover(Array.from({ length: n }, (_, i) => x(i)), W, H, f, i => `<strong>${names(i)}</strong>` + (now[i] === undefined ? '' : row(color, A(now[i]), nowName, 1)) + (was[i] === undefined ? '' : row(PAST, A(was[i]), wasName, 1)) + (ref ? `<p><i class="ln dash"></i><b>${A(ref.v)}</b> goal</p>` : ''), i => `${names(i)}, ${now[i] === undefined ? '' : A(now[i])} ${nowName}, ${was[i] === undefined ? '' : A(was[i])} ${wasName}`, i => [[was[i], PAST], [now[i], color]].filter(p => p[0] !== undefined).map(([v, c]) => [f.y(v), c]));
}
function diff(F) {
  const now = running(R().cur, S.ch), was = running(old(), S.ch), n = Math.max(now.length, was.length), color = COLOR[S.ch] || COLOR.Wholesale, a = R().cur[0], k = R().key[ci()], d = F.t - F.w;
  const ticks = S.range === 'year' ? MON.map((m, i) => [day(2026, i + 1, 1) - a, m.slice(0, 3)]) : S.range === 'weeks' ? [0, 21, 42, 63, 77].map(i => [i, i ? String(i / 7 + 1) : 'Week 1']) : [0, 7, 14, 21, 28].filter(i => i < n).map(i => [i, `Day ${i + 1}`]);
  const name = i => S.range === 'year' ? `Up to ${dm(a + i)}` : `After day ${i + 1}`;
  head(d ? `${A(Math.abs(d))} ${d > 0 ? 'ahead of' : 'behind'} ${R().than[ci()]}` : `Level with ${R().than[ci()]}`, `Sales adding up day by day${where()}. ${span(R().cur)} against ${span(old())}${iso(old()[0]).slice(0, 4) === '2025' ? ' 2025' : ''}.`);
  legend([[color, R().now, 1], [PAST, k, 1]]); lines({ now, was, wasName: k, nowName: R().now, color, n, names: name, ticks, end: true });
  const pts = Array.from({ length: n }, (_, i) => i).filter(i => n < 32 || i % 7 === 6 || i === n - 1); table(['Running total', R().now, k], pts.map(i => [name(i), now[i] === undefined ? '' : A(now[i]), was[i] === undefined ? '' : A(was[i])])); $('#extra').innerHTML = '';
}
function split(F) {
  const byCh = S.ch === 'All', list = byCh ? F.parts : [...F.prod].sort((a, b) => b.a - a.a), sh = shares(list.map(x => x.a)), max = Math.max(...list.map(x => Math.max(x.a, x.w))) || 1, k = R().key[ci()].replace('The', 'the');
  head(byCh ? 'Where the sales came from' : `What sold${where()}`, `${span(R().cur)}. The thin grey bar is ${R().than[ci()]}.`); legend([]);
  $('#plot').innerHTML = `<div class="hb ${byCh ? '' : 'many'}">${list.map((x, i) => `<div class="hr"><p class="n">${x.name}</p><div class="tr"><i style="width:${x.a / max * 100}%;background:${COLOR[byCh ? x.name : S.ch]}"></i><i class="p" style="width:${x.w / max * 100}%"></i></div><p class="v"><b>${A(x.a)}</b><span>${sh[i]}%</span></p><p class="c">${chg(x.a, x.w)}</p></div>`).join('')}</div>`;
  const p = $('#plot'); p.onpointermove = p.onpointerdown = p.onpointerleave = p.onkeydown = p.onblur = null; tipAt = null;
  table([byCh ? 'Channel' : 'Product', R().now, 'Share', k[0].toUpperCase() + k.slice(1), 'Change'], list.map((x, i) => [x.name, A(x.a), sh[i] + '%', A(x.w), chg(x.a, x.w)]), ['Total', A(F.t), '100%', A(F.w), chg(F.t, F.w)]); $('#extra').innerHTML = '';
}
function goal() {
  const now = month(), n = 31, pace = Array.from({ length: n }, (_, i) => S.goal * (i + 1) / n), d = Math.round(now.at(-1) - pace[now.length - 1]), left = n - now.length, need = Math.max(0, S.goal - now.at(-1));
  head(need ? `${A(need)} to go this month` : `${A(now.at(-1) - S.goal)} past your goal`, 'December, all channels, adding up day by day.'); legend([[COLOR.Wholesale, 'December so far', 1], [PAST, 'Even pace', 1]]);
  lines({ now, was: pace, wasName: 'even pace', nowName: 'so far', color: COLOR.Wholesale, ref: { v: S.goal, t: `Goal ${A(S.goal)}` }, n, names: i => `${i + 1} December`, ticks: [0, 4, 9, 14, 19, 24, 30].map(i => [i, `${i + 1} Dec`]), end: false });
  $('#extra').innerHTML = `<form id="gf" novalidate><label for="g">Monthly goal, A$</label><div><input id="g" inputmode="numeric" value="${S.goal.toLocaleString('en-AU')}" aria-describedby="ge"><button class="btn" type="submit">Save goal</button></div><p id="ge" role="status"></p></form><p class="pace">${d >= 0 ? `You're ${A(d)} ahead of an even pace.` : `You're ${A(-d)} behind an even pace.`} ${need ? `You need about ${A(Math.ceil(need / left))} a day from here.` : 'Anything from here is extra.'}</p>`;
  table(['December', 'So far', 'Even pace'], pace.map((v, i) => [`${i + 1} December`, now[i] === undefined ? '' : A(now[i]), A(v)]));
  $('#gf').onsubmit = e => { e.preventDefault(); const v = +$('#g').value.replace(/A?\$|[,\s]/g, ''); if (!(v >= 1000 && v <= 500000)) { $('#ge').textContent = 'Type a number from 1,000 to 500,000.'; $('#g').setAttribute('aria-invalid', 'true'); $('#g').focus(); return; } S.goal = Math.round(v); try { localStorage.setItem('moss-goal', S.goal); } catch { } draw(); $('#ge').textContent = `Saved as ${A(S.goal)} on this device.`; $('#g').focus({ preventScroll: true }); };
}

/* ---------- best sellers and quiet cafes ---------- */
function best(F) {
  const val = { name: x => x.name, q: x => x.q, a: x => x.a, c: x => x.w ? (x.a - x.w) / x.w : 9 }[S.sort], list = F.prod.filter(x => x.a || x.w).sort((a, b) => { const p = val(a), q = val(b); return (p < q ? -1 : p > q ? 1 : 0) * S.dir; });
  $('#bs').textContent = `${R().now}${where()}, against ${R().than[ci()]}.`;
  const H = [['name', 'Product'], ['q', 'Sold'], ['a', 'Sales'], ['c', 'Change']], max = Math.max(...list.map(x => x.a)) || 1;
  $('#best').innerHTML = `<table><thead><tr>${H.map(([k, t]) => `<th scope="col" aria-sort="${S.sort === k ? (S.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${k}">${t}<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M5 0 9 5H1z"/><path d="M5 12 1 7h8z"/></svg></button></th>`).join('')}</tr></thead><tbody>${list.map(x => `<tr><th scope="row">${x.name}<small>${x.size}</small><i style="width:${x.a / max * 100}%"></i></th><td>${x.q.toLocaleString('en-AU')}</td><td><b>${A(x.a)}</b></td><td class="${x.a < x.w ? 'dn' : ''}">${chg(x.a, x.w)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td>${list.reduce((s, x) => s + x.q, 0).toLocaleString('en-AU')}</td><td>${A(F.t)}</td><td>${chg(F.t, F.w)}</td></tr></tfoot></table>`;
}
const QUIET = CAFES.map(c => {
  const rs = rows.filter(r => r.who === c.name), days = [...new Set(rs.map(r => r.d))], last = days.at(-1), gaps = days.slice(-9).map((d, i, a) => i ? d - a[i - 1] : 0).slice(1).sort((a, b) => a - b), gap = gaps[gaps.length >> 1], recent = rs.filter(r => r.d > last - 84);
  return { name: c.name, last, gap, since: today - last, spend: Math.round(total(recent) / 3), order: rs.filter(r => r.d === last) };
}).filter(c => c.since >= c.gap * 2.5).sort((a, b) => b.spend - a.spend);
const message = c => `Hi ${c.name}, it's Moss Gully Coffee. We haven't packed an order for you since ${date(c.last).getUTCDate()} ${MON[date(c.last).getUTCMonth()]}, so I wanted to check you've got enough beans. Last time you had ${c.order.map(r => `${r.q} x ${PRODUCTS[r.p].name} (${PRODUCTS[r.p].size})`).join(' and ')}. Want the same again this week? No rush either way.`;
function quiet() {
  $('#qt').textContent = `${QUIET.length} cafes have gone quiet`; $('#qs').textContent = `Together they used to spend ${A(QUIET.reduce((s, c) => s + c.spend, 0))} every 4 weeks.`;
  $('#quiet').innerHTML = QUIET.map((c, i) => `<li><div class="days"><b>${c.since}</b> days</div><div class="who"><h3>${esc(c.name)}</h3><p>Used to order every ${c.gap === 7 ? 'week' : '2 weeks'}, about ${A(c.spend)} every 4 weeks.</p></div><button type="button" class="btn" data-copy="${i}">Copy a friendly message</button><div class="msg" id="msg${i}" hidden></div></li>`).join('');
}
async function copy(b) {
  const i = b.dataset.copy, m = message(QUIET[i]), box = $('#msg' + i); let done = false;
  try { await navigator.clipboard.writeText(m); done = true; } catch { }
  $$('.msg').forEach(x => x.hidden = true); $$('[data-copy]').forEach(x => x.textContent = 'Copy a friendly message'); box.hidden = false; box.innerHTML = '<label></label><textarea readonly rows="7"></textarea>'; const t = $('textarea', box); t.id = 'm' + i; $('label', box).htmlFor = t.id; t.value = m;
  if (!done) { t.select(); try { done = document.execCommand('copy'); } catch { } }
  $('label', box).textContent = done ? 'Copied. Paste it into a text or an email.' : 'Select this and copy it.'; b.textContent = done ? 'Copied' : 'Copy a friendly message'; $('#live').textContent = $('label', box).textContent; t.style.height = t.scrollHeight + 4 + 'px'; if (done) getSelection().removeAllRanges(), t.setSelectionRange(0, 0), b.focus({ preventScroll: true });
}

/* ---------- CSV ---------- */
const q = s => /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : s;
function csv() { return [['Date', 'Channel', 'Cafe', 'Product', 'Size', 'Units', 'Sales'], ...pick(R().cur).map(r => [iso(r.d), r.ch, r.who, PRODUCTS[r.p].name, PRODUCTS[r.p].size, r.q, r.a])].map(r => r.map(q).join(',')).join('\r\n') + '\r\n'; }
$('#csv').onclick = () => { const t = csv(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `moss-gully-${S.range}-${S.ch.toLowerCase()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); $('#saved').textContent = `Saved ${(t.trim().split('\r\n').length - 1).toLocaleString('en-AU')} rows, ${A(total(pick(R().cur)))} in all.`; };

/* ---------- putting it together ---------- */
function chart(F) {
  const p = $('#plot'); if (S.view === 'split') { p.removeAttribute('tabindex'); p.removeAttribute('role'); p.removeAttribute('aria-label'); } else { p.tabIndex = 0; p.setAttribute('role', 'group'); }
  ({ sales, diff, split, goal })[S.view](F); if (S.view !== 'split') p.setAttribute('aria-label', `Chart: ${$('#ct').textContent}. Use the left and right arrow keys to read each value.`);
  $('#table').hidden = !S.table; $('#nums').textContent = S.table ? 'Hide the numbers' : 'See the numbers'; $('#nums').setAttribute('aria-expanded', S.table);
  const b = $(`#note [data-view=${S.view}]`).getClientRects()[0], c = $('#chart').getBoundingClientRect(); $('#chart').style.setProperty('--x', Math.round(b.left + Math.min(b.width, 200) / 2 - c.left) + 'px');
}
const VS = { month: 'vs last month', last: 'vs October', weeks: 'vs 12 weeks before', year: 'vs last year' };
function draw() {
  $('#cmp').options[0].text = VS[S.range]; $('#cmp').disabled = S.range === 'year'; if (S.range === 'year') $('#cmp').value = S.cmp = 'before';
  const F = facts(); drawNote(F); chart(F); best(F); $('#saved').textContent = ''; }
$('#today').innerHTML = `<span class="lg">${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date(today).getUTCDay()]} ${date(today).getUTCDate()} ${MON[date(today).getUTCMonth()]}</span><span class="sm">${DOW[date(today).getUTCDay()]} ${dm(today)}</span>`;
$('#filters').addEventListener('change', e => { S[e.target.id] = e.target.value; draw(); $('#live').textContent = $('#note').textContent; });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.view) { S.view = d.view; draw(); $(`#note [data-view=${d.view}]`).focus({ preventScroll: true }); const c = $('#chart').getBoundingClientRect(); if (c.top > innerHeight * .62) $('#chart').scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  else if (d.sort) { S.dir = S.sort === d.sort ? -S.dir : d.sort === 'name' ? 1 : -1; S.sort = d.sort; best(facts()); $(`[data-sort=${d.sort}]`).focus({ preventScroll: true }); }
  else if (d.copy) copy(b);
  else if (b.id === 'nums') { S.table = !S.table; chart(facts()); }
});
let was = innerWidth; addEventListener('resize', () => { if (innerWidth !== was) { was = innerWidth; chart(facts()); } });
$('#filters').reset(); quiet(); draw(); document.fonts?.ready.then(() => chart(facts()));
