// Tallowstone Landscapes: a sample site. The planner runs in this browser and nothing is sent anywhere.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const GW = 16, GH = 12, U = 40, HOUSE = 1.5, VW = GW + 1.9, VH = GH + HOUSE + .9; // grid size in metres, drawing units per metre, how much house shows
const dollars = n => '$' + n.toLocaleString('en-AU'), r1 = n => Math.round(n * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Example rates only. Low and high per square metre (per metre along the top for walls), and days on site for a crew of two. */
const M = {
  deck:  { name:'Timber deck',  lo:380, hi:560, days:.32, sizes:['S','M','L'] },
  paving:{ name:'Stone paving', lo:190, hi:290, days:.26, sizes:['S','M','L'] },
  lawn:  { name:'New lawn',     lo:35,  hi:60,  days:.05 },
  beds:  { name:'Native beds',  lo:95,  hi:160, days:.14, sizes:['S','M','L'] },
  wall:  { name:'Stone wall',   lo:620, hi:920, days:.75, sizes:['S','M','L'], per:'m' },
};
const KEYS = Object.keys(M), START = { w:13, d:10, on:{ deck:1, lawn:1, beds:0 } };
let S = START; try { const o = JSON.parse(localStorage.getItem('ts-plan')); if (o && o.w && o.d && o.on) S = o } catch {}
let touched = false;

/* ---------- work out where everything goes (metres, 0,0 is the house wall on the left) ---------- */
function layout() {
  const { w:W, d:D, on } = S, has = k => on[k] != null, z = {}, i = k => on[k];
  const back = has('beds') ? r1(Math.min(D * .24, [1, 1.5, 2.1][i('beds')])) : 0, side = has('beds') && i('beds') ? r1(Math.min(W * .14, [0, .9, 1.4][i('beds')])) : 0;
  if (has('beds')) z.beds = [[0, D - back, W, back]].concat(side ? [[W - side, 0, side, D - back]] : []);
  if (has('deck')) z.deck = [[0, 0, r1((W - side) * [.4, .52, .66][i('deck')]), r1(Math.min(D * .5, [2.6, 3.4, 4.4][i('deck')]))]];
  if (has('paving')) { const x = z.deck ? z.deck[0][2] : 0, w = r1((W - side - x) * (z.deck ? [.55, .8, 1][i('paving')] : [.45, .7, 1][i('paving')])); z.paving = [[x, 0, w, r1(Math.min(D * .45, [2.2, 3, 4][i('paving')]))]] }
  if (has('wall')) { const w = r1((W - side) * [.45, .7, 1][i('wall')]); z.wall = [[0, r1(D - back - .5), w, .5]] }
  const area = k => r1((z[k] || []).reduce((a, [, , w, h]) => a + w * h, 0)), used = area('beds') + area('deck') + area('paving') + area('wall');
  const out = {}; KEYS.forEach(k => { if (has(k)) out[k] = k === 'lawn' ? Math.max(0, r1(W * D - used)) : k === 'wall' ? z.wall[0][2] : area(k) });
  if (has('lawn')) z.lawn = [[0, 0, W, D]];
  return { z, amount: out };
}
function cost(amount) {
  const lines = KEYS.filter(k => amount[k] != null).map(k => ({ k, name:M[k].name, amt:amount[k], unit:M[k].per || 'm²', lo:Math.round(amount[k] * M[k].lo / 100) * 100, hi:Math.round(amount[k] * M[k].hi / 100) * 100, days:amount[k] * M[k].days }));
  if (lines.length) lines.push({ k:'site', name:'Site set-up and tip runs', lo:1200, hi:2200, days:2 });
  const t = f => lines.reduce((a, l) => a + l[f], 0);
  return { lines, lo:t('lo'), hi:t('hi'), weeks:Math.max(1, Math.ceil(t('days') / 5)) };
}

/* ---------- draw the plan from above ---------- */
const rnd = (a, b, c = 1) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x) };
const R = (x, y, w, h, c, e = '') => `<rect x="${(x * U).toFixed(1)}" y="${(y * U).toFixed(1)}" width="${(w * U).toFixed(1)}" height="${(h * U).toFixed(1)}" fill="${c}" ${e}/>`;
const C = (x, y, r, c, e = '') => `<circle cx="${(x * U).toFixed(1)}" cy="${(y * U).toFixed(1)}" r="${(r * U).toFixed(1)}" fill="${c}" ${e}/>`;
function star(x, y, r, c, n, w) { let d = ''; const a0 = rnd(x, y) * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = r * (.75 + rnd(i, x, y) * .3); d += `M${(x * U).toFixed(1)} ${(y * U).toFixed(1)}L${((x + Math.cos(a) * q) * U).toFixed(1)} ${((y + Math.sin(a) * q) * U).toFixed(1)}` } return `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>` }
function shrub(x, y, r, i, j) { // one plant seen from above
  const t = rnd(i, j, 3), sh = C(x + .06, y + .08, r, '#0003');
  if (t < .3) return sh + star(x, y, r * 1.1, '#A8B98F', 15, 3) + star(x, y, r * .65, '#D3DBB8', 9, 2.5);            // tussock grass
  if (t < .55) return sh + C(x, y, r, '#4F7440') + C(x - r * .2, y - r * .2, r * .68, '#668C4F') + C(x - r * .28, y - r * .3, r * .34, '#83A867'); // round shrub
  if (t < .78) { let o = sh + C(x, y, r, '#5E7B3C'); for (let k = 0; k < 11; k++) { const a = k * 2.4, q = r * Math.sqrt(k / 11) * .92; o += C(x + Math.cos(a) * q, y + Math.sin(a) * q, r * .17, '#F8C61E') } return o } // wattle
  return sh + star(x, y, r, '#7FA3A0', 11, 6) + C(x, y, r * .22, '#B9D0CB');                                       // blue-grey agave shape
}
function tree(x, y, r) { let o = C(x + .14, y + .2, r, '#0003') + C(x, y, r, '#3F6237'); for (let k = 0; k < 16; k++) { const a = k * 2.4, q = r * Math.sqrt(k / 16) * .82; o += C(x + Math.cos(a) * q, y + Math.sin(a) * q, r * .27, k % 3 ? '#557C46' : '#76A05B') } return o }
const art = {
  lawn: ([[x, y, w, h]]) => { let o = R(x, y, w, h, '#7FA048'); for (let i = 0; i < w; i += 2) o += R(i, y, Math.min(1, w - i), h, '#8DB053'); for (let i = 0; i < w; i += .7) for (let j = 0; j < h; j += .7) { const a = i + rnd(i, j) * .6, b = j + rnd(j, i) * .6; if (a < w - .1 && b < h - .1) o += `<path d="M${(a * U).toFixed(0)} ${(b * U).toFixed(0)}l2-6m2 6l3-5" stroke="#6B8C3B" stroke-width="1.6"/>` } return o },
  beds: rs => rs.map(([x, y, w, h], n) => {
    let o = R(x, y, w, h, '#4B3A2D'); const g = n ? .78 : .84, along = n ? h : w, deep = n ? w : h, rows = Math.max(1, Math.round(deep / .75));
    for (let i = 0; i < along / g - .3; i++) for (let j = 0; j < rows; j++) { const a = Math.min(along - .36, (i + .5) * g + (rnd(i, j) - .5) * .2), b = (j + .5) * deep / rows + (rnd(j, i) - .5) * .12, r = Math.min(deep / rows, g) * (.36 + rnd(i, j, 5) * .13); o += shrub(x + (n ? b : a), y + (n ? a : b), r, i + n * 40, j) }
    return o }).join(''),
  wall: ([[x, y, w, h]]) => { let o = R(x + .06, y + .1, w, h, '#0004') + R(x, y, w, h, '#8F6F43'); for (let j = 0; j < 2; j++) for (let i = 0, a = 0; a < w - .02; i++) { const l = Math.min(w - a, .45 + rnd(i, j) * .6); o += R(x + a + .025, y + j * h / 2 + .02, l - .05, h / 2 - .04, ['#D8B27A', '#E3C391', '#C99F66'][Math.floor(rnd(i, j, 2) * 3)], 'rx="3"'); a += l } return o },
  paving: ([[x, y, w, h]]) => { let o = R(x, y, w, h, '#8C867B'); const n = Math.max(1, Math.round(h / .6)), rh = h / n; for (let j = 0; j < n; j++) for (let i = 0, a = 0; a < w - .02; i++) { let l = .55 + Math.floor(rnd(i, j) * 3) * .3; if (w - a - l < .4) l = w - a; o += R(x + a + .02, y + j * rh + .02, l - .04, rh - .04, ['#C4BEB2', '#B4AEA2', '#CFCABF', '#BDB4A5'][Math.floor(rnd(i, j, 4) * 4)], 'rx="2"'); a += l } if (w > 2.4 && h > 2) o += C(x + w / 2 + .06, y + h / 2 + .1, .62, '#0003') + C(x + w / 2, y + h / 2, .6, '#3A3632') + C(x + w / 2, y + h / 2, .44, '#1E1B18') + star(x + w / 2, y + h / 2, .36, '#F08A24', 9, 6) + star(x + w / 2, y + h / 2, .2, '#F8C61E', 7, 6); return o },
  deck: ([[x, y, w, h]]) => {
    let o = R(x + .06, y + .1, w, h, '#0004') + R(x, y, w, h, '#7C4427'); const n = Math.round(h / .2), b = h / n;
    for (let j = 0; j < n; j++) for (let i = 0, a = 0; a < w - .02; i++) { let l = 1.6 + rnd(i, j) * 2; if (w - a - l < .8) l = w - a; o += R(x + a + .01, y + j * b + .012, l - .02, b - .03, ['#B56F43', '#A9653B', '#BE7A4C', '#AF6A40'][Math.floor(rnd(i, j, 6) * 4)]); a += l }
    const cx = x + w * .5, cy = y + h * .5, k = Math.min(1, h / 3.2, w / 4); const seat = (a, b) => R(cx + a * k - .26 * k + .04, cy + b * k - .24 * k + .07, .52 * k, .48 * k, '#0004', 'rx="6"') + R(cx + a * k - .26 * k, cy + b * k - .24 * k, .52 * k, .48 * k, '#F1EADD', 'rx="6"');
    return o + [-.55, .55].map(a => seat(a, -.82) + seat(a, .82)).join('') + seat(-1.35, 0) + seat(1.35, 0) + R(cx - 1.02 * k, cy - .46 * k, 2.1 * k, 1.05 * k, '#0004', 'rx="8"') + R(cx - 1.05 * k, cy - .5 * k, 2.1 * k, 1 * k, '#34302B', 'rx="8"') + C(cx, cy, .17 * k, '#7FA048');
  },
};
function picture(z, W, D, grid) {
  let g = '';
  if (grid) { for (let i = 0; i <= GW; i++) g += `M${i * U} 0V${GH * U}`; for (let j = 0; j <= GH; j++) g += `M0 ${j * U}H${GW * U}`; g = `<path d="${g}" stroke="#A88958" stroke-opacity=".5" stroke-width="1.5"/>` }
  const roof = (() => { const w = W + 1; let o = R(-.5, -HOUSE, w, HOUSE - .08, '#38342F'); for (let i = 0; i < w; i += .3) o += R(-.5 + i, -HOUSE, .03, HOUSE - .08, '#524C45'); return o + R(-.5, -.16, w, .1, '#1B1917') + R(W * .18, -.1, W * .3, .1, '#BFD3DA') })();
  let y = R(0, 0, W, D, '#C3A06A'); for (let i = .5; i < W; i++) for (let j = .5; j < D; j++) y += C(i + rnd(i, j) - .5, j + rnd(j, i) - .5, .05, '#A17F4C');
  for (const k of ['lawn', 'beds', 'wall', 'paving', 'deck']) if (z[k]) y += `<g data-k="${k}">${art[k](z[k])}</g>`;
  if (z.beds) y += `<g data-k="beds">${tree(W - .75, D - .75, .8)}${W > 7 ? tree(.7, D - .7, .62) : ''}</g>`;
  const posts = (() => { let o = ''; for (let i = 0; i <= W; i += 2) o += R(i - .09, D - .06, .18, .2, '#5D3A22'); for (let j = 2; j < D; j += 2) o += R(-.14, j - .09, .2, .18, '#5D3A22') + R(W - .06, j - .09, .2, .18, '#5D3A22'); return o })();
  return `${g}<clipPath id="yard${grid ? 1 : 2}"><rect width="${W * U}" height="${D * U}"/></clipPath><g clip-path="url(#yard${grid ? 1 : 2})">${y}</g><path d="M0 0V${D * U}H${W * U}V0" fill="none" stroke="#7A4E2E" stroke-width="7"/>${posts}${roof}`;
}

