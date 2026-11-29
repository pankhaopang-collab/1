import React, { useCallback, useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ComputedHolding, useWorkstation } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';

interface HoldingDayImpact {
  holding: ComputedHolding;
  dailyDollarDelta: number;
}

function computeDailyDeltaUsd(holding: ComputedHolding): number {
  const ratio = 1 + holding.change24h / 100;
  if (ratio <= 0) return 0;
  const priorValue = holding.marketValue / ratio;
  return holding.marketValue - priorValue;
}

const formatUsd = (val: number, decimals = 2): string =>
  Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const PortfolioSnapshotWidgetBase: React.FC = () => {
  const {
    holdings,
    totalNav,
    language,
    setActiveRoute,
    setSelectedMarketSymbol,
    setPortfolioSearchQuery,
  } = useWorkstation();

  const isThai = language === 'th';

  const {
    dailyDollarChange,
    dailyPctChange,
    advancersCount,
    declinersCount,
    cashReservePct,
    topGainer,
    topLoser,
  } = useMemo(() => {
    if (holdings.length === 0) {
      return {
        dailyDollarChange: 0,
        dailyPctChange: 0,
        advancersCount: 0,
        declinersCount: 0,
        cashReservePct: 0,
        topGainer: null as HoldingDayImpact | null,
        topLoser: null as HoldingDayImpact | null,
      };
    }

    let totalDelta = 0;
    let totalPriorNav = 0;
    let advancers = 0;
    let decliners = 0;
    let cashPct = 0;

    const marketSleeves: HoldingDayImpact[] = [];

    for (const h of holdings) {
      const deltaUsd = computeDailyDeltaUsd(h);
      totalDelta += deltaUsd;
      totalPriorNav += h.marketValue - deltaUsd;

      if (h.assetClass === 'Treasury / Yield') {
        cashPct += h.currentWeight;
      } else {
        if (h.change24h >= 0) advancers += 1;
        else decliners += 1;
      }

      if (h.symbol !== 'USD YIELD') {
        marketSleeves.push({ holding: h, dailyDollarDelta: deltaUsd });
      }
    }

    const sortedByChange = [...marketSleeves].sort(
      (a, b) => b.holding.change24h - a.holding.change24h
    );

    const gainer = sortedByChange[0] ?? null;
    const loser =
      sortedByChange.length > 1
        ? sortedByChange[sortedByChange.length - 1]
        : sortedByChange[0] ?? null;

    const pct = totalPriorNav > 0 ? (totalDelta / totalPriorNav) * 100 : 0;

    return {
      dailyDollarChange: totalDelta,
      dailyPctChange: pct,
      advancersCount: advancers,
      declinersCount: decliners,
      cashReservePct: cashPct,
      topGainer: gainer,
      topLoser: loser,
    };
  }, [holdings]);

  const handleOpenPortfolio = useCallback(() => {
    setPortfolioSearchQuery('');
    setActiveRoute('portfolio-holdings');
  }, [setPortfolioSearchQuery, setActiveRoute]);

  const handleInspectHolding = useCallback(
    (symbol: string) => {
      if (MARKET_INSTRUMENTS[symbol]) {
        setSelectedMarketSymbol(symbol);
        setActiveRoute('markets-charts');
      } else {
        setPortfolioSearchQuery(symbol);
        setActiveRoute('portfolio-holdings');
      }
    },
    [setSelectedMarketSymbol, setActiveRoute, setPortfolioSearchQuery]
  );

  const isDayPositive = dailyDollarChange >= 0;
  const gainerPos = (topGainer?.holding.change24h ?? 0) >= 0;
  const loserNeg = (topLoser?.holding.change24h ?? 0) < 0;

  return (
    <section
      aria-label={isThai ? 'สรุปภาพรวมพอร์ตประจำวัน' : 'Portfolio Snapshot'}
      className="w-full bg-surface-container-low rounded-xl p-4 border border-outline-variant/15 flex flex-col gap-3.5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 min-w-0">
            <h2 className="font-display text-[15.5px] font-semibold text-on-surface whitespace-nowrap">
              {isThai ? 'สรุปพอร์ตประจำวัน' : 'Portfolio Snapshot'}
            </h2>
            <span className="text-[11.5px] text-outline truncate">
              {isThai
                ? `ภาพรวมระหว่างวัน · ${holdings.length} สินทรัพย์ภายใต้การบริหาร`
                : `24h Intraday Summary · ${holdings.length} Active Sleeves`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenPortfolio}
          className="text-[12px] font-medium text-primary hover:text-primary-fixed transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
        >
          <span>{isThai ? 'ดูพอร์ตทั้งหมด' : 'View Portfolio'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4-Column Snapshot Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Cell 1: Total AUM */}
        <div className="bg-surface-container-lowest rounded-lg p-3.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-outline font-medium">
            <span>{isThai ? 'มูลค่าสินทรัพย์สุทธิ (AUM)' : 'Total AUM'}</span>
            <span className="font-mono tabular-nums text-on-surface-variant">USD</span>
          </div>
          <div className="font-mono text-[22px] leading-tight font-bold text-on-surface tabular-nums">
            ${formatUsd(totalNav)}
          </div>
          <div className="text-[11px] text-on-surface-variant flex items-center gap-1.5 tabular-nums">
            <span>
              {isThai ? 'สำรองเงินสด/พันธบัตร' : 'Yield Reserve'}{' '}
              <strong className="font-mono text-on-surface">{cashReservePct.toFixed(1)}%</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {holdings.length} {isThai ? 'รายการ' : 'sleeves'}
            </span>
          </div>
        </div>

        {/* Cell 2: Daily Change */}
        <div className="bg-surface-container-lowest rounded-lg p-3.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-outline font-medium">
            <span>{isThai ? 'ผลตอบแทนรายวัน (24 ชม.)' : 'Daily Change (24h)'}</span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums ${
                isDayPositive ? 'text-secondary' : 'text-error'
              }`}
            >
              {isDayPositive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {isDayPositive ? '+' : ''}
              {dailyPctChange.toFixed(2)}%
            </span>
          </div>
          <div
            className={`font-mono text-[22px] leading-tight font-bold tabular-nums ${
              isDayPositive ? 'text-secondary' : 'text-error'
            }`}
          >
            {isDayPositive ? '+' : '-'}${formatUsd(dailyDollarChange)}
          </div>
          <div className="text-[11px] text-on-surface-variant flex items-center gap-1.5 tabular-nums">
            <span className="text-secondary font-medium">
              {advancersCount} {isThai ? 'บวก' : 'up'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={declinersCount > 0 ? 'text-error font-medium' : 'text-outline'}>
              {declinersCount} {isThai ? 'ลบ' : 'down'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{isThai ? 'Mark-to-Market' : 'Mark-to-Market'}</span>
          </div>
        </div>

        {/* Cell 3: Top Gainer */}
        {topGainer ? (
          <button
            type="button"
            onClick={() => handleInspectHolding(topGainer.holding.symbol)}
            className="bg-surface-container-lowest hover:bg-surface-container rounded-lg p-3.5 flex flex-col justify-between gap-1.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-outline font-medium w-full">
              <span>{isThai ? 'สินทรัพย์บวกสูงสุด' : 'Top Gainer (24h)'}</span>
              <span
                className={`inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums ${
                  gainerPos ? 'text-secondary' : 'text-error'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {gainerPos ? '+' : ''}
                {topGainer.holding.change24h.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 w-full">
              <span className="font-display text-[20px] leading-tight font-bold text-on-surface truncate">
                {topGainer.holding.symbol}
              </span>
              <span
                className={`font-mono text-[13px] font-semibold tabular-nums shrink-0 ${
                  topGainer.dailyDollarDelta >= 0 ? 'text-secondary' : 'text-error'
                }`}
              >
                {topGainer.dailyDollarDelta >= 0 ? '+' : '-'}$
                {formatUsd(topGainer.dailyDollarDelta, 0)}
              </span>
            </div>
            <div className="text-[11px] text-on-surface-variant flex items-center justify-between gap-2 w-full">
              <span className="truncate">{topGainer.holding.name}</span>
              <span className="font-mono tabular-nums shrink-0 text-outline">
                ${formatUsd(topGainer.holding.price)}
              </span>
            </div>
          </button>
        ) : (
          <div className="bg-surface-container-lowest rounded-lg p-3.5 flex items-center justify-center text-[12px] text-outline">
            {isThai ? 'ไม่มีข้อมูลสินทรัพย์' : 'No active holdings'}
          </div>
        )}

        {/* Cell 4: Top Loser */}
        {topLoser ? (
          <button
            type="button"
            onClick={() => handleInspectHolding(topLoser.holding.symbol)}
            className="bg-surface-container-lowest hover:bg-surface-container rounded-lg p-3.5 flex flex-col justify-between gap-1.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-outline font-medium w-full">
              <span>
                {loserNeg
                  ? isThai
                    ? 'สินทรัพย์อ่อนตัวสุด'
                    : 'Top Loser (24h)'
                  : isThai
                  ? 'ปรับขึ้นน้อยสุด (24 ชม.)'
                  : 'Lowest Mover (24h)'}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 font-mono font-semibold tabular-nums ${
                  loserNeg ? 'text-error' : 'text-on-surface-variant'
                }`}
              >
                {loserNeg ? (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                )}
                {topLoser.holding.change24h >= 0 ? '+' : ''}
                {topLoser.holding.change24h.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 w-full">
              <span className="font-display text-[20px] leading-tight font-bold text-on-surface truncate">
                {topLoser.holding.symbol}
              </span>
              <span
                className={`font-mono text-[13px] font-semibold tabular-nums shrink-0 ${
                  topLoser.dailyDollarDelta < 0 ? 'text-error' : 'text-on-surface-variant'
                }`}
              >
                {topLoser.dailyDollarDelta >= 0 ? '+' : '-'}$
                {formatUsd(topLoser.dailyDollarDelta, 0)}
              </span>
            </div>
            <div className="text-[11px] text-on-surface-variant flex items-center justify-between gap-2 w-full">
              <span className="truncate">{topLoser.holding.name}</span>
              <span className="font-mono tabular-nums shrink-0 text-outline">
                ${formatUsd(topLoser.holding.price)}
              </span>
            </div>
          </button>
        ) : (
          <div className="bg-surface-container-lowest rounded-lg p-3.5 flex items-center justify-center text-[12px] text-outline">
            {isThai ? 'ไม่มีข้อมูลสินทรัพย์' : 'No active holdings'}
          </div>
        )}
      </div>
    </section>
  );
};

export const PortfolioSnapshotWidget = React.memo(PortfolioSnapshotWidgetBase);
PortfolioSnapshotWidget.displayName = 'PortfolioSnapshotWidget';
