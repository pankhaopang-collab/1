import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  History,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import {
  buildHistoricalSnapshot,
  exportHistoricalSnapshotReport,
  ExportReportFormat,
  HISTORICAL_SNAPSHOT_OPTIONS,
  SnapshotPeriodId,
} from '../../utils/historicalSnapshotExport';

interface ExportReportsMenuProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

const ExportReportsMenuBase: React.FC<ExportReportsMenuProps> = ({
  isOpen,
  onToggle,
  onClose,
}) => {
  const {
    holdings,
    totalNav,
    realizedPnl,
    unrealizedPnlTotal,
    taxLossHarvested,
    aggregateDriftScore,
    breachCount,
    driftThreshold,
    executionMode,
    riskMandate,
    pnlHistory,
    pushToast,
    language,
    t,
  } = useWorkstation();

  const [format, setFormat] = useState<ExportReportFormat>('pdf');
  const [exportingId, setExportingId] = useState<SnapshotPeriodId | null>(null);
  const isThai = language === 'th';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const liveInput = useMemo(
    () => ({
      holdings,
      totalNav,
      realizedPnl,
      unrealizedPnlTotal,
      taxLossHarvested,
      aggregateDriftScore,
      breachCount,
      driftThreshold,
      executionMode,
      riskMandate,
      pnlHistory,
    }),
    [
      holdings,
      totalNav,
      realizedPnl,
      unrealizedPnlTotal,
      taxLossHarvested,
      aggregateDriftScore,
      breachCount,
      driftThreshold,
      executionMode,
      riskMandate,
      pnlHistory,
    ]
  );

  // Compute snapshot previews only when menu is open to avoid unnecessary work on background ticks
  const snapshotPreviews = useMemo(() => {
    if (!isOpen) return [];
    return HISTORICAL_SNAPSHOT_OPTIONS.map((opt) => buildHistoricalSnapshot(opt.id, liveInput));
  }, [isOpen, liveInput]);

  const handleSelectPdf = useCallback(() => setFormat('pdf'), []);
  const handleSelectCsv = useCallback(() => setFormat('csv'), []);

  const handleExportSnapshot = useCallback(
    (periodId: SnapshotPeriodId) => {
      if (exportingId || holdings.length === 0) return;
      setExportingId(periodId);
      try {
        const result = exportHistoricalSnapshotReport(periodId, format, liveInput);
        const opt = HISTORICAL_SNAPSHOT_OPTIONS.find((item) => item.id === periodId);
        const label = isThai ? opt?.titleTh : opt?.titleEn;
        const formatLabel = format.toUpperCase();

        pushToast(
          isThai
            ? `ส่งออกรายงาน ${formatLabel} สำเร็จ`
            : `Exported ${formatLabel} Snapshot`,
          isThai
            ? `${label ?? periodId} (${result.snapshotDateIso}) · บันทึกไฟล์ ${result.filename}`
            : `${label ?? periodId} (${result.snapshotDateIso}) · Saved ${result.filename}`,
          'secondary'
        );
        onClose();
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Unable to export portfolio report.';
        pushToast(
          isThai ? 'ส่งออกรายงานไม่สำเร็จ' : 'Report Export Failed',
          detail,
          'tertiary'
        );
      } finally {
        setExportingId(null);
      }
    },
    [exportingId, holdings.length, format, liveInput, isThai, pushToast, onClose]
  );

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={t.topBar.exportReportsBtn}
        title={t.topBar.exportReportsBtn}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isOpen
            ? 'bg-surface-container-high border-primary/40 text-primary'
            : 'bg-surface-container-lowest/90 hover:bg-surface-container-high border-outline-variant/25 text-on-surface-variant hover:text-on-surface'
        }`}
      >
        <FileDown className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="hidden lg:inline whitespace-nowrap">{t.topBar.exportReportsBtn}</span>
        <ChevronDown
          className={`w-3 h-3 text-outline transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180 text-primary' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={t.topBar.exportMenuTitle}
          className="absolute right-0 mt-2 w-[330px] sm:w-[376px] bg-surface-container-low border border-outline-variant/30 rounded-xl shadow-2xl overflow-hidden z-50"
        >
          {/* Header + Format Segmented Control */}
          <div className="px-4 py-3 bg-surface-container-lowest border-b border-outline-variant/20 flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span className="text-[12.5px] font-semibold text-on-surface flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">{t.topBar.exportMenuTitle}</span>
                </span>
                <span className="text-[11px] text-outline mt-0.5">
                  {t.topBar.exportMenuSubtitle}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-on-surface-variant font-medium">
                {t.topBar.formatLabel}:
              </span>
              <div
                role="radiogroup"
                aria-label={t.topBar.formatLabel}
                className="flex items-center bg-surface-container p-0.5 rounded-lg border border-outline-variant/20"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={format === 'pdf'}
                  onClick={handleSelectPdf}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    format === 'pdf'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span>{t.topBar.pdfFormat}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={format === 'csv'}
                  onClick={handleSelectCsv}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    format === 'csv'
                      ? 'bg-secondary text-on-secondary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <FileSpreadsheet className="w-3 h-3 shrink-0" />
                  <span>{t.topBar.csvFormat}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Historical Snapshot List */}
          <div className="divide-y divide-outline-variant/15 max-h-80 overflow-y-auto">
            {snapshotPreviews.map((snap) => {
              const title = isThai ? snap.option.titleTh : snap.option.titleEn;
              const subtitle = isThai ? snap.option.subtitleTh : snap.option.subtitleEn;
              const tag = isThai ? snap.option.tagTh : snap.option.tagEn;
              const isBusy = exportingId === snap.periodId;
              const navDeltaSign = snap.navVsLivePct >= 0 ? '+' : '';

              return (
                <button
                  key={snap.periodId}
                  type="button"
                  role="menuitem"
                  disabled={holdings.length === 0 || Boolean(exportingId)}
                  onClick={() => handleExportSnapshot(snap.periodId)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-container/70 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-on-surface">
                      <span className="truncate">{title}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] text-outline font-mono tabular-nums">
                      <span>{snap.snapshotDateIso}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-on-surface-variant">
                        $
                        {snap.totalNav.toLocaleString('en-US', {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                      {snap.periodId !== 'live' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              snap.navVsLivePct <= 0 ? 'text-secondary' : 'text-tertiary'
                            }
                          >
                            {navDeltaSign}
                            {snap.navVsLivePct.toFixed(1)}%
                          </span>
                        </>
                      )}
                    </div>
                    <span className="text-[10.5px] text-on-surface-variant/80 truncate">
                      {subtitle}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-mono font-semibold shrink-0 whitespace-nowrap ${
                      format === 'pdf'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-secondary/15 text-secondary'
                    }`}
                  >
                    <Download className={`w-3 h-3 ${isBusy ? 'animate-bounce' : ''}`} />
                    <span>{format.toUpperCase()}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const ExportReportsMenu = React.memo(ExportReportsMenuBase);
ExportReportsMenu.displayName = 'ExportReportsMenu';
