import React, { useState, useEffect } from 'react';
import { openAuthModal } from '../components/AuthModal';
import { OdiaVoiceAssistant } from '../components/OdiaVoiceAssistant';
import { PesticideUsageTracker } from '../components/PesticideUsageTracker';
import { PhiTrackerCard } from '../components/PhiTrackerCard';
import { VerifiedLabelModal } from '../components/VerifiedLabelModal';
import { WeatherAlertSection } from '../components/WeatherAlertSection';
import { isSupabaseConfigured } from '../lib/supabase';
import { calculateBatchPhiSummary } from '../services/phi';
import { store } from '../services/store';
import {
  CropBatch,
  Farm,
  PesticideApplication,
  ResidueTest,
  SprayAuditEntry,
  UserProfile,
  VerifiedPesticideLabel,
  WeatherPreference,
} from '../types';
import { SprayRecordModal } from '../components/SprayRecordModal';
import { QRScannerModal } from '../components/QRScannerModal';

interface FarmerPortalPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const FarmerPortalPage: React.FC<FarmerPortalPageProps> = ({ onNavigate }) => {
  const [farms, setFarms] = useState<Farm[]>(store.getFarms());
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [pesticides, setPesticides] = useState<PesticideApplication[]>(store.getPesticides());
  const [tests, setTests] = useState<ResidueTest[]>(store.getTests());
  const [verifiedLabels, setVerifiedLabels] = useState<VerifiedPesticideLabel[]>(store.getPesticideLabels());
  const [auditHistory, setAuditHistory] = useState<SprayAuditEntry[]>(store.getAuditHistory());
  const [profile, setProfile] = useState<UserProfile | null>(store.getProfile());
  const [savedWeatherCoord, setSavedWeatherCoord] = useState<WeatherPreference | null>(
    store.getWeatherPreference()
  );
  const [isLiveSupabase, setIsLiveSupabase] = useState<boolean>(store.isUsingLiveSupabase());
  const [syncLoading, setSyncLoading] = useState<boolean>(store.isLoading());
  const [syncError, setSyncError] = useState<string | null>(store.getSyncError());
  const [lang, setLang] = useState<'en' | 'or'>(store.getLanguage());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [isVerifyLabelOpen, setIsVerifyLabelOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PesticideApplication | null>(null);
  const [viewingRecord, setViewingRecord] = useState<PesticideApplication | null>(null);
  const [auditRecord, setAuditRecord] = useState<PesticideApplication | null>(null);
  const [safetyCheckModalOpen, setSafetyCheckModalOpen] = useState(false);
  const [earningsModalOpen, setEarningsModalOpen] = useState(false);
  const [voiceTriggerCount, setVoiceTriggerCount] = useState(0);
  const [spraySuccessMsg, setSpraySuccessMsg] = useState<string | null>(null);

  // Spray History Table Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cropFilter, setCropFilter] = useState('all');
  const [pesticideFilter, setPesticideFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    return store.subscribe(() => {
      setFarms(store.getFarms());
      setBatches(store.getBatches());
      setPesticides(store.getPesticides());
      setTests(store.getTests());
      setVerifiedLabels(store.getPesticideLabels());
      setAuditHistory(store.getAuditHistory());
      setProfile(store.getProfile());
      setSavedWeatherCoord(store.getWeatherPreference());
      setIsLiveSupabase(store.isUsingLiveSupabase());
      setSyncLoading(store.isLoading());
      setSyncError(store.getSyncError());
      setLang(store.getLanguage());
    });
  }, []);

  const handleDeleteRecord = (id: string) => {
    if (isLiveSupabase) {
      alert('Audited Supabase spray records cannot be deleted. Click Edit to update the record while preserving the original snapshot in Audit History.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this preview spray record?')) {
      store.deletePesticide(id);
    }
  };

  const handleVoiceQuery = () => {
    setVoiceTriggerCount((c) => c + 1);
  };

  const uniqueCrops = Array.from(new Set(pesticides.map((p) => p.cropName).filter(Boolean)));
  const uniquePesticides = Array.from(new Set(pesticides.map((p) => p.productName).filter(Boolean)));

