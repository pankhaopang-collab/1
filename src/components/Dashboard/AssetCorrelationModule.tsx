import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Grid3x3,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { AssetClass } from '../../types/workstation';

type CorrHorizon = '30D' | '90D' | '1Y';

interface FactorProfile {
  equityBeta: number;
  techGrowth: number;
  cryptoBeta: number;
  rateSensitivity: number;
  commoditySafeHaven: number;
  idiosyncraticVol: number;
}

const ASSET_FACTORS: Record<string, FactorProfile> = {
  NVDA: { equityBeta: 0.72, techGrowth: 0.95, cryptoBeta: 0.28, rateSensitivity: -0.22, commoditySafeHaven: -0.05, idiosyncraticVol: 0.45 },
  BTC: { equityBeta: 0.25, techGrowth: 0.34, cryptoBeta: 0.94, rateSensitivity: -0.15, commoditySafeHaven: 0.14, idiosyncraticVol: 0.42 },
  SPY: { equityBeta: 0.98, techGrowth: 0.55, cryptoBeta: 0.16, rateSensitivity: -0.18, commoditySafeHaven: 0.02, idiosyncraticVol: 0.14 },
  'USD YIELD': { equityBeta: -0.06, techGrowth: -0.08, cryptoBeta: -0.04, rateSensitivity: 0.85, commoditySafeHaven: 0.15, idiosyncraticVol: 0.04 },
  ETH: { equityBeta: 0.24, techGrowth: 0.32, cryptoBeta: 0.91, rateSensitivity: -0.14, commoditySafeHaven: 0.08, idiosyncraticVol: 0.46 },
  SOL: { equityBeta: 0.21, techGrowth: 0.29, cryptoBeta: 0.87, rateSensitivity: -0.12, commoditySafeHaven: 0.04, idiosyncraticVol: 0.62 },
  QQQ: { equityBeta: 0.88, techGrowth: 0.89, cryptoBeta: 0.24, rateSensitivity: -0.24, commoditySafeHaven: -0.03, idiosyncraticVol: 0.18 },
  MSFT: { equityBeta: 0.81, techGrowth: 0.82, cryptoBeta: 0.15, rateSensitivity: -0.20, commoditySafeHaven: 0.00, idiosyncraticVol: 0.24 },
  GLD: { equityBeta: 0.04, techGrowth: -0.05, cryptoBeta: 0.12, rateSensitivity: 0.32, commoditySafeHaven: 0.94, idiosyncraticVol: 0.22 },
  AVAX: { equityBeta: 0.19, techGrowth: 0.26, cryptoBeta: 0.83, rateSensitivity: -0.10, commoditySafeHaven: 0.03, idiosyncraticVol: 0.68 },
  LINK: { equityBeta: 0.20, techGrowth: 0.24, cryptoBeta: 0.81, rateSensitivity: -0.09, commoditySafeHaven: 0.05, idiosyncraticVol: 0.60 },
  SGOV: { equityBeta: -0.08, techGrowth: -0.09, cryptoBeta: -0.05, rateSensitivity: 0.88, commoditySafeHaven: 0.18, idiosyncraticVol: 0.03 },
};

function defaultProfileForClass(assetClass: AssetClass): FactorProfile {
  if (assetClass === 'Crypto') {
    return { equityBeta: 0.22, techGrowth: 0.28, cryptoBeta: 0.88, rateSensitivity: -0.12, commoditySafeHaven: 0.06, idiosyncraticVol: 0.55 };
  }
  if (assetClass === 'Treasury / Yield') {
    return { equityBeta: -0.06, techGrowth: -0.08, cryptoBeta: -0.04, rateSensitivity: 0.85, commoditySafeHaven: 0.15, idiosyncraticVol: 0.04 };
  }
  if (assetClass === 'Commodity') {
    return { equityBeta: 0.05, techGrowth: -0.04, cryptoBeta: 0.10, rateSensitivity: 0.30, commoditySafeHaven: 0.92, idiosyncraticVol: 0.24 };
  }
  return { equityBeta: 0.85, techGrowth: 0.70, cryptoBeta: 0.18, rateSensitivity: -0.20, commoditySafeHaven: 0.00, idiosyncraticVol: 0.26 };
}

