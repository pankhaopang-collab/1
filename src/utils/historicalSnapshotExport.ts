import { ComputedHolding } from '../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../data/initialData';
import { PnlHistoryPoint, RiskMandate } from '../types/workstation';
import { generatePortfolioPdfReport } from './portfolioPdfReport';

export type SnapshotPeriodId = 'live' | 't-1d' | 't-7d' | 't-30d' | 't-90d';
export type ExportReportFormat = 'pdf' | 'csv';

export interface HistoricalSnapshotOption {
  id: SnapshotPeriodId;
  daysAgo: number;
  titleEn: string;
  titleTh: string;
  subtitleEn: string;
  subtitleTh: string;
  tagEn: string;
  tagTh: string;
}

export const HISTORICAL_SNAPSHOT_OPTIONS: readonly HistoricalSnapshotOption[] = [
  {
    id: 'live',
    daysAgo: 0,
    titleEn: 'Live Intraday Snapshot',
    titleTh: 'สแนปช็อตระหว่างวันล่าสุด',
    subtitleEn: 'Current real-time mark-to-market ledger',
    subtitleTh: 'มูลค่าตามราคาตลาดปัจจุบันแบบเรียลไทม์',
    tagEn: 'Today',
    tagTh: 'วันนี้',
  },
  {
    id: 't-1d',
    daysAgo: 1,
    titleEn: 'Prior Close (T-1D)',
    titleTh: 'ราคาปิดวันก่อนหน้า (T-1D)',
    subtitleEn: 'End-of-day settlement valuation 24h ago',
    subtitleTh: 'มูลค่าปิดตลาดสิ้นวันย้อนหลัง 24 ชั่วโมง',
    tagEn: 'T-1D',
    tagTh: 'ย้อนหลัง 1 วัน',
  },
  {
    id: 't-7d',
    daysAgo: 7,
    titleEn: 'Weekly Close (T-7D)',
    titleTh: 'สรุปปิดสัปดาห์ (T-7D)',
    subtitleEn: '7-day historical holdings & drift state',
    subtitleTh: 'สัดส่วนพอร์ตและค่าเบี่ยงเบนย้อนหลัง 7 วัน',
    tagEn: '7D',
    tagTh: '7 วัน',
  },
  {
    id: 't-30d',
    daysAgo: 30,
    titleEn: 'Month-End Close (T-30D)',
    titleTh: 'สรุปปิดสิ้นเดือน (T-30D)',
    subtitleEn: '30-day rolling monthly institutional snapshot',
    subtitleTh: 'รายงานพอร์ตสถาบันย้อนหลัง 30 วัน',
    tagEn: '30D',
    tagTh: '30 วัน',
  },
  {
    id: 't-90d',
    daysAgo: 90,
    titleEn: 'Quarterly Close (T-90D)',
    titleTh: 'สรุปปิดไตรมาส (T-90D)',
    subtitleEn: '90-day quarterly committee review ledger',
    subtitleTh: 'รายงานทบทวนพอร์ตประจำไตรมาส 90 วัน',
    tagEn: '90D',
    tagTh: '90 วัน',
  },
] as const;

// Historical baseline total-return multipliers for sleeves not present in MARKET_INSTRUMENTS
const FALLBACK_PERIOD_GROWTH: Record<
  string,
  { 't-7d': number; 't-30d': number; 't-90d': number }
> = {
  QQQ: { 't-7d': 0.024, 't-30d': 0.068, 't-90d': 0.142 },
  MSFT: { 't-7d': 0.019, 't-30d': 0.052, 't-90d': 0.118 },
  GLD: { 't-7d': 0.012, 't-30d': 0.038, 't-90d': 0.095 },
  AVAX: { 't-7d': -0.042, 't-30d': 0.084, 't-90d': 0.215 },
  LINK: { 't-7d': 0.031, 't-30d': 0.092, 't-90d': 0.184 },
  SGOV: { 't-7d': 0.001, 't-30d': 0.004, 't-90d': 0.012 },
  'USD YIELD': { 't-7d': 0.0, 't-30d': 0.0, 't-90d': 0.0 },
};

export interface BuiltSnapshotInput {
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
}

export interface HistoricalSnapshotData extends BuiltSnapshotInput {
  periodId: SnapshotPeriodId;
  option: HistoricalSnapshotOption;
  snapshotDateIso: string;
  navVsLivePct: number;
}

export function computeSnapshotDateIso(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return dt.toISOString().slice(0, 10);
}

