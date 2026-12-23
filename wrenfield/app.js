'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'wrenfield-booking', DAY = 864e5;
// Add ?now=2027-02-16T08:05 to the address to see the page on another day.
const fake = new URLSearchParams(location.search).get('now'), shift = fake && !isNaN(new Date(fake)) ? new Date(fake) - Date.now() : 0;
const now = () => new Date(Date.now() + shift);

// spots: glow circles [x, y, r]. tag: side and height of the label. dot: where its line ends.
const AREAS = {
  neck: { n: 'Neck', spots: [[260, 138, 62]], tag: ['r', 122], dot: [276, 130], long: 0, wear: 'Wear a top with a loose collar.' },
  shoulder: { n: 'Shoulder', spots: [[158, 192, 66], [362, 192, 66]], tag: ['l', 192], dot: [160, 192], long: 0, wear: 'Wear a singlet or a loose top.' },
  back: { n: 'Back', spots: [[260, 300, 92]], tag: ['r', 306], dot: [274, 306], long: 1, wear: "Wear something that's easy to bend in." },
  hip: { n: 'Hip', spots: [[186, 412, 64], [334, 412, 64]], tag: ['l', 384], dot: [190, 408], long: 1, wear: 'Wear shorts or loose pants.' },
  knee: { n: 'Knee', spots: [[219, 630, 58], [301, 630, 58]], tag: ['r', 630], dot: [303, 630], long: 0, wear: 'Wear shorts if you can.' },
  ankle: { n: 'Ankle', spots: [[219, 790, 48], [301, 790, 48]], tag: ['l', 780], dot: [217, 786], long: 0, wear: 'Bring the shoes you walk in most.' },
  any: { n: 'Not sure', spots: [], tag: ['r', 780], long: 0, wear: 'Wear something you can move in.' }
};
const visit = (area, kind) => {
  const a = AREAS[area], long = a.long, first = kind === 'first', any = area === 'any';
  return {
    name: any ? (first ? 'First visit' : 'Follow-up') : `${a.n} ${first ? 'assessment' : 'follow-up'}`,
    mins: first ? (long ? 60 : 45) : (long ? 40 : 30), price: first ? (long ? 155 : 125) : (long ? 112 : 94), wear: a.wear
  };
};
const HOURS = { 0: null, 1: [450, 1110], 2: [450, 1110], 3: [450, 1110], 4: [450, 1110], 5: [450, 1020], 6: [480, 780] };
/* Victorian public holidays for any year, from section 6 of the Public Holidays Act 1993.
   Grand Final Friday moves each year, so its date is added by hand once it's announced. */