/* ---------- planner screen ---------- */
const swatch = k => `<svg viewBox="0 0 80 80" aria-hidden="true">${art[k](k === 'beds' ? [[-.1, 0, 2.4, 2]] : k === 'wall' ? [[-.1, .1, 2.4, 1.8]] : k === 'deck' ? [[-3, -4, 5, 5.6]] : [[0, 0, 2.2, 2.2]])}</svg>`;
function setup() {
  $('#draw').setAttribute('viewBox', `${-.6 * U} ${-HOUSE * U} ${VW * U} ${VH * U}`);
  $('#picks').innerHTML = KEYS.map(k => `<li data-k="${k}"><button type="button" class="pick" data-a="pick" data-v="${k}">${swatch(k)}<span><b>${M[k].name}</b><i></i></span></button>${M[k].sizes ? `<div class="sizes" role="group" aria-label="${M[k].name} size">${M[k].sizes.map((s, i) => `<button type="button" data-a="size" data-v="${k}" data-i="${i}" aria-label="${['Small', 'Medium', 'Large'][i]}">${s}</button>`).join('')}</div>` : ''}<em></em></li>`).join('');
}
const short = n => n >= 1000 ? '$' + (Math.round(n / 100) / 10).toFixed(1).replace('.0', '') + 'k' : '$' + n;
let last;
function draw(fresh) {
  const { z, amount } = layout(), c = cost(amount); last = c;
  $('#draw').innerHTML = picture(z, S.w, S.d, true);
  if (fresh) $$(`#draw [data-k=${fresh}]`).forEach(e => e.classList.add('in'));
  const px = x => (x + .6) / VW * 100 + '%', py = y => (y + HOUSE) / VH * 100 + '%';
  const g = $('.grip'), dw = $('.dw'), dd = $('.dd'); g.style.left = px(S.w); g.style.top = py(S.d); dw.style.left = px(S.w / 2); dw.style.top = py(S.d); dd.style.left = px(S.w); dd.style.top = py(S.d / 2);
  dw.textContent = S.w + ' m'; dd.textContent = S.d + ' m'; dd.classList.toggle('inn', S.w > GW - 2); dw.classList.toggle('inn', S.d > GH - 1);
  $('#ow').textContent = S.w + ' m'; $('#od').textContent = S.d + ' m'; $('#oa').innerHTML = `<b>${S.w * S.d} m²</b> of yard`;
  $$('#picks li').forEach(li => {
    const k = li.dataset.k, on = S.on[k] != null, l = c.lines.find(x => x.k === k); li.classList.toggle('on', on); $('.pick', li).setAttribute('aria-pressed', on);
    $('i', li).textContent = on ? `${l.amt} ${M[k].per ? 'm long' : 'm²'}` : 'Tap to add'; $('em', li).textContent = on ? `${short(l.lo)} to ${short(l.hi)}` : '';
    $$('.sizes button', li).forEach((b, i) => b.setAttribute('aria-pressed', on && S.on[k] === i));
  });
  const any = c.lines.length; $('#price').innerHTML = any ? `<span>${dollars(c.lo)}</span> <span><small>to</small> ${dollars(c.hi)}</span>` : '<span>$0</span>';
  $('#weeks').textContent = any ? `About ${c.weeks} ${c.weeks === 1 ? 'week' : 'weeks'} on site, with set-up and tip runs in the price` : 'Pick something above to see a price';
  $('#dprice').textContent = any ? `${short(c.lo)} to ${short(c.hi)}` : 'Nothing picked'; $('#dweeks').textContent = any ? `About ${c.weeks} ${c.weeks === 1 ? 'week' : 'weeks'}` : 'Add a deck or lawn'; $('[data-a=send]').textContent = any ? 'Send this for a real quote' : 'Get a quote without a plan'; sentPlan();
  $('#plan-alt').textContent = `Plan of a yard ${S.w} metres wide and ${S.d} metres deep. ${any ? c.lines.filter(l => l.amt).map(l => `${l.name}, ${l.amt} ${l.unit === 'm' ? 'metres long' : 'square metres'}`).join('. ') : 'Nothing picked yet'}.`;
  const m = $('#mini'); m.setAttribute('viewBox', `${-.6 * U} ${-HOUSE * U} ${(S.w + 1.2) * U} ${(S.d + HOUSE + .4) * U}`); m.innerHTML = picture(z, S.w, S.d);
  $('#lines').innerHTML = (any ? c.lines.map(l => `<div><dt>${l.name}${l.amt ? `<small>${l.amt} ${l.unit}</small>` : ''}</dt><dd>${dollars(l.lo)} to ${dollars(l.hi)}</dd></div>`).join('') : '<div><dt>Nothing picked yet</dt></div>') + `<div class="sum"><dt>Rough price</dt><dd>${any ? `${dollars(c.lo)} to ${dollars(c.hi)}` : '$0'}</dd></div>`;
  try { localStorage.setItem('ts-plan', JSON.stringify(S)) } catch {}
}
// the thank-you screen always shows the plan as it is now
function sentPlan() { if ($('#s-yard')) { $('#s-yard').textContent = `${S.w} m by ${S.d} m, ${S.w * S.d} m²`; $('#s-price').textContent = last.lines.length ? `${dollars(last.lo)} to ${dollars(last.hi)}` : 'Nothing picked yet' } }
const longest = s => Math.max(...s.split(/\s+/).map(w => w.length));
const size = (w, d) => { w = clamp(w, 4, GW); d = clamp(d, 4, GH); if (w !== S.w || d !== S.d) { S = { ...S, w, d }; touched = true; draw(); dock() } };
const grip = $('.grip'), board = $('#board');
const drag = e => { const b = board.getBoundingClientRect(); size(Math.round((e.clientX - b.left) / b.width * VW - .6), Math.round((e.clientY - b.top) / b.height * VH - HOUSE)) };
grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); grip.classList.add('on') });
grip.addEventListener('pointermove', e => { if (grip.hasPointerCapture(e.pointerId)) drag(e) });
for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, () => grip.classList.remove('on'));
grip.addEventListener('keydown', e => { const m = { ArrowRight:[1, 0], ArrowLeft:[-1, 0], ArrowDown:[0, 1], ArrowUp:[0, -1] }[e.key]; if (m) { e.preventDefault(); size(S.w + m[0], S.d + m[1]) } });

