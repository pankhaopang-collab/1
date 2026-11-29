import React, { useState } from 'react';
import {
  Lock,
  TrendingUp,
  Activity,
  Droplets,
  AlertTriangle,
  ArrowLeftRight,
  PieChart,
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
  CheckCircle2,
  FlaskConical,
  Zap,
  Hourglass,
  FileText,
  Receipt,
  Download,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';
import { CandlestickChart } from '../Charts/CandlestickChart';
import { MarketSentimentWidget } from '../Dashboard/MarketSentimentWidget';
import { VolatilityMetricCard } from '../Dashboard/VolatilityMetricCard';
import { GlobalNewsTicker } from '../Dashboard/GlobalNewsTicker';
import { AssetCorrelationModule } from '../Dashboard/AssetCorrelationModule';
import { PortfolioSnapshotWidget } from '../Dashboard/PortfolioSnapshotWidget';

const DONUT_COLORS = [
  'text-primary',
  'text-secondary',
  'text-on-surface-variant',
  'text-primary-container',
  'text-tertiary',
  'text-secondary-fixed',
];

export const DashboardView: React.FC = () => {
  const {
    holdings,
    totalNav,
    realizedPnl,
    unrealizedPnlTotal,
    taxLossHarvested,
    driftThreshold,
    aggregateDriftScore,
    breachCount,
    rebalanceLegs,
    totalTurnoverUsd,
    isExecutingRebalance,
    executeRebalance,
    simulateMarketDrift,
    executionMode,
    setExecutionMode,
    auditLogs,
    setActiveRoute,
    openAuditModal,
    exportAuditCsv,
    pushToast,
    t,
  } = useWorkstation();

  const [selectedSymbol, setSelectedSymbol] = useState<'NVDA' | 'ETH'>('NVDA');
  const [timeframe, setTimeframe] = useState<'1D' | '1W' | '1M' | '1Y' | 'ALL'>('1W');

  const instrument = MARKET_INSTRUMENTS[selectedSymbol];
  const candles = instrument.candlesByTimeframe[timeframe];

  // Top 6 core holdings for dashboard widget
  const coreHoldings = holdings.slice(0, 6);
  const breachedHolding = holdings.find((h) => h.status === 'BREACH');
  const circumference = 2 * Math.PI * 38; // ~238.76

  let cumulativeOffset = 0;
  const donutSegments = coreHoldings.map((h, idx) => {
    const segLen = (h.currentWeight / 100) * circumference;
    const segment = {
      id: h.id,
      symbol: h.symbol,
      dasharray: `${segLen.toFixed(1)} ${circumference.toFixed(1)}`,
      dashoffset: (-cumulativeOffset).toFixed(1),
      colorClass: DONUT_COLORS[idx % DONUT_COLORS.length],
    };
    cumulativeOffset += segLen;
    return segment;
  });

  const latestAudit = auditLogs[0];

  return (
    <div className="w-full px-4 lg:px-6 py-4">
      <div className="flex flex-col w-full gap-4">
        {/* TOP KPI EXECUTIVE COCKPIT */}
        <section className="w-full bg-surface-container-low/95 backdrop-blur-md rounded-xl p-4 shadow-xl relative overflow-hidden border border-outline-variant/15">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 -bottom-10 w-96 h-32 rounded-full bg-secondary/5 blur-3xl pointer-events-none" />

          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative z-10">
            {/* Primary Valuation Pod */}
            <div className="flex items-center gap-5 shrink-0">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-outline">
                    {t.dashboard.totalNav}
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-container-high text-primary flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    {t.dashboard.paperSandbox}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-display text-[34px] sm:text-[40px] leading-tight font-bold tracking-tight text-on-surface tabular-nums font-mono">
                    $
                    {totalNav.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-[12px] font-medium text-on-surface-variant">USD</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[11px] font-semibold text-secondary flex items-center gap-0.5 tabular-nums">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +18.4%
                  </span>
                  <span className="text-[12px] text-on-surface-variant tabular-nums">
                    (+$19,520.00 {t.dashboard.allTime})
                  </span>
                </div>
              </div>

              <div className="h-12 w-px bg-surface-container-highest hidden sm:block" />

              {/* Realized / Unrealized Quick Metric */}
              <div className="hidden md:grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-outline uppercase tracking-wider">
                    {t.dashboard.realizedPnl}
                  </span>
                  <span className="text-[14px] font-semibold text-secondary tabular-nums font-mono mt-0.5">
                    +$
                    {realizedPnl.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-[10px] text-on-surface-variant">FY 2025</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-outline uppercase tracking-wider">
                    {t.dashboard.unrealizedPnl}
                  </span>
                  <span className="text-[14px] font-semibold text-secondary tabular-nums font-mono mt-0.5">
                    +$
                    {unrealizedPnlTotal.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-[10px] text-on-surface-variant">
                    {t.dashboard.markToMarket}
                  </span>
                </div>
              </div>
            </div>

            {/* Risk Factor Multi-Indicator Cluster */}
            <div className="flex flex-wrap items-center gap-2 bg-surface-container-lowest/80 p-2 rounded-lg">
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-surface-container-low rounded">
                <div className="w-2 h-2 rounded-full bg-secondary" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-outline uppercase">
                    24h Volatility
                  </span>
                  <span className="text-[12px] font-semibold text-on-surface tabular-nums font-mono">
                    1.8%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-surface-container-low rounded">
                <Activity className="w-4 h-4 text-primary" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-outline uppercase">
                    Sharpe (1Y)
                  </span>
                  <span className="text-[12px] font-semibold text-primary tabular-nums font-mono">
                    1.92
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-surface-container-low rounded">
                <Droplets className="w-4 h-4 text-tertiary" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-outline uppercase">
                    Max Drawdown
                  </span>
                  <span className="text-[12px] font-semibold text-tertiary tabular-nums font-mono">
                    -8.4%
                  </span>
                </div>
              </div>

              {/* Drift Breach Alert Capsule */}
              {breachCount > 0 ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-tertiary-container/20 text-tertiary">
                  <AlertTriangle className="w-4 h-4 text-tertiary shrink-0" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-tertiary">
                        Tolerance ±{driftThreshold.toFixed(1)}%
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    </div>
                    <span className="text-[10px] text-on-surface">
                      {breachCount} Breach ({breachedHolding?.symbol ?? 'NVDA'} Overweight)
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-on-secondary-fixed-variant/30 text-secondary">
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary">
                      Tolerance ±{driftThreshold.toFixed(1)}%
                    </span>
                    <span className="text-[10px] text-on-surface">Equilibrium Verified</span>
                  </div>
                </div>
              )}

              {rebalanceLegs.length > 0 ? (
                <button
                  type="button"
                  disabled={isExecutingRebalance}
                  onClick={() => executeRebalance('SOR')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded bg-primary-container hover:bg-primary text-on-primary text-[12px] font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {isExecutingRebalance ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowLeftRight className="w-4 h-4" />
                  )}
                  <span>
                    {isExecutingRebalance ? 'Settling...' : t.dashboard.executeAutoRebalance}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={simulateMarketDrift}
                  className="flex items-center gap-1.5 px-3 py-2 rounded bg-surface-container-high hover:bg-surface-bright text-primary text-[12px] font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t.dashboard.simulateVolatility}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* PORTFOLIO SNAPSHOT GRID WIDGET */}
        <PortfolioSnapshotWidget />

        {/* 3-COLUMN MASTER WORKSTATION GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full items-start">
          {/* COLUMN 1: ASSET ALLOCATION & DRIFT ENGINE */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col gap-3 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <PieChart className="w-5 h-5 text-primary" />
                  <span className="font-display text-[17px] font-semibold text-on-surface">
                    Target vs Current
                  </span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant uppercase font-semibold">
                  Weight Matrix
                </span>
              </div>

              {/* Donut & Deviation Summary Sub-Pod */}
              <div className="flex items-center justify-between p-2.5 bg-surface-container-lowest rounded-lg">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      className="text-surface-container-highest"
                      cx="50"
                      cy="50"
                      fill="transparent"
                      r="38"
                      stroke="currentColor"
                      strokeWidth="12"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.id}
                        className={seg.colorClass}
                        cx="50"
                        cy="50"
                        fill="transparent"
                        r="38"
                        stroke="currentColor"
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                        strokeWidth="12"
                      />
                    ))}
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-[10px] text-outline">Drift</span>
                    <span
                      className={`text-[14px] font-bold font-mono tabular-nums ${
                        breachCount > 0 ? 'text-tertiary' : 'text-secondary'
                      }`}
                    >
                      {aggregateDriftScore.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1 pl-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        breachCount > 0 ? 'bg-tertiary' : 'bg-secondary'
                      }`}
                    />
                    <span
                      className={`text-[11px] font-semibold ${
                        breachCount > 0 ? 'text-tertiary' : 'text-secondary'
                      }`}
                    >
                      {breachCount > 0
                        ? 'Risk Alert Threshold Exceeded'
                        : 'Portfolio Equilibrium Active'}
                    </span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant leading-snug">
                    {breachCount > 0
                      ? 'Rebalance trigger armed. NVDA capital gain should be routed into ETH and T-Bill yield pool.'
                      : 'All core sleeves sit inside target tolerance bands. Automated yield sweep monitoring active.'}
                  </p>
                  <span className="text-[10px] text-outline uppercase pt-0.5">
                    Model: Institutional Kinetic V4
                  </span>
                </div>
              </div>

              {/* Linear Drift Allocation List */}
              <div className="flex flex-col gap-2">
                {coreHoldings.map((item) => {
                  const targetUsd = (item.targetWeight / 100) * totalNav;
                  const driftSign = item.driftPct >= 0 ? '+' : '';
                  let tagText = `OPTIMAL (${driftSign}${item.driftPct.toFixed(1)}%)`;
                  let tagClass = 'bg-surface-container-highest text-secondary font-medium';
                  let barClass = 'bg-primary';

                  if (item.status === 'BREACH') {
                    tagText = `DRIFT +${item.driftPct.toFixed(1)}% (Sell)`;
                    tagClass = 'bg-tertiary/20 text-tertiary font-bold';
                    barClass = 'bg-tertiary';
                  } else if (item.status === 'ACCUMULATE') {
                    tagText =
                      item.symbol === 'USD YIELD'
                        ? `DEPOSIT (+$${Math.abs(item.deltaUsd).toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })})`
                        : `DEFICIT ${item.driftPct.toFixed(1)}% (Buy)`;
                    tagClass =
                      item.symbol === 'USD YIELD'
                        ? 'bg-surface-container-highest text-primary font-medium'
                        : 'bg-secondary/20 text-secondary font-bold';
                    barClass = item.symbol === 'USD YIELD' ? 'bg-primary-container' : 'bg-secondary';
                  } else if (item.status === 'TRIM') {
                    tagText = `TRIM (+${item.driftPct.toFixed(1)}%)`;
                    tagClass = 'bg-surface-container-highest text-tertiary font-medium';
                    barClass = 'bg-tertiary/80';
                  } else if (item.symbol === 'SPY') {
                    tagText = `IN RANGE (${driftSign}${item.driftPct.toFixed(1)}%)`;
                    tagClass = 'bg-surface-container-highest text-on-surface-variant font-medium';
                    barClass = 'bg-on-surface-variant';
                  }

                  return (
                    <div
                      key={item.id}
                      onClick={() => setActiveRoute('rebalance-hub')}
                      className="p-2.5 bg-surface-container rounded-lg flex flex-col gap-1 hover:bg-surface-container-high transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[12px] font-semibold text-on-surface shrink-0">
                            {item.symbol}
                          </span>
                          <span
                            className={`text-[10.5px] truncate ${
                              item.symbol === 'USD YIELD'
                                ? 'text-secondary font-semibold'
                                : 'text-on-surface-variant'
                            }`}
                          >
                            {item.name}
                          </span>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${tagClass}`}>
                          {tagText}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11.5px] tabular-nums font-mono">
                        <span className="text-on-surface-variant">
                          Target: {item.targetWeight.toFixed(1)}% ($
                          {targetUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })})
                        </span>
                        <span
                          className={`font-semibold ${
                            item.status === 'BREACH' ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          Current: {item.currentWeight.toFixed(1)}% ($
                          {item.marketValue.toLocaleString('en-US', { maximumFractionDigits: 0 })})
                        </span>
                      </div>

                      <div className="w-full bg-surface-container-lowest h-2 rounded-full overflow-hidden relative">
                        <div
                          className="bg-surface-bright h-full absolute"
                          style={{ width: `${Math.min(100, item.targetWeight)}%` }}
                        />
                        <div
                          className={`${barClass} h-full relative transition-all duration-300`}
                          style={{ width: `${Math.min(100, item.currentWeight)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Utility Footer Links */}
              <div className="flex items-center justify-between pt-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => setActiveRoute('portfolio-holdings')}
                  className="text-primary hover:text-primary-fixed transition-colors flex items-center gap-1 font-medium cursor-pointer"
                >
                  <span>View All {holdings.length} Holdings</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('rebalance-hub')}
                  className="text-outline hover:text-on-surface transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Configure Engine</span>
                </button>
              </div>
            </div>

            {/* Institutional Custody Card */}
            <button
              type="button"
              onClick={() => setActiveRoute('api-settings')}
              className="bg-surface-container-low hover:bg-surface-container rounded-xl p-4 shadow-md flex items-center justify-between border border-outline-variant/15 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-semibold text-on-surface">
                    Fireblocks MPC Custody
                  </span>
                  <span className="text-[11.5px] text-outline">
                    Multi-sig Quorum: 3 of 5 Approved
                  </span>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
            </button>

            {/* Annualized Volatility Comparison Card */}
            <VolatilityMetricCard />
          </div>

          {/* COLUMN 2: LIVE MARKET CHART & TECH ANALYSIS */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col gap-3 border border-outline-variant/15">
              {/* Header & Asset Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex bg-surface-container-lowest p-1 rounded-lg">
                    {(['NVDA', 'ETH'] as const).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setSelectedSymbol(sym)}
                        className={`px-2.5 py-1 rounded text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                          selectedSymbol === sym
                            ? 'bg-surface-container-high text-primary font-semibold shadow-sm'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {MARKET_INSTRUMENTS[sym].label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-[18px] font-bold text-on-surface tabular-nums font-mono">
                        $
                        {instrument.price.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <span className="text-[10.5px] text-secondary font-semibold tabular-nums font-mono">
                        +{instrument.change24h.toFixed(2)}%
                      </span>
                    </div>
                    <span className="text-[10.5px] text-outline tabular-nums">
                      Vol: {instrument.volume24h} · H: {instrument.high24h} L: {instrument.low24h}
                    </span>
                  </div>
                </div>

                {/* Timeframe Selector */}
                <div className="flex items-center bg-surface-container-lowest px-1 py-0.5 rounded-lg text-[10.5px] self-start sm:self-center">
                  {(['1D', '1W', '1M', '1Y', 'ALL'] as const).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                        timeframe === tf
                          ? 'bg-surface-container-high text-primary font-semibold'
                          : 'text-on-surface hover:text-primary'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Technical Indicator Telemetry Ticker */}
              <div className="flex flex-wrap items-center gap-3 bg-surface-container-lowest px-3 py-1.5 rounded-lg text-[10.5px]">
                <div className="flex items-center gap-1">
                  <span className="text-outline uppercase">RSI(14):</span>
                  <span className="text-tertiary font-semibold tabular-nums font-mono">
                    {instrument.rsi14.toFixed(2)}{' '}
                    {instrument.rsi14 > 70 ? '(Overbought)' : '(Neutral)'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-outline uppercase">MACD(12,26):</span>
                  <span className="text-secondary font-semibold tabular-nums font-mono">
                    {instrument.macd}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-outline uppercase">EMA(20):</span>
                  <span className="text-on-surface tabular-nums font-mono">
                    ${instrument.ema20.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-outline uppercase">EMA(200):</span>
                  <span className="text-on-surface tabular-nums font-mono">
                    ${instrument.ema200.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Candlestick Chart */}
              <CandlestickChart
                candles={candles}
                currentPrice={instrument.price}
                trimZoneLow={instrument.trimZoneLow}
                trimZoneHigh={instrument.trimZoneHigh}
              />

              {/* Sentiment & Order Book Depth Gauge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-surface-container-lowest p-2.5 rounded-lg flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-outline uppercase font-semibold">
                      Order Book Imbalance
                    </span>
                    <span className="text-secondary font-semibold tabular-nums">
                      {instrument.bidPct}% Bids / {100 - instrument.bidPct}% Asks
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden flex">
                    <div
                      className="bg-secondary h-full transition-all"
                      style={{ width: `${instrument.bidPct}%` }}
                    />
                    <div
                      className="bg-tertiary h-full transition-all"
                      style={{ width: `${100 - instrument.bidPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10.5px] text-on-surface-variant tabular-nums font-mono">
                    <span>Depth: {instrument.depthUsd}</span>
                    <span>Spread: {instrument.spread}</span>
                  </div>
                </div>

                <div className="bg-surface-container-lowest p-2.5 rounded-lg flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-outline uppercase font-semibold">Execution Routing</span>
                    <span className="text-primary font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      Flashbots MEV-Protect
                    </span>
                  </div>
                  <span className="text-[12px] text-on-surface">
                    Zero Sandwich / Private Mempool
                  </span>
                  <span className="text-[10.5px] text-on-surface-variant font-mono">
                    Latency CME FIX: 12ms
                  </span>
                </div>
              </div>
            </div>

            {/* AI Market Sentiment Widget */}
            <MarketSentimentWidget />

            {/* Stress Test & Scenario Analysis Card */}
            <div
              onClick={() => setActiveRoute('stress-test-quant')}
              className="bg-surface-container-low hover:bg-surface-container rounded-xl p-4 shadow-md flex flex-col gap-2 border border-outline-variant/15 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4 text-primary" />
                  <span className="text-[14px] font-semibold text-on-surface">
                    Quant Stress Simulation
                  </span>
                </div>
                <span className="text-[10.5px] px-2 py-0.5 rounded bg-surface-container-highest text-secondary font-semibold">
                  Institutional Resilient
                </span>
              </div>
              <p className="text-[12px] text-on-surface-variant leading-relaxed">
                Historical backtest against the{' '}
                <strong className="text-on-surface font-semibold">
                  2020 Liquidity Flash Crash
                </strong>
                : Portfolio projected max drawdown stands at{' '}
                <span className="text-secondary font-semibold font-mono">-12.4%</span> versus
                benchmark market drop of{' '}
                <span className="text-tertiary font-semibold font-mono">-34.8%</span> due to active
                treasury yield buffers.
              </p>
            </div>
          </div>

          {/* COLUMN 3: ONE-CLICK EXECUTION TERMINAL */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-4 shadow-xl flex flex-col gap-3 relative overflow-hidden border border-outline-variant/15">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary" />

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-5 h-5 text-primary" />
                  <span className="font-display text-[17px] font-bold text-on-surface">
                    Instant Rebalance
                  </span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary uppercase font-bold tracking-wider">
                  {executionMode === 'TWAP' ? 'TWAP 4R' : 'Smart SOR'}
                </span>
              </div>

              <div className="flex flex-col bg-surface-container-lowest p-2.5 rounded-lg gap-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-outline uppercase">Total Turnover Volume</span>
                  <span className="text-primary font-bold tabular-nums font-mono text-[12.5px]">
                    $
                    {totalTurnoverUsd.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    USD
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-outline uppercase">Est. Settlement Speed</span>
                  <span className="text-on-surface tabular-nums font-mono">
                    {executionMode === 'TWAP' ? '120 min (4 Slices)' : '~2.4 sec'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-outline uppercase">Avg Slippage / Rebate</span>
                  <span className="text-secondary tabular-nums font-mono">&lt; 0.08% / -50% Fee</span>
                </div>
              </div>

              {/* Atomic Execution Order List */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] text-outline uppercase tracking-wider font-semibold">
                  Atomic Execution Order
                </span>
                <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {rebalanceLegs.length === 0 ? (
                    <div className="p-3 bg-surface-container rounded-lg flex flex-col items-center text-center gap-1.5">
                      <CheckCircle2 className="w-5 h-5 text-secondary" />
                      <span className="text-[12px] font-semibold text-on-surface">
                        Equilibrium Reached
                      </span>
                      <span className="text-[11px] text-outline">
                        No open trades exceed the dust filter.
                      </span>
                    </div>
                  ) : (
                    rebalanceLegs.map((leg) => {
                      const badge =
                        leg.action === 'SELL'
                          ? { letter: 'S', bg: 'bg-tertiary/20 text-tertiary', val: 'text-tertiary' }
                          : leg.action === 'CASH'
                          ? { letter: 'Y', bg: 'bg-primary/20 text-primary', val: 'text-primary' }
                          : {
                              letter: 'B',
                              bg: 'bg-secondary/20 text-secondary',
                              val: 'text-secondary',
                            };
                      const prefix = leg.usdAmount >= 0 ? '+' : '-';
                      return (
                        <div
                          key={leg.id}
                          className="p-2 bg-surface-container rounded flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] shrink-0 ${badge.bg}`}
                            >
                              {badge.letter}
                            </span>
                            <div className="flex flex-col min-w-0">
                              <span className="text-[12px] font-semibold text-on-surface truncate">
                                {leg.action === 'CASH'
                                  ? 'Sweep Cash Vault'
                                  : `${leg.action === 'SELL' ? 'Sell' : 'Buy'} ${
                                      leg.units >= 10
                                        ? leg.units.toFixed(2)
                                        : leg.units.toFixed(3)
                                    } ${leg.unitLabel}`}
                              </span>
                              <span className="text-[10px] text-outline truncate">{leg.reason}</span>
                            </div>
                          </div>
                          <span
                            className={`text-[12px] font-bold tabular-nums font-mono shrink-0 ${badge.val}`}
                          >
                            {prefix}$
                            {Math.abs(leg.usdAmount).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Action Execution Buttons */}
              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={isExecutingRebalance}
                  onClick={() => executeRebalance()}
                  className="w-full py-2.5 px-3 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-[0_0_20px_rgba(76,215,246,0.28)] active:scale-[0.98] cursor-pointer disabled:opacity-60"
                >
                  {isExecutingRebalance ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                  <span>
                    {isExecutingRebalance
                      ? 'Routing via MEV-Protect...'
                      : rebalanceLegs.length > 0
                      ? `Execute Rebalance ($${Math.round(totalTurnoverUsd).toLocaleString()})`
                      : 'Portfolio Balanced'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = executionMode === 'TWAP' ? 'SOR' : 'TWAP';
                    setExecutionMode(next);
                    pushToast(
                      next === 'TWAP' ? 'Switched to TWAP 4-Rounds' : 'Switched to Instant SOR',
                      next === 'TWAP'
                        ? 'Orders sliced across 120 minutes to minimize market footprint.'
                        : 'Single-block atomic execution armed.',
                      'primary'
                    );
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Hourglass className="w-3.5 h-3.5" />
                  <span>
                    {executionMode === 'TWAP'
                      ? 'Switch to Instant SOR'
                      : 'Switch to TWAP 4-Rounds'}
                  </span>
                </button>
              </div>

              {/* Auto Tax-Loss Harvesting Module */}
              <div className="p-2.5 bg-surface-container-lowest rounded-lg flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-outline uppercase font-semibold">
                    Tax Optimizer (IRS 1099-B)
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-secondary" />
                </div>
                <div className="flex items-center justify-between text-[12px] tabular-nums">
                  <span className="text-on-surface-variant">Net Taxable Gain:</span>
                  <span className="text-on-surface font-semibold font-mono">
                    ${taxLossHarvested.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openAuditModal('tax')}
                  className="mt-1 text-primary hover:text-primary-fixed text-[11px] flex items-center gap-1 font-medium cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Auto-Generate Tax &amp; Audit PDF</span>
                </button>
              </div>
            </div>

            {/* Active Exchange Routers */}
            <div className="bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col gap-2 border border-outline-variant/15">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-outline uppercase font-semibold">Active Exchange Routers</span>
                <span className="text-secondary font-semibold tabular-nums">99.98% Uptime</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-on-surface text-[11px] font-medium">
                <span className="px-2 py-0.5 rounded bg-surface-container-high">Binance Prime</span>
                <span className="px-2 py-0.5 rounded bg-surface-container-high">Alpaca US</span>
                <span className="px-2 py-0.5 rounded bg-surface-container-high">
                  Coinbase Custody
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* D3 ASSET CORRELATION & DIVERSIFICATION GAP MODULE */}
        <AssetCorrelationModule />

        {/* BOTTOM OPERATIONAL TRAY / AUDIT DOCK */}
        <footer className="w-full bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col md:flex-row items-center justify-between gap-3 border border-outline-variant/15">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse" />
              <span className="text-[12.5px] font-semibold text-on-surface">
                Institutional Ledger Engine
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-3 text-[12px] text-on-surface-variant flex-wrap">
              <span>
                Pending Orders:{' '}
                <strong className="text-on-surface font-mono">
                  {isExecutingRebalance ? rebalanceLegs.length : 0}
                </strong>
              </span>
              <span>·</span>
              <span>
                Rebalance Policy:{' '}
                <strong className="text-on-surface">
                  Dynamic Drift Band (±{driftThreshold.toFixed(1)}%)
                </strong>
              </span>
              <span>·</span>
              <span>
                Last Audit Hash:{' '}
                <strong className="text-on-surface font-mono">
                  {latestAudit?.auditHash ?? '0x7f..9a2c'}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openAuditModal('audit')}
              className="px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface text-[11px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Audit Trail</span>
            </button>
            <button
              type="button"
              onClick={exportAuditCsv}
              className="px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface text-[11px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV / FIX Log</span>
            </button>
          </div>
        </footer>

        {/* REAL-TIME GLOBAL INDICES NEWS TICKER */}
        <GlobalNewsTicker />
      </div>
    </div>
  );
};
