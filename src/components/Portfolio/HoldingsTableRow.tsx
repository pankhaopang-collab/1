import React, { useCallback } from 'react';
import { TrendingUp, TrendingDown, Zap, BellPlus, BarChart2 } from 'lucide-react';
import { ComputedHolding } from '../../context/WorkstationContext';

export interface HoldingsTableRowProps {
  holding: ComputedHolding;
  isSelected: boolean;
  armedAlertCount: number;
  hasMarketChart: boolean;
  tradeLabel: string;
  onSelectSymbol: (symbol: string) => void;
  onInspectChart: (symbol: string) => void;
  onTargetWeightChange: (id: string, value: number) => void;
  onOpenQuickTrade: (symbol: string) => void;
  onOpenAlerts: (symbol: string) => void;
}

const HoldingsTableRowBase: React.FC<HoldingsTableRowProps> = ({
  holding: h,
  isSelected,
  armedAlertCount,
  hasMarketChart,
  tradeLabel,
  onSelectSymbol,
  onInspectChart,
  onTargetWeightChange,
  onOpenQuickTrade,
  onOpenAlerts,
}) => {
  const pos24 = h.change24h >= 0;
  const posPnl = h.unrealizedPnl >= 0;

  const handleRowClick = useCallback(() => {
    if (h.symbol !== 'USD YIELD') {
      onSelectSymbol(h.symbol);
    }
  }, [h.symbol, onSelectSymbol]);

  const handleInspectChart = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onInspectChart(h.symbol);
    },
    [h.symbol, onInspectChart]
  );

  const handleStopPropagation = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleTargetChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onTargetWeightChange(h.id, parseFloat(e.target.value) || 0);
    },
    [h.id, onTargetWeightChange]
  );

  const handleQuickTradeClick = useCallback(() => {
    onOpenQuickTrade(h.symbol);
  }, [h.symbol, onOpenQuickTrade]);

  const handleAlertClick = useCallback(() => {
    onOpenAlerts(h.symbol);
  }, [h.symbol, onOpenAlerts]);

  return (
    <tr
      onClick={handleRowClick}
      className={`transition-colors cursor-pointer ${
        isSelected
          ? 'bg-primary/8 hover:bg-primary/12'
          : 'hover:bg-surface-container/60'
      }`}
    >
      <td className="py-3 px-4">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-on-surface">{h.symbol}</span>
          {hasMarketChart && (
            <button
              type="button"
              onClick={handleInspectChart}
              title={`Inspect ${h.symbol} live chart`}
              aria-label={`Inspect ${h.symbol} live chart`}
              className="p-0.5 rounded text-outline hover:text-primary cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="text-[11px] text-outline">
          {h.name} · {h.exchange}
        </div>
      </td>
      <td className="py-3 px-3 text-on-surface-variant">{h.assetClass}</td>
      <td className="py-3 px-3 text-right font-mono tabular-nums text-on-surface">
        ${h.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-3 px-3 text-right font-mono tabular-nums">
        <span
          className={`inline-flex items-center gap-0.5 ${
            pos24 ? 'text-secondary' : 'text-error'
          }`}
        >
          {pos24 ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {pos24 ? '+' : ''}
          {h.change24h.toFixed(2)}%
        </span>
      </td>
      <td className="py-3 px-3 text-right font-mono tabular-nums text-on-surface-variant">
        {h.shares >= 100
          ? h.shares.toLocaleString('en-US', { maximumFractionDigits: 2 })
          : h.shares.toFixed(4)}
      </td>
      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-on-surface">
        ${h.marketValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-3 px-3 text-right font-mono tabular-nums">
        {h.currentWeight.toFixed(2)}%
      </td>
      <td className="py-3 px-3 text-right" onClick={handleStopPropagation}>
        <input
          type="number"
          step={0.5}
          min={0}
          max={60}
          value={h.targetWeight}
          onChange={handleTargetChange}
          className="w-16 text-right bg-surface-container-lowest border border-outline-variant/30 rounded px-1.5 py-0.5 font-mono text-[12px] text-primary focus:outline-none focus:border-primary"
        />
      </td>
      <td
        className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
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
      <td
        className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
          posPnl ? 'text-secondary' : 'text-error'
        }`}
      >
        {posPnl ? '+' : '-'}$
        {Math.abs(h.unrealizedPnl).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </td>
      <td className="py-3 px-4 text-center" onClick={handleStopPropagation}>
        {h.symbol === 'USD YIELD' ? (
          <span className="text-[11px] text-outline/50">—</span>
        ) : (
          <div className="inline-flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={handleQuickTradeClick}
              title={`Quick Trade ${h.symbol}`}
              aria-label={`Quick Trade ${h.symbol}`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/15 hover:bg-primary/25 text-primary text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <Zap className="w-3 h-3" />
              <span>{tradeLabel}</span>
            </button>
            {h.assetClass !== 'Treasury / Yield' && (
              <button
                type="button"
                onClick={handleAlertClick}
                title={`Set price alert for ${h.symbol}`}
                aria-label={`Set price alert for ${h.symbol}`}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                  armedAlertCount > 0
                    ? 'bg-secondary/15 text-secondary hover:bg-secondary/25'
                    : 'bg-surface-container-lowest text-outline hover:text-primary hover:bg-surface-container-high'
                }`}
              >
                <BellPlus className="w-3.5 h-3.5" />
                {armedAlertCount > 0 && <span>{armedAlertCount}</span>}
              </button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
};

function areHoldingRowPropsEqual(
  prev: HoldingsTableRowProps,
  next: HoldingsTableRowProps
): boolean {
  const a = prev.holding;
  const b = next.holding;
  return (
    prev.isSelected === next.isSelected &&
    prev.armedAlertCount === next.armedAlertCount &&
    prev.hasMarketChart === next.hasMarketChart &&
    prev.tradeLabel === next.tradeLabel &&
    prev.onSelectSymbol === next.onSelectSymbol &&
    prev.onInspectChart === next.onInspectChart &&
    prev.onTargetWeightChange === next.onTargetWeightChange &&
    prev.onOpenQuickTrade === next.onOpenQuickTrade &&
    prev.onOpenAlerts === next.onOpenAlerts &&
    a.id === b.id &&
    a.price === b.price &&
    a.change24h === b.change24h &&
    a.shares === b.shares &&
    a.marketValue === b.marketValue &&
    a.currentWeight === b.currentWeight &&
    a.targetWeight === b.targetWeight &&
    a.driftPct === b.driftPct &&
    a.unrealizedPnl === b.unrealizedPnl &&
    a.status === b.status
  );
}

export const HoldingsTableRow = React.memo(HoldingsTableRowBase, areHoldingRowPropsEqual);
HoldingsTableRow.displayName = 'HoldingsTableRow';
