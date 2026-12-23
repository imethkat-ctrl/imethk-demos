// Pot & Frond: a sample plant shop. Everything stays in this browser. Nothing is sent anywhere.
const FREE = 90, SHIP = 12;
// bg comes from each photo (backdrop, pot or leaf). foot = where the pot meets the floor, as a share of the picture width.
const P = [
  { id:'lily', lines:['Peace','lily'], name:'Peace lily', latin:'Spathiphyllum', bg:'#8FB9C9', ink:'#0B3342', w:830, h:961, foot:[.389,.696],
    say:'Droops when it needs a drink, then picks itself up in a few hours.', light:['low','bright'], lightText:'Low to bright, out of direct sun', water:'When the top 2 cm of soil is dry', pet:'no', petText:'Not safe for cats or dogs if chewed',
    care:'Keep it away from hot windows, as direct sun burns the leaves. Brown tips usually mean the air is dry, so mist it or stand it near the shower.', pots:[['12 cm',28,30],['17 cm',45,50],['25 cm',82,75]] },
  { id:'rubber', lines:['Rubber','plant'], name:'Rubber plant', latin:'Ficus elastica', bg:'#E3AA3A', ink:'#4B1016', w:746, h:871, foot:[.31,.7],
    say:'Big burgundy leaves. Wipe the dust off and they shine like shoes.', light:['bright'], lightText:'Bright, a metre or so from a window', water:'When the top 3 cm of soil is dry', pet:'no', petText:'Not safe for cats or dogs if chewed',
    care:'It likes to stay in one spot. Turn the pot a little each month so it grows straight. The sap can bother your skin, so wear gloves when you prune.', pots:[['12 cm',26,35],['17 cm',42,60],['25 cm',79,95]] },
  { id:'cactus', lines:['Easter lily','cactus'], name:'Easter lily cactus', latin:'Echinopsis', bg:'#EC9CA4', ink:'#560C26', w:693, h:839, foot:[.163,.821],
    say:'All the sun you have and a drink now and then. That is the whole job.', light:['sunny'], lightText:'Full sun, on the windowsill', water:'Every 2 to 3 weeks, less in winter', pet:'yes', petText:'Not toxic to cats or dogs, but it is spiky', petNote:'Not the same plant as Easter lily, which is toxic to cats.',
    care:'Use a gritty cactus mix and let it dry right out between drinks. Keep it up high, because the spines still hurt a curious nose.', pots:[['9 cm',18,10],['12 cm',29,16],['17 cm',54,24]] },
  { id:'monstera', lines:['Monstera'], name:'Monstera', latin:'Monstera deliciosa', bg:'#EBC5A7', ink:'#6A2410', w:861, h:1028, foot:[.544,.847],
    say:'New leaves unroll with the splits already in them. It never gets old.', light:['bright'], lightText:'Bright, out of direct sun', water:'When the top 3 cm of soil is dry', pet:'no', petText:'Not safe for cats or dogs if chewed',
    care:'It climbs in the wild, so give it a pole once it leans. Small leaves with no splits mean it wants more light.', pots:[['12 cm',26,30],['17 cm',44,55],['25 cm',84,90]] },
  { id:'fern', lines:['Boston','fern'], name:'Boston fern', latin:'Nephrolepis exaltata', bg:'#1F4A35', ink:'#CDEE82', w:1157, h:840, foot:[.387,.564],
    say:'Loves a steamy bathroom with a decent window. Safe for the cat, too.', light:['bright'], lightText:'Bright, out of direct sun', water:'Keep the soil damp, never soggy', pet:'yes', petText:'Not toxic to cats or dogs',
    care:'Dry air is what upsets it. If the fronds go crisp, trim them at the base and water more often. New ones come through quickly.', pots:[['12 cm',19,25],['17 cm',34,40],['25 cm',62,60]] },
  { id:'snake', lines:['Snake','plant'], name:'Snake plant', latin:'Dracaena trifasciata', bg:'#DFE28F', ink:'#143E2C', w:701, h:1064, foot:[.415,.648],
    say:'Forget about it for two weeks. It will not mind.', light:['low','bright'], lightText:'Anywhere from low to bright', water:'Every 2 to 4 weeks', pet:'no', petText:'Not safe for cats or dogs if chewed',
    care:'Too much water is the only real way to kill it. Let the soil dry all the way through, then water well and tip out what drains.', pots:[['12 cm',24,35],['17 cm',38,60],['25 cm',74,90]] },
  { id:'olive', lines:['Olive','tree'], name:'Olive tree', latin:'Olea europaea', bg:'#BDB8CF', ink:'#2A1F55', w:523, h:1003, foot:[.291,.669],
    say:'A small tree for a sunny balcony. It wants the brightest spot you have.', light:['sunny'], lightText:'Full sun, best outdoors', water:'When the top 5 cm of soil is dry', pet:'ask', petText:'Not on the list we use, so ask your vet',
    care:'It can live inside for a while, but it is happiest out on a balcony or by a door. Clip the head in late winter to keep it round.', pots:[['17 cm',38,60],['25 cm',69,90],['30 cm',98,120]] },
  { id:'can', lines:['Watering','can'], name:'Watering can', latin:'Solid brass', bg:'#D3BFA6', ink:'#43260A', tool:1, w:816, h:688, foot:[.071,.453],
    say:'A long spout, so the water goes in the pot and not on the floor.', light:[], care:'Empty it between uses and dry it with a cloth. The brass gets darker with age. A little lemon and salt brings the shine back.', pots:[['0.9 L',45,22],['1.5 L',62,27]] },
];
const byId = id => P.find(p => p.id === id);
const LIGHT = { any:'Any light', sunny:'Sunny', bright:'Bright', low:'Low light' };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const money = n => '$' + n.toLocaleString('en-AU');
const longest = s => Math.max(...s.split(/\s+/).map(w => w.length)), MOST = 9; // most of one size in a basket
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('pf-' + k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('pf-' + k, JSON.stringify(v)) } catch {} };

