import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ComputedHolding } from '../context/WorkstationContext';
import { AssetClass, PnlHistoryPoint, RiskMandate } from '../types/workstation';

export interface PortfolioPdfReportInput {
  holdings: ComputedHolding[];
  totalNav: number;
  realizedPnl: number;
  unrealizedPnlTotal: number;
  taxLossHarvested: number;
  aggregateDriftScore: number;
  breachCount: number;
  driftThreshold: number;
  executionMode: 'SOR' | 'TWAP' | 'PAUSE';
  riskMandate: RiskMandate;
  pnlHistory: PnlHistoryPoint[];
  filterLabel?: string;
  reportTitle?: string;
  reportDateLabel?: string;
  filenameSuffix?: string;
}

const ASSET_CLASS_ORDER: AssetClass[] = [
  'Equity',
  'Crypto',
  'Treasury / Yield',
  'Commodity',
];

const CLASS_COLORS: Record<AssetClass, [number, number, number]> = {
  Equity: [76, 215, 246], // Cyan #4cd7f6
  Crypto: [78, 222, 163], // Emerald #4edea3
  'Treasury / Yield': [100, 116, 139], // Slate #64748b
  Commodity: [245, 158, 11], // Amber #f59e0b
};

function fmtUsd(val: number, showSign = false): string {
  const abs = Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (val < 0) return `-$${abs}`;
  if (showSign && val > 0) return `+$${abs}`;
  return `$${abs}`;
}

function fmtPct(val: number, showSign = false): string {
  const abs = Math.abs(val).toFixed(2);
  if (val < 0) return `-${abs}%`;
  if (showSign && val > 0) return `+${abs}%`;
  return `${abs}%`;
}

function getLastAutoTableY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallbackY;
}

