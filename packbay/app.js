/* Packbay: sample stock and picking app. Plain JavaScript, state kept in this browser only. */
const SKUS = [
  // code, name, drawing, bay, qty, min, max
  ['TY-7028','Gravel tyre 700x38','tyre','A1',46,20,60],['TY-2921','Trail tyre 29x2.4','tyre','A2',31,16,48],['TY-7025','Road tyre 700x25','tyre','A4',58,24,72],['TY-2016','Kids tyre 20x1.75','tyre','A6',9,12,36],
  ['TB-7025','Road tube 700x25','tube','B1',212,80,260],['TB-2921','Trail tube 29x2.3','tube','B2',148,60,200],['TB-2016','Kids tube 20 inch','tube','B3',74,30,120],['TB-SEAL','Tyre sealant 500 ml','lube','B5',37,20,60],
  ['CH-1100','Chain, 11 speed','chain','C1',64,24,80],['CH-1200','Chain, 12 speed','chain','C2',11,18,60],['CH-LINK','Quick link, pair','chain','C3',180,60,240],['CB-GEAR','Gear cable set','cable','C5',52,24,90],
  ['BR-DISC','Disc pads, resin','pads','D1',96,40,140],['BR-SINT','Disc pads, sintered','pads','D2',23,30,120],['BR-RIM','Rim brake blocks','pads','D4',66,24,96],['CB-BRAK','Brake cable set','cable','D6',41,20,80],
  ['LT-FRNT','Front light, 800 lumen','light','E1',28,12,40],['LT-REAR','Rear light, USB-C','light','E2',44,16,60],['LK-FOLD','Folding lock','lock','E4',17,10,30],['LB-WET','Wet lube 120 ml','lube','E5',83,30,110],
  ['GR-LOCK','Lock-on grips, black','grip','F1',39,20,60],['SD-COMF','Comfort saddle','saddle','F2',14,8,24],['PD-FLAT','Flat pedals, alloy','pedal','F4',22,12,36],['BT-750','Drink bottle 750 ml','bottle','F6',105,40,150],
].map(a => ({ id:a[0], name:a[1], pic:a[2], bay:a[3], qty:a[4], min:a[5], max:a[6] }));
const ORDERS = [
  { no:'4418', shop:'Hillside Cycles', town:'Bendigo', due:'11:30 am', lines:[['CH-1200',2],['TY-7028',4],['TB-7025',12],['BR-DISC',6]] },
  { no:'4419', shop:'The Spoke Room', town:'Hobart', due:'1:00 pm', lines:[['LT-FRNT',2],['LK-FOLD',3],['GR-LOCK',5]] },
  { no:'4421', shop:'Bay Road Bikes', town:'Geelong', due:'2:00 pm', lines:[['TY-2921',6],['TB-2921',10],['BR-SINT',8],['LB-WET',6],['PD-FLAT',2]] },
  { no:'4422', shop:'Little Wheels', town:'Ballarat', due:'3:30 pm', lines:[['TY-2016',4],['TB-2016',8],['BT-750',12]] },
];
const KEY = 'packbay-v2';
const fresh = () => ({
  skus: structuredClone(SKUS),
  orders: ORDERS.map(o => ({ ...o, lines:o.lines.map(([id,n]) => ({ id, n, got:0 })) })),
  log: [{ t:'9:12 am', text:'Received 24 x Road tyre 700x25', n:24, id:'TY-7025' }, { t:'8:47 am', text:'Counted Wet lube 120 ml', n:0, id:'LB-WET' }, { t:'8:20 am', text:'Order 4416 packed for Fern Street Bikes', n:0 }, { t:'8:14 am', text:'Picked 2 x Kids tyre 20x1.75', n:-2, id:'TY-2016' }, { t:'8:09 am', text:'Picked 1 x Chain, 12 speed', n:-1, id:'CH-1200' }, { t:'7:52 am', text:'Counted Kids tyre 20x1.75', n:0, id:'TY-2016' }],
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); if (!S.skus.length || !S.orders.length || !S.log) throw 0; } catch { S = fresh(); }
const ui = { view:'home', order:null, line:0, count:0, bay:'C2', q:'', filter:'all', item:null };
const $ = (s, r = document) => r.querySelector(s);
const sku = id => S.skus.find(s => s.id === id), at = bay => S.skus.find(s => s.bay === bay);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const ico = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pic = n => `<svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><use href="#p-${n}"/></svg>`;
const bayName = b => `${b[0]}-0${b[1]}`;
const low = () => S.skus.filter(s => s.qty < s.min).sort((a, b) => a.qty / a.min - b.qty / b.min);
const todo = l => l.got < l.n && !l.short, shorts = o => o.lines.filter(l => l.short).length;
const left = o => o.lines.filter(todo).length, done = o => left(o) === 0, open = () => S.orders.filter(o => !done(o));
const units = o => o.lines.filter(todo).reduce((a, l) => a + l.n - l.got, 0);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const now = () => new Date().toLocaleTimeString('en-AU', { hour:'numeric', minute:'2-digit' }).toLowerCase();
const wide = () => matchMedia('(min-width:900px)').matches;
const order = () => S.orders.find(o => o.no === ui.order);
const cur = () => order() && order().lines[ui.line];
let timer; const toast = (m, undo) => { const t = $('#toast'); t.textContent = m; if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); hush(); }; t.append(b); } t.className = 'on' + (undo ? ' u' : ''); clearTimeout(timer); timer = setTimeout(hush, undo ? 7000 : 2600); };
const hush = () => { const t = $('#toast'), b = $('button', t); t.className = ''; if (b) b.remove(); };
function note(text, n, id) { S.log.unshift({ t:now(), text, n, id }); S.log = S.log.slice(0, 30); }

