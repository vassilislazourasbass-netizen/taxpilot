/* TaxPilot tax engine. Pure functions: entries + settings in, two worked returns out.
   Rates: UK 2025-26 and 2026-27 (England, Wales, N. Ireland); Cyprus 2025 and 2026. */
(function (root) {
  // HMRC monthly rates, euros per £1
  const FX = {};
  [[2025, [1.2106, 1.1832, 1.2073, 1.1897, 1.1680, 1.1846, 1.1689, 1.1547, 1.1573, 1.1528, 1.1506, 1.1328]],
   [2026, [1.1382, 1.1448, 1.1469, 1.1570, 1.1506, 1.1550, 1.1564, 1.1719, 1.1681, 1.1665, 1.1930, 1.2003]]]
    .forEach(([y, a]) => a.forEach((r, i) => FX[y + '-' + String(i + 1).padStart(2, '0')] = r));
  const fx = (d, s) => { const k = d.slice(0, 7); return FX[k] || (k > '2026-12' ? (+s.fxNext || 1.2003) : 1.2106); };
  const toCur = (a, from, to, d, s) => from === to ? a : to === 'GBP' ? a / fx(d, s) : a * fx(d, s);

  const CATS = {
    wage: { t: 'in', n: 'Salary', k: 'wage' },
    lesson: { t: 'in', n: 'Lessons', k: 'trade' },
    gig: { t: 'in', n: 'Gigs', k: 'trade' },
    sale: { t: 'in', n: 'Other self-employed', k: 'trade' },
    rent: { t: 'in', n: 'Rent received', k: 'rent' },
    interest: { t: 'in', n: 'Interest', k: 'interest' },
    dividend: { t: 'in', n: 'Dividends', k: 'dividend' },
    travel: { t: 'out', n: 'Travel', k: 'exp', b: 12 },
    miles: { t: 'out', n: 'Mileage', k: 'exp', b: 12 },
    gear: { t: 'out', n: 'Instruments and equipment', k: 'exp', b: 19 },
    repairs: { t: 'out', n: 'Repairs', k: 'exp', b: 15 },
    studio: { t: 'out', n: 'Studio rent and insurance', k: 'exp', b: 14 },
    office: { t: 'out', n: 'Phone, internet, office', k: 'exp', b: 18 },
    goods: { t: 'out', n: 'Stock and materials', k: 'exp', b: 11 },
    staff: { t: 'out', n: 'Staff and stand-ins', k: 'exp', b: 13 },
    fees: { t: 'out', n: 'Accountant and legal', k: 'exp', b: 16 },
    bank: { t: 'out', n: 'Bank and card charges', k: 'exp', b: 17 },
    other: { t: 'out', n: 'Software, ads, other', k: 'exp', b: 19 },
    rentcost: { t: 'out', n: 'Rental property costs', k: 'rentcost' },
    rentfin: { t: 'out', n: 'Rental mortgage interest', k: 'rentfin' },
    si: { t: 'out', n: 'Cyprus social insurance', k: 'si' }
  };
  const BOX = { 11: 'Goods bought for resale or used', 12: 'Car, van and travel', 13: 'Wages and staff costs', 14: 'Rent, rates, power and insurance', 15: 'Repairs and maintenance', 16: 'Accountancy, legal and professional fees', 17: 'Interest, bank and card charges', 18: 'Phone, stationery and office', 19: 'Other allowable expenses' };

  const YEARS = {
    2025: { uk: ['2025-04-06', '2026-04-05'], cy: ['2025-01-01', '2025-12-31'], ukn: '2025/26', cyn: '2025', ukDue: '2027-01-31', cyDue: '2026-10-31', div: [.0875, .3375, .3935], sl: { 1: 26065, 2: 28470, 4: 32745, 5: 25000 }, bands: [[19500, 0], [28000, .2], [36300, .25], [60000, .3], [1e12, .35]], rentSdc: .03 * .75 },
    2026: { uk: ['2026-04-06', '2027-04-05'], cy: ['2026-01-01', '2026-12-31'], ukn: '2026/27', cyn: '2026', ukDue: '2028-01-31', cyDue: '2027-07-31', div: [.1075, .3575, .3935], sl: { 1: 26900, 2: 29385, 4: 33795, 5: 25000 }, bands: [[22000, 0], [32000, .2], [42000, .25], [72000, .3], [1e12, .35]], rentSdc: 0 }
  };
  const fl = x => Math.floor(x + 1e-6), ce = x => Math.ceil(x - 1e-6), pos = x => Math.max(0, x);
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const sum = (a, f) => a.reduce((t, e) => t + f(e), 0);
  const within = (tx, w) => tx.filter(e => e.date >= w[0] && e.date <= w[1]);

  // HMRC flat mileage rates. The first 10,000 car miles of each UK tax year earn the higher rate,
  // so each trip's amount depends on the trips before it.
  const ukYear = d => +d.slice(0, 4) - (d.slice(5) < '04-06' ? 1 : 0);
  const mileRate = y => y < 2026 ? [.45, .25] : y === 2026 ? [.55, .25] : [.55, .35];
  function withMiles(tx) {
    const run = {}, amt = new Map();
    tx.filter(e => e.cat === 'miles').sort((a, b) => a.date.localeCompare(b.date) || (a.made || 0) - (b.made || 0)).forEach(e => {
      const y = ukYear(e.date), m = +e.miles || 0;
      if (e.veh === 'moto') return amt.set(e, r2(m * .24));
      const [hi, lo] = mileRate(y), used = run[y] || 0, top = Math.min(m, pos(10000 - used));
      run[y] = used + m; amt.set(e, r2(top * hi + (m - top) * lo));
    });
    return amt.size ? tx.map(e => amt.has(e) ? { ...e, amount: amt.get(e), cur: 'GBP', share: 100 } : e) : tx;
  }

  // tax on the slice from..to of taxable income
  const slice = (from, to, bands) => { let t = 0, lo = 0; for (const [hi, r] of bands) { t += pos(Math.min(to, hi) - Math.max(from, lo)) * r; lo = hi; } return t; };

  function ukIncomeTax(ns, sv, dv, Y, ext = 0) {
    const total = ns + sv + dv - ext, pa = total > 100000 ? pos(12570 - fl((total - 100000) / 2)) : 12570, B = 37700 + ext, H = 125140 + ext;
    const main = [[B, .2], [H, .4], [1e12, .45]], dr = YEARS[Y].div, dband = [[B, dr[0]], [H, dr[1]], [1e12, dr[2]]];
    let best = null;
    for (const first of ['s', 'd']) {
      const n = pos(ns - pa), left = pos(pa - ns);
      const ps = first === 's' ? Math.min(left, sv) : Math.min(pos(left - dv), sv);
      const pd = Math.min(left - ps, dv), v = sv - ps, d = dv - pd, taxable = n + v + d;
      const psa = taxable > H ? 0 : taxable > B ? 500 : 1000;
      const free = Math.min(v, pos(5000 - n) + psa), df = Math.min(d, 500);
      const tn = slice(0, n, main), tv = slice(n + free, n + v, main), td = slice(n + v + df, taxable, dband);
      const r = { pa, n, v, d, taxable, tn, tv, td, total: tn + tv + td };
      if (!best || r.total < best.total - 1e-9) best = r;
    }
    return best;
  }

  function uk(all, s, Y, cyRates) {
    const y = YEARS[Y], res = s.res !== 'cy', t = within(all, y.uk), K = e => CATS[e.cat].k;
    const g = e => toCur(e.amount, e.cur, 'GBP', e.date, s) * (e.type === 'out' ? (e.share ?? 100) / 100 : 1);
    const tx = e => toCur(e.tax || 0, e.cur, 'GBP', e.date, s);
    const inUK = e => e.src === 'UK', of = k => t.filter(e => K(e) === k && (res || inUK(e)));
    const notes = [];

    // employment, one page per employer
    const emp = {};
    of('wage').forEach(e => { const k = (e.desc || 'Employer').trim() + '|' + e.src; (emp[k] ||= { name: (e.desc || 'Employer').trim(), src: e.src, pay: 0, tax: 0, ftax: 0 }); emp[k].pay += g(e); emp[k][inUK(e) ? 'tax' : 'ftax'] += tx(e); });
    const jobs = Object.values(emp).map(j => ({ ...j, pay: fl(j.pay), tax: ce(j.tax) }));
    const wages = sum(jobs, j => j.pay), paye = sum(jobs, j => j.tax);

    // self-employment
    const allTrade = of('trade'), trade = res || s.pe ? allTrade : allTrade.filter(e => e.cat === 'gig');
    const part = res || s.pe || !allTrade.length ? 1 : sum(trade, g) / sum(allTrade, g);
    const turnover = fl(sum(trade, g)), boxes = {};
    of('exp').forEach(e => boxes[CATS[e.cat].b] = (boxes[CATS[e.cat].b] || 0) + g(e) * part);
    for (const b in boxes) boxes[b] = ce(boxes[b]);
    const costs = sum(Object.values(boxes), x => x), allow = Math.min(1000, turnover), useAllow = turnover > 0 && allow > costs;
    const profit = pos(turnover - (useAllow ? allow : costs)), loss = useAllow ? 0 : pos(costs - turnover);
    const lossBf = fl(+s.lossBf || 0), lossUsed = Math.min(lossBf, profit), taxProfit = profit - lossUsed, lossCf = loss + lossBf - lossUsed;
    const c4 = res ? r2(pos(Math.min(taxProfit, 50270) - 12570) * .06 + pos(taxProfit - 50270) * .02) : 0;

    // property
    const prop = w => { const f = e => inUK(e) === w; return { gross: fl(sum(of('rent').filter(f), g)), costs: ce(sum(of('rentcost').filter(f), g)), fin: ce(sum(of('rentfin').filter(f), g)), tax: ce(sum(of('rent').filter(f), tx)), allow: 0 }; };
    const pu = prop(true), pf = prop(false), rentAll = pu.gross + pf.gross, rentExempt = rentAll > 0 && rentAll <= 1000 && pu.costs + pf.costs + pu.fin + pf.fin <= rentAll;
    if (rentExempt) { pu.allow = pu.gross; pf.allow = pf.gross; }
    else { const p = pu.gross >= pf.gross ? pu : pf; if (!(pu.fin + pf.fin) && pu.costs + pf.costs < Math.min(1000, p.gross)) { p.allow = Math.min(1000, p.gross); } }
    for (const p of [pu, pf]) p.profit = pos(p.gross - (p.allow || p.costs));
    const anyAllow = pu.allow || pf.allow; if (anyAllow) for (const p of [pu, pf]) if (!p.allow) p.profit = p.gross;
    const rentP = pu.profit + pf.profit, fin = pu.fin + pf.fin;

    // savings and dividends (left out of the UK return if not UK resident)
    const iv = res ? of('interest') : [], dvs = res ? of('dividend') : [];
    const intUK = fl(sum(iv.filter(inUK), g)), intF = fl(sum(iv.filter(e => !inUK(e)), g));
    const divUK = fl(sum(dvs.filter(inUK), g)), divF = fl(sum(dvs.filter(e => !inUK(e)), g));
    const intTax = ce(sum(iv.filter(inUK), tx));
    const sv = intUK + intF, dv = divUK + divF, ns = wages + taxProfit + rentP;
    // personal pension (provider adds the 20%) and Gift Aid widen the tax bands by the amount with the 20% added back
    const penPaid = res ? +s.pension || 0 : 0, penGross = ce(penPaid * 1.25), giftPaid = res ? +s.gift || 0 : 0, giftGross = ce(giftPaid * 1.25), ext = penGross + giftGross;
    const penOver = penGross > Math.max(3600, wages + taxProfit);
    const it = ukIncomeTax(ns, sv, dv, Y, ext), saved = r2(ukIncomeTax(ns, sv, dv, Y).total - it.total);
    const finRel = r2(.2 * Math.min(fin, rentP, pos(ns - it.pa)));

    // foreign tax credit: the lower of the foreign tax and the UK tax on that income
    const ftc = [];
    if (res) {
      const tSum = sum(trade, g) || 1;
      const add = (label, where, kind, amt, ft) => {
        if (amt <= 0 || ft <= 0) return;
        const w = kind === 'sv' ? ukIncomeTax(ns, pos(sv - amt), dv, Y, ext) : kind === 'dv' ? ukIncomeTax(ns, sv, pos(dv - amt), Y, ext) : ukIncomeTax(pos(ns - amt), sv, dv, Y, ext);
        ftc.push({ label, where, amt: fl(amt), tax: r2(ft), credit: r2(Math.min(ft, pos(it.total - w.total))) });
      };
      for (const src of ['CY', 'OT']) {
        const at = e => e.src === src, q = cyRates || {};
        const wg = sum(of('wage').filter(at), g), tr = sum(trade.filter(at), g), none = 0;
        const rg = sum(of('rent').filter(at), g), fgn = sum(of('rent').filter(e => !inUK(e)), g) || 1;
        const C = src === 'CY', w = C ? 'Cyprus' : 'Other country';
        add('Employment', w, 'ns', wg, C ? wg * (q.wage || 0) : sum(of('wage').filter(at), tx));
        add('Self-employment', w, 'ns', taxProfit * tr / tSum, C ? tr * (q.trade || 0) : sum(trade.filter(at), tx));
        add('Property', w, 'ns', pf.profit * rg / fgn, C ? rg * (q.rent || 0) : sum(of('rent').filter(at), tx));
        if (!C) { add('Interest', w, 'sv', sum(iv.filter(at), g), sum(iv.filter(at), tx)); add('Dividends', w, 'dv', sum(dvs.filter(at), g), sum(dvs.filter(at), tx)); }
      }
    }
    const credit = Math.min(r2(sum(ftc, f => f.credit)), it.total);
    const incomeTax = r2(pos(it.total - finRel - credit)), liability = r2(incomeTax + c4);
    const atSource = paye + pu.tax + intTax + ce(sum(trade.filter(inUK), tx));
    const bill = r2(liability - atSource), poaDue = bill > 1000 && atSource < .8 * liability ? r2(bill / 2) : 0;
    // student loans: 9% above the lowest threshold of the plans held, 6% above £21,000 for a postgraduate loan
    const plans = [1, 2, 4, 5].filter(p => s['sl' + p]), unearned = rentP + sv + dv;
    const slBase = pos(wages + taxProfit + (unearned > 2000 ? unearned : 0) - penGross), slTh = plans.length ? Math.min(...plans.map(p => y.sl[p])) : 0;
    const slAll = res && plans.length ? fl(pos(slBase - slTh) * .09) : 0, pgAll = res && s.slpg ? fl(pos(slBase - 21000) * .06) : 0;
    const slPaid = fl(+s.slPaid || 0), pgPaid = fl(+s.pgPaid || 0), sl = pos(slAll - slPaid), pg = pos(pgAll - pgPaid);
    const paid = +s.poa || 0, balance = r2(bill + sl + pg - paid);
    return { Y, res, jobs, wages, paye, turnover, boxes, costs, useAllow, allow, profit, loss, lossBf, lossUsed, taxProfit, lossCf, penPaid, penGross, penOver, giftPaid, giftGross, saved, plans, slTh, slAll, pgAll, slPaid, pgPaid, sl, pg, hasLoan: res && (plans.length > 0 || !!s.slpg), c4, pu, pf, rentExempt, rentP, fin, finRel, intUK, intF, intTax, divUK, divF, intFTax: r2(sum(iv.filter(e => !inUK(e)), tx)), divFTax: r2(sum(dvs.filter(e => !inUK(e)), tx)), ns, sv, dv, total: ns + sv + dv, it, ftc, credit, incomeTax, liability, atSource, bill, poaDue, paid, balance, skipped: allTrade.length - trade.length, notes,
      rates: { wage: ns ? incomeTax / ns : 0, trade: turnover ? incomeTax * (ns ? taxProfit / ns : 0) / turnover : 0, rent: pu.gross ? incomeTax * (ns ? pu.profit / ns : 0) / pu.gross : 0 }, count: t.length };
  }

  function cy(all, s, Y, ukRates) {
    const y = YEARS[Y], res = s.res === 'cy', dom = s.dom !== false, t = within(all, y.cy), K = e => CATS[e.cat].k;
    const g = e => toCur(e.amount, e.cur, 'EUR', e.date, s) * (e.type === 'out' ? (e.share ?? 100) / 100 : 1);
    const tx = e => toCur(e.tax || 0, e.cur, 'EUR', e.date, s), si = e => toCur(e.si || 0, e.cur, 'EUR', e.date, s);
    const here = e => e.src === 'CY', of = k => t.filter(e => K(e) === k && (res || here(e)));
    const R = x => Math.round(x);
    const wagesCY = R(sum(of('wage').filter(here), g)), wagesF = R(sum(of('wage').filter(e => !here(e)), g)), wages = wagesCY + wagesF;
    const at = of('trade'), gigs = res ? [] : at.filter(e => e.cat === 'gig'), trade = res ? at : s.pe ? at.filter(e => e.cat !== 'gig') : [];
    const turnover = R(sum(trade, g));
    const useExp = res || (s.pe && trade.length);
    const gear = useExp ? all.filter(e => e.cat === 'gear' && e.date <= y.cy[1] && +e.date.slice(0, 4) > Y - 10 && (res || here(e))) : [];
    const costs = useExp ? R(sum(of('exp').filter(e => e.cat !== 'gear' && e.cat !== 'miles'), g)) : 0, wear = R(sum(gear, g) * .1);
    const profit = pos(turnover - costs - wear), loss = pos(costs + wear - turnover);
    const tCY = sum(trade.filter(here), g), tAll = sum(trade, g) || 1, profitF = profit * (1 - tCY / tAll);
    const rent = R(sum(of('rent'), g)), rentFin = R(sum(of('rentfin'), g)), rent20 = R(rent * .2), rentP = pos(rent - rent20 - rentFin);
    const lossBf = R(+s.cyLoss || 0), lossUsed = Math.min(lossBf, profit), gifts = R(+s.cyGift || 0);
    const gross = wages + profit - lossUsed + rentP, net = pos(gross - gifts), miles = useExp ? sum(of('exp').filter(e => e.cat === 'miles'), e => 1) : 0;
    const contrib = r2(sum(of('wage').filter(here), si) + sum(t.filter(e => e.cat === 'si'), g) + (+s.cyIns || 0)), ded = r2(Math.min(contrib, net * .2));
    const chargeable = pos(net - ded), pit = r2(slice(0, chargeable, y.bands));
    const gigGross = R(sum(gigs, g)), gigTax = r2(gigGross * .1);

    const ints = res ? of('interest') : [], divs = res ? of('dividend') : [];
    const interest = R(sum(ints, g)), dividends = R(sum(divs, g)), dr = Y === 2025 ? .17 : s.div26 ? .05 : .17;
    const sdcOn = res && dom, sdcInt = sdcOn ? r2(interest * .17) : 0, sdcDiv = sdcOn ? r2(dividends * dr) : 0, sdcRent = sdcOn ? r2(rent * y.rentSdc) : 0;
    const ghsBase = Math.min(rent + interest + dividends + (res ? wagesF + profitF : 0), pos(180000 - wagesCY - profit + (res ? profitF : 0))), ghs = r2(ghsBase * .0265);

    const ftc = [];
    if (res) {
      const add = (label, where, amt, ft, lim) => { if (amt > 0 && ft > 0) ftc.push({ label, where, amt: R(amt), tax: r2(ft), credit: r2(Math.min(ft, lim ?? pos(pit - slice(0, pos(chargeable - amt), y.bands)))) }); };
      const q = ukRates || {};
      for (const src of ['UK', 'OT']) {
        const a = e => e.src === src, U = src === 'UK', w = U ? 'UK' : 'Other country';
        const wg = sum(of('wage').filter(a), g), tr = sum(trade.filter(a), g), rg = sum(of('rent').filter(a), g);
        add('Employment', w, wg, U ? wg * (q.wage || 0) : sum(of('wage').filter(a), tx));
        add('Self-employment', w, (profit - lossUsed) * tr / tAll, U ? tr * (q.trade || 0) : sum(trade.filter(a), tx));
        add('Rent', w, rent ? rentP * rg / rent : 0, U ? rg * (q.rent || 0) : sum(of('rent').filter(a), tx));
        if (!U) { const i = sum(ints.filter(a), g), d = sum(divs.filter(a), g); add('Interest', w, i, sum(ints.filter(a), tx), sdcOn ? i * .17 : 0); add('Dividends', w, d, sum(divs.filter(a), tx), sdcOn ? d * dr : 0); }
      }
    }
    const credit = Math.min(r2(sum(ftc, f => f.credit)), pit + sdcInt + sdcDiv);
    const held = r2(sum([...of('wage'), ...trade, ...gigs, ...of('rent'), ...ints, ...divs].filter(here), tx));
    const sdc = r2(sdcInt + sdcDiv + sdcRent), liability = r2(pos(pit + sdcInt + sdcDiv - credit) + sdcRent + ghs + gigTax), balance = r2(liability - held);
    const allGross = wages + turnover + rent + interest + dividends;
    const eff = gross ? pit / gross : 0, trAll = sum(at.filter(here), g);
    return { Y, res, dom, wages, wagesCY, wagesF, wageTax: r2(sum(of('wage').filter(here), tx)), turnover, costs, wear, profit, loss, rent, rent20, rentFin, rentP, gross, lossBf, lossUsed, gifts: Math.min(gifts, gross), insured: +s.cyIns || 0, miles, contrib, ded, chargeable, pit, gigGross, gigTax, interest, dividends, dr, sdcInt, sdcDiv, sdcRent, sdc, ghs, ftc, credit, held, liability, balance, allGross, hasCYtrade: tCY > 0, skipped: res ? 0 : at.length - gigs.length - trade.length,
      mustFile: res ? (Y === 2025 ? allGross > 19500 : true) : liability > 0 || wages > 0 || rent > 0,
      rates: { wage: eff, trade: trAll ? (eff * (profit - lossUsed) + gigTax) / trAll : 0, rent: rent ? eff * rentP / rent : 0 }, count: t.length };
  }

  function both(tx, settings, Y) {
    tx = withMiles(tx).map(e => e.base && CATS[e.base] ? { ...e, cat: e.base } : e);
    const s = { ...settings, ...(settings.years?.[Y] || {}) };
    if (s.res === 'cy') { const u = uk(tx, s, Y); return { uk: u, cy: cy(tx, s, Y, u.rates), s }; }
    const c = cy(tx, s, Y); return { uk: uk(tx, s, Y, c.rates), cy: c, s };
  }
  root.Tax = { both, withMiles, ukYear, mileRate, uk, cy, ukIncomeTax, CATS, BOX, YEARS, FX, fx, toCur, within, slice };
})(typeof window === 'undefined' ? module.exports : window);
