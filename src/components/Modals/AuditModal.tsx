import React from 'react';
import { X, FileDown, ShieldCheck, Printer, FileSpreadsheet } from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

export const AuditModal: React.FC = () => {
  const {
    auditModalOpen,
    auditModalMode,
    closeAuditModal,
    auditLogs,
    totalNav,
    realizedPnl,
    taxLossHarvested,
    exportAuditCsv,
    pushToast,
    t,
  } = useWorkstation();

  if (!auditModalOpen) return null;

  const handlePrint = () => {
    pushToast(
      auditModalMode === 'tax' ? 'IRS 1099-B Report Ready' : 'Audit Certificate Generated',
      'Opening browser print/PDF dialog for institutional filing.',
      'secondary'
    );
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-surface-container-lowest flex items-center justify-between border-b border-outline-variant/20">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-display text-[16px] font-bold text-on-surface">
                {auditModalMode === 'tax' ? t.auditModal.taxTitle : t.auditModal.auditTitle}
              </h3>
              <p className="text-[11px] text-outline">
                Desk ID: APEX-MPC-8809 · Signer: V. Thorne (Chief Risk Officer)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuditModal}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-surface-container rounded-lg p-3">
              <div className="text-[10px] uppercase tracking-wider text-outline">Verified NAV</div>
              <div className="text-[16px] font-bold font-mono tabular-nums text-on-surface mt-0.5">
                ${totalNav.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-surface-container rounded-lg p-3">
              <div className="text-[10px] uppercase tracking-wider text-outline">Realized Gain (FY25)</div>
              <div className="text-[16px] font-bold font-mono tabular-nums text-secondary mt-0.5">
                +${realizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-surface-container rounded-lg p-3">
              <div className="text-[10px] uppercase tracking-wider text-outline">
                HIFO Tax Loss Harvested
              </div>
              <div className="text-[16px] font-bold font-mono tabular-nums text-primary mt-0.5">
                ${taxLossHarvested.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-lg p-4 border border-outline-variant/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-outline">
                Settled Execution Ledger ({auditLogs.length} Entries)
              </span>
              <span className="text-[10px] font-mono text-secondary bg-on-secondary-fixed-variant/30 px-2 py-0.5 rounded">
                SHA-256 VERIFIED
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="text-outline text-[10px] uppercase border-b border-outline-variant/20">
                    <th className="py-2 pr-3">Timestamp</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Assets</th>
                    <th className="py-2 pr-3 text-right">Volume</th>
                    <th className="py-2 text-right">Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {auditLogs.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-mono text-[11px] tabular-nums text-on-surface-variant">
                        {row.timestamp}
                      </td>
                      <td className="py-2 pr-3 text-primary font-medium">{row.type}</td>
                      <td className="py-2 pr-3 text-on-surface">{row.assetsAffected}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums text-on-surface">
                        ${row.netVolume.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 text-right font-mono text-[11px] text-outline">
                        {row.auditHash}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-container-lowest border-t border-outline-variant/20 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={exportAuditCsv}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[12px] font-medium transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-secondary" />
            <span>{t.auditModal.downloadCsv}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t.auditModal.printPdf}</span>
          </button>
          <button
            type="button"
            onClick={closeAuditModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-outline hover:text-on-surface text-[12px] cursor-pointer"
          >
            <FileDown className="w-4 h-4 hidden" />
            <span>{t.auditModal.close}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
