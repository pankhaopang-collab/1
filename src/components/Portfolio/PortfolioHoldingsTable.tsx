import React, { useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { ComputedHolding } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';
import { AssetClass } from '../../types/workstation';
import { WorkstationCopy } from '../../i18n/translations';
import { HoldingsTableRow } from './HoldingsTableRow';

const CLASS_FILTERS: readonly ('ALL' | AssetClass)[] = [
  'ALL',
  'Equity',
  'Crypto',
  'Treasury / Yield',
  'Commodity',
];

interface PortfolioHoldingsTableProps {
  filteredHoldings: ComputedHolding[];
  totalHoldingsCount: number;
  targetTotal: number;
  classFilter: 'ALL' | AssetClass;
  searchQuery: string;
  selectedTradeSymbol: string;
  armedAlertsBySymbol: ReadonlyMap<string, number>;
  copy: WorkstationCopy['portfolio'];
  onClassFilterChange: (cls: 'ALL' | AssetClass) => void;
  onSearchQueryChange: (query: string) => void;
  onSelectSymbol: (symbol: string) => void;
  onInspectChart: (symbol: string) => void;
  onTargetWeightChange: (id: string, value: number) => void;
  onOpenQuickTrade: (symbol: string) => void;
  onOpenAlerts: (symbol: string) => void;
}

const PortfolioHoldingsTableBase: React.FC<PortfolioHoldingsTableProps> = ({
  filteredHoldings,
  totalHoldingsCount,
  targetTotal,
  classFilter,
  searchQuery,
  selectedTradeSymbol,
  armedAlertsBySymbol,
  copy,
  onClassFilterChange,
  onSearchQueryChange,
  onSelectSymbol,
  onInspectChart,
  onTargetWeightChange,
  onOpenQuickTrade,
  onOpenAlerts,
}) => {
  const handleSearchInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onSearchQueryChange(e.target.value);
    },
    [onSearchQueryChange]
  );

  const handleClearSearch = useCallback(() => {
    onSearchQueryChange('');
  }, [onSearchQueryChange]);

  return (
    <>
      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-surface-container-lowest p-1 rounded-lg overflow-x-auto">
          {CLASS_FILTERS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => onClassFilterChange(cls)}
              className={`px-3 py-1.5 rounded text-[12px] whitespace-nowrap cursor-pointer transition-colors ${
                classFilter === cls
                  ? 'bg-surface-container-high text-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {cls === 'ALL' ? copy.allHoldings : cls}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/25 rounded-lg px-3 py-1.5 sm:w-64">
          <Search className="w-4 h-4 text-outline shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchInputChange}
            placeholder={copy.searchPlaceholder}
            className="bg-transparent text-[12.5px] text-on-surface w-full focus:outline-none placeholder:text-outline/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear filter"
              className="text-outline hover:text-on-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-surface-container-low rounded-xl border border-outline-variant/15 overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider">
                <th className="py-3 px-4">{copy.cols.asset}</th>
                <th className="py-3 px-3">{copy.cols.class}</th>
                <th className="py-3 px-3 text-right">{copy.cols.markPrice}</th>
                <th className="py-3 px-3 text-right">{copy.cols.change24h}</th>
                <th className="py-3 px-3 text-right">{copy.cols.quantity}</th>
                <th className="py-3 px-3 text-right">{copy.cols.marketValue}</th>
                <th className="py-3 px-3 text-right">{copy.cols.currentPct}</th>
                <th className="py-3 px-3 text-right">{copy.cols.targetPct}</th>
                <th className="py-3 px-3 text-right">{copy.cols.drift}</th>
                <th className="py-3 px-3 text-right">{copy.cols.unrealizedPnl}</th>
                <th className="py-3 px-4 text-center">
                  {copy.cols.trade} / {copy.cols.alert}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {filteredHoldings.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-outline">
                    No holdings match your current filter.
                  </td>
                </tr>
              ) : (
                filteredHoldings.map((h) => (
                  <HoldingsTableRow
                    key={h.id}
                    holding={h}
                    isSelected={h.symbol === selectedTradeSymbol}
                    armedAlertCount={armedAlertsBySymbol.get(h.symbol) ?? 0}
                    hasMarketChart={Boolean(MARKET_INSTRUMENTS[h.symbol])}
                    tradeLabel={copy.cols.trade}
                    onSelectSymbol={onSelectSymbol}
                    onInspectChart={onInspectChart}
                    onTargetWeightChange={onTargetWeightChange}
                    onOpenQuickTrade={onOpenQuickTrade}
                    onOpenAlerts={onOpenAlerts}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 bg-surface-container-lowest border-t border-outline-variant/15 flex items-center justify-between text-[11.5px] text-outline">
          <span>
            {copy.showingPrefix} {filteredHoldings.length} {copy.showingMid}{' '}
            {totalHoldingsCount} {copy.showingSuffix}
          </span>
          <span className="font-mono">
            {copy.allocatedTarget}:{' '}
            <strong
              className={
                Math.abs(targetTotal - 100) < 0.2 ? 'text-secondary' : 'text-error'
              }
            >
              {targetTotal.toFixed(1)}%
            </strong>
          </span>
        </div>
      </div>
    </>
  );
};

export const PortfolioHoldingsTable = React.memo(PortfolioHoldingsTableBase);
PortfolioHoldingsTable.displayName = 'PortfolioHoldingsTable';
