/* Dayknot: sample habit and workout app. Plain JavaScript, everything stays in this browser. */
const DAY = 864e5, NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const noon = d => { d = new Date(d); d.setHours(12, 0, 0, 0); return d; };
const back = n => { const d = noon(Date.now()); d.setDate(d.getDate() - n); return d; };
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ALL = [0,1,2,3,4,5,6];
const ICONS = {
  walk:'<path d="M13 4.5a1.5 1.5 0 1 0 .01 0M12 9l-3.5 2.5L8 15M12 9l1 5-3 6M13 14l3 6M12 9l3 3h3"/>',
  water:'<path d="M12 3.5c3.5 4.5 5.5 7.3 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.8 8.5 8 12 3.5z"/>',
  gym:'<path d="M3 12h18M6 7.5v9M9 9.5v5M18 7.5v9M15 9.5v5"/>',
  book:'<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19"/>',
  moon:'<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  star:'<path d="m12 4 2.3 5 5.2.6-3.9 3.6 1.1 5.3L12 15.8l-4.7 2.7 1.1-5.3L4.5 9.6l5.2-.6z"/>',
};
const START = [
  { id:'walk', name:'Walk', icon:'walk', unit:'minutes', goal:30, step:10, days:ALL },
  { id:'water', name:'Water', icon:'water', unit:'glasses', goal:8, step:1, days:ALL },
  { id:'gym', name:'Strength', icon:'gym', unit:'session', goal:1, step:1, days:[1,3,5,6,4] },
  { id:'book', name:'Read', icon:'book', unit:'pages', goal:20, step:10, days:ALL },
  { id:'moon', name:'Bed by 10:30', icon:'moon', unit:'night', goal:1, step:1, days:ALL },
];
const KEY = 'dayknot-v1', MISS = (n, dow) => n === 13 || (n > 12 && ((dow === 0 && Math.floor(n / 7) % 3 !== 1) || (dow === 4 && Math.floor(n / 7) % 4 === 1)));
function fresh() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const hist = {};
  for (let n = 83; n >= 1; n--) {
    const d = back(n), k = key(d), miss = MISS(n, d.getDay()), skip = Math.floor(rnd() * 5); hist[k] = {};
    START.forEach((h, i) => { const extra = Math.floor(rnd() * 3) * h.step; if (h.days.includes(d.getDay())) hist[k][h.id] = miss && (i === skip || i === (skip + 2) % 5) ? Math.floor(h.goal / h.step / 2) * h.step : h.goal + (h.goal > 1 ? extra : 0); });
  }
  hist[key(back(0))] = { walk:30, water:5, book:0 };
  return { habits:structuredClone(START), hist, day:key(back(0)) };
}
let S; try { S = JSON.parse(localStorage.getItem(KEY)); if (!S.habits || !S.hist) throw 0; } catch { S = fresh(); }
if (S.day !== key(back(0))) { const own = S.habits.filter(h => h.from && !h.gone); S = fresh(); own.forEach(h => { h.from = S.day; }); S.habits.push(...own); } // sample history always ends yesterday
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const ui = { view:'today', habit:'walk', pick:key(back(0)), tie:null, form:{ days:[...ALL] }, err:'' };
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${(ICONS[n] || ICONS.star).replace(/(\.\d)00/g, '$1')}</svg>`;
const line = p => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I = { back:'M14.5 5.5 8 12l6.5 6.5', plus:'M12 5v14M5 12h14', tick:'m5 12.5 4.5 4.5L19 7.5', play:'M8 5.5v13l10-6.5z', today:'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4', chart:'M5 19V11M12 19V5M19 19v-6', bell:'M3 12h18M6 7.5v9M9 9.5v5M18 7.5v9M15 9.5v5' };
let timer; const toast = (m, undo) => { const t = $('#toast'); t.textContent = m; if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); hush(); }; t.append(b); } t.className = 'on' + (undo ? ' u' : ''); clearTimeout(timer); timer = setTimeout(hush, undo ? 7000 : 2600); };
const hush = () => { const t = $('#toast'), b = $('button', t); t.className = ''; if (b) b.remove(); };

/* ---- numbers ---- */
const val = (h, k) => (S.hist[k] || {})[h.id] || 0;
const started = (h, k) => (!h.from || k >= h.from) && (!h.gone || k < h.gone);
const mine = () => S.habits.filter(h => !h.gone);
const due = (h, d) => h.days.includes(d.getDay()) && started(h, key(d));
const dueOn = d => S.habits.filter(h => due(h, d));
const full = d => { const a = dueOn(d); return a.length > 0 && a.every(h => val(h, key(d)) >= h.goal); };
function run(test, dueTest = () => true) { let n = 0; for (let i = 0; i < 84; i++) { const d = back(i); if (!dueTest(d)) continue; if (test(d)) n++; else if (i) break; } return n; }
const streak = () => run(full);
const habitRun = h => run(d => val(h, key(d)) >= h.goal, d => due(h, d));
function best(test, dueTest = () => true) { let b = 0, n = 0; for (let i = 83; i >= 0; i--) { const d = back(i); if (!dueTest(d)) continue; n = test(d) ? n + 1 : 0; b = Math.max(b, n); } return b; }
const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;
const sayDate = d => d.toLocaleDateString('en-AU', { weekday:'long', day:'numeric', month:'long' });
const unit = (h, n) => n === 1 ? h.unit.replace(/s$/, '') : h.unit;

/* ---- the rope: 7 days a row, winding down the screen ---- */
function rope(rows, test, dueTest, tappable) {
  const X = 48, Y = 58, L = 32, T = 30, n = rows * 7, last = noon(Date.now()), pts = [];
  const end = (last.getDay() + 6) % 7, first = n - 7 + end; // weeks start on Monday, today sits on the last row
  for (let i = 0; i < n; i++) { const r = Math.floor(i / 7), c = r % 2 ? 6 - i % 7 : i % 7; pts.push([L + c * X, T + r * Y]); }
  const path = to => { let s = `M${pts[0][0] - 26} ${pts[0][1]}`; for (let i = 0; i <= to; i++) { const [x, y] = pts[i]; if (i && i % 7 === 0) { const right = Math.floor(i / 7) % 2, px = pts[i - 1][0]; s += `A${Y / 2} ${Y / 2} 0 0 ${right ? 1 : 0} ${px} ${y}`; } s += `L${x} ${y}`; } return s; };
  const W = L * 2 + X * 6, H = T * 2 + Y * (rows - 1); let g = '';
  for (let i = 0; i < n; i++) {
    const ago = first - i, [x, y] = pts[i]; if (ago < 0) { g += `<circle cx="${x}" cy="${y}" r="4" class="soon"/>`; continue; }
    const d = back(ago), k = key(d), on = dueTest(d), ok = on && test(d), isToday = ago === 0;
    const mark = ok ? `<g class="knot ${ui.tie === k ? 'tie' : ''}"><circle r="15.5"/><path d="M-13-6C-4-9 6-6 13 3M-14 3C-6-1 4 2 9 11M-6-14C-9-4-6 6 2 14.5"/></g>` : isToday ? '<circle r="15" class="now"/>' : on ? '<circle r="7" class="miss"/>' : '<circle r="4" class="rest"/>';
    const label = `${sayDate(d)}, ${ok ? 'done' : isToday ? 'still going' : on ? 'missed' : 'rest day'}`;
    g += `<g transform="translate(${x} ${y})" ${tappable && ago < 84 ? `data-a="pick" data-v="${k}" role="button" tabindex="${ui.pick === k ? 0 : -1}" class="tap ${ui.pick === k ? 'sel' : ''}"` : 'role="img"'} aria-label="${label}">${tappable ? '<circle r="23" class="hit"/>' : ''}${mark.replace(/\.5/g, '.5')}</g>`;
  }
  return `<svg class="rope" viewBox="0 0 ${W} ${H}" role="group" aria-label="Your last ${rows} weeks"><path class="ghost" d="${path(n - 1)}"/><path class="r1" d="${path(first)}"/><path class="r2" d="${path(first)}"/><path class="r3" d="${path(first)}"/>${g}</svg>`;
}

/* ---- workout ---- */
const MOVES = [['Squats','Sit back like there\'s a chair behind you.'],['Push-ups','Knees down is fine. Keep your back flat.'],['Backpack rows','Bend over and pull a full bag to your ribs.'],['Lunges','Big step, swap legs each time.'],['Plank','Elbows under your shoulders. Keep breathing.']];
const PLAN = [1,2,3].flatMap(r => MOVES.flatMap((m, i) => [{ move:m[0], tip:m[1], t:40, r }, ...(r === 3 && i === 4 ? [] : [{ rest:true, t:20, r }])]));
const W = { i:0, left:40, on:false, tick:null, begun:false, did:new Set() }, MOVES_ALL = PLAN.filter(p => !p.rest).length;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const leftAll = () => W.left + PLAN.slice(W.i + 1).reduce((a, p) => a + p.t, 0);
const TOTAL = PLAN.reduce((a, p) => a + p.t, 0);
function stopW() { clearInterval(W.tick); W.on = false; }
function step() { if (--W.left > 0) return ui.view === 'workout' && paintW(); if (!PLAN[W.i].rest) W.did.add(W.i); nextMove(); save(); draw(); }
function nextMove() { if (W.i >= PLAN.length - 1) return finishW(); W.i++; W.left = PLAN[W.i].t; }
function finishW() {
  const n = W.did.size, h = mine().find(h => h.id === 'gym'), k = key(back(0)); stopW(); W.i = 0; W.left = 40; W.begun = false; W.did = new Set(); ui.view = 'today';
  if (n * 2 < MOVES_ALL) return toast(n ? `You did ${n} of ${MOVES_ALL} moves. Do at least half to tick off strength.` : 'You skipped every move, so nothing was ticked off.');
  if (!h || !due(h, back(0))) return toast(`Workout done. ${n} of ${MOVES_ALL} moves.`);
  toast(`Workout done, ${n} of ${MOVES_ALL} moves. Strength is ticked off.`); setVal(h, k, Math.max(1, val(h, k)));
}
function paintW() { $('.w-time').textContent = mmss(W.left); $('.w-left').textContent = `${mmss(leftAll())} to go`; $('.w-bar i').style.width = `${(1 - leftAll() / TOTAL) * 100}%`; }

/* ---- actions ---- */
function setVal(h, k, v) {
  const d = noon(k + 'T12:00'), was = full(d); (S.hist[k] ||= {})[h.id] = Math.max(0, v);
  if (!was && full(d)) { ui.tie = k; toast(k === key(back(0)) ? `Knot tied. That's ${days(streak())} in a row.` : 'Knot tied for that day.'); }
}
const habit = () => mine().find(h => h.id === ui.habit) || mine()[0];
const act = {
  go(v) { if (v !== 'workout') stopW(); ui.view = v; ui.err = ''; ui.pick = key(back(0)); if (v === 'add') ui.form = { name:'', unit:'', goal:'1', days:[...ALL] }; },
  open(id) { stopW(); ui.habit = id; ui.view = 'habit'; ui.pick = key(back(0)); },
  add(id) { const h = S.habits.find(h => h.id === id), k = key(back(0)), v = val(h, k); setVal(h, k, v >= h.goal ? h.goal - h.step : v + h.step); },
  pick(k) { ui.pick = k; },
  more() { const h = habit(); setVal(h, ui.pick, val(h, ui.pick) + h.step); },
  less() { const h = habit(); setVal(h, ui.pick, val(h, ui.pick) - h.step); },
  play() { if (W.on) return stopW(); W.on = W.begun = true; W.tick = setInterval(step, 1000); },
  skip() { nextMove(); },
  prev() { W.i = Math.max(0, W.i - 1); W.left = PLAN[W.i].t; },
  endw() { finishW(); },
  day(n) { n = +n; readForm(); const d = ui.form.days; ui.form.days = d.includes(n) ? d.filter(x => x !== n) : [...d, n]; },
  create() {
    readForm(); const f = ui.form, goal = Math.round(+f.goal);
    ui.err = !f.name.trim() ? 'Give your habit a name first.' : !(goal > 0 && goal < 1000) ? 'Pick a number from 1 to 999 for each day.' : !f.days.length ? 'Pick at least one day.' : '';
    if (ui.err) return;
    S.habits.push({ id:'h' + Date.now(), name:f.name.trim().slice(0, 28), icon:'star', unit:(f.unit.trim() || 'times').slice(0, 14), goal, step:goal > 12 ? Math.ceil(goal / 5) : 1, days:f.days, from:key(back(0)) });
    ui.view = 'today'; toast(`${f.name.trim()} added`);
  },
  remove() { const h = habit(); h.gone = key(back(0)); ui.view = 'today'; toast(`${h.name} removed. Past days stay.`, () => { delete h.gone; save(); draw(); }); },
  reset() { stopW(); W.i = 0; W.left = 40; W.begun = false; S = fresh(); ui.view = 'today'; toast('Sample data is back to the start'); },
};
const readForm = () => { for (const k of ['name','unit','goal']) { const e = $('#f-' + k); if (e) ui.form[k] = e.value; } };

