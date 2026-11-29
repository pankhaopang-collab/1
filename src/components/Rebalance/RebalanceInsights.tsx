import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  SlidersHorizontal,
  Zap,
  Filter,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

type RiskProfileId =
  | 'Conservative Income'
  | 'Balanced All-Weather'
  | 'Tactical Growth'
  | 'Aggressive Alpha';

interface RiskProfileOption {
  id: RiskProfileId;
  subtitle: string;
}

const RISK_PROFILES: RiskProfileOption[] = [
  { id: 'Conservative Income', subtitle: 'Capital preservation · 35%+ Treasury buffer' },
  { id: 'Balanced All-Weather', subtitle: 'Diversified parity · Controlled beta' },
  { id: 'Tactical Growth', subtitle: 'AI & equity tilt · Asymmetric upside' },
  { id: 'Aggressive Alpha', subtitle: 'High-conviction growth & crypto sleeve' },
];

interface AiAdjustment {
  symbol: string;
  action: 'BUY' | 'SELL' | 'HOLD';
  suggestedTargetWeight: number;
  deltaUsd: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  rationale: string;
}

interface AiInsightsResponse {
  executiveSummary: string;
  riskAlignmentScore: number;
  recommendedExecutionPath: 'SOR' | 'TWAP' | 'PAUSE';
  executionRationale: string;
  projectedRiskDelta: string;
  keyRisks: string[];
  adjustments: AiAdjustment[];
}

