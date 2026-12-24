/* Docketlark sample page. This page is a demo with four prepared examples: nothing is uploaded and no paper is really being read. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const money = n => n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = n => Math.round(n * 100);
const num = s => { const t = String(s).replace(/A?\$|[,\s]/g, ''); return /^-?\d*\.?\d+$/.test(t) ? +t : NaN; };

const PAPERS = [
  { id: 'crane', tab: 'Packaging', kind: 'invoice', supplier: 'Crane & Tilly Packaging', no: 'CT-20418', date: '10 Dec 2026', due: '24 Dec 2026', incl: false, gst: 53.99, total: 593.89,
    items: [['Coffee cups, 12 oz', 4, 62.5], ['Cup lids, black', 4, 31], ['Paper bags, small', 6, 18.4], ['Cup trays, 4 hole', 2, 27.75]] },
  { id: 'fuel', tab: 'Fuel receipt', kind: 'receipt', supplier: 'Wattle Road Fuel', no: '004417', date: '9 Dec 2026', due: 'Paid by card', incl: true, gst: 11.64, total: 128.02, unsure: { key: 'q0', why: 'A crease runs through the litres.' },
    items: [['Diesel, litres', 62.41, 1.899], ['Windscreen wash', 1, 9.5]] },
  { id: 'linen', tab: 'Wrong total', kind: 'invoice', supplier: 'Quill Street Linen', no: 'Q-7731', date: '14 Dec 2026', due: '28 Dec 2026', incl: true, gst: 22.98, total: 270.8,
    items: [['Napkins, white', 120, .85], ['Tablecloths, long', 14, 6.5], ['Aprons, navy', 9, 4.2], ['Pick up and return', 1, 22]] },
  { id: 'timber', tab: 'Hardware', kind: 'docket', supplier: 'Pell & Rowe Hardware', no: '88-1206', date: '16 Dec 2026', due: '15 Jan 2027', incl: false, gst: 43.36, total: 476.96,
    items: [['Pine 90 x 45, 3.6 m', 12, 19.8], ['Decking screws, box', 3, 24.5], ['Joist hangers', 20, 3.15], ['Sealant, grey', 5, 11.9]] }
];
PAPERS.forEach(p => {
  p.src = { supplier: p.supplier, no: p.no, date: p.date, due: p.due, gst: money(p.gst), total: money(p.total) };
  p.items.forEach(([n, q, c], i) => Object.assign(p.src, { ['n' + i]: n, ['q' + i]: String(q), ['p' + i]: c === 1.899 ? '1.899' : money(c), ['a' + i]: money(cents(q * c) / 100) }));
  Object.assign(p, { val: {}, read: false, kept: new Set(), sure: false, edited: '' });
});
let cur = 0, tab = 'one', run = null;
const P = () => PAPERS[cur];

/* ---------- the paper ---------- */
const f = (p, k, pre = '') => `<span class="f" data-f="${k}">${pre}${p.src[k].replace(/&/g, '&amp;')}</span>`;
const rows = p => p.items.map((_, i) => `<tr><td>${f(p, 'n' + i)}</td><td>${f(p, 'q' + i)}</td><td>${f(p, 'p' + i)}</td><td>${f(p, 'a' + i)}</td></tr>`).join('');
const sub = p => money(p.items.reduce((s, [, q, c]) => s + cents(q * c), 0) / 100);
const table = (p, first) => `<table><thead><tr>${[first, 'Qty', 'Each', 'Amount'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows(p)}</tbody></table>`;
const facts = (p, no) => `<dl><div><dt>${no}</dt><dd>${f(p, 'no')}</dd></div><div><dt>Date</dt><dd>${f(p, 'date')}</dd></div><div><dt>Due</dt><dd>${f(p, 'due')}</dd></div></dl>`;
const DRAW = {
  crane: p => `<header><svg viewBox="0 0 60 44" aria-hidden="true"><path d="M4 40 30 4l26 36H43L30 21 17 40z"/><path d="M24 40l6-9 6 9z"/></svg><div>${f(p, 'supplier')}<small>18 Foundry Lane, Coburg North</small></div></header>
    <h2>Tax invoice</h2>${facts(p, 'Invoice')}${table(p, 'Item')}
    <div class="sum"><p><span>Subtotal</span><span>${sub(p)}</span></p><p><span>GST 10%</span>${f(p, 'gst')}</p><p class="tot"><span>Total</span>${f(p, 'total', '$')}</p></div><footer>Please pay within 14 days. Thank you.</footer>`,
  fuel: p => `<header>${f(p, 'supplier')}<small>212 Wattle Road, Kyneton<br>03 5550 0142</small></header><p class="ln"><span>Receipt</span>${f(p, 'no')}</p><p class="ln">${f(p, 'date')}<span>7:42 am</span></p><hr>
    ${p.items.map((_, i) => `<p class="ln it">${f(p, 'n' + i)}</p><p class="ln"><span class="qp">${f(p, 'q' + i)} x ${f(p, 'p' + i)}</span>${f(p, 'a' + i)}</p>`).join('')}<hr>
    <p class="ln tot"><span>TOTAL</span>${f(p, 'total', '$')}</p><p class="ln"><span>GST in total</span>${f(p, 'gst')}</p><p class="ln"><span>Pump 3</span>${f(p, 'due')}</p><footer>Thanks, drive safely</footer>`,
  linen: p => `<header>${f(p, 'supplier')}<small>Table linen and apron hire</small></header>${facts(p, 'Invoice')}${table(p, 'Hire')}
    <div class="sum"><p class="tot"><span>Total to pay</span>${f(p, 'total', '$')}</p><p><span>GST in total</span>${f(p, 'gst')}</p></div><footer>All prices include GST.</footer>`,
  timber: p => `<header><div>${f(p, 'supplier')}<small>Yard 4, 90 Mill Street, Castlemaine</small></div><b>DOCKET</b></header>${facts(p, 'No.')}${table(p, 'Goods')}
    <div class="sum"><p><span>Goods</span><span>${sub(p)}</span></p><p><span>GST</span>${f(p, 'gst')}</p><p class="tot"><span>Total</span>${f(p, 'total', '$')}</p></div><footer>Goods checked on delivery</footer>`
};
function drawPaper() {
  const p = P(), el = $('#paper'); el.className = 'paper ' + p.id; el.innerHTML = DRAW[p.id](p); $('#view').scrollTop = 0;
  $('#view').setAttribute('aria-label', `Sample paper from ${p.supplier}`);
}
function drawPick() {
  $('#pick').innerHTML = PAPERS.map((p, i) => `<button type="button" data-pick="${i}" aria-pressed="${i === cur}"><i class="th th-${p.id}" aria-hidden="true"><b></b></i>${p.tab}</button>`).join('');
}

