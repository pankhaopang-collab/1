import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Plus, RotateCcw, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

interface PriceAlertsPanelProps {
  defaultSymbol?: string;
  compact?: boolean;
  onClose?: () => void;
}

const PriceAlertsPanelBase: React.FC<PriceAlertsPanelProps> = ({
  defaultSymbol,
  compact = false,
  onClose,
}) => {
  const { holdings, priceAlerts, addPriceAlert, removePriceAlert, rearmPriceAlert, t } =
    useWorkstation();

  const alertableHoldings = useMemo(
    () => holdings.filter((h) => h.assetClass !== 'Treasury / Yield'),
    [holdings]
  );

  const [symbol, setSymbol] = useState<string>(() => {
    if (defaultSymbol && alertableHoldings.some((h) => h.symbol === defaultSymbol)) {
      return defaultSymbol;
    }
    return alertableHoldings[0]?.symbol ?? 'NVDA';
  });
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetInput, setTargetInput] = useState<string>('');

  useEffect(() => {
    if (defaultSymbol && alertableHoldings.some((h) => h.symbol === defaultSymbol)) {
      setSymbol(defaultSymbol);
    }
  }, [defaultSymbol, alertableHoldings]);

  const selectedHolding = useMemo(
    () => alertableHoldings.find((h) => h.symbol === symbol) ?? alertableHoldings[0],
    [alertableHoldings, symbol]
  );

  useEffect(() => {
    if (selectedHolding) {
      const suggested =
        condition === 'ABOVE'
          ? selectedHolding.price * 1.005
          : selectedHolding.price * 0.995;
      setTargetInput(suggested.toFixed(2));
    }
  }, [selectedHolding?.symbol]); // eslint-disable-line react-hooks/exhaustive-deps

  const parsedTarget = parseFloat(targetInput);
  const validTarget = Number.isFinite(parsedTarget) && parsedTarget > 0;

  const distancePct =
    selectedHolding && validTarget && selectedHolding.price > 0
      ? ((parsedTarget - selectedHolding.price) / selectedHolding.price) * 100
      : null;

  const armedCount = useMemo(
    () => priceAlerts.filter((a) => a.status === 'ARMED').length,
    [priceAlerts]
  );

  const applyPreset = useCallback(
    (pctOffset: number) => {
      if (!selectedHolding) return;
      const nextPrice = Math.max(0.01, selectedHolding.price * (1 + pctOffset));
      setTargetInput(nextPrice.toFixed(2));
      if (pctOffset > 0) setCondition('ABOVE');
      if (pctOffset < 0) setCondition('BELOW');
    },
    [selectedHolding]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!validTarget || !selectedHolding) return;
      addPriceAlert(selectedHolding.symbol, condition, parsedTarget);
    },
    [validTarget, selectedHolding, addPriceAlert, condition, parsedTarget]
  );

  const handleSymbolChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const nextSym = e.target.value;
      setSymbol(nextSym);
      const nextHolding = alertableHoldings.find((h) => h.symbol === nextSym);
      if (nextHolding) {
        const factor = condition === 'ABOVE' ? 1.005 : 0.995;
        setTargetInput((nextHolding.price * factor).toFixed(2));
      }
    },
    [alertableHoldings, condition]
  );

  const handleSetAbove = useCallback(() => setCondition('ABOVE'), []);
  const handleSetBelow = useCallback(() => setCondition('BELOW'), []);
  const handleTargetInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setTargetInput(e.target.value),
    []
  );

  return (
    <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-primary shrink-0" />
          <h2 className="font-display text-[17px] font-semibold text-on-surface">
            {t.alerts.title}
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-primary/15 text-primary whitespace-nowrap">
            {armedCount} {t.alerts.armedSuffix}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close price alerts modal"
              className="p-1 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Create Alert Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest rounded-lg p-3.5 border border-outline-variant/20 flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="price-alert-symbol"
              className="text-[10px] uppercase tracking-wider text-outline font-semibold"
            >
              {t.alerts.assetSleeve}
            </label>
            <select
              id="price-alert-symbol"
              value={selectedHolding?.symbol ?? ''}
              onChange={handleSymbolChange}
              className="bg-surface-container border border-outline-variant/30 rounded-lg px-2.5 py-2 text-[12.5px] text-on-surface font-semibold focus:outline-none focus:border-primary"
            >
              {alertableHoldings.map((h) => (
                <option key={h.id} value={h.symbol}>
                  {h.symbol} — {h.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-outline font-semibold">
              {t.alerts.triggerCondition}
            </span>
            <div className="grid grid-cols-2 gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/20">
              <button
                type="button"
                onClick={handleSetAbove}
                className={`py-1.5 px-2 rounded text-[11.5px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  condition === 'ABOVE'
                    ? 'bg-secondary/20 text-secondary border border-secondary/40'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{t.alerts.above}</span>
              </button>
              <button
                type="button"
                onClick={handleSetBelow}
                className={`py-1.5 px-2 rounded text-[11.5px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  condition === 'BELOW'
                    ? 'bg-tertiary/20 text-tertiary border border-tertiary/40'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>{t.alerts.below}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="price-alert-target"
              className="text-[10px] uppercase tracking-wider text-outline font-semibold"
            >
              {t.alerts.targetThreshold}
            </label>
            {selectedHolding && (
              <span className="text-outline font-mono tabular-nums">
                Mark:{' '}
                <strong className="text-on-surface">
                  $
                  {selectedHolding.price.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline font-mono text-[12.5px]">
                $
              </span>
              <input
                id="price-alert-target"
                type="number"
                step="0.01"
                min="0.01"
                value={targetInput}
                onChange={handleTargetInputChange}
                placeholder="0.00"
                className="w-full bg-surface-container border border-outline-variant/30 rounded-lg pl-7 pr-3 py-2 font-mono text-[13px] text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={!validTarget}
              className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.alerts.armAlert}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { label: '-1%', offset: -0.01 },
                { label: '-0.25%', offset: -0.0025 },
                { label: 'At Mark', offset: 0 },
                { label: '+0.25%', offset: 0.0025 },
                { label: '+1%', offset: 0.01 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.offset)}
                  className="px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-[10.5px] font-mono text-on-surface-variant hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {distancePct !== null && (
              <span className="text-[10.5px] font-mono tabular-nums text-outline shrink-0">
                {distancePct >= 0 ? '+' : ''}
                {distancePct.toFixed(2)}% vs mark
              </span>
            )}
          </div>
        </div>
      </form>

      {/* Alert List */}
      <div
        className={`flex flex-col gap-2 overflow-y-auto pr-0.5 ${
          compact ? 'max-h-60' : 'max-h-72'
        }`}
      >
        {priceAlerts.length === 0 ? (
          <div className="py-6 text-center text-[12px] text-outline bg-surface-container-lowest rounded-lg border border-outline-variant/15">
            {t.alerts.empty}
          </div>
        ) : (
          priceAlerts.map((alert) => {
            const liveHolding = holdings.find((h) => h.symbol === alert.symbol);
            const isAbove = alert.condition === 'ABOVE';
            const isTriggered = alert.status === 'TRIGGERED';

            return (
              <div
                key={alert.id}
                className={`rounded-lg px-3 py-2.5 border flex items-center justify-between gap-3 ${
                  isTriggered
                    ? 'bg-surface-container/60 border-secondary/30'
                    : 'bg-surface-container-lowest border-outline-variant/20'
                }`}
              >
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[12.5px] font-bold text-on-surface">{alert.symbol}</span>
                    <span
                      className={`text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                        isAbove
                          ? 'bg-secondary/15 text-secondary'
                          : 'bg-tertiary/15 text-tertiary'
                      }`}
                    >
                      {isAbove ? '≥' : '≤'} $
                      {alert.targetPrice.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span
                      className={`text-[9.5px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded font-semibold ${
                        isTriggered
                          ? 'bg-secondary/20 text-secondary'
                          : 'bg-primary/15 text-primary'
                      }`}
                    >
                      {alert.status}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono tabular-nums text-outline truncate">
                    {isTriggered ? (
                      <span>
                        Hit $
                        {(alert.triggeredPrice ?? alert.targetPrice).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{' '}
                        at {alert.triggeredAt}
                      </span>
                    ) : (
                      <span>
                        Mark: $
                        {liveHolding
                          ? liveHolding.price.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : '—'}{' '}
                        · Armed {alert.createdAt}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isTriggered && (
                    <button
                      type="button"
                      onClick={() => rearmPriceAlert(alert.id)}
                      title="Re-arm price alert"
                      className="p-1.5 rounded-md text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removePriceAlert(alert.id)}
                    title="Delete price alert"
                    aria-label={`Delete ${alert.symbol} alert`}
                    className="p-1.5 rounded-md text-outline hover:text-error hover:bg-surface-container-high transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const PriceAlertsPanel = React.memo(PriceAlertsPanelBase);
PriceAlertsPanel.displayName = 'PriceAlertsPanel';
