import React, { useState, useRef } from 'react';
import {
  Zap,
  FileDown,
  PieChart,
  Gauge,
  ArrowLeftRight,
  PiggyBank,
  Sliders,
  ListFilter,
  ScrollText,
  TrendingUp,
  CheckCircle2,
  ChevronRight,
  GitBranch,
  Hourglass,
  PauseCircle,
  Shield,
  Download,
  FileText,
  Send,
  Settings,
  Save,
  FlaskConical,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { RebalanceInsights } from '../Rebalance/RebalanceInsights';

type RebalanceTab = 'monitor' | 'bands' | 'history';

export const RebalanceHubView: React.FC = () => {
  const {
    holdings,
    totalNav,
    totalVolRebalancedMtd,
    taxLossHarvested,
    driftThreshold,
    setDriftThreshold,
    dustFilterUsd,
    setDustFilterUsd,
    yieldSweepEnabled,
    setYieldSweepEnabled,
    circuitBreakerEnabled,
    setCircuitBreakerEnabled,
    executionMode,
    setExecutionMode,
    pauseActiveUntil,
    activateBandPause,
    breachCount,
    aggregateDriftScore,
    rebalanceLegs,
    totalTurnoverUsd,
    isExecutingRebalance,
    executeRebalance,
    updateHoldingTargetWeight,
    auditLogs,
    openAuditModal,
    exportAuditCsv,
    setActiveRoute,
    pushToast,
    t,
  } = useWorkstation();

  const [activeTab, setActiveTab] = useState<RebalanceTab>('monitor');
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'SOR Sweep' | 'TWAP 4R' | 'Tax Harvest'>('ALL');
  const [showAllAssetsInMonitor, setShowAllAssetsInMonitor] = useState(false);
  const ticketRef = useRef<HTMLDivElement>(null);

  const primaryTracked = showAllAssetsInMonitor ? holdings : holdings.slice(0, 3);
  const collapsedCount = Math.max(0, holdings.length - 3);

  const filteredAudits =
    auditFilter === 'ALL' ? auditLogs : auditLogs.filter((a) => a.type === auditFilter);

  const targetSum = holdings.reduce((acc, h) => acc + h.targetWeight, 0);

  return (
    <div className="flex flex-col w-full">
      {/* Top Command Ribbon / Overview Bar */}
      <div className="px-4 lg:px-6 pt-5 pb-4 flex flex-col gap-4 bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[10px] uppercase tracking-widest text-primary font-bold px-2 py-0.5 rounded bg-primary/10 font-mono">
                Engine ID: REB-8809-SOR
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container/20 text-secondary text-[10.5px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                {executionMode === 'PAUSE'
                  ? `BAND WIDENED PAUSE: ±10.0% (${pauseActiveUntil ?? '4h'})`
                  : `DYNAMIC DRIFT ENGINE: ACTIVE (±${driftThreshold.toFixed(1)}%)`}
              </span>
              <span className="text-[10.5px] text-outline tabular-nums">
                Sync: 4s ago via CME FIX
              </span>
            </div>
            <h1 className="font-display text-[26px] lg:text-[28px] text-on-surface font-bold tracking-tight">
              {t.rebalance.title}
            </h1>
          </div>

          {/* Quick Action Utilities */}
          <div className="flex items-center gap-2 self-start lg:self-center">
            <button
              type="button"
              onClick={() => {
                setActiveTab('monitor');
                ticketRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-fixed-dim transition-all active:scale-95 shadow-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>{t.rebalance.executeAutoSweep}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuditModal('tax')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container-high text-on-surface text-[12.5px] font-medium hover:bg-surface-bright transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>{t.rebalance.generateTaxPdf}</span>
            </button>
          </div>
        </div>

        {/* Key Performance Metrics Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
          <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-1 shadow-sm relative overflow-hidden border border-outline-variant/10">
            <div className="flex items-center justify-between text-outline text-[10px] font-semibold uppercase">
              <span>Total Vol Rebalanced</span>
              <PieChart className="w-4 h-4 text-primary" />
            </div>
            <div className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
              $
              {totalVolRebalancedMtd.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-[10.5px] text-outline font-sans font-normal">MTD</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-secondary">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+14.2% vs prior 30D window</span>
            </div>
          </div>

          <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-1 shadow-sm relative overflow-hidden border border-outline-variant/10">
            <div className="flex items-center justify-between text-outline text-[10px] font-semibold uppercase">
              <span>Avg Execution Speed</span>
              <Gauge className="w-4 h-4 text-secondary" />
            </div>
            <div className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
              ~2.4s{' '}
              <span className="text-[10.5px] text-outline font-sans font-normal">
                Instant / 120m TWAP
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-outline">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              <span>Zero rejected fills recorded</span>
            </div>
          </div>

          <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-1 shadow-sm relative overflow-hidden border border-outline-variant/10">
            <div className="flex items-center justify-between text-outline text-[10px] font-semibold uppercase">
              <span>Historical Slippage</span>
              <ArrowLeftRight className="w-4 h-4 text-secondary" />
            </div>
            <div className="font-display text-[22px] text-secondary font-bold tabular-nums font-mono">
              -0.04%{' '}
              <span className="text-[10.5px] text-outline font-sans font-normal">
                (Saved $248 USD)
              </span>
            </div>
            <div className="text-[11px] text-secondary">Protected via Flashbots MEV-Relay</div>
          </div>

          <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-1 shadow-sm relative overflow-hidden border border-outline-variant/10">
            <div className="flex items-center justify-between text-outline text-[10px] font-semibold uppercase">
              <span>Tax Loss Harvested</span>
              <PiggyBank className="w-4 h-4 text-primary" />
            </div>
            <div className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
              $
              {taxLossHarvested.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-[10.5px] text-outline font-sans font-normal">CY2025</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-primary">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>HIFO Auto-Allocation matched</span>
            </div>
          </div>
        </div>

        {/* Navigation Sub-Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('monitor')}
            className={`px-3 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              activeTab === 'monitor'
                ? 'bg-surface-container-high text-primary font-semibold shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>{t.rebalance.tabs.monitor}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bands')}
            className={`px-3 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              activeTab === 'bands'
                ? 'bg-surface-container-high text-primary font-semibold shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <ListFilter className="w-4 h-4" />
            <span>{t.rebalance.tabs.bands}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-surface-container-high text-primary font-semibold shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <ScrollText className="w-4 h-4" />
            <span>{t.rebalance.tabs.history}</span>
          </button>

          <div className="ml-auto flex items-center gap-1.5 shrink-0 text-[11px] text-outline">
            <span>{t.rebalance.targetModel}:</span>
            <span className="text-on-surface font-semibold bg-surface-container-high px-2 py-0.5 rounded">
              All-Weather Alpha V4
            </span>
          </div>
        </div>
      </div>

      {/* TAB 1: ACTIVE DRIFT MONITOR & EXECUTION */}
      {activeTab === 'monitor' && (
        <div className="px-4 lg:px-6 py-4 flex flex-col gap-4">
          <RebalanceInsights />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* LEFT PANE: 60% */}
          <div className="xl:col-span-7 flex flex-col gap-4 min-w-0">
            {/* Drift Visualizer Card */}
            <section className="bg-surface-container-low/90 rounded-xl p-5 backdrop-blur-md shadow-md flex flex-col gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <h2 className="font-display text-[17px] text-on-surface font-semibold">
                      Active Drift &amp; Tolerance Band Visualizer
                    </h2>
                  </div>
                  <span className="text-[12px] text-outline">
                    Real-time portfolio deviation from target allocation model (±
                    {driftThreshold.toFixed(1)}% boundary limit)
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-error">
                    <span className="w-2 h-2 rounded-full bg-error" /> Breach
                  </span>
                  <span className="flex items-center gap-1 text-secondary">
                    <span className="w-2 h-2 rounded-full bg-secondary" /> Rebalance Need
                  </span>
                  <span className="flex items-center gap-1 text-outline">
                    <span className="w-2 h-2 rounded-full bg-outline" /> In Tolerance
                  </span>
                </div>
              </div>

              {/* Macro Gauge Strip */}
              <div className="bg-surface-container-lowest/80 rounded-lg p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[10.5px] text-outline uppercase tracking-wider font-semibold">
                  <span>Portfolio Drift Variance</span>
                  <span
                    className={`font-mono tabular-nums ${
                      breachCount > 0 ? 'text-error' : 'text-secondary'
                    }`}
                  >
                    Aggregate Deviation: +{aggregateDriftScore.toFixed(2)}% σ
                  </span>
                </div>

                <div className="relative w-full h-3 rounded-full bg-surface-container-highest overflow-hidden flex">
                  {holdings.slice(0, 7).map((h, i) => {
                    const colors = [
                      'bg-error',
                      'bg-secondary-container',
                      'bg-primary',
                      'bg-surface-bright',
                      'bg-error-container',
                      'bg-secondary-fixed',
                      'bg-surface-variant',
                    ];
                    return (
                      <div
                        key={h.id}
                        className={`h-full ${colors[i % colors.length]} transition-all`}
                        style={{ width: `${h.currentWeight.toFixed(1)}%` }}
                        title={`${h.symbol}: ${h.currentWeight.toFixed(1)}%`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[12px] text-on-surface-variant">
                  <span>Total Tracked Holdings: {holdings.length} Equities &amp; Cryptos</span>
                  <span className={`font-semibold ${breachCount > 0 ? 'text-error' : 'text-secondary'}`}>
                    {breachCount > 0
                      ? `${breachCount} Asset Breached Tolerance`
                      : 'All Holdings In Tolerance'}
                  </span>
                </div>
              </div>

              {/* Detailed Per-Asset Linear Drift Trackers */}
              <div className="flex flex-col gap-2.5">
                {primaryTracked.map((h) => {
                  const isBreach = h.status === 'BREACH';
                  const isAccum = h.status === 'ACCUMULATE';
                  const floor = Math.max(0, h.targetWeight - driftThreshold);
                  const ceiling = h.targetWeight + driftThreshold;
                  const fillPct = Math.min(100, Math.max(8, (h.currentWeight / Math.max(ceiling, 1)) * 100));

                  return (
                    <div
                      key={h.id}
                      className="bg-surface-container/60 hover:bg-surface-container rounded-lg p-3 flex flex-col gap-2 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-9 h-7 rounded flex items-center justify-center font-bold text-[10px] font-mono ${
                              isBreach
                                ? 'bg-error-container/30 text-error'
                                : isAccum
                                ? 'bg-secondary-container/20 text-secondary'
                                : 'bg-surface-container-high text-on-surface'
                            }`}
                          >
                            {h.symbol.slice(0, 4)}
                          </span>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[12.5px] text-on-surface font-semibold">
                                {h.name}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                                  isBreach
                                    ? 'bg-error-container text-on-error-container'
                                    : isAccum
                                    ? 'bg-secondary-container/30 text-secondary'
                                    : 'bg-surface-container-highest text-on-surface-variant'
                                }`}
                              >
                                {isBreach
                                  ? 'BREACH TRIGGERED'
                                  : isAccum
                                  ? 'ACCUMULATION NEEDED'
                                  : 'MONITORING'}
                              </span>
                            </div>
                            <span className="text-[11.5px] text-outline tabular-nums">
                              Target: {h.targetWeight.toFixed(2)}% · Cap $
                              {((h.targetWeight / 100) * totalNav).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div
                            className={`font-display text-[17px] font-bold tabular-nums font-mono ${
                              isBreach
                                ? 'text-error'
                                : isAccum
                                ? 'text-secondary'
                                : 'text-on-surface'
                            }`}
                          >
                            {h.currentWeight.toFixed(2)}%
                          </div>
                          <div
                            className={`text-[10.5px] font-semibold tabular-nums font-mono ${
                              isBreach
                                ? 'text-error'
                                : isAccum
                                ? 'text-secondary'
                                : 'text-on-surface-variant'
                            }`}
                          >
                            {h.driftPct >= 0 ? '+' : ''}
                            {h.driftPct.toFixed(2)}% Drift (
                            {h.deltaUsd < 0 ? 'Sell' : 'Buy'} $
                            {Math.abs(h.deltaUsd).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                            )
                          </div>
                        </div>
                      </div>

                      <div className="relative w-full h-2 rounded bg-surface-container-highest overflow-hidden">
                        <div
                          className="absolute left-[50%] top-0 bottom-0 w-0.5 bg-outline z-10"
                          title="Target Center"
                        />
                        <div
                          className={`h-full rounded transition-all duration-500 ${
                            isBreach
                              ? 'bg-error'
                              : isAccum
                              ? 'bg-secondary'
                              : 'bg-primary-container'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-outline tabular-nums">
                        <span>Tolerance Floor: {floor.toFixed(1)}%</span>
                        <span className="text-primary">Target: {h.targetWeight.toFixed(1)}%</span>
                        <span>Tolerance Ceiling: {ceiling.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}

                {!showAllAssetsInMonitor && (
                  <div className="bg-surface-container-lowest/50 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[12.5px] text-on-surface font-semibold">
                          ETH, USD Yield, QQQ &amp; Satellites ({collapsedCount} Assets)
                        </span>
                        <span className="text-[11.5px] text-outline">
                          Expand to inspect per-asset linear tolerance corridors
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAllAssetsInMonitor(true)}
                      className="text-primary hover:text-on-surface text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>View All {holdings.length}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {showAllAssetsInMonitor && (
                  <button
                    type="button"
                    onClick={() => setShowAllAssetsInMonitor(false)}
                    className="text-[11px] text-outline hover:text-primary self-end cursor-pointer"
                  >
                    Collapse to Top 3
                  </button>
                )}
              </div>
            </section>

            {/* Strategy Rule Matrix & Execution Paths */}
            <section className="bg-surface-container-low/90 rounded-xl p-5 backdrop-blur-md shadow-md flex flex-col gap-3 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-[17px] text-on-surface font-semibold">
                    Strategy Execution Paths &amp; Rules
                  </h2>
                </div>
                <span className="text-[10.5px] text-outline">Engine Mode: Dynamic Band Arbitrage</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Path 1: SOR */}
                <div
                  onClick={() => setExecutionMode('SOR')}
                  className={`rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all shadow-sm border ${
                    executionMode === 'SOR'
                      ? 'bg-surface-container-high border-primary/50'
                      : 'bg-surface-container hover:bg-surface-container-high border-transparent'
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary text-[10px] font-bold">
                        RECOMMENDED
                      </span>
                      <Zap className="w-4 h-4 text-primary" />
                    </div>
                    <h3 className="text-[14px] text-on-surface font-bold pt-1">
                      One-Click Instant SOR
                    </h3>
                    <p className="text-[12px] text-outline leading-snug">
                      Simultaneous multi-venue smart-routed sweep. Zero execution latency, private
                      mempool protected.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Est. Duration:</span>
                      <span className="text-on-surface font-semibold">2.4 seconds</span>
                    </div>
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Slippage Risk:</span>
                      <span className="text-secondary font-semibold">&lt; 0.02%</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExecutionMode('SOR')}
                      className={`mt-1 w-full py-1.5 rounded text-[12px] font-semibold transition-colors text-center cursor-pointer ${
                        executionMode === 'SOR'
                          ? 'bg-primary text-on-primary'
                          : 'bg-primary-container text-on-primary-container hover:bg-primary'
                      }`}
                    >
                      {executionMode === 'SOR' ? 'Selected Path' : 'Select Path'}
                    </button>
                  </div>
                </div>

                {/* Path 2: TWAP */}
                <div
                  onClick={() => setExecutionMode('TWAP')}
                  className={`rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all shadow-sm border ${
                    executionMode === 'TWAP'
                      ? 'bg-surface-container-high border-primary/50'
                      : 'bg-surface-container/70 hover:bg-surface-container-high border-transparent'
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-[10px] font-semibold">
                        LOW IMPACT
                      </span>
                      <Hourglass className="w-4 h-4 text-on-surface-variant" />
                    </div>
                    <h3 className="text-[14px] text-on-surface font-bold pt-1">
                      TWAP 4-Rounds Algo
                    </h3>
                    <p className="text-[12px] text-outline leading-snug">
                      Spreads rebalance orders into 4 equal slices across 120 minutes to eliminate
                      institutional footprint.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Est. Duration:</span>
                      <span className="text-on-surface font-semibold">120 minutes</span>
                    </div>
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Slippage Risk:</span>
                      <span className="text-on-surface font-semibold">0.05% - 0.10%</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExecutionMode('TWAP')}
                      className={`mt-1 w-full py-1.5 rounded text-[12px] font-semibold transition-colors text-center cursor-pointer ${
                        executionMode === 'TWAP'
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-highest text-on-surface hover:bg-surface-bright'
                      }`}
                    >
                      {executionMode === 'TWAP' ? 'Selected Path' : 'Select Path'}
                    </button>
                  </div>
                </div>

                {/* Path 3: Pause */}
                <div
                  onClick={activateBandPause}
                  className={`rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all shadow-sm border ${
                    executionMode === 'PAUSE'
                      ? 'bg-surface-container-high border-tertiary/50'
                      : 'bg-surface-container/70 hover:bg-surface-container-high border-transparent'
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-[10px] font-semibold">
                        DEFENSIVE
                      </span>
                      <PauseCircle className="w-4 h-4 text-tertiary" />
                    </div>
                    <h3 className="text-[14px] text-on-surface font-bold pt-1">
                      Widen Band ±10% Pause
                    </h3>
                    <p className="text-[12px] text-outline leading-snug">
                      Postpones execution for 4 hours. Allows NVDA rally momentum to run without
                      triggering capital gains.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Timer Lock:</span>
                      <span className="text-on-surface font-semibold">03h:59m rem.</span>
                    </div>
                    <div className="flex justify-between text-[12px] text-on-surface-variant">
                      <span>Tax Saved:</span>
                      <span className="text-secondary font-semibold">$340 USD est.</span>
                    </div>
                    <button
                      type="button"
                      onClick={activateBandPause}
                      className={`mt-1 w-full py-1.5 rounded text-[12px] font-semibold transition-colors text-center cursor-pointer ${
                        executionMode === 'PAUSE'
                          ? 'bg-tertiary text-on-tertiary'
                          : 'bg-surface-container-highest text-on-surface hover:bg-surface-bright'
                      }`}
                    >
                      {executionMode === 'PAUSE' ? 'Pause Active' : 'Activate Pause'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Recent Audit & Execution Log Table */}
            <section className="bg-surface-container-low/90 rounded-xl p-5 backdrop-blur-md shadow-md flex flex-col gap-3 border border-outline-variant/15">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-[17px] text-on-surface font-semibold">
                    Institutional Audit Trail &amp; Execution Log
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['ALL', 'SOR Sweep', 'TWAP 4R', 'Tax Harvest'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAuditFilter(f)}
                      className={`px-2 py-1 rounded text-[10.5px] cursor-pointer transition-colors ${
                        auditFilter === f
                          ? 'bg-primary text-on-primary font-semibold'
                          : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={exportAuditCsv}
                    title="Export CSV"
                    className="p-1.5 bg-surface-container-high hover:bg-surface-bright rounded text-on-surface transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider">
                      <th className="py-2 px-3">Timestamp</th>
                      <th className="py-2 px-2">Type</th>
                      <th className="py-2 px-2">Assets Affected</th>
                      <th className="py-2 px-2 text-right">Net Volume</th>
                      <th className="py-2 px-2 text-right">Slippage</th>
                      <th className="py-2 px-2">Audit Hash</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-3 text-right">Cert</th>
                    </tr>
                  </thead>
                  <tbody className="text-[12px]">
                    {filteredAudits.slice(0, 5).map((row, idx) => (
                      <tr
                        key={row.id}
                        className={`hover:bg-surface-container-high/50 transition-colors ${
                          idx % 2 === 1 ? 'bg-surface-container/20' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-[11px] text-on-surface tabular-nums font-mono">
                          {row.timestamp}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              row.type === 'TWAP 4R'
                                ? 'bg-surface-container-highest text-on-surface-variant'
                                : 'bg-primary/10 text-primary'
                            }`}
                          >
                            {row.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 font-medium text-on-surface">
                          {row.assetsAffected}
                        </td>
                        <td className="py-2.5 px-2 text-right text-on-surface font-semibold tabular-nums font-mono">
                          ${row.netVolume.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-2 text-right text-secondary tabular-nums font-mono">
                          {row.slippagePct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-outline">
                          {row.auditHash}
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="text-secondary flex items-center gap-1 text-[10.5px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                            {row.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => openAuditModal('audit')}
                            title="Download Certificate"
                            className="text-primary hover:text-on-surface cursor-pointer"
                          >
                            <FileText className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between text-[12px] text-outline pt-1">
                <span>Showing latest {Math.min(5, filteredAudits.length)} institutional audit logs</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-primary hover:underline text-[11px] font-medium cursor-pointer"
                >
                  View Full Compliance Ledger
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT PANE: 40% */}
          <div className="xl:col-span-5 flex flex-col gap-4 min-w-0" ref={ticketRef}>
            {/* Instant Rebalance Sweep Card */}
            <section className="bg-surface-container-low/90 rounded-xl p-5 backdrop-blur-md shadow-md flex flex-col gap-4 relative overflow-hidden border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-5 h-5 text-primary" />
                  <h2 className="font-display text-[17px] text-on-surface font-semibold">
                    Instant Rebalance Sweep
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded bg-primary-container text-on-primary-container text-[10px] font-bold">
                  {rebalanceLegs.length > 0 ? 'READY TO ROUTE' : 'EQUILIBRIUM'}
                </span>
              </div>

              <p className="text-[12px] text-on-surface-variant">
                Orders will be dispatched concurrently through{' '}
                <span className="text-on-surface font-semibold">
                  Flashbots MEV-Protect Private Mempool
                </span>{' '}
                to avoid front-running and sandwich slippage.
              </p>

              {/* Synthesized Order Breakdown */}
              <div className="bg-surface-container-lowest/90 rounded-lg p-3.5 flex flex-col gap-2">
                <div className="text-[10px] text-outline uppercase tracking-wider font-semibold">
                  Synthesized Order Breakdown
                </div>
                {rebalanceLegs.length === 0 ? (
                  <div className="py-4 text-center text-[12px] text-secondary font-medium">
                    All holdings aligned within current tolerance band.
                  </div>
                ) : (
                  rebalanceLegs.map((leg) => (
                    <div
                      key={leg.id}
                      className="flex items-center justify-between py-1 border-b border-outline-variant/10 last:border-b-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-1.5 h-5 rounded flex items-center justify-center font-bold text-[10px] ${
                            leg.action === 'SELL'
                              ? 'bg-error-container/30 text-error'
                              : leg.action === 'CASH'
                              ? 'bg-primary/20 text-primary'
                              : 'bg-secondary-container/30 text-secondary'
                          }`}
                        >
                          {leg.action}
                        </span>
                        <span className="text-[12.5px] text-on-surface font-semibold">
                          {leg.symbol} ({leg.name})
                        </span>
                      </div>
                      <div className="text-right">
                        <div
                          className={`text-[12.5px] font-bold tabular-nums font-mono ${
                            leg.action === 'SELL'
                              ? 'text-error'
                              : leg.action === 'CASH'
                              ? 'text-primary'
                              : 'text-secondary'
                          }`}
                        >
                          {leg.usdAmount >= 0 ? '+' : '-'}$
                          {Math.abs(leg.usdAmount).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                        <div className="text-[10px] text-outline tabular-nums">
                          {leg.units.toFixed(2)} {leg.unitLabel} @ ${leg.price.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))
                )}

                <div className="pt-1 flex justify-between items-center text-[11px] text-outline">
                  <span>Net Portfolio Delta:</span>
                  <span className="text-on-surface font-semibold tabular-nums font-mono">
                    $0.00 (Self-Funding Sweep)
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1 text-[12px] bg-surface-container-high/40 p-2.5 rounded-lg">
                <div className="flex justify-between">
                  <span className="text-outline">Execution Route:</span>
                  <span className="text-on-surface font-mono text-[11px]">
                    CME FIX 4.4 → 0x Private RPC
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Gas &amp; Comm. Est:</span>
                  <span className="text-secondary font-semibold tabular-nums font-mono">
                    $4.18 USD (Rebate applied)
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isExecutingRebalance}
                onClick={() => executeRebalance()}
                className="w-full py-3 rounded-xl bg-primary text-on-primary text-[13.5px] font-bold hover:bg-primary-fixed-dim transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isExecutingRebalance ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {isExecutingRebalance
                    ? 'Routing orders via MEV-Relay...'
                    : `Commit ${executionMode === 'TWAP' ? 'TWAP 4-Round' : 'Instant'} Rebalance Sweep`}
                </span>
              </button>
            </section>

            {/* Strategy Engine Parameters Form */}
            <section className="bg-surface-container-low/90 rounded-xl p-5 backdrop-blur-md shadow-md flex flex-col gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Settings className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-[17px] text-on-surface font-semibold">
                    Strategy Engine Parameters
                  </h2>
                </div>
                <span className="text-[10.5px] text-outline">v2.4 Institutional</span>
              </div>

              {/* Drift Slider */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label
                    htmlFor="drift-slider"
                    className="text-[12.5px] text-on-surface font-semibold"
                  >
                    Drift Threshold Sensitivity
                  </label>
                  <span className="text-[10.5px] text-primary font-bold px-2 py-0.5 rounded bg-primary/10 font-mono tabular-nums">
                    ±{driftThreshold.toFixed(1)}% Band
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] text-outline">±2.5%</span>
                  <input
                    id="drift-slider"
                    type="range"
                    min="2.5"
                    max="15.0"
                    step="0.5"
                    value={driftThreshold}
                    onChange={(e) => setDriftThreshold(parseFloat(e.target.value))}
                    className="w-full accent-primary bg-surface-container-highest h-1.5 rounded-lg cursor-pointer"
                  />
                  <span className="text-[10.5px] text-outline">±15.0%</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {[
                    { val: 5.0, label: '±5.0% (Tight)' },
                    { val: 7.5, label: '±7.5% (Optimal)' },
                    { val: 10.0, label: '±10.0% (Wide)' },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setDriftThreshold(preset.val)}
                      className={`py-1.5 px-2 rounded text-[11px] transition-colors text-center cursor-pointer ${
                        Math.abs(driftThreshold - preset.val) < 0.05
                          ? 'bg-primary-container text-on-primary-container font-bold'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dust Filter Input */}
              <div className="flex flex-col gap-1">
                <label className="text-[12.5px] text-on-surface font-semibold">
                  Minimum Trade Threshold (Dust Filter)
                </label>
                <div className="flex items-center bg-surface-container-lowest rounded-lg px-3 py-2">
                  <span className="text-[14px] text-outline mr-1.5">$</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={dustFilterUsd}
                    onChange={(e) => setDustFilterUsd(Math.max(0, Number(e.target.value) || 0))}
                    className="bg-transparent text-on-surface text-[13px] w-full focus:outline-none tabular-nums font-mono"
                  />
                  <span className="text-[10.5px] text-outline uppercase">USD</span>
                </div>
                <span className="text-[11px] text-outline">
                  Positions with imbalances below ${dustFilterUsd} are deferred to limit gas
                  overhead.
                </span>
              </div>

              {/* Cash Sweep Yield */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[12.5px] text-on-surface font-semibold">
                    Cash Sweep Auto-Yield Target
                  </span>
                  <span className="text-[10.5px] text-secondary font-bold">5.20% APY Vault</span>
                </div>
                <label className="bg-surface-container-lowest rounded-lg p-2.5 flex items-center justify-between cursor-pointer">
                  <span className="text-[12px] text-on-surface">
                    Daily Compound Treasury Vault
                  </span>
                  <input
                    type="checkbox"
                    checked={yieldSweepEnabled}
                    onChange={(e) => setYieldSweepEnabled(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* Volatility Circuit Breaker */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[12.5px] text-on-surface font-semibold">
                    Emergency Volatility Circuit Breaker
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-error-container/30 text-error text-[10px] font-bold">
                    TRIGGER: VIX &gt; 40
                  </span>
                </div>
                <label className="bg-surface-container-lowest rounded-lg p-2.5 flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-tertiary" />
                    <span className="text-[12px] text-on-surface">
                      Pause rebalances if market-wide volatility spikes
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={circuitBreakerEnabled}
                    onChange={(e) => setCircuitBreakerEnabled(e.target.checked)}
                    className="w-4 h-4 accent-tertiary rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    pushToast(
                      'Strategy Parameters Locked',
                      `Saved ±${driftThreshold.toFixed(1)}% band & $${dustFilterUsd} dust filter to desk policy.`,
                      'secondary'
                    )
                  }
                  className="w-full py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-primary text-[12.5px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Strategy Parameters</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('stress-test-quant')}
                  className="w-full py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-[12.5px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>Simulate Execution in Sandbox</span>
                </button>
              </div>
            </section>

            {/* CRO Verification Card */}
            <section className="bg-surface-container-low/70 rounded-xl p-4 backdrop-blur-md flex items-center gap-3 shadow-sm border border-outline-variant/15">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="text-[12.5px] text-on-surface font-semibold">
                  Chief Risk Officer Authorization Active
                </span>
                <span className="text-[11.5px] text-outline">
                  Session signed by V. Thorne. Daily volume cap: $250,000.00 USD remaining.
                </span>
              </div>
            </section>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: DYNAMIC BAND CONFIGURATION */}
      {activeTab === 'bands' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-on-surface">
                  Target Weight &amp; Tolerance Corridor Matrix
                </h2>
                <p className="text-[12px] text-outline">
                  Adjust target portfolio weights across all 12 institutional holdings. Changes
                  immediately recalculate live drift and execution legs.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-[12px] font-mono font-bold px-2.5 py-1 rounded ${
                    Math.abs(targetSum - 100) < 0.2
                      ? 'bg-on-secondary-fixed-variant/30 text-secondary'
                      : 'bg-error-container/30 text-error'
                  }`}
                >
                  Total Target: {targetSum.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Asset</th>
                    <th className="py-2.5 px-3">Class</th>
                    <th className="py-2.5 px-3 text-right">Current Weight</th>
                    <th className="py-2.5 px-3 text-right">Target Weight %</th>
                    <th className="py-2.5 px-3 text-right">Drift</th>
                    <th className="py-2.5 px-3 text-right">Rebalance Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {holdings.map((h) => (
                    <tr key={h.id} className="hover:bg-surface-container/50 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-on-surface">{h.symbol}</div>
                        <div className="text-[11px] text-outline">{h.name}</div>
                      </td>
                      <td className="py-2.5 px-3 text-on-surface-variant">{h.assetClass}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {h.currentWeight.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={60}
                          step={0.5}
                          value={h.targetWeight}
                          onChange={(e) =>
                            updateHoldingTargetWeight(h.id, parseFloat(e.target.value) || 0)
                          }
                          className="w-20 text-right bg-surface-container-lowest border border-outline-variant/30 rounded px-2 py-1 font-mono text-[12px] text-primary focus:outline-none focus:border-primary"
                        />
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                          h.status === 'BREACH'
                            ? 'text-error'
                            : h.status === 'ACCUMULATE'
                            ? 'text-secondary'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {h.driftPct >= 0 ? '+' : ''}
                        {h.driftPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {h.deltaUsd >= 0 ? '+' : '-'}$
                        {Math.abs(h.deltaUsd).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EXECUTION HISTORY & AUDIT TRAIL */}
      {activeTab === 'history' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-on-surface">
                  Full Institutional Compliance Ledger
                </h2>
                <p className="text-[12px] text-outline">
                  Cryptographically attested settlement records across CME FIX 4.4 and 0x Private
                  RPC
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportAuditCsv}
                  className="px-3 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-secondary" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuditModal('audit')}
                  className="px-3 py-2 rounded-lg bg-primary text-on-primary text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Audit Certificate</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Execution Type</th>
                    <th className="py-2.5 px-3">Route</th>
                    <th className="py-2.5 px-3">Assets Affected</th>
                    <th className="py-2.5 px-3 text-right">Net Volume</th>
                    <th className="py-2.5 px-3 text-right">Slippage</th>
                    <th className="py-2.5 px-3">SHA-256 Hash</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {auditLogs.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-container/50 transition-colors">
                      <td className="py-3 px-3 font-mono text-[11.5px] tabular-nums">
                        {row.timestamp}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-semibold">
                          {row.type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant text-[12px]">{row.route}</td>
                      <td className="py-3 px-3 font-medium text-on-surface">
                        {row.assetsAffected}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                        ${row.netVolume.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-secondary">
                        {row.slippagePct.toFixed(2)}%
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-outline">
                        {row.auditHash}
                      </td>
                      <td className="py-3 px-3 text-secondary text-[11.5px] font-medium">
                        {row.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
