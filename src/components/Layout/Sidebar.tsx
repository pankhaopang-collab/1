import React from 'react';
import {
  Activity,
  Scale,
  PieChart,
  FlaskConical,
  CandlestickChart,
  Terminal,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { NavRoute } from '../../types/workstation';

const NAV_ITEMS: { id: NavRoute; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview-dashboard', icon: LayoutDashboard },
  { id: 'portfolio-holdings', icon: PieChart },
  { id: 'rebalance-hub', icon: Scale },
  { id: 'stress-test-quant', icon: FlaskConical },
  { id: 'markets-charts', icon: CandlestickChart },
  { id: 'api-settings', icon: Terminal },
];

export const Sidebar: React.FC = () => {
  const { activeRoute, setActiveRoute, totalNav, mobileNavOpen, setMobileNavOpen, breachCount, t } =
    useWorkstation();

  const handleSelect = (route: NavRoute) => {
    setActiveRoute(route);
    setMobileNavOpen(false);
  };

  return (
    <>
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-surface-container-lowest z-50 flex flex-col justify-between py-4 shadow-[0_1px_8px_rgba(0,0,0,0.5)] transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-4">
          {/* Brand Lockup */}
          <div className="flex items-center justify-between px-4">
            <button
              type="button"
              onClick={() => handleSelect('overview-dashboard')}
              className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-[17px] leading-tight text-primary tracking-tight font-bold whitespace-nowrap">
                  APEX QUANT
                </span>
                <span className="text-[10px] tracking-wider uppercase text-outline font-semibold">
                  {t.sidebar.brandSubtitle}
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Paper Engine Balance Pod */}
          <div className="px-4">
            <div className="bg-surface-container-low rounded-lg p-2.5 flex flex-col gap-1 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-outline">
                  {t.sidebar.paperEngine}
                </span>
                <span className="text-[10px] font-semibold text-secondary bg-on-secondary-fixed-variant/40 px-1.5 py-0.5 rounded">
                  {t.sidebar.active}
                </span>
              </div>
              <div className="font-display text-[17px] text-on-surface font-semibold tabular-nums font-mono">
                $
                {totalNav.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                <span className="text-[10px] text-on-surface-variant font-sans font-normal">
                  USD
                </span>
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex flex-col gap-1 px-3" aria-label="Main Workstation Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[12.5px] transition-colors whitespace-nowrap text-left cursor-pointer ${
                    isActive
                      ? 'bg-surface-container-high text-primary font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{t.nav[item.id]}</span>
                  </span>
                  {item.id === 'rebalance-hub' && breachCount > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-tertiary/20 text-tertiary tabular-nums">
                      {breachCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Gateway Pod */}
        <div className="px-3 flex flex-col gap-2">
          <div className="bg-surface-container-low rounded-lg p-2.5 flex items-center justify-between border border-outline-variant/15">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t.sidebar.gatewayLabel}
              </span>
            </div>
            <span className="text-[11px] font-mono font-semibold text-secondary tabular-nums">
              12ms
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
