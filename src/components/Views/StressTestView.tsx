import React, { useMemo, useState } from 'react';
import {
  Cpu,
  ShieldCheck,
  PlayCircle,
  FileText,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Shield,
  Sliders,
  Network,
  AlertCircle,
  BarChart3,
  Clock,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { STRESS_SCENARIOS } from '../../data/initialData';
import { useWorkstation } from '../../context/WorkstationContext';

const DAY_LABELS = ['T-0', 'T+10', 'T+20', 'T+30', 'T+40', 'T+50', 'T+60 Days'];

export const StressTestView: React.FC = () => {
  const { setDriftThreshold, setYieldSweepEnabled, openAuditModal, pushToast, t } =
    useWorkstation();

  const [activeScenarioId, setActiveScenarioId] = useState<string>(STRESS_SCENARIOS[0].id);
  const [isRunningSim, setIsRunningSim] = useState(false);
  const [simSeedOffset, setSimSeedOffset] = useState(0);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  // Dynamic Hedging Toggles
  const [autoWidenBlackSwan, setAutoWidenBlackSwan] = useState(true);
  const [instantCashSweep, setInstantCashSweep] = useState(false);
  const [microRebalanceBins, setMicroRebalanceBins] = useState(true);

  const scenario = useMemo(
    () => STRESS_SCENARIOS.find((s) => s.id === activeScenarioId) ?? STRESS_SCENARIOS[0],
    [activeScenarioId]
  );

  // Hedging bonus adjusts curve and drawdown slightly in real time
  const hedgeBonus = useMemo(() => {
    let bonus = 0;
    if (autoWidenBlackSwan) bonus += 1.4;
    if (instantCashSweep) bonus += 3.2;
    if (microRebalanceBins) bonus += 1.1;
    return bonus - 2.5; // baseline has autoWiden + microBins active => 0 delta
  }, [autoWidenBlackSwan, instantCashSweep, microRebalanceBins]);

  const effectiveApexDrawdown = Number(
    Math.min(-4, scenario.apexDrawdown + hedgeBonus).toFixed(1)
  );
  const effectiveAlphaCushion = Number(
    Math.abs(scenario.benchmarkDrop - effectiveApexDrawdown).toFixed(1)
  );
  const effectiveHedgeEff = Math.min(
    98.5,
    Number((scenario.hedgeEfficiency + hedgeBonus * 0.9).toFixed(1))
  );

  const adjustedApexCurve = useMemo(
    () =>
      scenario.apexCurve.map((val, idx) =>
        idx === 0 ? 0 : Number(Math.min(2, val + hedgeBonus * 0.6 + simSeedOffset * 0.4).toFixed(1))
      ),
    [scenario.apexCurve, hedgeBonus, simSeedOffset]
  );

  const toChartY = (pctVal: number) => {
    // range 0% (y=10) to -80% (y=230)
    const clamped = Math.max(-80, Math.min(5, pctVal));
    return 10 + (Math.abs(Math.min(0, clamped)) / 80) * 215;
  };

  const buildCurvePath = (pts: number[]) => {
    return pts
      .map((v, i) => {
        const x = (i / (pts.length - 1)) * 700;
        const y = toChartY(v);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const apexPath = buildCurvePath(adjustedApexCurve);
  const apexAreaPath = `${apexPath} L 700 240 L 0 240 Z`;
  const benchmarkPath = buildCurvePath(scenario.benchmarkCurve);
  const unhedgedPath = buildCurvePath(scenario.unhedgedCryptoCurve);

  const handleRunCustomSim = () => {
    setIsRunningSim(true);
    setTimeout(() => {
      setSimSeedOffset((prev) => (prev === 0 ? 1.2 : prev === 1.2 ? -0.9 : 0));
      setIsRunningSim(false);
      pushToast(
        '10,000-Path Monte Carlo Converged',
        `Scenario "${scenario.name}" recalculated with Gaussian Copula + Jump Diffusion.`,
        'secondary'
      );
    }, 950);
  };

  const handleApplyDefensivePreset = () => {
    setDriftThreshold(autoWidenBlackSwan ? 10.0 : 7.5);
    setYieldSweepEnabled(true);
    pushToast(
      'Defensive Preset Applied to Live Sandbox',
      `Drift band updated to ±${autoWidenBlackSwan ? '10.0' : '7.5'}% with ${
        instantCashSweep ? '25% emergency cash sweep' : '5.2% yield sweep'
      } armed.`,
      'secondary'
    );
  };

  const handleResetBaseline = () => {
    setAutoWidenBlackSwan(true);
    setInstantCashSweep(false);
    setMicroRebalanceBins(true);
    setSimSeedOffset(0);
    setActiveScenarioId(STRESS_SCENARIOS[0].id);
    pushToast('Stress Parameters Reset', 'Restored baseline 2020 COVID calibration.', 'primary');
  };

  return (
    <div className="flex flex-col w-full p-4 lg:p-6 gap-5">
      {/* Top Command & Status Bar */}
      <div className="flex flex-col gap-4 bg-surface-container-low rounded-xl p-5 shadow-xl relative overflow-hidden border border-outline-variant/15">
        <div className="absolute -right-24 -top-24 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 relative z-10">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[10px] tracking-wider uppercase bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold">
                INSTITUTIONAL QUANT SUITE
              </span>
              <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-secondary" />
                Active Model: Monte Carlo (10,000 Paths) + Historical Scenario Engine
              </span>
              <span className="text-[10px] font-mono text-secondary bg-on-secondary-fixed-variant/30 px-2 py-0.5 rounded">
                CALIBRATED: 12ms AGO
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-[26px] lg:text-[28px] text-on-surface tracking-tight font-bold">
                {t.stressTest.title}
              </h1>
              <ShieldCheck className="w-6 h-6 text-primary shrink-0" />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isRunningSim}
              onClick={handleRunCustomSim}
              className="flex items-center gap-1.5 bg-primary hover:bg-primary-container text-on-primary text-[12.5px] font-semibold px-4 py-2 rounded-lg shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
            >
              {isRunningSim ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <PlayCircle className="w-4 h-4" />
              )}
              <span>{isRunningSim ? t.stressTest.runningSim : t.stressTest.runSim}</span>
            </button>
            <button
              type="button"
              onClick={() => openAuditModal('audit')}
              className="flex items-center gap-1.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[12.5px] font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{t.settings.exportAuditCert}</span>
            </button>
          </div>
        </div>

        {/* Scenario Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 relative z-10">
          <span className="text-[10.5px] uppercase font-semibold text-outline shrink-0 mr-1">
            Crisis Scenarios:
          </span>
          {STRESS_SCENARIOS.map((sc) => {
            const active = sc.id === scenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveScenarioId(sc.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {active && <span className="w-2 h-2 rounded-full bg-surface-container-lowest" />}
                <span>
                  {sc.name}
                  {active ? ' (Active)' : ''}
                </span>
              </button>
            );
          })}
        </div>

        {/* Top 5-KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1 relative z-10">
          <div className="bg-surface-container rounded-lg p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-outline">
              <span className="text-[10px] uppercase font-semibold">Baseline Drawdown</span>
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
                -8.4%
              </span>
              <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/30 px-1.5 rounded font-medium">
                95% Conf
              </span>
            </div>
            <div className="text-[11.5px] text-on-surface-variant mt-1">Normal drift parameter</div>
          </div>

          <div className="bg-surface-container rounded-lg p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-outline">
              <span className="text-[10px] uppercase font-semibold">Worst-Case Historical</span>
              <AlertTriangle className="w-4 h-4 text-error" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[22px] text-error font-bold tabular-nums font-mono">
                {effectiveApexDrawdown}%
              </span>
              <span className="text-[10px] text-error bg-error-container/30 px-1.5 rounded font-medium">
                {scenario.shortTag}
              </span>
            </div>
            <div className="text-[11.5px] text-on-surface-variant mt-1 tabular-nums">
              vs {scenario.benchmarkName} {scenario.benchmarkDrop}%
            </div>
          </div>

          <div className="bg-surface-container rounded-lg p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-outline">
              <span className="text-[10px] uppercase font-semibold">Recovery Horizon</span>
              <Clock className="w-4 h-4 text-secondary" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
                {scenario.recoveryDays} Days
              </span>
              <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/30 px-1.5 rounded font-medium">
                -48% Time
              </span>
            </div>
            <div className="text-[11.5px] text-on-surface-variant mt-1">
              Dynamic rebalance enabled
            </div>
          </div>

          <div className="bg-surface-container rounded-lg p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-outline">
              <span className="text-[10px] uppercase font-semibold">VaR (99% / 1-Day)</span>
              <Shield className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
                ${scenario.var99Usd.toLocaleString()}
              </span>
              <span className="text-[10px] text-outline font-mono">USD</span>
            </div>
            <div className="text-[11.5px] text-on-surface-variant mt-1 tabular-nums">
              {((scenario.var99Usd / 125480) * 100).toFixed(2)}% of total capital
            </div>
          </div>

          <div className="bg-surface-container rounded-lg p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-outline">
              <span className="text-[10px] uppercase font-semibold">Sharpe (Stress-Adj)</span>
              <TrendingUp className="w-4 h-4 text-secondary" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[22px] text-secondary font-bold tabular-nums font-mono">
                {scenario.sharpeStressAdj.toFixed(2)}
              </span>
              <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/30 px-1.5 rounded font-medium">
                +0.38 Alpha
              </span>
            </div>
            <div className="text-[11.5px] text-on-surface-variant mt-1">Risk-free hurdle: 4.25%</div>
          </div>
        </div>
      </div>

      {/* Main Body Grid: 65% Left / 35% Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Crisis Trajectory Chart Pod */}
          <div className="bg-surface-container-low rounded-xl p-5 shadow-xl flex flex-col gap-4 border border-outline-variant/15">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-display text-[18px] text-on-surface font-bold">
                    Crisis Trajectory &amp; Comparative Drawdown
                  </span>
                  <span className="text-[10px] bg-surface-container-high text-primary px-1.5 py-0.5 rounded font-mono">
                    T+60 DAYS
                  </span>
                </div>
                <span className="text-[12px] text-outline">{scenario.description}</span>
              </div>

              <div className="flex items-center gap-4 text-[12px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-1 bg-primary rounded-full" />
                  <span className="text-on-surface font-medium">Apex Portfolio</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-1 bg-error rounded-full" />
                  <span className="text-outline">TradFi Benchmark</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-1 bg-surface-bright rounded-full" />
                  <span className="text-outline">Unhedged Crypto</span>
                </div>
              </div>
            </div>

            {/* Interactive SVG Chart */}
            <div
              className="relative w-full h-72 bg-surface-container-lowest rounded-lg p-3 flex flex-col justify-between overflow-hidden"
              onMouseLeave={() => setHoveredDayIdx(null)}
            >
              {/* Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none opacity-20">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-full h-px bg-outline" />
                ))}
              </div>

              {/* Y-Axis Labels */}
              <div className="absolute left-2 top-3 bottom-7 flex flex-col justify-between text-[10px] text-outline tabular-nums font-mono pointer-events-none">
                <span>0.0%</span>
                <span>-20.0%</span>
                <span>-40.0%</span>
                <span>-60.0%</span>
                <span>-80.0%</span>
              </div>

              {/* Hover Tooltip */}
              {hoveredDayIdx !== null && (
                <div className="absolute top-3 right-3 z-20 bg-surface-container-low/95 border border-outline-variant/30 rounded-lg px-3 py-2 text-[11px] font-mono tabular-nums shadow-lg pointer-events-none flex flex-col gap-0.5">
                  <span className="text-primary font-bold">{DAY_LABELS[hoveredDayIdx]}</span>
                  <span className="text-on-surface">
                    Apex: <strong className="text-primary">{adjustedApexCurve[hoveredDayIdx]}%</strong>
                  </span>
                  <span className="text-on-surface-variant">
                    Benchmark:{' '}
                    <strong className="text-error">{scenario.benchmarkCurve[hoveredDayIdx]}%</strong>
                  </span>
                  <span className="text-outline">
                    Unhedged: {scenario.unhedgedCryptoCurve[hoveredDayIdx]}%
                  </span>
                </div>
              )}

              <div className="relative w-full h-full pl-11 pr-2 pt-2">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 700 240" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="apexGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#4cd7f6" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#4cd7f6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Rebalance Event Line */}
                  <line
                    opacity="0.45"
                    stroke="#869397"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                    x1="280"
                    x2="280"
                    y1="0"
                    y2="240"
                  />
                  <text fill="#4cd7f6" fontSize="10" fontWeight="600" x="286" y="18">
                    REBALANCE TRIGGER ({scenario.troughDayLabel})
                  </text>

                  {/* Unhedged Crypto */}
                  <path
                    d={unhedgedPath}
                    fill="none"
                    stroke="#3d494c"
                    strokeDasharray="3 3"
                    strokeWidth="1.5"
                  />

                  {/* Benchmark */}
                  <path
                    d={benchmarkPath}
                    fill="none"
                    opacity="0.85"
                    stroke="#ffb4ab"
                    strokeWidth="2"
                  />

                  {/* Apex Fill + Curve */}
                  <path d={apexAreaPath} fill="url(#apexGrad)" />
                  <path d={apexPath} fill="none" stroke="#4cd7f6" strokeWidth="3" />

                  {/* Interactive Hover Columns */}
                  {adjustedApexCurve.map((val, idx) => {
                    const cx = (idx / (adjustedApexCurve.length - 1)) * 700;
                    const cy = toChartY(val);
                    const by = toChartY(scenario.benchmarkCurve[idx]);
                    return (
                      <g key={idx} onMouseEnter={() => setHoveredDayIdx(idx)} className="cursor-crosshair">
                        <rect x={cx - 45} y={0} width={90} height={240} fill="transparent" />
                        {(idx === 3 || hoveredDayIdx === idx) && (
                          <>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={hoveredDayIdx === idx ? 5.5 : 4}
                              fill="#0c1322"
                              stroke="#4cd7f6"
                              strokeWidth="2"
                            />
                            <circle
                              cx={cx}
                              cy={by}
                              r={hoveredDayIdx === idx ? 5 : 4}
                              fill="#0c1322"
                              stroke="#ffb4ab"
                              strokeWidth="2"
                            />
                          </>
                        )}
                      </g>
                    );
                  })}

                  {/* Annotation Badge */}
                  <g transform="translate(155, 52)">
                    <rect
                      fill="#191f2f"
                      height="38"
                      opacity="0.95"
                      rx="4"
                      stroke="#4cd7f6"
                      strokeWidth="0.75"
                      width="115"
                    />
                    <text fill="#bcc9cd" fontSize="9.5" x="8" y="16">
                      Apex Min: {effectiveApexDrawdown}%
                    </text>
                    <text fill="#4edea3" fontSize="9.5" fontWeight="600" x="8" y="30">
                      +{effectiveAlphaCushion}% Outperf.
                    </text>
                  </g>
                </svg>
              </div>

              {/* X-Axis Labels */}
              <div className="flex justify-between pl-11 pr-2 pt-1 text-[10px] text-outline tabular-nums font-mono">
                {DAY_LABELS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
            </div>

            {/* Metric Micro-Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container rounded-lg p-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <Sliders className="w-4 h-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-outline uppercase">Peak Drift Compression</span>
                  <span className="text-[12.5px] text-on-surface font-semibold tabular-nums font-mono">
                    {scenario.peakDriftCompression}% Max Drift
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-outline uppercase">Hedging Efficiency Ratio</span>
                  <span className="text-[12.5px] text-secondary font-semibold tabular-nums font-mono">
                    {effectiveHedgeEff}% Absorbed
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <Clock className="w-4 h-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] text-outline uppercase">Time-to-Par Recovery</span>
                  <span className="text-[12.5px] text-on-surface font-semibold tabular-nums font-mono">
                    {scenario.recoveryDays} Trading Days
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Historical Crisis Matrix Table */}
          <div className="bg-surface-container-low rounded-xl p-5 shadow-xl flex flex-col gap-3 border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-display text-[17px] text-on-surface font-bold">
                  Historical Crisis Stress Matrix
                </h2>
                <span className="text-[12px] text-outline">
                  Click any historical crisis model to load its trajectory and tail distribution
                </span>
              </div>
              <span className="text-[10px] text-on-surface-variant font-mono bg-surface-container px-2.5 py-1 rounded">
                5 MODELS ACTIVE
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="text-outline text-[10px] uppercase bg-surface-container-lowest/50">
                    <th className="py-2.5 px-3 rounded-l">Scenario Name</th>
                    <th className="py-2.5 px-2">TradFi / Benchmark</th>
                    <th className="py-2.5 px-2">Apex Portfolio</th>
                    <th className="py-2.5 px-2">Alpha Cushion</th>
                    <th className="py-2.5 px-2">Hedge Efficiency</th>
                    <th className="py-2.5 px-3 rounded-r text-right">Recovery Horizon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {STRESS_SCENARIOS.map((row) => {
                    const isActive = row.id === scenario.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setActiveScenarioId(row.id)}
                        className={`cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-primary/10 hover:bg-primary/15'
                            : 'hover:bg-surface-container'
                        }`}
                      >
                        <td className="py-3 px-3 font-semibold text-on-surface flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isActive ? 'bg-secondary' : 'bg-outline-variant'
                            }`}
                          />
                          <span>{row.name}</span>
                          {isActive && (
                            <span className="text-[9.5px] bg-primary text-on-primary px-1.5 py-0.2 rounded font-bold">
                              ACTIVE
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-error font-medium tabular-nums font-mono">
                          {row.benchmarkDrop}%
                        </td>
                        <td className="py-3 px-2 text-on-surface font-bold tabular-nums font-mono">
                          {row.apexDrawdown}%
                        </td>
                        <td className="py-3 px-2 text-secondary font-semibold tabular-nums font-mono">
                          +{row.alphaCushion}%
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                              <div
                                className="h-full bg-secondary"
                                style={{ width: `${row.hedgeEfficiency}%` }}
                              />
                            </div>
                            <span className="text-[11px] tabular-nums font-mono text-on-surface">
                              {row.hedgeEfficiency}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-mono text-on-surface">
                          {row.recoveryDays} Days
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Monte Carlo Terminal Distribution Pod */}
          <div className="bg-surface-container-low rounded-xl p-5 shadow-xl flex flex-col gap-4 border border-outline-variant/15">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="font-display text-[17px] text-on-surface font-bold">
                  Monte Carlo Terminal Distribution (10k Iterations)
                </h2>
                <span className="text-[12px] text-outline">
                  Stochastic regime shifts evaluated under high volatility condition (VIX &gt; 45)
                </span>
              </div>
              <span className="text-[10.5px] text-on-surface bg-surface-container px-2.5 py-1 rounded self-start">
                Gaussian Copula + Jump Diffusion
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* 5th Percentile */}
              <div className="bg-surface-container rounded-lg p-3.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-outline">
                  <span className="text-[10px] uppercase font-semibold">
                    5th Percentile (Severe Tail)
                  </span>
                  <AlertCircle className="w-4 h-4 text-error" />
                </div>
                <div className="font-display text-[22px] text-error font-bold tabular-nums font-mono">
                  ${scenario.monteCarlo.p5Value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center justify-between text-[12px] mt-1">
                  <span className="text-on-surface-variant">Max Portfolio Shock:</span>
                  <span className="text-error font-semibold tabular-nums font-mono">
                    {scenario.monteCarlo.p5Pct}%
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1 rounded-full overflow-hidden mt-1">
                  <div className="w-[22%] h-full bg-error" />
                </div>
              </div>

              {/* 50th Percentile */}
              <div className="bg-surface-container rounded-lg p-3.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-outline">
                  <span className="text-[10px] uppercase font-semibold">
                    50th Percentile (Median)
                  </span>
                  <BarChart3 className="w-4 h-4 text-primary" />
                </div>
                <div className="font-display text-[22px] text-on-surface font-bold tabular-nums font-mono">
                  ${scenario.monteCarlo.p50Value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center justify-between text-[12px] mt-1">
                  <span className="text-on-surface-variant">Expected Terminal:</span>
                  <span
                    className={`font-semibold tabular-nums font-mono ${
                      scenario.monteCarlo.p50Pct >= 0 ? 'text-secondary' : 'text-error'
                    }`}
                  >
                    {scenario.monteCarlo.p50Pct >= 0 ? '+' : ''}
                    {scenario.monteCarlo.p50Pct}%
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1 rounded-full overflow-hidden mt-1">
                  <div className="w-[52%] h-full bg-primary" />
                </div>
              </div>

              {/* 95th Percentile */}
              <div className="bg-surface-container rounded-lg p-3.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-outline">
                  <span className="text-[10px] uppercase font-semibold">
                    95th Percentile (Bull Resilient)
                  </span>
                  <TrendingUp className="w-4 h-4 text-secondary" />
                </div>
                <div className="font-display text-[22px] text-secondary font-bold tabular-nums font-mono">
                  ${scenario.monteCarlo.p95Value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className="flex items-center justify-between text-[12px] mt-1">
                  <span className="text-on-surface-variant">Rebound Alpha:</span>
                  <span className="text-secondary font-semibold tabular-nums font-mono">
                    +{scenario.monteCarlo.p95Pct}%
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1 rounded-full overflow-hidden mt-1">
                  <div className="w-[95%] h-full bg-secondary" />
                </div>
              </div>
            </div>

            {/* Terminal Histogram */}
            <div className="bg-surface-container-lowest rounded-lg p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] text-outline font-semibold">
                <span>TERMINAL PROBABILITY DENSITY CURVE</span>
                <span className="text-primary font-mono">
                  {hoveredBarIdx !== null
                    ? scenario.monteCarlo.histogram[hoveredBarIdx].label
                    : '10,000 SCENARIO RUNS'}
                </span>
              </div>
              <div className="h-24 flex items-end gap-1.5 pt-2">
                {scenario.monteCarlo.histogram.map((bar, idx) => {
                  const toneClass =
                    bar.tone === 'error'
                      ? 'bg-error/65 hover:bg-error'
                      : bar.tone === 'primary'
                      ? 'bg-primary/70 hover:bg-primary'
                      : 'bg-secondary/65 hover:bg-secondary';
                  return (
                    <div
                      key={bar.label}
                      onMouseEnter={() => setHoveredBarIdx(idx)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                      title={bar.label}
                      className={`w-full ${toneClass} rounded-t transition-all cursor-pointer`}
                      style={{ height: `${bar.height}%` }}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-outline pt-1">
                <span>$85k (Extreme Tail)</span>
                <span className="text-primary font-semibold">$125,000 (Current Par)</span>
                <span>$165k (Recovery Surge)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Asset Vulnerability Card */}
          <div className="bg-surface-container-low rounded-xl p-5 shadow-xl flex flex-col gap-3 border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-display text-[17px] text-on-surface font-bold">
                  Asset Vulnerability
                </h2>
                <span className="text-[12px] text-outline">
                  Stress Beta &amp; Standalone Drawdown Risk
                </span>
              </div>
              <Network className="w-5 h-5 text-outline" />
            </div>

            <div className="flex flex-col gap-2.5">
              {/* NVDA */}
              <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-bold text-on-surface">NVDA</span>
                    <span className="text-[10px] text-outline bg-surface-container-high px-1.5 rounded">
                      Beta 1.65
                    </span>
                  </div>
                  <span className="text-[10px] text-error bg-error-container/30 px-1.5 py-0.5 rounded font-semibold">
                    HIGH SENSITIVITY
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-on-surface-variant">Projected Unhedged Shock:</span>
                  <span className="text-error font-semibold tabular-nums font-mono">-28.4%</span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className="w-[85%] h-full bg-error" />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-outline">
                  <span>Allocation: 26.0%</span>
                  <span className="text-on-surface-variant">Drift Band: ±5.0%</span>
                </div>
              </div>

              {/* ETH & SOL */}
              <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-bold text-on-surface">ETH &amp; SOL Basket</span>
                    <span className="text-[10px] text-outline bg-surface-container-high px-1.5 rounded">
                      Beta 1.82
                    </span>
                  </div>
                  <span className="text-[10px] text-error bg-error-container/30 px-1.5 py-0.5 rounded font-semibold">
                    VOLATILE
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-on-surface-variant">Drawdown Buffer:</span>
                  <span className="text-secondary font-semibold tabular-nums font-mono">
                    ACTIVE (Mitigates 42%)
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className="w-[72%] h-full bg-tertiary-container" />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-outline">
                  <span>Allocation: 10.8%</span>
                  <span className="text-secondary">Floor: $2,840 ETH</span>
                </div>
              </div>

              {/* BTC */}
              <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-bold text-on-surface">BTC Core Reserve</span>
                    <span className="text-[10px] text-outline bg-surface-container-high px-1.5 rounded">
                      Beta 1.15
                    </span>
                  </div>
                  <span className="text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-semibold">
                    MODERATE
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-on-surface-variant">Est. Shock Drawdown:</span>
                  <span className="text-on-surface font-semibold tabular-nums font-mono">
                    -14.2%
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className="w-[45%] h-full bg-primary" />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-outline">
                  <span>Allocation: 25.5%</span>
                  <span className="text-on-surface-variant">Hedge: Inverse CME Short</span>
                </div>
              </div>

              {/* USD Yield Vault */}
              <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-bold text-on-surface">USD Yield Vault</span>
                    <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/30 px-1.5 rounded">
                      Beta 0.00
                    </span>
                  </div>
                  <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/40 px-1.5 py-0.5 rounded font-semibold">
                    FORTRESS CASH
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-on-surface-variant">5.2% APY Yield Buffer:</span>
                  <span className="text-secondary font-semibold tabular-nums font-mono">
                    +$3,015 Liquidity
                  </span>
                </div>
                <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                  <div className="w-full h-full bg-secondary" />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-outline">
                  <span>Allocation: 12.5%</span>
                  <span className="text-secondary">Instant Rebalance Fuel</span>
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Rebalance Hedging */}
          <div className="bg-surface-container-low rounded-xl p-5 shadow-xl flex flex-col gap-3 border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-display text-[17px] text-on-surface font-bold">
                  Dynamic Rebalance Hedging
                </h2>
                <span className="text-[12px] text-outline">
                  Algorithmic risk triggers during severe market dislocations
                </span>
              </div>
              <Sliders className="w-5 h-5 text-secondary" />
            </div>

            <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-1 border border-primary/25">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-outline uppercase font-semibold">
                  Active Algorithmic Rule
                </span>
                <span className="text-[10px] text-secondary font-mono font-semibold">
                  MITIGATES -{(22.4 + hedgeBonus).toFixed(1)}%
                </span>
              </div>
              <div className="text-[12.5px] text-on-surface font-semibold">
                Dynamic Drift Band: ±{autoWidenBlackSwan ? '10.0' : '7.5'}% Threshold
              </div>
              <p className="text-[11.5px] text-on-surface-variant leading-snug">
                Prevents costly premature whipsaws in low-liquidity shocks while ensuring rebalance
                orders fire if volatility expands past normal deviations.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <label className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12.5px] text-on-surface font-medium">
                    Auto-Widen Band to ±10% on Black Swan
                  </span>
                  <span className="text-[11px] text-outline">
                    Conserves gas &amp; slippage when spread &gt; 120 bps
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoWidenBlackSwan}
                  onChange={(e) => setAutoWidenBlackSwan(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-primary cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12.5px] text-on-surface font-medium">
                    Instant Yield Sweep to 25% Cash
                  </span>
                  <span className="text-[11px] text-outline">
                    Auto-liquidates risk assets if VIX breaches 50 threshold
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={instantCashSweep}
                  onChange={(e) => setInstantCashSweep(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-primary cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12.5px] text-on-surface font-medium">
                    Auto-Execute Micro-Rebalancing Bins
                  </span>
                  <span className="text-[11px] text-outline">
                    Splits large rebalance blocks into 8 TWAP tranches
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={microRebalanceBins}
                  onChange={(e) => setMicroRebalanceBins(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-primary cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleApplyDefensivePreset}
                className="w-full flex items-center justify-center gap-1.5 bg-secondary-container hover:bg-secondary text-on-secondary text-[12.5px] py-2.5 rounded-lg font-semibold transition-all shadow-md cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Apply Defensive Preset to Live Sandbox</span>
              </button>
              <button
                type="button"
                onClick={handleResetBaseline}
                className="w-full flex items-center justify-center gap-1.5 bg-surface-container hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12.5px] py-2 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Stress Baseline Parameters</span>
              </button>
            </div>
          </div>

          {/* Risk Officer Validation */}
          <div className="bg-surface-container-low rounded-xl p-4 shadow-xl flex items-center justify-between border border-outline-variant/15">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-outline uppercase font-semibold">
                  Risk Desk Validation
                </span>
                <span className="text-[13px] text-on-surface font-semibold">
                  Institutional Grade A+
                </span>
              </div>
            </div>
            <span className="text-[10.5px] text-secondary bg-on-secondary-fixed-variant/30 px-2 py-0.5 rounded font-mono font-semibold">
              PASSED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