const FINAL_FRIDAY = { 2026: '09-25' }, HOL = {};
function holidays(y) {
  if (HOL[y]) return HOL[y];
  const h = {}, add = (m, d, n) => { const x = new Date(y, m - 1, d); h[iso(x)] = h[iso(x)] || n; }, wd = (m, d) => new Date(y, m - 1, d).getDay(), nth = (m, w, n) => 1 + (w - wd(m, 1) + 7) % 7 + (n - 1) * 7;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, k = Math.floor((8 * b + 13) / 25), g = (19 * a + b - Math.floor(b / 4) - k + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - g - c % 4) % 7, q = Math.floor((a + 11 * g + 19 * l) / 433), em = Math.floor((g + l - 7 * q + 90) / 25), ed = (g + l - 7 * q + 33 * em + 19) % 32;
  add(1, 1, "New Year's Day"); if (wd(1, 1) % 6 === 0) add(1, wd(1, 1) ? 3 : 2, "New Year's Day holiday");
  add(1, wd(1, 26) === 6 ? 28 : wd(1, 26) ? 26 : 27, 'Australia Day');
  add(3, nth(3, 1, 2), 'Labour Day');
  add(em, ed - 2, 'Good Friday'); add(em, ed - 1, 'Easter Saturday'); add(em, ed, 'Easter Sunday'); add(em, ed + 1, 'Easter Monday');
  add(4, 25, 'Anzac Day'); add(6, nth(6, 1, 2), "King's Birthday"); add(11, nth(11, 2, 1), 'Melbourne Cup Day');
  if (FINAL_FRIDAY[y]) h[`${y}-${FINAL_FRIDAY[y]}`] = 'Grand Final Friday';
  add(12, 25, 'Christmas Day'); add(12, 26, 'Boxing Day');
  if (wd(12, 25) === 6) { add(12, 27, 'Christmas Day holiday'); add(12, 28, 'Boxing Day holiday'); }
  if (wd(12, 25) === 0) add(12, 27, 'Christmas Day holiday');
  if (wd(12, 26) === 6) add(12, 28, 'Boxing Day holiday');
  return HOL[y] = h;
}
const holiday = s => holidays(+s.slice(0, 4))[s];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const clock = t => { const h = Math.floor(t / 60); return `${h % 12 || 12}:${two(t % 60)} ${h < 12 ? 'am' : 'pm'}`; };
const nice = s => { const d = day(s); return `${WD[d.getDay()].slice(0, 3)} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`; };
const today = () => iso(now());
const away = s => Math.round((day(s) - day(today())) / DAY);
const hoursOf = s => holiday(s) ? null : HOURS[day(s).getDay()];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* The clinic's diary. A day always has the same gaps, and a visit only fits where its whole length is free. */
const diary = {};
function busy(s) {
  if (diary[s]) return diary[s];
  let x = [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const rnd = () => { x = (x + 0x6D2B79F5) >>> 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const h = hoursOf(s), out = [], chance = away(s) < 7 ? .11 : .07;
  if (h) for (let t = h[0]; t < h[1];) if (rnd() < chance) { const l = [30, 45, 45, 60][Math.floor(rnd() * 4)]; out.push([t, t + l]); t += l; } else t += 15;
  return diary[s] = out;
}
function slots(s, mins) {
  const h = hoursOf(s), out = [], n = now(), b = S.booking; if (!h) return out;
  const min = s === today() ? n.getHours() * 60 + n.getMinutes() + 60 : 0;
  for (let t = h[0]; t + mins <= h[1]; t += mins) {
    const mine = b && b.day === s && t < b.time + b.mins && t + mins > b.time;
    out.push({ t, free: s >= today() && t >= min && !mine && !busy(s).some(([a, z]) => t < z && t + mins > a) });
  }
  return out;
}
// Today is finished once its last time is too soon to book.
const lastGone = mins => { const l = slots(today(), mins).pop(), n = now(); return !l || l.t < n.getHours() * 60 + n.getMinutes() + 60; };
const freeOn = (s, mins) => slots(s, mins).filter(x => x.free).length;
function nextDay(mins) { for (let i = 0; i < 28; i++) { const s = addDays(today(), i); if (freeOn(s, mins)) return s; } return today(); }

const S = { area: null, kind: 'first', day: null, time: null, page: 0, step: 'pick', moving: false, cancelling: false, booking: null, form: { text: true } };
try {
  const b = JSON.parse(localStorage.getItem(KEY));
  if (b && AREAS[b.area] && now() < ends(b)) Object.assign(S, { booking: b, step: 'done', area: b.area, kind: b.kind });
} catch { }
if (!S.booking) save();
function starts(b) { const d = day(b.day); d.setMinutes(b.time); return d; }
function ends(b) { const d = day(b.day); d.setMinutes(b.time + b.mins); return d; }
function save() { try { S.booking ? localStorage.setItem(KEY, JSON.stringify(S.booking)) : localStorage.removeItem(KEY); } catch { } }
const V = () => visit(S.area || 'any', S.kind);
const phone = matchMedia('(max-width: 899px)'), small = matchMedia('(max-width: 599px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const perPage = () => small.matches ? 5 : 7;
const go = el => el && el.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });

/* Body picker */
function drawBody() {
  let glow = '', spots = '', lead = '', tags = '';
  for (const [k, a] of Object.entries(AREAS)) {
    glow += a.spots.map(([x, y, r]) => `<circle data-for="${k}" cx="${x}" cy="${y}" r="${r}" fill="url(#heat)"/>`).join('');
    spots += a.spots.map(([x, y, r]) => `<circle class="hit" data-pick="${k}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
    if (a.dot) {
      const x = a.tag[0] === 'l' ? 10 : 510;
      lead += `<path data-for="${k}" d="M${x} ${a.tag[1]}L${a.dot[0]} ${a.dot[1]}"/>`;
      spots = `<path class="lead2" data-for="${k}" d="M${x} ${a.tag[1]}L${a.dot[0]} ${a.dot[1]}"/>` + spots + `<circle class="dot" data-for="${k}" cx="${a.dot[0]}" cy="${a.dot[1]}" r="7"/>`;
    }
    tags += `<button class="tag ${a.tag[0]}" style="top:${(a.tag[1] / 8.5).toFixed(2)}%" data-pick="${k}" data-k="tag-${k}" aria-pressed="false">${a.n}</button>`;
  }
  $('#glow').innerHTML = glow; $('#spots').innerHTML = spots; $('#lead').innerHTML = lead; $('#tags').innerHTML = tags;
}

/* Booking steps */
function pickView() {
  const v = V(), n = perPage(), t = today();
  if (!S.day) { S.day = nextDay(v.mins); S.page = Math.floor(away(S.day) / n); }
  const days = Array.from({ length: n }, (_, i) => addDays(t, S.page * n + i)), all = slots(S.day, v.mins);
  if (S.time !== null && !all.some(x => x.free && x.t === S.time)) S.time = null;
  const a = day(days[0]), z = day(days[n - 1]);
  const month = a.getMonth() === z.getMonth() ? `${MO[a.getMonth()]} ${a.getFullYear()}` : `${MO[a.getMonth()].slice(0, 3)} and ${MO[z.getMonth()].slice(0, 3)} ${z.getFullYear()}`;
  const cell = s => {
    const d = day(s), f = freeOn(s, v.mins), hol = holiday(s), note = hol ? 'Holiday' : !hoursOf(s) ? 'Closed' : f ? `${f} free` : s === t && lastGone(v.mins) ? 'Finished' : 'Full';
    return `<button class="day" data-day="${s}" data-k="day-${s}" ${f ? '' : 'disabled'} aria-pressed="${s === S.day}" aria-label="${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}, ${hol ? 'closed, ' + hol : note}"><span>${s === t ? 'Today' : WD[d.getDay()].slice(0, 3)}</span><b>${d.getDate()}</b><i>${note}</i></button>`;
  };
  const group = (name, list) => list.length ? `<div class="grp"><h3>${name}</h3><div class="times">${list.map(x => `<button class="time" data-time="${x.t}" data-k="t-${x.t}" ${x.free ? '' : 'disabled'} aria-pressed="${x.t === S.time}"${x.free ? '' : ` aria-label="${clock(x.t)}, taken"`}>${clock(x.t)}</button>`).join('')}</div></div>` : '';
  const arrow = (act, label, off, d) => `<button class="arr" data-a="${act}" data-k="${act}" aria-label="${label}" ${off ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `${S.moving ? `<div class="moving"><p>Moving your visit on <b>${nice(S.booking.day)}, ${clock(S.booking.time)}</b>.</p><button class="link" data-a="keep">Keep it</button></div>` : ''}
  <div class="kind" role="group" aria-label="Have you been here before?"><button data-kind="first" data-k="k1" aria-pressed="${S.kind === 'first'}">First visit</button><button data-kind="return" data-k="k2" aria-pressed="${S.kind === 'return'}">Been before</button></div>
  <div class="appt" aria-live="polite"><div><h2>${v.name}</h2><p>${v.wear}</p></div><dl><div><dt>Length</dt><dd>${v.mins} min</dd></div><div><dt>Price</dt><dd>$${v.price}</dd></div></dl></div>
  <div class="cal" id="cal"><div class="calh"><h2>${month}</h2>${arrow('prev', 'Earlier days', !S.page, 'M15 5l-7 7 7 7')}${arrow('next', 'Later days', (S.page + 1) * n >= 28, 'M9 5l7 7-7 7')}</div>
  <div class="days">${days.map(cell).join('')}</div>
  ${days.includes(S.day) ? '' : `<h3 class="other">Times for ${nice(S.day)}</h3>`}${group('Morning', all.filter(x => x.t < 720))}${group('Afternoon', all.filter(x => x.t >= 720))}</div>
  <button class="btn big cta" data-a="${S.moving ? 'move' : 'details'}" data-k="cta" ${S.time === null ? 'disabled' : ''}>${S.time === null ? 'Pick a time to go on' : `${S.moving ? 'Move to' : 'Book'} ${nice(S.day)}, ${clock(S.time)}`}</button>`;
}
function detailsView() {
  const v = V(), f = S.form;
  const fld = (id, label, type, extra) => `<div class="f"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" value="${esc(f[id] || '')}" ${extra} aria-describedby="e-${id}"><p class="err" id="e-${id}"></p></div>`;
  return `<div class="sum"><div><h2>${nice(S.day)}, ${clock(S.time)}</h2><p>${v.name}, ${v.mins} minutes, $${v.price}</p></div><button class="link" data-a="back">Change</button></div>
  <form id="form" novalidate>
    ${fld('name', 'Your name', 'text', 'autocomplete="name"')}
    <div class="row">${fld('mobile', 'Mobile', 'tel', 'autocomplete="tel" placeholder="0491 570 006"')}${fld('email', 'Email', 'email', 'autocomplete="email" placeholder="you@example.com"')}</div>
    <div class="f"><label for="note">Anything we should know? <span>Optional</span></label><textarea id="note" name="note" rows="3" maxlength="300" placeholder="When it started, what makes it worse">${esc(f.note || '')}</textarea></div>
    <label class="chk"><input type="checkbox" name="text" ${f.text ? 'checked' : ''}><span>Text me a reminder the day before</span></label>
    <button class="btn big" type="submit">Confirm booking</button>
    <p class="fine">This is a sample, so nothing is sent. Your booking is only saved on this device.</p>
  </form>`;
}
const late = b => starts(b) - now() < 4 * 36e5;
function doneView() {
  const b = S.booking, v = visit(b.area, b.kind), d = day(b.day), row = (k, x) => `<div><dt>${k}</dt><dd>${x}</dd></div>`;
  return `<div class="tick">
    <div class="when"><p>${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}</p><b>${clock(b.time)}</b><p>until ${clock(b.time + b.mins)}</p></div>
    <dl>${row('Visit', `${v.name}, ${b.mins} minutes`)}${row('For', esc(b.name))}${row('Where', 'Shop 2, 48 Tallow Street')}${row('To pay', `$${b.price} at the desk`)}${row('To wear', v.wear)}${b.text ? row('Reminder', 'By text the day before') : ''}</dl></div>
  ${now() >= starts(b) ? '<p class="begun">Your visit has started, so it can\'t be moved or cancelled here.</p>' : S.cancelling ? `<div class="sure" role="group" aria-label="Cancel this visit?"><p><b>Cancel this visit?</b> ${late(b) ? "It's less than 4 hours away, so the $40 late fee applies." : "It's free, because it's more than 4 hours away."}</p><div><button class="btn ghost" data-a="no">Keep it</button><button class="btn red" data-a="yes">Yes, cancel</button></div></div>`
    : `<div class="acts"><button class="btn big" data-a="ics"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h16M8 3v4M16 3v4M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5zM12 12v5.5M9.3 14.8h5.4"/></svg>Add to calendar</button><button class="btn ghost" data-a="change">Change time</button><button class="btn ghost" data-a="cancel">Cancel visit</button></div>`}
  <p class="fine">This is a sample, so nothing was sent. Booking ${b.ref} is saved on this device.</p>`;
}
function render() {
  const keep = document.activeElement?.dataset?.k, b = S.booking, done = S.step === 'done', det = S.step === 'details';
  $('#book').dataset.step = S.step; $('#book').dataset.moving = S.moving;
  $('#h1').textContent = done ? `See you ${b.day === today() ? 'today' : WD[day(b.day).getDay()]}` : det ? 'Your details' : S.moving ? 'Pick a new time' : 'Where does it hurt?';
  $('#sub').textContent = done ? "You're booked. Here's everything in one place." : det ? 'Last step, then the time is yours.' : S.moving ? 'Your details stay the same.' : 'Tap the spot to see free times.';
  $('#panel').innerHTML = done ? doneView() : det ? detailsView() : pickView();
  $$('[data-for]').forEach(e => e.classList.toggle('on', e.dataset.for === S.area));
  $$('.tag').forEach(e => e.setAttribute('aria-pressed', e.dataset.pick === S.area));
  const m = $('.mine'); m.hidden = !b || done; if (b) m.textContent = small.matches ? 'My visit' : `Your visit: ${nice(b.day)}`;
  minutes(); dock();
  const e = keep && $(`[data-k="${keep}"]`); if (e && !e.disabled) e.focus({ preventScroll: true });
}
function minutes() {
  const len = visit(S.area || 'any', 'first').mins, parts = len === 60 ? [10, 20, 20, 10] : [10, 15, 10, 10]; let at = 0;
  $('#fh').textContent = `Your first ${len} minutes`;
  $('#mins').innerHTML = [['We talk', "When it started, what sets it off, and what you'd like to get back to."], ['You move', 'We watch how you bend, reach and walk. You never have to push through.'], ['We treat', 'Hands-on work or guided movement, picked for you on the day.'], ['You get a plan', 'A few exercises, written down, and when to come back if you need to.']]
    .map(([t, p], i) => { const s = at; at += parts[i]; return `<li style="--m:${parts[i]}"><b>${s} to ${at} min</b><h3>${t}</h3><p>${p}</p></li>`; }).join('');
}

/* Phone: one bar at the bottom always holds the next step */
let calSeen = false, bookSeen = true;
function dock() {
  const d = $('#dock'), v = V(); d.hidden = !(phone.matches && S.step === 'pick' && bookSeen && (S.time !== null || !calSeen)); if (d.hidden) return;
  const h = S.time !== null ? `<p><b>${nice(S.day)}, ${clock(S.time)}</b>${v.name}, $${v.price}</p><button class="btn" data-a="${S.moving ? 'move' : 'details'}">${S.moving ? 'Move it' : 'Continue'}</button>`
    : `<p><b>${v.name}</b>${v.mins} minutes, $${v.price}</p><button class="btn" data-a="times">See times</button>`;
  if (d.dataset.h !== h) { d.dataset.h = h; d.innerHTML = h; }
}
new IntersectionObserver(e => { bookSeen = e[0].isIntersecting; dock(); }).observe($('#book'));
addEventListener('scroll', () => { const c = $('#cal'), was = calSeen; calSeen = !!c && c.getBoundingClientRect().top < innerHeight - 220; if (was !== calSeen) dock(); }, { passive: true });

let tt;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); };
const toTop = () => { go($('#book')); $('#panel').focus({ preventScroll: true }); };
// A new page of days opens on its first free day, unless a time is already picked.
function turn(by) {
  const n = perPage(), m = V().mins; S.page += by;
  if (S.time === null) { const s = Array.from({ length: n }, (_, i) => addDays(today(), S.page * n + i)).find(x => freeOn(x, m)); if (s) S.day = s; }
  render();
}
const fresh = () => Object.assign(S, { day: null, time: null, page: 0 });
function pick(k) {
  if (S.step === 'done') return toast('You already have a visit booked. Use Change time to move it.');
  grab(); S.step = 'pick'; S.area = k; fresh(); render();
}
function finish(b) { Object.assign(S, { booking: b, moving: false, step: 'done', cancelling: false }); save(); render(); toTop(); }
function start(area, kind) {
  if (S.booking && !S.moving) { ACT.mine(); return toast('You already have a visit booked. You can change it here.'); }
  S.kind = kind; pick(area); go(phone.matches ? $('#panel') : $('#book'));
}
const ACT = {
  prev() { turn(-1); }, next() { turn(1); },
  times() { go($('#cal')); },
  details() { S.step = 'details'; render(); toTop(); },
  back() { grab(); S.step = 'pick'; render(); go(phone.matches ? $('#cal') : $('#book')); },
  move() { const v = V(); finish({ ...S.booking, area: S.area, kind: S.kind, day: S.day, time: S.time, mins: v.mins, price: v.price }); toast('Moved. Your old time is free again.'); },
  keep() { S.moving = false; ACT.mine(); },
  change() {
    const b = S.booking; Object.assign(S, { moving: true, step: 'pick', day: b.day, time: null, page: Math.floor(away(b.day) / perPage()) });
    if (!freeOn(b.day, b.mins)) S.day = null; render(); toTop();
  },
  cancel() { S.cancelling = true; render(); $('[data-a=no]').focus(); },
  no() { S.cancelling = false; render(); $('[data-a=cancel]').focus(); },
  yes() { Object.assign(S, { booking: null, step: 'pick', cancelling: false, area: null }); fresh(); save(); render(); toTop(); toast('Cancelled. That time is free again.'); },
  mine() { const b = S.booking; Object.assign(S, { moving: false, step: 'done', area: b.area, kind: b.kind }); render(); toTop(); },
  copy() { const a = 'Shop 2, 48 Tallow Street, Wrenfield VIC'; (navigator.clipboard?.writeText(a) || Promise.reject()).then(() => toast('Address copied.'), () => toast(a)); },
  ics() {
    const b = S.booking, v = visit(b.area, b.kind), st = t => `${b.day.replace(/-/g, '')}T${two(Math.floor(t / 60))}${two(t % 60)}00`, c = s => s.replace(/,/g, '\\,');
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wrenfield Physio sample//EN', 'BEGIN:VEVENT', `UID:${b.ref}@wrenfield.example.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${st(b.time)}`, `DTEND:${st(b.time + b.mins)}`, `SUMMARY:${v.name} at Wrenfield Physio`, `LOCATION:${c('Shop 2, 48 Tallow Street, Wrenfield VIC')}`, `DESCRIPTION:${c(v.wear)} To pay: $${b.price} at the desk. Sample booking.`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Physio in 2 hours', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'wrenfield-physio-visit.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3); toast('Calendar file saved. Open it to add your visit.');
  }
};

/* Form */
const grab = () => { const f = $('#form'); if (!f) return; for (const k of ['name', 'mobile', 'email', 'note']) S.form[k] = f.elements[k].value; S.form.text = f.elements.text.checked; };
const CHECK = {
  name: v => v.trim().length > 1 ? '' : 'Please type your name.',
  mobile: v => /^(?:\+?61|0)4\d{8}$/.test(v.replace(/[\s()-]/g, '')) ? '' : v.trim() ? 'That needs 10 digits and starts with 04.' : 'We need a mobile so we can reach you.',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : v.trim() ? 'It should look like you@example.com.' : 'Please type your email.'
};
const check = i => { const m = CHECK[i.name](i.value); $(`#e-${i.name}`).textContent = m; i.setAttribute('aria-invalid', !!m); return !m; };

document.addEventListener('click', e => {
  const menu = $('.menu'); if (menu.open && (e.target.closest('.menu a') || !e.target.closest('.menu'))) menu.open = false;
  const t = e.target.closest('[data-pick],[data-day],[data-time],[data-kind],[data-a],[data-start]'); if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.pick) pick(d.pick);
  else if (d.day) { S.day = d.day; S.time = null; render(); }
  else if (d.time) { S.time = +d.time; render(); }
  else if (d.kind) { S.kind = d.kind; S.time = null; if (!freeOn(S.day, V().mins)) S.day = null; render(); }
  else if (d.start) start(...d.start.split(','));
  else ACT[d.a]();
});
document.addEventListener('submit', e => {
  e.preventDefault(); const el = e.target.elements, bad = ['name', 'mobile', 'email'].filter(k => !check(el[k]));
  if (bad.length) return el[bad[0]].focus();
  grab(); const v = V(), F = S.form;
  if (!slots(S.day, v.mins).some(x => x.free && x.t === S.time)) { S.step = 'pick'; S.time = null; render(); return toast('That time has just gone. Please pick another.'); }
  finish({ ref: 'W' + String(Date.now()).slice(-5), area: S.area || 'any', kind: S.kind, day: S.day, time: S.time, mins: v.mins, price: v.price, name: F.name.trim(), mobile: F.mobile.trim(), email: F.email.trim(), note: F.note, text: F.text });
});
document.addEventListener('focusout', e => { if (CHECK[e.target.name] && e.target.value) check(e.target); });
document.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
const refit = () => { grab(); if (S.day) S.page = Math.floor(away(S.day) / perPage()); render(); };
small.addEventListener('change', refit); phone.addEventListener('change', refit);

/* Prices and hours */
$('#plist').innerHTML = [['First visit', 'Neck, shoulder, knee, ankle, or not sure', 'any,first'], ['First visit, back or hip', "Longer, so there's time to watch you move", 'back,first'], ['Follow-up', 'Neck, shoulder, knee or ankle', 'any,return'], ['Follow-up, back or hip', 'Longer, for the same reason', 'back,return']]
  .map(([n, p, s]) => { const v = visit(...s.split(',')); return `<div class="pr"><div class="bar"><i style="width:${v.mins / .6}%"></i><span><b>${v.mins}</b> min</span></div><div class="pn"><h3>${n}</h3><p>${p}</p></div><b class="cost">$${v.price}</b><button class="btn" data-start="${s}" aria-label="See times for ${n.toLowerCase()}">See times</button></div>`; }).join('');
(() => {
  const n = now(), s = today(), h = hoursOf(s), t = n.getHours() * 60 + n.getMinutes(); let i = 1; while (!hoursOf(addDays(s, i))) i++;
  const nx = addDays(s, i);
  $('#open').textContent = h && t >= h[0] && t < h[1] ? `Open now until ${clock(h[1])}` : h && t < h[0] ? `Opens today at ${clock(h[0])}` : `Closed now. Opens ${i === 1 ? 'tomorrow' : WD[day(nx).getDay()]} at ${clock(hoursOf(nx)[0])}`;
  $('#hours').innerHTML = [['Monday to Thursday', [1, 2, 3, 4]], ['Friday', [5]], ['Saturday', [6]], ['Sunday', [0]]]
    .map(([l, ds]) => { const o = HOURS[ds[0]]; return `<div class="${ds.includes(n.getDay()) ? 'now' : ''}"><dt>${l}</dt><dd>${o ? `${clock(o[0])} to ${clock(o[1])}` : 'Closed'}</dd></div>`; }).join('') + '<div><dt>Public holidays</dt><dd>Closed</dd></div>';
})();
drawBody(); render();
/* A visit that's over is cleared, even when the page has been left open. */
setInterval(() => { const b = S.booking; if (!b || now() < ends(b)) return; Object.assign(S, { booking: null, moving: false, cancelling: false, step: 'pick', area: null }); fresh(); save(); render(); }, 2e4);
