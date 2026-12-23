/* Two years of made-up sales for Moss Gully Coffee. Fixed seed, so every visit gets the same numbers.
   One row = one product line: { d: day number, ch: channel, who: cafe or '', p: product index, q: units, a: whole dollars }.
   Everything on the page is added up from these rows and nothing else. */
const DATA = (() => {
  let s = 20261217; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const day = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5), date = n => new Date(n * 864e5);
  const PRODUCTS = [ // name, size, cafe price, shop price, share of online, share of market
    ['Gully Blend', '1 kg', 34, 52, .2, .1], ['Night Shift Dark', '1 kg', 33, 50, .12, .06], ['Fern Floor Decaf', '1 kg', 38, 58, .09, .03],
    ['Ridge Track Ethiopia', '250 g', 13, 21, .22, .2], ['Slow River Filter', '250 g', 12, 20, .17, .16], ['Cold Brew', '4 pack', 16, 24, .06, .27], ['Drip Bags', 'box of 10', 15, 22, .1, .14], ['Gift Tin', '500 g', 0, 38, .04, .04]
  ].map(([name, size, cafe, shop, on, mk]) => ({ name, size, cafe, shop, on, mk }));
  const CAFES = [ // name, order day (1 = Monday), days between orders, usual basket [product, units], first order, last order if they stopped
    ['Two Herons', 2, 7, [[0, 9], [3, 6]], 0], ['Kettle Street Kitchen', 3, 7, [[0, 8], [2, 2]], 0], ['The Tin Lantern', 2, 7, [[1, 7], [4, 6]], 0], ['Marble & Rye', 4, 7, [[0, 11], [5, 6]], 0],
    ['Little Ferry Espresso', 1, 7, [[0, 7], [1, 5]], 60], ['Bramble Yard', 3, 14, [[0, 6], [6, 8]], 0], ['Odd Socks Cafe', 4, 7, [[1, 6], [3, 5]], 130], ['Plum Door', 1, 7, [[0, 6], [2, 2], [5, 4]], 210],
    ['Station Nine', 2, 14, [[0, 10], [4, 8]], 40], ['Dovetail Bakehouse', 5, 7, [[0, 7], [3, 4]], 330], ['Saltbush Corner', 3, 7, [[0, 8], [3, 6]], 0, day(2026, 11, 11)], ['Pocket Fold Cafe', 4, 7, [[1, 5], [4, 5]], 90, day(2026, 11, 19)],
    ['Fig & Flint', 1, 14, [[0, 9], [2, 3]], 20, day(2026, 10, 26)], ['Lighthouse Road Deli', 2, 14, [[0, 5], [6, 10]], 150, day(2026, 11, 3)]
  ].map(([name, dow, gap, basket, from, end]) => ({ name, dow, gap, basket, from, end: end || 1e9 }));
  const first = day(2025, 1, 1), today = day(2026, 12, 17), rows = [];
  const season = [.86, .95, 1, 1.02, 1.06, 1.1, 1.12, 1.08, 1, 1, 1.02, 1.24], put = (d, ch, who, p, q) => { if (q > 0) rows.push({ d, ch, who, p, q, a: q * (ch === 'Wholesale' ? PRODUCTS[p].cafe : PRODUCTS[p].shop) }); };
  for (let d = first; d <= today; d++) {
    const dt = date(d), m = dt.getUTCMonth(), dow = dt.getUTCDay() || 7, dom = dt.getUTCDate(), grow = 1 + (d - first) / 730 * .34, shut = (m === 11 && dom > 23) || (m === 0 && dom < 8);
    for (const c of CAFES) {
      if (shut || dow !== c.dow || d < first + c.from || d > c.end) continue;
      if (c.gap === 14 && Math.floor((d - 4) / 7) % 2 !== Math.floor(((c.end < 1e9 ? c.end : first + c.from + 7) - 4) / 7) % 2) continue;
      if (c.end > 1e8 && rnd() < .035) continue;
      for (const [p, q] of c.basket) put(d, 'Wholesale', c.name, p, Math.max(1, Math.round(q * (.84 + rnd() * .36) * (.94 + (grow - 1) * 1.25))));
    }
    const lift = season[m] * grow * [1.12, 1.02, .96, .94, .9, .86, 1.14][dow - 1], on = 7 * lift * (.72 + rnd() * .56), gift = m === 11 ? 4 : m === 10 ? 1.8 : 1;
    PRODUCTS.forEach((x, p) => { const e = on * x.on * (x.name === 'Gift Tin' ? gift : 1); put(d, 'Online', '', p, Math.floor(e) + (rnd() < e % 1 ? 1 : 0)); });
    if (dow === 6 && !shut) { const wet = rnd() < .16 ? .62 : 1, mk = 34 * wet * (m < 2 || m > 9 ? 1.12 : 1) * (.86 + rnd() * .28) * (1 + (grow - 1) * .6); PRODUCTS.forEach((x, p) => { const cold = x.name === 'Cold Brew' && m > 3 && m < 9 ? .35 : 1; put(d, 'Market', '', p, Math.round(mk * x.mk * cold * (x.name === 'Gift Tin' ? gift * .6 : 1) * (.85 + rnd() * .3))); }); }
  }
  return { rows, PRODUCTS, CAFES, CHANNELS: ['Wholesale', 'Online', 'Market'], first, today, day, date };
})();
if (typeof module !== 'undefined') module.exports = DATA;