/* ---------- photos ---------- */
const PH = [['wall', 'Sandstone retaining walls with steps up to the garden', 'wide'], ['deck', 'Hardwood deck, one step down to the lawn'], ['path', 'Gravel path with timber edging to a front door', 'tall'], ['firepit', 'Fire pit with a curved stone bench', 'wide'], ['gravel', 'Low water front garden with a gravel path'], ['steps', 'Two level deck with a long bench'], ['terrace', 'Stone seat wall beside bluestone paving', 'wide last']];
let pic = 0;
$('#gal').innerHTML = PH.map(([f, c, k = ''], i) => `<button type="button" class="${k}" data-a="open" data-v="${i}"><img src="${f}.webp" width="1344" height="896" loading="lazy" alt=""><span>${c}<small>Example image</small></span></button>`).join('');
const show = i => { pic = (i + PH.length) % PH.length; $('#vimg').src = PH[pic][0] + '.webp'; $('#vimg').alt = PH[pic][1]; $('#vcap').innerHTML = `${PH[pic][1]}<small>Example image, ${pic + 1} of ${PH.length}</small>` };
const view = $('#view'); view.addEventListener('click', e => { if (e.target === view) view.close() }); view.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(pic + 1); if (e.key === 'ArrowLeft') show(pic - 1) });