function deterministicNoise(seedA: number, seedB: number): number {
  const x = Math.sin(seedA * 12.9898 + seedB * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function buildReturnSeries(
  symbol: string,
  assetClass: AssetClass,
  liveChange24h: number,
  horizon: CorrHorizon
): number[] {
  const profile = ASSET_FACTORS[symbol] ?? defaultProfileForClass(assetClass);
  const periods = horizon === '30D' ? 30 : horizon === '90D' ? 60 : 90;
  const horizonTilt = horizon === '30D' ? 1.12 : horizon === '90D' ? 1.0 : 0.92;
  const symbolSeed = symbol.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const series: number[] = [];
  for (let t = 0; t < periods; t++) {
    // 5 orthogonal macro/market factor waves
    const fEq = Math.sin(t * 0.62 + 0.4) * 0.75 + Math.cos(t * 1.15) * 0.45;
    const fTech = Math.sin(t * 0.71 + 0.9) * 0.65 + Math.cos(t * 1.48 + 0.3) * 0.5;
    const fCry = Math.cos(t * 0.89 + 1.7) * 0.85 + Math.sin(t * 1.93) * 0.55;
    const fRate = -Math.sin(t * 0.43 + 2.1) * 0.6 + Math.cos(t * 0.95 + 1.1) * 0.35;
    const fCom = Math.sin(t * 0.51 + 3.4) * 0.75 + Math.cos(t * 1.21 + 2.2) * 0.4;
    const idio = deterministicNoise(symbolSeed + t * 3, periods) * profile.idiosyncraticVol;

    const livePulse = t === periods - 1 ? (liveChange24h / 100) * 8 : 0;

    const r =
      profile.equityBeta * fEq * horizonTilt +
      profile.techGrowth * fTech +
      profile.cryptoBeta * fCry * horizonTilt +
      profile.rateSensitivity * fRate +
      profile.commoditySafeHaven * fCom +
      idio +
      livePulse;

    series.push(r);
  }
  return series;
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }
  const denom = Math.sqrt(varX * varY);
  if (denom <= 1e-12) return 0;
  return Math.max(-1, Math.min(1, cov / denom));
}

interface CorrelationCell {
  row: string;
  col: string;
  r: number;
  combinedWeight: number;
}

export const AssetCorrelationModule: React.FC = () => {
  const { holdings, language, setActiveRoute } = useWorkstation();
  const isThai = language === 'th';

  const [horizon, setHorizon] = useState<CorrHorizon>('90D');
  const [hoveredCell, setHoveredCell] = useState<CorrelationCell | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const {
    topHoldings,
    cells,
    highRiskPairs,
    bestDiversifiers,
    diversificationScore,
    avgPairwiseCorr,
  } = useMemo(() => {
    const top = [...holdings]
      .sort((a, b) => b.currentWeight - a.currentWeight)
      .slice(0, 6);

    const seriesMap = new Map<string, number[]>();
    top.forEach((h) => {
      seriesMap.set(h.symbol, buildReturnSeries(h.symbol, h.assetClass, h.change24h, horizon));
    });

    const matrixCells: CorrelationCell[] = [];
    const upperPairs: CorrelationCell[] = [];

    for (let i = 0; i < top.length; i++) {
      for (let j = 0; j < top.length; j++) {
        const a = top[i];
        const b = top[j];
        const r =
          i === j
            ? 1
            : Number(
                pearsonCorrelation(
                  seriesMap.get(a.symbol) ?? [],
                  seriesMap.get(b.symbol) ?? []
                ).toFixed(2)
              );
        const combinedWeight = Number((a.currentWeight + b.currentWeight).toFixed(1));
        const cell: CorrelationCell = {
          row: a.symbol,
          col: b.symbol,
          r,
          combinedWeight,
        };
        matrixCells.push(cell);
        if (i < j) {
          upperPairs.push(cell);
        }
      }
    }

    const crowded = [...upperPairs]
      .filter((p) => p.r >= 0.55)
      .sort((a, b) => b.r * b.combinedWeight - a.r * a.combinedWeight);

    const diversifiers = [...upperPairs]
      .filter((p) => p.r <= 0.15)
      .sort((a, b) => a.r - b.r);

    const avgR =
      upperPairs.length > 0
        ? upperPairs.reduce((acc, p) => acc + p.r, 0) / upperPairs.length
        : 0;

    // Diversification score: 100 when avg pairwise correlation <= 0, scales down as avg correlation rises
    const divScore = Math.max(12, Math.min(98, Math.round((1 - Math.max(0, avgR)) * 100)));

    return {
      topHoldings: top,
      cells: matrixCells,
      highRiskPairs: crowded.slice(0, 3),
      bestDiversifiers: diversifiers.slice(0, 2),
      diversificationScore: divScore,
      avgPairwiseCorr: Number(avgR.toFixed(2)),
    };
  }, [holdings, horizon]);

  const activeCell = hoveredCell ?? highRiskPairs[0] ?? cells[1] ?? null;

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || topHoldings.length === 0) return;

    const symbols = topHoldings.map((h) => h.symbol);
    const margin = { top: 38, right: 12, bottom: 12, left: 76 };
    const cellSize = 48;
    const gridSize = symbols.length * cellSize;
    const totalW = margin.left + gridSize + margin.right;
    const totalH = margin.top + gridSize + margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${totalW} ${totalH}`);

    const root = svg
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    const band = d3
      .scaleBand<string>()
      .domain(symbols)
      .range([0, gridSize])
      .padding(0.08);

    // Diverging institutional correlation color scale:
    // -1.0 (Hedge / Emerald) -> 0.0 (Uncorrelated / Deep Slate) -> +0.5 (Moderate / Cyan) -> +1.0 (Crowded / Coral)
    const colorScale = d3
      .scaleLinear<string>()
      .domain([-1, -0.15, 0.25, 0.65, 1])
      .range(['#4edea3', '#1d363a', '#192438', '#0ea5c6', '#ff817a'])
      .clamp(true);

    // Column headers (top)
    root
      .selectAll('.col-label')
      .data(symbols)
      .join('text')
      .attr('class', 'col-label')
      .attr('x', (d) => (band(d) ?? 0) + band.bandwidth() / 2)
      .attr('y', -12)
      .attr('text-anchor', 'middle')
      .attr('fill', (d) =>
        activeCell && (activeCell.col === d || activeCell.row === d) ? '#4cd7f6' : '#bcc9cd'
      )
      .attr('font-size', '10.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', (d) =>
        activeCell && (activeCell.col === d || activeCell.row === d) ? '700' : '600'
      )
      .text((d) => (d === 'USD YIELD' ? 'YIELD' : d));

    // Row headers (left)
    root
      .selectAll('.row-label')
      .data(symbols)
      .join('text')
      .attr('class', 'row-label')
      .attr('x', -10)
      .attr('y', (d) => (band(d) ?? 0) + band.bandwidth() / 2 + 3.5)
      .attr('text-anchor', 'end')
      .attr('fill', (d) =>
        activeCell && (activeCell.col === d || activeCell.row === d) ? '#4cd7f6' : '#bcc9cd'
      )
      .attr('font-size', '10.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', (d) =>
        activeCell && (activeCell.col === d || activeCell.row === d) ? '700' : '600'
      )
      .text((d) => (d === 'USD YIELD' ? 'USD YIELD' : d));

    // Heatmap cells
    const cellGroups = root
      .selectAll<SVGGElement, CorrelationCell>('.corr-cell')
      .data(cells)
      .join('g')
      .attr('class', 'corr-cell')
      .style('cursor', 'pointer')
      .on('mouseenter', (_event, d) => {
        setHoveredCell(d);
      })
      .on('click', (_event, d) => {
        setHoveredCell(d);
      });

    cellGroups
      .append('rect')
      .attr('x', (d) => band(d.col) ?? 0)
      .attr('y', (d) => band(d.row) ?? 0)
      .attr('width', band.bandwidth())
      .attr('height', band.bandwidth())
      .attr('rx', 6)
      .attr('fill', (d) => (d.row === d.col ? '#232a3a' : colorScale(d.r)))
      .attr('stroke', (d) => {
        if (activeCell && activeCell.row === d.row && activeCell.col === d.col) {
          return '#4cd7f6';
        }
        return d.row === d.col ? '#3d494c' : 'rgba(61,73,76,0.35)';
      })
      .attr('stroke-width', (d) =>
        activeCell && activeCell.row === d.row && activeCell.col === d.col ? 2 : 1
      );

    cellGroups
      .append('text')
      .attr('x', (d) => (band(d.col) ?? 0) + band.bandwidth() / 2)
      .attr('y', (d) => (band(d.row) ?? 0) + band.bandwidth() / 2 + 3.5)
      .attr('text-anchor', 'middle')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', '10px')
      .attr('font-weight', (d) => (Math.abs(d.r) >= 0.6 && d.row !== d.col ? '700' : '600'))
      .attr('fill', (d) => {
        if (d.row === d.col) return '#869397';
        if (d.r >= 0.65) return '#1f0306';
        if (d.r <= -0.3) return '#002113';
        return '#dce2f7';
      })
      .text((d) => (d.row === d.col ? '1.00' : `${d.r >= 0 ? '+' : ''}${d.r.toFixed(2)}`));
  }, [topHoldings, cells, activeCell]);

  const classifyPair = (r: number, same: boolean) => {
    if (same) {
      return {
        label: isThai ? 'สินทรัพย์เดียวกัน (Self)' : 'Self-Correlation',
        cls: 'text-outline bg-surface-container-highest',
      };
    }
    if (r >= 0.7) {
      return {
        label: isThai ? 'กระจุกตัวสูง (ช่องโหว่กระจายความเสี่ยง)' : 'High Co-Movement · Diversification Gap',
        cls: 'text-error bg-error/15 border border-error/30',
      };
    }
    if (r >= 0.35) {
      return {
        label: isThai ? 'เคลื่อนไหวตามกันปานกลาง' : 'Moderate Positive Beta',
        cls: 'text-primary bg-primary/15 border border-primary/30',
      };
    }
    if (r <= -0.1) {
      return {
        label: isThai ? 'ช่วยป้องกันความเสี่ยง (Hedge)' : 'Natural Portfolio Hedge',
        cls: 'text-secondary bg-secondary/15 border border-secondary/30',
      };
    }
    return {
      label: isThai ? 'กระจายความเสี่ยงดี (ไม่สัมพันธ์กัน)' : 'Low Correlation · Good Diversifier',
      cls: 'text-secondary bg-secondary/10 border border-secondary/25',
    };
  };

  return (
    <section
      aria-label={isThai ? 'โมดูลวิเคราะห์สหสัมพันธ์สินทรัพย์' : 'Asset Correlation Heatmap Module'}
      className="w-full bg-surface-container-low rounded-xl p-4 sm:p-5 border border-outline-variant/15 shadow-md flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Grid3x3 className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-[16px] font-bold text-on-surface">
                {isThai ? 'เมทริกซ์สหสัมพันธ์สินทรัพย์ (D3 Heatmap)' : 'Asset Correlation Matrix'}
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded bg-surface-container-highest text-primary font-mono font-semibold">
                D3.js · Top {topHoldings.length} Sleeves
              </span>
            </div>
            <p className="text-[11.5px] text-outline">
              {isThai
                ? 'ค่าสัมประสิทธิ์สหสัมพันธ์ Pearson ระหว่างสินทรัพย์หลัก เพื่อตรวจจับจุดกระจุกตัวของความเสี่ยง'
                : 'Pairwise Pearson correlation coefficients across top holdings to surface diversification gaps'}
            </p>
          </div>
        </div>

        {/* Lookback Horizon Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg border border-outline-variant/20">
            {(['30D', '90D', '1Y'] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  horizon === h
                    ? 'bg-surface-container-high text-primary'
                    : 'text-outline hover:text-on-surface'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 12-Col Body: Left D3 Heatmap, Right Diversification Gap Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: D3 SVG Heatmap + Color Scale */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/15 flex flex-col gap-3">
          <div className="w-full overflow-x-auto flex justify-center">
            <svg
              ref={svgRef}
              className="w-full max-w-[430px] h-auto select-none"
              role="img"
              aria-label="D3 Asset Correlation Heatmap"
            />
          </div>

          {/* Diverging Color Scale Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-outline-variant/15 text-[10.5px]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-secondary">-1.0 Hedge</span>
              <div
                className="w-36 h-2 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #4edea3 0%, #1d363a 32%, #192438 52%, #0ea5c6 76%, #ff817a 100%)',
                }}
              />
              <span className="font-mono text-tertiary">+1.0 Crowded</span>
            </div>
            <span className="text-outline flex items-center gap-1">
              <Info className="w-3 h-3 text-primary" />
              {isThai ? 'วางเมาส์หรือคลิกช่องเพื่อดูรายละเอียด' : 'Hover or click any cell to inspect pair'}
            </span>
          </div>
        </div>

        {/* Right: Diversification Score + Gap Detector + Pair Inspector */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Diversification Score & Avg Correlation KPIs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-surface-container-lowest rounded-xl p-3 border border-outline-variant/15 flex flex-col gap-0.5">
              <span className="text-[10px] uppercase tracking-wider text-outline font-semibold">
                {isThai ? 'คะแนนกระจายความเสี่ยง' : 'Diversification Score'}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-[22px] font-bold tabular-nums ${
                    diversificationScore >= 65
                      ? 'text-secondary'
                      : diversificationScore >= 45
                      ? 'text-primary'
                      : 'text-tertiary'
                  }`}
                >
                  {diversificationScore}
                </span>
                <span className="text-[11px] font-mono text-outline">/ 100</span>
              </div>
              <span className="text-[10.5px] text-on-surface-variant">
                {diversificationScore >= 65
                  ? isThai
                    ? 'กระจายความเสี่ยงดี'
                    : 'Well-Diversified Mix'
                  : isThai
                  ? 'มีจุดกระจุกตัวร่วม'
                  : 'Moderate Factor Overlap'}
              </span>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-3 border border-outline-variant/15 flex flex-col gap-0.5">
              <span className="text-[10px] uppercase tracking-wider text-outline font-semibold">
                {isThai ? 'สหสัมพันธ์เฉลี่ย (Avg r)' : 'Mean Pairwise r'}
              </span>
              <span className="font-mono text-[22px] font-bold text-on-surface tabular-nums">
                {avgPairwiseCorr >= 0 ? '+' : ''}
                {avgPairwiseCorr.toFixed(2)}
              </span>
              <span className="text-[10.5px] text-on-surface-variant">
                {horizon} {isThai ? 'กรอบวิเคราะห์' : 'Lookback Window'}
              </span>
            </div>
          </div>

          {/* Active Hovered/Selected Cell Inspector */}
          {activeCell && (
            <div className="bg-surface-container rounded-xl p-3 border border-primary/25 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12.5px] font-bold text-on-surface">
                  {activeCell.row} ↔ {activeCell.col}
                </span>
                <span className="font-mono text-[13px] font-bold text-primary tabular-nums">
                  r = {activeCell.r >= 0 ? '+' : ''}
                  {activeCell.r.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                    classifyPair(activeCell.r, activeCell.row === activeCell.col).cls
                  }`}
                >
                  {classifyPair(activeCell.r, activeCell.row === activeCell.col).label}
                </span>
                {activeCell.row !== activeCell.col && (
                  <span className="text-[10.5px] font-mono text-outline">
                    {isThai ? 'น้ำหนักรวม:' : 'Combined Wt:'} {activeCell.combinedWeight.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Crowded / Diversification Gap List */}
          <div className="bg-surface-container-lowest rounded-xl p-3 border border-outline-variant/15 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-tertiary flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                {isThai ? 'ช่องโหว่การกระจายความเสี่ยง (r ≥ 0.55)' : 'Diversification Gaps (r ≥ 0.55)'}
              </span>
            </div>

            {highRiskPairs.length === 0 ? (
              <span className="text-[11.5px] text-secondary">
                {isThai
                  ? 'ไม่พบคู่สินทรัพย์ที่มีความสัมพันธ์สูงเกินเกณฑ์'
                  : 'No high-correlation crowding detected among top holdings.'}
              </span>
            ) : (
              <div className="flex flex-col gap-1.5">
                {highRiskPairs.map((p) => (
                  <button
                    key={`${p.row}-${p.col}`}
                    type="button"
                    onMouseEnter={() => setHoveredCell(p)}
                    onClick={() => setHoveredCell(p)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11.5px] font-semibold text-on-surface">
                        {p.row} / {p.col}
                      </span>
                      <span className="text-[10px] text-outline font-mono">
                        ({p.combinedWeight.toFixed(1)}% wt)
                      </span>
                    </div>
                    <span className="font-mono text-[11.5px] font-bold text-tertiary tabular-nums">
                      +{p.r.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Best Uncorrelated / Hedge Pairs */}
            {bestDiversifiers.length > 0 && (
              <div className="pt-2 mt-1 border-t border-outline-variant/15 flex flex-col gap-1.5">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-secondary flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isThai ? 'คู่ช่วยลดความผันผวนพอร์ต' : 'Top Uncorrelated Hedges'}
                </span>
                {bestDiversifiers.map((p) => (
                  <div
                    key={`${p.row}-${p.col}`}
                    className="px-2.5 py-1 rounded bg-secondary/10 flex items-center justify-between text-[11px] font-mono"
                  >
                    <span className="text-on-surface">
                      {p.row} / {p.col}
                    </span>
                    <span className="text-secondary font-bold">
                      {p.r >= 0 ? '+' : ''}
                      {p.r.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveRoute('rebalance-hub')}
              className="mt-1 text-[11.5px] text-primary hover:text-primary-fixed font-medium flex items-center gap-1 cursor-pointer self-start"
            >
              <span>
                {isThai ? 'เปิดศูนย์ปรับสมดุลเพื่อลดการกระจุกตัว' : 'Mitigate Gaps in Rebalance Hub'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