let basket = load('basket', []).filter(b => byId(b.id) && byId(b.id).pots[b.pot] && b.n > 0);
let saved = load('saved', []).filter(byId), order = load('order', null);
let filt = { light:'any', pet:false }, at = load('at', 0) % P.length, pot = {}, qty = 1, how = 'deliver';

const count = () => basket.reduce((a, b) => a + b.n, 0);
const sub = () => basket.reduce((a, b) => a + b.n * byId(b.id).pots[b.pot][1], 0);
const ship = () => how === 'pickup' || sub() >= FREE ? 0 : SHIP;

const ic = {
  pot:'<path d="M12 12c0-5 3-8 8-8 0 5-3 8-8 8zm0 0c-1-3-3.5-5-7-5 0 3.500 3 5 7 5zM6 14h12l-1.500 6h-9z"/>', grid:'<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>',
  heart:'<path d="M12 20S4 15 4 9.200C4 6.500 6 4.700 8.200 4.700c1.600 0 3 .9 3.800 2.300.8-1.400 2.200-2.300 3.800-2.300C18 4.700 20 6.500 20 9.200 20 15 12 20 12 20z"/>', bag:'<path d="M5 9h14l-1.300 10.500H6.300zM8.500 9c0-3 1.500-5 3.500-5s3.500 2 3.500 5"/>',
  back:'<path d="M14.500 5 8 12l6.500 7"/>', next:'<path d="M9.500 5 16 12l-6.500 7"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', minus:'<path d="M6 12h12"/>', plus:'<path d="M6 12h12M12 6v12"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', drop:'<path d="M12 3.500c3.500 4.300 5.500 7.300 5.500 10a5.500 5.500 0 0 1-11 0c0-2.700 2-5.700 5.500-10z"/>',
  paw:'<path d="M12 12c2.500 0 5 2.500 5 5 0 1.700-1.200 2.500-2.500 2.500-1 0-1.600-.5-2.500-.5s-1.500.5-2.500.5C8.200 19.500 7 18.700 7 17c0-2.500 2.500-5 5-5z"/><ellipse cx="5.500" cy="11" rx="1.500" ry="2"/><ellipse cx="9.500" cy="7" rx="1.600" ry="2.200"/><ellipse cx="14.500" cy="7" rx="1.600" ry="2.200"/><ellipse cx="18.500" cy="11" rx="1.500" ry="2"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ic[n]}</svg>`;
const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 17C16 8 21 4 27 4c0 8-4.500 12-11 13zm0 0C15 11 11 8 5 9c0 5 4.500 8 11 8zM8 20h16l-2.300 8.500H10.300z"/></svg>`;
const tone = p => `--bg:${p.bg};--ink:${p.ink}`;
const plant = (p, cls = '', lazy = true) => `<span class="plant ${cls}" style="--ar:${p.w}/${p.h};--fx:${((p.foot[0] + p.foot[1]) / 2 * 100).toFixed(1)}%;--fw:${((p.foot[1] - p.foot[0]) * 100).toFixed(1)}%"><i></i><img src="${p.id}.webp" width="${p.w}" height="${p.h}" alt=""${lazy ? ' loading="lazy"' : ''}></span>`;
const big = p => p.lines.map(l => `<span>${esc(l)}</span>`).join(' ');
const heart = p => `<button class="heart" data-a="save" data-v="${p.id}" aria-pressed="${saved.includes(p.id)}" aria-label="Save ${p.name}">${icon('heart')}</button>`;
const lightWords = p => p.light.length > 1 ? 'Low or bright light' : LIGHT[p.light[0]] + (p.light[0] === 'sunny' ? ' spot' : ' light');

/* ---------- colour ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})` };
function paint(bg, ink, live) {
  const r = document.documentElement;
  r.classList.toggle('live', !!live); r.style.setProperty('--bg', bg); r.style.setProperty('--ink', ink);
  $('meta[name=theme-color]').content = bg;
}

/* ---------- header, tabs, footer ---------- */
function chrome(view) {
  const n = count(), it = [['', 'Plants', 'pot'], ['browse', 'Browse', 'grid'], ['saved', 'Saved', 'heart'], ['basket', 'Basket', 'bag']];
  const cur = view === 'plant' ? '' : view === 'checkout' ? 'basket' : view, badge = v => v === 'basket' && n ? `<b class="n">${n}</b>` : '';
  const say = v => v === 'basket' ? ` aria-label="Basket, ${n} ${n === 1 ? 'item' : 'items'}"` : '';
  $('#top').innerHTML = `<a class="logo" href="#/">${logo}<span>Pot & Frond</span></a><nav aria-label="Shop">${it.map(([v, t]) => `<a href="#/${v}"${say(v)}${cur === v ? ' aria-current="page"' : ''}>${t}${badge(v)}</a>`).join('')}</nav>`;
  $('#tabs').innerHTML = it.map(([v, t, i]) => `<a href="#/${v}"${say(v)}${cur === v ? ' aria-current="page"' : ''}><span>${icon(i)}${badge(v)}</span>${t}</a>`).join('');
  document.body.dataset.view = view || 'home'; bag();
}
function bag() { const b = $('.bk'), n = count(); if (b) { b.innerHTML = icon('bag') + (n ? `<b class="n">${n}</b>` : ''); b.setAttribute('aria-label', `Basket, ${n} ${n === 1 ? 'item' : 'items'}`) } }
let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400) }
const foot = () => `<footer><p><b>Pot & Frond</b> sends potted plants across Victoria. Delivery is ${money(SHIP)}, or free from ${money(FREE)}.</p><p>Sample project by Imeth K. Pot & Frond is a made‑up business.</p></footer>`;

