import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Menu,
  Activity,
  User,
  CheckCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  Globe,
  Mic,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { ExportReportsMenu } from './ExportReportsMenu';

export const TopBar: React.FC = () => {
  const {
    tickers,
    liveFeedEnabled,
    setLiveFeedEnabled,
    setMobileNavOpen,
    notifications,
    markAllNotificationsRead,
    setActiveRoute,
    setCommandPaletteOpen,
    setVoiceModalOpen,
    language,
    setLanguage,
    t,
  } = useWorkstation();

  const [notifOpen, setNotifOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-low/95 backdrop-blur-xl z-40 flex items-center justify-between px-4 lg:px-6 shadow-[0_1px_8px_rgba(0,0,0,0.35)] border-b border-outline-variant/20 gap-3">
      {/* Left: Mobile Trigger + Live Market Feed Strip */}
      <div className="flex items-center gap-3 overflow-hidden min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setLiveFeedEnabled(!liveFeedEnabled)}
          title={liveFeedEnabled ? 'Click to pause live feed ticks' : 'Click to resume live feed ticks'}
          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider shrink-0 px-2 py-1 rounded bg-surface-container-lowest/80 hover:bg-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
        >
          <Activity className={`w-3.5 h-3.5 ${liveFeedEnabled ? 'text-primary' : 'text-outline'}`} />
          <span className={liveFeedEnabled ? 'text-outline' : 'text-outline/60'}>
            {liveFeedEnabled ? t.topBar.liveFeed : t.topBar.feedPaused}
          </span>
        </button>

        <div className="flex items-center gap-5 text-[12px] whitespace-nowrap overflow-x-auto py-1">
          {tickers.map((tItem) => {
            const positive = tItem.changePct >= 0;
            return (
              <button
                key={tItem.symbol}
                type="button"
                onClick={() => setActiveRoute('markets-charts')}
                className="flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer shrink-0"
              >
                <span className="font-semibold text-on-surface">{tItem.symbol}</span>
                <span className="tabular-nums font-mono text-on-surface">
                  {tItem.price.toLocaleString('en-US', {
                    minimumFractionDigits: tItem.decimals,
                    maximumFractionDigits: tItem.decimals,
                  })}
                  {tItem.suffix ?? ''}
                </span>
                <span
                  className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                    positive
                      ? 'text-secondary bg-on-secondary-fixed-variant/30'
                      : 'text-error bg-error-container/30'
                  }`}
                >
                  {positive ? '+' : ''}
                  {tItem.changePct.toFixed(2)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Cmd+K Search + Language Switcher + Notifications & CRO Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0" ref={dropdownRef}>
        {/* Cmd+K Search Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label={`${t.topBar.searchPlaceholder} (Cmd+K)`}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest/90 hover:bg-surface-container-high border border-outline-variant/25 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
        >
          <Search className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="hidden xl:inline text-[11.5px] text-outline truncate max-w-[175px]">
            {t.topBar.searchPlaceholder}
          </span>
          <kbd className="inline-flex items-center px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/25 font-mono text-[10px] text-primary shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Microphone Audio Transcriber Trigger */}
        <button
          type="button"
          onClick={() => setVoiceModalOpen(true)}
          title={t.topBar.voiceTranscribeBtn}
          aria-label={t.topBar.voiceTranscribeBtn}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest/90 hover:bg-surface-container-high border border-outline-variant/25 text-on-surface-variant hover:text-primary transition-colors cursor-pointer shrink-0"
        >
          <Mic className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="hidden 2xl:inline text-[11.5px] whitespace-nowrap">
            {t.topBar.voiceTranscribeBtn}
          </span>
        </button>

        {/* Export Reports Dropdown Menu */}
        <ExportReportsMenu
          isOpen={exportOpen}
          onToggle={() => {
            setExportOpen((prev) => !prev);
            setNotifOpen(false);
          }}
          onClose={() => setExportOpen(false)}
        />

        {/* EN / TH Language Switcher */}
        <div
          role="group"
          aria-label={t.topBar.langSwitchLabel}
          className="flex items-center bg-surface-container-lowest/90 border border-outline-variant/25 rounded-lg p-0.5 shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-outline ml-1.5 mr-1 hidden sm:block" />
          {(['en', 'th'] as const).map((langOption) => {
            const active = language === langOption;
            return (
              <button
                key={langOption}
                type="button"
                onClick={() => setLanguage(langOption)}
                className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {langOption === 'en' ? 'EN' : 'ไทย'}
              </button>
            );
          })}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label={t.topBar.notificationsTitle}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setExportOpen(false);
            }}
            className="relative p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-surface-container-low border border-outline-variant/30 rounded-xl shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 bg-surface-container-lowest border-b border-outline-variant/20">
                <span className="text-[12px] font-semibold text-on-surface">
                  {t.topBar.notificationsTitle} ({unreadCount} {t.topBar.unreadSuffix})
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] text-primary hover:text-primary-fixed flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{t.topBar.markRead}</span>
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-outline-variant/15">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 flex gap-2.5 ${
                      n.read ? 'opacity-70' : 'bg-surface-container/40'
                    }`}
                  >
                    {n.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                    ) : n.severity === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    )}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-on-surface truncate">
                          {n.title}
                        </span>
                        <span className="text-[10px] text-outline shrink-0">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant leading-snug">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-outline-variant/40 hidden sm:block" />

        <button
          type="button"
          onClick={() => setActiveRoute('api-settings')}
          className="flex items-center gap-2.5 pl-1 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-[12px] text-on-surface font-semibold leading-tight">V. Thorne</span>
            <span className="text-[10px] text-outline leading-tight">{t.topBar.croRole}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
            <User className="w-4 h-4" />
          </div>
        </button>
      </div>
    </header>
  );
};
