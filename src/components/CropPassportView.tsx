import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { calculateBatchPhiSummary, calculatePhiStatus, PHI_DISCLAIMER } from '../services/phi';
import {
  CropBatch,
  Farm,
  PesticideApplication,
  PublicCropPassport,
  ResidueTest,
  VerifiedPesticideLabel,
} from '../types';
import { store } from '../services/store';
import { PesticideUsageTracker } from './PesticideUsageTracker';
import { PhiTrackerCard } from './PhiTrackerCard';

interface CropPassportViewProps {
  batch?: CropBatch;
  farm?: Farm;
  tests?: ResidueTest[];
  pesticides?: PesticideApplication[];
  publicPassport?: PublicCropPassport;
  isPublicScan?: boolean;
  verificationSource?: 'supabase' | 'preview';
  onBack?: () => void;
}

export const CropPassportView: React.FC<CropPassportViewProps> = ({
  batch,
  farm,
  tests = [],
  pesticides = [],
  publicPassport,
  isPublicScan = false,
  verificationSource,
  onBack,
}) => {
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [qrPrintError, setQrPrintError] = useState<string | null>(null);
  const [verifiedLabels, setVerifiedLabels] = useState<VerifiedPesticideLabel[]>(store.getPesticideLabels());

  useEffect(() => {
    return store.subscribe(() => {
      setVerifiedLabels(store.getPesticideLabels());
    });
  }, []);

  const passportData: PublicCropPassport | null = useMemo(() => {
    if (publicPassport) return publicPassport;
    if (!batch) return null;

    const consignments = store.getConsignments();
    const linkedConsignment = consignments.find((c) => c.cropBatches.includes(batch.batchId));
    const testReport = tests.find((t) => t.batchId === batch.batchId || t.id === batch.testReportId);
    const batchSprays = pesticides.filter(
      (p) => batch.pesticideApplications.includes(p.id) || p.batchId === batch.batchId
    );

    const base = store.buildPublicPassportFromBatch(batch);

    return {
      ...base,
      farmOrigin: farm
        ? {
            farmCode: farm.id,
            farmName: farm.name,
            village: farm.village,
            district: farm.district,
            areaHa: farm.areaHa,
            giCertified: farm.giCertified,
            giCode: farm.giCode,
          }
        : base.farmOrigin,
      pesticideHistory:
        batchSprays.length > 0
          ? batchSprays.map((s) => {
              const calc = calculatePhiStatus(s.sprayDateTime || s.applicationDate, s.phiDays);
              return {
                pesticideName: s.productName,
                activeIngredient: s.activeIngredient,
                dosage: s.dosage,
                applicationMethod: s.applicationMethod,
                fieldName: s.fieldName,
                sprayAt: s.sprayDateTime || s.applicationDate,
                phiDays: calc.phiDays ?? s.phiDays,
                earliestHarvestDate: calc.earliestHarvestDate || s.earliestHarvestDate,
                phiStatus: calc.phiVerified ? calc.phiStatus : s.phiStatus,
              };
            })
          : base.pesticideHistory,
      labReport: testReport
        ? {
            sampleId: testReport.sampleId,
            laboratoryName: testReport.laboratory,
            instrument: testReport.instrument,
            targetCountry: testReport.targetMarket,
            testDate: testReport.testDate,
            overallStatus: testReport.overallStatus,
            analytes: testReport.analytes,
            curcuminPercentage: testReport.curcuminPercentage,
            certificateHash: testReport.certificateHash,
          }
        : base.labReport,
      consignment: linkedConsignment
        ? {
            consignmentNumber: linkedConsignment.consignmentNumber,
            exporterName: linkedConsignment.exporterName,
            destinationCountry: linkedConsignment.destinationCountry,
            destinationPort: linkedConsignment.destinationPort,
            status: linkedConsignment.status,
            departureDate: linkedConsignment.departureDate || null,
            phytosanitaryCertId: linkedConsignment.phytosanitaryCertId,
          }
        : base.consignment,
    };
  }, [publicPassport, batch, farm, tests, pesticides]);

  // Build privacy-safe synthetic batch / farm / spray records for PhiTrackerCard and PesticideUsageTracker
  const sanitizedRecords = useMemo(() => {
    if (!passportData) return null;

    const safeFarm: Farm = {
      id: passportData.farmOrigin.farmCode || 'ORIGIN-FARM',
      name: passportData.farmOrigin.farmName,
      farmerName: 'Privacy-Protected Producer',
      farmerPhone: '',
      village: passportData.farmOrigin.village,
      district: passportData.farmOrigin.district,
      khataNumber: '',
      areaHa: passportData.farmOrigin.areaHa,
      primaryCrop: passportData.cropName,
      giCertified: passportData.farmOrigin.giCertified,
      giCode: passportData.farmOrigin.giCode || '',
      krushakOdishaId: '',
      boundary: { type: 'Polygon', coordinates: [] },
      centroid: [20.1, 84.1],
      bufferIntegrity: 'Verified Origin Cluster',
      createdAt: passportData.plantingDate || passportData.harvestDate,
    };

    const safeSprays: PesticideApplication[] = passportData.pesticideHistory.map((p, index) => {
      const calc = calculatePhiStatus(p.sprayAt, p.phiDays);
      return {
        id: `PUB-SPRAY-${index + 1}`,
        farmerId: 'REDACTED',
        farmId: safeFarm.id,
        farmName: safeFarm.name,
        fieldName: p.fieldName,
        cropName: passportData.cropName,
        batchId: passportData.batchId,
        productName: p.pesticideName,
        activeIngredient: p.activeIngredient,
        targetPest: '',
        applicationDate: p.sprayAt.split('T')[0] || p.sprayAt,
        sprayDateTime: p.sprayAt,
        quantityAmount: 1,
        quantityUnit: 'Label Dose',
        volumeLiters: 1,
        dosage: p.dosage,
        applicationMethod: p.applicationMethod,
        phiDays: p.phiDays,
        earliestHarvestDate: p.earliestHarvestDate || calc.earliestHarvestDate,
        phiStatus: p.phiDays !== null ? calc.phiStatus : p.phiStatus,
        phiVerified: p.phiDays !== null,
        expectedHarvestDate: passportData.harvestDate,
        isSafeForHarvest: (p.phiDays !== null ? calc.phiStatus : p.phiStatus) === 'Harvest Date Reached',
        daysRemaining: calc.remainingDays,
        appliedBy: 'Verified Farm Operator',
        revisionNumber: 1,
        verificationStatus:
          (p.phiDays !== null ? calc.phiStatus : p.phiStatus) === 'Harvest Date Reached'
            ? 'verified_clean'
            : (p.phiDays !== null ? calc.phiStatus : p.phiStatus) === 'Waiting Period'
              ? 'phi_lockout'
              : 'warning',
      };
    });

    const safeBatch: CropBatch = {
      id: passportData.batchId,
      publicPassportId: passportData.publicPassportId,
      batchId: passportData.batchId,
      cropName: passportData.cropName,
      variety: passportData.variety,
      farmId: safeFarm.id,
      farmName: safeFarm.name,
      farmerName: 'Privacy-Protected Producer',
      district: passportData.farmOrigin.district,
      quantityTons: passportData.quantityTons,
      plantingDate: passportData.plantingDate || undefined,
      harvestDate: passportData.harvestDate,
      processingFacility: passportData.processingFacility,
      portOfExport: passportData.portOfExport,
      curcuminPercentage: passportData.curcuminPercentage,
      grade: passportData.grade,
      status: passportData.status,
      pesticideApplications: safeSprays.map((s) => s.id),
      passportId: passportData.publicPassportId,
      tokenHash: passportData.tokenHash,
    };

    return { safeFarm, safeSprays, safeBatch };
  }, [passportData]);

  const publicIdentifier = passportData?.publicPassportId || passportData?.batchId || '';
  const passportUrl = publicIdentifier
    ? `${window.location.origin}/?passport=${encodeURIComponent(publicIdentifier)}`
    : window.location.origin;

  // Generate dynamic scannable QR code on canvas using the secure public identifier
  useEffect(() => {
    if (!qrCanvasRef.current || !passportUrl) return;

    QRCode.toCanvas(
      qrCanvasRef.current,
      passportUrl,
      {
        width: 192,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#005144',
          light: '#ffffff',
        },
      },
      (err) => {
        if (err) console.error('QR code generation error:', err);
      }
    );
  }, [passportUrl]);

  if (!passportData || !sanitizedRecords) {
    return null;
  }

  const { safeFarm, safeSprays, safeBatch } = sanitizedRecords;
  const phiSummary = calculateBatchPhiSummary(safeBatch, safeSprays, verifiedLabels);
  const labReport = passportData.labReport;
  const consignment = passportData.consignment;
  const isCompliant =
    labReport && (labReport.overallStatus === 'compliant' || labReport.overallStatus === 'near_limit');

  const complianceLabel = labReport
    ? labReport.overallStatus === 'compliant'
      ? 'MRL COMPLIANT (PASSED)'
      : labReport.overallStatus === 'near_limit'
        ? 'NEAR MRL LIMIT (MONITOR)'
        : labReport.overallStatus === 'exceeds_limit'
          ? 'EXCEEDS MRL LIMIT (HOLD)'
          : 'LAB TEST PENDING'
    : 'AWAITING LAB VERIFICATION';

  const handleDownloadQR = () => {
    if (!qrCanvasRef.current) return;
    const url = qrCanvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_Passport_${passportData.batchId}.png`;
    a.click();
  };

  const handlePrintQrLabel = () => {
    setQrPrintError(null);
    if (!qrCanvasRef.current) return;
    const qrDataUrl = qrCanvasRef.current.toDataURL('image/png');
    const printWindow = window.open('', '_blank', 'width=480,height=640');

    if (!printWindow) {
      setQrPrintError('Popup blocked by browser. Using full page print instead.');
      window.print();
      return;
    }

    const doc = printWindow.document;
    doc.title = `QR Label - ${passportData.batchId}`;

    const style = doc.createElement('style');
    style.textContent = `
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 24px; color: #101e1a; background: #fff; }
      .card { max-width: 360px; margin: 0 auto; border: 2px solid #005144; border-radius: 16px; padding: 20px; text-align: center; }
      .eyebrow { font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #176B5B; margin-bottom: 6px; }
      .title { font-size: 16px; font-weight: 800; color: #005144; margin: 0 0 8px; }
      .qr { width: 220px; height: 220px; margin: 12px auto; display: block; border: 1px solid #d7e3dd; border-radius: 10px; padding: 6px; }
      .meta { font-size: 12px; margin: 4px 0; }
      .mono { font-family: ui-monospace, monospace; font-weight: 700; color: #005144; font-size: 12px; word-break: break-all; }
      .hint { font-size: 10px; color: #4b5e57; margin-top: 12px; }
    `;
    doc.head.appendChild(style);

    const card = doc.createElement('div');
    card.className = 'card';

    const eyebrow = doc.createElement('div');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'AgriTrace Odisha • Verified Crop Passport';
    card.appendChild(eyebrow);

    const h1 = doc.createElement('h1');
    h1.className = 'title';
    h1.textContent = passportData.cropName;
    card.appendChild(h1);

    const origin = doc.createElement('div');
    origin.className = 'meta';
    origin.textContent = `${passportData.farmOrigin.farmName} • ${passportData.farmOrigin.district}, Odisha`;
    card.appendChild(origin);

    const img = doc.createElement('img');
    img.className = 'qr';
    img.src = qrDataUrl;
    img.alt = `QR Code for ${passportData.batchId}`;
    card.appendChild(img);

    const batchLine = doc.createElement('div');
    batchLine.className = 'mono';
    batchLine.textContent = `Batch: ${passportData.batchId}`;
    card.appendChild(batchLine);

    const publicLine = doc.createElement('div');
    publicLine.className = 'mono';
    publicLine.style.marginTop = '4px';
    publicLine.textContent = `Public ID: ${passportData.publicPassportId}`;
    card.appendChild(publicLine);

    const hint = doc.createElement('div');
    hint.className = 'hint';
    hint.textContent = 'Scan to inspect PHI status, pesticide log, laboratory residue report & export consignment.';
    card.appendChild(hint);

    doc.body.appendChild(card);

    img.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    if (img.complete) {
      printWindow.focus();
      printWindow.print();
    }
  };

  const handleShareLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(passportUrl);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } else {
      alert(`Public Crop Passport URL: ${passportUrl}`);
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

  const latestSpray = passportData.pesticideHistory[0];

  const timelineSteps = [
    {
      title: 'Farm Origin',
      desc: `${passportData.farmOrigin.farmName} (${passportData.farmOrigin.district})`,
      date: passportData.plantingDate || 'Registered Cluster',
      status: 'done',
    },
    {
      title: 'Crop Planting',
      desc: `${passportData.cropName} • ${passportData.variety}`,
      date: passportData.plantingDate || 'Not Recorded',
      status: 'done',
    },
    {
      title: 'Pesticide Usage',
      desc: latestSpray
        ? `${latestSpray.pesticideName} (${passportData.pesticideHistory.length} logged)`
        : 'Zero pesticide sprays recorded',
      date: latestSpray?.sprayAt.split('T')[0] || 'No Sprays',
      status: 'done',
    },
    {
      title: 'PHI Interval',
      desc:
        phiSummary.phiStatus === 'Waiting Period'
          ? `Waiting Period (${phiSummary.remainingDays}d left)`
          : phiSummary.phiStatus === 'Harvest Date Reached'
            ? `Harvest Date Reached (${phiSummary.earliestHarvestDate})`
            : 'PHI Status: Needs Verification',
      date: phiSummary.earliestHarvestDate || passportData.harvestDate,
      status: phiSummary.phiStatus === 'Harvest Date Reached' ? 'done' : 'active',
    },
    {
      title: 'Lab Residue Test',
      desc: labReport
        ? `${labReport.instrument.split(' ')[0]} (${labReport.overallStatus.toUpperCase()})`
        : 'Awaiting NABL Spectrometry',
      date: labReport?.testDate || 'Pending Lab',
      status: labReport ? 'done' : 'active',
    },
    {
      title: 'Compliance Check',
      desc: isCompliant ? 'Lab Thresholds Passed' : labReport ? 'Exceeds / Pending Review' : 'Pending Lab Report',
      date: labReport?.testDate || 'Pending',
      status: isCompliant ? 'done' : 'pending',
    },
    {
      title: 'Processing & Packing',
      desc: passportData.processingFacility,
      date: passportData.harvestDate,
      status:
        passportData.status === 'Passport_Issued' ||
        passportData.status === 'In_Consignment' ||
        passportData.status === 'Export_Cleared'
          ? 'done'
          : 'pending',
    },
    {
      title: 'Export Consignment',
      desc: consignment
        ? `${consignment.consignmentNumber} -> ${consignment.destinationPort}`
        : passportData.portOfExport,
      date: consignment?.departureDate || 'Scheduled',
      status: passportData.status === 'Export_Cleared' ? 'done' : consignment ? 'active' : 'pending',
    },
  ];

  return (
    <div className="w-full flex flex-col gap-6 sm:gap-8 pb-16">
      {/* Top Banner Navigation & Verification Status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {onBack && (
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors min-h-[40px]"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to All Batches</span>
            </button>
          )}
          {isPublicScan && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
              <span className="material-symbols-outlined text-[15px]">qr_code_2</span>
              <span>
                Public QR Verification ({verificationSource === 'supabase' ? 'Live Database' : 'Sample Ledger'})
              </span>
            </span>
          )}
        </div>

        {/* Top Status Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              isCompliant
                ? 'bg-secondary-fixed text-on-secondary-fixed'
                : labReport?.overallStatus === 'exceeds_limit'
                  ? 'bg-error-container text-error'
                  : 'bg-tertiary-fixed text-on-tertiary-fixed'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isCompliant ? 'bg-primary animate-ping' : 'bg-tertiary'}`} />
            <span>
              {passportData.status.replace(/_/g, ' ').toUpperCase()} • {complianceLabel}
            </span>
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-surface-container text-on-surface-variant">
            {passportData.farmOrigin.giCertified
              ? `GI Certified (${passportData.farmOrigin.giCode || 'Odisha GI'})`
              : 'Odisha Verified Origin'}
          </span>
        </div>
      </div>

      {/* Main Master Public Passport Card */}
      <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-10 shadow-xl border border-outline-variant/30 relative overflow-hidden">
        {/* Subtle Watermark Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#176b5b_1px,transparent_1px)] [background-size:24px_24px] opacity-5 pointer-events-none" />

        {/* Official Header */}
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b-2 border-surface-container gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-surface-container-low flex items-center justify-center text-primary flex-shrink-0 shadow-inner">
              <span className="material-symbols-outlined text-[28px] sm:text-[32px]">shield</span>
            </div>
            <div>
              <span className="font-label text-[10px] uppercase tracking-widest text-secondary font-bold block">
                AgriTrace Odisha • Public Residue &amp; Provenance Record
              </span>
              <h2 className="font-headline font-bold text-lg sm:text-2xl text-primary">
                PUBLIC DIGITAL CROP PASSPORT
              </h2>
              <span className="font-body text-xs text-on-surface-variant flex items-center gap-1 mt-0.5">
                <span className="material-symbols-outlined text-[14px] text-secondary">privacy_tip</span>
                Approved traceability ledger only — private grower phone numbers &amp; personal PII redacted
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="font-label text-[10px] text-outline uppercase tracking-wider block">
              Public Passport ID
            </span>
            <span className="font-mono font-bold text-sm sm:text-base text-tertiary break-all">
              {passportData.publicPassportId}
            </span>
            <span className="font-label text-xs text-secondary font-bold block mt-0.5">
              Batch Code: {passportData.batchId}
            </span>
          </div>
        </div>

        {/* Passport Body: QR Column + Detailed Provenance Column */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 py-6 sm:py-8 border-b border-surface-container">
          {/* Column 1: Live Working Canvas QR Code + Download & Print */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-5 sm:p-6 bg-surface-container-low/50 rounded-2xl text-center border border-outline-variant/20">
            <div className="p-3 bg-white rounded-2xl shadow-md border border-outline-variant/30 mb-3">
              <canvas ref={qrCanvasRef} className="block rounded-lg" />
            </div>
            <span className="font-mono text-xs font-bold text-primary block break-all">
              {passportData.publicPassportId}
            </span>
            <span className="font-mono text-[11px] text-on-surface-variant block mt-0.5">
              Batch ID: {passportData.batchId}
            </span>
            <span className="text-[11px] text-on-surface-variant mt-1.5 leading-snug">
              Scan on any mobile device to open this public crop passport without login
            </span>

            {/* QR Specific Download & Print Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-4 w-full">
              <button
                type="button"
                onClick={handleDownloadQR}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors shadow-xs min-h-[42px]"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                <span>Download QR</span>
              </button>
              <button
                type="button"
                onClick={handlePrintQrLabel}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold transition-colors shadow-xs min-h-[42px]"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                <span>Print QR</span>
              </button>
            </div>
            {qrPrintError && (
              <p className="text-[10px] text-tertiary mt-2 font-medium">{qrPrintError}</p>
            )}
          </div>

          {/* Column 2: Complete Crop, Origin, Dates, PHI & Compliance Specifications */}
          <div className="md:col-span-8 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="bg-surface-container-low p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-label text-[10px] text-outline uppercase tracking-wider block mb-1">
                    Crop Name, Variety &amp; Grade
                  </span>
                  <h3 className="font-headline font-bold text-lg text-primary leading-snug">
                    {passportData.cropName}
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">
                    {passportData.variety} • {passportData.grade}
                    {passportData.curcuminPercentage ? ` • Active Content: ${passportData.curcuminPercentage}% w/w` : ''}
                  </p>
                </div>

                {/* PHI Status Callout */}
                <div className="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 sm:text-right flex-shrink-0">
                  <span className="font-label text-[10px] uppercase text-outline block">Current PHI Status</span>
                  <span
                    className={`font-headline font-bold text-xs block mt-0.5 ${
                      phiSummary.phiStatus === 'Harvest Date Reached'
                        ? 'text-secondary'
                        : phiSummary.phiStatus === 'Waiting Period'
                          ? 'text-tertiary'
                          : 'text-on-surface'
                    }`}
                  >
                    {phiSummary.phiStatus}
                    {phiSummary.phiStatus === 'Waiting Period' ? ` (${phiSummary.remainingDays}d left)` : ''}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Non-PII Farm Origin */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Farm Origin (Non-PII)</span>
                  <span className="font-body text-xs font-bold text-on-surface block">
                    {passportData.farmOrigin.farmName}
                  </span>
                  <span className="text-[11px] text-on-surface-variant block">
                    {passportData.farmOrigin.village ? `${passportData.farmOrigin.village}, ` : ''}
                    {passportData.farmOrigin.district}, Odisha
                  </span>
                  <span className="text-[10px] font-mono text-secondary block mt-0.5">
                    {passportData.farmOrigin.farmCode}
                    {passportData.farmOrigin.areaHa > 0 ? ` • ${passportData.farmOrigin.areaHa} ha` : ''}
                  </span>
                </div>

                {/* Planting Date */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Planting Date</span>
                  <span className="font-body text-xs font-bold text-on-surface block">
                    {passportData.plantingDate || 'Not Recorded'}
                  </span>
                  <span className="text-[10px] text-on-surface-variant block mt-0.5">
                    Cultivation Start Logged
                  </span>
                </div>

                {/* Harvest Date & Volume */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Harvest Date &amp; Volume</span>
                  <span className="font-body text-xs font-bold text-on-surface block">
                    {passportData.harvestDate}
                  </span>
                  <span className="text-[10px] text-secondary font-semibold block mt-0.5">
                    {passportData.quantityTons} MT ({Math.round(passportData.quantityTons * 50)} Export Sacks)
                  </span>
                </div>

                {/* Compliance Status */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Compliance Status</span>
                  <span
                    className={`font-body text-xs font-bold block ${
                      isCompliant
                        ? 'text-secondary'
                        : labReport?.overallStatus === 'exceeds_limit'
                          ? 'text-error'
                          : 'text-tertiary'
                    }`}
                  >
                    {complianceLabel}
                  </span>
                  <span className="text-[10px] text-on-surface-variant block mt-0.5">
                    Batch State: {passportData.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Processing Facility */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Processing Facility</span>
                  <span className="font-body text-xs font-bold text-on-surface block">
                    {passportData.processingFacility}
                  </span>
                </div>

                {/* Port of Export */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <span className="font-label text-[10px] text-outline block">Export Corridor</span>
                  <span className="font-body text-xs font-bold text-secondary block">
                    {passportData.portOfExport}
                  </span>
                </div>
              </div>
            </div>

            {/* Passport Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-5 mt-5 border-t border-surface-container">
              <button
                type="button"
                onClick={handlePrintDossier}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md transition-all min-h-[42px]"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print Full Passport</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPassport}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-secondary-container text-on-secondary-fixed-variant hover:bg-secondary-fixed text-xs font-bold transition-colors min-h-[42px]"
                
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Download Passport</span>
              </button>

              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold transition-colors min-h-[42px]"
              >
                <span className="material-symbols-outlined text-[18px]">share</span>
                <span>{copyFeedback ? 'Public Link Copied!' : 'Copy Public QR Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 8-Stage Seed-to-Export Verification Timeline */}
        <div className="relative z-10 pt-6 sm:pt-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <span className="font-label text-[10px] uppercase font-bold text-primary tracking-wider">
                End-to-End Traceability Trail
              </span>
              <h3 className="font-headline font-bold text-lg text-on-surface">
                Seed-to-Port Verification Timeline
              </h3>
            </div>
            <span className="text-xs text-secondary font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              Chain-of-Custody Token: <span className="font-mono">{passportData.tokenHash.slice(0, 14)}...</span>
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
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        step.status === 'done'
                          ? 'bg-secondary-fixed text-on-secondary-fixed'
                          : step.status === 'active'
                            ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                            : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {step.status === 'done' ? 'Verified' : step.status === 'active' ? 'In Progress' : 'Pending'}
                    </span>
                  </div>
                  <h4 className="font-headline font-bold text-xs text-primary mb-1">{step.title}</h4>
                  <p className="text-[11px] text-on-surface-variant leading-snug">{step.desc}</p>
                </div>
                <div className="pt-2 mt-2 border-t border-surface-container text-[10px] font-mono text-outline">
                  {step.date}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Linked Lab Residue Results, Pesticide Summary & Export Consignment Details */}
        <div className="relative z-10 mt-8 pt-8 border-t border-surface-container grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Laboratory Residue Test Results */}
          <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-headline font-bold text-sm text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">biotech</span>
                  Laboratory Residue Report
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    labReport?.overallStatus === 'compliant'
                      ? 'bg-secondary-fixed text-on-secondary-fixed'
                      : labReport?.overallStatus === 'near_limit'
                        ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                        : labReport?.overallStatus === 'exceeds_limit'
                          ? 'bg-error-container text-error'
                          : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {labReport ? labReport.overallStatus.replace(/_/g, ' ').toUpperCase() : 'PENDING LAB TEST'}
                </span>
              </div>

              {labReport ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Sample ID:</span>
                    <span className="font-mono font-bold text-primary">{labReport.sampleId}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Testing Lab:</span>
                    <span className="font-semibold text-on-surface text-right">{labReport.laboratoryName}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Instrument:</span>
                    <span className="font-semibold text-on-surface text-right">{labReport.instrument}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Target Market:</span>
                    <span className="font-semibold text-on-surface text-right">{labReport.targetCountry}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Test Date:</span>
                    <span className="font-mono text-on-surface">{labReport.testDate}</span>
                  </div>

                  {labReport.analytes.length > 0 && (
                    <div className="pt-2 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-outline block">
                        Screened Analytes ({labReport.analytes.length})
                      </span>
                      {labReport.analytes.map((a, idx) => (
                        <div
                          key={`${a.name}-${idx}`}
                          className="p-2 rounded-lg bg-surface-container-lowest flex items-center justify-between text-[11px]"
                        >
                          <div>
                            <div className="font-bold text-on-surface">{a.name}</div>
                            <div className="text-[10px] text-on-surface-variant">
                              Measured: {a.measuredResidue} {a.unit} (Limit: {a.mrlLimit} {a.unit})
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              a.isCompliant ? 'bg-secondary-fixed text-on-secondary-fixed' : 'bg-error-container text-error'
                            }`}
                          >
                            {a.isCompliant ? 'PASS' : 'EXCEEDS'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2">
                    <span className="text-[10px] text-outline block">Certificate Hash</span>
                    <span className="font-mono text-[10px] text-primary break-all">{labReport.certificateHash}</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-on-surface-variant py-6 text-center">
                  No laboratory residue report uploaded yet for this batch.
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Pesticide Usage History Summary */}
          <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-headline font-bold text-sm text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">water_drop</span>
                  Pesticide Usage History
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-container text-primary">
                  {safeSprays.length} Recorded
                </span>
              </div>

              {safeSprays.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {safeSprays.map((pest) => (
                    <div
                      key={pest.id}
                      className="p-2.5 rounded-xl bg-surface-container-lowest flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-primary">{pest.productName}</div>
                        <div className="text-[10px] text-on-surface-variant">
                          {pest.activeIngredient} • {pest.dosage}
                        </div>
                        <div className="text-[10px] text-on-surface-variant mt-0.5">
                          Applied {pest.applicationDate} • {pest.fieldName}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold flex-shrink-0 ${
                          pest.phiStatus === 'Harvest Date Reached'
                            ? 'bg-secondary-fixed text-on-secondary-fixed'
                            : pest.phiStatus === 'Waiting Period'
                              ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                              : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {pest.phiStatus}
                        {pest.phiStatus === 'Waiting Period' ? ` (${pest.daysRemaining}d)` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-on-surface-variant py-6 text-center">
                  No pesticide spray applications recorded on this crop batch.
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 text-[10px] text-on-surface-variant">
              <strong>Compliance Note:</strong> {PHI_DISCLAIMER}
            </div>
          </div>

          {/* Card 3: Export Consignment Details */}
          <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/20 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-headline font-bold text-sm text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                  Export Consignment Details
                </span>
                {consignment && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary-fixed text-on-secondary-fixed">
                    {consignment.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                )}
              </div>

              {consignment ? (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Consignment No:</span>
                    <span className="font-mono font-bold text-primary">{consignment.consignmentNumber}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Exporter:</span>
                    <span className="font-semibold text-on-surface text-right">{consignment.exporterName}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Destination:</span>
                    <span className="font-semibold text-on-surface text-right">
                      {consignment.destinationPort}, {consignment.destinationCountry}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Dispatch Date:</span>
                    <span className="font-mono text-on-surface">{consignment.departureDate || 'Scheduled'}</span>
                  </div>
                  <div className="flex justify-between gap-2 py-1">
                    <span className="text-on-surface-variant">Phytosanitary Cert:</span>
                    <span className="font-mono font-bold text-secondary">{consignment.phytosanitaryCertId}</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-on-surface-variant py-6 text-center space-y-2">
                  <span className="material-symbols-outlined text-[28px] text-outline block">inventory</span>
                  <p>This crop batch has not yet been assigned to an outbound export consignment.</p>
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 text-[10px] text-on-surface-variant">
              Approved export port corridor: <strong>{passportData.portOfExport}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* PHI Countdown Tracker & Visual Pesticide Usage Timeline */}
      <PhiTrackerCard
        batches={[safeBatch]}
        pesticides={safeSprays}
        verifiedLabels={verifiedLabels}
        focusedBatchId={safeBatch.batchId}
        compact
      />

      <PesticideUsageTracker
        batches={[safeBatch]}
        farms={[safeFarm]}
        pesticides={safeSprays}
        verifiedLabels={verifiedLabels}
        lockedBatchId={safeBatch.batchId}
      />
    </div>
  );
};
