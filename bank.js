/* Reads bank statement CSV files. Pure functions: text in, dated lines out. Nothing leaves the browser. */
(function (root) {
  function split(text, d) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && !cell.trim()) { q = true; cell = ''; }
      else if (c === d) { row.push(cell.trim()); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
    return rows.filter(r => r.some(x => x));
  }
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function date(v, mdy) {
    v = String(v || '').trim(); let y, m, d, x;
    if ((x = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\D|$)/))) [, y, m, d] = x;
    else if ((x = v.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?:\D|$)/))) { [, d, m, y] = x; if (mdy) [d, m] = [m, d]; }
    else if ((x = v.match(/^(\d{1,2})[-/ ]?([A-Za-z]{3})[A-Za-z]*[-/ ,]*(\d{4}|\d{2})(?:\D|$)/))) { d = x[1]; m = MON[x[2].toLowerCase()]; y = x[3]; }
    else return null;
    y = +y; if (y < 100) y += 2000; m = +m; d = +d;
    const t = new Date(Date.UTC(y, m - 1, d)); if (!m || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d || y < 1990 || y > 2100) return null;
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function number(v) {
    v = String(v || '').replace(/[\s\u00a0£€$]|GBP|EUR/gi, '').replace(/[−–]/g, '-'); if (!v) return null;
    let neg = false; if (/^\(.*\)$/.test(v)) { neg = true; v = v.slice(1, -1); }
    if (/(dr|-)$/i.test(v)) { neg = true; v = v.replace(/(dr|-)$/i, ''); } v = v.replace(/cr$/i, '');
    if (v[0] === '-') { neg = !neg; v = v.slice(1); } else if (v[0] === '+') v = v.slice(1);
    const c = v.lastIndexOf(','), p = v.lastIndexOf('.');
    if (c >= 0 && p >= 0) v = c > p ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '');
    else if (c >= 0) v = /,\d{1,2}$/.test(v) && v.indexOf(',') === c ? v.replace(',', '.') : v.replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v) && v.split('.').length > 2) v = v.replace(/\./g, '');
    return /^\d*\.?\d+$|^\d+\.$/.test(v) ? (neg ? -1 : 1) * +v : null;
  }
  const low = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const WORDS = {
    date: [/^(transaction |posting |booking |completed |value )?date\b/, /ημερομηνια/, /^date/],
    debit: [/debit/, /money out|paid out|withdraw/, /χρεωση/], credit: [/credit/, /money in|paid in|deposit/, /πιστωση/],
    amount: [/^amount\b/, /^value$/, /ποσο/, /amount/],
    desc: [/description|details|narrative|memo|transaction desc/, /counter ?party|payee|merchant|^name$/, /περιγραφη|λεπτομερειες|αιτιολογια/, /reference/],
    cur: [/^currency$/, /νομισμα/], state: [/^(state|status)$/]
  };
  const find = (h, k, not = []) => { for (const re of WORDS[k]) { const i = h.findIndex((x, j) => re.test(x) && !not.includes(j)); if (i >= 0) return i; } return -1; };

  function read(text) {
    text = text.replace(/^\ufeff/, ''); const sep = text.match(/^sep=(.)\r?\n/i); if (sep) text = text.slice(sep[0].length);
    const head = text.split(/\r?\n/).slice(0, 25).join('\n');
    const d = sep ? sep[1] : [',', ';', '\t', '|'].map(c => [c, split(head, c).reduce((t, r) => t + (r.length > 2 ? r.length : 0), 0)]).sort((a, b) => b[1] - a[1])[0][0];
    const all = split(text, d); let hi = -1;
    for (let i = 0; i < Math.min(all.length, 25); i++) { const h = all[i].map(low); if (find(h, 'date') >= 0 && (find(h, 'amount') >= 0 || find(h, 'debit') >= 0 || find(h, 'credit') >= 0)) { hi = i; break; } }
    const rows = all.slice(hi + 1), map = { date: -1, desc: -1, amount: -1, debit: -1, credit: -1, cur: -1, state: -1, flip: false };
    let cols = [];
    if (hi >= 0) {
      const h = all[hi].map(low); cols = all[hi];
      map.date = find(h, 'date'); map.debit = find(h, 'debit', [map.date]); map.credit = find(h, 'credit', [map.date, map.debit]);
      // "Debit/Credit" in one column is a direction marker, not an amount
      if (map.debit >= 0 && map.credit < 0 && find(h, 'amount') >= 0) map.debit = -1;
      if (map.debit < 0 || map.credit < 0) { map.debit = map.credit = -1; map.amount = find(h, 'amount', [map.date]); }
      map.desc = find(h, 'desc', [map.date, map.amount]); map.cur = find(h, 'cur'); map.state = find(h, 'state');
      const name = h.findIndex((x, i) => /^(name|counter ?party|payee|merchant)$/.test(x) && rows.some(r => r[i])); if (name >= 0) map.desc = name;
      // a completed date beats a started one
      const done = h.findIndex(x => /completed date/.test(x)); if (done >= 0) map.date = done;
    } else if (rows.length) {
      const n = Math.max(...rows.map(r => r.length)), share = (i, f) => rows.filter(r => f(r[i])).length / rows.length; cols = Array.from({ length: n }, (_, i) => 'Column ' + (i + 1));
      for (let i = 0; i < n; i++) if (map.date < 0 && share(i, x => date(x)) > .8) map.date = i;
      for (let i = 0; i < n; i++) if (map.amount < 0 && i !== map.date && share(i, x => number(x) != null) > .8) map.amount = i;
      let best = 0; for (let i = 0; i < n; i++) if (i !== map.date && i !== map.amount) { const l = rows.reduce((t, r) => t + (/[^\d\s.,-]/.test(r[i] || '') ? r[i].length : 0), 0); if (l > best) { best = l; map.desc = i; } }
    }
    // day/month order: only treat as US style when a date proves it
    const ds = rows.map(r => r[map.date] || ''); map.mdy = !ds.some(x => +(x.match(/^(\d{1,2})[-/.]/)?.[1] || 0) > 12) && ds.some(x => +(x.match(/^\d{1,2}[-/.](\d{1,2})[-/.]/)?.[1] || 0) > 12);
    const hc = cols[map.amount >= 0 ? map.amount : map.debit] || '', cur = /eur|€/i.test(hc) ? 'EUR' : /gbp|£/i.test(hc) ? 'GBP' : null;
    return { rows, cols, map, cur, ok: map.date >= 0 && (map.amount >= 0 || map.debit >= 0) };
  }
  function lines(f, map = f.map) {
    const out = []; let skipped = 0;
    for (const r of f.rows) {
      const d = date(r[map.date], map.mdy); let a = null;
      if (map.amount >= 0) { a = number(r[map.amount]); if (a != null && map.flip) a = -a; }
      else { const o = number(r[map.debit]), i = number(r[map.credit]); if (o || i) a = Math.abs(i || 0) - Math.abs(o || 0); }
      const cur = map.cur >= 0 ? String(r[map.cur] || '').toUpperCase() : '', st = map.state >= 0 ? low(r[map.state] || '') : '';
      if (!d || !a || (cur && cur !== 'GBP' && cur !== 'EUR') || /pending|reverted|declined|failed/.test(st)) { skipped++; continue; }
      out.push({ date: d, type: a > 0 ? 'in' : 'out', amount: Math.round(Math.abs(a) * 100) / 100, desc: String(r[map.desc] || '').replace(/\s+/g, ' ').trim().slice(0, 80), cur: cur || null });
    }
    return { lines: out, skipped };
  }
  // the same payee with different references or dates should land in one group
  const key = s => low(s).replace(/\b(card (payment|purchase)( to)?|contactless|direct debit( to)?|standing order( to)?|faster payment|bank transfer|payment (to|from)|transfer (to|from)|pos|visa|fpi|fpo|bgc|ddr?|so|ref\w*|on)\b/g, ' ').replace(/[^\p{L}&' ]+/gu, ' ').trim().split(/\s+/).filter(w => w.length > 1 || w === '&').slice(0, 3).join(' ') || low(s);
  const HINT = [[/\b(tfl|uber|bolt|trainline|railway|rail|lner|ryanair|easyjet|aegean|parking|ringgo|petrol|fuel|esso|eko|petrolina)\b/, 'travel'], [/\b(thomann|guitar|gear4music|pmt|andertons|bass|strings|reverb|musical)\b/, 'gear'], [/\b(ee|vodafone|o2|three|giffgaff|bt|virgin media|cyta|epic|primetel|royal mail|post office)\b/, 'office'], [/\b(adobe|apple|google|microsoft|zoom|spotify|facebk|meta|canva|dropbox|godaddy|digitalocean|wix|squarespace)\b/, 'other'], [/\b(rehearsal|studio|insurance)\b/, 'studio'], [/\b(accountant|accounting|solicitor)/, 'fees'], [/\b(bank charge|account fee|monthly fee|sumup|stripe fee|paypal fee)/, 'bank'], [/\binterest\b/, 'interest'], [/\bdividend/, 'dividend']];
  const hint = (s, type) => { const t = low(s), h = HINT.find(([re]) => re.test(t))?.[1]; return h && ((h === 'interest' || h === 'dividend') === (type === 'in')) ? h : null; };
  function decode(buf) { const u = new TextDecoder('utf-8').decode(buf); if (!u.includes('\ufffd')) return u; const b = new Uint8Array(buf); let g = 0, w = 0; for (const x of b) if (x >= 0xc1) g++; else if (x >= 0x80) w++; return new TextDecoder(g > 8 ? 'windows-1253' : 'windows-1252').decode(buf); }
  root.Bank = { norm: low, read, lines, key, hint, decode, date, number };
})(typeof window === 'undefined' ? module.exports : window);
