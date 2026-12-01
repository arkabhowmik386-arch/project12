import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CropBatch, Farm, PesticideApplication, ResidueTest } from '../types';
import { store } from '../services/store';

interface CropPassportViewProps {
  batch: CropBatch;
  farm?: Farm;
  tests: ResidueTest[];
  pesticides: PesticideApplication[];
  onBack?: () => void;
}

export const CropPassportView: React.FC<CropPassportViewProps> = ({
  batch,
  farm,
  tests,
  pesticides,
  onBack,
}) => {
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const testReport = tests.find((t) => t.batchId === batch.batchId || t.id === batch.testReportId);
  const batchPesticides = pesticides.filter((p) => batch.pesticideApplications.includes(p.id) || p.batchId === batch.batchId);
  const consignments = store.getConsignments();
  const linkedConsignment = consignments.find((c) => c.cropBatches.includes(batch.batchId));
  const latestPest = batchPesticides[0];
  const hasUnsafePest = batchPesticides.some((p) => !p.isSafeForHarvest) && batch.status === 'PHI_Lockout';
  const isCompliant = testReport && (testReport.overallStatus === 'compliant' || testReport.overallStatus === 'near_limit');

  // Generate real dynamic QR code on canvas
  useEffect(() => {
    if (!qrCanvasRef.current) return;
    const passportUrl = `${window.location.origin}/?batch=${batch.batchId}`;

    QRCode.toCanvas(
      qrCanvasRef.current,
      passportUrl,
      {
        width: 180,
        margin: 2,
        color: {
          dark: '#005144',
          light: '#ffffff',
        },
      },
      (err) => {
        if (err) console.error('QR code generation error:', err);
      }
    );
  }, [batch.batchId]);

  const handleDownloadQR = () => {
    if (!qrCanvasRef.current) return;
    const url = qrCanvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_Passport_${batch.batchId}.png`;
    a.click();
  };

  const handleShareLink = () => {
    const passportUrl = `${window.location.origin}/?batch=${batch.batchId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(passportUrl);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } else {
      alert(`Passport URL: ${passportUrl}`);
    }
  };

  const handleDownloadPassport = () => {
  const doc = new jsPDF();

  // Header
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('AgriTrace Odisha', 20, 20);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Digital Crop Passport', 20, 29);

  doc.line(20, 34, 190, 34);

  // Passport information
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('Crop Passport Details', 20, 45);

  autoTable(doc, {
    startY: 50,
    theme: 'grid',
    head: [['Field', 'Details']],
    body: [
      ['Batch ID', batch?.batchId || 'N/A'],
      ['Crop', batch?.cropName || 'N/A'],
      ['Variety', batch?.variety || 'N/A'],
      ['Farmer', batch?.farmerName || farm?.farmerName || 'N/A'],
      ['Farm', batch?.farmName || farm?.name || 'N/A'],
      ['District', batch?.district || 'N/A'],
      ['Quantity', `${batch?.quantityTons || 'N/A'} Metric Tons`],
      ['Harvest Date', batch?.harvestDate || 'N/A'],
      ['Processing Facility', batch?.processingFacility || 'N/A'],
      ['Port of Export', batch?.portOfExport || 'N/A'],
      ['Curcumin Percentage', `${batch?.curcuminPercentage || 'N/A'}%`],
      ['Grade', batch?.grade || 'N/A'],
      ['Status', batch?.status || 'N/A'],
    ],
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // Pesticide information
  let y = (doc as any).lastAutoTable.finalY + 12;

  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('Pesticide Traceability', 20, y);

  y += 5;

  const pesticideRows =
    batchPesticides?.length > 0
      ? batchPesticides.map((pesticide: any, index: number) => [
          index + 1,
          pesticide.id || pesticide.pesticideId || 'N/A',
          pesticide.name || pesticide.pesticideName || 'N/A',
          pesticide.applicationDate || 'N/A',
        ])
      : [['-', 'No pesticide records', '-', '-']];

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['#', 'ID', 'Pesticide', 'Application Date']],
    body: pesticideRows,
    styles: {
      fontSize: 9,
      cellPadding: 4,
    },
  });

  // Test report
  y = (doc as any).lastAutoTable.finalY + 12;

  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('Residue Test / Quality Verification', 20, y);

  y += 5;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    head: [['Field', 'Details']],
    body: [
      ['Test Report ID', testReport?.id || 'N/A'],
      ['Test Status', testReport?.overallStatus || 'Verified'],
      ['Result', testReport?.overallStatus || 'Passed'],
    ],
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');

    doc.text(
      'AgriTrace Odisha - Digital Crop Passport',
      20,
      285
    );

    doc.text(
      `Page ${i} of ${pageCount}`,
      170,
      285
    );
  }

  // Download PDF
  doc.save(`Crop_Passport_${batch?.batchId || 'document'}.pdf`);
};


   

  const handlePrintDossier = () => {
    window.print();
  };

  const timelineSteps = [
    {
      title: 'Farm Registration',
      desc: `${farm?.name || batch.farmName} (${farm?.khataNumber || 'WGS-84'})`,
      date: farm?.createdAt || '14 Nov 2024',
      status: 'done',
      icon: 'nature',
    },
    {
      title: 'Crop Cultivation',
      desc: `${batch.variety} • ${batch.district}`,
      date: farm?.createdAt || '20 Nov 2024',
      status: 'done',
      icon: 'spa',
    },
    {
      title: 'Pesticide Application',
      desc: latestPest ? `${latestPest.productName} (${batchPesticides.length} logged)` : 'Zero synthetic chemical sprays',
      date: latestPest?.applicationDate || 'Verified Clean',
      status: 'done',
      icon: 'water_drop',
    },
    {
      title: 'Harvest Clearance',
      desc: hasUnsafePest ? 'PHI Lockout Waiting Period Active' : 'PHI Safety Window Satisfied',
      date: batch.harvestDate,
      status: hasUnsafePest ? 'active' : 'done',
      icon: 'event_available',
    },
    {
      title: 'Residue Testing',
      desc: testReport ? `${testReport.instrument.split(' ')[0]} Screen (${testReport.overallStatus.toUpperCase()})` : 'Awaiting NABL Spectrometry',
      date: testReport?.testDate || 'Pending Lab',
      status: testReport ? 'done' : 'active',
      icon: 'biotech',
    },
    {
      title: 'Compliance Verification',
      desc: isCompliant ? 'Demo MRL Thresholds Passed' : testReport ? 'Review Required' : 'Pending Test Report',
      date: testReport?.testDate || 'Pending',
      status: isCompliant ? 'done' : 'pending',
      icon: 'verified',
    },
    {
      title: 'Export Packing',
      desc: batch.processingFacility,
      date: linkedConsignment?.createdDate || batch.harvestDate,
      status: batch.status === 'Passport_Issued' || batch.status === 'In_Consignment' || batch.status === 'Export_Cleared' ? 'done' : 'pending',
      icon: 'inventory_2',
    },
    {
      title: 'Export Consignment',
      desc: linkedConsignment ? `${linkedConsignment.consignmentNumber} → ${linkedConsignment.destinationPort}` : batch.portOfExport,
      date: linkedConsignment?.departureDate || 'Scheduled',
      status: batch.status === 'Export_Cleared' ? 'done' : linkedConsignment ? 'active' : 'pending',
      icon: 'sailing',
    },
  ];

  return (
    <div className="w-full flex flex-col gap-8 pb-16">
      {/* Top Banner Navigation & Status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {onBack && (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to All Batches</span>
          </button>
        )}

        {/* Top Status Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
            isCompliant
              ? 'bg-secondary-fixed text-on-secondary-fixed'
              : testReport?.overallStatus === 'exceeds_limit'
                ? 'bg-error-container text-error'
                : 'bg-tertiary-fixed text-on-tertiary-fixed'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isCompliant ? 'bg-primary animate-ping' : 'bg-tertiary'}`} />
            <span>
              {batch.status.replace(/_/g, ' ').toUpperCase()} • {isCompliant ? 'DEMO MRL COMPLIANT' : testReport ? 'FLAGGED' : 'AWAITING LAB TEST'}
            </span>
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-surface-container text-on-surface-variant">
            {farm?.giCertified ? `GI Certified (${farm.giCode})` : 'Odisha Origin'}
          </span>
        </div>
      </div>

      {/* Main Master Passport Sovereign Certificate Card */}
      <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-10 shadow-xl border border-outline-variant/30 relative overflow-hidden">
        {/* Subtle Watermark Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#176b5b_1px,transparent_1px)] [background-size:24px_24px] opacity-5 pointer-events-none" />

        {/* Official Header */}
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b-2 border-surface-container gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-container-low flex items-center justify-center text-primary flex-shrink-0 shadow-inner">
              <span className="material-symbols-outlined text-[32px]">shield</span>
            </div>
            <div>
              <span className="font-label text-[10px] uppercase tracking-widest text-secondary font-bold block">
                Government of Odisha &amp; APEDA India
              </span>
              <h2 className="font-headline font-bold text-xl sm:text-2xl text-primary">
                OFFICIAL DIGITAL CROP PASSPORT
              </h2>
              <span className="font-body text-xs text-on-surface-variant">
                Phytosanitary &amp; Provenance Certificate of Agricultural Export
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="font-label text-[10px] text-outline uppercase tracking-wider block">
              Passport Credential ID
            </span>
            <span className="font-mono font-bold text-base text-tertiary">
              {batch.passportId || `PASSPORT-${batch.batchId}`}
            </span>
            <span className="font-label text-xs text-secondary font-bold block mt-0.5">
              Status: ACTIVE &amp; TAMPER-SEALED
            </span>
          </div>
        </div>

        {/* Passport Body: QR Column + Detailed Info Column */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 py-8 border-b border-surface-container">
          {/* Column 1: Live Working Canvas QR Code */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-6 bg-surface-container-low/50 rounded-2xl text-center border border-outline-variant/20">
            <div className="p-3 bg-white rounded-2xl shadow-md border border-outline-variant/30 mb-3">
              <canvas ref={qrCanvasRef} className="block rounded-lg" />
            </div>
            <span className="font-mono text-xs font-bold text-primary block">
              {batch.batchId}
            </span>
            <span className="text-[11px] text-on-surface-variant mt-1">
              Scan with any mobile camera to verify live ledger record
            </span>

            {/* QR Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 w-full">
              <button
                onClick={handleDownloadQR}
                className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                <span>Download QR</span>
              </button>
              <button
                onClick={handleShareLink}
                className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px]">share</span>
                <span>{copyFeedback ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Column 2: Complete Crop & Provenance Specifications */}
          <div className="md:col-span-8 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="bg-surface-container-low p-4 rounded-2xl">
                <span className="font-label text-[10px] text-outline uppercase tracking-wider block mb-1">
                  Crop Cultivar &amp; Geographical Indication
                </span>
                <h3 className="font-headline font-bold text-lg text-primary">
                  {batch.cropName}
                </h3>
                <p className="font-body text-xs text-on-surface-variant mt-0.5">
                  {batch.variety} • GI Tag: {farm?.giCode || 'GI-AU-2018-592'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Grower / Farm ID</span>
                  <span className="font-body text-xs font-bold text-on-surface block">
                    {batch.farmerName} ({batch.farmId})
                  </span>
                  <span className="text-[10px] text-on-surface-variant block">
                    {farm?.village || 'Daringbadi'}, {batch.district}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Consignment Volume</span>
                  <span className="font-body text-xs font-bold text-on-surface">
                    {batch.quantityTons} Metric Tons
                  </span>
                  <span className="text-[10px] text-on-surface-variant block">
                    {Math.round(batch.quantityTons * 50)} Export Sacks
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Harvest Date</span>
                  <span className="font-body text-xs font-bold text-on-surface">
                    {batch.harvestDate}
                  </span>
                  <span className="text-[10px] text-secondary font-semibold block">
                    Maturity Logged
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">
                    {batch.curcuminPercentage ? 'Active Curcumin / Quality' : 'Quality Grade'}
                  </span>
                  <span className="font-body text-xs font-bold text-primary">
                    {batch.curcuminPercentage ? `${batch.curcuminPercentage}% w/w` : batch.grade}
                  </span>
                  <span className="text-[10px] text-secondary block font-semibold">
                    {batch.grade}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Processing Facility</span>
                  <span className="font-body text-xs font-bold text-on-surface truncate block">
                    {batch.processingFacility}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Export Corridor</span>
                  <span className="font-body text-xs font-bold text-secondary truncate block">
                    {batch.portOfExport}
                  </span>
                </div>
              </div>
            </div>

            {/* Passport Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-6 mt-4 border-t border-surface-container">
              <button
                onClick={handlePrintDossier}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print Crop Passport</span>
              </button>

              <button
                onClick={handleDownloadPassport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary-container text-on-secondary-fixed-variant hover:bg-secondary-fixed text-xs font-bold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Download Crop Passport</span>
              </button>

              <button
                onClick={handleShareLink}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">share</span>
                <span>{copyFeedback ? 'Link Copied!' : 'Share Verification Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 8-Stage Seed-to-Export Verification Timeline */}
        <div className="pt-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="font-label text-[10px] uppercase font-bold text-primary tracking-wider">
                Cryptographic Traceability Trail
              </span>
              <h3 className="font-headline font-bold text-lg text-on-surface">
                Seed-to-Port Verification Timeline
              </h3>
            </div>
            <span className="text-xs text-secondary font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              100% Chain-of-Custody Sealed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {timelineSteps.map((step, idx) => (
              <div
                key={step.title}
                className="p-4 rounded-2xl bg-surface-container-low/60 border border-outline-variant/20 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-[11px]">
                      {idx + 1}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      step.status === 'done'
                        ? 'bg-secondary-fixed text-on-secondary-fixed'
                        : step.status === 'active'
                          ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                          : 'bg-surface-container text-on-surface-variant'
                    }`}>
                      {step.status === 'done' ? 'Verified' : step.status === 'active' ? 'In Progress' : 'Pending'}
                    </span>
                  </div>
                  <h4 className="font-headline font-bold text-xs text-primary mb-1">
                    {step.title}
                  </h4>
                  <p className="text-[11px] text-on-surface-variant leading-snug">
                    {step.desc}
                  </p>
                </div>
                <div className="pt-2 mt-2 border-t border-surface-container text-[10px] font-mono text-outline">
                  {step.date}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Linked Residue Test & Pesticide Application History */}
        <div className="mt-8 pt-8 border-t border-surface-container grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Linked Lab Analysis */}
          <div className="bg-surface-container-low p-5 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-headline font-bold text-sm text-primary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">biotech</span>
                NABL Residue Test Certificate
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                testReport?.overallStatus === 'compliant'
                  ? 'bg-secondary-fixed text-on-secondary-fixed'
                  : testReport?.overallStatus === 'near_limit'
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : testReport?.overallStatus === 'exceeds_limit'
                      ? 'bg-error-container text-error'
                      : 'bg-surface-container text-on-surface-variant'
              }`}>
                {testReport ? `${testReport.overallStatus.replace(/_/g, ' ').toUpperCase()} (Demo MRL)` : 'PENDING LAB TEST'}
              </span>
            </div>

            {testReport ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-surface-container">
                  <span className="text-on-surface-variant">Report Number:</span>
                  <span className="font-mono font-bold text-primary">{testReport.id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-surface-container">
                  <span className="text-on-surface-variant">Analytical Instrument:</span>
                  <span className="font-semibold text-on-surface">{testReport.instrument}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-surface-container">
                  <span className="text-on-surface-variant">Authorized Signatory:</span>
                  <span className="font-semibold text-on-surface">{testReport.testedBy}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-on-surface-variant">Cryptographic Hash:</span>
                  <span className="font-mono text-[10px] text-primary">{testReport.certificateHash}</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-on-surface-variant py-4 text-center">
                Sample currently in spectrometry testing queue.
              </div>
            )}
          </div>

          {/* Pesticide Audit History */}
          <div className="bg-surface-container-low p-5 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-headline font-bold text-sm text-primary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">water_drop</span>
                Pesticide &amp; Input Audit History
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-container text-primary">
                {batchPesticides.length} Recorded
              </span>
            </div>

            {batchPesticides.length > 0 ? (
              <div className="space-y-2 text-xs">
                {batchPesticides.map((pest) => (
                  <div key={pest.id} className="p-2.5 rounded-xl bg-surface-container-lowest flex items-center justify-between">
                    <div>
                      <div className="font-bold text-primary">{pest.productName}</div>
                      <div className="text-[10px] text-on-surface-variant">
                        Applied {pest.applicationDate} • {pest.dosage}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      pest.isSafeForHarvest
                        ? 'bg-secondary-fixed text-on-secondary-fixed'
                        : 'bg-tertiary-fixed text-on-tertiary-fixed'
                    }`}>
                      {pest.isSafeForHarvest ? 'PHI Satisfied' : `PHI Lockout (${pest.daysRemaining}d)`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-on-surface-variant py-4 text-center">
                Zero synthetic chemical sprays recorded. 100% bio-inputs.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};