export const RebalanceInsights: React.FC = () => {
  const {
    holdings,
    totalNav,
    driftThreshold,
    dustFilterUsd,
    riskMandate,
    updateHoldingTargetWeight,
    setExecutionMode,
    activateBandPause,
    pushToast,
    t,
  } = useWorkstation();

  const [selectedProfile, setSelectedProfile] = useState<RiskProfileId>('Balanced All-Weather');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [insights, setInsights] = useState<AiInsightsResponse | null>(null);
  const [analyzedProfile, setAnalyzedProfile] = useState<RiskProfileId | null>(null);
  const [actionableOnly, setActionableOnly] = useState(true);
  const [appliedAll, setAppliedAll] = useState(false);

  const runAnalysis = async (profileOverride?: RiskProfileId) => {
    const profileToUse = profileOverride ?? selectedProfile;
    setIsLoading(true);
    setErrorMsg(null);
    setAppliedAll(false);

    try {
      const response = await fetch('/api/rebalance/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRiskProfile: profileToUse,
          totalNav,
          driftThreshold,
          dustFilterUsd,
          riskMandate: {
            classification: riskMandate.classification,
            maxDrawdownLimit: riskMandate.maxDrawdownLimit,
            mandatoryCashReserveTarget: riskMandate.mandatoryCashReserveTarget,
          },
          holdings: holdings.map((h) => ({
            symbol: h.symbol,
            name: h.name,
            assetClass: h.assetClass,
            price: h.price,
            marketValue: h.marketValue,
            currentWeight: h.currentWeight,
            targetWeight: h.targetWeight,
            driftPct: h.driftPct,
            unrealizedPnl: h.unrealizedPnl,
            unrealizedPnlPct: h.unrealizedPnlPct,
            status: h.status,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}.`);
      }

      setInsights(payload as AiInsightsResponse);
      setAnalyzedProfile(profileToUse);
      pushToast(
        'Rebalance Insights Ready',
        `Completed quantitative review for ${profileToUse} mandate.`,
        'primary'
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach AI rebalance analysis endpoint.';
      setErrorMsg(message);
      pushToast('Rebalance Insights Error', message, 'tertiary');
    } finally {
      setIsLoading(false);
    }
  };

  const normalizedAdjustments = useMemo(() => {
    if (!insights?.adjustments) return [];
    const bySymbol = new Map(
      insights.adjustments.map((adj) => [adj.symbol.toUpperCase(), adj])
    );

    const rawWeights = holdings.map((h) => {
      const match = bySymbol.get(h.symbol.toUpperCase());
      const w = match ? Math.max(0, Math.min(60, Number(match.suggestedTargetWeight) || 0)) : h.targetWeight;
      return { holding: h, match, weight: w };
    });

    const sum = rawWeights.reduce((acc, item) => acc + item.weight, 0);
    const scale = sum > 0 ? 100 / sum : 1;

    return rawWeights
      .map(({ holding, match, weight }) => {
        const normalizedTarget = Number((weight * scale).toFixed(1));
        const targetUsd = (normalizedTarget / 100) * totalNav;
        const computedDeltaUsd = Number((targetUsd - holding.marketValue).toFixed(2));
        const action: 'BUY' | 'SELL' | 'HOLD' =
          Math.abs(computedDeltaUsd) < dustFilterUsd
            ? 'HOLD'
            : computedDeltaUsd > 0
            ? 'BUY'
            : 'SELL';

        return {
          holding,
          action: match?.action ?? action,
          suggestedTargetWeight: normalizedTarget,
          deltaUsd: match ? computedDeltaUsd : 0,
          priority: match?.priority ?? (Math.abs(computedDeltaUsd) > 2500 ? 'HIGH' : 'LOW'),
          rationale:
            match?.rationale ?? 'Maintain current sleeve allocation within tolerance corridor.',
          hasSuggestion: Boolean(match),
        };
      })
      .sort((a, b) => {
        const prioOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
        if (a.action === 'HOLD' && b.action !== 'HOLD') return 1;
        if (a.action !== 'HOLD' && b.action === 'HOLD') return -1;
        return (
          (prioOrder[a.priority] ?? 2) - (prioOrder[b.priority] ?? 2) ||
          Math.abs(b.deltaUsd) - Math.abs(a.deltaUsd)
        );
      });
  }, [insights, holdings, totalNav, dustFilterUsd]);

  const visibleRows = useMemo(() => {
    if (!actionableOnly) return normalizedAdjustments;
    const filtered = normalizedAdjustments.filter((r) => r.action !== 'HOLD');
    return filtered.length > 0 ? filtered : normalizedAdjustments;
  }, [normalizedAdjustments, actionableOnly]);

  const handleApplyAllWeights = () => {
    if (normalizedAdjustments.length === 0) return;

    // Ensure exact 100.0% sum after 1-decimal rounding
    const rounded = normalizedAdjustments.map((item) => ({
      id: item.holding.id,
      weight: Number(item.suggestedTargetWeight.toFixed(1)),
    }));
    const roundedSum = rounded.reduce((acc, r) => acc + r.weight, 0);
    const diff = Number((100 - roundedSum).toFixed(1));
    if (Math.abs(diff) > 0 && rounded.length > 0) {
      rounded[0].weight = Math.max(0, Math.min(60, Number((rounded[0].weight + diff).toFixed(1))));
    }

    for (const item of rounded) {
      updateHoldingTargetWeight(item.id, item.weight);
    }
    setAppliedAll(true);
    pushToast(
      'AI Target Weights Applied',
      `Updated all ${rounded.length} sleeve targets to match ${analyzedProfile ?? selectedProfile}.`,
      'secondary'
    );
  };

  const handleAdoptExecutionPath = () => {
    if (!insights) return;
    if (insights.recommendedExecutionPath === 'PAUSE') {
      activateBandPause();
    } else {
      setExecutionMode(insights.recommendedExecutionPath);
      pushToast(
        `Execution Path Set to ${insights.recommendedExecutionPath}`,
        insights.executionRationale,
        'primary'
      );
    }
  };

  const activeProfileMeta = RISK_PROFILES.find((p) => p.id === selectedProfile);

  return (
    <section className="bg-surface-container-low/95 rounded-xl p-5 border border-primary/20 shadow-md flex flex-col gap-4">
      {/* Header & Risk Profile Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              {t.insights.badge}
            </span>
            {analyzedProfile && (
              <span className="text-[11px] font-mono text-secondary">
                Analyzed for: {analyzedProfile}
              </span>
            )}
          </div>
          <h2 className="font-display text-[18px] text-on-surface font-semibold">
            {t.insights.title}
          </h2>
          <p className="text-[12px] text-outline">
            {activeProfileMeta?.subtitle} · Evaluates live drift, asset-class beta, and unrealized
            P&amp;L across {holdings.length} sleeves.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => runAnalysis()}
            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isLoading ? t.insights.analyzingBtn : t.insights.generateBtn}</span>
          </button>
        </div>
      </div>

      {/* Risk Profile Selector Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {RISK_PROFILES.map((profile) => {
          const active = profile.id === selectedProfile;
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => setSelectedProfile(profile.id)}
              className={`px-3 py-2.5 rounded-lg text-left border transition-all cursor-pointer ${
                active
                  ? 'bg-surface-container-high border-primary/50 shadow-sm'
                  : 'bg-surface-container-lowest/80 border-outline-variant/15 hover:bg-surface-container'
              }`}
            >
              <div
                className={`text-[12px] font-semibold ${
                  active ? 'text-primary' : 'text-on-surface'
                }`}
              >
                {profile.id}
              </div>
              <div className="text-[10.5px] text-outline mt-0.5 truncate">{profile.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="rounded-lg bg-error-container/25 border border-error/40 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[12px] text-error">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => runAnalysis()}
            className="px-3 py-1 rounded bg-surface-container-high text-on-surface text-[11px] font-semibold hover:bg-surface-bright whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && !insights && (
        <div className="bg-surface-container-lowest/80 rounded-lg p-5 border border-outline-variant/15 flex items-center justify-center gap-3 text-[12.5px] text-on-surface-variant">
          <RefreshCw className="w-4 h-4 text-primary animate-spin" />
          <span>
            Running institutional risk-profile optimization across ${totalNav.toLocaleString('en-US', { maximumFractionDigits: 0 })} NAV...
          </span>
        </div>
      )}

      {/* AI Results */}
      {insights && (
        <div className="flex flex-col gap-4 pt-1">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Risk Alignment + Summary */}
            <div className="lg:col-span-8 bg-surface-container-lowest/90 rounded-lg p-4 border border-outline-variant/15 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-primary" />
                  <span className="text-[12px] font-semibold text-on-surface">
                    {t.insights.mandateAssessment}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-outline">{t.insights.riskAlignment}:</span>
                  <span
                    className={`font-mono text-[12px] font-bold px-2 py-0.5 rounded tabular-nums ${
                      insights.riskAlignmentScore >= 75
                        ? 'bg-secondary/15 text-secondary'
                        : insights.riskAlignmentScore >= 50
                        ? 'bg-primary/15 text-primary'
                        : 'bg-error/15 text-error'
                    }`}
                  >
                    {Math.round(insights.riskAlignmentScore)} / 100
                  </span>
                </div>
              </div>

              <p className="text-[12.5px] text-on-surface-variant leading-relaxed">
                {insights.executiveSummary}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-[11px] font-mono text-secondary bg-secondary/10 px-2.5 py-1 rounded">
                  Projected Impact: {insights.projectedRiskDelta}
                </span>
                {insights.keyRisks.map((risk, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 text-[11px] text-tertiary bg-tertiary/10 px-2.5 py-1 rounded"
                  >
                    <ShieldAlert className="w-3 h-3 shrink-0" />
                    <span>{risk}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Recommended Execution Path */}
            <div className="lg:col-span-4 bg-surface-container-lowest/90 rounded-lg p-4 border border-outline-variant/15 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] uppercase tracking-wider text-outline font-semibold">
                    {t.insights.recommendedRoute}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono text-[11px] font-bold">
                    {insights.recommendedExecutionPath}
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant leading-snug">
                  {insights.executionRationale}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdoptExecutionPath}
                className="w-full py-2 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-primary text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {t.insights.adoptPath} ({insights.recommendedExecutionPath})
                </span>
              </button>
            </div>
          </div>

          {/* Suggested Trade Adjustments Table */}
          <div className="bg-surface-container-lowest/90 rounded-lg border border-outline-variant/15 overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-semibold text-on-surface">
                  {t.insights.suggestedAdjustments}
                </span>
                <span className="text-[11px] font-mono text-outline">
                  ({visibleRows.length} positions)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActionableOnly((prev) => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                    actionableOnly
                      ? 'bg-surface-container-high border-primary/40 text-primary'
                      : 'bg-surface-container border-outline-variant/20 text-on-surface-variant'
                  }`}
                >
                  <Filter className="w-3 h-3" />
                  <span>{actionableOnly ? t.insights.actionableOnly : t.insights.allHoldings}</span>
                </button>

                <button
                  type="button"
                  onClick={handleApplyAllWeights}
                  className={`px-3.5 py-1.5 rounded-lg text-[11.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    appliedAll
                      ? 'bg-secondary/20 text-secondary border border-secondary/40'
                      : 'bg-secondary text-on-secondary hover:opacity-90'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{appliedAll ? t.insights.appliedAll : t.insights.applyAll}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-surface-container-low/60 text-outline text-[10px] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Asset</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3 text-right">Current %</th>
                    <th className="py-2.5 px-3 text-right">Suggested %</th>
                    <th className="py-2.5 px-3 text-right">Est. Trade</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Rationale</th>
                    <th className="py-2.5 px-4 text-right">Apply</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {visibleRows.map((row) => {
                    const isBuy = row.action === 'BUY';
                    const isSell = row.action === 'SELL';
                    const alreadyMatched =
                      Math.abs(row.holding.targetWeight - row.suggestedTargetWeight) < 0.05;

                    return (
                      <tr
                        key={row.holding.id}
                        className="hover:bg-surface-container/40 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-on-surface">{row.holding.symbol}</div>
                          <div className="text-[10.5px] text-outline">{row.holding.assetClass}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                              isSell
                                ? 'bg-error-container/35 text-error'
                                : isBuy
                                ? 'bg-secondary-container/30 text-secondary'
                                : 'bg-surface-container-high text-outline'
                            }`}
                          >
                            {row.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-on-surface-variant">
                          {row.holding.currentWeight.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-primary">
                          {row.suggestedTargetWeight.toFixed(1)}%
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                            row.deltaUsd > 0
                              ? 'text-secondary'
                              : row.deltaUsd < 0
                              ? 'text-error'
                              : 'text-outline'
                          }`}
                        >
                          {row.deltaUsd === 0
                            ? '$0.00'
                            : `${row.deltaUsd > 0 ? '+' : '-'}$${Math.abs(
                                row.deltaUsd
                              ).toLocaleString('en-US', {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 0,
                              })}`}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`text-[10px] font-mono font-semibold ${
                              row.priority === 'HIGH'
                                ? 'text-tertiary'
                                : row.priority === 'MEDIUM'
                                ? 'text-primary'
                                : 'text-outline'
                            }`}
                          >
                            {row.priority}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[11.5px] text-on-surface-variant max-w-xs">
                          {row.rationale}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={alreadyMatched}
                            onClick={() => {
                              updateHoldingTargetWeight(
                                row.holding.id,
                                row.suggestedTargetWeight
                              );
                              pushToast(
                                `Updated ${row.holding.symbol} Target`,
                                `Target weight set to ${row.suggestedTargetWeight.toFixed(1)}%.`,
                                'primary'
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-high hover:bg-surface-bright text-primary text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-default whitespace-nowrap"
                          >
                            <span>{alreadyMatched ? 'Synced' : 'Set'}</span>
                            {!alreadyMatched && <ArrowRight className="w-3 h-3" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
