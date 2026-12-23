'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Add ?now=2027-02-12T18:05 to the address to see the page at another time.
const fake = new URLSearchParams(location.search).get('now'), shift = fake && !isNaN(new Date(fake)) ? new Date(fake) - Date.now() : 0;
const now = () => new Date(Date.now() + shift), MIN = 6e4;

/* Menu. Prices are in dollars and include GST. r = 11 inch, l = 14 inch. */
const PIZZA = {
  salami: { n: 'Hot salami', d: 'Hot salami, ham, mozzarella, chilli', r: 26, l: 34 },
  margherita: { n: 'Margherita', d: 'Tomato, fresh mozzarella, lots of basil', r: 22, l: 29, v: 1 },
  mushroom: { n: 'Mushroom', d: 'Roasted mushrooms, mozzarella, thyme', r: 24, l: 32, v: 1 },
  pepperoni: { n: 'Pepperoni', d: 'Pepperoni, mozzarella, basil', r: 25, l: 33 },
  zucchini: { n: 'Zucchini', d: 'Zucchini ribbons, ricotta, basil, lemon', r: 25, l: 33, v: 1 },
  potato: { n: 'Potato', d: 'Potato, tomato, mozzarella, rosemary', r: 23, l: 31, v: 1 }
};
const OTHER = {
  garlic: { n: 'Garlic bread', d: 'Thick toast, parsley butter', p: 11, s: 'Sides', img: 1, v: 1 },
  burrata: { n: 'Burrata', d: 'Two burrata, roasted tomatoes, basil', p: 19, s: 'Sides', img: 1, v: 1 },
  tiramisu: { n: 'Tiramisu', d: 'Coffee, mascarpone, cocoa', p: 13, s: 'Sweet', img: 1, v: 1 },
  lemon: { n: 'Lemon soda', d: '330 ml can', p: 5, s: 'Drinks', v: 1 }, orange: { n: 'Blood orange soda', d: '330 ml can', p: 5, s: 'Drinks', v: 1 },
  cola: { n: 'Cola', d: '330 ml can', p: 4.5, s: 'Drinks', v: 1 }, water: { n: 'Sparkling water', d: '750 ml bottle', p: 7, s: 'Drinks', v: 1 }
};
const EXTRA = { mozz: ['Extra mozzarella', 3], honey: ['Hot honey', 2.5], olive: ['Olives', 3], anch: ['Anchovies', 4], oil: ['Chilli oil on the side', 1.5] };
const SIZE = { r: ['Regular', '11 inch'], l: ['Large', '14 inch'] };
const ZONES = { 3997: ['Emberton', 5], 3998: ['Ashby Hill', 7], 3999: ['Coalbrook', 9] };
const OPEN = [690, 1290], WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const money = n => '$' + (n % 1 ? n.toFixed(2) : n), full = n => '$' + n.toFixed(2);
const two = n => String(n).padStart(2, '0'), clock = d => `${d.getHours() % 12 || 12}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'am' : 'pm'}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const low = s => s[0].toLowerCase() + s.slice(1);
const shut = d => d.getDay() === 1 || (d.getMonth() === 11 && d.getDate() === 25);
const dayWord = t => { const d = new Date(t), n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - at(now(), 0)) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : `on ${WD[d.getDay()]}`; };
const at = (d, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m);

/* State */
const KEY = 'cinder-crust', MAX = 20, KEEP = 120 * MIN; // an order is cleared 2 hours after its time
const S = { a: 'salami', b: 'mushroom', size: 'r', basket: [], mode: 'pickup', post: '', tried: false, slot: null, form: {}, order: null, view: 'basket', more: false, sheet: null, show: 'All', veg: false };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) for (const k of ['basket', 'mode', 'post', 'order']) if (o[k]) S[k] = o[k]; if (S.order && !(now() < S.order.slot + KEEP)) S.order = null; S.basket = S.basket.filter(l => l.id ? OTHER[l.id] : PIZZA[l.a] && (!l.b || PIZZA[l.b])); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ basket: S.basket, mode: S.mode, post: S.post, order: S.order })); } catch { } };

const pizzaPrice = (a, b, size) => b && b !== a ? (PIZZA[a][size] + PIZZA[b][size]) / 2 : PIZZA[a][size];
const each = l => l.id ? OTHER[l.id].p : pizzaPrice(l.a, l.b, l.size) + l.extras.reduce((t, x) => t + EXTRA[x][1], 0);
const nameOf = l => l.id ? OTHER[l.id].n : l.b ? `${PIZZA[l.a].n} and ${low(PIZZA[l.b].n)}` : PIZZA[l.a].n;
const count = () => S.basket.reduce((t, l) => t + l.q, 0), sub = () => S.basket.reduce((t, l) => t + each(l) * l.q, 0);
const zone = () => ZONES[S.post], fee = () => S.mode === 'delivery' && zone() ? zone()[1] : 0, total = () => sub() + fee();

const pie = (a, b) => b && b !== a ? `<span class="hf hl"><img src="${a}.webp" alt=""></span><span class="hf hr"><img src="${b}.webp" alt=""></span>` : `<img src="${a}.webp" alt="">`;

/* Half and half */
function half(turn) {
  const { a, b, size } = S, same = a === b, A = PIZZA[a], B = PIZZA[b], p = pizzaPrice(a, b, size);
  const box = $('#pie');
  if (!box.firstChild) box.innerHTML = '<span class="hf hl"></span><span class="hf hr"></span>';
  for (const [sel, id, side] of [['.hl', a, 'a'], ['.hr', b, 'b']]) {
    const h = $(sel, box); if (h.dataset.id === id) continue; h.dataset.id = id;
    const i = new Image(); i.src = id + '.webp'; i.alt = ''; if (turn) i.className = 'in-' + side; const old = $$('img', h); h.append(i); setTimeout(() => old.forEach(o => o.remove()), turn ? 420 : 0);
  }
  box.setAttribute('aria-label', same ? `A whole ${low(A.n)} pizza` : `One pizza, half ${low(A.n)} and half ${low(B.n)}`);
  for (const [sel, side, on] of [['#pickL', 'a', a], ['#pickR', 'b', b]]) $(sel).innerHTML = Object.entries(PIZZA).map(([k, x]) => `<button data-half="${side}" data-id="${k}" data-k="${side}-${k}" aria-pressed="${k === on}">${x.n}${k === on ? ` <b aria-hidden="true">${money(x[size] / 2)}</b>` : ''}</button>`).join('');
  $('#deal').innerHTML = `<div class="size" role="group" aria-label="Size">${Object.entries(SIZE).map(([k, [n, i]]) => `<button data-size="${k}" data-k="s-${k}" aria-pressed="${k === size}">${n} <span>${i}</span></button>`).join('')}</div>
    <p class="sum" aria-live="polite">${same ? `<span>Whole ${low(A.n)}</span>` : `<span>${A.n} half <b>${money(A[size] / 2)}</b></span><span>${B.n} half <b>${money(B[size] / 2)}</b></span>`}</p>
    <strong class="tot">${money(p)}</strong><button class="btn ghost ext" data-a="extras">Extras</button><button class="btn dark add" data-a="addHalf" data-k="add">Add to order</button>`;
}

/* Menu list */
function menu() {
  const tabs = ['All', 'Pizza', 'Sides', 'Sweet', 'Drinks'], see = t => S.show === 'All' || S.show === t, ok = x => !S.veg || x.v;
  $('#tabs').innerHTML = tabs.map(t => `<button data-show="${t}" data-k="t-${t}" aria-pressed="${S.show === t}">${t}</button>`).join('') + `<button class="veg" data-a="veg" data-k="veg" aria-pressed="${S.veg}"><i></i>Vegetarian</button>`;
  const v = x => x.v ? '<i class="vg" role="img" aria-label="Vegetarian">V</i>' : '';
  let h = '';
  if (see('Pizza')) h += `<h3 class="sec">Pizza</h3><ul class="pz">${Object.entries(PIZZA).filter(([, x]) => ok(x)).map(([k, x]) => `<li><button class="pie" data-open="${k}" tabindex="-1" aria-hidden="true">${pie(k)}</button><div><h4>${x.n}${v(x)}</h4><p>${x.d}</p><div class="buy"><b>${money(x.r)}</b><span>Large ${money(x.l)}</span><button class="btn" data-open="${k}" data-k="o-${k}" aria-label="Choose ${low(x.n)}">Choose</button></div></div></li>`).join('')}</ul>`;
  const rest = ['Sides', 'Sweet', 'Drinks'].filter(see).map(t => `<div class="grp ${t === 'Drinks' ? 'dr' : ''}"><h3 class="sec">${t}</h3><ul>${Object.entries(OTHER).filter(([, x]) => x.s === t && ok(x)).map(([k, x]) => `<li>${x.img ? `<span class="pie"><img src="${k}.webp" alt=""></span>` : ''}<div><h4>${x.n}${t === 'Drinks' ? '' : v(x)}</h4><p>${x.d}</p></div><b>${money(x.p)}</b><button class="btn" data-side="${k}" data-k="a-${k}" aria-label="Add ${low(x.n)}">Add</button></li>`).join('')}</ul></div>`).join('');
  $('#list').innerHTML = h + (rest ? `<div class="rest n${['Sides', 'Sweet', 'Drinks'].filter(see).length}">${rest}</div>` : '');
}

/* Pizza sheet: size, extras, quantity */
function sheet() {
  const l = S.sheet, d = $('#sheet > .in'), p = PIZZA[l.a];
  d.innerHTML = `<button class="x" data-a="shut" data-k="x" aria-label="Close"></button><div class="shp"><span class="pie">${pie(l.a, l.b)}</span></div><div class="shb"><h2>${nameOf(l)}</h2><p>${l.b ? `Half ${low(PIZZA[l.a].d)}. Half ${low(PIZZA[l.b].d)}.` : p.d + '.'}</p>
    <h3>Size</h3><div class="size" role="group" aria-label="Size">${Object.entries(SIZE).map(([k, [n, i]]) => `<button data-lsize="${k}" data-k="ls-${k}" aria-pressed="${k === l.size}">${n} <span>${i}, ${money(pizzaPrice(l.a, l.b, k))}</span></button>`).join('')}</div>
    <h3>Extras</h3><div class="exs">${Object.entries(EXTRA).map(([k, [n, c]]) => `<label><input type="checkbox" data-ex="${k}" data-k="e-${k}" ${l.extras.includes(k) ? 'checked' : ''}><span>${n}</span><b>+${money(c)}</b></label>`).join('')}</div>
    ${l.b ? '' : `<button class="lnk" data-a="split" data-k="split">Want half of another one? Make it half and half</button>`}</div>
    <div class="shf"><div class="qty"><button data-a="less" data-k="less" aria-label="One less" ${l.q < 2 ? 'disabled' : ''}>−</button><b aria-live="polite">${l.q}</b><button data-a="more" data-k="more" aria-label="One more" ${l.q > 9 ? 'disabled' : ''}>+</button></div><button class="btn dark" data-a="addSheet" data-k="as">Add to order <b>${money(each(l) * l.q)}</b></button></div>`;
}
function put(l) {
  const id = x => JSON.stringify([x.id, x.a, x.b, x.size, x.extras]), same = S.basket.find(x => id(x) === id(l));
  const had = same ? same.q : 0, got = Math.min(l.q, MAX - had); if (got > 0) same ? same.q += got : S.basket.push(l); save(); all();
  toast(got === l.q ? `Added ${low(nameOf(l))}.` : got > 0 ? `Added ${got}. ${MAX} is the most of one item online, so call us for more.` : `You already have ${MAX}, the most of one item online. Call us for more.`);
}

/* Times: every 15 minutes while we're open, from the first one the kitchen can make */
function slots() {
  const lead = S.mode === 'delivery' ? 45 : 25, n = now(); let d = new Date(n);
  for (let i = 0; i < 8; i++, d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    if (shut(d)) continue; const out = [], first = Math.max(at(d, OPEN[0]).getTime() + (S.mode === 'delivery' ? 30 : 15) * MIN, i ? 0 : n.getTime() + lead * MIN);
    for (let m = OPEN[0]; m <= OPEN[1]; m += 15) { const t = at(d, m); if (t >= first) out.push({ t: t.getTime(), full: (d.getDate() * 7 + m / 15) % 9 === 4 }); }
    if (out.some(s => !s.full)) return { day: dayWord(at(d, 720)), list: out };
  }
  return { day: 'today', list: [] };
}

/* Basket, checkout, order placed */
const row = (k, v, c = '') => `<div class="${c}"><dt>${k}</dt><dd>${v}</dd></div>`;
const totals = () => `<dl class="tots">${row('Food and drink', full(sub()))}${S.mode === 'delivery' ? row('Delivery', zone() ? full(fee()) : 'Add your postcode') : ''}${row('Total', full(total()), 'sum')}${row('GST included', full(total() / 11), 'gst')}</dl>`;
function cart() {
  const d = $('#cart > .in'), head = (t, back) => `<header>${back ? '<button class="back" data-a="toBasket" data-k="back" aria-label="Back to your order"></button>' : ''}<h2>${t}</h2><button class="x" data-a="close" data-k="cx" aria-label="Close"></button></header>`;
  if (S.view === 'done' && S.order) { d.innerHTML = head(S.order.ref ? `Order ${S.order.ref}` : 'Your order') + done(); return; }
  if (!S.basket.length) { S.view = 'basket'; d.innerHTML = head('Your order') + `<div class="cb empty"><span class="pie">${pie('margherita')}</span><h3>Nothing in here yet</h3><p>Start with a half and half, or pick from the menu.</p><button class="btn dark" data-a="toHalf">Build a pizza</button><button class="btn ghost" data-a="toMenu">See the menu</button></div>`; return; }
  const deliver = S.mode === 'delivery', s = slots(); if (!s.list.some(x => !x.full && x.t === S.slot)) S.slot = (s.list.find(x => !x.full) || {}).t || null;
  if (S.view === 'checkout') {
    const f = S.form, fld = (id, l, type, x = '') => `<div class="f"><label for="${id}">${l}</label><input id="${id}" name="${id}" type="${type}" value="${esc(f[id] || '')}" ${x} aria-describedby="e-${id}"><p class="err" id="e-${id}"></p></div>`;
    d.innerHTML = head('Last step', 1) + `<form class="cb" id="pay" novalidate><p class="when">${deliver ? `Delivery to ${zone()[0]}` : 'Pick up from 31 Furnace Road'}<b>${clock(new Date(S.slot))} ${s.day}</b></p>
      ${fld('name', 'Name for the order', 'text', 'autocomplete="name"')}${fld('mobile', 'Mobile', 'tel', 'autocomplete="tel" placeholder="0491 570 006"')}${deliver ? fld('street', `Street address in ${zone()[0]}`, 'text', 'autocomplete="street-address" placeholder="12 Kiln Street"') : ''}
      <div class="f"><label for="note">Note for the kitchen <span>Optional</span></label><textarea id="note" name="note" rows="2" maxlength="200">${esc(f.note || '')}</textarea></div>
      <div class="payw"><b>${deliver ? 'Pay at the door' : 'Pay when you pick up'}</b><p>Card or cash. We never ask for card details here.</p></div>${totals()}</form>
      <div class="cf"><button class="btn dark" form="pay" type="submit">Place order <b>${full(total())}</b></button></div>`; return;
  }
  const show = S.more ? s.list : s.list.slice(0, 6);
  d.innerHTML = head('Your order') + `<div class="cb"><ul class="lines">${S.basket.map((l, i) => `<li><span class="pie">${l.id ? (OTHER[l.id].img ? `<img src="${l.id}.webp" alt="">` : '<i class="can"></i>') : pie(l.a, l.b)}</span><div><h3>${nameOf(l)}</h3><p>${l.id ? OTHER[l.id].d : [l.b ? 'Half and half' : '', SIZE[l.size][0] + ' ' + SIZE[l.size][1], ...l.extras.map(x => low(EXTRA[x][0]))].filter(Boolean).join(', ')}</p><div class="lq"><div class="qty"><button data-line="${i}" data-by="-1" data-k="m${i}" aria-label="${l.q > 1 ? 'One less' : 'Remove'} ${low(nameOf(l))}">${l.q > 1 ? '−' : '<i class="bin"></i>'}</button><b>${l.q}</b><button data-line="${i}" data-by="1" data-k="p${i}" aria-label="One more ${low(nameOf(l))}" ${l.q > 19 ? 'disabled' : ''}>+</button></div><b>${full(each(l) * l.q)}</b></div></div></li>`).join('')}</ul>
    <div class="size mode" role="group" aria-label="Pickup or delivery"><button data-mode="pickup" data-k="mp" aria-pressed="${!deliver}">Pick up</button><button data-mode="delivery" data-k="md" aria-pressed="${deliver}">Delivery</button></div>
    ${deliver ? `<form id="post" class="f" novalidate><label for="cpost">Your postcode</label><div class="inl"><input id="cpost" name="post" inputmode="numeric" maxlength="4" autocomplete="postal-code" value="${esc(S.post)}" placeholder="3998" aria-describedby="cmsg"><button class="btn ghost">Check</button></div><p id="cmsg" class="msg ${zone() ? 'yes' : 'no'}" role="status">${postSay()}</p></form>` : ''}
    <h3 class="th">${deliver ? 'Delivery' : 'Pickup'} time ${s.day}</h3><div class="slots">${show.map(x => `<button data-slot="${x.t}" data-k="sl${x.t}" ${x.full ? 'disabled' : ''} aria-pressed="${x.t === S.slot}" ${x.full ? `aria-label="${clock(new Date(x.t))}, full"` : ''}>${clock(new Date(x.t))}</button>`).join('')}</div>${s.list.length > 6 ? `<button class="lnk" data-a="times" data-k="times">${S.more ? 'Show fewer times' : `Later times, up to ${clock(new Date(s.list[s.list.length - 1].t))}`}</button>` : ''}
    ${totals()}</div><div class="cf"><button class="btn dark" data-a="checkout" data-k="co">Go to last step <b>${full(total())}</b></button></div>`;
}
const postMsg = p => !p ? '' : ZONES[p] ? `Yes, we deliver to ${ZONES[p][0]}. It's ${money(ZONES[p][1])}.` : /^\d{4}$/.test(p) ? `Sorry, we don't deliver to ${esc(p)} yet. You can still pick up.` : 'A postcode has 4 numbers.';

const postSay = () => S.post.length === 4 || (S.tried && S.post) ? postMsg(S.post) : S.tried ? 'Type your postcode first.' : '';
// Runs as the postcode is typed. Only the answer and the totals change, so the cursor stays put.
function retotal() {
  const m = $('#cmsg'); m.className = 'msg ' + (zone() ? 'yes' : 'no'); m.textContent = postSay();
  $('#cart .tots').outerHTML = totals(); $('#cart [data-a=checkout] b').textContent = full(total());
}
const STEPS = [['Order in', 'The kitchen has it.'], ['In the oven', 'Cooking now.'], ['Ready', 'Hot and boxed.']];
function stage(o) { const t = now().getTime(); return Math.max(o.skip || 0, t >= o.slot ? 2 : t >= o.slot - 12 * MIN ? 1 : 0); }
function done() {
  const o = S.order, n = stage(o), dl = o.mode === 'delivery', d = new Date(o.slot), steps = dl ? [STEPS[0], STEPS[1], ['On its way', 'Look out for the red car.']] : STEPS;
  return `<div class="cb ok"><div class="cook s${n}"><span class="pie ghosted">${pie(o.pic.a, o.pic.b)}</span><span class="pie lit">${pie(o.pic.a, o.pic.b)}</span></div>
    <h3>${['Got it', 'It\'s in the oven', dl ? 'On its way' : 'Ready when you are'][n]}, ${esc(o.name.split(' ')[0])}</h3><p class="when">${dl ? `To ${esc(o.street)}, ${o.zone}` : 'Pick up from 31 Furnace Road, Emberton'}<b>${clock(d)} ${dayWord(o.slot)}</b></p>
    <ol class="steps">${steps.map(([t, p], i) => `<li class="${i < n ? 'was' : i === n ? 'is' : ''}" ${i === n ? 'aria-current="step"' : ''}><b>${t}</b><span>${p}</span></li>`).join('')}</ol>
    <dl class="tots">${o.lines.map(([q, t, p]) => row(`${q} x ${esc(t)}`, full(p))).join('')}${o.fee ? row('Delivery', full(o.fee)) : ''}${row(dl ? 'Pay at the door' : 'Pay when you pick up', full(o.total), 'sum')}${row('GST included', full(o.total / 11), 'gst')}</dl>
    <p class="fine">This is a sample, so nothing was sent and no pizza is coming.</p></div>
    <div class="cf two">${n < 2 ? '<button class="btn ghost" data-a="skip" data-k="skip">Show next step</button>' : ''}<button class="btn dark" data-a="fresh" data-k="fresh">Start a new order</button></div>`;
}

/* Header button, bottom bar on phones */
let heroSeen = true;
function chrome() {
  const n = count(), o = S.order && !n, b = $('#bask'), bar = $('#bar');
  b.innerHTML = o ? `Order ${S.order.ref}` : n ? `<i>${n}</i><span>Your order</span> <b>${full(sub())}</b>` : 'Your order'; b.classList.toggle('has', !!n || o);
  b.setAttribute('aria-label', o ? `See order ${S.order.ref}` : `Your order, ${n} item${n === 1 ? '' : 's'}, ${full(sub())}`);
  bar.hidden = heroSeen || !n; if (!bar.hidden) bar.innerHTML = `<button class="btn dark" data-a="open"><i>${n}</i>See your order <b>${full(sub())}</b></button>`;
}
function hold(root, fn) { const k = document.activeElement?.dataset?.k, sc = $('.cb,.shb', root), y = sc?.scrollTop || 0; fn(); const s2 = $('.cb,.shb', root); if (s2) s2.scrollTop = y; const e = k && $(`[data-k="${k}"]`, root); if (e && !e.disabled) e.focus({ preventScroll: true }); }
function all() { chrome(); if ($('#cart').open) hold($('#cart'), cart); }
let tt; const hush = () => { clearTimeout(tt); $$('.toast').forEach(t => t.classList.remove('on')); };
// The page and both panels each keep their own message box, next to the part that gets redrawn.
const toast = m => { hush(); const t = $('dialog[open] > .toast') || $('body > .toast'); t.textContent = m; t.classList.add('on'); tt = setTimeout(hush, 3200); };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), go = s => $(s).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
const shutAll = () => $$('dialog[open]').forEach(d => d.close());
const grab = () => { const f = $('#pay'); if (f) for (const k of ['name', 'mobile', 'street', 'note']) if (f.elements[k]) S.form[k] = f.elements[k].value; };

const ACT = {
  open() { hush(); S.tried = false; S.view = S.order && !S.basket.length ? 'done' : 'basket'; S.more = false; cart(); if (!$('#cart').open) $('#cart').showModal(); },
  close() { grab(); $('#cart').close(); }, shut() { $('#sheet').close(); },
  extras() { S.sheet = { a: S.a, b: S.a === S.b ? null : S.b, size: S.size, extras: [], q: 1 }; sheet(); $('#sheet').showModal(); },
  addHalf() { put({ a: S.a, b: S.a === S.b ? null : S.b, size: S.size, extras: [], q: 1 }); },
  addSheet() { $('#sheet').close(); put({ ...S.sheet }); },
  less() { S.sheet.q--; hold($('#sheet'), sheet); }, more() { S.sheet.q++; hold($('#sheet'), sheet); },
  split() { const l = S.sheet; S.a = l.a; S.size = l.size; if (S.b === S.a) S.b = Object.keys(PIZZA).find(k => k !== S.a); $('#sheet').close(); half(1); go('#half'); toast('Now pick the other half.'); },
  veg() { S.veg = !S.veg; hold(document, menu); },
  toBasket() { grab(); S.view = 'basket'; cart(); }, times() { S.more = !S.more; all(); },
  toHalf() { shutAll(); go('#half'); }, toMenu() { shutAll(); go('#menu'); },
  checkout() {
    if (S.mode === 'delivery') { S.post = $('#cpost').value.trim(); S.tried = true; save(); retotal(); if (!zone()) return $('#cpost').focus(); }
    S.view = 'checkout'; cart(); $('#name').focus();
  },
  skip() { S.order.skip = stage(S.order) + 1; save(); all(); },
  fresh() { S.order = null; S.view = 'basket'; S.slot = null; save(); shutAll(); chrome(); go('#half'); }
};
const CHECK = {
  name: v => v.trim().length > 1 ? '' : 'Please type a name so we can call it out.',
  mobile: v => /^(?:\+?61|0)4\d{8}$/.test(v.replace(/[\s()-]/g, '')) ? '' : v.trim() ? 'That needs 10 digits and starts with 04.' : 'We need a mobile in case something runs out.',
  street: v => /\d/.test(v) && /[a-z]{3}/i.test(v) ? '' : 'Please type a street number and name.'
};
const check = i => { const m = CHECK[i.name](i.value); $(`#e-${i.name}`).textContent = m; i.setAttribute('aria-invalid', !!m); return !m; };

