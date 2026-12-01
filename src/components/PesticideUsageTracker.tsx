import React, { useMemo, useState } from 'react';
import { PHI_DISCLAIMER, resolveSprayPhi } from '../services/phi';
import { CropBatch, Farm, PesticideApplication, VerifiedPesticideLabel } from '../types';

interface PesticideUsageTrackerProps {
  batches: CropBatch[];
  farms: Farm[];
  pesticides: PesticideApplication[];
  verifiedLabels: VerifiedPesticideLabel[];
  lockedBatchId?: string;
  recentWarningMessage?: string | null;
  onDismissWarning?: () => void;
  onInspectSpray?: (spray: PesticideApplication) => void;
}

export const PesticideUsageTracker: React.FC<PesticideUsageTrackerProps> = ({
  batches,
  farms,
  pesticides,
  verifiedLabels,
  lockedBatchId,
  recentWarningMessage,
  onDismissWarning,
  onInspectSpray,
}) => {
  const [cropFilter, setCropFilter] = useState('all');
  const [farmFilter, setFarmFilter] = useState('all');
  const [pesticideFilter, setPesticideFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState(lockedBatchId || 'all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const effectiveBatchFilter = lockedBatchId || batchFilter;

  const uniqueCrops = useMemo(
    () => Array.from(new Set(pesticides.map((p) => p.cropName).filter(Boolean))),
    [pesticides]
  );
  const uniquePesticides = useMemo(
    () => Array.from(new Set(pesticides.map((p) => p.productName).filter(Boolean))),
    [pesticides]
  );

  const filteredSprays = useMemo(() => {
    return pesticides
      .filter((p) => {
        if (effectiveBatchFilter !== 'all' && p.batchId !== effectiveBatchFilter) return false;
        if (cropFilter !== 'all' && p.cropName !== cropFilter) return false;
        if (farmFilter !== 'all' && p.farmId !== farmFilter && p.farmName !== farmFilter) return false;
        if (pesticideFilter !== 'all' && p.productName !== pesticideFilter) return false;
        if (dateFrom && p.applicationDate < dateFrom) return false;
        if (dateTo && p.applicationDate > dateTo) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.sprayDateTime || b.applicationDate).getTime() -
          new Date(a.sprayDateTime || a.applicationDate).getTime()
      );
  }, [pesticides, effectiveBatchFilter, cropFilter, farmFilter, pesticideFilter, dateFrom, dateTo]);

  const resolvedTimeline = useMemo(
    () => filteredSprays.map((s) => resolveSprayPhi(s, verifiedLabels)),
    [filteredSprays, verifiedLabels]
  );

  // Determine next earliest harvest date across filtered applications with verified PHI
  const verifiedNextDates = resolvedTimeline
    .filter((r) => r.phiVerified && r.earliestHarvestDate)
    .map((r) => r.earliestHarvestDate as string)
    .sort((a, b) => b.localeCompare(a));

  const nextHarvestDate = verifiedNextDates[0] || null;
  const hasActiveWaiting = resolvedTimeline.some((r) => r.phiStatus === 'Waiting Period');
  const hasUnverified = resolvedTimeline.some((r) => r.phiStatus === 'Needs Verification');

  const clearFilters = () => {
    setCropFilter('all');
    setFarmFilter('all');
    setPesticideFilter('all');
    if (!lockedBatchId) setBatchFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 shadow-sm border border-outline-variant/30 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-container">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">timeline</span>
            </span>
            <h3 className="font-headline font-bold text-lg text-primary">
              Pesticide Usage Tracker &amp; Timeline / କୀଟନାଶକ ବ୍ୟବହାର ଟ୍ରାକର୍
            </h3>
          </div>
          <p className="font-body text-xs text-on-surface-variant">
            Chronological audit timeline of pesticide applications, dosages, fields, and earliest calculated harvest dates.
          </p>
        </div>

        <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-bold self-start sm:self-auto">
          {filteredSprays.length} Application{filteredSprays.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Warning Banner on Recorded Pesticide Applications */}
      {(recentWarningMessage || filteredSprays.length > 0) && (
        <div
          className={`p-4 rounded-2xl border flex items-start justify-between gap-3 text-xs ${
            hasActiveWaiting || recentWarningMessage
              ? 'bg-tertiary-fixed/50 border-tertiary/40 text-on-tertiary-fixed'
              : hasUnverified
                ? 'bg-surface-container border-outline-variant text-on-surface'
                : 'bg-secondary-fixed/40 border-secondary/30 text-on-secondary-fixed'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[20px] flex-shrink-0 mt-0.5">
              {hasActiveWaiting || recentWarningMessage ? 'warning' : 'policy'}
            </span>
            <div>
              <div className="font-bold">
                {recentWarningMessage
                  ? recentWarningMessage
                  : hasActiveWaiting
                    ? 'Spray Warning: Active Waiting Period in progress — do not harvest before the earliest harvest date.'
                    : hasUnverified
                      ? 'Spray Recorded (PHI Needs Verification): Verified pesticide label PHI data is required before harvest planning.'
                      : 'Pesticide application timeline up to date.'}
              </div>
              <p className="text-[11px] opacity-90 mt-0.5">{PHI_DISCLAIMER}</p>
            </div>
          </div>

          {recentWarningMessage && onDismissWarning && (
            <button
              type="button"
              onClick={onDismissWarning}
              className="text-xs font-bold underline flex-shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Filter Bar (Crop, Farm, Pesticide, Date range) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 bg-surface-container-low/70 p-3.5 rounded-2xl border border-outline-variant/20">
        {!lockedBatchId && (
          <div>
            <label className="block text-[10px] font-bold text-outline uppercase mb-1">Crop Batch</label>
            <select
              value={effectiveBatchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
            >
              <option value="all">All Batches ({batches.length})</option>
              {batches.map((b) => (
                <option key={b.id} value={b.batchId}>
                  {b.batchId}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[10px] font-bold text-outline uppercase mb-1">Crop</label>
          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
          >
            <option value="all">All Crops</option>
            {uniqueCrops.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-outline uppercase mb-1">Farm</label>
          <select
            value={farmFilter}
            onChange={(e) => setFarmFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
          >
            <option value="all">All Farms</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-outline uppercase mb-1">Pesticide</label>
          <select
            value={pesticideFilter}
            onChange={(e) => setPesticideFilter(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
          >
            <option value="all">All Pesticides</option>
            {uniquePesticides.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-outline uppercase mb-1">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
          />
        </div>

        <div className="flex items-end gap-1.5">
          <div className="flex-1">
            <label className="block text-[10px] font-bold text-outline uppercase mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full h-9 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
            />
          </div>
          {(cropFilter !== 'all' ||
            farmFilter !== 'all' ||
            pesticideFilter !== 'all' ||
            (!lockedBatchId && batchFilter !== 'all') ||
            dateFrom ||
            dateTo) && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 px-2.5 rounded-xl bg-surface-container text-primary text-xs font-bold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-surface-container-low">
          <span className="text-[10px] uppercase font-bold text-outline block">Total Applications</span>
          <span className="font-headline font-bold text-lg text-primary">{filteredSprays.length}</span>
        </div>
        <div className="p-3 rounded-xl bg-surface-container-low">
          <span className="text-[10px] uppercase font-bold text-outline block">Crops / Fields</span>
          <span className="font-bold text-on-surface block truncate">
            {Array.from(new Set(filteredSprays.map((s) => s.fieldName))).length} Field(s)
          </span>
        </div>
        <div className="p-3 rounded-xl bg-surface-container-low">
          <span className="text-[10px] uppercase font-bold text-outline block">Last Application Date</span>
          <span className="font-bold text-on-surface block">
            {filteredSprays[0]?.applicationDate || '—'}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-surface-container-low">
          <span className="text-[10px] uppercase font-bold text-outline block">Next Harvest Date (Verified)</span>
          <span className="font-bold text-primary block">
            {nextHarvestDate || (filteredSprays.length > 0 ? 'Needs Verification' : '—')}
          </span>
        </div>
      </div>

      {/* Visual Timeline */}
      {resolvedTimeline.length === 0 ? (
        <div className="p-8 rounded-2xl bg-surface-container-low/50 text-center text-xs text-on-surface-variant">
          No pesticide applications match the selected criteria.
        </div>
      ) : (
        <div className="relative pl-6 space-y-4">
          {/* Vertical Track Line */}
          <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-sage/70" />

          {resolvedTimeline.map((item, idx) => {
            const { spray, phiStatus, earliestHarvestDate, remainingDays } = item;
            const applicationOrdinal = resolvedTimeline.length - idx;
            const dotClass =
              phiStatus === 'Harvest Date Reached'
                ? 'bg-primary ring-primary/20'
                : phiStatus === 'Waiting Period'
                  ? 'bg-harvest ring-harvest/25'
                  : 'bg-outline ring-outline/20';

            const pillClass =
              phiStatus === 'Harvest Date Reached'
                ? 'bg-secondary-fixed text-on-secondary-fixed'
                : phiStatus === 'Waiting Period'
                  ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                  : 'bg-surface-container text-on-surface-variant';

            return (
              <div key={spray.id} className="relative">
                {/* Timeline Dot */}
                <span
                  className={`absolute -left-6 top-4 w-5 h-5 rounded-full ${dotClass} ring-4 flex items-center justify-center text-[10px] font-bold text-white shadow-xs`}
                >
                  {applicationOrdinal}
                </span>

                <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/20 hover:border-primary/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-headline font-bold text-sm text-primary">
                        {spray.productName}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-container text-on-surface">
                        {spray.activeIngredient}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${pillClass}`}>
                        {phiStatus}
                        {phiStatus === 'Waiting Period' ? ` (${remainingDays}d left)` : ''}
                      </span>
                    </div>

                    <div className="text-xs text-on-surface">
                      <strong>Crop:</strong> {spray.cropName} • <strong>Field:</strong> {spray.fieldName} ({spray.farmName})
                      {spray.batchId && (
                        <span className="ml-2 font-mono text-[11px] text-primary font-bold">
                          [{spray.batchId}]
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-on-surface-variant flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        <strong>Date:</strong> {spray.applicationDate}{' '}
                        {spray.sprayDateTime?.includes('T') ? spray.sprayDateTime.split('T')[1].slice(0, 5) : ''}
                      </span>
                      <span>
                        <strong>Dosage:</strong> {spray.dosage} ({spray.quantityAmount} {spray.quantityUnit})
                      </span>
                      <span>
                        <strong>Method:</strong> {spray.applicationMethod}
                      </span>
                    </div>
                  </div>

                  <div className="flex md:flex-col items-start md:items-end justify-between gap-1.5 flex-shrink-0">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase font-bold text-outline block">
                        Earliest Harvest Date
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {earliestHarvestDate || 'Needs Verification'}
                      </span>
                    </div>

                    {onInspectSpray && (
                      <button
                        type="button"
                        onClick={() => onInspectSpray(spray)}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>Details</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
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