/* ---------- the sheet ---------- */
const FIELD = { supplier: 'Supplier', no: 'Number', date: 'Date', due: 'Due', gst: 'GST', total: 'Total' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const cell = (p, k, label, cls = '') => `<div class="c ${cls} ${p.val[k] === undefined ? '' : 'on'}" data-c="${k}">${/^n\d|supplier/.test(k) ? `<textarea class="in" rows="1" aria-label="${label}" ${p.val[k] === undefined ? 'disabled' : ''} spellcheck="false">${esc(p.val[k] ?? '')}</textarea>` : `<input class="in" aria-label="${label}" value="${esc(p.val[k] ?? '')}" ${p.val[k] === undefined ? 'disabled' : ''} autocomplete="off" spellcheck="false">`}</div>`;
const fit = () => $$('#grid textarea').forEach(e => { e.style.height = 'auto'; e.style.height = Math.max(44, e.scrollHeight) + 'px'; });
function drawSheet() {
  $$('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  const read = PAPERS.filter(p => p.read).length, p = P();
  $('[data-tab=all]').textContent = read ? `All papers (${read})` : 'All papers';
  $('#csv').disabled = !read;
  if (tab === 'all') drawAll();
  else {
    let n = 0; const wide = (k, c = '') => `<div class="r ${c}"><i>${++n}</i><span class="k">${FIELD[k]}</span>${cell(p, k, FIELD[k], 'w' + (k === 'gst' || k === 'total' ? ' m' : ''))}</div>`;
    $('#grid').innerHTML = wide('supplier') + wide('no') + `<div class="r two"><i>${++n}</i><span class="k">Date</span>${cell(p, 'date', 'Date', 'w')}<span class="k">Due</span>${cell(p, 'due', 'Due', 'w')}</div>` +
      `<div class="r hd" aria-hidden="true"><i></i><span>Item</span><span>Qty</span><span>Each</span><span>Amount</span></div>` +
      p.items.map((_, i) => `<div class="r it"><i>${++n}</i>${cell(p, 'n' + i, `Item ${i + 1}`)}${cell(p, 'q' + i, `Quantity ${i + 1}`, 'm')}${cell(p, 'p' + i, `Price each ${i + 1}`, 'm')}${cell(p, 'a' + i, `Amount ${i + 1}`, 'm')}</div>`).join('') + wide('gst') + wide('total', 'tot');
  }
  fit(); say(); buttons();
}
function drawAll() {
  const done = PAPERS.filter(p => p.read), t = done.reduce((s, p) => s + (cents(num(p.val.total)) || 0), 0) / 100;
  $('#grid').innerHTML = `<table class="all"><thead><tr><th scope="col">Supplier</th><th scope="col">Date</th><th scope="col">Total</th></tr></thead><tbody>${PAPERS.map((p, i) => p.read
    ? `<tr class="${check(p).kind}"><td><b>${esc(p.val.supplier)}</b>${open(p).length ? `<small>${esc(open(p)[0].short)}</small>` : ''}</td><td>${esc(p.val.date)}</td><td><em>${esc(p.val.total)}</em></td></tr>`
    : `<tr><td><b>${esc(p.supplier)}</b></td><td></td><td><button type="button" class="mini" data-read="${i}" aria-label="Read the ${p.kind} from ${esc(p.supplier)}">Read it</button></td></tr>`).join('')}</tbody><tfoot><tr><td>${done.length} of 4 read</td><td></td><td>${money(t)}</td></tr></tfoot></table>`;
}
/* Dates are read the Australian way, day first. No year means this paper's year. Anything unclear comes back as a question, never a guess. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const show = r => `${r.d} ${MONTHS[r.m - 1].slice(0, 3)} ${r.y}`, stamp = r => Date.UTC(r.y, r.m - 1, r.d) / 864e5;
function readDate(raw, year) {
  const t = String(raw).trim().toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*[\s,]+/, '').replace(/(\d)(st|nd|rd|th)\b/, '$1').replace(/,/g, ' ').replace(/\s+/g, ' '), yr = y => y === undefined ? year : y.length === 2 ? 2000 + +y : +y;
  const mon = w => w.length < 3 ? 0 : MONTHS.findIndex(x => x.toLowerCase().startsWith(w)) + 1; let m, r;
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) r = { y: +m[1], m: +m[2], d: +m[3] };
  else if ((m = t.match(/^(\d{1,2}) ?[-/. ] ?(\d{1,2})(?: ?[-/. ] ?(\d{4}|\d{2}))?$/))) r = { d: +m[1], m: +m[2], y: yr(m[3]) };
  else if ((m = t.match(/^(\d{1,2})[-/. ]*([a-z]{3,9})\.?(?:[-/. ]*(\d{4}|\d{2}))?$/)) && mon(m[2])) r = { d: +m[1], m: mon(m[2]), y: yr(m[3]) };
  else if ((m = t.match(/^([a-z]{3,9})\.? ?(\d{1,2})(?: (\d{4}))?$/)) && mon(m[1])) { r = { d: +m[2], m: mon(m[1]), y: yr(m[3]) }; if (!m[3] && real(r)) return { ask: `Is that ${show(r)}?`, guess: show(r) }; }
  if (!r) return { ask: `What date is "${String(raw).trim().slice(0, 24)}"? Type it like 24 Dec 2026.` };
  if (r.m > 12 && r.m <= 31 && r.d <= 12) { const g = { d: r.m, m: r.d, y: r.y }; return real(g) ? { ask: `There's no month ${r.m}. Did you mean ${show(g)}?`, guess: show(g) } : { ask: `There's no month ${r.m}. What should the date be?` }; }
  if (r.m < 1 || r.m > 12) return { ask: `There's no month ${r.m}. What should the date be?` };
  return real(r) ? r : { ask: `There's no ${show(r)}. What should the date be?` };
}
function real({ y, m, d }) { const x = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; }
const PAID = /^(paid|cash|cod|eftpos|on delivery|on receipt)\b/i, printedYear = p => +p.date.slice(-4);
const yearFor = (p, k) => { const r = k === 'due' ? readDate(p.val.date, printedYear(p)) : 0; return r && !r.ask ? r.y : printedYear(p); };

/* Everything wrong or unclear on this paper, most urgent first. The box shows the first one, the CSV note lists them all. */
function issues(p) {
  const v = p.val, out = [], n = k => num(v[k]), rowsOf = p.items.map((_, i) => i), qty = ['total', ...rowsOf.flatMap(i => ['q' + i, 'p' + i, 'a' + i])];
  const bad = [...qty.filter(k => !(n(k) > 0)), ...(n('gst') >= 0 ? [] : ['gst'])], any = s => bad.length > 1 ? `Those cells need ${s}s` : `That cell needs a ${s}`;
  if (bad.length) out.push({ id: 'num', kind: 'bad', cells: bad, text: bad.some(k => isNaN(n(k))) ? any('number') + '.' : any('number') + ' above zero.', note: 'A number is missing or below zero', short: 'Needs a number' });
  else {
    for (const i of rowsOf) {
      const want = cents(n('q' + i) * n('p' + i)), got = cents(n('a' + i)); if (Math.abs(want - got) <= 1) continue;
      const text = `${v['q' + i]} at A$${v['p' + i]} comes to A$${money(want / 100)}, not A$${money(got / 100)}.`; out.push({ id: 'row' + i, kind: 'bad', cells: ['a' + i], text, note: text.slice(0, -1), short: `Check ${v['n' + i]}`, fix: want > 0 && ['a' + i, money(want / 100)] });
    }
    const items = rowsOf.reduce((s, i) => s + cents(n('a' + i)), 0), g = cents(n('gst')), rightG = Math.round(p.incl ? items / 11 : items / 10), want = items + (p.incl ? 0 : g), diff = cents(n('total')) - want, gap = `A$${money(Math.abs(diff) / 100)}`;
    if (Math.abs(g - rightG) > 2) { const text = `GST ${p.incl ? 'inside' : 'on'} A$${money(items / 100)} is A$${money(rightG / 100)}, not A$${money(g / 100)}.`; out.push({ id: 'gst', kind: 'bad', cells: ['gst'], text, note: text.slice(0, -1), short: 'Check the GST', fix: ['gst', money(rightG / 100)], keep: `Keep A$${money(g / 100)}` }); }
    if (diff) out.push({ id: 'total', kind: 'bad', cells: ['total'], text: `The total is ${gap} ${diff > 0 ? 'more' : 'less'} than the items${p.incl ? '' : ' and GST'} add up to.`, note: `Total is ${gap} ${diff > 0 ? 'more' : 'less'} than the items${p.incl ? '' : ' and GST'} add up to`, short: `Total is ${gap} out`, fix: ['total', money(want / 100)], keep: 'Keep as printed', kept: `Total kept as it is. It's still ${gap} out.` });
  }
  const got = {};
  for (const k of ['date', 'due']) {
    const raw = v[k].trim(), what = k === 'date' ? 'date' : 'due date'; if (k === 'due' && (!raw || PAID.test(raw))) continue;
    const r = raw ? readDate(raw, yearFor(p, k)) : { ask: 'The date is empty. What should it be?' }, ask = (text, o = {}) => out.push({ id: k, kind: 'bad', cells: [k], text, note: `Check the ${what}`, short: `Check the ${what}`, ...o });
    if (r.ask) { ask(r.ask, { fix: r.guess && [k, r.guess, `Yes, ${r.guess}`] }); continue; }
    got[k] = r;
    if (Math.abs(r.y - printedYear(p)) > 1) ask(`${show(r)} is a long way from this paper's date. Is the year right?`, { keep: `Yes, keep ${r.y}` });
    else if (k === 'due' && got.date && stamp(r) < stamp(got.date)) { const next = { ...r, y: r.y + 1 }, soon = real(next) && stamp(next) - stamp(got.date) < 200; ask(`${show(r)} is before the invoice date.${soon ? ` Did you mean ${show(next)}?` : ' Is that right?'}`, { fix: soon && [k, show(next), `Yes, ${show(next)}`], keep: `Keep ${show(r)}` }); }
  }
  if (p.unsure && !p.sure) out.push({ id: 'sure', kind: 'look', cells: [p.unsure.key], text: `${p.unsure.why} Is ${v[p.unsure.key]} right?`, note: `Check the litres, a crease runs through ${v[p.unsure.key]}`, short: 'Check the litres' });
  return out;
}
const open = p => issues(p).filter(x => !p.kept.has(x.id));
function check(p) {
  const all = issues(p), first = all.find(x => !p.kept.has(x.id)); if (first) return first;
  const kept = all.find(x => x.kept); return { kind: 'ok', text: kept ? kept.kept : p.edited ? `${p.edited} The total adds up.` : 'All filled in. The total adds up.' };
}
function say() {
  const box = $('#say'), p = P(), t = document.createElement('p'); box.className = 'say'; box.setAttribute('aria-live', run ? 'off' : 'polite'); box.replaceChildren(t);
  $$('.c.bad,.c.look,.f.bad').forEach(e => e.classList.remove('bad', 'look')); $$('#grid [aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
  if (tab === 'all') {
    const b = PAPERS.filter(x => x.read && open(x).length).length;
    t.textContent = b ? `${b} ${b > 1 ? 'papers need' : 'paper needs'} a look before you download.` : PAPERS.some(x => x.read) ? 'The CSV has one row for each item.' : 'Read a paper and it shows up here.';
    if (b) box.classList.add('bad'); return;
  }
  if (run) { count(); return; }
  if (!p.read) { t.textContent = `Empty for now. Press "Read this ${p.kind}".`; return; }
  const c = check(p); t.textContent = c.text; box.classList.add(c.kind);
  (c.cells || []).forEach(k => {
    const el = $(`[data-c=${k}]`); el.classList.add(c.kind);
    if (c.kind === 'bad') { $('.in', el).setAttribute('aria-invalid', 'true'); $(`#paper [data-f=${k}]`).classList.add('bad'); }
  });
  const add = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.textContent = label; b.onclick = fn; box.append(b); };
  if (c.fix) add(c.fix[2] || `Use A$${c.fix[1]}`, () => { p.val[c.fix[0]] = c.fix[1]; p.edited = 'Change saved.'; drawSheet(); $(`[data-c=${c.fix[0]}] .in`).focus({ preventScroll: true }); });
  if (c.keep) add(c.keep, () => { p.kept.add(c.id); drawSheet(); $('#csv').focus({ preventScroll: true }); });
  if (c.kind === 'look') add('Yes, it is', () => { p.sure = true; drawSheet(); $('#csv').focus({ preventScroll: true }); });
}
function count() {
  const all = Object.keys(P().src).length; $('#say p').textContent = `${run.paused ? 'Paused' : 'Reading'}. ${$$('#grid .on').length} of ${all} cells filled.`;
}
function buttons() {
  const g = $('#go'), p = P(); g.textContent = run ? (run.paused ? 'Keep reading' : 'Pause') : p.read ? 'Read it again' : `Read this ${p.kind}`;
  g.classList.toggle('line', !run && p.read); $('#csv').classList.toggle('line', !!run || !p.read);
}

/* ---------- reading ---------- */
/* Leaving part way through finishes the reading straight away, so nothing is lost. */
function finish() {
  if (!run) return; const p = run.p; cancelAnimationFrame(run.raf); clearTimeout(run.end); run = null; p.val = { ...p.src }; p.read = true;
  $('#beam').hidden = true; $$('.ghost').forEach(g => g.remove());
}
function drop(k, fly) {
  const p = P(), src = $(`#paper [data-f=${k}]`), c = $(`[data-c=${k}]`), me = run; src.classList.add('lit'); p.val[k] = p.src[k];
  const land = () => {
    const el = $(`[data-c=${k}]`); if (!el || P() !== p || (fly && run !== me)) return;
    const i = $('.in', el); i.value = p.val[k]; i.disabled = false; fit(); el.classList.add('on', 'new'); if (run) count(); setTimeout(() => el.classList.remove('new'), 900);
  };
  if (!fly) return land();
  const a = src.getBoundingClientRect(), b = c.getBoundingClientRect(), view = $('#view').getBoundingClientRect();
  if (b.top > innerHeight || a.bottom < view.top || a.top > innerHeight) return land();
  const g = document.createElement('span'); g.className = 'ghost'; g.textContent = p.src[k]; g.style.left = a.left + 'px'; g.style.top = a.top + 'px'; document.body.append(g);
  const w = g.offsetWidth, x = (c.classList.contains('m') ? b.right - w - 4 : b.left + 4) - a.left, y = b.top + (b.height - g.offsetHeight) / 2 - a.top;
  const to = (m, n, s = '') => `translate(${m}px,${n}px) ${s}`;
  g.animate([{ transform: 'none' }, { transform: to(x * .4, y, 'scale(1.06)'), offset: .5 }, { transform: to(x, y) }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { g.remove(); land(); };
}
function read() {
  const p = P();
  if (run?.end) { finish(); drawSheet(); return; }
  if (run) { run.paused = !run.paused; run.last = 0; if (!run.paused) run.raf = requestAnimationFrame(tick); say(); buttons(); return; }
  Object.assign(p, { val: {}, read: false, kept: new Set(), sure: false, edited: '' }); tab = 'one'; drawPaper(); drawSheet();
  const paper = $('#paper'), top = paper.getBoundingClientRect().top;
  const todo = $$('[data-f]', paper).map(e => { const r = e.getBoundingClientRect(); return { k: e.dataset.f, y: r.top - top + r.height * .6, x: r.left }; }).sort((a, b) => a.y - b.y || a.x - b.x);
  if (calm.matches) { todo.forEach(t => drop(t.k, false)); p.read = true; drawSheet(); return; }
  run = { y: 0, h: paper.offsetHeight, todo, last: 0, paused: false, p }; $('#beam').style.transform = 'none'; $('#beam').hidden = false; say(); buttons(); run.raf = requestAnimationFrame(tick);
}
function tick(t) {
  if (!run || run.paused) return;
  const dt = run.last ? Math.min(50, t - run.last) : 16; run.last = t; run.y = Math.min(run.h, run.y + dt * run.h / 5000);
  $('#beam').style.transform = `translateY(${run.y}px)`;
  const v = $('#view'); if (v.scrollHeight > v.clientHeight + 4) v.scrollTop = run.y - v.clientHeight * .6;
  while (run.todo.length && run.todo[0].y <= run.y) drop(run.todo.shift().k, true);
  if (run.y < run.h) { run.raf = requestAnimationFrame(tick); return; }
  $('#beam').hidden = true; run.end = setTimeout(() => { const p = run.p; run = null; p.read = true; drawSheet(); }, 560);
}

/* ---------- CSV ---------- */
const dayFirst = (p, k) => { const r = readDate(p.val[k], yearFor(p, k)); return r.ask ? p.val[k] : show(r); };
const q = s => { s = String(s); if (/^[=+@\t]/.test(s) || /^-\D/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const bare = s => isNaN(num(s)) ? s : String(s).replace(/A?\$|[,\s]/g, '');
function csv() {
  const out = [['Supplier', 'Number', 'Date', 'Due', 'Item', 'Qty', 'Each', 'Amount', 'Invoice GST', 'Invoice total', 'Note']];
  for (const p of PAPERS.filter(p => p.read)) {
    const v = p.val, note = issues(p).map(x => x.note + (p.kept.has(x.id) ? ' (kept)' : '')).join('. ');
    p.items.forEach((_, i) => out.push([v.supplier, v.no, dayFirst(p, 'date'), dayFirst(p, 'due'), v['n' + i], bare(v['q' + i]), bare(v['p' + i]), bare(v['a' + i]), bare(v.gst), bare(v.total), note]));
  }
  return out.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}
function save() {
  const text = csv(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })); a.download = 'docketlark-rows.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  const say = $('#say'), asks = say.matches('.bad,.look') && tab === 'one'; $('.saved', say)?.remove();
  const m = `Saved docketlark-rows.csv with ${text.trim().split('\r\n').length - 1} rows.${PAPERS.some(p => p.read && open(p).length) ? ' The Note column says what to check.' : ''}`;
  if (asks) { const e = document.createElement('p'); e.className = 'saved'; e.textContent = m; say.append(e); } else $('p', say).textContent = m;
}

/* ---------- prices ---------- */
const PLANS = [{ n: 'Pocket', m: 0, inc: 10, x: null, who: 'Up to 10 papers' }, { n: 'Shop', m: 19, inc: 100, x: .25, who: '100 papers, 25c after' }, { n: 'Office', m: 59, inc: 500, x: .15, who: '500 papers, 15c after' }];
let bill = 'm';
const costOf = (p, n) => n > p.inc && p.x === null ? null : (bill === 'y' ? p.m * 10 / 12 : p.m) + Math.max(0, n - p.inc) * (p.x || 0);
function prices() {
  const n = +$('#n').value, c = PLANS.map(p => costOf(p, n)), best = c.reduce((b, x, i) => x !== null && (b < 0 || x < c[b]) ? i : b, -1);
  $('#nOut').textContent = n; $('#n').style.setProperty('--at', (n - 5) / 695 * 100 + '%'); $('#n').setAttribute('aria-valuetext', `${n} papers a month`);
  const h = Math.floor(n * 2 / 60), m = n * 2 % 60;
  $('#typing').textContent = `At 2 minutes each, that's ${h ? `${h} hour${h > 1 ? 's' : ''}` : ''}${h && m ? ' ' : ''}${m ? `${m} minutes` : ''} of typing.`;
  $$('[data-bill]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bill === bill));
  $('#plans').innerHTML = PLANS.map((p, i) => {
    const extra = Math.max(0, n - p.inc);
    const why = c[i] === null ? `Too small for ${n} papers` : !p.m ? 'No card needed' : (extra ? `Includes ${extra} extra` : (p.inc === n ? 'Just the right size' : `Room for ${p.inc - n} more`)) + (bill === 'y' ? `, A$${p.m * 10} billed yearly` : '');
    const amt = c[i] === null ? 'Not enough' : c[i] === 0 ? '<b>Free</b>' : `<b>A$${c[i] % 1 ? money(c[i]) : c[i]}</b> a month`;
    return `<div class="plan ${i === best ? 'best' : ''} ${c[i] === null ? 'no' : ''}"><h3>${p.n}</h3><p class="amt">${amt}</p><p class="who">${p.who}</p><p class="why">${why}</p>${i === best ? `<button type="button" class="btn dark" data-plan="${p.n}">Start with ${p.n}</button>` : ''}</div>`;
  }).join('');
  $('#fp').value = PLANS[best].n;
}

/* ---------- form ---------- */
const RULES = {
  fn: v => v.trim().length < 2 ? 'Please type your name.' : '',
  fe: v => !v.trim() ? 'Please type your email.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'That email looks unfinished. It should look like you@example.com.'
};
function test(id) {
  const el = $('#' + id), m = RULES[id](el.value); $(`#${id}-e`).textContent = m;
  if (m) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', `${id}-e`); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  return !m;
}
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const bad = Object.keys(RULES).filter(id => !test(id)); if (bad.length) { $('#' + bad[0]).focus(); return; }
  const d = document.createElement('div'); d.className = 'done'; d.tabIndex = -1; d.innerHTML = '<h3></h3><p></p><p></p><button type="button" class="btn line" data-again="1">Change my details</button>';
  $('h3', d).textContent = `Thanks, ${$('#fn').value.trim().split(' ')[0]}. That all checks out.`;
  const [a, b] = $$('p', d); a.textContent = 'This is a sample, so nothing was sent.'; b.textContent = `On the real site, we'd email a sign-in link to ${$('#fe').value.trim()} for the ${$('#fp').value} plan.`;
  $('#form').hidden = true; $('#form').after(d); d.focus();
});
Object.keys(RULES).forEach(id => $('#' + id).addEventListener('input', () => { if ($('#' + id).hasAttribute('aria-invalid')) test(id); }));

/* ---------- wiring ---------- */
function choose(i) {
  finish(); cur = i; tab = 'one'; drawPick(); drawPaper(); if (P().read) $$('#paper [data-f]').forEach(e => e.classList.add('lit')); drawSheet();
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.pick) { choose(+d.pick); $(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); }
  else if (d.tab) { if (run) { finish(); $$('#paper [data-f]').forEach(e => e.classList.add('lit')); } tab = d.tab; drawSheet(); }
  else if (d.read) { choose(+d.read); read(); $('#go').focus({ preventScroll: true }); }
  else if (d.bill) { bill = d.bill; prices(); }
  else if (d.plan) { $('.done')?.remove(); $('#form').hidden = false; $('#fp').value = d.plan; $('#start').scrollIntoView(); $('#fn').focus({ preventScroll: true }); }
  else if (d.again) { $('.done').remove(); $('#form').hidden = false; $('#fn').focus(); }
  if (b.closest('.menu')) $('.menu').open = false;
});
$('#go').onclick = read; $('#csv').onclick = save; $('#n').oninput = prices;
const link = on => e => { const c = e.target.closest('.c.on'); if (c) $(`#paper [data-f=${c.dataset.c}]`)?.classList.toggle('hot', on); };
for (const [ev, on] of [['focusin', 1], ['focusout', 0], ['mouseover', 1], ['mouseout', 0]]) $('#grid').addEventListener(ev, link(!!on));
$('#grid').addEventListener('change', e => {
  const c = e.target.closest('.c'); if (!c || run) return; const p = P(), k = c.dataset.c;
  p.val[k] = e.target.value.replace(/\s+/g, ' ').trim(); p.edited = 'Change saved.'; if (p.unsure?.key === k) p.sure = true;
  if (/^[qpa]\d|gst|total/.test(k)) p.kept.delete('total'), p.kept.delete('gst');
  if (k === 'date' || k === 'due') { p.kept.delete('date'); p.kept.delete('due'); const r = readDate(p.val[k], yearFor(p, k)); if (!r.ask) { p.val[k] = show(r); p.edited = `Read as ${r.d} ${MONTHS[r.m - 1]} ${r.y}.`; } }
  e.target.value = p.val[k]; fit(); say();
});
$('#grid').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.matches('.in')) return; e.preventDefault(); const all = $$('#grid .in'); (all[all.indexOf(e.target) + 1] || $('#csv')).focus();
});
$('#grid').addEventListener('input', fit); addEventListener('resize', fit); document.fonts?.ready.then(fit);
drawPick(); drawPaper(); drawSheet(); prices();