/* ---------- areas: every suburb is a stone in the wall ---------- */
const AREA = { 3113:'Warrandyte', 3114:'Park Orchards', 3115:'Wonga Park', 3116:'Chirnside Park', 3134:'Ringwood', 3135:'Heathmont', 3136:'Croydon', 3137:'Kilsyth', 3138:'Mooroolbark', 3140:'Lilydale', 3152:'Wantirna', 3153:'Bayswater', 3154:'The Basin', 3155:'Boronia', 3156:'Ferntree Gully', 3158:'Upwey', 3160:'Belgrave', 3765:'Montrose', 3770:'Coldstream', 3777:'Healesville', 3787:'Sassafras', 3788:'Olinda', 3793:'Monbulk', 3796:'Mount Evelyn' };
const WALL = [3113, 3115, 3116, 3140, 3770, 3777, 3114, 3134, 3136, 3138, 3796, 3135, 3137, 3765, 3788, 3793, 3152, 3153, 3154, 3787, 3155, 3156, 3158, 3160];
$('#stones').innerHTML = WALL.map(c => `<button type="button" data-a="stone" data-v="${c}" aria-pressed="false" style="flex-grow:${AREA[c].length}"><b>${AREA[c]}</b>${c}</button>`).join('');
function area(c) {
  const r = $('#code-r'), n = AREA[c]; $$('#stones button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(c))); r.className = 'res ' + (n ? 'yes' : 'no');
  r.innerHTML = !/^\d{4}$/.test(c) ? 'Postcodes have 4 numbers.' : n ? `<b>Yes, we work in ${n}.</b> A site visit there is free.` : c[0] === '3' ? `<b>${c} is outside our usual patch.</b> Ring us anyway. We travel for bigger jobs.` : `<b>${c} isn't in Victoria,</b> so we can't help with that one.`;
  if (n) { $('#code').value = c; $('#post').value = c; near() }
}
$('#pc').addEventListener('submit', e => { e.preventDefault(); area($('#code').value.trim()) });

/* ---------- quote form ---------- */
const rules = {
  name: v => v.trim().length > 1 || 'Please add your name', phone: v => /^(\+?61|0)[2-478]\d{8}$/.test(v.replace(/[\s()-]/g, '')) || 'Use an Australian number, like 0491 570 006',
  email: v => /^\S+@\S+\.[a-z]{2,}$/i.test(v.trim()) || 'It should look like sam@example.com', post: v => /^3\d{3}$/.test(v.trim()) || 'Use a Victorian postcode, like 3136',
};
const check = id => { const r = rules[id]($('#' + id).value); $('#' + id).setAttribute('aria-invalid', r !== true); $(`#${id}-e`).textContent = r === true ? '' : r; return r === true };
const near = () => { const v = $('#post').value.trim(); $('#post-n').textContent = AREA[v] ? `${AREA[v]} is on our patch` : /^3\d{3}$/.test(v) ? 'A bit outside our patch, but ask' : '' };
document.addEventListener('focusout', e => { const i = e.target.id; if (rules[i] && e.target.value) setTimeout(() => $('#' + i) && check(i), 250) });
document.addEventListener('input', e => { const i = e.target.id; if (i === 'post') near(); if (rules[i] && e.target.getAttribute('aria-invalid') === 'true') check(i) });
const esc = s => s.replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
$('#qf').addEventListener('submit', e => {
  e.preventDefault(); const bad = Object.keys(rules).filter(k => !check(k));
  $('.bad').textContent = bad.length ? `${bad.length === 1 ? 'One thing needs' : bad.length + ' things need'} fixing first.` : ''; if (bad.length) return $('#' + bad[0]).focus();
  const v = k => esc($('#' + k).value.trim()), pick = n => $(`[name=${n}]:checked`).value, p = v('post'), first = $('#name').value.trim().split(/\s+/)[0];
  $('#qf').hidden = true; $('.mine a').hidden = true; $('#sent')?.remove();
  $('#qf').insertAdjacentHTML('afterend', `<div id="sent"><h2 tabindex="-1" style="--n:${longest(first) + 1}">Thanks, ${esc(first)}. Here's what we'd get.</h2><p class="lead">This is a sample site, so nothing was sent. On a real one, this page would land in the owner's inbox.</p><dl><div><dt>Yard</dt><dd id="s-yard"></dd></div><div><dt>Rough price</dt><dd id="s-price"></dd></div><div><dt>Where</dt><dd>${AREA[p] ? AREA[p] + ' ' : ''}${p}</dd></div><div><dt>Start</dt><dd>${pick('when')}</dd></div><div><dt>Side gate</dt><dd>${pick('gate')}</dd></div><div><dt>Ring</dt><dd>${v('phone')}</dd></div><div><dt>Email</dt><dd>${v('email')}</dd></div>${v('note') ? `<div><dt>Note</dt><dd>${v('note')}</dd></div>` : ''}</dl><button class="btn" type="button" data-a="edit">Change something</button><div class="next"><h3>What happens next</h3><ol><li>We ring you to talk it through.</li><li>We come out and measure up.</li><li>You get a fixed price in writing.</li></ol></div></div>`); sentPlan();
  $('#quote').scrollIntoView(); $('#sent h2').focus({ preventScroll: true });
});

/* ---------- buttons and the phone bar ---------- */
const to = s => { const h = $(s); $(s).closest('section').scrollIntoView(); h.focus({ preventScroll: true }) };
const act = {
  w: v => size(S.w + +v, S.d), d: v => size(S.w, S.d + +v),
  pick: k => { const on = { ...S.on }, add = on[k] == null; if (add) on[k] = 1; else delete on[k]; S = { ...S, on }; touched = true; draw(add && k); dock() },
  size: (k, e) => { S = { ...S, on:{ ...S.on, [k]:+e.dataset.i } }; touched = true; draw(k); dock() },
  send: () => to($('#sent') ? '#sent h2' : '#qt-h'), edit: () => { $('#sent').remove(); $('#qf').hidden = false; $('.mine a').hidden = false; to('#qt-h') },
  open: v => { show(+v); view.showModal() }, pic: v => show(pic + +v), shut: () => view.close(),
  stone: c => area(c), dock: () => dockOn ? act.send() : to('#plan-h'),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b.dataset.v, b) });
let dockOn = false;
function dock() { dockOn = touched || $('#plan').getBoundingClientRect().top < innerHeight * .4; $('#dock').classList.toggle('on', dockOn); $('#dock .btn').textContent = dockOn ? 'Get a quote' : 'Price my yard'; $('#dock').classList.toggle('gone', $('#quote').getBoundingClientRect().top < innerHeight * .6) }
addEventListener('scroll', dock, { passive: true });
const slim = matchMedia('(max-width:639px)'), sizes = $('.size'), move = () => slim.matches ? $('.price').before(sizes) : $('.sheet').append(sizes); // on phones the plus and minus buttons sit under the list
slim.addEventListener('change', move); move();
setup(); draw(); dock();