export function generatePortfolioPdfReport(input: PortfolioPdfReportInput): string {
  const {
    holdings,
    totalNav,
    realizedPnl,
    unrealizedPnlTotal,
    taxLossHarvested,
    aggregateDriftScore,
    breachCount,
    driftThreshold,
    executionMode,
    riskMandate,
    pnlHistory,
    filterLabel,
    reportTitle,
    reportDateLabel,
    filenameSuffix,
  } = input;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const now = new Date();
  const dateIso = now.toISOString().slice(0, 10);
  const timeUtc = now.toISOString().slice(11, 16) + ' UTC';

  // ---------------------------------------------------------------------------
  // 1. HEADER BANNER
  // ---------------------------------------------------------------------------
  doc.setFillColor(12, 19, 34); // #0c1322
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFillColor(76, 215, 246); // #4cd7f6 accent bar
  doc.rect(0, 29, pageWidth, 1.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(76, 215, 246);
  doc.text('APEX QUANT // INSTITUTIONAL WORKSTATION', margin, 10);

  doc.setFontSize(15);
  doc.setTextColor(245, 248, 255);
  doc.text(
    reportTitle ?? 'Portfolio Performance & Asset Allocation Summary',
    margin,
    18.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(170, 182, 204);
  const subtitleParts = [
    `Mandate: ${riskMandate.classification}`,
    `Mode: ${executionMode}`,
    `Drift Band: +/-${driftThreshold.toFixed(1)}%`,
  ];
  if (filterLabel && filterLabel !== 'ALL') {
    subtitleParts.push(`View Filter: ${filterLabel}`);
  }
  doc.text(subtitleParts.join('  |  '), margin, 24.5);

  doc.setFontSize(8);
  doc.setTextColor(180, 194, 216);
  doc.text(
    reportDateLabel ? `Snapshot: ${reportDateLabel}` : `Generated: ${dateIso} ${timeUtc}`,
    pageWidth - margin,
    10,
    { align: 'right' }
  );
  doc.text(`Benchmark: ${riskMandate.benchmark}`, pageWidth - margin, 15.5, { align: 'right' });

  // ---------------------------------------------------------------------------
  // 2. EXECUTIVE PERFORMANCE KPI CARDS
  // ---------------------------------------------------------------------------
  let cursorY = 36;
  const totalCostBasis = holdings.reduce((acc, h) => acc + h.costBasis, 0);
  const portfolioRoiPct = totalCostBasis > 0 ? (unrealizedPnlTotal / totalCostBasis) * 100 : 0;

  const cardGap = 3.5;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardHeight = 20;

  const kpiCards = [
    {
      label: 'TOTAL PORTFOLIO NAV',
      value: fmtUsd(totalNav),
      sub: `${holdings.length} Active Sleeves`,
      valueColor: [15, 23, 42] as [number, number, number],
    },
    {
      label: 'UNREALIZED P&L',
      value: fmtUsd(unrealizedPnlTotal, true),
      sub: `ROI: ${fmtPct(portfolioRoiPct, true)} vs Cost`,
      valueColor:
        unrealizedPnlTotal >= 0
          ? ([16, 145, 95] as [number, number, number])
          : ([210, 58, 58] as [number, number, number]),
    },
    {
      label: 'REALIZED P&L (YTD)',
      value: fmtUsd(realizedPnl, true),
      sub: `Tax Harvest: ${fmtUsd(taxLossHarvested)}`,
      valueColor:
        realizedPnl >= 0
          ? ([16, 145, 95] as [number, number, number])
          : ([210, 58, 58] as [number, number, number]),
    },
    {
      label: 'AGGREGATE DRIFT',
      value: `${aggregateDriftScore.toFixed(2)}%`,
      sub: breachCount > 0 ? `${breachCount} Sleeve(s) Breached` : 'All Sleeves Optimal',
      valueColor:
        breachCount > 0
          ? ([210, 58, 58] as [number, number, number])
          : ([14, 116, 144] as [number, number, number]),
    },
  ];

  kpiCards.forEach((card, idx) => {
    const x = margin + idx * (cardWidth + cardGap);
    doc.setFillColor(246, 248, 252);
    doc.setDrawColor(218, 224, 235);
    doc.roundedRect(x, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 3, cursorY + 5);

    doc.setFontSize(10.8);
    doc.setTextColor(...card.valueColor);
    doc.text(card.value, x + 3, cursorY + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(card.sub, x + 3, cursorY + 16.8);
  });

  cursorY += cardHeight + 7;

  // ---------------------------------------------------------------------------
  // 3. ASSET ALLOCATION BY CLASS (VISUAL STACKED BAR + TABLE)
  // ---------------------------------------------------------------------------
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Asset Allocation Breakdown by Class', margin, cursorY);
  cursorY += 3.5;

  const classRows = ASSET_CLASS_ORDER.map((assetClass) => {
    const matching = holdings.filter((h) => h.assetClass === assetClass);
    const marketValue = matching.reduce((acc, h) => acc + h.marketValue, 0);
    const currentPct = totalNav > 0 ? (marketValue / totalNav) * 100 : 0;
    const targetPct = matching.reduce((acc, h) => acc + h.targetWeight, 0);
    const driftPct = currentPct - targetPct;
    const pnl = matching.reduce((acc, h) => acc + h.unrealizedPnl, 0);
    return {
      assetClass,
      count: matching.length,
      marketValue,
      currentPct,
      targetPct,
      driftPct,
      pnl,
    };
  }).filter((row) => row.count > 0);

  // Stacked Horizontal Allocation Bar
  const barHeight = 6;
  let barCursorX = margin;
  classRows.forEach((row) => {
    const segWidth = (row.currentPct / 100) * contentWidth;
    if (segWidth > 0.2) {
      doc.setFillColor(...CLASS_COLORS[row.assetClass]);
      doc.rect(barCursorX, cursorY, segWidth, barHeight, 'F');
      barCursorX += segWidth;
    }
  });
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, cursorY, contentWidth, barHeight, 'S');
  cursorY += barHeight + 4;

  // Legend row under stacked bar
  let legendX = margin;
  classRows.forEach((row) => {
    doc.setFillColor(...CLASS_COLORS[row.assetClass]);
    doc.rect(legendX, cursorY - 2.3, 2.6, 2.6, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    const legendLabel = `${row.assetClass}: ${row.currentPct.toFixed(1)}%`;
    doc.text(legendLabel, legendX + 4, cursorY);
    legendX += doc.getTextWidth(legendLabel) + 10;
  });
  cursorY += 3.5;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: [18, 27, 46],
      textColor: [241, 245, 249],
      fontSize: 7.8,
      fontStyle: 'bold',
      cellPadding: 2.2,
    },
    bodyStyles: {
      fontSize: 7.8,
      textColor: [30, 41, 59],
      cellPadding: 2.1,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    head: [
      [
        'Asset Class',
        'Sleeves',
        'Market Value',
        'Current %',
        'Target %',
        'Class Drift',
        'Unrealized P&L',
      ],
    ],
    body: classRows.map((row) => [
      row.assetClass,
      String(row.count),
      fmtUsd(row.marketValue),
      fmtPct(row.currentPct),
      fmtPct(row.targetPct),
      fmtPct(row.driftPct, true),
      fmtUsd(row.pnl, true),
    ]),
    didParseCell: (data) => {
      if (data.section === 'body') {
        const rowObj = classRows[data.row.index];
        if (!rowObj) return;
        if (data.column.index === 6) {
          data.cell.styles.textColor =
            rowObj.pnl >= 0 ? [16, 145, 95] : [210, 58, 58];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 5) {
          data.cell.styles.textColor =
            Math.abs(rowObj.driftPct) >= driftThreshold
              ? [210, 58, 58]
              : [71, 85, 105];
        }
      }
    },
  });

  cursorY = getLastAutoTableY(doc, cursorY + 28) + 6;

  // ---------------------------------------------------------------------------
  // 4. PERFORMANCE ATTRIBUTION & MANDATE SNAPSHOT
  // ---------------------------------------------------------------------------
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Performance Attribution & Mandate Summary', margin, cursorY);
  cursorY += 3;

  const sortedByPnl = [...holdings].sort((a, b) => b.unrealizedPnl - a.unrealizedPnl);
  const topWinners = sortedByPnl.slice(0, 3);
  const sessionStart = pnlHistory.length > 0 ? pnlHistory[0].total : unrealizedPnlTotal;
  const sessionEnd =
    pnlHistory.length > 0 ? pnlHistory[pnlHistory.length - 1].total : unrealizedPnlTotal;
  const sessionDelta = sessionEnd - sessionStart;

  const boxWidth = (contentWidth - 4) / 2;
  const boxHeight = 27;

  // Left Box: Top P&L Contributors
  doc.setFillColor(246, 248, 252);
  doc.setDrawColor(218, 224, 235);
  doc.roundedRect(margin, cursorY, boxWidth, boxHeight, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  doc.text('TOP UNREALIZED P&L CONTRIBUTORS', margin + 3.5, cursorY + 5.5);

  topWinners.forEach((item, idx) => {
    const rowY = cursorY + 11.2 + idx * 5.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(30, 41, 59);
    doc.text(`${idx + 1}. ${item.symbol}`, margin + 3.5, rowY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`(${item.currentWeight.toFixed(1)}% wt)`, margin + 22, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(item.unrealizedPnl >= 0 ? 16 : 210, item.unrealizedPnl >= 0 ? 145 : 58, item.unrealizedPnl >= 0 ? 95 : 58);
    doc.text(
      `${fmtUsd(item.unrealizedPnl, true)} (${fmtPct(item.unrealizedPnlPct, true)})`,
      margin + boxWidth - 3.5,
      rowY,
      { align: 'right' }
    );
  });

  // Right Box: Risk Mandate & Intraday Session
  const rightX = margin + boxWidth + 4;
  doc.setFillColor(246, 248, 252);
  doc.setDrawColor(218, 224, 235);
  doc.roundedRect(rightX, cursorY, boxWidth, boxHeight, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  doc.text('RISK MANDATE & SESSION TELEMETRY', rightX + 3.5, cursorY + 5.5);

  const mandateLines = [
    ['Alpha YTD / Max DD Limit:', `${riskMandate.alphaYtd}  /  ${riskMandate.maxDrawdownLimit}%`],
    [
      'Current DD / Cash Reserve:',
      `${riskMandate.currentDrawdown.toFixed(1)}%  /  ${riskMandate.currentCashReserve.toFixed(1)}% (Min ${riskMandate.mandatoryCashReserveTarget}%)`,
    ],
    [
      'Intraday P&L Change:',
      `${fmtUsd(sessionDelta, true)} (${pnlHistory.length} ticks)`,
    ],
  ];

  mandateLines.forEach(([label, val], idx) => {
    const rowY = cursorY + 11.2 + idx * 5.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, rightX + 3.5, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(val, rightX + boxWidth - 3.5, rowY, { align: 'right' });
  });

  cursorY += boxHeight + 7;

  // ---------------------------------------------------------------------------
  // 5. COMPLETE HOLDINGS & TARGET WEIGHT MATRIX
  // ---------------------------------------------------------------------------
  if (cursorY > pageHeight - 55) {
    doc.addPage();
    cursorY = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Complete Holdings & Weight Matrix', margin, cursorY);
  cursorY += 3;

  const sortedHoldings = [...holdings].sort((a, b) => b.marketValue - a.marketValue);
  const totalTargetPct = holdings.reduce((acc, h) => acc + h.targetWeight, 0);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: [18, 27, 46],
      textColor: [241, 245, 249],
      fontSize: 7.2,
      fontStyle: 'bold',
      cellPadding: 1.9,
    },
    bodyStyles: {
      fontSize: 7.2,
      textColor: [30, 41, 59],
      cellPadding: 1.8,
    },
    footStyles: {
      fillColor: [236, 242, 248],
      textColor: [15, 23, 42],
      fontSize: 7.4,
      fontStyle: 'bold',
      cellPadding: 2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 28 },
      1: { cellWidth: 20 },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'center' },
    },
    head: [
      [
        'Asset',
        'Class',
        'Mark Price',
        '24h %',
        'Market Value',
        'Curr %',
        'Target %',
        'Drift %',
        'Unrealized P&L',
        'Status',
      ],
    ],
    body: sortedHoldings.map((h) => [
      `${h.symbol}\n${h.exchange}`,
      h.assetClass === 'Treasury / Yield' ? 'Treasury' : h.assetClass,
      fmtUsd(h.price),
      fmtPct(h.change24h, true),
      fmtUsd(h.marketValue),
      `${h.currentWeight.toFixed(2)}%`,
      `${h.targetWeight.toFixed(1)}%`,
      fmtPct(h.driftPct, true),
      fmtUsd(h.unrealizedPnl, true),
      h.status,
    ]),
    foot: [
      [
        `Total (${sortedHoldings.length})`,
        '',
        '',
        '',
        fmtUsd(totalNav),
        '100.00%',
        `${totalTargetPct.toFixed(1)}%`,
        `${aggregateDriftScore.toFixed(2)}%`,
        fmtUsd(unrealizedPnlTotal, true),
        breachCount > 0 ? `${breachCount} BREACH` : 'OPTIMAL',
      ],
    ],
    didParseCell: (data) => {
      if (data.section === 'body') {
        const h = sortedHoldings[data.row.index];
        if (!h) return;
        if (data.column.index === 3) {
          data.cell.styles.textColor =
            h.change24h >= 0 ? [16, 145, 95] : [210, 58, 58];
        }
        if (data.column.index === 8) {
          data.cell.styles.textColor =
            h.unrealizedPnl >= 0 ? [16, 145, 95] : [210, 58, 58];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 9) {
          data.cell.styles.fontStyle = 'bold';
          if (h.status === 'BREACH') {
            data.cell.styles.textColor = [210, 58, 58];
          } else if (h.status === 'ACCUMULATE') {
            data.cell.styles.textColor = [16, 145, 95];
          } else if (h.status === 'TRIM') {
            data.cell.styles.textColor = [180, 83, 9];
          } else {
            data.cell.styles.textColor = [71, 85, 105];
          }
        }
      }
    },
  });

  // ---------------------------------------------------------------------------
  // 6. FOOTER ON ALL PAGES
  // ---------------------------------------------------------------------------
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(218, 224, 235);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CONFIDENTIAL — APEX QUANT INSTITUTIONAL PAPER SANDBOX  |  ${reportDateLabel ?? dateIso}`,
      margin,
      pageHeight - 7.5
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 7.5, {
      align: 'right',
    });
  }

  const filename = `apex-quant-portfolio-${filenameSuffix ?? `summary-${dateIso}`}.pdf`;
  doc.save(filename);
  return filename;
}
