import React from 'react';
import { calculateBatchPhiSummary, PHI_DISCLAIMER } from '../services/phi';
import { CropBatch, PesticideApplication, VerifiedPesticideLabel } from '../types';

interface PhiTrackerCardProps {
  batches: CropBatch[];
  pesticides: PesticideApplication[];
  verifiedLabels: VerifiedPesticideLabel[];
  focusedBatchId?: string;
  compact?: boolean;
  canVerifyLabels?: boolean;
  onInspectBatch?: (batchId: string) => void;
  onOpenVerifyLabel?: () => void;
}

export const PhiTrackerCard: React.FC<PhiTrackerCardProps> = ({
  batches,
  pesticides,
  verifiedLabels,
  focusedBatchId,
  compact = false,
  canVerifyLabels = false,
  onInspectBatch,
  onOpenVerifyLabel,
}) => {
  const targetBatches = focusedBatchId
    ? batches.filter((b) => b.batchId === focusedBatchId || b.id === focusedBatchId)
    : batches;

  const summaries = targetBatches.map((batch) =>
    calculateBatchPhiSummary(batch, pesticides, verifiedLabels)
  );

  return (
    <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 shadow-sm border border-outline-variant/30 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-container">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-8 h-8 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">timer</span>
            </span>
            <h3 className="font-headline font-bold text-lg text-primary">
              Pre-Harvest Interval (PHI) Tracker / ଅମଳ ପୂର୍ବ ସୁରକ୍ଷା ଅବଧି
            </h3>
          </div>
          <p className="font-body text-xs text-on-surface-variant">
            Automatically calculates earliest harvest date and countdown from the last spray record and verified product label PHI.
          </p>
        </div>

        {canVerifyLabels && onOpenVerifyLabel && (
          <button
            type="button"
            onClick={onOpenVerifyLabel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-fixed-variant hover:bg-secondary-fixed text-xs font-bold self-start sm:self-auto transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Enter Verified Label PHI</span>
          </button>
        )}
      </div>

      {/* Compliance Safety Disclaimer (Required: never claim PHI completion guarantees MRL compliance) */}
      <div className="px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center gap-2 text-xs text-on-surface-variant">
        <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0">info</span>
        <span>{PHI_DISCLAIMER}</span>
      </div>

      {/* Summaries List */}
      {summaries.length === 0 ? (
        <div className="p-6 rounded-2xl bg-surface-container-low/60 text-center text-xs text-on-surface-variant">
          No crop batches registered yet. Create a crop batch and record spray applications to track PHI status.
        </div>
      ) : (
        <div className={compact ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
          {summaries.map((summary) => {
            const statusStyle =
              summary.phiStatus === 'Harvest Date Reached'
                ? {
                    pill: 'bg-secondary-fixed text-on-secondary-fixed',
                    border: 'border-secondary/30 bg-secondary-fixed/20',
                    bar: 'bg-primary',
                    icon: 'event_available',
                  }
                : summary.phiStatus === 'Waiting Period'
                  ? {
                      pill: 'bg-tertiary-fixed text-on-tertiary-fixed',
                      border: 'border-tertiary/30 bg-tertiary-fixed/20',
                      bar: 'bg-harvest',
                      icon: 'hourglass_top',
                    }
                  : {
                      pill: 'bg-surface-container text-on-surface-variant border border-outline-variant/40',
                      border: 'border-outline-variant/30 bg-surface-container-low/60',
                      bar: 'bg-outline-variant',
                      icon: 'help_outline',
                    };

            const progressPct =
              summary.phiStatus === 'Harvest Date Reached'
                ? 100
                : summary.phiStatus === 'Waiting Period' && summary.phiDays && summary.phiDays > 0
                  ? Math.min(
                      95,
                      Math.max(
                        8,
                        Math.round(((summary.phiDays - summary.remainingDays) / summary.phiDays) * 100)
                      )
                    )
                  : 0;

            return (
              <div
                key={summary.batchId}
                className={`p-5 rounded-2xl border ${statusStyle.border} flex flex-col justify-between gap-4`}
              >
                {/* Top Batch Header + Status Pill */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-primary bg-surface-container-lowest px-2.5 py-0.5 rounded-lg border border-outline-variant/20">
                        {summary.batchId}
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant">
                        {summary.applicationCount} Spray Application{summary.applicationCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <h4 className="font-headline font-bold text-sm text-on-surface">
                      {summary.cropName}
                    </h4>
                    <span className="text-[11px] text-on-surface-variant">
                      {summary.farmName}
                      {summary.fieldNames.length > 0 ? ` • Field: ${summary.fieldNames.join(', ')}` : ''}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${statusStyle.pill}`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{statusStyle.icon}</span>
                    <span>{summary.phiStatus}</span>
                  </span>
                </div>

                {/* Countdown & Earliest Harvest Metrics */}
                <div className="grid grid-cols-3 gap-2.5 bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/20 text-xs">
                  <div>
                    <span className="text-[10px] text-outline block">Last Application</span>
                    <span className="font-bold text-on-surface block truncate">
                      {summary.lastApplication ? summary.lastApplication.applicationDate : 'None recorded'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant block truncate">
                      {summary.lastApplication ? summary.lastApplication.productName : 'No pesticide'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-outline block">Earliest Harvest Date</span>
                    <span className="font-bold text-primary block">
                      {summary.earliestHarvestDate || 'Needs Verification'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant block">
                      {summary.phiDays !== null ? `Verified Label: ${summary.phiDays}d` : 'Label PHI missing'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-outline block">Remaining Days</span>
                    <span
                      className={`font-headline font-extrabold text-base block ${
                        summary.phiStatus === 'Waiting Period'
                          ? 'text-tertiary'
                          : summary.phiStatus === 'Harvest Date Reached'
                            ? 'text-primary'
                            : 'text-on-surface-variant'
                      }`}
                    >
                      {summary.phiStatus === 'Needs Verification'
                        ? '—'
                        : `${summary.remainingDays} Day${summary.remainingDays === 1 ? '' : 's'}`}
                    </span>
                    <span className="text-[10px] text-on-surface-variant block">
                      {summary.phiStatus === 'Waiting Period'
                        ? 'Countdown active'
                        : summary.phiStatus === 'Harvest Date Reached'
                          ? 'Waiting complete'
                          : 'Verification needed'}
                    </span>
                  </div>
                </div>

                {/* Countdown Progress Bar */}
                <div className="space-y-1.5">
                  <div className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${statusStyle.bar}`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                    <span>
                      {summary.phiStatus === 'Waiting Period'
                        ? `${summary.remainingDays} day(s) remaining before earliest harvest date`
                        : summary.phiStatus === 'Harvest Date Reached'
                          ? 'Earliest harvest waiting period reached (NABL residue testing still required before export)'
                          : summary.applicationCount === 0
                            ? 'No spray logs recorded on this batch yet (Needs Verification)'
                            : `${summary.unverifiedCount} spray record(s) require verified pesticide label PHI`}
                    </span>

                    {onInspectBatch && (
                      <button
                        type="button"
                        onClick={() => onInspectBatch(summary.batchId)}
                        className="font-bold text-primary hover:underline ml-2 flex-shrink-0"
                      >
                        Passport &rarr;
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