/* ---------- home: swipe between plants ---------- */
function home() {
  const spots = [['sunny', 'In the sun', 'Windowsills and balconies', 'cactus'], ['bright', 'A bright room', 'Near a window, no direct sun', 'monstera'], ['low', 'A darker corner', 'Hallways, desks, south rooms', 'snake'], ['pet', 'Near a cat or dog', 'Not toxic if they chew it', 'fern']];
  $('#main').innerHTML = `<section class="deck" aria-label="Our plants">
    <div class="track" tabindex="0" role="group" aria-label="Swipe, or use the arrow keys, to change plant">${P.map(p => `<div class="slide" style="${tone(p)}"><p class="big" aria-hidden="true">${big(p)}</p>${plant(p, p.id, false)}</div>`).join('')}</div>
    <button class="arrow l" data-a="step" data-v="-1" aria-label="Previous plant">${icon('back')}</button><button class="arrow r" data-a="step" data-v="1" aria-label="Next plant">${icon('next')}</button>
    <div class="info"></div>
    <div class="dots" role="group" aria-label="Choose a plant">${P.map((p, i) => `<button data-a="to" data-v="${i}" style="${tone(p)}" aria-label="${p.name}"><i><img src="${p.id}.webp" alt=""></i></button>`).join('')}</div>
  </section>
  <section class="spots"><h2>Where will it live?</h2><div>
    ${spots.map(([k, a, b, i]) => { const q = byId(i); return `<button data-a="spot" data-v="${k}" style="${tone(q)}"><span><b>${a}</b>${b}</span>${plant(q, q.id)}</button>` }).join('')}
  </div></section>${foot()}`;
  info(); fit(); const t = $('.track'); t.scrollLeft = at * t.clientWidth; ride();
  let tick; t.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; ride() }) }, { passive: true });
  t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) } });
  for (const n of ['pointerdown', 'wheel']) t.addEventListener(n, () => aim = null, { passive: true });
}
function info() {
  const p = P[at], pet = p.pet === 'yes' ? 'Pet safe' : p.pet === 'no' ? 'Not pet safe' : 'Pets: ask your vet';
  $('.info').innerHTML = `<h1 class="vh">${p.name}</h1><p class="say">${p.say}</p><p class="chips">${p.tool ? '<span>Solid brass</span><span>Two sizes</span>' : `<span>${icon('sun')}${lightWords(p)}</span><span>${icon('paw')}${pet}</span>`}</p><div class="buy"><p>from <b>${money(p.pots[0][1])}</b></p><a class="btn" href="#/plant/${p.id}">${p.tool ? 'Choose a size' : 'Choose a pot'}${icon('next')}</a></div>`;
  $$('.dots button').forEach((b, i) => b.setAttribute('aria-pressed', i === at));
  const d = $('.dots'), b = $$('.dots button')[at]; d.scrollLeft = b.offsetLeft - d.clientWidth / 2 + b.offsetWidth / 2;
}
function ride() { // blend the page colour as the plants slide past
  const t = $('.track'); if (!t || !t.clientWidth) return;
  const x = Math.max(0, Math.min(P.length - 1, t.scrollLeft / t.clientWidth)), a = Math.floor(x), b = Math.min(P.length - 1, a + 1), f = x - a, near = Math.round(x);
  paint(f < .01 ? P[a].bg : mix(P[a].bg, P[b].bg, Math.max(0, Math.min(1, (f - .15) / .7))), P[near].ink, true);
  $$('.slide').forEach((e, i) => e.style.setProperty('--o', calm ? 0 : Math.max(-1, Math.min(1, i - x)).toFixed(3)));
  if (near !== at) { at = near; save('at', at); info() }
}
let aim = null, aimT; // where the last tap is heading, so quick taps on the arrows all count
const step = n => go((aim ?? at) + n);
function go(i) { const t = $('.track'); i = (i + P.length) % P.length; aim = i; clearTimeout(aimT); aimT = setTimeout(() => aim = null, 900); t.scrollTo({ left: i * t.clientWidth, behavior: calm || Math.abs(i - at) > 1 ? 'instant' : 'smooth' }) }
const pen = document.createElement('canvas').getContext('2d');
function fit() { // the biggest name that fits its space
  $$('.big').forEach(e => {
    pen.font = '900 100px Gabarito';
    const wide = Math.max(...$$('span', e).map(x => pen.measureText(x.textContent).width)) * .985, cap = parseFloat(getComputedStyle(e).getPropertyValue('--cap')) || 130;
    e.style.fontSize = Math.min(cap, (e.clientWidth || 340) / wide * 100) + 'px';
  });
}

