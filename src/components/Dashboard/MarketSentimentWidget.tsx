import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Eye,
  Plus,
  Check,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';

interface SentimentAssetItem {
  symbol: string;
  sentiment: 'BULLISH' | 'NEUTRAL' | 'BEARISH';
  score: number;
  trend24h: 'IMPROVING' | 'STEADY' | 'COOLING';
  catalyst: string;
  hourlyTrend: number[];
}

interface MarketSentimentData {
  overallRegime: 'BULLISH' | 'NEUTRAL' | 'CAUTIOUS' | 'RISK-OFF';
  compositeScore: number;
  dailySummary: string;
  assets: SentimentAssetItem[];
}

const DEFAULT_WATCHED = ['NVDA', 'BTC', 'ETH', 'SOL'];

export const MarketSentimentWidget: React.FC = () => {
  const {
    holdings,
    language,
    setSelectedMarketSymbol,
    setPortfolioSearchQuery,
    setActiveRoute,
  } = useWorkstation();

  const [watchedSymbols, setWatchedSymbols] = useState<string[]>(DEFAULT_WATCHED);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] = useState<MarketSentimentData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const watchableHoldings = useMemo(
    () => holdings.filter((h) => h.assetClass !== 'Treasury / Yield'),
    [holdings]
  );

  const watchedHoldings = useMemo(
    () =>
      watchedSymbols
        .map((sym) => holdings.find((h) => h.symbol === sym))
        .filter((h): h is NonNullable<typeof h> => Boolean(h)),
    [watchedSymbols, holdings]
  );

  const watchedKey = watchedSymbols.join(',');

  const fetchSentiment = useCallback(async () => {
    if (watchedHoldings.length === 0) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/market-sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          watchedAssets: watchedHoldings.map((h) => ({
            symbol: h.symbol,
            name: h.name,
            assetClass: h.assetClass,
            price: h.price,
            change24h: h.change24h,
            currentWeight: h.currentWeight,
            status: h.status,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Failed to load sentiment (${response.status})`);
      }

      setData(payload as MarketSentimentData);
      const now = new Date();
      setLastUpdated(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate daily AI sentiment summary.'
      );
    } finally {
      setLoading(false);
    }
  }, [watchedHoldings, language]);

  useEffect(() => {
    fetchSentiment();
    // Re-run when watched asset list or language switches; avoid re-running on every 4s price tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedKey, language]);

  const toggleWatchSymbol = (sym: string) => {
    setWatchedSymbols((prev) => {
      if (prev.includes(sym)) {
        if (prev.length <= 1) return prev; // keep at least 1 watched asset
        return prev.filter((s) => s !== sym);
      }
      if (prev.length >= 6) {
        return [...prev.slice(1), sym];
      }
      return [...prev, sym];
    });
  };

  const handleOpenAsset = (symbol: string) => {
    if (MARKET_INSTRUMENTS[symbol]) {
      setSelectedMarketSymbol(symbol);
      setActiveRoute('markets-charts');
    } else {
      setPortfolioSearchQuery(symbol);
      setActiveRoute('portfolio-holdings');
    }
  };

  const renderSparkline = (points: number[], tone: 'BULLISH' | 'NEUTRAL' | 'BEARISH') => {
    const safe = points && points.length >= 2 ? points : [50, 52, 51, 54, 53, 55];
    const width = 76;
    const height = 22;
    const coords = safe.map((val, idx) => {
      const x = (idx / (safe.length - 1)) * width;
      const clamped = Math.max(5, Math.min(95, val));
      const y = height - ((clamped - 5) / 90) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const stroke =
      tone === 'BULLISH' ? '#4edea3' : tone === 'BEARISH' ? '#ffb3ad' : '#4cd7f6';

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0">
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords.join(' ')}
        />
      </svg>
    );
  };

  const isThai = language === 'th';
  const regimeBadgeClass =
    data?.overallRegime === 'BULLISH'
      ? 'bg-secondary/15 text-secondary'
      : data?.overallRegime === 'RISK-OFF'
      ? 'bg-error-container/35 text-error'
      : data?.overallRegime === 'CAUTIOUS'
      ? 'bg-tertiary/15 text-tertiary'
      : 'bg-primary/15 text-primary';

  return (
    <div className="bg-surface-container-low rounded-xl p-4 shadow-md flex flex-col gap-3 border border-outline-variant/15 relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <div className="flex flex-col">
            <h2 className="font-display text-[15.5px] font-semibold text-on-surface leading-tight">
              {isThai ? 'สรุปความเชื่อมั่นตลาดรายวัน (AI)' : 'Market Sentiment'}
            </h2>
            <span className="text-[10.5px] text-outline">
              {isThai
                ? 'วิเคราะห์แนวโน้มความเชื่อมั่นสินทรัพย์ที่ติดตาม'
                : 'AI-powered daily sentiment trends for watched assets'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className="px-2 py-1 rounded-lg bg-surface-container-high hover:bg-surface-bright text-[11px] text-on-surface-variant hover:text-on-surface flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3 h-3 text-primary" />
            <span>
              {isThai ? `ติดตาม (${watchedSymbols.length})` : `Watchlist (${watchedSymbols.length})`}
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={fetchSentiment}
            title={isThai ? 'อัปเดตบทวิเคราะห์ AI' : 'Refresh AI sentiment'}
            className="p-1.5 rounded-lg bg-surface-container-high hover:bg-surface-bright text-primary cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Watchlist Selector Popover */}
      {pickerOpen && (
        <div className="bg-surface-container-lowest border border-outline-variant/25 rounded-lg p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[10.5px] text-outline">
            <span>
              {isThai
                ? 'เลือกสินทรัพย์ที่ติดตามสูงสุด 6 รายการ:'
                : 'Select up to 6 top-watched assets:'}
            </span>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="text-primary hover:underline cursor-pointer"
            >
              {isThai ? 'เสร็จสิ้น' : 'Done'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {watchableHoldings.map((h) => {
              const selected = watchedSymbols.includes(h.symbol);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => toggleWatchSymbol(h.symbol)}
                  className={`px-2 py-1 rounded text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-primary/20 text-primary border border-primary/40 font-semibold'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {selected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  <span>{h.symbol}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="bg-error-container/25 border border-error/40 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2 text-[11.5px] text-error">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={fetchSentiment}
            className="px-2 py-1 rounded bg-surface-container-high text-on-surface text-[10.5px] font-semibold shrink-0 cursor-pointer"
          >
            {isThai ? 'ลองใหม่' : 'Retry'}
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="bg-surface-container-lowest rounded-lg p-4 flex items-center justify-center gap-2.5 text-[12px] text-on-surface-variant">
          <RefreshCw className="w-4 h-4 text-primary animate-spin" />
          <span>
            {isThai
              ? 'กำลังสรุปแนวโน้มความเชื่อมั่นตลาดรายวัน...'
              : 'Synthesizing daily sentiment trends...'}
          </span>
        </div>
      )}

      {/* Composite Summary + Asset Trends */}
      {data && (
        <>
          <div className="bg-surface-container-lowest rounded-lg p-3 flex flex-col gap-2 border border-outline-variant/10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${regimeBadgeClass}`}>
                  {data.overallRegime}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-on-surface">
                  {isThai ? 'ดัชนีความเชื่อมั่น:' : 'Sentiment Index:'}{' '}
                  <strong className="text-primary">{Math.round(data.compositeScore)}/100</strong>
                </span>
              </div>
              {lastUpdated && (
                <span className="text-[10px] font-mono text-outline">
                  {isThai ? `อัปเดต ${lastUpdated}` : `Updated ${lastUpdated}`}
                </span>
              )}
            </div>

            <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-tertiary via-primary to-secondary transition-all duration-500"
                style={{ width: `${Math.max(5, Math.min(100, data.compositeScore))}%` }}
              />
            </div>

            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              {data.dailySummary}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            {data.assets.map((item) => {
              const live = holdings.find((h) => h.symbol === item.symbol);
              const change24h = live?.change24h ?? 0;
              const isBull = item.sentiment === 'BULLISH';
              const isBear = item.sentiment === 'BEARISH';

              return (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => handleOpenAsset(item.symbol)}
                  className="w-full text-left bg-surface-container/70 hover:bg-surface-container-high rounded-lg px-3 py-2 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-bold text-on-surface font-mono">
                        {item.symbol}
                      </span>
                      <span
                        className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                          isBull
                            ? 'bg-secondary/15 text-secondary'
                            : isBear
                            ? 'bg-tertiary/15 text-tertiary'
                            : 'bg-primary/15 text-primary'
                        }`}
                      >
                        {isBull ? (
                          <TrendingUp className="w-2.5 h-2.5" />
                        ) : isBear ? (
                          <TrendingDown className="w-2.5 h-2.5" />
                        ) : (
                          <Minus className="w-2.5 h-2.5" />
                        )}
                        {item.sentiment} ({Math.round(item.score)})
                      </span>
                      <span
                        className={`text-[10.5px] font-mono tabular-nums ${
                          change24h >= 0 ? 'text-secondary' : 'text-error'
                        }`}
                      >
                        {change24h >= 0 ? '+' : ''}
                        {change24h.toFixed(2)}%
                      </span>
                    </div>
                    <span className="text-[11px] text-outline truncate">{item.catalyst}</span>
                  </div>

                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                    {renderSparkline(item.hourlyTrend, item.sentiment)}
                    <span className="text-[9.5px] font-mono text-outline uppercase">
                      {item.trend24h}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