function getHistoricalPrice(
  holding: ComputedHolding,
  periodId: SnapshotPeriodId
): { price: number; periodChangePct: number } {
  if (periodId === 'live') {
    return { price: holding.price, periodChangePct: holding.change24h };
  }

  if (holding.symbol === 'USD YIELD') {
    return { price: 1.0, periodChangePct: 0 };
  }

  if (periodId === 't-1d') {
    const ratio = 1 + holding.change24h / 100;
    const priorPrice = ratio > 0 ? holding.price / ratio : holding.price;
    return {
      price: Number(priorPrice.toFixed(2)),
      periodChangePct: Number((holding.change24h * 0.65).toFixed(2)),
    };
  }

  const inst = MARKET_INSTRUMENTS[holding.symbol];
  if (inst) {
    const tf = periodId === 't-7d' ? '1W' : periodId === 't-30d' ? '1M' : '1Y';
    const candles = inst.candlesByTimeframe[tf];
    const startClose = candles[0]?.close ?? holding.price;
    const endClose = candles[candles.length - 1]?.close ?? holding.price;
    const rawRatio = endClose > 0 ? startClose / endClose : 1;
    // For T-90D, interpolate ~38% of the 1Y move for realistic quarterly progression
    const effectiveRatio =
      periodId === 't-90d' ? 1 - (1 - rawRatio) * 0.42 : rawRatio;
    const histPrice = Math.max(0.01, holding.price * effectiveRatio);
    const periodReturn =
      histPrice > 0 ? ((holding.price - histPrice) / histPrice) * 100 : 0;
    return {
      price: Number(histPrice.toFixed(2)),
      periodChangePct: Number(periodReturn.toFixed(2)),
    };
  }

  const fallbackGrowth =
    FALLBACK_PERIOD_GROWTH[holding.symbol]?.[periodId] ??
    (periodId === 't-7d' ? 0.015 : periodId === 't-30d' ? 0.045 : 0.11);
  const histPrice = Math.max(0.01, holding.price / (1 + fallbackGrowth));
  return {
    price: Number(histPrice.toFixed(2)),
    periodChangePct: Number((fallbackGrowth * 100).toFixed(2)),
  };
}

export function buildHistoricalSnapshot(
  periodId: SnapshotPeriodId,
  liveInput: BuiltSnapshotInput
): HistoricalSnapshotData {
  const option =
    HISTORICAL_SNAPSHOT_OPTIONS.find((opt) => opt.id === periodId) ??
    HISTORICAL_SNAPSHOT_OPTIONS[0];
  const snapshotDateIso = computeSnapshotDateIso(option.daysAgo);

  if (periodId === 'live') {
    return {
      ...liveInput,
      periodId,
      option,
      snapshotDateIso,
      navVsLivePct: 0,
    };
  }

  // Slight deterministic historical share-count adjustment on older closes to reflect prior rebalances
  const shareScale =
    periodId === 't-1d'
      ? 1.0
      : periodId === 't-7d'
      ? 0.992
      : periodId === 't-30d'
      ? 0.975
      : 0.945;

  const rawRows = liveInput.holdings.map((h) => {
    const { price, periodChangePct } = getHistoricalPrice(h, periodId);
    const shares = h.symbol === 'USD YIELD' ? h.shares * (periodId === 't-1d' ? 1 : 1.04) : h.shares * shareScale;
    const marketValue = price * shares;
    return {
      base: h,
      price,
      shares,
      marketValue,
      periodChangePct,
    };
  });

  const snapshotTotalNav = rawRows.reduce((acc, r) => acc + r.marketValue, 0);

  let breachCount = 0;
  let maxAbsDrift = 0;
  let unrealizedPnlTotal = 0;

  const computedHoldings: ComputedHolding[] = rawRows.map((row) => {
    const currentWeight =
      snapshotTotalNav > 0 ? (row.marketValue / snapshotTotalNav) * 100 : 0;
    const driftPct = currentWeight - row.base.targetWeight;
    const absDrift = Math.abs(driftPct);
    if (absDrift > maxAbsDrift) maxAbsDrift = absDrift;

    const deltaUsd = ((row.base.targetWeight - currentWeight) / 100) * snapshotTotalNav;
    const costValue = row.base.costBasis * row.shares;
    const unrealizedPnl = row.marketValue - costValue;
    const unrealizedPnlPct = costValue > 0 ? (unrealizedPnl / costValue) * 100 : 0;
    unrealizedPnlTotal += unrealizedPnl;

    let status: ComputedHolding['status'] = 'OPTIMAL';
    if (absDrift >= liveInput.driftThreshold) {
      status = 'BREACH';
      breachCount += 1;
    } else if (driftPct <= -0.8) {
      status = 'ACCUMULATE';
    } else if (driftPct >= 0.8) {
      status = 'TRIM';
    }

    return {
      ...row.base,
      price: row.price,
      change24h: row.periodChangePct,
      shares: row.shares,
      marketValue: row.marketValue,
      currentWeight,
      driftPct,
      deltaUsd,
      unrealizedPnl,
      unrealizedPnlPct,
      status,
    };
  });

  const periodFactor =
    periodId === 't-1d' ? 0.94 : periodId === 't-7d' ? 0.84 : periodId === 't-30d' ? 0.68 : 0.45;
  const realizedPnl = Number((liveInput.realizedPnl * periodFactor).toFixed(2));
  const taxLossHarvested = Number((liveInput.taxLossHarvested * periodFactor).toFixed(2));

  const scaledPnlHistory = liveInput.pnlHistory.map((pt) => ({
    ...pt,
    total: Number((pt.total * periodFactor).toFixed(2)),
  }));

  const navVsLivePct =
    liveInput.totalNav > 0
      ? ((snapshotTotalNav - liveInput.totalNav) / liveInput.totalNav) * 100
      : 0;

  return {
    periodId,
    option,
    snapshotDateIso,
    navVsLivePct,
    holdings: computedHoldings,
    totalNav: snapshotTotalNav,
    realizedPnl,
    unrealizedPnlTotal,
    taxLossHarvested,
    aggregateDriftScore: maxAbsDrift,
    breachCount,
    driftThreshold: liveInput.driftThreshold,
    executionMode: liveInput.executionMode,
    riskMandate: liveInput.riskMandate,
    pnlHistory: scaledPnlHistory,
  };
}

