import React, { useEffect, useState } from 'react';
import { VerifiedLabelModal } from '../components/VerifiedLabelModal';
import { calculateBatchPhiSummary } from '../services/phi';
import { store } from '../services/store';
import { CropBatch, Farm, PesticideApplication, ResidueTest, VerifiedPesticideLabel } from '../types';

interface DashboardPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [farms, setFarms] = useState<Farm[]>(store.getFarms());
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [pesticides, setPesticides] = useState<PesticideApplication[]>(store.getPesticides());
  const [verifiedLabels, setVerifiedLabels] = useState<VerifiedPesticideLabel[]>(store.getPesticideLabels());
  const [tests, setTests] = useState<ResidueTest[]>(store.getTests());

  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [rangeFilter, setRangeFilter] = useState<string>('30');
  const [activeCorridor, setActiveCorridor] = useState<'Kandhamal' | 'Koraput' | 'Rayagada'>('Kandhamal');
  const [pipelineTab, setPipelineTab] = useState<'all' | 'export_ready' | 'phi' | 'lab'>('all');
  const [exportToastOpen, setExportToastOpen] = useState(false);
  const [isVerifyLabelOpen, setIsVerifyLabelOpen] = useState(false);

  useEffect(() => {
    return store.subscribe(() => {
      setFarms(store.getFarms());
      setBatches(store.getBatches());
      setPesticides(store.getPesticides());
      setVerifiedLabels(store.getPesticideLabels());
      setTests(store.getTests());
    });
  }, []);

  const corridorMetadata = {
    Kandhamal: {
      title: 'Kandhamal Highlands Sector (Daringbadi)',
      coords: '20.1431° N, 84.1483° E • Elevation 915m MSL',
      plots: farms.filter((f) => f.district === 'Kandhamal').length,
      primaryCrop: 'Kandhamal Organic Haldi & Ginger',
    },
    Koraput: {
      title: 'Koraput Eastern Ghats Sector (Semiliguda)',
      coords: '18.7070° N, 82.8548° E • Elevation 980m MSL',
      plots: farms.filter((f) => f.district === 'Koraput').length,
      primaryCrop: 'Koraput Shaded Arabica Coffee',
    },
    Rayagada: {
      title: 'Rayagada Tribal Agro-Belt',
      coords: '19.1712° N, 83.4163° E • Elevation 620m MSL',
      plots: farms.filter((f) => f.district === 'Rayagada').length,
      primaryCrop: 'Hill Turmeric & Organic Pulses',
    },
  };

  const filteredBatches = batches.filter((b) => {
    const matchDistrict = districtFilter === 'all' || b.district.toLowerCase() === districtFilter.toLowerCase();
    if (!matchDistrict) return false;
    if (pipelineTab === 'export_ready') {
      return b.status === 'Passport_Issued' || b.status === 'Tested_Compliant' || b.status === 'In_Consignment' || b.status === 'Export_Cleared';
    }
    if (pipelineTab === 'phi') {
      return b.status === 'PHI_Lockout';
    }
    if (pipelineTab === 'lab') {
      return b.status === 'Cultivating';
    }
    return true;
  });

  const verifiedReadyCount = batches.filter(
    (b) =>
      b.status === 'Passport_Issued' ||
      b.status === 'Tested_Compliant' ||
      b.status === 'In_Consignment' ||
      b.status === 'Export_Cleared'
  ).length;
  const phiCount = pesticides.filter((p) => !p.isSafeForHarvest).length;
  const pendingLabCount = batches.filter((b) => !tests.some((t) => t.batchId === b.batchId || t.id === b.testReportId)).length;

  const handleExportDossier = () => {
    const dossier = {
      generatedAt: new Date().toISOString(),
      scope: `${districtFilter.toUpperCase()} • Last ${rangeFilter} Days`,
      summary: {
        registeredFarms: farms.length,
        totalBatches: batches.length,
        verifiedExportReady: verifiedReadyCount,
        pendingLabSamples: pendingLabCount,
        activePhiLockouts: phiCount,
      },
      farms,
      batches,
      tests,
      pesticides,
    };

    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgriTrace_Odisha_Command_Dossier_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setExportToastOpen(true);
    setTimeout(() => setExportToastOpen(false), 3500);
  };

  const totalAreaHa = farms.reduce((sum, f) => sum + f.areaHa, 0);

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col gap-6">
        {/* Executive Command Header */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20">
          <div className="flex flex-col gap-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-primary font-label text-[11px] uppercase tracking-wider font-bold">
                <span className="material-symbols-outlined text-[15px] text-primary">policy</span>
                Odisha Agri-Export Traceability &amp; Compliance System
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-primary inline-block animate-pulse" />
                District Command Hub • Live
              </span>
            </div>
            <h1 className="font-headline font-extrabold text-2xl sm:text-3xl text-on-surface tracking-tight">
              Welcome to AgriTrace Command
            </h1>
            <p className="font-body text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              Real-time officer surveillance across Kandhamal, Koraput, and Rayagada horticultural corridors. Track cadastral plots, Pre-Harvest Intervals (PHI), and export readiness.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px] pointer-events-none">
                explore
              </span>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="pl-9 pr-8 py-2 bg-surface-container-low text-on-surface font-label text-xs font-semibold rounded-xl hover:bg-surface-container transition-colors appearance-none cursor-pointer focus:outline-none shadow-xs border border-outline-variant/20"
              >
                <option value="all">All Districts ({batches.length} Batches)</option>
                <option value="Kandhamal">Kandhamal GI Belt</option>
                <option value="Koraput">Koraput Highlands</option>
                <option value="Rayagada">Rayagada Agro-Corridor</option>
              </select>
            </div>

            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[18px] pointer-events-none">
                calendar_today
              </span>
              <select
                value={rangeFilter}
                onChange={(e) => setRangeFilter(e.target.value)}
                className="pl-9 pr-8 py-2 bg-surface-container-low text-on-surface font-label text-xs font-semibold rounded-xl hover:bg-surface-container transition-colors appearance-none cursor-pointer focus:outline-none shadow-xs border border-outline-variant/20"
              >
                <option value="30">Last 30 Days (Current Season)</option>
                <option value="7">Last 7 Days (Inspection Sprint)</option>
                <option value="90">Rabi Harvest Cycle</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportDossier}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-container text-on-primary font-label text-xs font-bold hover:bg-primary transition-all shadow-sm active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">download_for_offline</span>
              <span>Export Summary Dossier</span>
            </button>
          </div>
        </header>

        {/* Four Primary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            onClick={() => onNavigate('farms')}
            className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Registered GI Farms
              </span>
              <span className="w-9 h-9 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[20px]">agriculture</span>
              </span>
            </div>
            <div>
              <div className="font-display font-extrabold text-4xl text-on-surface leading-none mb-1">
                {farms.length}
              </div>
              <div className="font-headline font-bold text-base text-primary mb-2">Active Mapped Plots</div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-on-surface-variant bg-surface-container-low/70 rounded-lg p-2">
              <span className="text-primary font-bold">{totalAreaHa.toFixed(1)} Ha Mapped</span>
              <span className="text-secondary font-semibold">WGS-84 Polygon Ready</span>
            </div>
          </div>

          <div
            onClick={() => onNavigate('passport')}
            className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Tracked Crop Batches
              </span>
              <span className="w-9 h-9 rounded-xl bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed">
                <span className="material-symbols-outlined text-[20px]">inventory_2</span>
              </span>
            </div>
            <div>
              <div className="font-display font-extrabold text-4xl text-on-surface leading-none mb-1">
                {batches.length}
              </div>
              <div className="font-headline font-bold text-base text-secondary mb-2">Batches in Ledger</div>
            </div>
            <div className="text-[11px] text-on-surface-variant bg-surface-container-low/70 rounded-lg p-2 truncate">
              {batches.reduce((s, b) => s + b.quantityTons, 0).toFixed(1)} MT Total Produce Harvested
            </div>
          </div>

          <div
            onClick={() => onNavigate('exporter')}
            className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Verified Export Ready
              </span>
              <span className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[20px]">verified</span>
              </span>
            </div>
            <div>
              <div className="font-display font-extrabold text-4xl text-on-surface leading-none mb-1">
                {verifiedReadyCount}
              </div>
              <div className="font-headline font-bold text-base text-primary mb-2">Batches Cleared</div>
            </div>
            <div className="flex items-center justify-between text-[11px] bg-surface-container-low/70 rounded-lg p-2">
              <span className="text-primary font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">eco</span> Demo MRL Passed
              </span>
              <span className="text-on-surface-variant font-medium">QR Issued</span>
            </div>
          </div>

          <div
            onClick={() => onNavigate('lab')}
            className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between cursor-pointer hover:translate-y-[-2px] transition-transform"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Pending &amp; PHI Alerts
              </span>
              <span className="w-9 h-9 rounded-xl bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed">
                <span className="material-symbols-outlined text-[20px]">science</span>
              </span>
            </div>
            <div>
              <div className="font-display font-extrabold text-4xl text-on-surface leading-none mb-1">
                {pendingLabCount + phiCount}
              </div>
              <div className="font-headline font-bold text-base text-tertiary mb-2">Action Items</div>
            </div>
            <div className="flex items-center justify-between text-[11px] bg-surface-container-low/70 rounded-lg p-2 text-on-surface-variant">
              <span className="text-tertiary font-bold">{pendingLabCount} Need Lab Test</span>
              <span>{phiCount} PHI Lockout</span>
            </div>
          </div>
        </section>

        {/* Main Command Grid: 7 / 5 Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7 / 12) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Module 1: Regional GI Horticultural Surveillance */}
            <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="material-symbols-outlined text-primary text-[20px]">satellite_alt</span>
                    <h2 className="font-headline font-bold text-lg text-on-surface">
                      Regional GI Horticultural Surveillance
                    </h2>
                  </div>
                  <p className="font-body text-xs text-on-surface-variant">
                    Cadastral Corridor Overlay • High-altitude certified micro-climates
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('farms')}
                  className="inline-flex items-center gap-1.5 self-start bg-surface-container-low hover:bg-surface-container px-3 py-1.5 rounded-full text-xs font-bold text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">map</span>
                  <span>Open Live Leaflet GIS</span>
                </button>
              </div>

              {/* Corridor Selector Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(['Kandhamal', 'Koraput', 'Rayagada'] as const).map((corridor) => (
                  <button
                    key={corridor}
                    type="button"
                    onClick={() => setActiveCorridor(corridor)}
                    className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
                      activeCorridor === corridor
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {corridor} Corridor ({corridorMetadata[corridor].plots} Registered)
                  </button>
                ))}
              </div>

              {/* Stylized Topographical Corridor Viewport */}
              <div className="relative w-full h-[320px] rounded-xl overflow-hidden bg-surface-container-low flex flex-col justify-between p-4 shadow-inner border border-outline-variant/20">
                <div className="absolute inset-0 bg-gradient-to-br from-surface-container-high/40 via-surface-container-low to-surface opacity-90 pointer-events-none" />

                <svg
                  className="absolute inset-0 w-full h-full text-secondary/20 pointer-events-none"
                  preserveAspectRatio="none"
                  viewBox="0 0 600 320"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M0 100 C 150 70, 280 160, 600 95"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M0 190 C 200 220, 350 140, 600 210"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <polygon
                    fill={activeCorridor === 'Kandhamal' ? 'rgba(23, 107, 91, 0.25)' : 'rgba(23, 107, 91, 0.1)'}
                    points="110,60 190,45 240,105 180,145 100,115"
                    stroke="rgba(23, 107, 91, 0.5)"
                    strokeWidth="1.5"
                  />
                  <polygon
                    fill={activeCorridor === 'Koraput' ? 'rgba(233, 161, 91, 0.28)' : 'rgba(233, 161, 91, 0.12)'}
                    points="340,120 435,105 475,170 390,210"
                    stroke="rgba(233, 161, 91, 0.55)"
                    strokeWidth="1.5"
                  />
                  <polygon
                    fill={activeCorridor === 'Rayagada' ? 'rgba(23, 107, 91, 0.25)' : 'rgba(23, 107, 91, 0.1)'}
                    points="210,190 295,175 325,245 245,270"
                    stroke="rgba(23, 107, 91, 0.45)"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="bg-surface-container-lowest/90 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
                    <div>
                      <div className="font-bold text-xs text-on-surface">
                        {corridorMetadata[activeCorridor].title}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {corridorMetadata[activeCorridor].coords}
                      </div>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 bg-surface-container-lowest/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-xs text-[11px] text-secondary font-bold">
                    <span className="material-symbols-outlined text-[15px]">verified_user</span>
                    <span>{corridorMetadata[activeCorridor].primaryCrop}</span>
                  </div>
                </div>

                {/* Interactive Farm Pins from Store */}
                <div className="relative z-10 flex flex-wrap items-center justify-around gap-3 my-auto">
                  {farms.slice(0, 3).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onNavigate('farms')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest hover:bg-primary hover:text-on-primary text-primary text-xs font-bold shadow-md transition-all"
                    >
                      <span className="material-symbols-outlined text-[15px]">eco</span>
                      <span>
                        {f.id}: {f.district} ({f.areaHa} Ha)
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative z-10 bg-surface-container-lowest/95 backdrop-blur-md p-2.5 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" /> Export Ready
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-harvest inline-block" /> Active PHI Lockout
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-outline-variant inline-block" /> Awaiting Lab Test
                    </span>
                  </div>
                  <span className="font-mono text-on-surface-variant">WGS-84 Telemetry Grid</span>
                </div>
              </div>
            </section>

            {/* Module 2: Active Traceability Pipeline Table */}
            <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline font-bold text-lg text-on-surface">
                    Active Traceability Pipeline
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Live registered crop batches synced with spray logs and NABL test outcomes
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl overflow-x-auto">
                  {[
                    { id: 'all', label: `All (${batches.length})` },
                    { id: 'export_ready', label: `Verified (${verifiedReadyCount})` },
                    { id: 'phi', label: `PHI Lockout` },
                    { id: 'lab', label: `Cultivating` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPipelineTab(tab.id as typeof pipelineTab)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        pipelineTab === tab.id
                          ? 'bg-surface-container-lowest text-primary shadow-xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[560px] text-xs">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant uppercase text-[10px] font-bold">
                      <th className="py-2.5 px-3 rounded-l-lg">Batch &amp; Crop</th>
                      <th className="py-2.5 px-3">Farmer &amp; Plot</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Residue Result</th>
                      <th className="py-2.5 px-3 text-right rounded-r-lg">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container/60">
                    {filteredBatches.map((b) => {
                      const test = tests.find((t) => t.batchId === b.batchId || t.id === b.testReportId);
                      return (
                        <tr key={b.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="py-3 px-3">
                            <span className="font-mono font-bold text-primary block">{b.batchId}</span>
                            <span className="text-on-surface-variant">{b.cropName.split('(')[0]}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-on-surface block">{b.farmerName}</span>
                            <span className="text-on-surface-variant">
                              {b.farmName} ({b.district})
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                b.status === 'Passport_Issued' || b.status === 'Tested_Compliant' || b.status === 'Export_Cleared' || b.status === 'In_Consignment'
                                  ? 'bg-secondary-fixed text-on-secondary-fixed'
                                  : b.status === 'PHI_Lockout'
                                    ? 'bg-error-container text-error'
                                    : 'bg-surface-container text-primary'
                              }`}
                            >
                              {b.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {test ? (
                              <div>
                                <span className="font-bold text-secondary block">
                                  {test.overallStatus.replace(/_/g, ' ').toUpperCase()}
                                </span>
                                <span className="text-[10px] text-on-surface-variant">Sample {test.sampleId}</span>
                              </div>
                            ) : (
                              <span className="text-on-surface-variant">Pending NABL Test</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onNavigate('passport', b.batchId)}
                                className="px-2.5 py-1 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high font-bold text-[11px]"
                              >
                                Passport
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate('lab')}
                                className="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container font-bold text-[11px]"
                              >
                                Lab
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (5 / 12) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* PHI Lockout Window Tracker */}
            <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="material-symbols-outlined text-tertiary text-[20px]">timer</span>
                    <h3 className="font-headline font-bold text-base text-on-surface">
                      PHI Harvest Lockout Surveillance
                    </h3>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Preventing premature harvest until bio-input safety intervals clear.
                  </p>
                </div>
                <span className="w-8 h-8 rounded-full bg-tertiary-fixed flex items-center justify-center text-tertiary">
                  <span className="material-symbols-outlined text-[18px]">lock</span>
                </span>
              </div>

              <div className="space-y-3">
                {batches.slice(0, 4).map((b) => {
                  const summary = calculateBatchPhiSummary(b, pesticides, verifiedLabels);
                  const pct =
                    summary.phiStatus === 'Harvest Date Reached'
                      ? 100
                      : summary.phiStatus === 'Waiting Period' && summary.phiDays && summary.phiDays > 0
                        ? Math.max(15, Math.min(92, Math.round(((summary.phiDays - summary.remainingDays) / summary.phiDays) * 100)))
                        : 0;
                  return (
                    <div
                      key={b.id}
                      className={`p-3 rounded-xl flex flex-col gap-2 ${
                        summary.phiStatus === 'Harvest Date Reached'
                          ? 'bg-secondary-fixed/40'
                          : summary.phiStatus === 'Waiting Period'
                            ? 'bg-tertiary-fixed/40 border border-tertiary/20'
                            : 'bg-surface-container-low border border-outline-variant/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-xs text-on-surface block">
                            {b.batchId} • {b.cropName.split('(')[0].trim()}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {summary.lastApplication
                              ? `Last: ${summary.lastApplication.productName} (${summary.lastApplication.applicationDate})`
                              : 'No spray logs recorded'}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                            summary.phiStatus === 'Harvest Date Reached'
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : summary.phiStatus === 'Waiting Period'
                                ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {summary.phiStatus}
                          {summary.phiStatus === 'Waiting Period' ? ` (${summary.remainingDays}d)` : ''}
                        </span>
                      </div>
                      <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            summary.phiStatus === 'Harvest Date Reached'
                              ? 'bg-primary'
                              : summary.phiStatus === 'Waiting Period'
                                ? 'bg-harvest'
                                : 'bg-outline-variant'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-on-surface-variant">
                        Earliest Harvest Date: <strong>{summary.earliestHarvestDate || 'Needs Verification'}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('farmer')}
                  className="py-2.5 px-3 rounded-xl bg-surface-container-low text-primary font-label text-xs font-bold hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">agriculture</span>
                  <span>Spray Logs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsVerifyLabelOpen(true)}
                  className="py-2.5 px-3 rounded-xl bg-secondary-container text-on-secondary-fixed-variant font-label text-xs font-bold hover:bg-secondary-fixed transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Verify Label PHI</span>
                </button>
              </div>
            </section>

            {/* Demo Residue & MRL Overview */}
            <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>
                    <h3 className="font-headline font-bold text-base text-on-surface">
                      Residue Safety &amp; Demo MRL Audit
                    </h3>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Latest tested analyte levels against configurable demo caps
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-surface-container text-primary text-[10px] font-bold">
                  Demo Limits
                </span>
              </div>

              <div className="space-y-3">
                {(tests[0]?.analytes || []).slice(0, 3).map((a, idx) => (
                  <div key={idx} className="p-3 bg-surface-container-low/60 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-on-surface">
                        {a.name} ({a.compoundClass})
                      </span>
                      <span className={`font-bold text-[11px] ${a.isCompliant ? 'text-primary' : 'text-error'}`}>
                        {a.isCompliant ? 'Compliant' : 'Exceeds'}
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${a.isCompliant ? 'bg-primary' : 'bg-error'}`}
                        style={{ width: `${Math.min(100, a.percentageOfLimit)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-on-surface-variant">
                      <span>Measured: {a.measuredResidue} {a.unit}</span>
                      <span>Demo Limit: {a.mrlLimit} {a.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Role Hub Shortcuts */}
            <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col gap-3">
              <h3 className="font-headline font-bold text-base text-on-surface">
                Quick Compliance Navigation
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('farms')}
                  className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-left font-bold text-primary flex items-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">map</span>
                  <span>Farm Boundaries</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('lab')}
                  className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-left font-bold text-primary flex items-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">biotech</span>
                  <span>NABL Toxicology</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('passport')}
                  className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-left font-bold text-primary flex items-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
                  <span>QR Passports</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('exporter')}
                  className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-left font-bold text-primary flex items-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                  <span>Exporter Hub</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Export Dossier Confirmation Toast */}
      {exportToastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-in fade-in">
          <span className="material-symbols-outlined text-sage text-[22px]">task_alt</span>
          <div>
            <div className="font-bold text-xs">Compliance Dossier Exported</div>
            <div className="text-[11px] opacity-80">Downloaded snapshot for {batches.length} tracked batches.</div>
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