  const filteredPesticides = pesticides.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.cropName.toLowerCase().includes(q) ||
      p.productName.toLowerCase().includes(q) ||
      p.activeIngredient.toLowerCase().includes(q) ||
      p.fieldName.toLowerCase().includes(q) ||
      p.farmName.toLowerCase().includes(q) ||
      (p.batchId || '').toLowerCase().includes(q);

    const matchesCrop = cropFilter === 'all' || p.cropName === cropFilter;
    const matchesPest = pesticideFilter === 'all' || p.productName === pesticideFilter;
    const matchesFrom = !dateFrom || p.applicationDate >= dateFrom;
    const matchesTo = !dateTo || p.applicationDate <= dateTo;

    return matchesSearch && matchesCrop && matchesPest && matchesFrom && matchesTo;
  });

  const displayName = profile?.fullName || (isLiveSupabase ? 'Registered Farmer' : 'Bikash Pradhan');
  const displayFarmerId = profile?.farmerCode || 'OD-KND-9021';
  const displayDistrict = profile?.district || 'Kandhamal';

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      {/* Top Accessibility Announcement & Toll-free IVR Bar */}
      <div className="w-full bg-surface-container border-b border-surface-container-high py-2.5 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-on-surface">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[16px]">support_agent</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="font-label text-xs sm:text-sm text-primary font-bold">
                {lang === 'en' ? 'Farmer Helpline / କୃଷକ ସହାୟତା:' : 'କୃଷକ ସହାୟତା / Farmer Helpline:'}
              </span>
              <span className="font-body text-xs text-on-surface-variant font-medium">
                Toll-Free 1800-ODIA-FARM (1800-634-23276) • ସକାଳ ୭ଟାରୁ ସନ୍ଧ୍ୟା ୮ଟା
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleVoiceQuery}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-xs bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary"
            >
              <span className="material-symbols-outlined text-[16px] text-tertiary">mic</span>
              <span>ଓଡ଼ିଆରେ କୁହନ୍ତୁ (Voice Query)</span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-tertiary" />
              </span>
            </button>
            <span className="text-outline-variant text-xs">|</span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-secondary">
              <span className="material-symbols-outlined text-[16px]">signal_cellular_alt</span>
              <span>Offline Sync: Ready</span>
            </span>
          </div>
        </div>
      </div>

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-6">
        {/* Supabase Sync / Auth Status Banner */}
        {isSupabaseConfigured && (
          <div
            className={`px-4 py-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
              isLiveSupabase
                ? 'bg-secondary-fixed/50 border-secondary/30 text-on-secondary-fixed'
                : 'bg-tertiary-fixed/50 border-tertiary/30 text-on-tertiary-fixed'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">
                {syncLoading ? 'sync' : isLiveSupabase ? 'cloud_done' : 'cloud_off'}
              </span>
              <span>
                {syncLoading
                  ? 'Syncing farm, batch, and spray records with Supabase...'
                  : isLiveSupabase
                    ? `Connected to Supabase RLS (${profile?.farmerCode || displayFarmerId}) • All changes saved permanently`
                    : 'Preview Mode: Sign in with your Supabase account to save farms, crop batches, spray records, and audit logs permanently.'}
              </span>
            </div>
            {!isLiveSupabase ? (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold self-start sm:self-auto"
              >
                Sign In / Register
              </button>
            ) : (
              <button
                type="button"
                onClick={() => store.refreshFromSupabase()}
                className="px-3 py-1 rounded-xl bg-surface-container-lowest text-primary text-xs font-bold border border-outline-variant/30 self-start sm:self-auto"
              >
                Refresh Data
              </button>
            )}
          </div>
        )}

        {syncError && (
          <div className="px-4 py-3 rounded-2xl bg-error-container text-error text-xs font-semibold flex items-center justify-between gap-2">
            <span>Supabase Error: {syncError}</span>
            <button type="button" onClick={() => store.clearSyncError()} className="underline font-bold">
              Dismiss
            </button>
          </div>
        )}

        {spraySuccessMsg && (
          <div className="px-4 py-3 rounded-2xl bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>{spraySuccessMsg}</span>
            </span>
            <button type="button" onClick={() => setSpraySuccessMsg(null)} className="underline font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* 1. Welcoming Hero Banner & Active Plots */}
        <section className="relative bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 overflow-hidden">
          <div className="absolute -top-16 -right-16 w-96 h-96 rounded-full bg-primary-fixed/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 left-1/3 w-80 h-80 rounded-full bg-tertiary-fixed/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-surface-container">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-xs font-bold mb-1">
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>ପ୍ରମାଣିତ ଜୈବିକ ଚାଷୀ / Certified GI Farmer</span>
                </div>
                <h1 className="font-headline text-3xl sm:text-4xl text-primary font-bold tracking-tight">
                  {lang === 'en' ? `Namaste, ${displayName}!` : `ନମସ୍କାର, ${displayName}!`}
                </h1>
                <p className="font-body text-xs sm:text-sm text-on-surface-variant max-w-2xl">
                  Digital farm ledger for {displayDistrict} District. Record farm boundaries, crop batches, and pesticide applications with audit trail preservation.
                </p>
              </div>

              {/* Farmer Profile Badges */}
              <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-surface-container text-primary font-label text-xs font-bold shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">badge</span>
                  <span>FARMER ID: <strong>{displayFarmerId}</strong></span>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-surface-container-low text-secondary font-label text-xs font-semibold">
                  <span className="material-symbols-outlined text-[18px]">nature_people</span>
                  <span>{displayDistrict} Horticulture Corridor</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary-container/60 text-on-secondary-container font-label text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[16px]">link</span>
                  <span>{isLiveSupabase ? 'Supabase RLS Linked' : 'Local Preview Mode'}</span>
                </div>
              </div>
            </div>

            {/* Registered Plots Overview Tiles */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-label text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">grid_view</span>
                  ଚଳିତ ଋତୁ ଫସଲ ସ୍ଥିତି / Active Seasonal Plots ({farms.length} Registered)
                </span>
                <button
                  onClick={() => onNavigate('farms')}
                  className="font-label text-xs text-primary font-bold hover:underline"
                >
                  Manage on Cadastral Map &rarr;
                </button>
              </div>

              {farms.length === 0 ? (
                <div className="p-6 rounded-2xl bg-surface-container-low/70 border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-on-surface-variant">
                    No farms registered in your Supabase account yet. Register a farm plot and polygon boundary to start logging crop batches and spray records.
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('farms')}
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold self-start sm:self-auto"
                  >
                    + Register First Farm
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {farms.slice(0, 4).map((farm) => {
                    const farmSprays = pesticides.filter((p) => p.farmId === farm.id || p.farmDbId === farm.dbId);
                    const hasWait = farmSprays.some((p) => p.phiStatus === 'Waiting Period');
                    const hasUnverified = farmSprays.some((p) => p.phiStatus === 'Needs Verification');

                    return (
                      <div
                        key={farm.id}
                        className="bg-surface-container-low/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-outline-variant/20 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-tertiary-fixed flex items-center justify-center flex-shrink-0 text-tertiary">
                            <span className="material-symbols-outlined text-[28px]">spa</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-headline font-bold text-sm text-primary">{farm.name}</h3>
                              <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label text-[10px] font-bold">
                                {farm.district}
                              </span>
                            </div>
                            <p className="font-body text-xs text-on-surface-variant mt-0.5">
                              {farm.village} • <strong>{farm.areaHa} Ha</strong> • {farm.primaryCrop}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-start sm:items-end gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-bold ${
                              hasWait
                                ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                : hasUnverified
                                  ? 'bg-surface-container text-on-surface-variant'
                                  : 'bg-secondary-fixed text-on-secondary-fixed'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">timelapse</span>
                            {hasWait
                              ? 'Waiting Period'
                              : hasUnverified
                                ? 'Needs Verification'
                                : farmSprays.length === 0
                                  ? 'No Sprays Logged'
                                  : 'Harvest Date Reached'}
                          </span>
                          <span className="font-body text-[11px] text-on-surface-variant">
                            {farmSprays.length} spray record(s)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. Urgent Advisory / Smart Safety Task Banner */}
        <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-outline-variant/30 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center flex-shrink-0 shadow-xs mt-1">
                <span className="material-symbols-outlined text-[28px]">notification_important</span>
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-tertiary-container text-on-tertiary font-label text-[10px] uppercase font-bold tracking-wide">
                    ଜରୁରୀ ପଦକ୍ଷେପ / High Priority Advisory
                  </span>
                  <span className="font-label text-xs text-primary font-bold">
                    Plot #84A: Entering Pre-Harvest Interval (PHI)
                  </span>
                </div>
                <p className="font-body text-xs sm:text-sm text-on-surface">
                  Your <strong>Kandhamal Organic Turmeric</strong> is entering its statutory zero-application window for EU export clearance.
                  <strong> Do not apply any synthetic or chemical inputs.</strong> Organic bio-inputs only.
                </p>
                <p className="font-body text-xs text-on-surface-variant">
                  Free NABL certified geo-tagged soil &amp; rhizome tissue collection is ready for booking at zero cost to farmer.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto flex-shrink-0">
              <button
                onClick={() => onNavigate('lab')}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-bold hover:bg-primary-container shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">science</span>
                <span>Book NABL Sample Visit</span>
              </button>
              <button
                onClick={() => setSafetyCheckModalOpen(true)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container text-primary font-label text-xs font-bold hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">menu_book</span>
                <span>PHI Safe Guide (Odia)</span>
              </button>
            </div>
          </div>
        </section>

        {/* 3. The 6 Main High-Contrast Farmer Action Tiles */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-xl text-primary font-bold tracking-tight">
                ମୁଖ୍ୟ କାର୍ଯ୍ୟାବଳୀ / Main Farmer Operations
              </h2>
              <p className="font-body text-xs text-on-surface-variant">
                Touch-friendly tools designed for rapid one-tap logging and compliance verification.
              </p>
            </div>
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container font-label text-xs font-bold text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-secondary">touch_app</span>
              Simplified UI v2.4
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Action 1: Record Spray */}
            <div
              onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-secondary-fixed text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">water_drop</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container font-label text-[11px] text-on-surface-variant font-bold">
                    3 Steps • 60s
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୧ / Action 01
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    Record Spray / ଔଷଧ ସ୍ପ୍ରେ ରେକର୍ଡ
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Log organic neem oil, Jeevamrutha, or bio-fungicide application in 60 seconds with offline sync.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-primary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">history</span>
                  {pesticides[0]
                    ? `Last: ${pesticides[0].applicationDate} (${pesticides[0].productName})`
                    : 'No spray records yet'}
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>Open Form</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 2: Check Crop Safety */}
            <div
              onClick={() => setSafetyCheckModalOpen(true)}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">verified_user</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container text-primary font-label text-[11px] font-bold">
                    {pesticides.some((p) => p.phiStatus === 'Needs Verification')
                      ? 'Needs Verification'
                      : pesticides.some((p) => p.phiStatus === 'Waiting Period')
                        ? 'Waiting Period'
                        : 'Lab Required'}
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୨ / Action 02
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    Check Crop Safety / ଫସଲ ସୁରକ୍ଷା ଯାଞ୍ଚ
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Review verified pesticide label requirements and NABL laboratory residue testing steps before harvest.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-secondary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">science</span>
                  PHI does not guarantee MRL
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>View Guide</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 3: Harvest Countdown & PHI */}
            <div
              onClick={() => document.getElementById('phi-tracker-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center group-hover:bg-tertiary group-hover:text-on-tertiary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">event_upcoming</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container text-primary font-label text-[11px] font-bold">
                    {(() => {
                      const summaries = batches.map((b) => calculateBatchPhiSummary(b, pesticides, verifiedLabels));
                      if (summaries.some((s) => s.phiStatus === 'Waiting Period')) return 'Waiting Period';
                      if (summaries.some((s) => s.phiStatus === 'Harvest Date Reached')) return 'Harvest Date Reached';
                      return 'Needs Verification';
                    })()}
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୩ / Action 03
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    Harvest Countdown &amp; PHI / ଅମଳ ସମୟ
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Track earliest harvest date and remaining waiting days using verified pesticide label PHI values.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-primary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">timer</span>
                  {batches.length} Crop Batch(es)
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>View PHI Tracker</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 4: My Crops & Plots */}
            <div
              onClick={() => onNavigate('farms')}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">map</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container font-label text-[11px] text-on-surface-variant font-bold">
                    4.2 Ha Total
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୪ / Action 04
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    My Crops &amp; Plots / ମୋ ଫସଲ ଓ ଜମି
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    View registered plots, digital soil health cards, GPS boundary polygons, and rainfall archives.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-secondary">verified</span>
                  Plot #84A Geo-Bound
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>Cadastral Map</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 5: Scan Batch QR */}
            <div
              onClick={() => setIsQRScannerOpen(true)}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">qr_code_scanner</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-surface-container font-label text-[11px] text-on-surface-variant font-bold">
                    Camera Ready
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୫ / Action 05
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    Scan Batch QR / କ୍ୟୁଆର ସ୍କାନ
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Scan jute bags, certified organic bio-fertilizer pouches, or APEDA warehouse digital intake slips.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-primary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">photo_camera</span>
                  Tap to scan
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>Scan Now</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 6: Export Earnings & Receipts */}
            <div
              onClick={() => setEarningsModalOpen(true)}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">currency_rupee</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-[11px] font-bold">
                    +35% Premium
                  </span>
                </div>
                <div>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-wider block">
                    କାର୍ଯ୍ୟ ୬ / Action 06
                  </span>
                  <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors">
                    Export Earnings &amp; Receipts / ରସିଦ ଓ ମୂଲ୍ୟ
                  </h3>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Direct APEDA fair trade guaranteed minimum price of ₹185/kg for Kandhamal GI Turmeric lots.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-secondary">payments</span>
                  Direct DBT Bank Linked
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>Ledger Slips</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3.4 Odia Voice Assistant (Real or-IN Speech Input, TTS & Live Farm Data Queries) */}
        <OdiaVoiceAssistant
          profile={profile}
          farms={farms}
          batches={batches}
          pesticides={pesticides}
          verifiedLabels={verifiedLabels}
          tests={tests}
          savedWeatherCoord={savedWeatherCoord}
          lang={lang}
          externalListenTrigger={voiceTriggerCount}
          onNavigate={onNavigate}
          onScrollToSprays={() => {
            document.getElementById('spray-history-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onScrollToPhi={() => {
            document.getElementById('phi-tracker-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onScrollToWeather={() => {
            document.getElementById('weather-alerts-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />

        {/* 3.45 Odia Weather Alert System (Open-Meteo Live Forecast & Farm Location Preferences) */}
        <WeatherAlertSection
          farms={farms}
          profile={profile}
          weatherPref={savedWeatherCoord}
          lang={lang}
        />

        {/* 3.5 Pre-Harvest Interval (PHI) Tracker */}
        <div id="phi-tracker-section">
          <PhiTrackerCard
            batches={batches}
            pesticides={pesticides}
            verifiedLabels={verifiedLabels}
            canVerifyLabels={
              (profile?.role || store.getRole()) === 'officer' ||
              (profile?.role || store.getRole()) === 'laboratory'
            }
            onInspectBatch={(bId) => onNavigate('passport', bId)}
            onOpenVerifyLabel={() => setIsVerifyLabelOpen(true)}
          />
        </div>

        {/* 3.6 Visual Pesticide Usage Tracker & Timeline */}
        <PesticideUsageTracker
          batches={batches}
          farms={farms}
          pesticides={pesticides}
          verifiedLabels={verifiedLabels}
          recentWarningMessage={spraySuccessMsg}
          onDismissWarning={() => setSpraySuccessMsg(null)}
          onInspectSpray={(s) => setViewingRecord(s)}
        />

        {/* 4. Complete Pesticide Spray History Table, Filters & Audit Trail */}
        <section
          id="spray-history-section"
          className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-surface-container">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                <h3 className="font-headline font-bold text-lg text-primary">
                  Spray History Table &amp; Audit Trail / ସ୍ପ୍ରେ ଇତିହାସ
                </h3>
              </div>
              <p className="font-body text-xs text-on-surface-variant mt-0.5">
                Every spray application and revision snapshot is tracked cleanly. Editing preserves original entries in Audit History.
              </p>
            </div>

            <button
              onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-all self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Record New Spray</span>
            </button>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-surface-container-low/60 p-3.5 rounded-2xl border border-outline-variant/20">
            <div className="md:col-span-4 relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search crop, pesticide, batch, field..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
              >
                <option value="all">All Crops</option>
                {uniqueCrops.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={pesticideFilter}
                onChange={(e) => setPesticideFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
              >
                <option value="all">All Pesticides</option>
                {uniquePesticides.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                title="Spray Date From"
                className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
              />
            </div>

            <div className="md:col-span-2 flex gap-1.5">
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title="Spray Date To"
                className="w-full h-10 px-2.5 rounded-xl bg-surface-container-lowest text-xs border border-outline-variant/30"
              />
              {(searchQuery || cropFilter !== 'all' || pesticideFilter !== 'all' || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCropFilter('all');
                    setPesticideFilter('all');
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="px-2.5 h-10 rounded-xl bg-surface-container text-primary text-xs font-bold flex-shrink-0"
                  title="Clear filters"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Spray History Table */}
          {filteredPesticides.length === 0 ? (
            <div className="text-center py-10 text-xs text-on-surface-variant bg-surface-container-low/40 rounded-2xl">
              {pesticides.length === 0
                ? 'No spray records found yet. Click "Record New Spray" above to add your first entry.'
                : 'No spray records match the selected filters.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant uppercase text-[10px] font-bold">
                    <th className="py-3 px-3 rounded-l-xl">Spray Date &amp; Time</th>
                    <th className="py-3 px-3">Farm &amp; Field</th>
                    <th className="py-3 px-3">Crop &amp; Batch</th>
                    <th className="py-3 px-3">Pesticide &amp; Ingredient</th>
                    <th className="py-3 px-3">Quantity / Dosage / Method</th>
                    <th className="py-3 px-3">PHI Status</th>
                    <th className="py-3 px-3">Audit</th>
                    <th className="py-3 px-3 text-right rounded-r-xl">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container/60">
                  {filteredPesticides.map((pest) => {
                    const rowAudits = auditHistory.filter((a) => a.sprayRecordId === pest.id);
                    const timeStr = pest.sprayDateTime?.includes('T')
                      ? pest.sprayDateTime.split('T')[1].slice(0, 5)
                      : '07:30';

                    return (
                      <tr key={pest.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3 px-3 align-top">
                          <span className="font-bold text-on-surface block">{pest.applicationDate}</span>
                          <span className="text-[11px] font-mono text-outline">{timeStr} IST</span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className="font-semibold text-on-surface block">{pest.farmName}</span>
                          <span className="text-[11px] text-secondary font-medium">
                            Field: {pest.fieldName}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className="font-semibold text-primary block">{pest.cropName}</span>
                          <span className="font-mono text-[10px] text-on-surface-variant">
                            {pest.batchId || 'Unlinked Batch'}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className="font-bold text-on-surface block">{pest.productName}</span>
                          <span className="text-[11px] text-on-surface-variant">{pest.activeIngredient}</span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className="font-bold text-on-surface block">
                            {pest.quantityAmount} {pest.quantityUnit} • {pest.dosage}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">{pest.applicationMethod}</span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              pest.phiStatus === 'Harvest Date Reached'
                                ? 'bg-secondary-fixed text-on-secondary-fixed'
                                : pest.phiStatus === 'Waiting Period'
                                  ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                  : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            {pest.phiStatus}
                          </span>
                          <span className="block text-[10px] text-outline mt-0.5">
                            {pest.earliestHarvestDate ? `Earliest: ${pest.earliestHarvestDate}` : 'Verified label required'}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className="font-mono text-[11px] font-bold text-primary block">
                            Rev {pest.revisionNumber || 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAuditRecord(pest)}
                            className="text-[10px] font-bold text-secondary hover:underline"
                          >
                            {rowAudits.length > 0 ? `${rowAudits.length} History` : 'Audit Log'}
                          </button>
                        </td>
                        <td className="py-3 px-3 align-top text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingRecord(pest)}
                              className="p-1.5 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high"
                              title="View full spray record"
                            >
                              <span className="material-symbols-outlined text-[16px]">visibility</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => { setEditingRecord(pest); setIsModalOpen(true); }}
                              className="p-1.5 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high"
                              title="Edit record (preserves original in audit log)"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAuditRecord(pest)}
                              className="p-1.5 rounded-lg bg-surface-container text-secondary hover:bg-surface-container-high"
                              title="View Audit History"
                            >
                              <span className="material-symbols-outlined text-[16px]">history</span>
                            </button>
                            {!isLiveSupabase && (
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(pest.id)}
                                className="p-1.5 rounded-lg bg-surface-container text-error hover:bg-error-container"
                                title="Delete preview record"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Spray Record Form Modal */}
      <SprayRecordModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRecord(null); }}
        farms={farms}
        initialRecord={editingRecord}
        onSuccess={(msg) => {
          if (msg) {
            setSpraySuccessMsg(msg);
            setTimeout(() => setSpraySuccessMsg(null), 5000);
          }
        }}
      />

      {/* View Spray Record Detail Modal */}
      {viewingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div>
                <span className="font-mono text-[10px] font-bold text-secondary uppercase">
                  Spray Record • Rev {viewingRecord.revisionNumber}
                </span>
                <h3 className="font-headline font-bold text-base text-primary">
                  {viewingRecord.productName}
                </h3>
              </div>
              <button onClick={() => setViewingRecord(null)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-surface-container-low p-4 rounded-2xl">
              <div><span className="text-[10px] text-outline block">Farmer ID</span><strong>{viewingRecord.farmerId}</strong></div>
              <div><span className="text-[10px] text-outline block">Farm / Field</span><strong>{viewingRecord.farmName} ({viewingRecord.fieldName})</strong></div>
              <div><span className="text-[10px] text-outline block">Crop / Batch</span><strong>{viewingRecord.cropName} ({viewingRecord.batchId || 'Unlinked'})</strong></div>
              <div><span className="text-[10px] text-outline block">Active Ingredient</span><strong>{viewingRecord.activeIngredient}</strong></div>
              <div><span className="text-[10px] text-outline block">Quantity &amp; Dosage</span><strong>{viewingRecord.quantityAmount} {viewingRecord.quantityUnit} ({viewingRecord.dosage})</strong></div>
              <div><span className="text-[10px] text-outline block">Method</span><strong>{viewingRecord.applicationMethod}</strong></div>
              <div><span className="text-[10px] text-outline block">Spray Date/Time</span><strong>{viewingRecord.sprayDateTime}</strong></div>
              <div><span className="text-[10px] text-outline block">Expected Harvest</span><strong>{viewingRecord.expectedHarvestDate}</strong></div>
              <div><span className="text-[10px] text-outline block">PHI Status</span><strong>{viewingRecord.phiStatus}</strong></div>
              <div><span className="text-[10px] text-outline block">Earliest Harvest Date</span><strong>{viewingRecord.earliestHarvestDate || 'Needs Verification'}</strong></div>
            </div>

            {viewingRecord.notes && (
              <div className="text-xs text-on-surface-variant bg-surface-container-low p-3 rounded-xl">
                <strong>Notes:</strong> {viewingRecord.notes}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const rec = viewingRecord;
                  setViewingRecord(null);
                  setEditingRecord(rec);
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-surface-container text-primary text-xs font-bold"
              >
                Edit Record
              </button>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Immutable Audit History Modal */}
      {auditRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-2xl w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30 max-h-[88vh] flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div>
                <span className="text-[10px] uppercase font-bold text-secondary tracking-wider">
                  Immutable Audit History (Supabase Trigger Preserved)
                </span>
                <h3 className="font-headline font-bold text-base text-primary">
                  Audit Revisions for {auditRecord.productName} (Current Rev {auditRecord.revisionNumber})
                </h3>
              </div>
              <button onClick={() => setAuditRecord(null)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 text-xs">
              {/* Current Record */}
              <div className="p-4 rounded-2xl bg-secondary-fixed/40 border border-secondary/30">
                <div className="flex justify-between font-bold text-primary mb-1">
                  <span>Current Active Record (Revision {auditRecord.revisionNumber})</span>
                  <span>{auditRecord.applicationDate}</span>
                </div>
                <div className="text-on-surface-variant">
                  {auditRecord.productName} ({auditRecord.activeIngredient}) • {auditRecord.quantityAmount} {auditRecord.quantityUnit} ({auditRecord.dosage}) • Method: {auditRecord.applicationMethod} • Field: {auditRecord.fieldName}
                </div>
              </div>

              {auditHistory.filter((a) => a.sprayRecordId === auditRecord.id).length === 0 ? (
                <div className="p-6 text-center text-on-surface-variant bg-surface-container-low rounded-2xl">
                  No edits have been made to this record yet. When edited, the original record snapshot is preserved here automatically.
                </div>
              ) : (
                auditHistory
                  .filter((a) => a.sprayRecordId === auditRecord.id)
                  .map((entry) => {
                    const snap = entry.previousSnapshot;
                    return (
                      <div key={entry.id} className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/30 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-mono text-[10px] font-bold">
                            Prior Snapshot • Rev {entry.revisionNumber} ({entry.action})
                          </span>
                          <span className="text-[11px] font-mono text-outline">
                            Archived: {new Date(entry.changedAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                          <div><strong>Pesticide:</strong> {String(snap.pesticide_name || snap.productName || '—')}</div>
                          <div><strong>Active Ingredient:</strong> {String(snap.active_ingredient || snap.activeIngredient || '—')}</div>
                          <div><strong>Field:</strong> {String(snap.field_name || snap.fieldName || '—')}</div>
                          <div><strong>Quantity:</strong> {String(snap.quantity_amount ?? snap.quantityAmount ?? '—')} {String(snap.quantity_unit || snap.quantityUnit || '')}</div>
                          <div><strong>Dosage:</strong> {String(snap.dosage || '—')}</div>
                          <div><strong>PHI Status:</strong> {String(snap.phi_status || snap.phiStatus || '—')}</div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-surface-container">
              <button
                type="button"
                onClick={() => setAuditRecord(null)}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Close Audit Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanResult={(bId) => onNavigate('passport', bId)}
      />

      {/* Safety Guide Modal */}
      {safetyCheckModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <h3 className="font-headline font-bold text-base text-primary">
                Crop Safety &amp; PHI Standards (ସୁରକ୍ଷା ନିୟମାବଳୀ)
              </h3>
              <button
                onClick={() => setSafetyCheckModalOpen(false)}
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-xs text-on-surface leading-relaxed">
              <div className="p-3 bg-surface-container-low rounded-xl">
                <span className="font-bold text-primary block mb-1">Verified Label Requirement:</span>
                <span>Pre-Harvest Interval (PHI) waiting periods must follow an authorized product label verified in the database. Missing labels show &ldquo;Needs Verification&rdquo;.</span>
              </div>
              <div className="p-3 bg-tertiary-fixed/40 rounded-xl">
                <span className="font-bold text-tertiary block mb-1">PHI vs Laboratory MRL Compliance:</span>
                <span>Completing a PHI waiting interval lowers expected residue risk, but does not by itself guarantee MRL laboratory compliance.</span>
              </div>
            </div>
            <button
              onClick={() => setSafetyCheckModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Earnings Modal */}
      {earningsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-md w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <h3 className="font-headline font-bold text-base text-primary">
                Direct Export Fair Trade Pricing (ମୂଲ୍ୟ ଓ ରସିଦ)
              </h3>
              <button
                onClick={() => setEarningsModalOpen(false)}
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-xs">
              <div className="p-4 bg-surface-container-low rounded-2xl flex justify-between items-center">
                <span>Standard Mandi Rate:</span>
                <span className="line-through text-outline">₹120 / kg</span>
              </div>
              <div className="p-4 bg-secondary-fixed rounded-2xl flex justify-between items-center text-on-secondary-fixed font-bold">
                <span>AgriTrace Verified GI Rate:</span>
                <span className="text-base text-primary">₹185 / kg (+54%)</span>
              </div>
              <div className="text-[11px] text-on-surface-variant leading-relaxed">
                Guaranteed Direct Benefit Transfer (DBT) directly into State Bank of India account linked to Krushak Odisha ID #KRO-88219.
              </div>
            </div>
            <button
              onClick={() => setEarningsModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}
      {/* Verified Pesticide Label PHI Modal */}
      <VerifiedLabelModal
        isOpen={isVerifyLabelOpen}
        onClose={() => setIsVerifyLabelOpen(false)}
        onSuccess={() => {
          setSpraySuccessMsg('Verified pesticide label PHI saved. Matching spray timelines updated.');
          setTimeout(() => setSpraySuccessMsg(null), 5000);
        }}
      />
    </div>
  );
};
