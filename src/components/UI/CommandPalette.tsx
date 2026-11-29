import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  PieChart,
  Scale,
  FlaskConical,
  CandlestickChart,
  Terminal,
  KeyRound,
  Activity,
  Shield,
  Bell,
  Users,
  Globe,
  Zap,
  FileText,
  Radio,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { MARKET_INSTRUMENTS } from '../../data/initialData';
import { TRANSLATIONS } from '../../i18n/translations';
import { NavRoute, SettingsTab } from '../../types/workstation';

type CommandGroup = 'views' | 'assets' | 'settings' | 'actions';

interface CommandItem {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: 'primary' | 'secondary' | 'tertiary' | 'error' | 'neutral';
  metaRight?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    holdings,
    setActiveRoute,
    setSelectedMarketSymbol,
    setPortfolioSearchQuery,
    setActiveSettingsTab,
    language,
    setLanguage,
    t,
    liveFeedEnabled,
    setLiveFeedEnabled,
    openAuditModal,
    executeRebalance,
    pushToast,
  } = useWorkstation();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 15);
      return () => clearTimeout(timer);
    }
  }, [commandPaletteOpen]);

  const allItems = useMemo<CommandItem[]>(() => {
    const viewItems: { id: NavRoute; icon: React.ComponentType<{ className?: string }>; extra: string }[] = [
      { id: 'overview-dashboard', icon: LayoutDashboard, extra: 'home nav pnl sandbox แดชบอร์ด หน้าหลัก' },
      { id: 'portfolio-holdings', icon: PieChart, extra: 'holdings csv alerts พอร์ต หุ้น คริปโต' },
      { id: 'rebalance-hub', icon: Scale, extra: 'drift sor twap ai insights ปรับสมดุล' },
      { id: 'stress-test-quant', icon: FlaskConical, extra: 'monte carlo black swan crisis วิกฤต' },
      { id: 'markets-charts', icon: CandlestickChart, extra: 'candles order book price alerts กราฟ ราคา' },
      { id: 'api-settings', icon: Terminal, extra: 'config governance keys ตั้งค่า ระบบ' },
    ];

    const views: CommandItem[] = viewItems.map((v) => ({
      id: `view-${v.id}`,
      group: 'views',
      title: t.nav[v.id],
      subtitle: `${TRANSLATIONS.en.nav[v.id]} / ${TRANSLATIONS.th.nav[v.id]}`,
      keywords: `${TRANSLATIONS.en.nav[v.id]} ${TRANSLATIONS.th.nav[v.id]} ${v.extra}`,
      icon: v.icon,
      onSelect: () => {
        if (v.id === 'portfolio-holdings') {
          setPortfolioSearchQuery('');
        }
        setActiveRoute(v.id);
      },
    }));

    const assets: CommandItem[] = holdings.map((h) => {
      const hasChart = Boolean(MARKET_INSTRUMENTS[h.symbol]);
      return {
        id: `asset-${h.id}`,
        group: 'assets',
        title: `${h.symbol} — ${h.name}`,
        subtitle: `${h.assetClass} · ${h.exchange} · ${hasChart ? 'Chart & Order Book' : 'Portfolio Ledger'}`,
        badge: h.status,
        badgeTone:
          h.status === 'BREACH'
            ? 'error'
            : h.status === 'ACCUMULATE'
            ? 'secondary'
            : h.status === 'TRIM'
            ? 'tertiary'
            : 'neutral',
        metaRight: `$${h.price.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} · ${h.currentWeight.toFixed(1)}%`,
        keywords: `${h.symbol} ${h.name} ${h.assetClass} ${h.exchange} ${h.status} สินทรัพย์`,
        icon: hasChart ? CandlestickChart : PieChart,
        onSelect: () => {
          if (hasChart) {
            setSelectedMarketSymbol(h.symbol);
            setActiveRoute('markets-charts');
          } else {
            setPortfolioSearchQuery(h.symbol);
            setActiveRoute('portfolio-holdings');
          }
        },
      };
    });

    const settingsMeta: {
      id: SettingsTab;
      icon: React.ComponentType<{ className?: string }>;
      extra: string;
    }[] = [
      { id: 'api-keys', icon: KeyRound, extra: 'fix rest key revoke คีย์' },
      { id: 'risk-mandate', icon: Activity, extra: 'drawdown cash reserve benchmark ความเสี่ยง' },
      { id: 'custody', icon: Shield, extra: 'fireblocks mpc enclave ความปลอดภัย' },
      { id: 'webhooks', icon: Bell, extra: 'hmac alerts notifications แจ้งเตือน' },
      { id: 'team', icon: Users, extra: 'yubikey quorum signers ทีม' },
    ];

    const settings: CommandItem[] = settingsMeta.map((s) => ({
      id: `setting-${s.id}`,
      group: 'settings',
      title: t.settingsTabs[s.id],
      subtitle: `${TRANSLATIONS.en.settingsTabs[s.id]} / ${TRANSLATIONS.th.settingsTabs[s.id]}`,
      keywords: `${TRANSLATIONS.en.settingsTabs[s.id]} ${TRANSLATIONS.th.settingsTabs[s.id]} ${s.extra} settings ตั้งค่า`,
      icon: s.icon,
      onSelect: () => {
        setActiveSettingsTab(s.id);
        setActiveRoute('api-settings');
      },
    }));

    const actions: CommandItem[] = [
      {
        id: 'action-switch-lang',
        group: 'actions',
        title: t.commandPalette.actions.switchLanguage,
        subtitle: t.commandPalette.actions.switchLanguageDesc,
        badge: language === 'en' ? 'TH' : 'EN',
        badgeTone: 'primary',
        keywords: 'language thai english ภาษา ไทย อังกฤษ th en switch locale',
        icon: Globe,
        onSelect: () => {
          const next = language === 'en' ? 'th' : 'en';
          setLanguage(next);
          pushToast(
            next === 'th' ? 'เปลี่ยนภาษาเป็นภาษาไทยแล้ว' : 'Language Switched to English',
            next === 'th'
              ? 'อินเทอร์เฟซระบบแสดงผลเป็นภาษาไทยเรียบร้อยแล้ว'
              : 'Workstation interface updated to English.',
            'primary'
          );
        },
      },
      {
        id: 'action-toggle-feed',
        group: 'actions',
        title: t.commandPalette.actions.toggleFeed,
        subtitle: liveFeedEnabled
          ? t.commandPalette.actions.toggleFeedDescOn
          : t.commandPalette.actions.toggleFeedDescOff,
        badge: liveFeedEnabled ? 'LIVE' : 'PAUSED',
        badgeTone: liveFeedEnabled ? 'secondary' : 'neutral',
        keywords: 'live feed pause resume tick price ฟีด ราคา',
        icon: Radio,
        onSelect: () => setLiveFeedEnabled(!liveFeedEnabled),
      },
      {
        id: 'action-open-audit',
        group: 'actions',
        title: t.commandPalette.actions.openAudit,
        subtitle: t.commandPalette.actions.openAuditDesc,
        keywords: 'audit tax pdf csv 1099-b sha256 ตรวจสอบ ภาษี',
        icon: FileText,
        onSelect: () => openAuditModal('audit'),
      },
      {
        id: 'action-exec-rebalance',
        group: 'actions',
        title: t.commandPalette.actions.executeRebalance,
        subtitle: t.commandPalette.actions.executeRebalanceDesc,
        keywords: 'execute rebalance sweep sor flashbots ปรับสมดุล ส่งคำสั่ง',
        icon: Zap,
        onSelect: () => executeRebalance('SOR'),
      },
    ];

    return [...views, ...assets, ...settings, ...actions];
  }, [
    holdings,
    t,
    language,
    liveFeedEnabled,
    setActiveRoute,
    setSelectedMarketSymbol,
    setPortfolioSearchQuery,
    setActiveSettingsTab,
    setLanguage,
    setLiveFeedEnabled,
    openAuditModal,
    executeRebalance,
    pushToast,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    const terms = q.split(/\s+/).filter(Boolean);
    return allItems.filter((item) => {
      const haystack = `${item.title} ${item.subtitle ?? ''} ${item.keywords}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [allItems, query]);

  const groupedSections = useMemo(() => {
    const order: CommandGroup[] = ['views', 'assets', 'settings', 'actions'];
    return order
      .map((group) => ({
        group,
        label: t.commandPalette.groups[group],
        items: filteredItems.filter((i) => i.group === group),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredItems, t]);

  const flatItems = useMemo(
    () => groupedSections.flatMap((s) => s.items),
    [groupedSections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const current = flatItems[activeIndex];
    if (current) {
      itemRefs.current[current.id]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, flatItems]);

  if (!commandPaletteOpen) return null;

  const runItem = (item: CommandItem) => {
    item.onSelect();
    setCommandPaletteOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setCommandPaletteOpen(false);
      return;
    }
    if (flatItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(flatItems.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[activeIndex];
      if (target) runItem(target);
    }
  };

  const activeItem = flatItems[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.commandPalette.dialogLabel}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl bg-surface-container-low border border-outline-variant/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 bg-surface-container-lowest border-b border-outline-variant/20">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-activedescendant={activeItem ? `cmd-opt-${activeItem.id}` : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.commandPalette.placeholder}
            className="w-full bg-transparent text-[13.5px] text-on-surface placeholder:text-outline/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="p-1 rounded text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/30 font-mono text-[10px] text-outline shrink-0">
            ESC
          </kbd>
        </div>

        {/* Results Listbox */}
        <div
          id="command-palette-listbox"
          role="listbox"
          className="max-h-[56vh] overflow-y-auto p-2 flex flex-col gap-3"
        >
          {groupedSections.length === 0 ? (
            <div className="py-10 px-4 text-center flex flex-col items-center gap-1.5">
              <span className="text-[13px] font-medium text-on-surface">
                {t.commandPalette.noResults}
              </span>
              <span className="text-[11.5px] text-outline">
                {t.commandPalette.noResultsHint}
              </span>
            </div>
          ) : (
            groupedSections.map((section) => (
              <div key={section.group} className="flex flex-col gap-1">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-outline">
                  {section.label}
                </div>
                {section.items.map((item) => {
                  const idx = flatItems.findIndex((f) => f.id === item.id);
                  const isActive = idx === activeIndex;
                  const Icon = item.icon;

                  const badgeClasses =
                    item.badgeTone === 'error'
                      ? 'bg-error-container/35 text-error'
                      : item.badgeTone === 'secondary'
                      ? 'bg-secondary/15 text-secondary'
                      : item.badgeTone === 'tertiary'
                      ? 'bg-tertiary/15 text-tertiary'
                      : item.badgeTone === 'primary'
                      ? 'bg-primary/15 text-primary'
                      : 'bg-surface-container-highest text-on-surface-variant';

                  return (
                    <button
                      key={item.id}
                      id={`cmd-opt-${item.id}`}
                      ref={(el) => {
                        itemRefs.current[item.id] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => runItem(item)}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-surface-container-high border border-primary/40'
                          : 'border border-transparent hover:bg-surface-container/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-primary/20 text-primary'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[12.5px] font-semibold text-on-surface truncate">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span
                                className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${badgeClasses}`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <span className="text-[11px] text-outline truncate">
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.metaRight && (
                          <span className="text-[11.5px] font-mono tabular-nums text-on-surface-variant hidden sm:inline">
                            {item.metaRight}
                          </span>
                        )}
                        {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="px-4 py-2.5 bg-surface-container-lowest border-t border-outline-variant/20 flex items-center justify-between text-[10.5px] text-outline">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-[10px]">
                ↑↓
              </kbd>
              <span>{t.commandPalette.hints.navigate}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-[10px]">
                ↵
              </kbd>
              <span>{t.commandPalette.hints.select}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-[10px]">
                ESC
              </kbd>
              <span>{t.commandPalette.hints.close}</span>
            </span>
          </div>
          <span className="font-mono text-primary hidden sm:inline">APEX QUANT · Cmd+K</span>
        </div>
      </div>
    </div>
  );
};
