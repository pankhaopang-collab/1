import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Zap,
  X,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

interface QuickTradeModalProps {
  isOpen: boolean;
  initialSymbol: string;
  onClose: () => void;
  onSymbolChange?: (symbol: string) => void;
}

const QuickTradeModalBase: React.FC<QuickTradeModalProps> = ({
  isOpen,
  initialSymbol,
  onClose,
  onSymbolChange,
}) => {
  const { holdings, totalNav, executeQuickTrade, t, language } = useWorkstation();
  const isThai = language === 'th';

  const tradableHoldings = useMemo(
    () => holdings.filter((h) => h.symbol !== 'USD YIELD'),
    [holdings]
  );

  const cashHolding = useMemo(
    () => holdings.find((h) => h.symbol === 'USD YIELD'),
    [holdings]
  );

  const [symbol, setSymbol] = useState(initialSymbol || 'NVDA');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amountInput, setAmountInput] = useState<string>('2500');
  const [inputMode, setInputMode] = useState<'USD' | 'SHARES'>('USD');
  const [limitPriceInput, setLimitPriceInput] = useState<string>('');
  const [route, setRoute] = useState<'SOR' | 'MEV_PROTECT' | 'TWAP'>('SOR');

  const selectedHolding = useMemo(
    () =>
      tradableHoldings.find((h) => h.symbol === symbol) ??
      tradableHoldings[0],
    [tradableHoldings, symbol]
  );

  // Prepopulate whenever the modal opens or initialSymbol changes
  useEffect(() => {
    if (!isOpen) return;
    const target =
      tradableHoldings.find((h) => h.symbol === initialSymbol) ??
      tradableHoldings[0];
    if (!target) return;

    setSymbol(target.symbol);
    const suggestedSide: 'BUY' | 'SELL' =
      target.deltaUsd < -250 && target.shares > 0 ? 'SELL' : 'BUY';
    setSide(suggestedSide);
    setOrderType('MARKET');
    setInputMode('USD');
    setLimitPriceInput(target.price.toFixed(2));
    setRoute(target.assetClass === 'Crypto' ? 'MEV_PROTECT' : 'SOR');

    const defaultUsd =
      Math.abs(target.deltaUsd) >= 250
        ? Math.min(
            Math.round(Math.abs(target.deltaUsd)),
            suggestedSide === 'BUY'
              ? Math.floor(cashHolding?.shares ?? 10000)
              : Math.floor(target.marketValue)
          )
        : Math.min(
            2500,
            suggestedSide === 'BUY'
              ? Math.floor(cashHolding?.shares ?? 2500)
              : Math.floor(target.marketValue)
          );
    setAmountInput(String(Math.max(100, defaultUsd)));
  }, [isOpen, initialSymbol]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !selectedHolding) return null;

  const activePrice =
    orderType === 'LIMIT' && parseFloat(limitPriceInput) > 0
      ? parseFloat(limitPriceInput)
      : selectedHolding.price;

  const parsedInput = parseFloat(amountInput);
  const validInput = Number.isFinite(parsedInput) && parsedInput > 0 ? parsedInput : 0;

  const notionalUsd =
    inputMode === 'USD' ? validInput : validInput * activePrice;
  const estShares =
    inputMode === 'SHARES'
      ? validInput
      : activePrice > 0
      ? validInput / activePrice
      : 0;

  const availableCash = cashHolding?.shares ?? 0;
  const maxSellUsd = selectedHolding.shares * activePrice;
  const exceedsCapacity =
    side === 'BUY' ? notionalUsd > availableCash + 0.01 : estShares > selectedHolding.shares + 0.0001;

  const postTradeAssetUsd =
    side === 'BUY'
      ? selectedHolding.marketValue + notionalUsd
      : Math.max(0, selectedHolding.marketValue - notionalUsd);
  const projectedWeightPct =
    totalNav > 0 ? (postTradeAssetUsd / totalNav) * 100 : selectedHolding.currentWeight;

  const handleSelectAsset = useCallback(
    (nextSymbol: string) => {
      setSymbol(nextSymbol);
      onSymbolChange?.(nextSymbol);
      const nextAsset = tradableHoldings.find((h) => h.symbol === nextSymbol);
      if (nextAsset) {
        setLimitPriceInput(nextAsset.price.toFixed(2));
        setRoute(nextAsset.assetClass === 'Crypto' ? 'MEV_PROTECT' : 'SOR');
        const nextSide: 'BUY' | 'SELL' =
          nextAsset.deltaUsd < -250 && nextAsset.shares > 0 ? 'SELL' : 'BUY';
        setSide(nextSide);
        if (inputMode === 'USD') {
          const nextUsd =
            Math.abs(nextAsset.deltaUsd) >= 250
              ? Math.round(Math.abs(nextAsset.deltaUsd))
              : 2500;
          setAmountInput(String(nextUsd));
        }
      }
    },
    [tradableHoldings, onSymbolChange, inputMode]
  );

  const applyAlignTarget = useCallback(() => {
    if (!selectedHolding) return;
    const targetSide: 'BUY' | 'SELL' = selectedHolding.deltaUsd >= 0 ? 'BUY' : 'SELL';
    const alignUsd = Math.max(50, Math.round(Math.abs(selectedHolding.deltaUsd)));
    setSide(targetSide);
    if (inputMode === 'USD') {
      setAmountInput(String(alignUsd));
    } else {
      setAmountInput((alignUsd / activePrice).toFixed(4));
    }
  }, [selectedHolding, inputMode, activePrice]);

  const applyPresetPct = useCallback(
    (pct: number) => {
      const baseUsd = side === 'BUY' ? availableCash : maxSellUsd;
      const usd = Math.max(0, Number(((baseUsd * pct) / 100).toFixed(2)));
      if (inputMode === 'USD') {
        setAmountInput(String(usd));
      } else {
        setAmountInput((activePrice > 0 ? usd / activePrice : 0).toFixed(4));
      }
    },
    [side, availableCash, maxSellUsd, inputMode, activePrice]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedHolding || notionalUsd <= 0 || exceedsCapacity) return;
      const ok = executeQuickTrade({
        symbol: selectedHolding.symbol,
        side,
        orderType,
        notionalUsd,
        limitPrice: orderType === 'LIMIT' ? activePrice : undefined,
        route,
      });
      if (ok) {
        onClose();
      }
    },
    [
      selectedHolding,
      notionalUsd,
      exceedsCapacity,
      executeQuickTrade,
      side,
      orderType,
      activePrice,
      route,
      onClose,
    ]
  );

  const pos24 = selectedHolding.change24h >= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t.portfolio.quickTradeTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-surface-container-low border border-outline-variant/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Accent & Header */}
        <div className="h-1 w-full bg-gradient-to-r from-primary via-secondary to-primary" />
        <div className="px-5 py-3.5 bg-surface-container-lowest border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <h2 className="font-display text-[15px] font-bold text-on-surface">
                {t.portfolio.quickTradeTitle}
              </h2>
              <span className="text-[11px] text-outline">
                {t.portfolio.quickTradeSubtitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Trade"
            className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {/* Asset Selector + Prepopulated Telemetry Card */}
          <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <select
                  value={selectedHolding.symbol}
                  onChange={(e) => handleSelectAsset(e.target.value)}
                  aria-label="Select asset"
                  className="bg-surface-container border border-outline-variant/30 rounded-lg px-3 py-1.5 text-[13px] font-bold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                >
                  {tradableHoldings.map((h) => (
                    <option key={h.id} value={h.symbol}>
                      {h.symbol} — {h.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-mono">
                  {selectedHolding.exchange}
                </span>
              </div>

              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-[17px] font-bold text-on-surface">
                  $
                  {selectedHolding.price.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span
                  className={`text-[11px] font-semibold inline-flex items-center gap-0.5 ${
                    pos24 ? 'text-secondary' : 'text-error'
                  }`}
                >
                  {pos24 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {pos24 ? '+' : ''}
                  {selectedHolding.change24h.toFixed(2)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-outline-variant/15 text-[11px]">
              <div className="flex flex-col">
                <span className="text-[9.5px] uppercase text-outline font-semibold">
                  {t.portfolio.currentPosition}
                </span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {selectedHolding.shares >= 100
                    ? selectedHolding.shares.toLocaleString('en-US', {
                        maximumFractionDigits: 2,
                      })
                    : selectedHolding.shares.toFixed(4)}{' '}
                  {selectedHolding.symbol}
                </span>
                <span className="text-[10px] font-mono text-outline">
                  $
                  {selectedHolding.marketValue.toLocaleString('en-US', {
                    maximumFractionDigits: 0,
                  })}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[9.5px] uppercase text-outline font-semibold">
                  {isThai ? 'สัดส่วน / เป้าหมาย' : 'Weight / Target'}
                </span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {selectedHolding.currentWeight.toFixed(1)}% /{' '}
                  {selectedHolding.targetWeight.toFixed(1)}%
                </span>
                <span
                  className={`text-[10px] font-mono font-semibold ${
                    selectedHolding.status === 'BREACH'
                      ? 'text-error'
                      : selectedHolding.status === 'ACCUMULATE'
                      ? 'text-secondary'
                      : 'text-outline'
                  }`}
                >
                  Drift {selectedHolding.driftPct >= 0 ? '+' : ''}
                  {selectedHolding.driftPct.toFixed(1)}%
                </span>
              </div>

              <div className="flex flex-col text-right">
                <span className="text-[9.5px] uppercase text-outline font-semibold">
                  {t.portfolio.availableCash}
                </span>
                <span className="font-mono font-semibold text-secondary tabular-nums">
                  $
                  {availableCash.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span className="text-[10px] font-mono text-outline">
                  Cost ${selectedHolding.costBasis.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Buy / Sell Side + Order Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid grid-cols-2 gap-1.5 bg-surface-container-lowest p-1 rounded-xl border border-outline-variant/20">
              <button
                type="button"
                onClick={() => setSide('BUY')}
                className={`py-2 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  side === 'BUY'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{t.portfolio.sideBuy}</span>
              </button>
              <button
                type="button"
                onClick={() => setSide('SELL')}
                className={`py-2 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  side === 'SELL'
                    ? 'bg-tertiary text-on-tertiary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                <span>{t.portfolio.sideSell}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-surface-container-lowest p-1 rounded-xl border border-outline-variant/20">
              <button
                type="button"
                onClick={() => setOrderType('MARKET')}
                className={`py-2 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  orderType === 'MARKET'
                    ? 'bg-surface-container-high text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t.portfolio.marketOrder}
              </button>
              <button
                type="button"
                onClick={() => setOrderType('LIMIT')}
                className={`py-2 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  orderType === 'LIMIT'
                    ? 'bg-surface-container-high text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t.portfolio.limitOrder}
              </button>
            </div>
          </div>

          {/* Order Sizing & Optional Limit Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] uppercase tracking-wider text-outline font-semibold">
                  {inputMode === 'USD' ? t.portfolio.notionalUsd : t.portfolio.quantityUnits}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (inputMode === 'USD') {
                      setInputMode('SHARES');
                      setAmountInput(estShares > 0 ? estShares.toFixed(4) : '0');
                    } else {
                      setInputMode('USD');
                      setAmountInput(notionalUsd > 0 ? notionalUsd.toFixed(2) : '0');
                    }
                  }}
                  className="text-[10.5px] font-mono text-primary hover:text-primary-fixed cursor-pointer"
                >
                  {inputMode === 'USD' ? `Switch to ${selectedHolding.symbol}` : 'Switch to USD'}
                </button>
              </div>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-[13.5px] font-mono font-semibold text-on-surface focus:outline-none focus:border-primary"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-outline">
                  {inputMode === 'USD' ? 'USD' : selectedHolding.symbol}
                </span>
              </div>
            </div>

            {orderType === 'LIMIT' ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10.5px] uppercase tracking-wider text-outline font-semibold">
                  {t.portfolio.limitPrice}
                </span>
                <input
                  type="number"
                  step="any"
                  min={0.01}
                  value={limitPriceInput}
                  onChange={(e) => setLimitPriceInput(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-[13.5px] font-mono font-semibold text-primary focus:outline-none focus:border-primary"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10.5px] uppercase tracking-wider text-outline font-semibold">
                  {t.portfolio.executionRoute}
                </span>
                <select
                  value={route}
                  onChange={(e) =>
                    setRoute(e.target.value as 'SOR' | 'MEV_PROTECT' | 'TWAP')
                  }
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-3 py-2 text-[12.5px] font-medium text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="SOR">Smart Order Routing (SOR)</option>
                  <option value="MEV_PROTECT">Flashbots MEV-Protect RPC</option>
                  <option value="TWAP">TWAP 4-Round Slicing</option>
                </select>
              </div>
            )}
          </div>

          {/* Quick Size Presets + Align to Target */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[25, 50, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => applyPresetPct(pct)}
                className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-[11px] font-mono text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                {pct}% {side === 'BUY' ? (isThai ? 'เงินสด' : 'Cash') : isThai ? 'พอร์ต' : 'Pos'}
              </button>
            ))}
            {Math.abs(selectedHolding.deltaUsd) >= 50 && (
              <button
                type="button"
                onClick={applyAlignTarget}
                className="px-2.5 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 text-[11px] font-semibold text-primary flex items-center gap-1 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>
                  {t.portfolio.alignDrift} ($
                  {Math.round(Math.abs(selectedHolding.deltaUsd)).toLocaleString()})
                </span>
              </button>
            )}
          </div>

          {/* Pre-Trade Settlement Preview */}
          <div className="bg-surface-container-lowest rounded-xl p-3 border border-outline-variant/15 flex flex-col gap-1.5 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="text-outline">
                {isThai ? 'ประมาณการจำนวนหน่วย' : 'Estimated Quantity'}
              </span>
              <span className="font-mono font-semibold text-on-surface tabular-nums">
                {side === 'BUY' ? '+' : '-'}
                {estShares.toFixed(4)} {selectedHolding.symbol}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-outline">{t.portfolio.projectedWeight}</span>
              <span className="font-mono font-semibold text-primary tabular-nums">
                {selectedHolding.currentWeight.toFixed(1)}% → {projectedWeightPct.toFixed(1)}% (Target{' '}
                {selectedHolding.targetWeight.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-outline flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                {isThai ? 'ความปลอดภัยคำสั่ง' : 'Settlement Custody'}
              </span>
              <span className="font-mono text-secondary">
                {route === 'MEV_PROTECT'
                  ? 'Zero-Sandwich Private Mempool'
                  : route === 'TWAP'
                  ? '4-Slice Institutional TWAP'
                  : `${selectedHolding.exchange} Atomic SOR`}
              </span>
            </div>
            {exceedsCapacity && (
              <div className="text-[11px] text-error font-medium pt-1">
                {side === 'BUY'
                  ? isThai
                    ? 'ยอดคำสั่งเกินเงินสด USD YIELD ที่มีอยู่'
                    : 'Order exceeds available USD YIELD cash balance.'
                  : isThai
                  ? 'จำนวนขายเกินกว่าที่ถือครองอยู่'
                  : `Order exceeds your ${selectedHolding.symbol} position size.`}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium cursor-pointer"
            >
              {t.portfolio.cancel}
            </button>
            <button
              type="submit"
              disabled={notionalUsd <= 0 || exceedsCapacity}
              className={`px-5 py-2 rounded-xl text-[12.5px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                side === 'BUY'
                  ? 'bg-secondary hover:bg-secondary-fixed text-on-secondary shadow-[0_0_20px_rgba(78,222,163,0.25)]'
                  : 'bg-tertiary hover:bg-tertiary-fixed text-on-tertiary shadow-[0_0_20px_rgba(255,179,173,0.25)]'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>
                {side} {selectedHolding.symbol} ($
                {notionalUsd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                )
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const QuickTradeModal = React.memo(QuickTradeModalBase);
QuickTradeModal.displayName = 'QuickTradeModal';