/* ---------- browse and saved ---------- */
const tile = p => `<article class="tile" style="${tone(p)}"><a href="#/plant/${p.id}">${plant(p, p.id)}<h3>${p.name}</h3><p>${p.tool ? 'Solid brass' : lightWords(p)}</p><b>from ${money(p.pots[0][1])}</b></a>${heart(p)}</article>`;
const match = () => P.filter(p => (filt.light === 'any' || p.light.includes(filt.light)) && (!filt.pet || p.pet === 'yes'));
function browse() {
  paint('#FFFFFF', '#14211A');
  $('#main').innerHTML = `<div class="page"><h1 tabindex="-1">What's your light like?</h1>
  <div class="filters"><fieldset><legend class="vh">Light</legend>${Object.entries(LIGHT).map(([k, t]) => `<label><input type="radio" name="light" value="${k}"${filt.light === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
  <label class="tog"><input type="checkbox" id="pet"${filt.pet ? ' checked' : ''}><i></i><span>Safe for pets</span></label></div><p class="count" role="status"></p><div class="grid"></div></div>${foot()}`;
  list();
}
function list() {
  const m = match(), n = m.filter(p => !p.tool).length, l = { any:'', sunny:' for a sunny spot', bright:' for a bright room', low:' for low light' }[filt.light];
  $('.count').textContent = !m.length ? 'No plants match' : n === 7 ? '7 plants, and a can to water them' : `${n} ${n === 1 ? 'plant' : 'plants'}${l}${filt.pet ? (l ? ', safe for pets' : ' safe for pets') : ''}`;
  $('.grid').innerHTML = m.length ? m.map(tile).join('') : `<div class="none"><h2>Nothing here is safe for pets in low light</h2><p>The closest match is the Boston fern. It isn't toxic to cats or dogs, but it needs a bright room.</p><button class="btn" data-a="spot" data-v="petbright">Show pet safe plants for a bright room</button></div>`;
  if (filt.pet && m.length) $('.grid').insertAdjacentHTML('beforeend', `<p class="note">We check our plants against the ASPCA list of toxic plants. If your pet eats any plant and seems unwell, call your vet.</p>`);
}
function savedView() {
  paint('#FFFFFF', '#14211A');
  $('#main').innerHTML = `<div class="page"><h1 tabindex="-1">${saved.length ? 'Saved for later' : 'Nothing saved yet'}</h1>${saved.length ? `<div class="grid">${saved.map(byId).map(tile).join('')}</div>` : `<div class="none"><p>Tap the heart on any plant and it will wait for you here.</p><a class="btn" href="#/browse">Browse plants</a></div>`}</div>${foot()}`;
}

/* ---------- product ---------- */
function product(id) {
  const p = byId(id); if (!p) return location.hash = '#/browse';
  at = P.indexOf(p); save('at', at); qty = 1; if (pot[id] == null) pot[id] = 1; paint(p.bg, p.ink);
  const near = [P[(at + P.length - 1) % P.length], P[(at + 1) % P.length]];
  $('#main').innerHTML = `<article class="prod" style="${tone(p)}">
  <div class="stage"><div class="sbar"><a class="round" href="#/browse" aria-label="Back to all plants">${icon('back')}</a><a class="round bk" href="#/basket"></a>${heart(p)}</div><h1 class="big" tabindex="-1" aria-label="${p.name}">${big(p)}</h1>${plant(p, p.id, false)}</div>
  <div class="side"><p class="say">${p.say}</p>
    <fieldset class="pots"><legend>${p.tool ? 'Size' : 'Pot size'}</legend><div>${p.pots.map(([t, c], i) => `<label><input type="radio" name="pot" value="${i}"${pot[id] === i ? ' checked' : ''}><span>${p.tool ? '' : `<svg viewBox="0 0 40 40" aria-hidden="true" style="--z:${[.5, .72, 1][i]}"><path d="M4 6h32v7h-3l-3 25H10L7 13H4z"/></svg>`}<b>${t}</b><em>${money(c)}</em></span></label>`).join('')}</div></fieldset>
    <p class="tall" role="status"></p>
    <div class="add"><div class="step"><button data-a="q" data-v="-1" aria-label="One fewer">${icon('minus')}</button><output>1</output><button data-a="q" data-v="1" aria-label="One more">${icon('plus')}</button></div><button class="btn" data-a="add" data-v="${id}"></button></div>
    ${p.tool ? '' : `<dl><div>${icon('sun')}<dt>Light</dt><dd>${p.lightText}</dd></div><div>${icon('drop')}<dt>Water</dt><dd>${p.water}</dd></div><div>${icon('paw')}<dt>Pets</dt><dd>${p.petText}${p.petNote ? `<small>${p.petNote}</small>` : ''}</dd></div></dl>`}
    <details><summary>${p.tool ? 'Looking after it' : 'Keeping it happy'}${icon('plus')}</summary><p>${p.care}</p>${p.tool ? '' : `<p>Botanical name: <i lang="la">${p.latin}</i></p>`}</details>
    <details><summary>Delivery${icon('plus')}</summary><p>${money(SHIP)} anywhere in Victoria, free from ${money(FREE)}, or pick it up from the greenhouse in Brunswick for nothing.${p.tool ? '' : ' It arrives already potted.'}</p></details></div></article>
  <nav class="near" aria-label="More plants">${near.map((q, i) => `<a href="#/plant/${q.id}" style="${tone(q)}"><span>${i ? 'Next' : 'Before'}<b>${q.name}</b></span>${plant(q, q.id)}</a>`).join('')}</nav>${foot()}`;
  fit(); potSet(p); bag();
}
function potSet(p) {
  const i = pot[p.id], [, c, h] = p.pots[i];
  $('.stage .plant').style.setProperty('--grow', p.pots.length === 2 ? [.86, 1][i] : [.8, .92, 1][i]);
  $('.tall').textContent = p.tool ? `${h} cm tall` : `About ${h} cm tall, pot included`; $('.add output').textContent = qty; $('.add .btn').textContent = `Add to basket, ${money(c * qty)}`; $('.add [data-v="-1"]').disabled = qty < 2;
}

/* ---------- basket ---------- */
const VINE = 'M4 26C40 10 70 38 110 24s70-14 106 2 66 10 100-4';
function vine() { // a stem that grows leaves as you get closer to free delivery
  const s = sub(), f = Math.min(1, s / FREE), leaf = [[62, 25, -40], [112, 23, 140], [160, 17, -30], [214, 26, 150], [262, 32, -35], [308, 25, 160]];
  return `<div class="vine"><p>${f >= 1 ? '<b>Free delivery.</b> You made it.' : `<b>${money(FREE - s)} to go</b> for free delivery`}</p><svg viewBox="0 0 320 46" role="img" aria-label="${money(Math.min(s, FREE))} of ${money(FREE)} towards free delivery"><path class="v0" d="${VINE}"/><path class="v1" pathLength="100" stroke-dasharray="${(f * 100).toFixed(1)} 200" d="${VINE}"/>${leaf.map(([x, y, r]) => `<path class="lf${f >= x / 312 ? ' on' : ''}" transform="translate(${x} ${y}) rotate(${r})" d="M0 0C3-9 12-12 20-9 17 0 9 4 0 0z"/>`).join('')}</svg></div>`;
}
const totals = () => `<dl class="tot"><div><dt>${count()} ${count() === 1 ? 'item' : 'items'}</dt><dd>${money(sub())}</dd></div><div><dt>${how === 'pickup' ? 'Pick up' : 'Delivery'}</dt><dd>${ship() ? money(ship()) : 'Free'}</dd></div><div class="sum"><dt>Total</dt><dd>${money(sub() + ship())}</dd></div></dl>`;
function basketView() {
  how = 'deliver'; paint('#FFFFFF', '#14211A');
  if (!basket.length) return $('#main').innerHTML = `<div class="page"><h1 tabindex="-1">Your basket is empty</h1><div class="none"><p>Tell us what your light is like and we'll show you what grows in it.</p><a class="btn" href="#/browse">Browse plants</a></div></div>${foot()}`;
  $('#main').innerHTML = `<div class="bask"><div class="bhead"><h1 tabindex="-1">Your basket</h1>${vine()}</div><ul class="bands">${basket.map((b, i) => { const p = byId(b.id), [t, c] = p.pots[b.pot]; return `<li style="${tone(p)}">${plant(p, p.id)}<div class="bt"><a href="#/plant/${p.id}">${p.name}</a><p>${t}${p.tool ? '' : ' pot'}</p><div class="step"><button data-a="n" data-v="${i}" data-d="-1" aria-label="${b.n === 1 ? 'Remove' : 'One fewer'} ${p.name}">${icon(b.n === 1 ? 'x' : 'minus')}</button><output>${b.n}</output><button data-a="n" data-v="${i}" data-d="1" aria-label="One more ${p.name}"${b.n >= MOST ? ' disabled' : ''}>${icon('plus')}</button></div></div><b class="pr">${money(c * b.n)}</b></li>` }).join('')}</ul>
  <aside class="pay">${totals()}<div class="cbar"><p>${ship() ? 'With delivery' : 'Free delivery'}<b>${money(sub() + ship())}</b></p><a class="btn" href="#/checkout">Check out</a></div><p>Plants arrive already potted. You can pick a delivery day next.</p></aside></div>${foot()}`;
}

/* ---------- checkout ---------- */
const key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function holidays(y) { // Victorian public holidays for any year
  const on = (m, d) => new Date(y, m - 1, d), nth = (m, day, n) => on(m, 1 + (day - on(m, 1).getDay() + 7) % 7 + (n - 1) * 7), plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), out = [];
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), e = h + l - 7 * m + 114;
  const easter = on(Math.floor(e / 31), e % 31 + 1), ny = on(1, 1), au = on(1, 26), xmas = on(12, 25), box = on(12, 26), gf = on(9, 30);
  out.push(ny); if (ny.getDay() === 6) out.push(on(1, 3)); if (ny.getDay() === 0) out.push(on(1, 2)); // weekend New Year also gets the Monday
  out.push(au.getDay() === 6 ? on(1, 28) : au.getDay() === 0 ? on(1, 27) : au); // Australia Day moves to the Monday
  out.push(nth(3, 1, 2), plus(easter, -2), plus(easter, -1), easter, plus(easter, 1), on(4, 25), nth(6, 1, 2), nth(11, 2, 1)); // Labour Day, Easter, Anzac Day, King's Birthday, Melbourne Cup
  out.push(plus(gf, -((gf.getDay() + 1) % 7) - 1)); // Friday before the AFL Grand Final, taken as the last Saturday in September. The AFL sets the real date.
  out.push(xmas, box); if (xmas.getDay() === 6 || xmas.getDay() === 0) out.push(on(12, 27)); if (box.getDay() === 6 || box.getDay() === 0) out.push(on(12, 28));
  return out.map(key);
}
const days = (from = new Date()) => { // the next four delivery days, skipping Sundays and public holidays
  const o = [], d = new Date(from), f = x => d.toLocaleDateString('en-AU', x); d.setDate(d.getDate() + 2);
  while (o.length < 4) { if (d.getDay() && !holidays(d.getFullYear()).includes(key(d))) o.push([f({ weekday:'short' }), f({ day:'numeric', month:'short' }), f({ weekday:'long', day:'numeric', month:'long' })]); d.setDate(d.getDate() + 1) }
  return o;
};
function checkout() {
  if (!basket.length) return location.hash = '#/basket';
  const p = byId(basket[0].id), f = (id, t, x = '') => `<div class="f"><label for="${id}">${t}</label><input id="${id}" name="${id}" ${x} aria-describedby="${id}-e"><p class="e" id="${id}-e"></p></div>`; paint(p.bg, p.ink);
  $('#main').innerHTML = `<div class="chk"><form novalidate><h1 tabindex="-1"></h1>
  <fieldset class="how"><legend class="vh">Delivery or pick up</legend>${[['deliver', 'Deliver', sub() >= FREE ? 'Free' : money(SHIP)], ['pickup', 'Pick up', 'Brunswick, free']].map(([k, a, b]) => `<label><input type="radio" name="how" value="${k}"${how === k ? ' checked' : ''}><span><b>${a}</b>${b}</span></label>`).join('')}</fieldset>
  <div class="two">${f('name', 'Your name', 'autocomplete="name"')}${f('phone', 'Mobile', 'type="tel" inputmode="tel" autocomplete="tel"')}</div>${f('email', 'Email', 'type="email" inputmode="email" autocomplete="email"')}
  <div class="addr">${f('street', 'Street address', 'autocomplete="address-line1"')}<div class="two">${f('suburb', 'Suburb', 'autocomplete="address-level2"')}${f('postcode', 'Postcode', 'inputmode="numeric" maxlength="4" autocomplete="postal-code"')}</div></div>
  <fieldset class="days"><legend>Pick a day</legend><div>${days().map(([a, b, c], i) => `<label><input type="radio" name="day" value="${c}"${i ? '' : ' checked'}><span><b>${a}</b>${b}</span></label>`).join('')}</div></fieldset>
  <div class="f"><label for="note">Note for the driver (optional)</label><input id="note" name="note" maxlength="120" placeholder="Leave them in the shade by the door"></div></form>
  <aside><h2>Your order</h2><ul>${basket.map(b => { const p = byId(b.id), [t, c] = p.pots[b.pot]; return `<li><span class="mini" style="${tone(p)}"><img src="${p.id}.webp" alt=""></span><span><b>${p.name}</b>${t}${b.n > 1 ? `, ${b.n} of them` : ''}</span><b>${money(c * b.n)}</b></li>` }).join('')}</ul><div id="tot"></div><p class="bad" role="alert"></p><button class="btn" data-a="place">Place order</button><p>This is a sample shop, so there's no card step and nothing gets sent.</p></aside></div>`;
  addr();
}
function addr() { const pick = how === 'pickup'; $('.addr').hidden = pick; $('#note').closest('.f').hidden = pick; $('.chk h1').textContent = pick ? 'Who is picking up?' : count() === 1 ? 'Where should we send it?' : 'Where should we send them?'; $('#tot').innerHTML = totals() }
const rules = {
  name: v => v.trim().length > 1 || 'Please tell us your name', phone: v => /^(\+?61|0)[2-478]\d{8}$/.test(v.replace(/[\s()-]/g, '')) || 'Use an Australian number, like 0491 570 006',
  email: v => /^\S+@\S+\.[a-z]{2,}$/i.test(v.trim()) || 'It should look like sam@example.com', street: v => /\d/.test(v) && v.trim().length > 5 || 'Add your street number and name', suburb: v => v.trim().length > 2 || 'Add your suburb',
  postcode: v => !/^\d{4}$/.test(v) ? 'Postcodes have 4 numbers' : v[0] === '3' || 'Sorry, we only deliver in Victoria',
};
function check(id) { const e = $('#' + id), r = rules[id](e.value); e.setAttribute('aria-invalid', r !== true); $('#' + id + '-e').textContent = r === true ? '' : r; return r === true }
function place() {
  const bad = Object.keys(rules).filter(k => !(how === 'pickup' && ['street', 'suburb', 'postcode'].includes(k))).filter(k => !check(k));
  $('.bad').textContent = bad.length ? `${bad.length === 1 ? 'One thing needs' : bad.length + ' things need'} fixing first.` : '';
  if (bad.length) return $('#' + bad[0]).focus();
  const v = k => $('#' + k).value.trim();
  order = { no: 'PF-' + (4100 + Math.floor(Math.random() * 800)), who: v('name').split(' ')[0], how, day: $('[name=day]:checked').value, to: how === 'pickup' ? 'the greenhouse in Brunswick' : `${v('street')}, ${v('suburb')} ${v('postcode')}`, items: basket, total: sub() + ship() };
  save('order', order); basket = []; save('basket', basket); location.hash = '#/done';
}
function done() {
  if (!order) return location.hash = '#/';
  const n = order.items.reduce((a, b) => a + b.n, 0), p = byId(order.items[0].id), row = order.items.flatMap(b => Array(Math.min(b.n, 2)).fill(b)).slice(0, 4); paint(p.bg, p.ink);
  $('#main').innerHTML = `<section class="done"><div><h1 tabindex="-1" style="--n:${longest(order.who) + 1}">Thanks, ${esc(order.who)}. ${n === 1 ? "It's yours." : "They're yours."}</h1><p class="say">${order.how === 'pickup' ? 'Ready to collect from' : n === 1 ? 'It goes to' : 'They go to'} ${esc(order.to)} on ${esc(order.day)}.</p></div>
  <div class="line">${row.map(b => plant(byId(b.id), b.id, false)).join('')}</div>
  <div class="slip"><dl><div><dt>Order</dt><dd>${order.no}</dd></div><div><dt>Items</dt><dd>${n}</dd></div><div><dt>Total</dt><dd>${money(order.total)}</dd></div></dl><p>This is a sample shop, so nothing was sent and no money was taken.</p><a class="btn" href="#/browse">Keep looking</a></div></section>${foot()}`;
}

