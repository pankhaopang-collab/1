export type Language = 'en' | 'th';

export type SettingsTab = 'api-keys' | 'risk-mandate' | 'custody' | 'webhooks' | 'team';

export type NavRoute =
  | 'overview-dashboard'
  | 'portfolio-holdings'
  | 'rebalance-hub'
  | 'stress-test-quant'
  | 'markets-charts'
  | 'api-settings';

export type AssetClass = 'Equity' | 'Crypto' | 'Treasury / Yield' | 'Commodity';

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  price: number;
  change24h: number;
  shares: number;
  costBasis: number;
  targetWeight: number; // percentage e.g. 20.0
  toleranceBand: number; // e.g. 5.0 or 7.5
  isCore?: boolean;
  exchange: string;
}

export interface TickerItem {
  symbol: string;
  price: number;
  changePct: number;
  decimals: number;
  suffix?: string;
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  type: 'SOR Sweep' | 'TWAP 4R' | 'Tax Harvest' | 'Manual Override';
  assetsAffected: string;
  netVolume: number;
  slippagePct: number;
  auditHash: string;
  status: 'Settled' | 'Pending';
  route: string;
}

export interface CandlePoint {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ema20: number;
  ema200: number;
}

export interface MarketInstrument {
  symbol: string;
  label: string;
  venue: string;
  price: number;
  change24h: number;
  volume24h: string;
  high24h: number;
  low24h: number;
  rsi14: number;
  macd: string;
  ema20: number;
  ema200: number;
  trimZoneLow: number;
  trimZoneHigh: number;
  bidPct: number;
  depthUsd: string;
  spread: string;
  candlesByTimeframe: Record<'1D' | '1W' | '1M' | '1Y' | 'ALL', CandlePoint[]>;
}

export interface StressScenario {
  id: string;
  name: string;
  shortTag: string;
  description: string;
  benchmarkName: string;
  benchmarkDrop: number;
  apexDrawdown: number;
  alphaCushion: number;
  hedgeEfficiency: number;
  recoveryDays: number;
  var99Usd: number;
  sharpeStressAdj: number;
  peakDriftCompression: number;
  troughDayLabel: string;
  apexCurve: number[]; // 7 points T-0 .. T+60 in % drawdown (e.g. 0 to -60)
  benchmarkCurve: number[];
  unhedgedCryptoCurve: number[];
  monteCarlo: {
    p5Value: number;
    p5Pct: number;
    p50Value: number;
    p50Pct: number;
    p95Value: number;
    p95Pct: number;
    histogram: { label: string; pct: number; height: number; tone: 'error' | 'primary' | 'secondary' }[];
  };
}

export interface ApiKeyItem {
  id: string;
  label: string;
  keyValue: string;
  badge?: string;
  status: 'ACTIVE' | 'REVOKED';
  permissions: string[];
  rateLimit: string;
  lastActivity: string;
  withdrawalsDisabled: boolean;
  boundIp?: string;
  latencyTarget?: string;
  auditScope?: string;
  expiry: '30 Days' | '90 Days' | 'Never';
}

export interface RiskMandate {
  classification: string;
  classTier: string;
  description: string;
  horizon: string;
  rebalanceCadence: string;
  benchmark: string;
  alphaYtd: string;
  maxDrawdownLimit: number;
  currentDrawdown: number;
  hedgingTrigger: number;
  mandatoryCashReserveTarget: number;
  currentCashReserve: number;
}

export interface WorkstationNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  severity: 'warning' | 'success' | 'info';
  read: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'primary' | 'secondary' | 'tertiary';
}

export interface PnlHistoryPoint {
  time: string;
  total: number;
  NVDA: number;
  BTC: number;
  SPY: number;
  SOL: number;
  ETH: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  status: 'ARMED' | 'TRIGGERED';
  createdAt: string;
  triggeredAt?: string;
  triggeredPrice?: number;
}
