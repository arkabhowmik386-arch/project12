import React, { useEffect, useState } from 'react';
import { openAuthModal } from '../components/AuthModal';
import { store } from '../services/store';
import { CropBatch, Farm, PesticideApplication, PublicCropPassport, ResidueTest } from '../types';
import { CropPassportView } from '../components/CropPassportView';
import { QRScannerModal } from '../components/QRScannerModal';

interface PassportPageProps {
  initialBatchId?: string;
  onNavigate: (path: string, param?: string) => void;
}

function normalizeLookupInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('passport=') || trimmed.includes('batch=')) {
    try {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://local.test/${trimmed.replace(/^\//, '')}`);
      return (url.searchParams.get('passport') || url.searchParams.get('batch') || trimmed).trim();
    } catch {
      // Fallback below
    }
  }
  if (trimmed.toLowerCase().startsWith('pub_')) {
    return `pub_${trimmed.slice(4).toLowerCase()}`;
  }
  return trimmed;
}

export const PassportPage: React.FC<PassportPageProps> = ({ initialBatchId, onNavigate }) => {
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [farms, setFarms] = useState<Farm[]>(store.getFarms());
  const [tests, setTests] = useState<ResidueTest[]>(store.getTests());
  const [pesticides, setPesticides] = useState<PesticideApplication[]>(store.getPesticides());

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    initialBatchId || store.getBatches()[0]?.publicPassportId || store.getBatches()[0]?.batchId || ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    initialBatchId || store.getBatches()[0]?.batchId || ''
  );
  const [publicPassport, setPublicPassport] = useState<PublicCropPassport | null>(null);
  const [loadingPublicPassport, setLoadingPublicPassport] = useState(false);
  const [publicLookupError, setPublicLookupError] = useState<string | null>(null);
  const [verificationSource, setVerificationSource] = useState<'supabase' | 'preview' | undefined>(undefined);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Create New Crop Batch Modal Form State
  const [newBatchId, setNewBatchId] = useState(
    `AT-OD-2026-${String(store.getBatches().length + 1).padStart(3, '0')}`
  );
  const [selectedFarmId, setSelectedFarmId] = useState(store.getFarms()[0]?.id || '');
  const [cropName, setCropName] = useState(store.getFarms()[0]?.primaryCrop || 'Kandhamal Golden Turmeric');
  const [variety, setVariety] = useState('GI Single Origin Organic Super-Grade');
  const [quantityTons, setQuantityTons] = useState<number>(4.5);
  const [plantingDate, setPlantingDate] = useState('2026-06-15');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().split('T')[0]);
  const [processingFacility, setProcessingFacility] = useState('GI Certified Solar Dehydration Unit #04, Phulbani');
  const [portOfExport, setPortOfExport] = useState('Visakhapatnam Freight Corridor (Vizag Port)');
  const [grade, setGrade] = useState('Export AAA');
  const [linkedPestIds, setLinkedPestIds] = useState<string[]>([]);
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  useEffect(() => {
    return store.subscribe(() => {
      setBatches(store.getBatches());
      setFarms(store.getFarms());
      setTests(store.getTests());
      setPesticides(store.getPesticides());
    });
  }, []);

  useEffect(() => {
    if (initialBatchId) {
      const normalized = normalizeLookupInput(initialBatchId);
      setSelectedBatchId(normalized);
      setSearchQuery(normalized);
    }
  }, [initialBatchId]);

  const activeBatch = batches.find((b) => {
    const q = selectedBatchId.trim().toLowerCase();
    return (
      b.batchId.toLowerCase() === q ||
      b.id.toLowerCase() === q ||
      (b.publicPassportId && b.publicPassportId.toLowerCase() === q) ||
      (b.passportId && b.passportId.toLowerCase() === q)
    );
  });

  useEffect(() => {
    let cancelled = false;
    const lookup = selectedBatchId.trim();
    if (!lookup) {
      setPublicPassport(null);
      setPublicLookupError(null);
      setLoadingPublicPassport(false);
      return;
    }

    setLoadingPublicPassport(true);
    setPublicLookupError(null);

    store.fetchPublicPassportAsync(lookup).then((res) => {
      if (cancelled) return;
      setLoadingPublicPassport(false);
      if (res.ok && res.data) {
        setPublicPassport(res.data);
        setVerificationSource(res.source);
        setPublicLookupError(null);
      } else {
        setPublicPassport(null);
        setVerificationSource(res.source);
        setPublicLookupError(res.error || null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedBatchId, batches]);

  const activeFarm = activeBatch ? farms.find((f) => f.id === activeBatch.farmId || f.dbId === activeBatch.farmDbId) : undefined;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeLookupInput(searchQuery);
    if (!cleaned) {
      setSelectedBatchId('');
      return;
    }
    const q = cleaned.toLowerCase();
    const found = batches.find(
      (b) =>
        b.batchId.toLowerCase() === q ||
        (b.publicPassportId && b.publicPassportId.toLowerCase() === q) ||
        b.batchId.toLowerCase().includes(q) ||
        b.cropName.toLowerCase().includes(q)
    );
    setSelectedBatchId(found ? found.publicPassportId || found.batchId : cleaned);
  };

  const handleOpenCreateModal = () => {
    const currentFarms = store.getFarms();
    const defaultFarm = currentFarms[0];
    setNewBatchId(`AT-OD-2026-${String(batches.length + 1).padStart(3, '0')}`);
    setSelectedFarmId(defaultFarm?.id || '');
    setCropName(defaultFarm?.primaryCrop || 'Kandhamal Golden Turmeric');
    setLinkedPestIds([]);
    setBatchError(null);
    setRequiresAuth(false);
    setIsCreateModalOpen(true);
  };

  const handleFarmChange = (fId: string) => {
    setSelectedFarmId(fId);
    const f = farms.find((item) => item.id === fId);
    if (f) {
      setCropName(f.primaryCrop);
    }
    setLinkedPestIds([]);
  };

  const togglePestSelection = (pestId: string) => {
    setLinkedPestIds((prev) =>
      prev.includes(pestId) ? prev.filter((id) => id !== pestId) : [...prev, pestId]
    );
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBatchError(null);
    setRequiresAuth(false);

    const farm = farms.find((f) => f.id === selectedFarmId) || farms[0];
    if (!farm) {
      setBatchError('Please register a farm first.');
      return;
    }

    const cleanId = newBatchId.trim().toUpperCase() || `AT-OD-2026-${String(batches.length + 1).padStart(3, '0')}`;
    setSavingBatch(true);

    const result = await store.createCropBatchAsync({
      batchId: cleanId,
      farmId: farm.id,
      cropName: cropName.trim() || farm.primaryCrop,
      variety: variety.trim() || 'Odisha Single-Origin Cultivar',
      plantingDate,
      harvestDate,
      quantityTons: Number(quantityTons) || 1.0,
      processingFacility,
      portOfExport,
      grade,
      pesticideApplications: linkedPestIds,
    });

    setSavingBatch(false);

    if (!result.ok || !result.data) {
      setBatchError(result.error || 'Could not create crop batch.');
      setRequiresAuth(Boolean(result.requiresAuth));
      return;
    }

    setIsCreateModalOpen(false);
    setSelectedBatchId(result.data.batchId);
    setSearchQuery(result.data.batchId);
  };

  const farmPesticides = pesticides.filter((p) => p.farmId === selectedFarmId);

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      {/* Top Interactive Traceability Banner & Search Bar */}
      <section className="w-full bg-surface-container-low/80 py-8 border-b border-surface-container">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 mb-3 text-xs font-semibold">
            <button onClick={() => onNavigate('home')} className="text-on-surface-variant hover:text-primary">
              Home
            </button>
            <span className="text-outline-variant">/</span>
            <span className="text-primary">Crop Traceability &amp; Digital QR Passport</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-fixed-variant font-label text-xs font-bold mb-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
                <span>Seed-to-Export Traceability Ledger Active</span>
              </div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-4xl text-primary tracking-tight">
                Crop Traceability &amp; Digital Crop Passport
              </h1>
              <p className="font-body text-xs sm:text-sm text-on-surface-variant max-w-3xl mt-1">
                Search any batch ID, scan a verified QR code, or create a new crop batch to generate a live scannable public crop passport.
              </p>
            </div>

            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-label text-xs font-bold shadow-md hover:bg-primary-container transition-all self-start lg:self-auto"
            >
              <span className="material-symbols-outlined text-[18px]">add_box</span>
              <span>Create Crop Batch</span>
            </button>
          </div>

          {/* Search & Scan Card */}
          <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl shadow-md border border-outline-variant/20">
            <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-stretch gap-3">
              <div className="relative flex-1">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter Public ID (pub_...), Batch ID (OD-KND-2025-084), or Crop Name..."
                  className="w-full h-12 pl-12 pr-4 rounded-xl bg-surface text-on-surface font-mono text-xs sm:text-sm border border-outline-variant/30 focus:bg-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-primary-container text-on-primary font-label text-xs font-bold hover:bg-primary shadow-sm transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">manage_search</span>
                  <span>View Passport</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-12 px-4 rounded-xl bg-surface-container text-primary font-label text-xs font-bold hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
                  <span>Scan QR</span>
                </button>
                {selectedBatchId && (
                  <button
                    type="button"
                    onClick={() => setSelectedBatchId('')}
                    className="inline-flex items-center justify-center gap-1.5 h-12 px-4 rounded-xl bg-surface-container-low text-on-surface-variant font-label text-xs font-bold hover:bg-surface-container transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">grid_view</span>
                    <span>All Batches ({batches.length})</span>
                  </button>
                )}
              </div>
            </form>

            {/* Quick Batch Selector Pills */}
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-surface-container">
              <span className="font-label text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-secondary">history</span>
                Registered Batches:
              </span>
              {batches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setSelectedBatchId(b.publicPassportId || b.batchId);
                    setSearchQuery(b.publicPassportId || b.batchId);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    selectedBatchId === b.batchId ||
                    (b.publicPassportId && selectedBatchId === b.publicPassportId)
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      b.status === 'Passport_Issued' || b.status === 'Tested_Compliant' || b.status === 'Export_Cleared'
                        ? 'bg-secondary-fixed'
                        : b.status === 'PHI_Lockout'
                          ? 'bg-harvest'
                          : 'bg-outline'
                    }`}
                  />
                  <span className="font-mono">{b.batchId}</span>
                  <span className="hidden sm:inline opacity-80">• {b.cropName.split('(')[0].trim()}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: Selected Public Crop Passport OR All Batches Directory */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
        {loadingPublicPassport && selectedBatchId && !publicPassport && !activeBatch ? (
          <div className="bg-surface-container-lowest rounded-3xl p-10 text-center border border-outline-variant/30 shadow-sm">
            <span className="material-symbols-outlined text-[36px] text-primary animate-spin block mb-2">
              progress_activity
            </span>
            <h3 className="font-headline font-bold text-base text-primary">
              Verifying Public Crop Passport...
            </h3>
            <p className="text-xs text-on-surface-variant mt-1">
              Querying approved provenance, PHI status, lab report &amp; consignment details for{' '}
              <span className="font-mono font-bold">{selectedBatchId}</span>
            </p>
          </div>
        ) : publicPassport || activeBatch ? (
          <CropPassportView
            publicPassport={publicPassport || undefined}
            batch={activeBatch}
            farm={activeFarm}
            tests={tests}
            pesticides={pesticides}
            isPublicScan={Boolean(initialBatchId) || !activeBatch}
            verificationSource={verificationSource}
            onBack={() => setSelectedBatchId('')}
          />
        ) : (
          <div className="space-y-6">
            {selectedBatchId && (
              <div className="p-5 rounded-2xl bg-tertiary-fixed/50 border border-tertiary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-tertiary text-[24px]">search_off</span>
                  <div>
                    <h3 className="font-headline font-bold text-sm text-on-tertiary-fixed">
                      Public Passport &ldquo;{selectedBatchId}&rdquo; not found or not approved
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      {publicLookupError || 'Verify the QR public identifier (pub_...) or choose a batch below.'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleOpenCreateModal}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold self-start sm:self-auto"
                >
                  + Create Crop Batch
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-xl text-primary">
                Registered Crop Batches ({batches.length})
              </h2>
              <span className="text-xs text-on-surface-variant">
                Click any batch card to open its Public QR Crop Passport
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {batches.map((b) => {
                const test = tests.find((t) => t.batchId === b.batchId || t.id === b.testReportId);
                return (
                  <div
                    key={b.id}
                    onClick={() => {
                      setSelectedBatchId(b.publicPassportId || b.batchId);
                      setSearchQuery(b.publicPassportId || b.batchId);
                    }}
                    className="bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-primary bg-surface-container px-3 py-1 rounded-full">
                          {b.batchId}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            b.status === 'Passport_Issued' || b.status === 'Export_Cleared' || b.status === 'Tested_Compliant'
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : b.status === 'PHI_Lockout'
                                ? 'bg-error-container text-error'
                                : 'bg-tertiary-fixed text-on-tertiary-fixed'
                          }`}
                        >
                          {b.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-headline font-bold text-base text-on-surface leading-snug">
                          {b.cropName}
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">{b.variety}</p>
                        {b.publicPassportId && (
                          <span className="inline-block mt-1.5 font-mono text-[10px] text-secondary bg-surface-container-low px-2 py-0.5 rounded">
                            QR ID: {b.publicPassportId}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-surface-container-low text-xs">
                        <div>
                          <span className="text-[10px] text-outline block">Farm Origin</span>
                          <span className="font-bold text-on-surface truncate block">{b.farmName}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-outline block">District</span>
                          <span className="font-bold text-on-surface">{b.district}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-outline block">Planting / Harvest</span>
                          <span className="font-bold text-primary">{b.plantingDate || b.harvestDate}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-outline block">Residue Test</span>
                          <span className="font-bold text-secondary">
                            {test ? test.overallStatus.replace(/_/g, ' ').toUpperCase() : 'Pending'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-surface-container flex items-center justify-between text-xs font-bold text-primary">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                        <span>Open Public QR Passport</span>
                      </span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanResult={(bId) => {
          setSelectedBatchId(bId);
          setSearchQuery(bId);
        }}
      />

      {/* Create New Crop Batch Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-outline-variant/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">add_box</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-primary">
                    Create Traceable Crop Batch &amp; Mint QR Passport
                  </h3>
                  <span className="text-[11px] text-on-surface-variant">
                    Link registered farm, harvest metadata, and pesticide logs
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

            <form onSubmit={handleCreateBatch} className="space-y-4 pt-4">
              {batchError && (
                <div className="p-3.5 rounded-2xl bg-error-container text-error text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{batchError}</span>
                  {requiresAuth && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreateModalOpen(false);
                        openAuthModal();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold"
                    >
                      Sign In Now
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Unique Batch ID
                  </label>
                  <input
                    type="text"
                    value={newBatchId}
                    onChange={(e) => setNewBatchId(e.target.value)}
                    placeholder="e.g. AT-OD-2026-004"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Registered Farm Plot
                  </label>
                  <select
                    value={selectedFarmId}
                    onChange={(e) => handleFarmChange(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  >
                    {farms.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} — {f.farmerName} ({f.district})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Crop Name
                  </label>
                  <input
                    type="text"
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Cultivar / Variety
                  </label>
                  <input
                    type="text"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Planting Date
                  </label>
                  <input
                    type="date"
                    value={plantingDate}
                    onChange={(e) => setPlantingDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Expected Harvest Date
                  </label>
                  <input
                    type="date"
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Harvest Quantity (MT)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={quantityTons}
                    onChange={(e) => setQuantityTons(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Quality Grade
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option>Export AAA</option>
                    <option>Export AA</option>
                    <option>Specialty Grade 1</option>
                    <option>Organic Standard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Processing / Curing Facility
                  </label>
                  <input
                    type="text"
                    value={processingFacility}
                    onChange={(e) => setProcessingFacility(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Target Export Port
                  </label>
                  <input
                    type="text"
                    value={portOfExport}
                    onChange={(e) => setPortOfExport(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Link Pesticide Records */}
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                  Link Pesticide Application Records ({farmPesticides.length} found for this farm)
                </label>
                {farmPesticides.length === 0 ? (
                  <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
                    No spray applications logged yet for this farm (Zero chemical inputs assumed).
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-surface-container-low">
                    {farmPesticides.map((p) => (
                      <label
                        key={p.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-surface-container-lowest cursor-pointer text-xs hover:bg-surface-container"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={linkedPestIds.includes(p.id)}
                            onChange={() => togglePestSelection(p.id)}
                            className="rounded text-primary"
                          />
                          <div>
                            <span className="font-bold text-on-surface">{p.productName}</span>
                            <span className="block text-[10px] text-on-surface-variant">
                              {p.applicationDate} • {p.activeIngredient}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.phiStatus === 'Harvest Date Reached'
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : 'bg-tertiary-fixed text-on-tertiary-fixed'
                          }`}
                        >
                          {p.phiStatus}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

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
                  disabled={savingBatch}
                  className="px-6 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {savingBatch ? 'sync' : 'qr_code_2'}
                  </span>
                  <span>{savingBatch ? 'Saving Batch...' : 'Create Batch & Generate QR'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
