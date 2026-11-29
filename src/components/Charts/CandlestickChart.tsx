import React, { useState } from 'react';
import { CandlePoint } from '../../types/workstation';
import { Tag } from 'lucide-react';

interface CandlestickChartProps {
  candles: CandlePoint[];
  currentPrice: number;
  trimZoneLow?: number;
  trimZoneHigh?: number;
  showTrimBand?: boolean;
  showEma20?: boolean;
  showEma200?: boolean;
  heightClass?: string;
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  candles,
  currentPrice,
  trimZoneLow,
  trimZoneHigh,
  showTrimBand = true,
  showEma20 = true,
  showEma200 = true,
  heightClass = 'h-72',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (candles.length === 0) return null;

  const width = 600;
  const height = 240;
  const chartBottom = 188;
  const chartTop = 18;
  const volBottom = 236;
  const maxVolHeight = 38;

  const prices = candles.flatMap((c) => [c.high, c.low, c.ema20, c.ema200]);
  if (showTrimBand && trimZoneHigh) prices.push(trimZoneHigh);
  if (showTrimBand && trimZoneLow) prices.push(trimZoneLow);

  const minPrice = Math.min(...prices) * 0.992;
  const maxPrice = Math.max(...prices) * 1.008;
  const priceSpan = Math.max(0.01, maxPrice - minPrice);

  const maxVolume = Math.max(...candles.map((c) => c.volume), 1);

  const yForPrice = (p: number) =>
    chartBottom - ((p - minPrice) / priceSpan) * (chartBottom - chartTop);

  const stepX = width / (candles.length + 0.5);

  const ema20Path = candles
    .map((c, idx) => {
      const x = (idx + 0.75) * stepX;
      const y = yForPrice(c.ema20);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const ema200Path = candles
    .map((c, idx) => {
      const x = (idx + 0.75) * stepX;
      const y = yForPrice(c.ema200);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const currentY = Math.max(18, Math.min(chartBottom - 10, yForPrice(currentPrice)));
  const trimTopY =
    trimZoneHigh !== undefined ? Math.max(8, yForPrice(trimZoneHigh)) : 20;
  const trimBottomY =
    trimZoneLow !== undefined ? Math.min(chartBottom, yForPrice(trimZoneLow)) : 60;
  const trimHeight = Math.max(24, trimBottomY - trimTopY);

  const activeCandle = hoveredIdx !== null ? candles[hoveredIdx] : null;

  return (
    <div
      className={`relative w-full ${heightClass} bg-surface-container-lowest rounded-lg overflow-hidden flex flex-col justify-end p-2 select-none`}
      onMouseLeave={() => setHoveredIdx(null)}
    >
      {/* Target Trim Zone Band */}
      {showTrimBand && trimZoneLow !== undefined && trimZoneHigh !== undefined && (
        <div
          className="absolute inset-x-0 bg-tertiary/10 border-b border-t border-tertiary/30 pointer-events-none flex items-center justify-between px-3 z-10"
          style={{
            top: `${(trimTopY / height) * 100}%`,
            height: `${Math.min(24, (trimHeight / height) * 100)}%`,
            minHeight: '30px',
          }}
        >
          <span className="text-[10px] text-tertiary font-semibold flex items-center gap-1">
            <Tag className="w-3 h-3" />
            Target Trim Zone (${trimZoneLow.toLocaleString()} - ${trimZoneHigh.toLocaleString()})
          </span>
          <span className="text-[10px] text-tertiary tabular-nums font-mono font-semibold">
            REDUCE WEIGHT
          </span>
        </div>
      )}

      {/* Hover OHLC Readout */}
      {activeCandle && (
        <div className="absolute top-2 left-2 z-20 bg-surface-container-low/95 border border-outline-variant/30 rounded-md px-2.5 py-1.5 text-[10px] font-mono tabular-nums flex items-center gap-3 shadow-lg pointer-events-none">
          <span className="text-primary font-bold">{activeCandle.label}</span>
          <span className="text-on-surface-variant">
            O: <strong className="text-on-surface">{activeCandle.open}</strong>
          </span>
          <span className="text-on-surface-variant">
            H: <strong className="text-secondary">{activeCandle.high}</strong>
          </span>
          <span className="text-on-surface-variant">
            L: <strong className="text-tertiary">{activeCandle.low}</strong>
          </span>
          <span className="text-on-surface-variant">
            C: <strong className="text-on-surface">{activeCandle.close}</strong>
          </span>
        </div>
      )}

      <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {/* Horizontal Grid Lines */}
        {[40, 90, 140, 188].map((y) => (
          <line
            key={y}
            x1="0"
            x2={width}
            y1={y}
            y2={y}
            stroke="currentColor"
            strokeDasharray="3 3"
            className="text-surface-container-highest/50"
          />
        ))}

        {/* Moving Averages */}
        {showEma200 && (
          <path
            d={ema200Path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-on-surface-variant/40"
          />
        )}
        {showEma20 && (
          <path
            d={ema20Path}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-primary/75"
          />
        )}

        {/* Candles + Volume Bars */}
        {candles.map((c, idx) => {
          const cx = (idx + 0.75) * stepX;
          const isGreen = c.close >= c.open;
          const yHigh = yForPrice(c.high);
          const yLow = yForPrice(c.low);
          const yOpen = yForPrice(c.open);
          const yClose = yForPrice(c.close);
          const bodyTop = Math.min(yOpen, yClose);
          const bodyHeight = Math.max(3, Math.abs(yOpen - yClose));
          const volH = Math.max(4, (c.volume / maxVolume) * maxVolHeight);
          const isLast = idx === candles.length - 1;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={c.label + idx}
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredIdx(idx)}
            >
              {/* Hover highlight column */}
              {isHovered && (
                <rect
                  x={cx - stepX / 2}
                  y={0}
                  width={stepX}
                  height={height}
                  className="fill-primary/10"
                />
              )}
              {/* Invisible wide hit target */}
              <rect x={cx - stepX / 2} y={0} width={stepX} height={height} fill="transparent" />

              {/* Wick */}
              <line
                x1={cx}
                x2={cx}
                y1={yHigh}
                y2={yLow}
                stroke="currentColor"
                strokeWidth="1.2"
                className={isGreen ? 'text-secondary' : 'text-tertiary'}
              />

              {/* Body */}
              <rect
                x={cx - 4.5}
                y={bodyTop}
                width={9}
                height={bodyHeight}
                rx={1}
                className={`${isGreen ? 'fill-secondary' : 'fill-tertiary'} ${
                  isLast ? 'animate-pulse' : ''
                }`}
              />

              {/* Volume Bar */}
              <rect
                x={cx - 4.5}
                y={volBottom - volH}
                width={9}
                height={volH}
                rx={1}
                className={isGreen ? 'fill-secondary/45' : 'fill-tertiary/40'}
              />
            </g>
          );
        })}
      </svg>

      {/* Current Price Pill Marker */}
      <div
        className="absolute right-0 bg-secondary text-on-secondary text-[10px] px-1.5 py-0.5 rounded-l font-mono font-bold shadow-md tabular-nums pointer-events-none"
        style={{ top: `${Math.max(12, Math.min(72, (currentY / height) * 100))}%` }}
      >
        {currentPrice.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>
    </div>
  );
};
