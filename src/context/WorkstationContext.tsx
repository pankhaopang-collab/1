import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_API_KEYS,
  INITIAL_AUDIT_LOGS,
  INITIAL_HOLDINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RISK_MANDATE,
  INITIAL_TICKERS,
} from '../data/initialData';
import {
  ApiKeyItem,
  AuditRecord,
  Holding,
  Language,
  NavRoute,
  PnlHistoryPoint,
  PriceAlert,
  RiskMandate,
  SettingsTab,
  TickerItem,
  ToastMessage,
  WorkstationNotification,
} from '../types/workstation';
import { TRANSLATIONS, WorkstationCopy } from '../i18n/translations';

export interface ComputedHolding extends Holding {
  marketValue: number;
  currentWeight: number;
  driftPct: number;
  deltaUsd: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  status: 'BREACH' | 'ACCUMULATE' | 'TRIM' | 'OPTIMAL';
}

export interface RebalanceLeg {
  id: string;
  action: 'SELL' | 'BUY' | 'CASH';
  symbol: string;
  name: string;
  units: number;
  unitLabel: string;
  price: number;
  usdAmount: number;
  reason: string;
}

export interface QuickTradeOrder {
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT';
  notionalUsd: number;
  limitPrice?: number;
  route: 'SOR' | 'TWAP' | 'MEV_PROTECT';
}

interface WorkstationContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: WorkstationCopy;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  voiceModalOpen: boolean;
  setVoiceModalOpen: (open: boolean) => void;
  deskChatOpen: boolean;
  setDeskChatOpen: (open: boolean) => void;
  chatInputDraft: string;
  setChatInputDraft: (draft: string) => void;
  selectedMarketSymbol: string;
  setSelectedMarketSymbol: (symbol: string) => void;
  portfolioSearchQuery: string;
  setPortfolioSearchQuery: (query: string) => void;
  activeSettingsTab: SettingsTab;
  setActiveSettingsTab: (tab: SettingsTab) => void;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  liveFeedEnabled: boolean;
  setLiveFeedEnabled: (enabled: boolean) => void;
  tickers: TickerItem[];
  holdings: ComputedHolding[];
  totalNav: number;
  realizedPnl: number;
  unrealizedPnlTotal: number;
  pnlHistory: PnlHistoryPoint[];
  taxLossHarvested: number;
  totalVolRebalancedMtd: number;
  driftThreshold: number;
  setDriftThreshold: (val: number) => void;
  dustFilterUsd: number;
  setDustFilterUsd: (val: number) => void;
  yieldSweepEnabled: boolean;
  setYieldSweepEnabled: (val: boolean) => void;
  circuitBreakerEnabled: boolean;
  setCircuitBreakerEnabled: (val: boolean) => void;
  executionMode: 'SOR' | 'TWAP' | 'PAUSE';
  setExecutionMode: (mode: 'SOR' | 'TWAP' | 'PAUSE') => void;
  pauseActiveUntil: string | null;
  activateBandPause: () => void;
  aggregateDriftScore: number;
  breachCount: number;
  rebalanceLegs: RebalanceLeg[];
  totalTurnoverUsd: number;
  isExecutingRebalance: boolean;
  executeRebalance: (overrideMode?: 'SOR' | 'TWAP') => void;
  executeQuickTrade: (order: QuickTradeOrder) => boolean;
  simulateMarketDrift: () => void;
  resetSandbox: () => void;
  updateHoldingTargetWeight: (id: string, newTarget: number) => void;
  auditLogs: AuditRecord[];
  apiKeys: ApiKeyItem[];
  addApiKey: (key: Omit<ApiKeyItem, 'id' | 'keyValue' | 'status' | 'lastActivity'>) => void;
  revokeApiKey: (id: string) => void;
  revokeAllApiKeys: () => void;
  riskMandate: RiskMandate;
  updateRiskMandate: (next: RiskMandate) => void;
  notifications: WorkstationNotification[];
  markAllNotificationsRead: () => void;
  priceAlerts: PriceAlert[];
  addPriceAlert: (symbol: string, condition: 'ABOVE' | 'BELOW', targetPrice: number) => void;
  removePriceAlert: (id: string) => void;
  rearmPriceAlert: (id: string) => void;
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  auditModalOpen: boolean;
  auditModalMode: 'audit' | 'tax';
  openAuditModal: (mode: 'audit' | 'tax') => void;
  closeAuditModal: () => void;
  exportAuditCsv: () => void;
}