/* ---- actions ---- */
const act = {
  go(v) { ui.view = v; ui.order = null; ui.item = null; ui.q = ''; },
  order(no) { ui.view = wide() ? 'home' : 'pick'; ui.order = no; ui.item = null; act.line(Math.max(0, order().lines.findIndex(todo))); },
  line(i) { ui.line = +i; ui.count = 0; ui.bay = sku(cur().id).bay; },
  plus() { if (ui.count < cur().n - cur().got) ui.count++; },
  minus() { if (ui.count > 0) ui.count--; },
  all() { ui.count = cur().n - cur().got; },
  picked() {
    const o = order(), l = cur(), s = sku(l.id);
    if (!ui.count) return toast('Tap + or "All" to say how many you took');
    if (s.qty < ui.count) return toast(`Only ${s.qty} left in ${bayName(s.bay)}`);
    s.qty -= ui.count; l.got += ui.count; note(`Picked ${ui.count} x ${s.name}`, -ui.count, s.id); ui.count = 0;
    if (l.got < l.n) return toast(`${l.n - l.got} still to pick`);
    act.onward();
  },
  short() { const was = JSON.stringify(S), at = { order:ui.order, line:ui.line, view:ui.view }, o = order(), l = cur(), s = sku(l.id); l.short = true; note(`Short ${l.n - l.got} x ${s.name}, order ${o.no}`, 0, s.id); act.onward(); toast(`Marked ${l.n - l.got} short`, () => { S = JSON.parse(was); Object.assign(ui, at, { count:0 }); ui.bay = sku(cur().id).bay; save(); draw(); land(); }); },
  found() { cur().short = false; ui.count = 0; },
  onward() {
    const o = order();
    if (left(o)) return act.line(o.lines.findIndex(todo));
    const none = o.lines.every(x => !x.got); note(none ? `Nothing to pack for order ${o.no}` : `Order ${o.no} packed for ${o.shop}`, 0); toast(shorts(o) ? `Order ${o.no} is packed, ${word(shorts(o), 'item', 'items')} short` : `Order ${o.no} is ready to go`); ui.order = null;
  },
  bay(b) { ui.bay = b; ui.item = wide() ? null : at(b).id; },
  item(id) { ui.item = id; ui.bay = sku(id).bay; },
  close() { ui.item = null; },
  adj(id, n) { const s = sku(id); n = +n; if (s.qty + n < 0) return toast('That bay is already empty'); if (s.qty + n > s.max) return toast(`${bayName(s.bay)} only holds ${s.max}`); s.qty += n; note(`${n > 0 ? 'Added' : 'Removed'} ${Math.abs(n)} x ${s.name}`, n, s.id); },
  fill(id) { const s = sku(id), n = s.max - s.qty; if (n < 1) return toast('That bay is already full'); s.qty = s.max; note(`Received ${n} x ${s.name}`, n, s.id); toast(`${n} added to ${bayName(s.bay)}`); },
  filter(f) { ui.filter = f; },
  scan() {
    const o = open()[0];
    $('.finder').classList.add('hit');
    setTimeout(() => { if (ui.view !== 'scan') return; if (o) act.order(o.no); else act.item(S.skus[0].id); draw(); land(); }, 550);
    return 'keep';
  },
  reset() { S = fresh(); toast('Sample data is back to the start'); },
};

