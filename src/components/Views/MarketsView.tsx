import React, { useState } from 'react';
import { CandlestickChart as CandlestickIcon, ArrowLeftRight, Shield } from 'lucide-react';
import { MARKET_INSTRUMENTS } from '../../data/initialData';
import { CandlestickChart } from '../Charts/CandlestickChart';
import { PriceAlertsPanel } from '../Alerts/PriceAlertsPanel';
import { useWorkstation } from '../../context/WorkstationContext';

export const MarketsView: React.FC = () => {
  const { setActiveRoute, holdings, selectedMarketSymbol, setSelectedMarketSymbol, t } =
    useWorkstation();
  const symbols = Object.keys(MARKET_INSTRUMENTS);
  const activeSymbol = MARKET_INSTRUMENTS[selectedMarketSymbol] ? selectedMarketSymbol : 'NVDA';
  const [timeframe, setTimeframe] = useState<'1D' | '1W' | '1M' | '1Y' | 'ALL'>('1W');
  const [showEma20, setShowEma20] = useState(true);
  const [showEma200, setShowEma200] = useState(true);
  const [showTrimBand, setShowTrimBand] = useState(true);

  const inst = MARKET_INSTRUMENTS[activeSymbol] ?? MARKET_INSTRUMENTS.NVDA;
  const activeHolding = holdings.find((h) => h.symbol === activeSymbol);
  const livePrice = activeHolding ? activeHolding.price : inst.price;
  const liveChange24h = activeHolding ? activeHolding.change24h : inst.change24h;
  const candles = inst.candlesByTimeframe[timeframe];

  // Order book ladder derived cleanly from live mark price
  const asks = [5, 4, 3, 2, 1].map((step) => ({
    price: livePrice + step * (livePrice > 1000 ? 4.5 : 0.12),
    size: Math.round(140 + step * 58),
    depthPct: Math.min(95, 25 + step * 14),
  }));
  const bids = [1, 2, 3, 4, 5].map((step) => ({
    price: livePrice - step * (livePrice > 1000 ? 4.5 : 0.12),
    size: Math.round(180 + step * 64),
    depthPct: Math.min(95, 30 + step * 13),
  }));

  return (
    <div className="flex flex-col w-full px-4 lg:px-6 py-5 gap-5">
      {/* Instrument Strip */}
      <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          {symbols.map((sym) => {
            const item = MARKET_INSTRUMENTS[sym];
            const hMatch = holdings.find((h) => h.symbol === sym);
            const itemPrice = hMatch ? hMatch.price : item.price;
            const active = sym === activeSymbol;
            return (
              <button
                key={sym}
                type="button"
                onClick={() => setSelectedMarketSymbol(sym)}
                className={`px-3 py-2 rounded-lg text-left transition-colors shrink-0 cursor-pointer ${
                  active
                    ? 'bg-surface-container-high border border-primary/40'
                    : 'bg-surface-container-lowest hover:bg-surface-container'
                }`}
              >
                <div className="text-[12px] font-bold text-on-surface">{item.symbol}</div>
                <div className="text-[11px] font-mono tabular-nums text-primary">
                  ${itemPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setActiveRoute('rebalance-hub')}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[12px] font-semibold flex items-center gap-1.5 self-start lg:self-center whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>{t.markets.routeRebalance}</span>
        </button>
      </div>

      {/* Main Chart + Order Book + Price Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CandlestickIcon className="w-5 h-5 text-primary" />
                <h1 className="font-display text-[22px] font-bold text-on-surface">
                  {inst.label}
                </h1>
                <span className="text-[10.5px] text-outline bg-surface-container px-2 py-0.5 rounded">
                  {inst.venue}
                </span>
              </div>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-mono text-[26px] font-bold text-on-surface tabular-nums">
                  ${livePrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                <span
                  className={`font-mono text-[12px] font-semibold ${
                    liveChange24h >= 0 ? 'text-secondary' : 'text-error'
                  }`}
                >
                  {liveChange24h >= 0 ? '+' : ''}
                  {liveChange24h.toFixed(2)}%
                </span>
                <span className="text-[11px] text-outline">Vol: {inst.volume24h}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg text-[11px]">
                {(['1D', '1W', '1M', '1Y', 'ALL'] as const).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      timeframe === tf
                        ? 'bg-surface-container-high text-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Overlay toggles */}
          <div className="flex flex-wrap items-center gap-3 bg-surface-container-lowest px-3 py-2 rounded-lg text-[11px]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showEma20}
                onChange={(e) => setShowEma20(e.target.checked)}
                className="accent-primary"
              />
              <span className="text-primary font-mono">EMA(20): ${inst.ema20.toLocaleString()}</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showEma200}
                onChange={(e) => setShowEma200(e.target.checked)}
                className="accent-primary"
              />
              <span className="text-on-surface-variant font-mono">
                EMA(200): ${inst.ema200.toLocaleString()}
              </span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showTrimBand}
                onChange={(e) => setShowTrimBand(e.target.checked)}
                className="accent-tertiary"
              />
              <span className="text-tertiary">{t.markets.rebalanceTrimBand}</span>
            </label>
            <span className="ml-auto font-mono text-outline">
              RSI(14): <strong className="text-on-surface">{inst.rsi14}</strong>
            </span>
          </div>

          <CandlestickChart
            candles={candles}
            currentPrice={livePrice}
            trimZoneLow={inst.trimZoneLow}
            trimZoneHigh={inst.trimZoneHigh}
            showTrimBand={showTrimBand}
            showEma20={showEma20}
            showEma200={showEma200}
            heightClass="h-96"
          />
        </div>

        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* L2 Order Book Ladder */}
          <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-semibold text-on-surface">
                {t.markets.orderBook}
              </h2>
              <span className="text-[10.5px] font-mono text-secondary flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                {t.markets.mevProtected}
              </span>
            </div>

            <div className="flex justify-between text-[10px] uppercase text-outline px-2">
              <span>Price (USD)</span>
              <span>Institutional Size</span>
            </div>

            <div className="flex flex-col gap-1">
              {asks.map((a, idx) => (
                <div
                  key={`ask-${idx}`}
                  className="relative flex justify-between items-center px-2.5 py-1.5 rounded bg-surface-container-lowest overflow-hidden font-mono text-[12px] tabular-nums"
                >
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-tertiary/15"
                    style={{ width: `${a.depthPct}%` }}
                  />
                  <span className="text-tertiary relative z-10">
                    {a.price.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-on-surface relative z-10">{a.size}</span>
                </div>
              ))}
            </div>

            <div className="py-2 px-3 bg-surface-container rounded-lg flex items-center justify-between text-[12px] font-mono">
              <span className="text-outline">
                {t.markets.spread}: {inst.spread}
              </span>
              <span className="text-primary font-bold">
                ${livePrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              {bids.map((b, idx) => (
                <div
                  key={`bid-${idx}`}
                  className="relative flex justify-between items-center px-2.5 py-1.5 rounded bg-surface-container-lowest overflow-hidden font-mono text-[12px] tabular-nums"
                >
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-secondary/15"
                    style={{ width: `${b.depthPct}%` }}
                  />
                  <span className="text-secondary relative z-10">
                    {b.price.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="text-on-surface relative z-10">{b.size}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Automated Price Alerts */}
          <PriceAlertsPanel defaultSymbol={activeSymbol} compact />
        </div>
      </div>
    </div>
  );
};
