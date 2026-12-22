const PDFDocument = require('pdfkit');

const fmt = (amount, currency = 'INR') => {
  try {
    return `${currency} ${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
};

const streamFinancialReportPdf = (res, { user, dateRange, summary, categoryBreakdown, transactions }) => {
  const doc = new PDFDocument({ margin: 45, size: 'A4', bufferPages: true });

  const fileDate = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="finora-report-${fileDate}.pdf"`);
  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 98).fill('#0B1026');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(22).text('FINORA', 45, 28);
  doc.fillColor('#A78BFA').font('Helvetica').fontSize(10).text('Smart Personal Finance Manager — Financial Report', 45, 56);

  const periodStr = `${new Date(dateRange.start).toLocaleDateString('en-US')}  to  ${new Date(dateRange.end).toLocaleDateString('en-US')}`;
  doc.fillColor('#CBD5E1').fontSize(9).text(`Account: ${user.name} (${user.email})`, 300, 32, { align: 'right', width: 250 });
  doc.text(`Period: ${periodStr}`, 300, 48, { align: 'right', width: 250 });
  doc.text(`Generated: ${new Date().toLocaleString('en-US')}`, 300, 64, { align: 'right', width: 250 });

  // Summary Cards
  const yStart = 122;
  const cardWidth = 120;
  const gap = 10;
  const cards = [
    { label: 'TOTAL INCOME', value: fmt(summary.income, user.currency), color: '#10B981' },
    { label: 'TOTAL EXPENSES', value: fmt(summary.expense, user.currency), color: '#F43F5E' },
    { label: 'NET SAVINGS', value: fmt(summary.savings, user.currency), color: '#7C3AED' },
    {
      label: 'SAVINGS RATE',
      value: `${summary.income > 0 ? ((summary.savings / summary.income) * 100).toFixed(1) : '0.0'}%`,
      color: '#3B82F6',
    },
  ];

  cards.forEach((c, idx) => {
    const x = 45 + idx * (cardWidth + gap);
    doc.roundedRect(x, yStart, cardWidth, 58, 8).fillAndStroke('#F8FAFC', '#E2E8F0');
    doc.rect(x, yStart, 4, 58).fill(c.color);
    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(7.5).text(c.label, x + 12, yStart + 14);
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5).text(c.value, x + 12, yStart + 30, { width: cardWidth - 18 });
  });

  // Category Breakdown
  let y = 204;
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(13).text('Top Expense Categories', 45, y);
  y += 22;

  if (categoryBreakdown.length === 0) {
    doc.fillColor('#64748B').font('Helvetica').fontSize(10).text('No expenses recorded in this date range.', 45, y);
    y += 24;
  } else {
    categoryBreakdown.slice(0, 8).forEach((cat) => {
      if (y > doc.page.height - 90) {
        doc.addPage();
        y = 45;
      }
      doc.fillColor('#1E293B').font('Helvetica').fontSize(9.5).text(`${cat.name} (${cat.count} tx)`, 45, y, { width: 220 });
      doc.fillColor('#475569').text(`${cat.percentage}%`, 270, y, { width: 55, align: 'right' });
      doc.fillColor('#0F172A').font('Helvetica-Bold').text(fmt(cat.total, user.currency), 340, y, { width: 120, align: 'right' });

      const barX = 472;
      const barW = 78;
      doc.roundedRect(barX, y + 3, barW, 6, 3).fill('#E2E8F0');
      doc.roundedRect(barX, y + 3, Math.max(4, (barW * Math.min(100, cat.percentage)) / 100), 6, 3).fill(cat.color || '#7C3AED');
      y += 18;
    });
    y += 12;
  }

  // Transactions Table
  if (y > doc.page.height - 130) {
    doc.addPage();
    y = 45;
  }

  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(13).text(`Transactions Ledger (${transactions.length})`, 45, y);
  y += 20;

  const drawTableHeader = (topY) => {
    doc.rect(45, topY, 505, 22).fill('#1E1B4B');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
    doc.text('DATE', 53, topY + 7, { width: 65 });
    doc.text('DESCRIPTION', 120, topY + 7, { width: 150 });
    doc.text('CATEGORY', 274, topY + 7, { width: 85 });
    doc.text('METHOD', 362, topY + 7, { width: 78 });
    doc.text('AMOUNT', 442, topY + 7, { width: 100, align: 'right' });
    return topY + 26;
  };

  y = drawTableHeader(y);

  transactions.slice(0, 200).forEach((tx, index) => {
    if (y > doc.page.height - 60) {
      doc.addPage();
      y = drawTableHeader(45);
    }

    if (index % 2 === 1) {
      doc.rect(45, y - 3, 505, 19).fill('#F8FAFC');
    }

    const dStr = new Date(tx.date).toISOString().slice(0, 10);
    doc.fillColor('#334155').font('Helvetica').fontSize(8.5);
    doc.text(dStr, 53, y, { width: 65 });
    doc.text(tx.description.slice(0, 32), 120, y, { width: 150 });
    doc.text(tx.category?.name || 'Uncategorized', 274, y, { width: 85 });
    doc.text(tx.paymentMethod, 362, y, { width: 78 });

    const sign = tx.type === 'income' ? '+' : '-';
    doc.fillColor(tx.type === 'income' ? '#059669' : '#E11D48').font('Helvetica-Bold');
    doc.text(`${sign}${fmt(tx.amount, user.currency)}`, 442, y, { width: 100, align: 'right' });
    y += 19;
  });

  if (transactions.length > 200) {
    doc.fillColor('#64748B').font('Helvetica-Oblique').fontSize(8.5).text(
      `Showing first 200 of ${transactions.length} transactions. Export CSV for the complete ledger.`,
      45,
      y + 8
    );
  }

  // Page numbers
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc.fillColor('#94A3B8').font('Helvetica').fontSize(8).text(
      `Finora Financial Report  •  Page ${i + 1} of ${range.count}`,
      45,
      doc.page.height - 28,
      { align: 'center', width: 505 }
    );
  }

  doc.end();
};

module.exports = { streamFinancialReportPdf };