/* ---------- wiring ---------- */
function route(first) {
  const [, v = '', id] = location.hash.split('/'), views = { '': home, browse, saved: savedView, basket: basketView, checkout, done };
  if (v !== 'plant' && !views[v]) return location.hash = '#/';
  chrome(v); v === 'plant' ? product(id) : views[v](); scrollTo(0, 0);
  const h = $('#main h1'); document.title = (h && v ? (h.getAttribute('aria-label') || h.textContent) + ' | ' : '') + 'Pot & Frond';
  if (first !== true && h && v) h.focus({ preventScroll: true });
}
const act = {
  step: v => step(+v), to: v => go(+v),
  save: (v, e) => { const on = !saved.includes(v); saved = on ? [...saved, v] : saved.filter(x => x !== v); save('saved', saved); toast(`${byId(v).name} ${on ? 'saved' : 'taken off your list'}`); if (location.hash === '#/saved') savedView(); else e.setAttribute('aria-pressed', on) },
  spot: v => { filt = v === 'pet' ? { light:'any', pet:true } : v === 'petbright' ? { light:'bright', pet:true } : { light:v, pet:false }; if (location.hash === '#/browse') browse(); else location.hash = '#/browse' },
  q: v => { qty = Math.max(1, Math.min(MOST, qty + +v)); potSet(P[at]) },
  add: v => { const i = pot[v], had = basket.find(b => b.id === v && b.pot === i), room = MOST - (had ? had.n : 0), put = Math.min(room, qty); if (had) had.n += put; else basket.push({ id:v, pot:i, n:put }); save('basket', basket); chrome('plant'); const l = FREE - sub(); toast(!put ? `You already have ${MOST}, the most we send in one size` : put < qty ? `Added ${put}. ${MOST} is the most we send in one size` : l > 0 ? `Added. ${money(l)} to go for free delivery` : 'Added. Your delivery is free') },
  n: (v, e) => { const b = basket[v], d = +e.dataset.d; b.n = Math.min(MOST, b.n + d); if (b.n === MOST) toast(`${MOST} is the most we send in one size`); if (b.n < 1) { basket.splice(v, 1); toast(`${byId(b.id).name} removed`) } save('basket', basket); basketView(); chrome('basket'); ($(`[data-a=n][data-v="${v}"][data-d="${d}"]`) || $('#main h1')).focus({ preventScroll: true }) },
  place,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v, b) });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'light') { filt.light = t.value; list() } else if (t.id === 'pet') { filt.pet = t.checked; list() }
  else if (t.name === 'pot') { pot[P[at].id] = +t.value; potSet(P[at]) } else if (t.name === 'how') { how = t.value; addr() }
});
// wait a moment after leaving a box, so a message can't move the button someone is pressing
document.addEventListener('focusout', e => { const i = e.target.id; if (rules[i] && e.target.value) setTimeout(() => $('#' + i) && check(i), 250) });
document.addEventListener('input', e => { if (rules[e.target.id] && e.target.getAttribute('aria-invalid') === 'true') check(e.target.id) });
document.addEventListener('submit', e => { e.preventDefault(); place() });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.chk input:not([type=radio])')) { e.preventDefault(); place() } });
let rz; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { fit(); const t = $('.track'); if (t) t.scrollLeft = at * t.clientWidth }) });
addEventListener('hashchange', route);
route(true); document.fonts.load('900 100px Gabarito').then(fit);
