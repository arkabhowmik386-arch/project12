import React, { useEffect, useState } from 'react';
import { openAuthModal } from '../components/AuthModal';
import { store } from '../services/store';
import { CropBatch, ExportConsignment, ResidueTest } from '../types';

interface ExporterPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const ExporterPage: React.FC<ExporterPageProps> = ({ onNavigate }) => {
  const [consignments, setConsignments] = useState<ExportConsignment[]>(store.getConsignments());
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [tests, setTests] = useState<ResidueTest[]>(store.getTests());

  const [selectedId, setSelectedId] = useState<string>(store.getConsignments()[0]?.id || '');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [savingConsignment, setSavingConsignment] = useState(false);
  const [consignmentError, setConsignmentError] = useState<string | null>(null);
  const [consignmentRequiresAuth, setConsignmentRequiresAuth] = useState(false);

  // Create Export Consignment Form State
  const [consignmentNumber, setConsignmentNumber] = useState(
    `EXP-OD-2026-${Math.floor(1000 + Math.random() * 8999)}`
  );
  const [exporterName, setExporterName] = useState(
    'Odisha Organic Spices & Coffee Export Federation (OOSCEF)'
  );
  const [destinationCountry, setDestinationCountry] = useState('Netherlands (European Union)');
  const [destinationPort, setDestinationPort] = useState('Port of Rotterdam (Deepsea Terminal)');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [manualVolumeTons, setManualVolumeTons] = useState<number>(12.4);
  const [shippingLine, setShippingLine] = useState('Maersk Line Cold-Chain Reefer');
  const [vesselName, setVesselName] = useState('MV Rotterdam Horizon');
  const [containerId, setContainerId] = useState('MRSK-EU-98421-0');
  const [reeferTempC, setReeferTempC] = useState<number>(12.4);
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().split('T')[0]);
  const [etaDestination, setEtaDestination] = useState('2026-12-28');

  useEffect(() => {
    return store.subscribe(() => {
      const updated = store.getConsignments();
      setConsignments(updated);
      setBatches(store.getBatches());
      setTests(store.getTests());
      if (!selectedId && updated.length > 0) {
        setSelectedId(updated[0].id);
      }
    });
  }, [selectedId]);

  const activeConsignment = consignments.find((c) => c.id === selectedId) || consignments[0];

  const getShipmentDisplayStatus = (c: ExportConsignment) => {
    const hasBlockedBatch = c.cropBatches.some((bId) => {
      const test = tests.find((t) => t.batchId === bId);
      const batch = batches.find((b) => b.batchId === bId);
      return (
        test?.overallStatus === 'exceeds_limit' ||
        batch?.status === 'PHI_Lockout' ||
        c.status === 'At_Risk'
      );
    });

    if (hasBlockedBatch && c.status !== 'Customs_Cleared' && c.status !== 'In_Transit') {
      return {
        label: 'At Risk',
        cls: 'bg-error-container text-error',
        icon: 'warning',
      };
    }
    if (c.status === 'In_Transit' || c.status === 'Customs_Cleared') {
      return {
        label: c.status === 'Customs_Cleared' ? 'Shipped (Delivered)' : 'Shipped',
        cls: 'bg-primary text-on-primary',
        icon: 'sailing',
      };
    }
    if (c.status === 'Ready_For_Export') {
      return {
        label: 'Ready for Export',
        cls: 'bg-secondary-fixed text-on-secondary-fixed',
        icon: 'verified',
      };
    }
    return {
      label: 'Pending Verification',
      cls: 'bg-tertiary-fixed text-on-tertiary-fixed',
      icon: 'hourglass_top',
    };
  };

  const handleOpenCreateModal = () => {
    const verifiedBatches = batches.filter((b) => store.isBatchVerifiedForExport(b.batchId).verified);
    setConsignmentNumber(`EXP-OD-2026-${Math.floor(1000 + Math.random() * 8999)}`);
    setSelectedBatchIds(verifiedBatches[0] ? [verifiedBatches[0].batchId] : []);
    setManualVolumeTons(verifiedBatches[0]?.quantityTons || 10.0);
    setConsignmentError(null);
    setConsignmentRequiresAuth(false);
    setIsCreateModalOpen(true);
  };

  const toggleBatchInForm = (batchId: string) => {
    setSelectedBatchIds((prev) => {
      const next = prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId];
      const total = next.reduce((acc, bId) => {
        const found = batches.find((b) => b.batchId === bId);
        return acc + (found?.quantityTons || 0);
      }, 0);
      if (total > 0) setManualVolumeTons(Number(total.toFixed(2)));
      return next;
    });
  };

  const handleCreateConsignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsignmentError(null);
    setConsignmentRequiresAuth(false);
    if (selectedBatchIds.length === 0) {
      setConsignmentError('Please select at least one crop batch to attach to this consignment.');
      return;
    }

    const allVerified = selectedBatchIds.every((bId) => store.isBatchVerifiedForExport(bId).verified);
    const hasRisk = selectedBatchIds.some((bId) => {
      const t = tests.find((x) => x.batchId === bId);
      const b = batches.find((x) => x.batchId === bId);
      return t?.overallStatus === 'exceeds_limit' || b?.status === 'PHI_Lockout';
    });

    setSavingConsignment(true);
    const result = await store.createConsignmentAsync({
      consignmentNumber: consignmentNumber.trim().toUpperCase(),
      exporterName,
      destinationCountry,
      destinationPort,
      cropBatches: selectedBatchIds,
      totalVolumeTons: Number(manualVolumeTons) || 1.0,
      shippingLine,
      vesselName,
      containerId,
      reeferTempC: Number(reeferTempC) || 12.4,
      status: hasRisk ? 'At_Risk' : allVerified ? 'Ready_For_Export' : 'Pending_Verification',
      createdDate: new Date().toISOString().split('T')[0],
      departureDate,
      etaDestination,
      billOfLading: `BL-MAEU-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
    });
    setSavingConsignment(false);

    if (!result.ok || !result.data) {
      setConsignmentError(result.error || 'Failed to create consignment manifest.');
      setConsignmentRequiresAuth(Boolean(result.requiresAuth));
      return;
    }

    setSelectedId(result.data.id);
    setStatusError(null);
    setIsCreateModalOpen(false);
  };

  const handleTransitionStatus = async (c: ExportConsignment, nextStatus: ExportConsignment['status']) => {
    setStatusError(null);
    const result = await store.updateConsignmentStatusAsync(c.id, nextStatus);
    if (!result.ok && result.error) {
      setStatusError(result.error);
    }
  };

  const handleDownloadReport = (c: ExportConsignment) => {
    const linkedBatches = batches.filter((b) => c.cropBatches.includes(b.batchId));
    const linkedTests = tests.filter((t) => c.cropBatches.includes(t.batchId));
    const report = {
      documentTitle: 'AgriTrace Odisha Official Export Consignment Report',
      consignment: c,
      linkedBatches,
      laboratoryCertificates: linkedTests,
      generatedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Consignment_Report_${c.consignmentNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getTimelineSteps = (c: ExportConsignment) => {
    const allCompliant =
      c.cropBatches.length > 0 &&
      c.cropBatches.every((bId) => store.isBatchVerifiedForExport(bId).verified);
    const hasLab = c.cropBatches.every((bId) => tests.some((t) => t.batchId === bId));

    const isReadyOrShipped =
      c.status === 'Ready_For_Export' || c.status === 'In_Transit' || c.status === 'Customs_Cleared';
    const isShipped = c.status === 'In_Transit' || c.status === 'Customs_Cleared';
    const isDestination = c.status === 'Customs_Cleared';

    return [
      { label: 'Farm', desc: 'Registered Cadastral Plots', done: true, icon: 'agriculture' },
      { label: 'Residue Testing', desc: hasLab ? 'NABL Samples Logged' : 'Awaiting Lab Test', done: hasLab, icon: 'biotech' },
      { label: 'Compliance Verification', desc: allCompliant ? 'Demo MRL Compliant' : 'Needs Compliant Cert', done: allCompliant, icon: 'verified' },
      { label: 'Packing', desc: `Container ${c.containerId}`, done: isReadyOrShipped, icon: 'inventory_2' },
      { label: 'Shipment', desc: `${c.vesselName} (${c.reeferTempC}°C)`, done: isShipped, icon: 'sailing' },
      { label: 'Destination', desc: c.destinationPort, done: isDestination, icon: 'public' },
    ];
  };

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col gap-6">
        {/* Top Exporter Identity Banner */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-tertiary-container text-on-tertiary flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[30px]">local_shipping</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-[11px] font-bold">
                  APEDA Registered Export Hub
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-primary text-[11px] font-bold">
                  Strict Verification Gate Enabled
                </span>
              </div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-3xl text-on-surface">
                Exporter Consignment &amp; Maritime Compliance Hub
              </h1>
              <p className="font-body text-xs sm:text-sm text-on-surface-variant">
                Assemble export consignments from verified crop batches, inspect lab reports &amp; QR passports, and dispatch container manifests.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary hover:bg-primary-container font-label text-xs font-bold shadow-md transition-all self-start lg:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Create Export Consignment</span>
          </button>
        </div>

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20">
            <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
              Total Consignments
            </span>
            <span className="font-headline font-extrabold text-3xl text-on-surface mt-1 block">
              {consignments.length}
            </span>
            <span className="text-[11px] text-secondary font-semibold">Active shipping manifests</span>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20">
            <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
              Ready / Cleared Volume
            </span>
            <span className="font-headline font-extrabold text-3xl text-primary mt-1 block">
              {consignments.reduce((s, c) => s + c.totalVolumeTons, 0).toFixed(1)} MT
            </span>
            <span className="text-[11px] text-primary font-semibold">Verified GI cargo</span>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20">
            <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
              Eligible Verified Batches
            </span>
            <span className="font-headline font-extrabold text-3xl text-secondary mt-1 block">
              {batches.filter((b) => store.isBatchVerifiedForExport(b.batchId).verified).length}
            </span>
            <span className="text-[11px] text-on-surface-variant">Out of {batches.length} registered batches</span>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20">
            <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
              Blocked / Pending Verify
            </span>
            <span className="font-headline font-extrabold text-3xl text-tertiary mt-1 block">
              {batches.filter((b) => !store.isBatchVerifiedForExport(b.batchId).verified).length}
            </span>
            <span className="text-[11px] text-tertiary font-semibold">Lab test required first</span>
          </div>
        </div>

        {/* Main Split: Left Consignment List (4 cols) + Right Consignment Dossier (8 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left List */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-headline font-bold text-base text-primary">
                Export Consignments ({consignments.length})
              </h2>
              <span className="text-[11px] text-on-surface-variant">Select to inspect</span>
            </div>

            {consignments.map((c) => {
              const badge = getShipmentDisplayStatus(c);
              const isSelected = activeConsignment?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedId(c.id);
                    setStatusError(null);
                  }}
                  className={`p-4 rounded-2xl cursor-pointer transition-all border flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-surface-container-lowest border-primary shadow-md ring-2 ring-primary/15'
                      : 'bg-surface-container-lowest border-outline-variant/30 hover:border-primary/40 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-primary">{c.consignmentNumber}</span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                      <span className="material-symbols-outlined text-[13px]">{badge.icon}</span>
                      <span>{badge.label}</span>
                    </span>
                  </div>
                  <div className="font-headline font-bold text-sm text-on-surface">
                    {c.destinationCountry}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {c.destinationPort} • <strong>{c.totalVolumeTons} MT</strong>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-surface-container text-[11px] text-outline">
                    <span>{c.cropBatches.length} Crop Batch(es)</span>
                    <span>ETD {c.departureDate}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Detailed Inspector */}
          <div className="lg:col-span-8">
            {activeConsignment ? (
              <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-surface-container">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-surface-container text-primary">
                        {activeConsignment.consignmentNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                          getShipmentDisplayStatus(activeConsignment).cls
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {getShipmentDisplayStatus(activeConsignment).icon}
                        </span>
                        <span>{getShipmentDisplayStatus(activeConsignment).label}</span>
                      </span>
                    </div>
                    <h2 className="font-headline font-bold text-xl text-primary mt-1">
                      Destination: {activeConsignment.destinationCountry}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {activeConsignment.exporterName} • Port: {activeConsignment.destinationPort}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadReport(activeConsignment)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-sm transition-all flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                    <span>Download Consignment Report</span>
                  </button>
                </div>

                {/* Blocking Validation Error Alert (when attempting to verify unverified batch) */}
                {statusError && (
                  <div className="p-4 rounded-2xl bg-error-container text-error text-xs font-semibold flex items-start gap-3 border border-error/30">
                    <span className="material-symbols-outlined text-[20px] flex-shrink-0">gpp_bad</span>
                    <div>
                      <div className="font-bold">Verification Gate Blocked Shipment Update</div>
                      <p className="mt-0.5">{statusError}</p>
                    </div>
                  </div>
                )}

                {/* 6-Stage Shipment Timeline */}
                <div>
                  <h3 className="font-headline font-bold text-sm text-primary mb-3 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">timeline</span>
                    <span>6-Stage Shipment &amp; Compliance Pipeline</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {getTimelineSteps(activeConsignment).map((step, idx) => (
                      <div
                        key={step.label}
                        className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 ${
                          step.done
                            ? 'bg-secondary-fixed/50 border-secondary/40 text-on-secondary-fixed'
                            : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                              step.done ? 'bg-primary text-on-primary' : 'bg-surface-container-highest text-outline'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="material-symbols-outlined text-[17px]">
                            {step.done ? 'check_circle' : step.icon}
                          </span>
                        </div>
                        <div>
                          <div className="font-headline font-bold text-xs">{step.label}</div>
                          <div className="text-[10px] leading-tight opacity-85 mt-0.5">{step.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Maritime & Logistics Specs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-surface-container-low">
                    <span className="text-[10px] text-outline block">Total Volume</span>
                    <span className="font-bold text-primary text-sm">{activeConsignment.totalVolumeTons} MT</span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low">
                    <span className="text-[10px] text-outline block">Vessel &amp; Line</span>
                    <span className="font-bold text-on-surface block truncate">{activeConsignment.vesselName}</span>
                    <span className="text-[10px] text-on-surface-variant">{activeConsignment.shippingLine}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low">
                    <span className="text-[10px] text-outline block">Container &amp; Reefer</span>
                    <span className="font-mono font-bold text-on-surface block">{activeConsignment.containerId}</span>
                    <span className="text-[10px] text-secondary font-semibold">Temp: {activeConsignment.reeferTempC}°C</span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low">
                    <span className="text-[10px] text-outline block">Phyto Cert &amp; B/L</span>
                    <span className="font-mono font-bold text-primary block truncate">
                      {activeConsignment.phytosanitaryCertId}
                    </span>
                    <span className="text-[10px] font-mono text-on-surface-variant">{activeConsignment.billOfLading}</span>
                  </div>
                </div>

                {/* Linked Crop Batches & Verification Inspector */}
                <div className="space-y-3">
                  <h3 className="font-headline font-bold text-sm text-primary">
                    Linked Crop Batches &amp; Laboratory Compliance
                  </h3>
                  <div className="space-y-2.5">
                    {activeConsignment.cropBatches.map((bId) => {
                      const batch = batches.find((b) => b.batchId === bId);
                      const test = tests.find((t) => t.batchId === bId || (batch && t.id === batch.testReportId));
                      const check = store.isBatchVerifiedForExport(bId);

                      return (
                        <div
                          key={bId}
                          className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-primary">{bId}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  check.verified
                                    ? 'bg-secondary-fixed text-on-secondary-fixed'
                                    : 'bg-error-container text-error'
                                }`}
                              >
                                {check.verified ? 'Verified Compliant' : `Not Verified: ${check.reason}`}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-on-surface">
                              {batch ? `${batch.cropName} (${batch.quantityTons} MT • ${batch.farmerName})` : 'Batch details'}
                            </div>
                            <div className="text-[11px] text-on-surface-variant">
                              {test
                                ? `Lab Report: ${test.sampleId} (${test.overallStatus.toUpperCase()}) • ${test.laboratory}`
                                : 'No linked NABL residue test found yet.'}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('passport', bId)}
                              className="px-3 py-1.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[15px]">qr_code_2</span>
                              <span>Crop Passport</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate('lab')}
                              className="px-3 py-1.5 rounded-xl bg-surface-container-lowest text-on-surface hover:bg-surface-container text-xs font-bold flex items-center gap-1 border border-outline-variant/30"
                            >
                              <span className="material-symbols-outlined text-[15px]">biotech</span>
                              <span>Lab Report</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Shipment Progress Controls */}
                <div className="pt-4 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-bold text-on-surface-variant">
                    Update Consignment Readiness / Shipment Stage:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(activeConsignment, 'Pending_Verification')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        activeConsignment.status === 'Pending_Verification'
                          ? 'bg-tertiary text-on-tertiary'
                          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Pending Verification
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(activeConsignment, 'Ready_For_Export')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        activeConsignment.status === 'Ready_For_Export'
                          ? 'bg-secondary text-on-secondary'
                          : 'bg-surface-container text-primary hover:bg-surface-container-high'
                      }`}
                    >
                      Mark Ready for Export
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(activeConsignment, 'In_Transit')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        activeConsignment.status === 'In_Transit'
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-primary hover:bg-surface-container-high'
                      }`}
                    >
                      Dispatch (Shipped)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransitionStatus(activeConsignment, 'Customs_Cleared')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        activeConsignment.status === 'Customs_Cleared'
                          ? 'bg-primary-container text-on-primary'
                          : 'bg-surface-container text-primary hover:bg-surface-container-high'
                      }`}
                    >
                      Delivered / Cleared
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-3xl p-12 text-center text-xs text-on-surface-variant border border-outline-variant/30">
                No export consignments registered yet. Click &ldquo;Create Export Consignment&rdquo; above.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Export Consignment Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-outline-variant/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-primary">
                    Create New Export Consignment
                  </h3>
                  <span className="text-[11px] text-on-surface-variant">
                    Select compliant crop batches, destination country, and container dispatch details
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateConsignment} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Consignment Number
                  </label>
                  <input
                    type="text"
                    value={consignmentNumber}
                    onChange={(e) => setConsignmentNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30 uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Exporter Federation / Organization
                  </label>
                  <input
                    type="text"
                    value={exporterName}
                    onChange={(e) => setExporterName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Destination Country
                  </label>
                  <input
                    type="text"
                    value={destinationCountry}
                    onChange={(e) => setDestinationCountry(e.target.value)}
                    placeholder="e.g. Germany (EU)"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Destination Port
                  </label>
                  <input
                    type="text"
                    value={destinationPort}
                    onChange={(e) => setDestinationPort(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Total Quantity (MT)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={manualVolumeTons}
                    onChange={(e) => setManualVolumeTons(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Shipping Line
                  </label>
                  <input
                    type="text"
                    value={shippingLine}
                    onChange={(e) => setShippingLine(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Container ID
                  </label>
                  <input
                    type="text"
                    value={containerId}
                    onChange={(e) => setContainerId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Departure Date (ETD)
                  </label>
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  />
                </div>
              </div>

              {/* Select Crop Batches with Compliance Gating Indicator */}
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                  Select Crop Batches (Batches without passing lab test will keep consignment in Pending Verification / At Risk)
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto p-2.5 rounded-2xl bg-surface-container-low">
                  {batches.map((b) => {
                    const check = store.isBatchVerifiedForExport(b.batchId);
                    return (
                      <label
                        key={b.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-lowest cursor-pointer text-xs border border-outline-variant/20 hover:border-primary/40"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={selectedBatchIds.includes(b.batchId)}
                            onChange={() => toggleBatchInForm(b.batchId)}
                          />
                          <div>
                            <span className="font-mono font-bold text-primary">{b.batchId}</span>
                            <span className="ml-2 font-semibold text-on-surface">{b.cropName.split('(')[0]}</span>
                            <span className="block text-[10px] text-on-surface-variant">
                              {b.quantityTons} MT • {b.farmerName} ({b.district})
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            check.verified
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : 'bg-tertiary-fixed text-on-tertiary-fixed'
                          }`}
                        >
                          {check.verified ? 'Lab Verified' : 'Unverified'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {consignmentError && (
                <div className="p-3 rounded-xl bg-error-container text-error text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{consignmentError}</span>
                  {consignmentRequiresAuth && (
                    <button
                      type="button"
                      onClick={() => openAuthModal()}
                      className="px-3 py-1 rounded-lg bg-primary text-on-primary text-[11px] font-bold self-start sm:self-auto"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-container">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingConsignment}
                  className="px-6 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 text-xs font-bold shadow-md"
                >
                  {savingConsignment ? 'Saving Manifest...' : 'Create Consignment Manifest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};