/* ---- parts ---- */
function map() {
  return '<div class="map" role="group" aria-label="Warehouse map">' + [...'ABCDEF'].map(r => `<div class="rack"><b>${r}</b><div class="bays">` + [1,2,3,4,5,6].map(i => {
    const b = r + i, s = at(b);
    if (!s) return `<span class="bay none"><span>${i}</span></span>`;
    return `<button class="bay ${s.qty < s.min ? 'low' : ''} ${ui.bay === b ? 'on' : ''} ${cur() && sku(cur().id).bay === b ? 'target' : ''}" data-a="bay" data-v="${b}" aria-pressed="${ui.bay === b}" aria-label="Bay ${bayName(b)}, ${esc(s.name)}, ${s.qty} of ${s.max}"><i style="height:${Math.round(Math.min(1, s.qty / s.max) * 100)}%"></i><span>${i}</span></button>`;
  }).join('') + '</div></div>').join('') + '</div>';
}
const bar = s => `<span class="bar ${s.qty < s.min ? 'low' : ''}"><i style="width:${Math.min(100, s.qty / s.max * 100)}%"></i><u style="left:${s.min / s.max * 100}%"></u></span>`;
function itemCard(s, big) {
  return `<div class="itemcard ${big ? 'big' : ''}"><div class="ic-top"><div class="thumb">${pic(s.pic)}</div><div><h3>${esc(s.name)}</h3><p>${s.id}, bay ${bayName(s.bay)}</p></div></div>
  <div class="ic-n"><strong>${s.qty}</strong><span>on the shelf<br>${s.qty < s.min ? `<em>${s.min - s.qty} under your minimum</em>` : `minimum ${s.min}, holds ${s.max}`}</span></div>${bar(s)}
  <div class="ic-a"><button data-a="adj" data-v="${s.id}" data-n="-1" aria-label="Remove one">&minus;1</button><button data-a="adj" data-v="${s.id}" data-n="1" aria-label="Add one">+1</button><button class="dark" data-a="fill" data-v="${s.id}">Fill to ${s.max}</button></div></div>`;
}
function orderRow(o) {
  const d = done(o), inner = `<span class="o-due">${!d ? o.due : o.lines.some(l => l.got) ? 'Ready' : 'On hold'}</span><span class="o-main"><b>${esc(o.shop)}</b><small>${o.no}, ${d && shorts(o) ? `${shorts(o)} short` : o.town}</small></span><span class="o-dots" role="img" aria-label="${o.lines.filter(l => l.got >= l.n).length} of ${o.lines.length} items picked${shorts(o) ? `, ${shorts(o)} short` : ''}">${o.lines.map(l => `<i class="${l.got >= l.n ? 'f' : l.short ? 's' : l.got ? 'h' : ''}"></i>`).join('')}</span>${ico(!d ? 'next' : o.lines.some(l => l.got) ? 'check' : 'x')}`;
  return d ? `<div class="order done">${inner}</div>` : `<button class="order" data-a="order" data-v="${o.no}">${inner}</button>`;
}
function list() {
  const flat = t => t.toLowerCase().replace(/[^a-z0-9]/g, ''), words = ui.q.split(/\s+/).map(flat).filter(Boolean), sel = wide() && (ui.item || at(ui.bay).id);
  const r = S.skus.filter(s => (ui.filter === 'all' || s.qty < s.min) && words.every(w => [s.name, s.id, s.bay, bayName(s.bay)].some(t => flat(t).includes(w))));
  if (!r.length) return `<p class="empty">Nothing found${words.length ? ` for "${esc(ui.q)}"` : ''}. Try a bay like C-02, or part of a name.</p>`;
  return r.map(s => `<button class="row ${sel === s.id ? 'cur' : ''}" data-a="item" data-v="${s.id}"><span class="thumb s">${pic(s.pic)}</span><span class="r-n"><b>${esc(s.name)}</b><small>${s.id}</small></span><span class="r-b">${bayName(s.bay)}</span>${bar(s)}<span class="r-q ${s.qty < s.min ? 'low' : ''}">${s.qty}</span></button>`).join('');
}
const tools = () => `<div class="tools"><label class="search">${ico('search')}<input id="q" type="search" placeholder="Find an item or bay" value="${esc(ui.q)}" aria-label="Find an item or bay"></label>
  <div class="seg" role="group" aria-label="Filter">${[['all','All stock'],['low',`Running low (${low().length})`]].map(([k, l]) => `<button data-a="filter" data-v="${k}" aria-pressed="${ui.filter === k}">${l}</button>`).join('')}</div></div>`;