/* ---- screens ---- */
const wide = () => matchMedia('(min-width:900px)').matches;
const NOTE = '<p class="note">Sample project by Imeth K. Dayknot is a made-up business.</p>';
const logo = '<span class="logo"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 20h36" class="l1"/><path d="M2 20h36" class="l2"/><g transform="translate(20 20) scale(.8)" class="knot"><circle r="15.5"/><path d="M-13-6C-4-9 6-6 13 3M-14 3C-6-1 4 2 9 11M-6-14C-9-4-6 6 2 14.5"/></g></svg>Dayknot</span>';
function row(h) {
  const v = val(h, key(back(0))), ok = v >= h.goal;
  return `<li class="habit ${ok ? 'ok' : ''} ${wide() && ui.view === 'habit' && ui.habit === h.id ? 'cur' : ''}"><button class="h-open" data-a="open" data-v="${h.id}"><span class="h-ico">${ico(h.icon)}</span><span class="h-t"><b>${esc(h.name)}</b><small>${h.goal === 1 ? (ok ? 'Done' : 'Not yet') : `${v} of ${h.goal} ${esc(h.unit)}`}</small></span></button>
  <button class="h-add" data-a="add" data-v="${h.id}" aria-label="${ok ? (h.goal === 1 ? 'Undo ' : `Take ${h.step} ${esc(unit(h, h.step))} off `) : h.goal === 1 ? 'Tick off ' : `Add ${h.step} ${esc(unit(h, h.step))} to `}${esc(h.name)}">${ok ? line(I.tick) : h.goal === 1 ? '' : `+${h.step}`}</button><i class="h-bar" style="width:${Math.min(100, v / h.goal * 100)}%"></i></li>`;
}
function today() {
  const d = back(0), a = dueOn(d), done = a.filter(h => val(h, key(d)) >= h.goal).length, s = streak(), off = mine().filter(h => !due(h, d));
  const say = !mine().length ? 'No habits yet. Tap the plus to add your first one.' : !a.length ? 'A day off. Enjoy it.' : done === a.length ? 'Today\'s knot is tied.' : `${a.length - done} to go and today's knot is tied.`;
  return `<header class="hd">${logo}<button class="round" data-a="go" data-v="add" aria-label="Add a habit">${line(I.plus)}</button></header>
  <div class="big"><strong>${s}</strong><h1>${s === 1 ? 'day' : 'days'} in a row</h1></div><p class="say">${say}</p>
  <div class="ropebox">${rope(3, full, d => dueOn(d).length > 0)}</div>
  <ul class="habits">${a.map(row).join('')}</ul>${off.length ? `<p class="off">Resting today: ${off.map(h => `<button data-a="open" data-v="${h.id}">${esc(h.name)}</button>`).join(', ')}</p>` : ''}${NOTE}`;
}
function habitView() {
  const h = habit(); if (!h) return '<p class="say">Add a habit to get started.</p>';
  if (!due(h, noon(ui.pick + 'T12:00'))) ui.pick = key(back([...Array(84).keys()].find(i => due(h, back(i))) || 0));
  const v = val(h, ui.pick), d = noon(ui.pick + 'T12:00'), isT = ui.pick === key(back(0)), hr = habitRun(h), b = best(d => val(h, key(d)) >= h.goal, d => due(h, d));
  let sum = 0; for (let i = 0; i < 30; i++) sum += val(h, key(back(i)));
  return `<section class="detail"><header class="hd">${wide() ? '<span></span>' : `<button class="round" data-a="go" data-v="today" aria-label="Back">${line(I.back)}</button>`}<button class="txt" data-a="remove">Remove habit</button></header>
  <div class="d-top"><span class="h-ico xl">${ico(h.icon)}</span><div><h1>${esc(h.name)}</h1><p>${h.goal} ${esc(unit(h, h.goal))} a day</p></div></div>
  <dl class="facts"><div><dt>Right now</dt><dd>${hr}<small> in a row</small></dd></div><div><dt>Best run</dt><dd>${b}</dd></div><div><dt>Last 30 days</dt><dd>${sum.toLocaleString('en-AU')}<small> ${esc(unit(h, sum))}</small></dd></div></dl>
  <div class="ropebox light">${rope(5, d => val(h, key(d)) >= h.goal, d => due(h, d), true)}</div>
  <div class="fix"><p><b>${isT ? 'Today' : sayDate(d)}</b><small>${v} ${esc(unit(h, v))}</small></p><button class="sq" data-a="less" aria-label="Take off ${h.step}">&minus;</button><button class="sq dark" data-a="more" aria-label="Add ${h.step}">+</button></div><p class="tip">Forgot to tick one off? Tap that day on the rope and fix it.</p></section>`;
}
function workout() {
  const p = PLAN[W.i], nx = PLAN.slice(W.i + (p.rest ? 1 : 2)).find(x => !x.rest), up = p.rest ? PLAN[W.i + 1] : null;
  return `<section class="work ${p.rest ? 'resting' : ''}"><header><span>Round ${p.r} of 3</span><span class="w-left">${mmss(leftAll())} to go</span></header>
  <h1>${p.rest ? 'Rest' : p.move}</h1><p class="w-tip">${p.rest ? `Next up: ${up.move.toLowerCase()}. ${up.tip}` : p.tip}</p>
  <div class="w-time" role="timer">${mmss(W.left)}</div><div class="w-bar" aria-hidden="true"><i style="width:${(1 - leftAll() / TOTAL) * 100}%"></i></div>
  ${p.rest ? '' : `<p class="w-next">${nx ? `Then <b>${nx.move.toLowerCase()}</b>` : 'Last one. Finish strong.'}</p>`}
  <div class="w-btn"><button data-a="prev" ${W.i ? '' : 'disabled'}>Back</button><button class="go" data-a="play">${W.on ? 'Pause' : W.begun ? 'Keep going' : 'Start'}</button><button data-a="${W.i === PLAN.length - 1 ? 'endw' : 'skip'}">${W.i === PLAN.length - 1 ? 'Finish' : 'Skip'}</button></div></section>`;
}
function progress() {
  const w = []; const mon = (back(0).getDay() + 6) % 7; for (let i = 11; i >= 0; i--) { let k = 0; for (let j = 0; j < 7; j++) { const n = i * 7 + mon - j; if (n >= 0 && full(back(n))) k++; } w.push(k); }
  const tot = w.reduce((a, b) => a + b, 0), bestDay = ALL.map(n => { let a = 0, b = 0; for (let i = 1; i < 84; i++) { const d = back(i); if (d.getDay() === n) { b++; if (full(d)) a++; } } return [n, a / b, a, b]; }).sort((a, b) => b[1] - a[1]);
  const lo = bestDay[6];
  return `<section><h1>${tot} knots in 12 weeks</h1><p class="say">${NAMES[lo[0]]} is the hard one. You finished ${lo[2]} of the last ${lo[3]}.</p>
  <div class="panel"><h2>Knots each week</h2><div class="weeks" role="img" aria-label="Knots each week, oldest first: ${w.join(', ')}">${w.map((n, i) => `<div><span>${n}</span><i class="${i === 11 ? 'n' : ''}" style="height:calc((100% - 28px) * ${n / 7})"></i></div>`).join('')}</div><p class="axis"><span>12 weeks ago</span><span>This week</span></p></div>
  <div class="panel"><h2>Longest run for each habit</h2>${mine().map(h => [h, best(d => val(h, key(d)) >= h.goal, d => due(h, d))]).sort((a, b) => b[1] - a[1]).map(([h, b]) => `<button class="lr" data-a="open" data-v="${h.id}"><span>${esc(h.name)}</span><i><u style="width:${b / 84 * 100}%"></u></i><b>${b}</b></button>`).join('')}</div>
  <button class="txt" data-a="reset">Put the sample data back</button></section>`;
}
function add() {
  const f = ui.form;
  return `<section><header class="hd"><button class="round" data-a="go" data-v="today" aria-label="Back">${line(I.back)}</button></header><h1>Start something small</h1>
  <form class="panel form" novalidate><label for="f-name">What will you do?</label><input id="f-name" maxlength="28" placeholder="Stretch" value="${esc(f.name)}">
  <div class="two"><div><label for="f-goal">How many a day?</label><input id="f-goal" type="number" min="1" max="999" inputmode="numeric" value="${esc(f.goal)}"></div><div><label for="f-unit">Of what?</label><input id="f-unit" maxlength="14" placeholder="minutes" value="${esc(f.unit)}"></div></div>
  <fieldset><legend>Which days?</legend><div class="dow">${[1,2,3,4,5,6,0].map(n => `<button type="button" data-a="day" data-v="${n}" aria-pressed="${f.days.includes(n)}" aria-label="${NAMES[n]}">${NAMES[n][0]}</button>`).join('')}</div></fieldset>
  ${ui.err ? `<p class="err" role="alert">${ui.err}</p>` : ''}<button class="save">Add this habit</button></form></section>`;
}
const VIEWS = { today, habit:habitView, workout, progress, add };
const TABS = [['today','Today',I.today],['workout','Workout',I.bell],['progress','Progress',I.chart]];
function draw() {
  readForm();
  const v = ui.view, tabs = `<nav class="tabs" aria-label="Main">${TABS.map(t => `<button data-a="go" data-v="${t[0]}" aria-current="${v === t[0]}">${line(t[2])}<span>${t[1]}</span></button>`).join('')}</nav>`;
  $('#app').innerHTML = wide() ? `<div class="desk"><main class="a">${today()}</main><div class="b ${v === 'workout' ? 'full' : ''}">${v === 'today' ? habitView() : VIEWS[v]()}<footer>${tabs}</footer></div></div>` : `<div class="phone v-${v}"><main>${VIEWS[v]()}</main>${tabs}</div>`;
  ui.tie = null;
}
function go(b) {
  const { a, v } = b.dataset, y = scrollY; act[a](v); save(); draw(); scrollTo(0, ['go','open','create','remove'].includes(a) && !ui.err ? 0 : y);
  const un = a === 'remove' && $('#toast button'); if (un) return un.focus();
  const f = document.querySelector(`[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`); if (f) f.focus({ preventScroll:true }); else { const h = $('.b h1') || $('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll:true }); } }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) go(b); });
document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('g[data-a]'); if (!b) return; const step = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 }[e.key];
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(b); }
  if (step) { e.preventDefault(); const d = noon(b.dataset.v + 'T12:00'); let n = 0; do d.setDate(d.getDate() + step); while (!due(habit(), d) && ++n < 8); const t = document.querySelector(`g[data-v="${key(d)}"]`); if (t) go(t); } });
document.addEventListener('submit', e => { e.preventDefault(); act.create(); save(); draw(); const t = $('.err') || $('.b h1') || $('h1'); t.tabIndex = -1; t.focus({ preventScroll:!ui.err }); });
setInterval(() => { if (S.day !== key(back(0))) location.reload(); }, 30000); // new day while the page is open
matchMedia('(min-width:900px)').addEventListener('change', draw);
draw();
