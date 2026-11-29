import React, { useMemo, useState } from 'react';
import { Activity, TrendingUp, Shield } from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';

type VolWindow = '1Y' | '1M';

// Baseline annualized std dev (%) for sleeves without candle history in MARKET_INSTRUMENTS
const BASE_SIGMA_1Y: Record<string, number> = {
  QQQ: 19.8,
  MSFT: 22.4,
  GLD: 13.6,
  AVAX: 64.5,
  LINK: 56.2,
  'USD YIELD': 0.9,
  SGOV: 1.1,
};

function computeAnnualizedStdDevPct(closes: number[], periodsPerYear: number): number {
  if (closes.length < 3) return 0;
  const logReturns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const prev = closes[i - 1];
    const curr = closes[i];
    if (prev > 0 && curr > 0) {
      logReturns.push(Math.log(curr / prev));
    }
  }
  if (logReturns.length < 2) return 0;
  const mean = logReturns.reduce((acc, r) => acc + r, 0) / logReturns.length;
  const variance =
    logReturns.reduce((acc, r) => acc + (r - mean) * (r - mean), 0) /
    (logReturns.length - 1);
  const stdDev = Math.sqrt(variance);
  return stdDev * Math.sqrt(periodsPerYear) * 100;
}

export const VolatilityMetricCard: React.FC = () => {
  const { holdings, language, setSelectedMarketSymbol, setActiveRoute } = useWorkstation();
  const [windowMode, setWindowMode] = useState<VolWindow>('1Y');
  const isThai = language === 'th';

  const { marketSigma, portfolioTopSigma, volRatio, spreadPct, rows, maxAxisSigma } =
    useMemo(() => {
      // 15 step intervals per candle array; 1Y has 15 intervals/year, 1M scales by ~12 months/year
      const periodsPerYear = windowMode === '1Y' ? 15 : 180;

      const spyCandles = MARKET_INSTRUMENTS.SPY.candlesByTimeframe[windowMode].map(
        (c) => c.close
      );
      const spyTickAdjust = Math.abs(
        (holdings.find((h) => h.symbol === 'SPY')?.change24h ?? 0.38) - 0.38
      ) * 0.45;
      const computedMarketSigma = Number(
        (computeAnnualizedStdDevPct(spyCandles, periodsPerYear) + spyTickAdjust).toFixed(1)
      );

      // Top 5 holdings by current portfolio weight
      const topHoldings = [...holdings]
        .sort((a, b) => b.currentWeight - a.currentWeight)
        .slice(0, 5);

      const enriched = topHoldings.map((h) => {
        const inst = MARKET_INSTRUMENTS[h.symbol];
        let sigmaAnn: number;
        if (inst) {
          const closes = inst.candlesByTimeframe[windowMode].map((c) => c.close);
          const liveDeltaScale = Math.abs(h.change24h - inst.change24h) * 0.65;
          sigmaAnn = computeAnnualizedStdDevPct(closes, periodsPerYear) + liveDeltaScale;
        } else {
          const base = BASE_SIGMA_1Y[h.symbol] ?? 18.0;
          const windowMultiplier = windowMode === '1M' ? 1.08 : 1.0;
          sigmaAnn = base * windowMultiplier + Math.abs(h.change24h) * 0.35;
        }
        const roundedSigma = Number(sigmaAnn.toFixed(1));
        return {
          id: h.id,
          symbol: h.symbol,
          assetClass: h.assetClass,
          weight: h.currentWeight,
          sigmaAnn: roundedSigma,
          vsMarket: Number((roundedSigma - computedMarketSigma).toFixed(1)),
          clickable: Boolean(MARKET_INSTRUMENTS[h.symbol]),
        };
      });

      const weightSum = enriched.reduce((acc, r) => acc + r.weight, 0);
      const weightedPortfolioSigma =
        weightSum > 0
          ? Number(
              (
                enriched.reduce((acc, r) => acc + r.sigmaAnn * r.weight, 0) / weightSum
              ).toFixed(1)
            )
          : 0;

      const ratio =
        computedMarketSigma > 0
          ? Number((weightedPortfolioSigma / computedMarketSigma).toFixed(2))
          : 1;
      const spread = Number((weightedPortfolioSigma - computedMarketSigma).toFixed(1));
      const axisMax = Math.max(
        50,
        ...enriched.map((r) => r.sigmaAnn),
        computedMarketSigma * 1.4
      );

      return {
        marketSigma: computedMarketSigma,
        portfolioTopSigma: weightedPortfolioSigma,
        volRatio: ratio,
        spreadPct: spread,
        rows: enriched,
        maxAxisSigma: axisMax,
      };
    }, [holdings, windowMode]);

  const regimeBadge =
    volRatio >= 1.9
      ? {
          label: isThai ? 'ความผันผวนสูงกว่าตลาด' : 'Elevated vs Market',
          cls: 'bg-tertiary/15 text-tertiary border-tertiary/30',
        }
      : volRatio >= 1.25
      ? {
          label: isThai ? 'ความเสี่ยงสมดุล' : 'Balanced Growth Vol',
          cls: 'bg-primary/15 text-primary border-primary/30',
        }
      : {
          label: isThai ? 'ผันผวนต่ำกว่าตลาด' : 'Defensive Dispersion',
          cls: 'bg-secondary/15 text-secondary border-secondary/30',
        };

  const marketMarkerPct = Math.min(96, Math.max(4, (marketSigma / maxAxisSigma) * 100));

  return (
    <div className="bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col gap-3 border border-outline-variant/15">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-display text-[14.5px] font-semibold text-on-surface truncate">
              {isThai ? 'ความผันผวนพอร์ต (σ รายปี)' : 'Annualized Volatility (σ)'}
            </span>
            <span className="text-[10px] text-outline truncate">
              {isThai
                ? 'ส่วนเบี่ยงเบนมาตรฐาน Top 5 เทียบตลาด (SPY)'
                : 'Top-5 Holdings Std Dev vs Broader Market'}
            </span>
          </div>
        </div>

        {/* Window Switcher */}
        <div className="flex items-center bg-surface-container-lowest p-0.5 rounded-lg border border-outline-variant/20 shrink-0">
          {(['1Y', '1M'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowMode(w)}
              className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-semibold cursor-pointer transition-colors ${
                windowMode === w
                  ? 'bg-surface-container-high text-primary'
                  : 'text-outline hover:text-on-surface'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* Portfolio vs Market Comparison Pods */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-surface-container-lowest rounded-lg p-2.5 flex flex-col gap-0.5">
          <span className="text-[9.5px] uppercase tracking-wider text-outline font-semibold">
            {isThai ? 'Top 5 พอร์ต' : 'Top-5 Holdings'}
          </span>
          <span className="font-mono text-[16px] font-bold text-primary tabular-nums">
            {portfolioTopSigma.toFixed(1)}%
          </span>
          <span className="text-[9.5px] text-on-surface-variant font-mono">
            {volRatio.toFixed(2)}x S&amp;P
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-lg p-2.5 flex flex-col gap-0.5">
          <span className="text-[9.5px] uppercase tracking-wider text-outline font-semibold">
            {isThai ? 'ตลาดรวม (SPY)' : 'Broader Market'}
          </span>
          <span className="font-mono text-[16px] font-bold text-secondary tabular-nums">
            {marketSigma.toFixed(1)}%
          </span>
          <span className="text-[9.5px] text-on-surface-variant font-mono">S&amp;P 500 σ</span>
        </div>

        <div className="bg-surface-container-lowest rounded-lg p-2.5 flex flex-col gap-0.5">
          <span className="text-[9.5px] uppercase tracking-wider text-outline font-semibold">
            {isThai ? 'ส่วนต่าง σ' : 'Vol Spread'}
          </span>
          <span
            className={`font-mono text-[16px] font-bold tabular-nums ${
              spreadPct >= 0 ? 'text-tertiary' : 'text-secondary'
            }`}
          >
            {spreadPct >= 0 ? '+' : ''}
            {spreadPct.toFixed(1)}%
          </span>
          <span className="text-[9.5px] text-on-surface-variant truncate">
            {windowMode === '1Y'
              ? isThai
                ? 'กรอบ 252 วัน'
                : '252d Ann.'
              : isThai
              ? 'กรอบ 30 วัน'
              : '30d Ann.'}
          </span>
        </div>
      </div>

      {/* Benchmark Legend + Regime Pill */}
      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="w-3 border-t-2 border-dashed border-secondary inline-block" />
          <span>
            {isThai ? 'เส้นอ้างอิงตลาด (SPY):' : 'Market Benchmark:'}{' '}
            <strong className="font-mono text-secondary">{marketSigma.toFixed(1)}%</strong>
          </span>
        </span>
        <span
          className={`px-2 py-0.5 rounded border text-[9.5px] font-semibold shrink-0 ${regimeBadge.cls}`}
        >
          {regimeBadge.label}
        </span>
      </div>

      {/* Per-Holding Annualized Std Dev Bars */}
      <div className="flex flex-col gap-2">
        {rows.map((row) => {
          const barPct = Math.min(100, Math.max(3, (row.sigmaAnn / maxAxisSigma) * 100));
          const aboveMarket = row.sigmaAnn > marketSigma;
          const barColor =
            row.symbol === 'USD YIELD'
              ? 'bg-secondary/75'
              : row.vsMarket > 25
              ? 'bg-tertiary'
              : aboveMarket
              ? 'bg-primary'
              : 'bg-secondary';

          return (
            <button
              key={row.id}
              type="button"
              onClick={() => {
                if (row.clickable) {
                  setSelectedMarketSymbol(row.symbol);
                  setActiveRoute('markets-charts');
                } else {
                  setActiveRoute('portfolio-holdings');
                }
              }}
              className="w-full text-left bg-surface-container-lowest/75 hover:bg-surface-container rounded-lg px-2.5 py-2 transition-colors cursor-pointer flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-on-surface">{row.symbol}</span>
                  <span className="text-[10px] text-outline font-mono">
                    {row.weight.toFixed(1)}% wt
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                  <span
                    className={`text-[10px] ${
                      row.vsMarket > 0 ? 'text-tertiary' : 'text-secondary'
                    }`}
                  >
                    {row.vsMarket >= 0 ? '+' : ''}
                    {row.vsMarket.toFixed(1)}% vs SPY
                  </span>
                  <span className="font-bold text-on-surface">{row.sigmaAnn.toFixed(1)}%</span>
                </div>
              </div>

              <div className="relative w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${barPct}%` }}
                />
                <div
                  title={`SPY Benchmark: ${marketSigma.toFixed(1)}%`}
                  className="absolute top-0 bottom-0 w-0.5 bg-secondary shadow-[0_0_6px_rgba(78,222,163,0.9)]"
                  style={{ left: `${marketMarkerPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="flex items-center justify-between text-[10px] text-outline pt-0.5">
        <span className="flex items-center gap-1">
          <Shield className="w-3 h-3 text-secondary" />
          {isThai
            ? 'ลดทอนความเสี่ยงโดย Treasury Sleeve'
            : 'Treasury buffer dampens top-5 σ dispersion'}
        </span>
        <span className="flex items-center gap-1 text-primary font-mono">
          <TrendingUp className="w-3 h-3" />
          {isThai ? 'คลิกเพื่อดูกราฟ' : 'Click sleeve to inspect'}
        </span>
      </div>
    </div>
  );
};
