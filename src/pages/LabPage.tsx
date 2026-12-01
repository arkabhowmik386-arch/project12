import React, { useEffect, useState } from 'react';
import { openAuthModal } from '../components/AuthModal';
import { VerifiedLabelModal } from '../components/VerifiedLabelModal';
import { store } from '../services/store';
import { CropBatch, ResidueTest } from '../types';

interface LabPageProps {
  onNavigate: (path: string, param?: string) => void;
}

interface AnalyteDraft {
  name: string;
  compoundClass: string;
  measuredResidue: number;
  mrlLimit: number;
  unit: string;
}

const DEFAULT_DEMO_ANALYTES: AnalyteDraft[] = [
  {
    name: 'Azoxystrobin',
    compoundClass: 'Fungicide (Strobilurin)',
    measuredResidue: 0.008,
    mrlLimit: 0.050,
    unit: 'mg/kg',
  },
  {
    name: 'Chlorpyrifos',
    compoundClass: 'Organophosphate',
    measuredResidue: 0.001,
    mrlLimit: 0.010,
    unit: 'mg/kg',
  },
  {
    name: 'Profenofos',
    compoundClass: 'Organothiophosphate',
    measuredResidue: 0.000,
    mrlLimit: 0.050,
    unit: 'mg/kg',
  },
  {
    name: 'Lead (Pb)',
    compoundClass: 'Heavy Metal Trace',
    measuredResidue: 0.012,
    mrlLimit: 0.200,
    unit: 'mg/kg',
  },
];