function picker() {
  const o = order(), l = cur(), s = sku(l.id), want = l.short ? 0 : l.n - l.got, soon = o.lines.filter((x, i) => i !== ui.line && todo(x)).slice(0, wide() ? 3 : 1);
  return `<section class="picker"><header><button class="iconb" data-a="go" data-v="${wide() ? 'home' : 'pick'}" aria-label="Back to orders">${ico('back')}</button><div><b>${esc(o.shop)}</b><small>Order ${o.no}, due ${o.due}</small></div><span class="count">${ui.line + 1} of ${o.lines.length}</span></header>
  <div class="prog">${o.lines.map((x, i) => `<button data-a="line" data-v="${i}" class="${x.got >= x.n ? 'f' : ''} ${i === ui.line ? 'c' : ''}" aria-label="Item ${i + 1}"></button>`).join('')}</div>
  <div class="goto"><small>Go to bay</small><strong>${bayName(s.bay)}</strong><span>${pic(s.pic)}</span></div>
  <div class="mini" aria-hidden="true"><small>Rack ${s.bay[0]}, bay ${s.bay[1]} from the left</small><div class="bays">${[1,2,3,4,5,6].map(i => `<span class="${i == s.bay[1] ? 'here' : ''}">${i}</span>`).join('')}</div></div>
  <div class="pk-item"><h2>${esc(s.name)}</h2><p>${s.id}, ${s.qty} on the shelf</p></div>
  ${soon.length ? `<div class="then"><small>After this</small>${soon.map(x => `<p><b>${bayName(sku(x.id).bay)}</b><span>${esc(sku(x.id).name)}</span><b>${x.n - x.got}</b></p>`).join('')}</div>` : ''}
  ${want > 0 ? `<div class="pk-do"><div class="step"><button data-a="minus" aria-label="One less">&minus;</button><div><strong>${ui.count}</strong><small>of ${want}</small></div><button data-a="plus" aria-label="One more">+</button></div>
  <div class="pk-a"><button class="ghost" data-a="all">All ${want}</button><button class="hi" data-a="picked">Picked</button></div><button class="nope" data-a="short">Not enough here</button></div>` : `<p class="empty">${l.short ? 'You marked this one short.' : 'You have already picked this one.'}</p>${l.short ? '<div class="pk-do"><button class="ghost found" data-a="found">I found it</button></div>' : ''}`}</section>`;
}
function waiting(s) {
  const w = open().flatMap(o => o.lines.filter(l => l.id === s.id && todo(l)).map(l => [o, l.n - l.got]));
  return w.length ? w.map(([o, n]) => `<div class="wait"><span><b>${esc(o.shop)}</b><small>${o.no}, due ${o.due}</small></span><strong>${n}</strong></div>`).join('') : '<p class="empty">No open orders need this one.</p>';
}
function past(s) {
  const l = S.log.filter(e => e.id === s.id).slice(0, 4);
  return l.length ? `<div class="log slim">${l.map(e => `<div><time>${e.t}</time><span>${esc(e.text.split(' ')[0])}</span><b class="${e.n < 0 ? 'neg' : ''}">${e.n > 0 ? '+' + e.n : e.n < 0 ? '&minus;' + -e.n : ''}</b></div>`).join('')}</div>` : '<p class="empty">Nothing yet today.</p>';
}
const brand = `<span class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#D9F23B"/><path d="M8 7v18M24 7v18M8 12h16M8 20h16" stroke="#171A12" stroke-width="3" fill="none"/><rect x="12" y="14.5" width="8" height="5.5" fill="#171A12"/></svg>Packbay</span>`;
const NOTE = 'Sample project by Imeth K. Packbay is a made-up business.';
const NAV = [['home','Today'],['pick','Pick'],['scan','Scan'],['stock','Stock'],['log','History']];
const word = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const headline = () => `${open().length ? word(open().length, 'order', 'orders') + ' to pick' : 'All orders picked'}, ${word(low().length, 'bay', 'bays')} running low`;
const logList = () => `<div class="log">${S.log.map(e => `<div><time>${e.t}</time><span>${esc(e.text)}</span><b class="${e.n < 0 ? 'neg' : ''}">${e.n > 0 ? '+' + e.n : e.n < 0 ? '&minus;' + -e.n : ''}</b></div>`).join('')}</div><button class="ghost reset" data-a="reset">Put the sample data back</button>`;

