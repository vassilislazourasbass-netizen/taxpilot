/* Builds the accountant PDF from plain blocks. The PDF tools load only when a report is asked for. */
(function () {
  let ready;
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });
  const load = () => ready ||= (async () => { await add('lib/jspdf.umd.min.js'); await add('lib/jspdf.plugin.autotable.min.js'); await add('lib/font.js'); })().catch(e => { ready = null; throw e; });
  async function build({ title, sub, blocks }) {
    await load();
    const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), M = 16, W = 210 - M * 2;
    for (const [k, s] of [['normal', 'normal'], ['bold', 'bold']]) { d.addFileToVFS('N' + k + '.ttf', window.TPFont[k]); d.addFont('N' + k + '.ttf', 'Noto', s); }
    const font = (s, z, c = [23, 32, 51]) => { d.setFont('Noto', s); d.setFontSize(z); d.setTextColor(...c); };
    let y = 22;
    const room = h => { if (y + h > 280) { d.addPage(); y = 18; } };
    font('bold', 22); d.text(title, M, y); y += 7; font('normal', 10.5, [90, 100, 121]);
    for (const l of d.splitTextToSize(sub, W)) { d.text(l, M, y); y += 5; } y += 4;
    for (const b of blocks) {
      if (b.h1) { room(40); y += 4; font('bold', 15, [29, 79, 184]); d.text(b.h1, M, y); y += 7; }
      else if (b.h2) { room(26); y += 2; font('bold', 11.5); d.text(b.h2, M, y); y += b.note ? 4.5 : 2.5; if (b.note) { font('normal', 9, [90, 100, 121]); for (const l of d.splitTextToSize(b.note, W)) { d.text(l, M, y); y += 4; } y -= 1.5; } }
      else if (b.rows) {
        const n = b.rows[0]?.length || 2;
        d.autoTable({ startY: y, margin: { left: M, right: M, bottom: 18, top: 18 }, head: b.head ? [b.head] : undefined, body: b.rows, theme: 'plain', rowPageBreak: 'avoid',
          styles: { font: 'Noto', fontSize: b.small ? 8.5 : 10, cellPadding: { top: 1.3, bottom: 1.3, left: 1.5, right: 1.5 }, textColor: [23, 32, 51], lineColor: [224, 230, 240], lineWidth: { bottom: .2 }, overflow: 'linebreak' },
          headStyles: { font: 'Noto', fontStyle: 'bold', fillColor: [238, 243, 251], textColor: [23, 32, 51] },
          columnStyles: Object.fromEntries((b.right || [n - 1]).map(i => [i, { halign: 'right', cellWidth: b.w?.[i] || 'auto' }]).concat(Object.entries(b.w || {}).filter(([i]) => !(b.right || [n - 1]).includes(+i)).map(([i, w]) => [i, { cellWidth: w }]))),
          didParseCell: c => { if (c.section === 'head' && (b.right || [n - 1]).includes(c.column.index)) c.cell.styles.halign = 'right'; if (c.section === 'body' && (b.strong || []).includes(c.row.index)) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.fillColor = [238, 243, 251]; } } });
        y = d.lastAutoTable.finalY + 6;
      } else if (b.list) { y += 3; font('normal', 9.5); for (const t of b.list) { const ls = d.splitTextToSize(t, W - 5); room(ls.length * 4.4 + 2); d.text('•', M, y); for (const l of ls) { d.text(l, M + 5, y); y += 4.4; } y += 1.2; } y += 3; }
    }
    const pages = d.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { d.setPage(i); font('normal', 8.5, [90, 100, 121]); d.text('TaxPilot', M, 290); d.text('Page ' + i + ' of ' + pages, 210 - M, 290, { align: 'right' }); }
    return d.output('blob');
  }
  window.Report = { build };
})();