export const LabPage: React.FC<LabPageProps> = ({ onNavigate }) => {
  const [tests, setTests] = useState<ResidueTest[]>(store.getTests());
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [selectedTestId, setSelectedTestId] = useState<string>(store.getTests()[0]?.id || '');

  const [statusFilter, setStatusFilter] = useState<'all' | 'compliant' | 'near_limit' | 'exceeds_limit' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [instrumentFilter, setInstrumentFilter] = useState('all');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [isMrlConfigOpen, setIsMrlConfigOpen] = useState(false);
  const [isVerifyLabelOpen, setIsVerifyLabelOpen] = useState(false);
  const [savingTest, setSavingTest] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [testRequiresAuth, setTestRequiresAuth] = useState(false);

  // Configurable Demonstration MRL Template Limits
  const [demoLimits, setDemoLimits] = useState<AnalyteDraft[]>(DEFAULT_DEMO_ANALYTES);

  // Add Residue Test Form State
  const [formBatchId, setFormBatchId] = useState<string>(store.getBatches()[0]?.batchId || '');
  const [formSampleId, setFormSampleId] = useState(`SAM-OD-2026-${Math.floor(100 + Math.random() * 899)}`);
  const [formLaboratory, setFormLaboratory] = useState(
    'State Agricultural Toxicology & NABL Testing Facility, Bhubaneswar'
  );
  const [formInstrument, setFormInstrument] = useState('Agilent 6470 Triple Quad LC-MS/MS & 7900 ICP-MS');
  const [formTargetMarket, setFormTargetMarket] = useState('European Union (Demo Benchmark Reg EC 396/2005)');
  const [formTestDate, setFormTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [formTestedBy, setFormTestedBy] = useState('Dr. K. Pattnaik (Senior Chemist #CHM-09)');
  const [formCurcumin, setFormCurcumin] = useState<number>(5.65);
  const [formIsPending, setFormIsPending] = useState(false);
  const [formAttachedFile, setFormAttachedFile] = useState<string>('');
  const [formAnalytes, setFormAnalytes] = useState<AnalyteDraft[]>(DEFAULT_DEMO_ANALYTES);

  useEffect(() => {
    return store.subscribe(() => {
      const latestTests = store.getTests();
      setTests(latestTests);
      setBatches(store.getBatches());
      if (!selectedTestId && latestTests.length > 0) {
        setSelectedTestId(latestTests[0].id);
      }
    });
  }, [selectedTestId]);

  const activeTest = tests.find((t) => t.id === selectedTestId) || tests[0];
  const pendingBatches = batches.filter(
    (b) => !tests.some((t) => t.batchId === b.batchId || t.id === b.testReportId)
  );

  const computeAnalyteMetrics = (a: AnalyteDraft) => {
    const pct = a.mrlLimit > 0 ? Math.round((a.measuredResidue / a.mrlLimit) * 100) : 0;
    return {
      ...a,
      percentageOfLimit: pct,
      isCompliant: a.measuredResidue <= a.mrlLimit,
    };
  };

  const computeOverallStatus = (
    analytes: AnalyteDraft[],
    isPending: boolean
  ): ResidueTest['overallStatus'] => {
    if (isPending) return 'pending';
    let hasNearLimit = false;
    for (const a of analytes) {
      if (a.mrlLimit > 0 && a.measuredResidue > a.mrlLimit) {
        return 'exceeds_limit';
      }
      if (a.mrlLimit > 0 && a.measuredResidue / a.mrlLimit >= 0.75) {
        hasNearLimit = true;
      }
    }
    return hasNearLimit ? 'near_limit' : 'compliant';
  };

  const openModalForBatch = (batchId?: string) => {
    const targetB = batchId || batches[0]?.batchId || '';
    setFormBatchId(targetB);
    setFormSampleId(`SAM-OD-2026-${Math.floor(100 + Math.random() * 899)}`);
    setFormAnalytes(demoLimits.map((d) => ({ ...d })));
    setFormIsPending(false);
    setFormAttachedFile('');
    setTestError(null);
    setTestRequiresAuth(false);
    setIsAddModalOpen(true);
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestError(null);
    setTestRequiresAuth(false);
    const linkedBatch = batches.find((b) => b.batchId === formBatchId);
    const computedAnalytes = formAnalytes.map(computeAnalyteMetrics);
    const calculatedStatus = computeOverallStatus(formAnalytes, formIsPending);

    setSavingTest(true);
    const result = await store.createLabReportAsync({
      sampleId: formSampleId.trim(),
      batchId: formBatchId,
      crop: linkedBatch?.cropName || 'Kandhamal Golden Turmeric',
      farmerName: linkedBatch?.farmerName || 'Registered Grower',
      district: linkedBatch?.district || 'Kandhamal',
      laboratory: formLaboratory,
      testDate: formTestDate,
      instrument: formInstrument,
      analytes: computedAnalytes,
      curcuminPercentage: formCurcumin > 0 ? formCurcumin : undefined,
      overallStatus: calculatedStatus,
      testedBy: formTestedBy,
      targetMarket: formTargetMarket,
      attachedReportName: formAttachedFile || undefined,
    });
    setSavingTest(false);

    if (!result.ok || !result.data) {
      setTestError(result.error || 'Could not save lab report.');
      setTestRequiresAuth(Boolean(result.requiresAuth));
      return;
    }

    setSelectedTestId(result.data.id);
    setIsAddModalOpen(false);
  };

  const handleExportDossier = () => {
    const blob = new Blob([JSON.stringify(tests, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgriTrace_Lab_Residue_Ledger_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTests = tests.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.overallStatus === statusFilter;
    const matchInst =
      instrumentFilter === 'all' || t.instrument.toLowerCase().includes(instrumentFilter.toLowerCase());
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.sampleId.toLowerCase().includes(q) ||
      t.batchId.toLowerCase().includes(q) ||
      t.crop.toLowerCase().includes(q) ||
      t.farmerName.toLowerCase().includes(q);
    return matchStatus && matchInst && matchSearch;
  });

  const statusBadge = (status: ResidueTest['overallStatus']) => {
    if (status === 'compliant') {
      return {
        label: 'Compliant',
        cls: 'bg-secondary-container text-on-secondary-fixed-variant',
        icon: 'check_circle',
      };
    }
    if (status === 'near_limit') {
      return {
        label: 'Near Limit',
        cls: 'bg-tertiary-fixed text-on-tertiary-fixed',
        icon: 'warning',
      };
    }
    if (status === 'exceeds_limit') {
      return {
        label: 'Exceeds Limit',
        cls: 'bg-error-container text-error',
        icon: 'cancel',
      };
    }
    return {
      label: 'Pending Test',
      cls: 'bg-surface-container text-on-surface-variant',
      icon: 'hourglass_top',
    };
  };

  const liveDraftStatus = computeOverallStatus(formAnalytes, formIsPending);
  const liveDraftBadge = statusBadge(liveDraftStatus);

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col gap-6">
        {/* Top Credential & Context Banner */}
        <div className="w-full bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-sm border border-outline-variant/30 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center text-primary flex-shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[32px]">science</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label text-[11px] font-bold uppercase tracking-wider">
                  Lab ID #NABL-BBSR-2025
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant font-label text-[11px] font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  ISO/IEC 17025 Testing Workflow
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed/70 text-on-tertiary-fixed font-label text-[11px] font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">info</span>
                  Demo MRL Thresholds (Configurable)
                </span>
              </div>
              <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface">
                Odisha State Agricultural Toxicology &amp; NABL Testing Facility
              </h1>
              <p className="font-body text-xs sm:text-sm text-on-surface-variant">
                Bhubaneswar Central Analytical Hub • Multiresidue Spectrometry &amp; Export MRL Compliance Screening
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openModalForBatch()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container font-label text-xs font-bold shadow-sm transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">biotech</span>
              <span>Create Residue Test</span>
            </button>
            <button
              type="button"
              onClick={() => setIsVerifyLabelOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-secondary-container text-on-secondary-fixed-variant hover:bg-secondary-fixed font-label text-xs font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>Verify Label PHI</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMrlConfigOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high font-label text-xs font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">tune</span>
              <span>Configure Demo MRLs</span>
            </button>
            <button
              type="button"
              onClick={handleExportDossier}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container font-label text-xs font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Export Ledger</span>
            </button>
          </div>
        </div>

        {/* Demonstration Regulation Notice */}
        <div className="px-4 py-2.5 rounded-xl bg-tertiary-fixed/50 border border-tertiary/30 flex items-center gap-2.5 text-xs text-on-tertiary-fixed">
          <span className="material-symbols-outlined text-[18px] text-tertiary">policy</span>
          <span>
            <strong>Demonstration Notice:</strong> All pesticide MRL limits displayed here use clearly marked demonstration benchmarks and can be configured above from verified regulatory sources.
          </span>
        </div>

        {/* Quick Metric Cards Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20 flex items-center justify-between">
            <div>
              <span className="font-label text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">
                Pending Batch Samples
              </span>
              <div className="font-headline font-extrabold text-3xl text-on-surface mt-1">
                {pendingBatches.length}
              </div>
              <span className="text-[11px] text-tertiary font-semibold">
                {pendingBatches.length > 0 ? 'Ready for intake screen' : 'All batches screened'}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[22px]">hourglass_top</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20 flex items-center justify-between">
            <div>
              <span className="font-label text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">
                Total Lab Assays
              </span>
              <div className="font-headline font-extrabold text-3xl text-primary mt-1">
                {tests.length}
              </div>
              <span className="text-[11px] text-on-surface-variant">LC-MS/MS &amp; GC-MS</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">ssid_chart</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20 flex items-center justify-between">
            <div>
              <span className="font-label text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">
                Compliant Reports
              </span>
              <div className="font-headline font-extrabold text-3xl text-secondary mt-1">
                {tests.filter((t) => t.overallStatus === 'compliant').length}
              </div>
              <span className="text-[11px] text-secondary font-semibold">Eligible for QR Passport</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-secondary-container flex items-center justify-center text-on-secondary-fixed-variant">
              <span className="material-symbols-outlined text-[22px]">verified</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-outline-variant/20 flex items-center justify-between">
            <div>
              <span className="font-label text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">
                Near / Exceeds MRL
              </span>
              <div className="font-headline font-extrabold text-3xl text-error mt-1">
                {tests.filter((t) => t.overallStatus === 'exceeds_limit' || t.overallStatus === 'near_limit').length}
              </div>
              <span className="text-[11px] text-on-surface-variant">Flagged for hold / review</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-error-container flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[22px]">security</span>
            </div>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Active Assay & Sample Queue */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Active Assay Primary Card */}
            {activeTest && (
              <div className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-sm border border-outline-variant/30 flex flex-col gap-5 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-secondary to-primary-container" />

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pt-1">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse" />
                      <span className="font-label text-[11px] text-primary uppercase font-bold tracking-wider">
                        Active Spectrometry Assay Dossier
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container font-mono text-[11px] font-bold text-primary">
                        {activeTest.batchId}
                      </span>
                    </div>
                    <h2 className="font-headline font-bold text-lg text-on-surface">
                      Sample #{activeTest.sampleId} • {activeTest.crop}
                    </h2>
                    <p className="font-body text-xs text-on-surface-variant">
                      Target Market: {activeTest.targetMarket}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${statusBadge(activeTest.overallStatus).cls}`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {statusBadge(activeTest.overallStatus).icon}
                      </span>
                      <span>{statusBadge(activeTest.overallStatus).label}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => onNavigate('passport', activeTest.batchId)}
                      className="px-3 py-1 rounded-full bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold flex items-center gap-1 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">qr_code_2</span>
                      <span>Open Passport</span>
                    </button>
                  </div>
                </div>

                {/* Specimen Metadata Box */}
                <div className="bg-surface-container-low rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
                      Cultivator &amp; District
                    </span>
                    <span className="font-bold text-on-surface block mt-0.5">{activeTest.farmerName}</span>
                    <span className="text-on-surface-variant">{activeTest.district}, Odisha</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
                      Test Date &amp; Analyst
                    </span>
                    <span className="font-bold text-on-surface block mt-0.5">{activeTest.testDate}</span>
                    <span className="text-on-surface-variant">{activeTest.testedBy}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-on-surface-variant block">
                      Analytical Instrument
                    </span>
                    <span className="font-bold text-primary block mt-0.5">{activeTest.instrument}</span>
                    <span className="text-on-surface-variant">
                      {activeTest.attachedReportName
                        ? `Attached: ${activeTest.attachedReportName}`
                        : 'Digital Hash Sealed'}
                    </span>
                  </div>
                </div>

                {/* Extracted Ion Chromatogram SVG Visualization */}
                <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/20 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[18px]">show_chart</span>
                      <span className="font-label text-xs font-bold text-on-surface">
                        Extracted Ion Chromatogram (EIC) • Retention Window 0.0 – 14.2 min
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-secondary">
                      LOD: 0.0001 mg/kg
                    </span>
                  </div>

                  <div className="w-full h-24 relative flex items-end mt-1">
                    <svg className="w-full h-full text-primary-container" preserveAspectRatio="none" viewBox="0 0 700 80">
                      <defs>
                        <linearGradient id="chromatoGradLab" x1="0%" x2="0%" y1="0%" y2="100%">
                          <stop offset="0%" stopColor="#176b5b" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#176b5b" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 0,75 L 40,75 L 55,73 L 70,75 L 120,75 L 140,70 L 150,26 L 158,74 L 200,75 L 240,75 L 255,62 L 262,75 L 320,75 L 335,45 L 342,16 L 350,75 L 410,75 L 430,73 L 450,75 L 510,75 L 530,30 L 538,10 L 546,75 L 610,75 L 640,72 L 670,75 L 700,75"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                      <path
                        d="M 0,75 L 40,75 L 55,73 L 70,75 L 120,75 L 140,70 L 150,26 L 158,74 L 200,75 L 240,75 L 255,62 L 262,75 L 320,75 L 335,45 L 342,16 L 350,75 L 410,75 L 430,73 L 450,75 L 510,75 L 530,30 L 538,10 L 546,75 L 610,75 L 640,72 L 670,75 L 700,75 L 700,80 L 0,80 Z"
                        fill="url(#chromatoGradLab)"
                      />
                    </svg>
                    {activeTest.analytes[0] && (
                      <div className="absolute left-[42%] top-0 text-[10px] font-bold text-primary bg-surface-container px-1.5 py-0.5 rounded shadow-sm">
                        {activeTest.analytes[0].name}: {activeTest.analytes[0].measuredResidue}
                      </div>
                    )}
                    {activeTest.curcuminPercentage && (
                      <div className="absolute left-[72%] top-0 text-[10px] font-bold text-on-secondary-fixed-variant bg-secondary-container px-1.5 py-0.5 rounded shadow-sm">
                        Curcumin {activeTest.curcuminPercentage}%
                      </div>
                    )}
                  </div>
                </div>

                {/* Chemical Residue Matrix Table (Measured vs Applicable Demo MRL) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                    <span className="font-headline font-bold text-sm text-on-surface">
                      Measured Residue vs Applicable Demo MRL Screen
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      Demo reference limits — calculated automatically from stored values
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                      <thead>
                        <tr className="bg-surface-container text-on-surface-variant uppercase text-[10px] font-bold">
                          <th className="py-2.5 px-3 rounded-l-lg">Active Ingredient / Analyte</th>
                          <th className="py-2.5 px-3">Class</th>
                          <th className="py-2.5 px-3">Measured</th>
                          <th className="py-2.5 px-3">Demo MRL Cap</th>
                          <th className="py-2.5 px-3">Visual Limit Ratio</th>
                          <th className="py-2.5 px-3 rounded-r-lg text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-container-high/40">
                        {activeTest.analytes.map((analyte, idx) => {
                          const pct = analyte.mrlLimit > 0 ? Math.round((analyte.measuredResidue / analyte.mrlLimit) * 100) : 0;
                          const isExceeds = analyte.measuredResidue > analyte.mrlLimit;
                          const isNear = !isExceeds && pct >= 75;
                          return (
                            <tr key={idx} className="hover:bg-surface-container-low/40 transition-colors">
                              <td className="py-3 px-3 font-bold text-on-surface">{analyte.name}</td>
                              <td className="py-3 px-3 text-on-surface-variant">{analyte.compoundClass}</td>
                              <td className="py-3 px-3 font-mono font-semibold text-on-surface">
                                {analyte.measuredResidue.toFixed(4)} {analyte.unit}
                              </td>
                              <td className="py-3 px-3 font-mono text-on-surface-variant">
                                {analyte.mrlLimit.toFixed(3)} {analyte.unit}
                              </td>
                              <td className="py-3 px-3">
                                <div className="w-28 bg-surface-container rounded-full h-2 overflow-hidden">
                                  <div
                                    className={`h-2 rounded-full transition-all ${
                                      isExceeds
                                        ? 'bg-error'
                                        : isNear
                                          ? 'bg-harvest'
                                          : 'bg-secondary'
                                    }`}
                                    style={{ width: `${Math.min(pct, 100)}%` }}
                                  />
                                </div>
                                <span
                                  className={`text-[10px] font-bold ${
                                    isExceeds ? 'text-error' : isNear ? 'text-tertiary' : 'text-secondary'
                                  }`}
                                >
                                  {pct}% of demo limit
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    isExceeds
                                      ? 'bg-error-container text-error'
                                      : isNear
                                        ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                        : 'bg-secondary-container text-on-secondary-fixed-variant'
                                  }`}
                                >
                                  {isExceeds ? 'EXCEEDS' : isNear ? 'NEAR LIMIT' : 'COMPLIANT'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Chemist Execution Toolbar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-container-low p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="material-symbols-outlined text-secondary text-[20px]">fingerprint</span>
                    <span className="font-mono text-[11px] text-on-surface">
                      Hash: <strong>{activeTest.certificateHash}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCertModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-sm transition-all"
                    >
                      <span className="material-symbols-outlined text-[16px]">verified_user</span>
                      <span>Certificate Preview</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Stored Lab Tests Queue & Search Table */}
            <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  {(['all', 'compliant', 'near_limit', 'exceeds_limit', 'pending'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                        statusFilter === tab
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {tab === 'all' ? `All (${tests.length})` : statusBadge(tab).label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-8 relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
                    search
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Sample ID, Batch ID, Crop, Farmer..."
                    className="w-full h-10 bg-surface-container-low rounded-xl pl-9 pr-3 text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="md:col-span-4">
                  <select
                    value={instrumentFilter}
                    onChange={(e) => setInstrumentFilter(e.target.value)}
                    className="w-full h-10 bg-surface-container-low rounded-xl px-3 text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="all">All Instruments</option>
                    <option value="LC-MS">LC-MS/MS Triple Quad</option>
                    <option value="GC-MS">GC-MS Orbitrap</option>
                    <option value="ICP-MS">ICP-MS Heavy Metal</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                  <thead>
                    <tr className="bg-surface-container text-on-surface-variant uppercase text-[10px] font-bold">
                      <th className="py-2.5 px-3 rounded-l-lg">Sample &amp; Batch</th>
                      <th className="py-2.5 px-3">Crop &amp; Grower</th>
                      <th className="py-2.5 px-3">Instrument</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 rounded-r-lg text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-high/40">
                    {filteredTests.map((t) => {
                      const badge = statusBadge(t.overallStatus);
                      return (
                        <tr
                          key={t.id}
                          onClick={() => setSelectedTestId(t.id)}
                          className={`cursor-pointer transition-colors ${
                            activeTest?.id === t.id ? 'bg-surface-container-low/80' : 'hover:bg-surface-container-low/40'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <span className="font-mono font-bold text-primary block">{t.sampleId}</span>
                            <span className="font-mono text-[11px] text-on-surface-variant">{t.batchId}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-on-surface block">{t.crop}</span>
                            <span className="text-[11px] text-on-surface-variant">
                              {t.farmerName} • {t.district}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-on-surface-variant">{t.instrument.split('&')[0]}</td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                              <span className="material-symbols-outlined text-[13px]">{badge.icon}</span>
                              <span>{badge.label}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTestId(t.id);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high font-bold text-[11px]"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Pending Queue, Spectrometer Fleet & Turnaround */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Pending Untested Crop Batches */}
            <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-sm text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">pending_actions</span>
                  <span>Pending Samples ({pendingBatches.length})</span>
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[10px] font-bold">
                  Needs Lab Screen
                </span>
              </div>

              {pendingBatches.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container-low text-xs text-on-surface-variant text-center">
                  All registered crop batches currently have linked lab test records.
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingBatches.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-bold text-primary block">{b.batchId}</span>
                        <span className="text-[11px] text-on-surface truncate block">{b.cropName}</span>
                        <span className="text-[10px] text-on-surface-variant">
                          {b.farmerName} • {b.district}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openModalForBatch(b.batchId)}
                        className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:bg-primary-container flex-shrink-0"
                      >
                        Enter Result
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Calibration & Instrument Health */}
            <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">tune</span>
                  <h3 className="font-headline font-bold text-sm text-on-surface">Spectrometer Fleet</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-[10px] font-bold">
                  All Calibrated
                </span>
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Triple Quad LC-MS/MS #1</span>
                    <span className="text-secondary">99.8% Ready</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant">Agilent 6470 • Matrix Blank Zeroed</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>GC-MS/MS Orbitrap Exactive</span>
                    <span className="text-secondary">Peak Ready</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant">Thermo Scientific • Column Life 92%</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>ICP-MS Heavy Metal 7900</span>
                    <span className="text-secondary">Argon Flow OK</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant">Pb / Cd / As / Hg Curves Active</span>
                </div>
              </div>
            </div>

            {/* Turnaround Card */}
            <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-headline font-bold text-sm text-on-surface">Average Turnaround</span>
                <span className="px-2 py-0.5 rounded bg-surface-container text-primary text-[10px] font-bold">
                  Export Fast-Track
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline font-extrabold text-3xl text-primary">18.4</span>
                <span className="text-xs font-semibold text-on-surface-variant">Hours / Sample</span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
                <div className="bg-primary h-2 rounded-full" style={{ width: '76%' }} />
              </div>
              <span className="text-[11px] text-on-surface-variant">
                Mandated export corridor turnaround target: &lt; 24 hours.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Residue Test Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-3xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-outline-variant/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">biotech</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-primary">
                    Enter Laboratory Residue Test Result
                  </h3>
                  <span className="text-[11px] text-on-surface-variant">
                    Compliance status is computed automatically from measured residue vs configured demo MRL
                  </span>
                </div>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveTest} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Linked Batch ID
                  </label>
                  <select
                    value={formBatchId}
                    onChange={(e) => setFormBatchId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.batchId}>
                        {b.batchId} — {b.cropName.split('(')[0].trim()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Sample ID
                  </label>
                  <input
                    type="text"
                    value={formSampleId}
                    onChange={(e) => setFormSampleId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Test Date
                  </label>
                  <input
                    type="date"
                    value={formTestDate}
                    onChange={(e) => setFormTestDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Laboratory Facility
                  </label>
                  <input
                    type="text"
                    value={formLaboratory}
                    onChange={(e) => setFormLaboratory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Target Importing Country / Market
                  </label>
                  <select
                    value={formTargetMarket}
                    onChange={(e) => setFormTargetMarket(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option>European Union (Demo Benchmark Reg EC 396/2005)</option>
                    <option>United Kingdom (Demo MRL Benchmark)</option>
                    <option>United States (Demo EPA Benchmark)</option>
                    <option>United Arab Emirates (Demo GCC Benchmark)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Spectrometry Instrument
                  </label>
                  <input
                    type="text"
                    value={formInstrument}
                    onChange={(e) => setFormInstrument(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Potency / Curcumin % (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formCurcumin}
                    onChange={(e) => setFormCurcumin(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Attach Lab Report (PDF / CSV)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.csv,.json,.txt"
                    onChange={(e) => setFormAttachedFile(e.target.files?.[0]?.name || '')}
                    className="w-full h-10 px-2 py-2 rounded-xl bg-surface-container-low text-[11px] border border-outline-variant/30"
                  />
                </div>
              </div>

              {/* Analyte Input Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-primary">
                    Measured Residues (mg/kg) vs Demo MRL Limits
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsPending}
                      onChange={(e) => setFormIsPending(e.target.checked)}
                    />
                    <span>Save as Pending Test</span>
                  </label>
                </div>

                <div className="space-y-2 bg-surface-container-low p-3 rounded-2xl">
                  {formAnalytes.map((a, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                      <div className="col-span-5 font-semibold text-on-surface">
                        {a.name}
                        <span className="block text-[10px] text-on-surface-variant">{a.compoundClass}</span>
                      </div>
                      <div className="col-span-4">
                        <label className="block text-[10px] text-outline">Measured (mg/kg)</label>
                        <input
                          type="number"
                          step="0.0001"
                          min="0"
                          value={a.measuredResidue}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setFormAnalytes((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, measuredResidue: val } : item))
                            );
                          }}
                          className="w-full h-8 px-2 rounded-lg bg-surface-container-lowest font-mono text-xs border border-outline-variant/30"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-[10px] text-outline">Demo MRL</label>
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={a.mrlLimit}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setFormAnalytes((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, mrlLimit: val } : item))
                            );
                          }}
                          className="w-full h-8 px-2 rounded-lg bg-surface-container-lowest font-mono text-xs border border-outline-variant/30"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Calculated Compliance Banner */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center justify-between border border-outline-variant/30">
                <div>
                  <span className="text-[10px] uppercase font-bold text-outline block">
                    Calculated Compliance Result
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Automatically derived from entered measurements &amp; demo thresholds
                  </span>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${liveDraftBadge.cls}`}>
                  <span className="material-symbols-outlined text-[16px]">{liveDraftBadge.icon}</span>
                  <span>{liveDraftBadge.label}</span>
                </span>
              </div>

              {testError && (
                <div className="p-3 rounded-xl bg-error-container text-error text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{testError}</span>
                  {testRequiresAuth && (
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

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-container">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTest}
                  className="px-6 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 text-xs font-bold shadow-md flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {savingTest ? 'hourglass_top' : 'save'}
                  </span>
                  <span>{savingTest ? 'Saving...' : 'Save Result & Update Batch'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Configurable Demo MRL Thresholds Modal */}
      {isMrlConfigOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <h3 className="font-headline font-bold text-base text-primary">
                Configure Demonstration MRL Thresholds
              </h3>
              <button onClick={() => setIsMrlConfigOpen(false)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="text-xs text-on-surface-variant py-3">
              These demonstration limits can be tuned to test compliance logic or updated later from official regulatory reference schedules.
            </p>
            <div className="space-y-2.5">
              {demoLimits.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-container-low text-xs">
                  <div>
                    <span className="font-bold text-on-surface">{item.name}</span>
                    <span className="block text-[10px] text-on-surface-variant">{item.compoundClass}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      value={item.mrlLimit}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDemoLimits((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, mrlLimit: val } : d))
                        );
                      }}
                      className="w-24 h-8 px-2 rounded-lg bg-surface-container-lowest font-mono text-xs border border-outline-variant/30"
                    />
                    <span className="text-[11px] text-outline">mg/kg</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setDemoLimits(DEFAULT_DEMO_ANALYTES)}
                className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant text-xs font-bold"
              >
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setIsMrlConfigOpen(false)}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Apply Limits
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NABL Certificate Preview Modal */}
      {isCertModalOpen && activeTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-outline-variant/30">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div>
                <span className="text-[10px] uppercase font-bold text-secondary tracking-wider">
                  NABL Certificate Preview (Demonstration)
                </span>
                <h3 className="font-headline font-bold text-lg text-primary">
                  Analytical Residue Certificate • {activeTest.sampleId}
                </h3>
              </div>
              <button onClick={() => setIsCertModalOpen(false)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-surface-container-low grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-outline block">Batch ID</span>
                  <span className="font-mono font-bold text-primary">{activeTest.batchId}</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block">Overall Status</span>
                  <span className="font-bold text-secondary uppercase">{activeTest.overallStatus.replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block">Crop &amp; Grower</span>
                  <span className="font-semibold text-on-surface">{activeTest.crop} ({activeTest.farmerName})</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block">Target Market</span>
                  <span className="font-semibold text-on-surface">{activeTest.targetMarket}</span>
                </div>
              </div>

              <div className="border border-outline-variant/30 rounded-xl overflow-hidden">
                {activeTest.analytes.map((a, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 border-b last:border-b-0 border-surface-container text-xs"
                  >
                    <span className="font-semibold text-on-surface">{a.name}</span>
                    <span className="font-mono">
                      {a.measuredResidue} / {a.mrlLimit} {a.unit}
                    </span>
                    <span className={`font-bold ${a.isCompliant ? 'text-secondary' : 'text-error'}`}>
                      {a.isCompliant ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-[11px] font-mono text-outline bg-surface-container-low p-2.5 rounded-lg break-all">
                Signed By: {activeTest.testedBy} | Hash: {activeTest.certificateHash}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-surface-container">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-surface-container text-primary text-xs font-bold flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">print</span>
                <span>Print Certificate</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCertModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <VerifiedLabelModal
        isOpen={isVerifyLabelOpen}
        onClose={() => setIsVerifyLabelOpen(false)}
      />
    </div>
  );
};