document.addEventListener('click', e => {
  if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { grab(); e.target.close(); } return; }
  const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset;
  if (d.half) { S[d.half] = d.id; hold(document, () => half(1)); }
  else if (d.size) { S.size = d.size; hold(document, half); }
  else if (d.lsize) { S.sheet.size = d.lsize; hold($('#sheet'), sheet); }
  else if (d.open) { S.sheet = { a: d.open, b: null, size: 'r', extras: [], q: 1 }; sheet(); $('#sheet').showModal(); }
  else if (d.side) put({ id: d.side, q: 1 });
  else if (d.show) { S.show = d.show; hold(document, menu); }
  else if (d.line) { const l = S.basket[d.line]; l.q += +d.by; if (l.q < 1) { S.basket.splice(d.line, 1); } save(); all(); }
  else if (d.mode) { S.mode = d.mode; S.slot = null; save(); all(); }
  else if (d.slot) { S.slot = +d.slot; all(); }
  else if (d.a) ACT[d.a]();
});
document.addEventListener('change', e => { const k = e.target.dataset.ex; if (!k) return; const x = S.sheet.extras; e.target.checked ? x.push(k) : x.splice(x.indexOf(k), 1); x.sort(); hold($('#sheet'), sheet); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'zone') { const v = f.post.value.trim(), m = $('#zmsg'); m.className = 'msg ' + (ZONES[v] ? 'yes' : 'no'); m.textContent = v ? postMsg(v) : 'Type your postcode first.'; if (ZONES[v]) { S.post = v; save(); } return; }
  if (f.id === 'post') { S.post = f.post.value.trim(); S.tried = true; save(); retotal(); return; }
  const el = f.elements, bad = ['name', 'mobile', 'street'].filter(k => el[k] && !check(el[k])); if (bad.length) return el[bad[0]].focus();
  grab(); const s = slots(), F = S.form;
  if (S.mode === 'delivery' && !zone()) { S.view = 'basket'; S.tried = true; return cart(); }
  if (!s.list.some(x => !x.full && x.t === S.slot)) { S.view = 'basket'; S.slot = null; cart(); return toast('That time has passed. Please pick another.'); }
  const pz = S.basket.find(l => !l.id) || { a: 'margherita' };
  S.order = { ref: String(100 + Math.floor(Date.now() / 1e3) % 900), name: F.name.trim(), mode: S.mode, street: (F.street || '').trim(), zone: zone()?.[0], slot: S.slot, fee: fee(), total: total(), pic: { a: pz.a, b: pz.b }, lines: S.basket.map(l => [l.q, nameOf(l) + (l.size === 'l' ? ', large' : ''), each(l) * l.q]) };
  S.basket = []; S.view = 'done'; save(); all(); $('#cart .cb').scrollTop = 0; $('#cart .x').focus();
});
document.addEventListener('focusout', e => { if (e.target.closest('#pay') && CHECK[e.target.name] && e.target.value) check(e.target); });
document.addEventListener('input', e => {
  if (e.target.id === 'cpost') { S.post = e.target.value.trim(); S.tried = false; save(); retotal(); }
  if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
new IntersectionObserver(e => { heroSeen = e[0].isIntersecting; chrome(); }, { threshold: .15 }).observe($('#half'));
setInterval(() => {
  if (S.order && now() >= S.order.slot + KEEP) { S.order = null; if (S.view === 'done') S.view = 'basket'; save(); all(); }
  else if ($('#cart').open && S.view === 'done') all();
}, 15e3);

/* Hours and delivery */
(() => {
  const n = now(), m = n.getHours() * 60 + n.getMinutes(), t = x => clock(at(n, x)); let d = new Date(n), i = 0;
  if (shut(d) || m >= OPEN[1]) do { i++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); } while (shut(d));
  $('#open').textContent = !i && m >= OPEN[0] ? `Open now until ${t(OPEN[1])}` : `Closed now. Opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : 'on ' + WD[d.getDay()]} at ${t(OPEN[0])}`;
  $('#hours').innerHTML = row('Tuesday to Sunday', `${t(OPEN[0])} to ${t(OPEN[1])}`, n.getDay() !== 1 ? 'on' : '') + row('Monday', 'Closed', n.getDay() === 1 ? 'on' : '') + row('Christmas Day', 'Closed');
  $('#zones').innerHTML = Object.entries(ZONES).map(([p, [z, c]]) => row(`${z}, ${p}`, money(c))).join('');
})();
half(); menu(); chrome(); save();