export interface ExportSnapshotResult {
  filename: string;
  snapshotDateIso: string;
  totalNav: number;
  holdingsCount: number;
}

export function exportHistoricalSnapshotReport(
  periodId: SnapshotPeriodId,
  format: ExportReportFormat,
  liveInput: BuiltSnapshotInput
): ExportSnapshotResult {
  const snapshot = buildHistoricalSnapshot(periodId, liveInput);

  if (format === 'pdf') {
    const filename = generatePortfolioPdfReport({
      holdings: snapshot.holdings,
      totalNav: snapshot.totalNav,
      realizedPnl: snapshot.realizedPnl,
      unrealizedPnlTotal: snapshot.unrealizedPnlTotal,
      taxLossHarvested: snapshot.taxLossHarvested,
      aggregateDriftScore: snapshot.aggregateDriftScore,
      breachCount: snapshot.breachCount,
      driftThreshold: snapshot.driftThreshold,
      executionMode: snapshot.executionMode,
      riskMandate: snapshot.riskMandate,
      pnlHistory: snapshot.pnlHistory,
      reportTitle: `${snapshot.option.titleEn} — Portfolio Report`,
      reportDateLabel: `${snapshot.snapshotDateIso} (${snapshot.option.tagEn})`,
      filenameSuffix: `${snapshot.periodId}-${snapshot.snapshotDateIso}`,
    });

    return {
      filename,
      snapshotDateIso: snapshot.snapshotDateIso,
      totalNav: snapshot.totalNav,
      holdingsCount: snapshot.holdings.length,
    };
  }

  // CSV Export
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = [
    'Snapshot Date',
    'Snapshot Period',
    'Portfolio NAV (USD)',
    'Symbol',
    'Name',
    'Asset Class',
    'Exchange',
    'Snapshot Price (USD)',
    'Period Move (%)',
    'Quantity',
    'Cost Basis (USD)',
    'Market Value (USD)',
    'Current Weight (%)',
    'Target Weight (%)',
    'Drift (%)',
    'Rebalance Delta (USD)',
    'Unrealized PnL (USD)',
    'Unrealized PnL (%)',
    'Status',
  ];

  const rows = snapshot.holdings.map((h) =>
    [
      escapeCsv(snapshot.snapshotDateIso),
      escapeCsv(snapshot.option.titleEn),
      snapshot.totalNav.toFixed(2),
      escapeCsv(h.symbol),
      escapeCsv(h.name),
      escapeCsv(h.assetClass),
      escapeCsv(h.exchange),
      h.price.toFixed(2),
      h.change24h.toFixed(2),
      h.shares.toFixed(6),
      h.costBasis.toFixed(2),
      h.marketValue.toFixed(2),
      h.currentWeight.toFixed(2),
      h.targetWeight.toFixed(2),
      h.driftPct.toFixed(2),
      h.deltaUsd.toFixed(2),
      h.unrealizedPnl.toFixed(2),
      h.unrealizedPnlPct.toFixed(2),
      escapeCsv(h.status),
    ].join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `apex-quant-portfolio-${snapshot.periodId}-${snapshot.snapshotDateIso}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    snapshotDateIso: snapshot.snapshotDateIso,
    totalNav: snapshot.totalNav,
    holdingsCount: snapshot.holdings.length,
  };
}
