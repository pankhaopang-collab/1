import React, { useCallback, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Activity, Pause, Play, TrendingUp } from 'lucide-react';
import { ComputedHolding, useWorkstation } from '../../context/WorkstationContext';
import { PnlHistoryPoint } from '../../types/workstation';

const SERIES_CONFIG = [
  { key: 'NVDA', label: 'NVDA', color: '#4cd7f6' },
  { key: 'BTC', label: 'BTC', color: '#4edea3' },
  { key: 'SPY', label: 'SPY', color: '#acedff' },
  { key: 'SOL', label: 'SOL', color: '#ff817a' },
  { key: 'ETH', label: 'ETH', color: '#a78bfa' },
] as const;

type SeriesKey = (typeof SERIES_CONFIG)[number]['key'];

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  isPct?: boolean;
}

const InstitutionalTooltip = React.memo<CustomTooltipProps>(
  ({ active, payload, label, isPct = false }) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-surface-container-low/95 backdrop-blur-md border border-outline-variant/40 rounded-lg px-3 py-2 shadow-2xl text-[11.5px] font-mono tabular-nums">
        <div className="text-[10.5px] text-outline mb-1.5 font-semibold">{label}</div>
        <div className="flex flex-col gap-1">
          {payload.map((entry, idx) => {
            const val = Number(entry.value ?? 0);
            const formatted = isPct
              ? `${val >= 0 ? '+' : ''}${val.toFixed(2)}%`
              : `${val >= 0 ? '+' : '-'}$${Math.abs(val).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`;
            return (
              <div key={`${entry.dataKey}-${idx}`} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-on-surface-variant">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: entry.color || '#4cd7f6' }}
                  />
                  <span>{entry.name}</span>
                </span>
                <span className={`font-semibold ${val >= 0 ? 'text-secondary' : 'text-error'}`}>
                  {formatted}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
InstitutionalTooltip.displayName = 'InstitutionalTooltip';

const formatUsdAxis = (val: number) => {
  const abs = Math.abs(val);
  if (abs >= 1000) return `${val < 0 ? '-' : ''}$${(abs / 1000).toFixed(1)}k`;
  return `${val < 0 ? '-' : ''}$${abs.toFixed(0)}`;
};

const formatPctAxis = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}%`;

interface PnlTrajectorySectionProps {
  pnlHistory: PnlHistoryPoint[];
  unrealizedPnlTotal: number;
  liveFeedEnabled: boolean;
  onToggleLiveFeed: () => void;
}

const PnlTrajectorySection = React.memo<PnlTrajectorySectionProps>(
  ({ pnlHistory, unrealizedPnlTotal, liveFeedEnabled, onToggleLiveFeed }) => {
    const [chartMode, setChartMode] = useState<'holdings' | 'aggregate'>('holdings');
    const [activeSeries, setActiveSeries] = useState<Record<SeriesKey, boolean>>({
      NVDA: true,
      BTC: true,
      SPY: true,
      SOL: true,
      ETH: true,
    });

    const toggleSeries = useCallback((key: SeriesKey) => {
      setActiveSeries((prev) => {
        const enabledCount = Object.values(prev).filter(Boolean).length;
        if (prev[key] && enabledCount === 1) return prev;
        return { ...prev, [key]: !prev[key] };
      });
    }, []);

    const handleModeHoldings = useCallback(() => setChartMode('holdings'), []);
    const handleModeAggregate = useCallback(() => setChartMode('aggregate'), []);

    const latestPoint = pnlHistory[pnlHistory.length - 1];

    return (
      <div className="xl:col-span-8 bg-surface-container-low rounded-xl p-4 lg:p-5 border border-outline-variant/15 shadow-md flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="font-display text-[17px] font-semibold text-on-surface">
                Real-Time Unrealized P&amp;L Trends
              </h2>
              <button
                type="button"
                onClick={onToggleLiveFeed}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container-lowest text-[10px] font-semibold text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                title={liveFeedEnabled ? 'Pause live P&L stream' : 'Resume live P&L stream'}
              >
                {liveFeedEnabled ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                    <span className="text-secondary">LIVE</span>
                    <Pause className="w-2.5 h-2.5 ml-0.5 text-outline" />
                  </>
                ) : (
                  <>
                    <Play className="w-2.5 h-2.5 text-outline" />
                    <span>PAUSED</span>
                  </>
                )}
              </button>
            </div>
            <span className="text-[11.5px] text-outline">
              Rolling mark-to-market session trajectory · Net Unrealized:{' '}
              <strong className="text-secondary font-mono tabular-nums">
                {unrealizedPnlTotal >= 0 ? '+' : '-'}$
                {Math.abs(unrealizedPnlTotal).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </span>
          </div>

          <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg self-start sm:self-center">
            <button
              type="button"
              onClick={handleModeHoldings}
              className={`px-2.5 py-1 rounded text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'holdings'
                  ? 'bg-surface-container-high text-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Top 5 Holdings
            </button>
            <button
              type="button"
              onClick={handleModeAggregate}
              className={`px-2.5 py-1 rounded text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'aggregate'
                  ? 'bg-surface-container-high text-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Aggregate P&amp;L
            </button>
          </div>
        </div>

        {/* Series Filter Strip when in Top 5 Holdings mode */}
        {chartMode === 'holdings' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {SERIES_CONFIG.map((s) => {
              const active = activeSeries[s.key];
              const latest = latestPoint?.[s.key] ?? 0;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggleSeries(s.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-all cursor-pointer border ${
                    active
                      ? 'bg-surface-container-lowest border-outline-variant/40 text-on-surface'
                      : 'bg-surface-container/30 border-transparent text-outline opacity-55 hover:opacity-85'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="font-semibold">{s.label}</span>
                  <span className={latest >= 0 ? 'text-secondary' : 'text-error'}>
                    {latest >= 0 ? '+' : '-'}$
                    {Math.abs(latest).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Recharts Chart Well */}
        <div className="w-full h-64 bg-surface-container-lowest rounded-lg p-3">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'holdings' ? (
              <LineChart data={pnlHistory} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#232a3a" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fill: '#869397', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#232a3a' }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={formatUsdAxis}
                  tick={{ fill: '#869397', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <ReferenceLine y={0} stroke="#3d494c" strokeDasharray="3 3" />
                <Tooltip content={<InstitutionalTooltip />} />
                {SERIES_CONFIG.map((s) =>
                  activeSeries[s.key] ? (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  ) : null
                )}
              </LineChart>
            ) : (
              <AreaChart data={pnlHistory} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalPnlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4cd7f6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#4cd7f6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#232a3a" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fill: '#869397', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#232a3a' }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={formatUsdAxis}
                  tick={{ fill: '#869397', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  domain={['auto', 'auto']}
                />
                <Tooltip content={<InstitutionalTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total P&L"
                  stroke="#4cd7f6"
                  strokeWidth={2.5}
                  fill="url(#totalPnlGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    );
  }
);
PnlTrajectorySection.displayName = 'PnlTrajectorySection';

interface PnlContributionSectionProps {
  holdings: ComputedHolding[];
}

const PnlContributionSection = React.memo<PnlContributionSectionProps>(({ holdings }) => {
  const [barMetric, setBarMetric] = useState<'usd' | 'pct'>('usd');

  const handleUsdMetric = useCallback(() => setBarMetric('usd'), []);
  const handlePctMetric = useCallback(() => setBarMetric('pct'), []);

  const contributionData = useMemo(() => {
    return holdings
      .filter((h) => h.assetClass !== 'Treasury / Yield')
      .sort((a, b) => Math.abs(b.unrealizedPnl) - Math.abs(a.unrealizedPnl))
      .slice(0, 6)
      .map((h) => ({
        symbol: h.symbol,
        usd: Number(h.unrealizedPnl.toFixed(2)),
        pct: Number(h.unrealizedPnlPct.toFixed(2)),
      }));
  }, [holdings]);

  return (
    <div className="xl:col-span-4 bg-surface-container-low rounded-xl p-4 lg:p-5 border border-outline-variant/15 shadow-md flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-secondary" />
            <h2 className="font-display text-[17px] font-semibold text-on-surface">
              P&amp;L Contribution
            </h2>
          </div>
          <span className="text-[11.5px] text-outline">Top 6 mark-to-market sleeves</span>
        </div>

        <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg">
          <button
            type="button"
            onClick={handleUsdMetric}
            className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
              barMetric === 'usd'
                ? 'bg-surface-container-high text-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            $ USD
          </button>
          <button
            type="button"
            onClick={handlePctMetric}
            className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
              barMetric === 'pct'
                ? 'bg-surface-container-high text-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            % ROI
          </button>
        </div>
      </div>

      <div className="w-full flex-1 min-h-64 bg-surface-container-lowest rounded-lg p-3">
        <ResponsiveContainer width="100%" height={248}>
          <BarChart
            data={contributionData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="#232a3a" strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={barMetric === 'usd' ? formatUsdAxis : formatPctAxis}
              tick={{ fill: '#869397', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#232a3a' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="symbol"
              tick={{ fill: '#dce2f7', fontSize: 11, fontFamily: 'JetBrains Mono', fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <ReferenceLine x={0} stroke="#3d494c" />
            <Tooltip
              cursor={{ fill: 'rgba(76, 215, 246, 0.06)' }}
              content={<InstitutionalTooltip isPct={barMetric === 'pct'} />}
            />
            <Bar
              dataKey={barMetric}
              name={barMetric === 'usd' ? 'Unrealized P&L' : 'Return'}
              radius={[0, 4, 4, 0]}
              barSize={18}
              isAnimationActive={false}
            >
              {contributionData.map((entry) => {
                const val = barMetric === 'usd' ? entry.usd : entry.pct;
                return (
                  <Cell
                    key={entry.symbol}
                    fill={val >= 0 ? '#4edea3' : '#ffb4ab'}
                    fillOpacity={0.88}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
PnlContributionSection.displayName = 'PnlContributionSection';

export interface PortfolioPnlChartProps {
  pnlHistory?: PnlHistoryPoint[];
  holdings?: ComputedHolding[];
  unrealizedPnlTotal?: number;
  liveFeedEnabled?: boolean;
  onToggleLiveFeed?: () => void;
}

const PortfolioPnlChartBase: React.FC<PortfolioPnlChartProps> = ({
  pnlHistory: pnlHistoryProp,
  holdings: holdingsProp,
  unrealizedPnlTotal: unrealizedProp,
  liveFeedEnabled: liveFeedProp,
  onToggleLiveFeed,
}) => {
  const ctx = useWorkstation();
  const pnlHistory = pnlHistoryProp ?? ctx.pnlHistory;
  const holdings = holdingsProp ?? ctx.holdings;
  const unrealizedPnlTotal = unrealizedProp ?? ctx.unrealizedPnlTotal;
  const liveFeedEnabled = liveFeedProp ?? ctx.liveFeedEnabled;

  const handleToggleLiveFeed = useCallback(() => {
    if (onToggleLiveFeed) {
      onToggleLiveFeed();
    } else {
      ctx.setLiveFeedEnabled(!liveFeedEnabled);
    }
  }, [onToggleLiveFeed, ctx, liveFeedEnabled]);

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <PnlTrajectorySection
        pnlHistory={pnlHistory}
        unrealizedPnlTotal={unrealizedPnlTotal}
        liveFeedEnabled={liveFeedEnabled}
        onToggleLiveFeed={handleToggleLiveFeed}
      />
      <PnlContributionSection holdings={holdings} />
    </section>
  );
};

export const PortfolioPnlChart = React.memo(PortfolioPnlChartBase);
PortfolioPnlChart.displayName = 'PortfolioPnlChart';
