import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Download,
  Power,
  KeyRound,
  Activity,
  Shield,
  Bell,
  Users,
  Copy,
  Trash2,
  ShieldPlus,
  CheckCircle2,
  SlidersHorizontal,
  Usb,
  Timer,
  Network,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { SettingsTab } from '../../types/workstation';

export const SettingsView: React.FC = () => {
  const {
    apiKeys,
    addApiKey,
    revokeApiKey,
    revokeAllApiKeys,
    riskMandate,
    updateRiskMandate,
    openAuditModal,
    pushToast,
    activeSettingsTab,
    setActiveSettingsTab,
    t,
  } = useWorkstation();

  const activeTab = activeSettingsTab;
  const setActiveTab = setActiveSettingsTab;
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);

  // New API Key Form State
  const [keyLabel, setKeyLabel] = useState('');
  const [permRead, setPermRead] = useState(true);
  const [permTrade, setPermTrade] = useState(true);
  const [permYield, setPermYield] = useState(false);
  const [cidrSubnet, setCidrSubnet] = useState('');
  const [expiry, setExpiry] = useState<'30 Days' | '90 Days' | 'Never'>('90 Days');

  // Mandate Edit State
  const [draftMandate, setDraftMandate] = useState(riskMandate);

  // Webhook toggles
  const [webhookUrl, setWebhookUrl] = useState('https://alerts.apexquant.internal/hooks/fix-desk');
  const [alertDrift, setAlertDrift] = useState(true);
  const [alertBreaker, setAlertBreaker] = useState(true);
  const [alertMpc, setAlertMpc] = useState(true);

  const activeKeyCount = apiKeys.filter((k) => k.status === 'ACTIVE').length;

  const handleCopyKey = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    pushToast('API Key Copied', `${val.slice(0, 16)}... copied to clipboard.`, 'primary');
  };

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    const label = keyLabel.trim() || 'Institutional Execution Relay #4';
    const perms: string[] = [];
    if (permRead) perms.push('Read Ledger & Positions');
    if (permTrade) perms.push('Trade Execution (Orders)');
    if (permYield) perms.push('Yield Sweep & Staking');
    if (perms.length === 0) perms.push('Ledger Read-Only');

    addApiKey({
      label,
      permissions: perms,
      rateLimit: permTrade ? '1,500 req/min' : '600 req/min',
      withdrawalsDisabled: true,
      boundIp: cidrSubnet.trim() || undefined,
      expiry,
    });
    setKeyLabel('');
    setCidrSubnet('');
  };

  const handleSaveMandate = (e: React.FormEvent) => {
    e.preventDefault();
    updateRiskMandate(draftMandate);
  };

  return (
    <div className="flex flex-col w-full px-4 lg:px-6 py-4 gap-5">
      {/* Top Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-container-low px-4 py-2.5 rounded-lg shadow-sm border border-outline-variant/15">
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
          <span className="text-[10.5px] uppercase tracking-wider text-secondary font-semibold">
            Institutional Account: Tier 3 (Fireblocks MPC Protected)
          </span>
          <span className="text-outline-variant text-[10px]">|</span>
          <span className="text-[10.5px] text-on-surface-variant flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            2FA ENFORCED
          </span>
          <span className="text-outline-variant text-[10px]">|</span>
          <span className="text-[10.5px] text-on-surface-variant flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-secondary" />
            IP WHITELIST ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[10.5px] text-outline tabular-nums font-mono">
            QUORUM: 3/5 ACTIVE
          </span>
          <span className="text-[10px] text-primary bg-on-primary-container/40 px-2 py-0.5 rounded font-mono font-semibold">
            FIX 4.4 SSLv3
          </span>
        </div>
      </div>

      {/* Header & Subnav */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-[10.5px] uppercase tracking-widest text-outline font-semibold">
              {t.settings.eyebrow}
            </span>
            <h1 className="font-display text-[26px] lg:text-[28px] text-on-surface font-bold tracking-tight mt-0.5">
              {t.settings.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAuditModal('audit')}
              className="flex items-center gap-1.5 px-4 py-2 bg-surface-container-high hover:bg-surface-bright text-on-surface rounded-lg text-[12.5px] font-medium transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>{t.settings.exportAuditCert}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmRevokeAll(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-error-container hover:opacity-90 text-on-error-container rounded-lg text-[12.5px] font-medium transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Power className="w-4 h-4" />
              <span>{t.settings.revokeAllKeys}</span>
            </button>
          </div>
        </div>

        {/* Institutional Sub-Nav Tabs */}
        <div className="flex items-center gap-1.5 bg-surface-container-lowest p-1 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'api-keys', icon: KeyRound, badge: activeKeyCount },
              { id: 'risk-mandate', icon: Activity },
              { id: 'custody', icon: Shield },
              { id: 'webhooks', icon: Bell },
              { id: 'team', icon: Users },
            ] as { id: SettingsTab; icon: React.ComponentType<{ className?: string }>; badge?: number }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-surface-container-high text-primary font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.settingsTabs[tab.id]}</span>
                {tab.badge !== undefined && (
                  <span className="bg-primary/20 text-primary text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-mono">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: API KEY MANAGEMENT + RISK MANDATE SUMMARY */}
      {activeTab === 'api-keys' && (
        <div className="grid grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: 7 Cols */}
          <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
            {/* Active API Keys */}
            <div className="bg-surface-container-low rounded-xl p-5 shadow-md flex flex-col gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="font-display text-[17px] font-semibold text-on-surface">
                      {t.settings.activeKeysTitle}
                    </h2>
                    <span className="text-[10.5px] text-outline">
                      High-throughput FIX &amp; REST protocol relays
                    </span>
                  </div>
                </div>
                <span className="text-[10px] bg-on-secondary-fixed-variant/40 text-secondary px-2 py-0.5 rounded uppercase tracking-wider font-semibold">
                  Enforced Rate Limiting
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {apiKeys.map((key) => {
                  const isRevoked = key.status === 'REVOKED';
                  return (
                    <div
                      key={key.id}
                      className={`bg-surface-container rounded-lg p-4 flex flex-col gap-2.5 shadow-sm transition-colors ${
                        isRevoked ? 'opacity-55' : 'hover:bg-surface-container-high'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isRevoked ? 'bg-error' : 'bg-secondary'
                            }`}
                          />
                          <span className="text-[13.5px] font-semibold text-on-surface">
                            {key.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {key.badge && (
                            <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-semibold">
                              {key.badge}
                            </span>
                          )}
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                              isRevoked
                                ? 'bg-error-container/40 text-error'
                                : 'bg-surface-container-highest text-secondary'
                            }`}
                          >
                            {key.status}
                          </span>
                          {!isRevoked && (
                            <button
                              type="button"
                              onClick={() => revokeApiKey(key.id)}
                              title="Revoke API Key"
                              className="text-on-surface-variant hover:text-error p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between bg-surface-container-lowest px-3 py-1.5 rounded font-mono text-[12px] text-on-surface-variant">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="text-outline text-[10.5px]">KEY:</span>
                          <span className="text-primary tabular-nums truncate">{key.keyValue}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyKey(key.keyValue)}
                          className="text-primary hover:text-primary-fixed transition-colors text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-outline">Permissions</span>
                          <span className="text-[12px] text-on-surface truncate">
                            {key.permissions.join(' + ')}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-outline">
                            {key.boundIp ? 'Bound IP' : 'Rate Limit'}
                          </span>
                          <span className="text-[12px] text-secondary tabular-nums font-mono">
                            {key.boundIp ?? key.rateLimit}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-outline">Last Activity</span>
                          <span className="text-[12px] text-on-surface tabular-nums">
                            {key.lastActivity}
                          </span>
                        </div>
                        <div className="flex flex-col sm:items-end">
                          <span className="text-[10px] text-outline">
                            {key.latencyTarget
                              ? 'Latency Target'
                              : key.auditScope
                              ? 'Audit Scope'
                              : 'Withdrawals'}
                          </span>
                          {key.latencyTarget ? (
                            <span className="text-[12px] text-secondary tabular-nums font-mono">
                              {key.latencyTarget}
                            </span>
                          ) : key.auditScope ? (
                            <span className="text-[11px] text-on-surface-variant">
                              {key.auditScope}
                            </span>
                          ) : (
                            <span className="text-[10px] text-error bg-error-container/30 px-1.5 py-0.5 rounded font-semibold">
                              DISABLED
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* New API Key Generation Card */}
            <div className="bg-surface-container-low rounded-xl p-5 shadow-md flex flex-col gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <ShieldPlus className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <h3 className="font-display text-[17px] font-semibold text-on-surface">
                      Generate Restricted Execution Key
                    </h3>
                    <span className="text-[10.5px] text-outline">
                      Requires Multi-Sig quorum approval after submission
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-error bg-error-container/30 px-2 py-0.5 rounded font-semibold">
                  NON-TRANSFERABLE
                </span>
              </div>

              <form onSubmit={handleGenerateKey} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="key-label" className="text-[12px] text-on-surface font-semibold">
                    Key Identifier / Bot Label
                  </label>
                  <input
                    id="key-label"
                    type="text"
                    value={keyLabel}
                    onChange={(e) => setKeyLabel(e.target.value)}
                    placeholder="e.g. Statistical Arb Solver - CME Relay #4"
                    className="w-full bg-surface-container-lowest text-on-surface px-3 py-2 rounded-lg text-[13px] focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-outline/60"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-on-surface font-semibold">
                    Cryptographic Permissions Matrix
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-surface-container p-3 rounded-lg">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permRead}
                        onChange={(e) => setPermRead(e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="text-[12px] text-on-surface">Read Ledger &amp; Positions</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permTrade}
                        onChange={(e) => setPermTrade(e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="text-[12px] text-on-surface">Trade Execution (Orders)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permYield}
                        onChange={(e) => setPermYield(e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="text-[12px] text-on-surface">Yield Sweep &amp; Staking</span>
                    </label>
                    <label className="flex items-center gap-2 opacity-60 cursor-not-allowed">
                      <input type="checkbox" disabled className="w-4 h-4" />
                      <span className="text-[12px] text-on-surface-variant line-through">
                        Withdrawal (MPC Blocked)
                      </span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="ip-whitelist"
                      className="text-[12px] text-on-surface font-semibold"
                    >
                      IP Whitelist Subnet (CIDR)
                    </label>
                    <input
                      id="ip-whitelist"
                      type="text"
                      value={cidrSubnet}
                      onChange={(e) => setCidrSubnet(e.target.value)}
                      placeholder="192.0.2.0/24 or single IP"
                      className="w-full bg-surface-container-lowest text-on-surface px-3 py-2 rounded-lg text-[13px] font-mono focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-outline/60"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[12px] text-on-surface font-semibold">
                      Key Expiry Period
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(['30 Days', '90 Days', 'Never'] as const).map((period) => (
                        <button
                          key={period}
                          type="button"
                          onClick={() => setExpiry(period)}
                          className={`flex-1 py-2 rounded text-[12px] transition-colors cursor-pointer ${
                            expiry === period
                              ? 'bg-primary text-on-primary font-semibold shadow-sm'
                              : 'bg-surface-container-high hover:bg-surface-bright text-on-surface'
                          }`}
                        >
                          {period}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-primary hover:bg-primary-container text-on-primary font-semibold rounded-lg text-[13px] transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Generate New Restricted API Key</span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN: 5 Cols */}
          <div className="col-span-12 lg:col-span-5 flex flex-col gap-5">
            {/* Quantitative Risk Mandate */}
            <div className="bg-surface-container-low rounded-xl p-5 shadow-md flex flex-col gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="font-display text-[17px] font-semibold text-on-surface">
                      Quantitative Risk Mandate
                    </h2>
                    <span className="text-[10.5px] text-outline">
                      Institutional algorithmic portfolio governance
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-secondary bg-on-secondary-fixed-variant/40 px-2 py-0.5 rounded font-semibold">
                  COMPLIANT
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="bg-surface-container rounded-lg p-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-outline uppercase">Risk Tolerance Classification</span>
                    <span className="text-primary font-semibold">{riskMandate.classTier}</span>
                  </div>
                  <div className="font-display text-[17px] text-on-surface font-semibold">
                    {riskMandate.classification}
                  </div>
                  <p className="text-[12px] text-on-surface-variant leading-snug">
                    {riskMandate.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-0.5">
                    <span className="text-[10px] text-outline">Investment Horizon</span>
                    <span className="text-[14px] font-semibold text-on-surface">
                      {riskMandate.horizon}
                    </span>
                    <span className="text-[10.5px] text-on-surface-variant">
                      {riskMandate.rebalanceCadence}
                    </span>
                  </div>
                  <div className="bg-surface-container rounded-lg p-3 flex flex-col gap-0.5">
                    <span className="text-[10px] text-outline">Composite Benchmark</span>
                    <span className="text-[14px] font-semibold text-on-surface">
                      {riskMandate.benchmark}
                    </span>
                    <span className="text-[10.5px] text-secondary font-medium">
                      {riskMandate.alphaYtd}
                    </span>
                  </div>
                </div>

                {/* Risk Limits & Circuit Breakers */}
                <div className="bg-surface-container rounded-lg p-3.5 flex flex-col gap-3">
                  <div className="text-[12px] text-on-surface font-semibold flex items-center justify-between">
                    <span>Drawdown &amp; Reserve Protections</span>
                    <span className="text-[10px] text-primary">Automated Circuit Breaker</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-on-surface-variant">Max Portfolio Drawdown Limit</span>
                      <span className="font-semibold text-error tabular-nums font-mono">
                        {riskMandate.maxDrawdownLimit.toFixed(1)}% Max
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-lowest h-2 rounded-full overflow-hidden flex">
                      <div className="bg-secondary h-full" style={{ width: '42%' }} />
                      <div className="bg-primary h-full" style={{ width: '18%' }} />
                      <div className="bg-error/30 h-full" style={{ width: '40%' }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-outline tabular-nums font-mono">
                      <span>Current: {riskMandate.currentDrawdown.toFixed(1)}%</span>
                      <span>Hedging Trigger: {riskMandate.hedgingTrigger.toFixed(1)}%</span>
                      <span>Hard Stop: {riskMandate.maxDrawdownLimit.toFixed(1)}%</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-on-surface-variant">Mandatory Cash Reserve</span>
                      <span className="font-semibold text-secondary tabular-nums font-mono">
                        {riskMandate.currentCashReserve.toFixed(1)}% (Target: ≥{' '}
                        {riskMandate.mandatoryCashReserveTarget.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-lowest h-2 rounded-full overflow-hidden">
                      <div className="bg-secondary h-full" style={{ width: '62%' }} />
                    </div>
                    <span className="text-[10.5px] text-on-surface-variant">
                      Yield Engine: 100% deployed in US Treasury 5.2% APY Vault
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('risk-mandate')}
                className="w-full py-2.5 bg-surface-container-high hover:bg-surface-bright text-on-surface rounded-lg text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <span>Update Institutional Risk Mandate</span>
              </button>
            </div>

            {/* Fireblocks MPC Custody */}
            <div className="bg-surface-container-low rounded-xl p-5 shadow-md flex flex-col gap-3 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <h3 className="font-display text-[17px] font-semibold text-on-surface">
                      Fireblocks MPC &amp; Multi-Sig
                    </h3>
                    <span className="text-[10.5px] text-outline">Threshold Cryptography Quorum</span>
                  </div>
                </div>
                <div className="w-2 h-2 rounded-full bg-secondary" />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between p-2.5 bg-surface-container rounded-lg">
                  <div className="flex items-center gap-2.5">
                    <Network className="w-4 h-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-semibold text-on-surface">
                        Quorum Signatures
                      </span>
                      <span className="text-[10.5px] text-outline">
                        Required for policy modification
                      </span>
                    </div>
                  </div>
                  <span className="text-[12px] font-bold text-secondary tabular-nums">
                    3 of 5 Approved
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container rounded-lg">
                  <div className="flex items-center gap-2.5">
                    <Usb className="w-4 h-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-semibold text-on-surface">
                        FIDO2 / YubiKey 5C
                      </span>
                      <span className="text-[10.5px] text-outline">
                        Hardware authentication token
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] bg-on-secondary-fixed-variant/40 text-secondary px-2 py-0.5 rounded font-semibold">
                    CONFIGURED
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-surface-container rounded-lg">
                  <div className="flex items-center gap-2.5">
                    <Timer className="w-4 h-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="text-[12px] font-semibold text-on-surface">
                        Session Auto-Lock
                      </span>
                      <span className="text-[10.5px] text-outline">Desk inactivity lockdown</span>
                    </div>
                  </div>
                  <span className="text-[12px] text-on-surface font-semibold tabular-nums">
                    15 Minutes
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-surface-container-lowest rounded-lg border border-primary/25">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  <span className="text-[11px] text-on-surface-variant">
                    Time-Lock Delay on New Signers
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-on-surface tabular-nums font-mono">
                  48 Hours
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RISK PROFILE & MANDATE EDITOR */}
      {activeTab === 'risk-mandate' && (
        <form
          onSubmit={handleSaveMandate}
          className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/15 max-w-3xl flex flex-col gap-4"
        >
          <div>
            <h2 className="font-display text-[18px] font-semibold text-on-surface">
              Edit Quantitative Risk Mandate
            </h2>
            <p className="text-[12px] text-outline">
              Policy adjustments require 3-of-5 MPC quorum attestation upon commit.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">
                Mandate Classification
              </label>
              <input
                type="text"
                value={draftMandate.classification}
                onChange={(e) =>
                  setDraftMandate((p) => ({ ...p, classification: e.target.value }))
                }
                className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">
                Composite Benchmark
              </label>
              <input
                type="text"
                value={draftMandate.benchmark}
                onChange={(e) => setDraftMandate((p) => ({ ...p, benchmark: e.target.value }))}
                className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-[13px] text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">
                Max Portfolio Drawdown Limit (%)
              </label>
              <input
                type="number"
                step={0.5}
                min={5}
                max={35}
                value={draftMandate.maxDrawdownLimit}
                onChange={(e) =>
                  setDraftMandate((p) => ({
                    ...p,
                    maxDrawdownLimit: parseFloat(e.target.value) || 15,
                  }))
                }
                className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-[13px] font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">
                Mandatory Cash Reserve Floor (%)
              </label>
              <input
                type="number"
                step={0.5}
                min={2}
                max={40}
                value={draftMandate.mandatoryCashReserveTarget}
                onChange={(e) =>
                  setDraftMandate((p) => ({
                    ...p,
                    mandatoryCashReserveTarget: parseFloat(e.target.value) || 10,
                  }))
                }
                className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-[13px] font-mono text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('api-keys')}
              className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface text-[12.5px] cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold text-[12.5px] cursor-pointer"
            >
              Commit Mandate Update
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: CUSTODY & SECURITY */}
      {activeTab === 'custody' && (
        <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/15 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface-container rounded-lg p-4 flex flex-col gap-2">
            <h3 className="font-display text-[16px] font-semibold text-on-surface">
              Fireblocks MPC Vault Enclave
            </h3>
            <p className="text-[12px] text-on-surface-variant">
              CMP-ECDSA 3-of-5 threshold signing shards distributed across HSM enclaves in Zurich,
              New York, and Singapore.
            </p>
            <div className="text-[12px] font-mono text-secondary pt-1">
              Vault ID: FBX-9920-INST · Status: Attested
            </div>
          </div>
          <div className="bg-surface-container rounded-lg p-4 flex flex-col gap-2">
            <h3 className="font-display text-[16px] font-semibold text-on-surface">
              Whitelisted Settlement Venues
            </h3>
            <p className="text-[12px] text-on-surface-variant">
              Transfers outside whitelisted custody addresses are blocked at the MPC hardware layer.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface">
                Coinbase Prime Custody
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface">
                Alpaca Clearing LLC
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface">
                Binance Institutional
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NOTIFICATION & WEBHOOKS */}
      {activeTab === 'webhooks' && (
        <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/15 max-w-2xl flex flex-col gap-4">
          <h2 className="font-display text-[18px] font-semibold text-on-surface">
            Execution &amp; Drift Webhook Endpoints
          </h2>
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-semibold text-on-surface">
              Signed Webhook Endpoint (HMAC-SHA256)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-3 py-2 text-[12.5px] font-mono text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-2">
            {[
              {
                label: 'Drift Tolerance Breach Alerts',
                state: alertDrift,
                setter: setAlertDrift,
              },
              {
                label: 'VIX > 40 Circuit Breaker Triggers',
                state: alertBreaker,
                setter: setAlertBreaker,
              },
              {
                label: 'Fireblocks MPC Quorum Signature Requests',
                state: alertMpc,
                setter: setAlertMpc,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between bg-surface-container p-3 rounded-lg cursor-pointer"
              >
                <span className="text-[12.5px] text-on-surface">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.state}
                  onChange={(e) => item.setter(e.target.checked)}
                  className="w-4 h-4 accent-primary"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              pushToast(
                'Webhook Policy Saved',
                `HMAC alerts armed for ${webhookUrl}`,
                'secondary'
              )
            }
            className="self-start px-4 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold cursor-pointer"
          >
            Save Webhook Configuration
          </button>
        </div>
      )}

      {/* TAB 5: TEAM & MULTI-SIG PERMISSIONS */}
      {activeTab === 'team' && (
        <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/15 overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Signer</th>
                <th className="py-2.5 px-3">Desk Role</th>
                <th className="py-2.5 px-3">Hardware Key</th>
                <th className="py-2.5 px-3">Daily Execution Cap</th>
                <th className="py-2.5 px-3 text-right">Quorum Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {[
                {
                  name: 'V. Thorne',
                  role: 'Chief Risk Officer (Lead)',
                  key: 'YubiKey 5C #8821',
                  cap: '$250,000 USD',
                  status: 'ACTIVE SIGNER',
                },
                {
                  name: 'M. Lindqvist',
                  role: 'Head of Quant Execution',
                  key: 'YubiKey 5C #4190',
                  cap: '$150,000 USD',
                  status: 'ACTIVE SIGNER',
                },
                {
                  name: 'E. Castellano',
                  role: 'Treasury & Custody Officer',
                  key: 'YubiKey 5C #7034',
                  cap: '$150,000 USD',
                  status: 'ACTIVE SIGNER',
                },
              ].map((member) => (
                <tr key={member.name} className="hover:bg-surface-container/50">
                  <td className="py-3 px-3 font-semibold text-on-surface">{member.name}</td>
                  <td className="py-3 px-3 text-on-surface-variant">{member.role}</td>
                  <td className="py-3 px-3 font-mono text-[11.5px] text-outline">{member.key}</td>
                  <td className="py-3 px-3 font-mono tabular-nums">{member.cap}</td>
                  <td className="py-3 px-3 text-right">
                    <span className="text-[10.5px] bg-on-secondary-fixed-variant/30 text-secondary px-2 py-0.5 rounded font-semibold">
                      {member.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* In-App Confirmation Modal for Revoke All Keys */}
      {confirmRevokeAll && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-low border border-error/40 rounded-xl p-5 max-w-md w-full shadow-2xl flex flex-col gap-3">
            <h3 className="font-display text-[17px] font-bold text-on-surface">
              Confirm Emergency API Key Revocation
            </h3>
            <p className="text-[12.5px] text-on-surface-variant">
              This immediately terminates all {activeKeyCount} active FIX &amp; REST programmatic
              relays. Manual MPC quorum will be required to issue new keys.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRevokeAll(false)}
                className="px-3.5 py-2 rounded-lg bg-surface-container-high text-on-surface text-[12px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  revokeAllApiKeys();
                  setConfirmRevokeAll(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-error-container text-on-error-container font-semibold text-[12px] cursor-pointer"
              >
                Revoke All Keys Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
