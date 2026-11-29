import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  RotateCcw,
  Download,
  FileText,
  BellRing,
  Zap,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { AssetClass } from '../../types/workstation';
import { PortfolioPnlChart } from '../Charts/PortfolioPnlChart';
import { PriceAlertsPanel } from '../Alerts/PriceAlertsPanel';
import { QuickTradeModal } from '../Modals/QuickTradeModal';
import { PortfolioHoldingsTable } from '../Portfolio/PortfolioHoldingsTable';
import { generatePortfolioPdfReport } from '../../utils/portfolioPdfReport';

const PortfolioViewBase: React.FC = () => {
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
    liveFeedEnabled,
    setLiveFeedEnabled,
    updateHoldingTargetWeight,
    executeRebalance,
    resetSandbox,
    setActiveRoute,
    setSelectedMarketSymbol,
    portfolioSearchQuery,
    setPortfolioSearchQuery,
    pushToast,
    priceAlerts,
    language,
    t,
  } = useWorkstation();

  const [classFilter, setClassFilter] = useState<'ALL' | AssetClass>('ALL');
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [alertModalSymbol, setAlertModalSymbol] = useState<string>('NVDA');
  const [quickTradeOpen, setQuickTradeOpen] = useState(false);
  const [selectedTradeSymbol, setSelectedTradeSymbol] = useState<string>('NVDA');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const { armedAlertCount, armedAlertsBySymbol } = useMemo(() => {
    const bySymbol = new Map<string, number>();
    let total = 0;
    for (const alert of priceAlerts) {
      if (alert.status === 'ARMED') {
        total += 1;
        bySymbol.set(alert.symbol, (bySymbol.get(alert.symbol) ?? 0) + 1);
      }
    }
    return { armedAlertCount: total, armedAlertsBySymbol: bySymbol };
  }, [priceAlerts]);

  const selectedTradeHolding = useMemo(
    () =>
      holdings.find((h) => h.symbol === selectedTradeSymbol && h.symbol !== 'USD YIELD') ??
      holdings[0],
    [holdings, selectedTradeSymbol]
  );

  const filteredHoldings = useMemo(() => {
    const normalizedQuery = portfolioSearchQuery.trim().toLowerCase();
    return holdings.filter((h) => {
      const matchesClass = classFilter === 'ALL' || h.assetClass === classFilter;
      if (!matchesClass) return false;
      if (!normalizedQuery) return true;
      return (
        h.symbol.toLowerCase().includes(normalizedQuery) ||
        h.name.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [holdings, portfolioSearchQuery, classFilter]);

  const targetTotal = useMemo(
    () => holdings.reduce((acc, h) => acc + h.targetWeight, 0),
    [holdings]
  );

  const handleToggleLiveFeed = useCallback(() => {
    setLiveFeedEnabled(!liveFeedEnabled);
  }, [setLiveFeedEnabled, liveFeedEnabled]);

  const handleOpenAlertsForSymbol = useCallback((symbol: string) => {
    setAlertModalSymbol(symbol);
    setAlertsModalOpen(true);
  }, []);

  const handleOpenDefaultAlerts = useCallback(() => {
    handleOpenAlertsForSymbol('NVDA');
  }, [handleOpenAlertsForSymbol]);

  const handleCloseAlertsModal = useCallback(() => {
    setAlertsModalOpen(false);
  }, []);

  const handleOpenQuickTradeForSymbol = useCallback((symbol: string) => {
    const target = symbol === 'USD YIELD' ? 'NVDA' : symbol;
    setSelectedTradeSymbol(target);
    setQuickTradeOpen(true);
  }, []);

  const handleOpenQuickTradeOverlay = useCallback(() => {
    setQuickTradeOpen(true);
  }, []);

  const handleCloseQuickTradeModal = useCallback(() => {
    setQuickTradeOpen(false);
  }, []);

  const handleSelectTradeSymbol = useCallback((symbol: string) => {
    setSelectedTradeSymbol(symbol);
  }, []);

  const handleInspectMarketChart = useCallback(
    (symbol: string) => {
      setSelectedMarketSymbol(symbol);
      setActiveRoute('markets-charts');
    },
    [setSelectedMarketSymbol, setActiveRoute]
  );

  const handleRebalanceAll = useCallback(() => {
    executeRebalance('SOR');
  }, [executeRebalance]);

  const handleStopModalPropagation = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const exportHoldingsCsv = useCallback(() => {
    const escapeCsv = (val: string | number) => {
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Symbol',
      'Name',
      'Asset Class',
      'Exchange',
      'Mark Price (USD)',
      '24h Change (%)',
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

    const rows = filteredHoldings.map((h) =>
      [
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
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex-quant-holdings-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    pushToast(
      'Holdings CSV Exported',
      `Downloaded ${filteredHoldings.length} position${filteredHoldings.length === 1 ? '' : 's'} for external analysis.`,
      'secondary'
    );
  }, [filteredHoldings, pushToast]);

  const exportPortfolioPdf = useCallback(() => {
    if (isExportingPdf || holdings.length === 0) return;
    setIsExportingPdf(true);
    try {
      const filename = generatePortfolioPdfReport({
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
        filterLabel: classFilter,
      });

      pushToast(
        language === 'th' ? 'ส่งออกรายงาน PDF สำเร็จ' : 'Portfolio PDF Summary Downloaded',
        language === 'th'
          ? `บันทึกไฟล์ ${filename} เรียบร้อยแล้ว`
          : `Saved ${filename} with performance KPIs and asset allocation.`,
        'secondary'
      );
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unable to generate PDF document.';
      pushToast(
        language === 'th' ? 'ไม่สามารถสร้างรายงาน PDF ได้' : 'PDF Export Failed',
        detail,
        'tertiary'
      );
    } finally {
      setIsExportingPdf(false);
    }
  }, [
    isExportingPdf,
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
    classFilter,
    pushToast,
    language,
  ]);

  return (
    <div className="flex flex-col w-full px-4 lg:px-6 pt-5 pb-20 gap-5">
      <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[10.5px] uppercase tracking-widest text-primary font-semibold">
            {t.portfolio.eyebrow}
          </span>
          <h1 className="font-display text-[26px] font-bold text-on-surface mt-0.5">
            {t.portfolio.title}
          </h1>
          <p className="text-[12px] text-outline">
            {t.portfolio.totalNav}:{' '}
            <strong className="text-on-surface font-mono tabular-nums">
              ${totalNav.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>{' '}
            · {t.portfolio.unrealizedPnl}:{' '}
            <strong className="text-secondary font-mono tabular-nums">
              +${unrealizedPnlTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenDefaultAlerts}
            className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BellRing className="w-4 h-4 text-primary" />
            <span>{t.portfolio.priceAlerts}</span>
            <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">
              {armedAlertCount}
            </span>
          </button>
          <button
            type="button"
            disabled={filteredHoldings.length === 0}
            onClick={exportHoldingsCsv}
            className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-secondary" />
            <span>{t.portfolio.exportCsv}</span>
          </button>
          <button
            type="button"
            disabled={holdings.length === 0 || isExportingPdf}
            onClick={exportPortfolioPdf}
            className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4 text-primary" />
            <span>{isExportingPdf ? t.portfolio.exportingPdf : t.portfolio.exportPdf}</span>
          </button>
          <button
            type="button"
            onClick={resetSandbox}
            className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.portfolio.resetSandbox}</span>
          </button>
          <button
            type="button"
            onClick={handleRebalanceAll}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{t.portfolio.rebalanceAll}</span>
          </button>
        </div>
      </div>

      {/* Real-Time P&L Trend & Contribution Analytics (Recharts) */}
      <PortfolioPnlChart
        pnlHistory={pnlHistory}
        holdings={holdings}
        unrealizedPnlTotal={unrealizedPnlTotal}
        liveFeedEnabled={liveFeedEnabled}
        onToggleLiveFeed={handleToggleLiveFeed}
      />

      {/* Memoized Filter Bar & Holdings Table */}
      <PortfolioHoldingsTable
        filteredHoldings={filteredHoldings}
        totalHoldingsCount={holdings.length}
        targetTotal={targetTotal}
        classFilter={classFilter}
        searchQuery={portfolioSearchQuery}
        selectedTradeSymbol={selectedTradeSymbol}
        armedAlertsBySymbol={armedAlertsBySymbol}
        copy={t.portfolio}
        onClassFilterChange={setClassFilter}
        onSearchQueryChange={setPortfolioSearchQuery}
        onSelectSymbol={handleSelectTradeSymbol}
        onInspectChart={handleInspectMarketChart}
        onTargetWeightChange={updateHoldingTargetWeight}
        onOpenQuickTrade={handleOpenQuickTradeForSymbol}
        onOpenAlerts={handleOpenAlertsForSymbol}
      />

      {/* Floating Quick Trade Overlay Button */}
      <button
        type="button"
        onClick={handleOpenQuickTradeOverlay}
        aria-label={t.portfolio.quickTradeBtn}
        className="fixed bottom-5 left-5 lg:left-[17.5rem] z-40 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary hover:bg-secondary-fixed text-on-secondary font-bold text-[12.5px] shadow-[0_8px_28px_rgba(78,222,163,0.35)] transition-all cursor-pointer active:scale-[0.98]"
      >
        <Zap className="w-4 h-4" />
        <span>{t.portfolio.quickTradeBtn}</span>
        {selectedTradeHolding && (
          <span className="px-1.5 py-0.5 rounded bg-on-secondary/15 font-mono text-[10.5px]">
            {selectedTradeHolding.symbol} · $
            {selectedTradeHolding.price.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        )}
      </button>

      {/* Quick Trade Execution Modal */}
      <QuickTradeModal
        isOpen={quickTradeOpen}
        initialSymbol={selectedTradeSymbol}
        onClose={handleCloseQuickTradeModal}
        onSymbolChange={handleSelectTradeSymbol}
      />

      {/* Price Alerts Modal */}
      {alertsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={handleCloseAlertsModal}
        >
          <div
            className="w-full max-w-xl relative"
            onClick={handleStopModalPropagation}
          >
            <PriceAlertsPanel
              defaultSymbol={alertModalSymbol}
              onClose={handleCloseAlertsModal}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const PortfolioView = React.memo(PortfolioViewBase);
PortfolioView.displayName = 'PortfolioView';