/* ---- screens ---- */
function desktop() {
  const s = at(ui.bay), v = ui.view === 'stock' || ui.view === 'log' ? ui.view : 'home';
  const body = v === 'log' ? `<section class="card">${logList()}</section>`
    : v === 'stock' ? `<div class="two"><section class="card">${tools()}<div class="list" id="list">${list()}</div></section><div class="col"><aside class="card">${itemCard(sku(ui.item) || s, 1)}</aside><aside class="card"><h2>Orders waiting for it</h2>${waiting(sku(ui.item) || s)}</aside><aside class="card"><h2>What happened to it</h2>${past(sku(ui.item) || s)}</aside></div></div>`
    : `<div class="grid"><div class="col"><section class="card mapcard"><div class="h"><h2>Warehouse map</h2><p class="key"><i></i>In stock<i class="k2"></i>Running low</p></div>${map()}</section>
      <section class="card"><div class="h"><h2>Order more soon</h2><button class="link" data-a="go" data-v="stock">See all stock</button></div><div class="list">${low().slice(0, 4).map(x => `<div class="row lowr"><span class="thumb s">${pic(x.pic)}</span><span class="r-n"><b>${esc(x.name)}</b><small>Bay ${bayName(x.bay)}, minimum ${x.min}</small></span><span class="r-q low">${x.qty} left</span><button class="hi sm" data-a="fill" data-v="${x.id}">Add ${x.max - x.qty}</button></div>`).join('') || '<p class="empty">Every bay is above its minimum.</p>'}</div></section></div>
      <div class="col"><aside class="card">${ui.order ? picker() : `<div class="h"><h2>To pick today</h2></div><div class="orders">${S.orders.map(orderRow).join('')}</div>`}</aside>${!ui.order || sku(cur().id).bay !== ui.bay ? `<aside class="card">${itemCard(s)}</aside>` : ''}</div></div>`;
  return `<div class="desk"><nav class="side" aria-label="Main">${brand}${NAV.filter(n => n[0] !== 'scan' && n[0] !== 'pick').map(n => `<button data-a="go" data-v="${n[0]}" aria-current="${v === n[0]}">${ico(n[0])}${n[1]}</button>`).join('')}<p class="note">${NOTE}</p><div class="who"><i>DM</i><span>Dana M.<small>Morning shift</small></span></div></nav>
  <main><h1>${v === 'stock' ? 'Stock' : v === 'log' ? 'History' : headline()}</h1>${body}</main></div>`;
}
function phone() {
  const o = open()[0], it = ui.item && sku(ui.item);
  const b = {
    home: () => `<header class="ph">${brand}<i class="av">DM</i></header><h1>${headline()}</h1>${o ? `<button class="next" data-a="order" data-v="${o.no}"><small>Next, due ${o.due}</small><b>${esc(o.shop)}</b><span>${word(left(o), 'item', 'items')}, ${word(units(o), 'unit', 'units')} to go</span><em>${o.lines.some(l => l.got) ? 'Keep picking' : 'Start picking'}${ico('next')}</em></button>` : ''}<h2 class="sub">Warehouse map</h2><div class="card mapcard">${map()}</div><p class="note">${NOTE}</p>`,
    pick: () => ui.order ? picker() : `<h1>Orders to pick</h1><div class="orders card">${S.orders.map(orderRow).join('')}</div>`,
    stock: () => `<h1>Stock</h1>${tools()}<div class="list card" id="list">${list()}</div>`,
    log: () => `<h1>History</h1><div class="card">${logList()}</div>`,
    scan: () => `<section class="scan"><h1>Point at a barcode</h1><div class="finder"><svg viewBox="0 0 200 90" aria-hidden="true">${[4,10,14,22,27,35,38,46,54,58,66,71,79,84,92,99,103,112,118,124,133,138,146,151,158,166,171,178,186,192].map((x, i) => `<rect x="${x}" y="6" width="${[2,1,4,2,5,1,3,4,1,5,2,4][i % 12]}" height="78"/>`).join('')}</svg><i></i></div><p>The camera is off in this sample. Tap the button to scan the next item on your list.</p><button class="hi" data-a="scan">Scan</button></section>`,
  }[ui.view]();
  return `<div class="phone ${ui.order ? 'picking' : ''}"><main ${it ? 'inert' : ''}>${b}</main>${ui.order ? '' : `<nav class="tabs" aria-label="Main" ${it ? 'inert' : ''}>${NAV.map(n => `<button data-a="go" data-v="${n[0]}" aria-current="${ui.view === n[0]}">${ico(n[0])}<span>${n[1]}</span></button>`).join('')}</nav>`}
  ${it ? `<div class="shade" data-a="close"></div><div class="sheet" role="dialog" aria-label="${esc(it.name)}"><button class="iconb x" data-a="close" aria-label="Close">${ico('x')}</button>${itemCard(it, 1)}</div>` : ''}</div>`;
}
function draw() { $('#app').innerHTML = wide() ? desktop() : phone(); }
function land() { // keep keyboard and screen reader users where the change happened
  const t = $('.sheet .x') || (ui.back && document.querySelector(`[data-a="${ui.back.a}"][data-v="${ui.back.v}"]`)) || $('.picker h2') || $('h1'); ui.back = null;
  if (t) { if (!t.matches('button')) t.tabIndex = -1; t.focus({ preventScroll:true }); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const { a, v, n } = b.dataset, y = scrollY; if (['picked','adj','fill','reset'].includes(a)) hush(); // undo only covers the last thing you did
  if (a === 'item' || a === 'bay') ui.last = { a, v }; if (a === 'close') ui.back = ui.last;
  if (act[a](v, n) === 'keep') return;
  save(); draw(); scrollTo(0, a === 'go' || a === 'order' ? 0 : y);
  const un = a === 'short' && $('#toast.u button'); if (un) return un.focus();
  const f = document.querySelector(`[data-a="${a}"]${v ? `[data-v="${CSS.escape(v)}"]` : ''}${n ? `[data-n="${n}"]` : ''}`);
  if (f && !$('.sheet') && a !== 'order') f.focus({ preventScroll:true }); else if (!$('.sheet') || a === 'item' || a === 'bay') land(); else f && f.focus({ preventScroll:true });
});
document.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; $('#list').innerHTML = list(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet')) { ui.item = null; ui.back = ui.last; draw(); land(); } });
matchMedia('(min-width:900px)').addEventListener('change', () => { ui.item = null; if (ui.order) ui.view = wide() ? 'home' : 'pick'; draw(); });
draw();