const WorkstationContext = createContext<WorkstationContextValue | null>(null);

export const WorkstationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('apex-quant-language');
      return saved === 'th' ? 'th' : 'en';
    } catch {
      return 'en';
    }
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [deskChatOpen, setDeskChatOpen] = useState(false);
  const [chatInputDraft, setChatInputDraft] = useState('');
  const [selectedMarketSymbol, setSelectedMarketSymbol] = useState<string>('NVDA');
  const [portfolioSearchQuery, setPortfolioSearchQuery] = useState<string>('');
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTab>('api-keys');

  const [activeRoute, setActiveRoute] = useState<NavRoute>('overview-dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(true);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem('apex-quant-language', lang);
    } catch {
      // ignore storage failures
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const [tickers, setTickers] = useState<TickerItem[]>(INITIAL_TICKERS);
  const [rawHoldings, setRawHoldings] = useState<Holding[]>(INITIAL_HOLDINGS);
  const [realizedPnl, setRealizedPnl] = useState(1842.5);
  const [taxLossHarvested, setTaxLossHarvested] = useState(1432.5);
  const [totalVolRebalancedMtd, setTotalVolRebalancedMtd] = useState(42850.0);

  const [driftThreshold, setDriftThreshold] = useState(7.5);
  const [dustFilterUsd, setDustFilterUsd] = useState(500);
  const [yieldSweepEnabled, setYieldSweepEnabled] = useState(true);
  const [circuitBreakerEnabled, setCircuitBreakerEnabled] = useState(true);
  const [executionMode, setExecutionMode] = useState<'SOR' | 'TWAP' | 'PAUSE'>('SOR');
  const [pauseActiveUntil, setPauseActiveUntil] = useState<string | null>(null);
  const [isExecutingRebalance, setIsExecutingRebalance] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>(INITIAL_AUDIT_LOGS);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(INITIAL_API_KEYS);
  const [riskMandate, setRiskMandate] = useState<RiskMandate>(INITIAL_RISK_MANDATE);
  const [notifications, setNotifications] = useState<WorkstationNotification[]>(INITIAL_NOTIFICATIONS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([
    {
      id: 'alert-nvda-130',
      symbol: 'NVDA',
      condition: 'ABOVE',
      targetPrice: 130.0,
      status: 'ARMED',
      createdAt: '09:30:00',
    },
    {
      id: 'alert-eth-3480',
      symbol: 'ETH',
      condition: 'BELOW',
      targetPrice: 3480.0,
      status: 'ARMED',
      createdAt: '09:45:00',
    },
  ]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditModalMode, setAuditModalMode] = useState<'audit' | 'tax'>('audit');

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'primary') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const computePnlPoint = useCallback((list: Holding[], label: string): PnlHistoryPoint => {
    const getPnl = (sym: string) => {
      const item = list.find((h) => h.symbol === sym);
      return item ? Number(((item.price - item.costBasis) * item.shares).toFixed(2)) : 0;
    };
    const total = Number(
      list.reduce((acc, h) => acc + (h.price - h.costBasis) * h.shares, 0).toFixed(2)
    );
    return {
      time: label,
      total,
      NVDA: getPnl('NVDA'),
      BTC: getPnl('BTC'),
      SPY: getPnl('SPY'),
      SOL: getPnl('SOL'),
      ETH: getPnl('ETH'),
    };
  }, []);

  const buildSeedPnlHistory = useCallback(
    (list: Holding[]): PnlHistoryPoint[] => {
      const current = computePnlPoint(list, 'Now');
      const points: PnlHistoryPoint[] = [];
      const now = Date.now();
      const count = 16;
      for (let i = count - 1; i >= 0; i--) {
        const progress = (count - 1 - i) / (count - 1); // 0 -> 1
        const t = new Date(now - i * 4000);
        const hh = String(t.getHours()).padStart(2, '0');
        const mm = String(t.getMinutes()).padStart(2, '0');
        const ss = String(t.getSeconds()).padStart(2, '0');
        const timeStr = `${hh}:${mm}:${ss}`;

        if (i === 0) {
          points.push({ ...current, time: timeStr });
        } else {
          const wave = (keyOffset: number) =>
            0.84 + 0.16 * progress + Math.sin(i * 0.85 + keyOffset) * 0.035;
          const nvda = Number((current.NVDA * wave(0.5)).toFixed(2));
          const btc = Number((current.BTC * wave(1.4)).toFixed(2));
          const spy = Number((current.SPY * wave(2.2)).toFixed(2));
          const sol = Number((current.SOL * wave(3.1)).toFixed(2));
          const eth = Number((current.ETH * wave(4.0)).toFixed(2));
          const otherPnl =
            current.total -
            (current.NVDA + current.BTC + current.SPY + current.SOL + current.ETH);
          const total = Number(
            (nvda + btc + spy + sol + eth + otherPnl * (0.9 + 0.1 * progress)).toFixed(2)
          );
          points.push({ time: timeStr, total, NVDA: nvda, BTC: btc, SPY: spy, SOL: sol, ETH: eth });
        }
      }
      return points;
    },
    [computePnlPoint]
  );

  const [pnlHistory, setPnlHistory] = useState<PnlHistoryPoint[]>(() =>
    buildSeedPnlHistory(INITIAL_HOLDINGS)
  );

  // Gentle live feed tick every 4 seconds when enabled
  useEffect(() => {
    if (!liveFeedEnabled) return;
    const interval = setInterval(() => {
      setTickers((prev) =>
        prev.map((item) => {
          const jitter = (Math.random() - 0.49) * 0.0018;
          const nextPrice =
            item.symbol === 'US 10Y'
              ? Math.max(3.5, Number((item.price + (Math.random() - 0.5) * 0.01).toFixed(2)))
              : Math.max(0.01, Number((item.price * (1 + jitter)).toFixed(item.decimals)));
          const nextChange = Number((item.changePct + jitter * 100).toFixed(2));
          return { ...item, price: nextPrice, changePct: nextChange };
        })
      );

      setRawHoldings((prev) => {
        const nextList = prev.map((h) => {
          if (h.assetClass === 'Treasury / Yield') return h;
          const vol = h.assetClass === 'Crypto' ? 0.0042 : 0.0024;
          const jitter = (Math.random() - 0.485) * vol;
          const nextPrice = Math.max(0.01, Number((h.price * (1 + jitter)).toFixed(2)));
          const nextChange = Number((h.change24h + jitter * 100).toFixed(2));
          return { ...h, price: nextPrice, change24h: nextChange };
        });

        // Keep top ticker strip synced with holding mark prices
        const findHolding = (sym: string) => nextList.find((h) => h.symbol === sym);
        setTickers((prevTickers) =>
          prevTickers.map((t) => {
            if (t.symbol === 'BTC/USD') {
              const h = findHolding('BTC');
              return h ? { ...t, price: h.price, changePct: h.change24h } : t;
            }
            if (t.symbol === 'ETH/USD') {
              const h = findHolding('ETH');
              return h ? { ...t, price: h.price, changePct: h.change24h } : t;
            }
            if (t.symbol === 'SOL/USD') {
              const h = findHolding('SOL');
              return h ? { ...t, price: h.price, changePct: h.change24h } : t;
            }
            if (t.symbol === 'NDX QQQ') {
              const h = findHolding('QQQ');
              return h ? { ...t, price: h.price, changePct: h.change24h } : t;
            }
            return t;
          })
        );

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        const nextPoint = computePnlPoint(nextList, timeStr);
        setPnlHistory((hist) => [...hist.slice(-23), nextPoint]);
        return nextList;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [liveFeedEnabled, computePnlPoint]);

  // Automated price alert evaluator whenever live holdings prices update
  useEffect(() => {
    const triggeredNow: { alert: PriceAlert; currentPrice: number }[] = [];
    for (const alert of priceAlerts) {
      if (alert.status !== 'ARMED') continue;
      const holding = rawHoldings.find((h) => h.symbol === alert.symbol);
      if (!holding) continue;
      const hit =
        alert.condition === 'ABOVE'
          ? holding.price >= alert.targetPrice
          : holding.price <= alert.targetPrice;
      if (hit) {
        triggeredNow.push({ alert, currentPrice: holding.price });
      }
    }

    if (triggeredNow.length === 0) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const triggeredMap = new Map(triggeredNow.map((item) => [item.alert.id, item.currentPrice]));

    setPriceAlerts((prev) =>
      prev.map((a) =>
        triggeredMap.has(a.id)
          ? {
              ...a,
              status: 'TRIGGERED',
              triggeredAt: timeStr,
              triggeredPrice: triggeredMap.get(a.id),
            }
          : a
      )
    );

    for (const { alert, currentPrice } of triggeredNow) {
      const dirLabel = alert.condition === 'ABOVE' ? 'crossed above' : 'dropped below';
      const targetFmt = alert.targetPrice.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const currentFmt = currentPrice.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      pushToast(
        `Price Alert Triggered: ${alert.symbol}`,
        `${alert.symbol} ${dirLabel} $${targetFmt} (Mark: $${currentFmt})`,
        alert.condition === 'ABOVE' ? 'secondary' : 'tertiary'
      );

      setNotifications((prev) => [
        {
          id: `notif-alert-${alert.id}-${Date.now()}`,
          title: `Price Alert: ${alert.symbol} ${alert.condition === 'ABOVE' ? '≥' : '≤'} $${targetFmt}`,
          message: `Automated monitor triggered at $${currentFmt} (${timeStr}).`,
          time: 'Just now',
          severity: alert.condition === 'ABOVE' ? 'success' : 'warning',
          read: false,
        },
        ...prev,
      ]);
    }
  }, [rawHoldings, priceAlerts, pushToast]);

  const totalNav = useMemo(
    () => rawHoldings.reduce((acc, h) => acc + h.shares * h.price, 0),
    [rawHoldings]
  );

  const holdings: ComputedHolding[] = useMemo(() => {
    return rawHoldings.map((h) => {
      const marketValue = h.shares * h.price;
      const currentWeight = totalNav > 0 ? (marketValue / totalNav) * 100 : 0;
      const driftPct = currentWeight - h.targetWeight;
      const targetUsd = (h.targetWeight / 100) * totalNav;
      const deltaUsd = targetUsd - marketValue;
      const unrealizedPnl = (h.price - h.costBasis) * h.shares;
      const unrealizedPnlPct = h.costBasis > 0 ? ((h.price - h.costBasis) / h.costBasis) * 100 : 0;

      let status: ComputedHolding['status'] = 'OPTIMAL';
      const effectiveBand = Math.min(h.toleranceBand, driftThreshold);
      if (driftPct >= effectiveBand - 0.25) {
        status = 'BREACH';
      } else if (driftPct <= -2.0) {
        status = 'ACCUMULATE';
      } else if (driftPct >= 1.5) {
        status = 'TRIM';
      }

      return {
        ...h,
        marketValue,
        currentWeight,
        driftPct,
        deltaUsd,
        unrealizedPnl,
        unrealizedPnlPct,
        status,
      };
    });
  }, [rawHoldings, totalNav, driftThreshold]);

  const unrealizedPnlTotal = useMemo(
    () => holdings.reduce((acc, h) => acc + h.unrealizedPnl, 0),
    [holdings]
  );

  const breachCount = useMemo(
    () => holdings.filter((h) => h.status === 'BREACH').length,
    [holdings]
  );

  const aggregateDriftScore = useMemo(() => {
    const absSum = holdings.reduce((acc, h) => acc + Math.abs(h.driftPct), 0);
    return Number((absSum / 2).toFixed(1));
  }, [holdings]);

  const rebalanceLegs: RebalanceLeg[] = useMemo(() => {
    return holdings
      .filter((h) => Math.abs(h.deltaUsd) >= dustFilterUsd)
      .sort((a, b) => a.deltaUsd - b.deltaUsd)
      .map((h) => {
        const isCash = h.symbol === 'USD YIELD' || h.symbol === 'SGOV';
        const action: RebalanceLeg['action'] = h.deltaUsd < 0 ? 'SELL' : isCash ? 'CASH' : 'BUY';
        const absUsd = Math.abs(h.deltaUsd);
        const units = h.price > 0 ? absUsd / h.price : 0;
        const unitLabel =
          h.assetClass === 'Crypto'
            ? h.symbol
            : h.assetClass === 'Treasury / Yield'
            ? 'USD'
            : h.symbol;
        const reason =
          action === 'SELL'
            ? `Trim to ${h.targetWeight.toFixed(1)}% target`
            : action === 'CASH'
            ? '5.2% Yield Sweep'
            : 'Target expansion';

        return {
          id: `leg-${h.id}`,
          action,
          symbol: h.symbol,
          name: h.name,
          units,
          unitLabel,
          price: h.price,
          usdAmount: h.deltaUsd,
          reason,
        };
      });
  }, [holdings, dustFilterUsd]);

  const totalTurnoverUsd = useMemo(() => {
    const sells = rebalanceLegs
      .filter((l) => l.usdAmount < 0)
      .reduce((acc, l) => acc + Math.abs(l.usdAmount), 0);
    const buys = rebalanceLegs
      .filter((l) => l.usdAmount > 0)
      .reduce((acc, l) => acc + l.usdAmount, 0);
    return Math.max(sells, buys);
  }, [rebalanceLegs]);

  const executeRebalance = useCallback(
    (overrideMode?: 'SOR' | 'TWAP') => {
      if (isExecutingRebalance) return;
      if (rebalanceLegs.length === 0) {
        pushToast(
          'Portfolio Within Tolerance',
          'All holdings are currently aligned within your dust filter and drift band.',
          'secondary'
        );
        return;
      }
      const modeUsed = overrideMode ?? (executionMode === 'TWAP' ? 'TWAP' : 'SOR');
      setIsExecutingRebalance(true);

      setTimeout(() => {
        const affectedSymbols = rebalanceLegs
          .slice(0, 4)
          .map((l) => l.symbol)
          .join(', ');
        const turnover = totalTurnoverUsd;
        const randomHash = `0x${Math.random().toString(16).slice(2, 10)}...${Math.random()
          .toString(16)
          .slice(2, 6)}`;
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
          now.getHours()
        )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

        setRawHoldings((prev) => {
          const currentTotal = prev.reduce((acc, h) => acc + h.shares * h.price, 0);
          return prev.map((h) => {
            const targetUsd = (h.targetWeight / 100) * currentTotal;
            const currentUsd = h.shares * h.price;
            if (Math.abs(targetUsd - currentUsd) < dustFilterUsd) return h;
            return {
              ...h,
              shares: h.price > 0 ? targetUsd / h.price : h.shares,
            };
          });
        });

        setRealizedPnl((prev) => Number((prev + turnover * 0.042).toFixed(2)));
        setTaxLossHarvested((prev) => Number((prev + 118.4).toFixed(2)));
        setTotalVolRebalancedMtd((prev) => Number((prev + turnover).toFixed(2)));

        const newAudit: AuditRecord = {
          id: `aud-${Date.now()}`,
          timestamp: ts,
          type: modeUsed === 'TWAP' ? 'TWAP 4R' : 'SOR Sweep',
          assetsAffected: affectedSymbols || 'NVDA, ETH, USD YIELD',
          netVolume: Number(turnover.toFixed(2)),
          slippagePct: modeUsed === 'TWAP' ? -0.04 : -0.02,
          auditHash: randomHash,
          status: 'Settled',
          route: modeUsed === 'TWAP' ? '4-Slice Institutional TWAP' : 'CME FIX 4.4 → 0x Private RPC',
        };
        setAuditLogs((prev) => [newAudit, ...prev]);
        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            title: `${newAudit.type} Settled`,
            message: `Rebalanced $${turnover.toLocaleString('en-US', {
              maximumFractionDigits: 0,
            })} across ${affectedSymbols}. Hash ${randomHash}`,
            time: 'Just now',
            severity: 'success',
            read: false,
          },
          ...prev,
        ]);

        setIsExecutingRebalance(false);
        pushToast(
          `${modeUsed === 'TWAP' ? 'TWAP 4-Round' : 'Instant SOR'} Sweep Settled`,
          `Routed $${turnover.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} via Flashbots MEV-Protect.`,
          'secondary'
        );
      }, 1100);
    },
    [isExecutingRebalance, rebalanceLegs, executionMode, totalTurnoverUsd, dustFilterUsd, pushToast]
  );

  const executeQuickTrade = useCallback(
    (order: QuickTradeOrder): boolean => {
      const targetHolding = rawHoldings.find((h) => h.symbol === order.symbol);
      const cashHolding = rawHoldings.find((h) => h.symbol === 'USD YIELD');
      if (!targetHolding || !cashHolding) {
        pushToast('Order Rejected', `Asset ${order.symbol} is unavailable for execution.`, 'tertiary');
        return false;
      }

      if (!Number.isFinite(order.notionalUsd) || order.notionalUsd <= 0) {
        pushToast('Invalid Order Size', 'Enter a positive USD notional or unit quantity.', 'tertiary');
        return false;
      }

      const execPrice =
        order.orderType === 'LIMIT' && order.limitPrice && order.limitPrice > 0
          ? order.limitPrice
          : targetHolding.price;

      const requestedShares = execPrice > 0 ? order.notionalUsd / execPrice : 0;
      if (requestedShares <= 0) return false;

      let actualShares = requestedShares;
      let actualUsd = order.notionalUsd;

      if (order.side === 'BUY') {
        if (actualUsd > cashHolding.shares + 0.01) {
          pushToast(
            'Insufficient USD YIELD Cash',
            `Order requires $${actualUsd.toLocaleString('en-US', {
              maximumFractionDigits: 2,
            })} but cash vault holds $${cashHolding.shares.toLocaleString('en-US', {
              maximumFractionDigits: 2,
            })}.`,
            'tertiary'
          );
          return false;
        }
      } else {
        if (targetHolding.shares <= 0) {
          pushToast('No Position to Sell', `You hold 0 ${targetHolding.symbol}.`, 'tertiary');
          return false;
        }
        actualShares = Math.min(targetHolding.shares, requestedShares);
        actualUsd = actualShares * execPrice;
      }

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
        now.getHours()
      )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      const timeOnly = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      const randomHash = `0x${Math.random().toString(16).slice(2, 10)}...${Math.random()
        .toString(16)
        .slice(2, 6)}`;

      setRawHoldings((prev) => {
        const nextList = prev.map((h) => {
          if (h.symbol === order.symbol) {
            if (order.side === 'BUY') {
              const newShares = h.shares + actualShares;
              const newCostBasis =
                newShares > 0
                  ? (h.shares * h.costBasis + actualShares * execPrice) / newShares
                  : h.costBasis;
              return {
                ...h,
                shares: newShares,
                costBasis: Number(newCostBasis.toFixed(4)),
              };
            }
            const remaining = Math.max(0, h.shares - actualShares);
            return {
              ...h,
              shares: remaining,
            };
          }
          if (h.symbol === 'USD YIELD') {
            const nextCash =
              order.side === 'BUY'
                ? Math.max(0, h.shares - actualUsd)
                : h.shares + actualUsd;
            return {
              ...h,
              shares: nextCash,
            };
          }
          return h;
        });
        setPnlHistory((hist) => [...hist.slice(-23), computePnlPoint(nextList, timeOnly)]);
        return nextList;
      });

      if (order.side === 'SELL') {
        const realizedDelta = (execPrice - targetHolding.costBasis) * actualShares;
        setRealizedPnl((prev) => Number((prev + realizedDelta).toFixed(2)));
      }
      setTotalVolRebalancedMtd((prev) => Number((prev + actualUsd).toFixed(2)));

      const routeLabel =
        order.route === 'TWAP'
          ? '4-Slice Institutional TWAP'
          : order.route === 'MEV_PROTECT'
          ? 'Flashbots MEV-Protect'
          : `${targetHolding.exchange} Smart SOR`;

      const newAudit: AuditRecord = {
        id: `aud-${Date.now()}`,
        timestamp: ts,
        type: order.route === 'TWAP' ? 'TWAP 4R' : 'Manual Override',
        assetsAffected: `${order.side} ${targetHolding.symbol}`,
        netVolume: Number(actualUsd.toFixed(2)),
        slippagePct: order.route === 'TWAP' ? -0.03 : -0.01,
        auditHash: randomHash,
        status: 'Settled',
        route: routeLabel,
      };
      setAuditLogs((prev) => [newAudit, ...prev]);

      setNotifications((prev) => [
        {
          id: `notif-qt-${Date.now()}`,
          title: `Quick Trade Filled: ${order.side} ${targetHolding.symbol}`,
          message: `${order.orderType} ${actualShares.toFixed(4)} ${targetHolding.symbol} @ $${execPrice.toLocaleString(
            'en-US',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
          )} ($${actualUsd.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })})`,
          time: 'Just now',
          severity: 'success',
          read: false,
        },
        ...prev,
      ]);

      pushToast(
        `${order.side} ${targetHolding.symbol} Executed`,
        `${actualShares.toFixed(4)} ${targetHolding.symbol} @ $${execPrice.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ($${actualUsd.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}) via ${routeLabel}.`,
        'secondary'
      );

      return true;
    },
    [rawHoldings, pushToast, computePnlPoint]
  );

  const activateBandPause = useCallback(() => {
    setExecutionMode('PAUSE');
    setPauseActiveUntil('03h:59m remaining');
    pushToast(
      'Band Widened to ±10.0% (4h Pause)',
      'Auto-execution paused for 4 hours to preserve rally momentum & defer capital gains.',
      'primary'
    );
  }, [pushToast]);

  const simulateMarketDrift = useCallback(() => {
    setRawHoldings((prev) => {
      const nextList = prev.map((h) => {
        if (h.symbol === 'NVDA') {
          return { ...h, price: Number((h.price * 1.14).toFixed(2)), change24h: 6.84 };
        }
        if (h.symbol === 'ETH') {
          return { ...h, price: Number((h.price * 0.88).toFixed(2)), change24h: -4.25 };
        }
        return h;
      });
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setPnlHistory((hist) => [...hist.slice(-23), computePnlPoint(nextList, timeStr)]);
      return nextList;
    });
    pushToast(
      'Simulated Volatility Shock Applied',
      'NVDA rallied +14% while ETH pulled back -12%, triggering a fresh drift breach.',
      'tertiary'
    );
  }, [pushToast, computePnlPoint]);

  const resetSandbox = useCallback(() => {
    setRawHoldings(INITIAL_HOLDINGS);
    setPnlHistory(buildSeedPnlHistory(INITIAL_HOLDINGS));
    setDriftThreshold(7.5);
    setDustFilterUsd(500);
    setExecutionMode('SOR');
    setPauseActiveUntil(null);
    pushToast('Paper Sandbox Reset', 'Restored initial $125,480.00 workstation state.', 'primary');
  }, [pushToast, buildSeedPnlHistory]);

  const updateHoldingTargetWeight = useCallback(
    (id: string, newTarget: number) => {
      const clamped = Math.max(0, Math.min(60, Number(newTarget.toFixed(1))));
      setRawHoldings((prev) =>
        prev.map((h) => (h.id === id ? { ...h, targetWeight: clamped } : h))
      );
    },
    []
  );

  const addApiKey = useCallback(
    (keyData: Omit<ApiKeyItem, 'id' | 'keyValue' | 'status' | 'lastActivity'>) => {
      const randHex = () => Math.random().toString(16).slice(2, 12);
      const prefix = keyData.permissions.some((p) => p.includes('Trade')) ? 'pk_live_' : 'pk_read_';
      const newKey: ApiKeyItem = {
        ...keyData,
        id: `key-${Date.now()}`,
        keyValue: `${prefix}${randHex()}${randHex().slice(0, 8)}`,
        status: 'ACTIVE',
        lastActivity: 'Just provisioned',
      };
      setApiKeys((prev) => [newKey, ...prev]);
      pushToast(
        'Restricted API Key Provisioned',
        `${newKey.label} queued for 3/5 Fireblocks MPC attestation.`,
        'secondary'
      );
    },
    [pushToast]
  );

  const revokeApiKey = useCallback(
    (id: string) => {
      setApiKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, status: 'REVOKED', lastActivity: 'Revoked now' } : k))
      );
      pushToast('API Key Revoked', 'FIX & REST relay sessions terminated immediately.', 'tertiary');
    },
    [pushToast]
  );

  const revokeAllApiKeys = useCallback(() => {
    setApiKeys((prev) =>
      prev.map((k) => ({ ...k, status: 'REVOKED', lastActivity: 'Emergency Kill Switch' }))
    );
    pushToast(
      'All Programmatic Keys Revoked',
      'Emergency kill switch triggered. Re-issue keys via MPC quorum.',
      'tertiary'
    );
  }, [pushToast]);

  const updateRiskMandate = useCallback(
    (next: RiskMandate) => {
      setRiskMandate(next);
      pushToast(
        'Institutional Risk Mandate Updated',
        `Max Drawdown set to ${next.maxDrawdownLimit.toFixed(1)}%, Cash Reserve ≥ ${next.mandatoryCashReserveTarget.toFixed(1)}%.`,
        'secondary'
      );
    },
    [pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const addPriceAlert = useCallback(
    (symbol: string, condition: 'ABOVE' | 'BELOW', targetPrice: number) => {
      if (!Number.isFinite(targetPrice) || targetPrice <= 0) return;
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const newAlert: PriceAlert = {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        symbol,
        condition,
        targetPrice: Number(targetPrice.toFixed(2)),
        status: 'ARMED',
        createdAt: timeStr,
      };
      setPriceAlerts((prev) => [newAlert, ...prev]);

      const holding = rawHoldings.find((h) => h.symbol === symbol);
      const alreadyMet =
        holding &&
        ((condition === 'ABOVE' && holding.price >= targetPrice) ||
          (condition === 'BELOW' && holding.price <= targetPrice));

      if (!alreadyMet) {
        pushToast(
          `Price Alert Armed: ${symbol}`,
          `Monitoring ${symbol} ${condition === 'ABOVE' ? '≥' : '≤'} $${targetPrice.toLocaleString(
            'en-US',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
          )}`,
          'primary'
        );
      }
    },
    [rawHoldings, pushToast]
  );

  const removePriceAlert = useCallback((id: string) => {
    setPriceAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const rearmPriceAlert = useCallback(
    (id: string) => {
      setPriceAlerts((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, status: 'ARMED', triggeredAt: undefined, triggeredPrice: undefined }
            : a
        )
      );
      pushToast('Price Alert Re-Armed', 'Automated threshold monitor reactivated.', 'primary');
    },
    [pushToast]
  );

  const openAuditModal = useCallback((mode: 'audit' | 'tax') => {
    setAuditModalMode(mode);
    setAuditModalOpen(true);
  }, []);

  const closeAuditModal = useCallback(() => {
    setAuditModalOpen(false);
  }, []);

  const exportAuditCsv = useCallback(() => {
    const header = 'Timestamp,Type,Assets Affected,Net Volume USD,Slippage %,Audit Hash,Status,Route\n';
    const rows = auditLogs
      .map(
        (r) =>
          `"${r.timestamp}","${r.type}","${r.assetsAffected}",${r.netVolume.toFixed(2)},${r.slippagePct.toFixed(
            2
          )},"${r.auditHash}","${r.status}","${r.route}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex-quant-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('FIX & Compliance CSV Exported', `${auditLogs.length} institutional records downloaded.`, 'secondary');
  }, [auditLogs, pushToast]);

  return (
    <WorkstationContext.Provider
      value={{
        language,
        setLanguage,
        t,
        commandPaletteOpen,
        setCommandPaletteOpen,
        voiceModalOpen,
        setVoiceModalOpen,
        deskChatOpen,
        setDeskChatOpen,
        chatInputDraft,
        setChatInputDraft,
        selectedMarketSymbol,
        setSelectedMarketSymbol,
        portfolioSearchQuery,
        setPortfolioSearchQuery,
        activeSettingsTab,
        setActiveSettingsTab,
        activeRoute,
        setActiveRoute,
        mobileNavOpen,
        setMobileNavOpen,
        liveFeedEnabled,
        setLiveFeedEnabled,
        tickers,
        holdings,
        totalNav,
        realizedPnl,
        unrealizedPnlTotal,
        pnlHistory,
        taxLossHarvested,
        totalVolRebalancedMtd,
        driftThreshold,
        setDriftThreshold,
        dustFilterUsd,
        setDustFilterUsd,
        yieldSweepEnabled,
        setYieldSweepEnabled,
        circuitBreakerEnabled,
        setCircuitBreakerEnabled,
        executionMode,
        setExecutionMode,
        pauseActiveUntil,
        activateBandPause,
        aggregateDriftScore,
        breachCount,
        rebalanceLegs,
        totalTurnoverUsd,
        isExecutingRebalance,
        executeRebalance,
        executeQuickTrade,
        simulateMarketDrift,
        resetSandbox,
        updateHoldingTargetWeight,
        auditLogs,
        apiKeys,
        addApiKey,
        revokeApiKey,
        revokeAllApiKeys,
        riskMandate,
        updateRiskMandate,
        notifications,
        markAllNotificationsRead,
        priceAlerts,
        addPriceAlert,
        removePriceAlert,
        rearmPriceAlert,
        toasts,
        pushToast,
        dismissToast,
        auditModalOpen,
        auditModalMode,
        openAuditModal,
        closeAuditModal,
        exportAuditCsv,
      }}
    >
      {children}
    </WorkstationContext.Provider>
  );
};

export function useWorkstation(): WorkstationContextValue {
  const ctx = useContext(WorkstationContext);
  if (!ctx) throw new Error('useWorkstation must be used within WorkstationProvider');
  return ctx;
}
