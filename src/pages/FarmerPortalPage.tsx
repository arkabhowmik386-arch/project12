import React, { useState, useEffect } from 'react';
import { store } from '../services/store';
import { Farm, PesticideApplication } from '../types';
import { SprayRecordModal } from '../components/SprayRecordModal';
import { QRScannerModal } from '../components/QRScannerModal';

interface FarmerPortalPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const FarmerPortalPage: React.FC<FarmerPortalPageProps> = ({ onNavigate }) => {
  const [farms, setFarms] = useState<Farm[]>(store.getFarms());
  const [pesticides, setPesticides] = useState<PesticideApplication[]>(store.getPesticides());
  const [lang, setLang] = useState<'en' | 'or'>(store.getLanguage());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PesticideApplication | null>(null);
  const [safetyCheckModalOpen, setSafetyCheckModalOpen] = useState(false);
  const [earningsModalOpen, setEarningsModalOpen] = useState(false);
  const [voiceQueryActive, setVoiceQueryActive] = useState(false);

  useEffect(() => {
    return store.subscribe(() => {
      setFarms(store.getFarms());
      setPesticides(store.getPesticides());
      setLang(store.getLanguage());
    });
  }, []);

  const handleDeleteRecord = (id: string) => {
    if (window.confirm('Are you sure you want to delete this spray record?')) {
      store.deletePesticide(id);
    }
  };

  const handleVoiceQuery = () => {
    setVoiceQueryActive(true);
    setTimeout(() => {
      setVoiceQueryActive(false);
      alert('ଓଡ଼ିଆ କୃଷକ ସହାୟକ: "ଆପଣଙ୍କ ହଳଦୀ କ୍ଷେତରେ ଆଗାମୀ ୧୪ ଦିନ ଯାଏଁ କୌଣସି ରାସାୟନିକ ସ୍ପ୍ରେ କରନ୍ତୁ ନାହିଁ। ଅମଳ ସୁରକ୍ଷିତ ଅଛି।" (Advisory: Do not apply chemical spray for next 14 days. Harvest is completely safe)');
    }, 1200);
  };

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
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-xs ${
                voiceQueryActive
                  ? 'bg-tertiary text-on-tertiary animate-pulse'
                  : 'bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary'
              }`}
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
                  {lang === 'en' ? 'Namaste, Bikash Pradhan!' : 'ନମସ୍କାର, ବିକାଶ ପ୍ରଧାନ!'}
                  <span className="block font-headline text-lg sm:text-xl text-on-surface font-semibold tracking-normal mt-1">
                    {lang === 'en' ? 'ନମସ୍କାର, ବିକାଶ ପ୍ରଧାନ' : 'Namaste, Bikash Pradhan'}
                  </span>
                </h1>
                <p className="font-body text-xs sm:text-sm text-on-surface-variant max-w-2xl">
                  Welcome to your digital farm ledger. Your verified plots in Daringbadi highland corridor are compliant with EU Organic &amp; APEDA residue protocols.
                </p>
              </div>

              {/* Farmer Profile Badges */}
              <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-surface-container text-primary font-label text-xs font-bold shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">badge</span>
                  <span>FARMER ID: <strong>OD-KND-9021</strong></span>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-surface-container-low text-secondary font-label text-xs font-semibold">
                  <span className="material-symbols-outlined text-[18px]">nature_people</span>
                  <span>Daringbadi Hill Organic SHG (Kandhamal)</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary-container/60 text-on-secondary-container font-label text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[16px]">link</span>
                  <span>Krushak Odisha Portal Linked (#KRO-88219)</span>
                </div>
              </div>
            </div>

            {/* Registered Plots Overview Tiles */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-label text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">grid_view</span>
                  ଚଳିତ ଋତୁ ଫସଲ ସ୍ଥିତି / Active Seasonal Plots (2 Registered)
                </span>
                <button
                  onClick={() => onNavigate('farms')}
                  className="font-label text-xs text-primary font-bold hover:underline"
                >
                  View on Cadastral Map &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Plot 1 */}
                <div className="bg-surface-container-low/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-outline-variant/20 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-tertiary-fixed flex items-center justify-center flex-shrink-0 text-tertiary">
                      <span className="material-symbols-outlined text-[28px]">spa</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-headline font-bold text-sm text-primary">Kandhamal Organic Haldi</h3>
                        <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary font-label text-[10px] font-bold">
                          GI Registered
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">
                        Plot #84A (Badapanga) • <strong>2.4 Hectares</strong> • Curcumin target &gt; 5.2%
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end gap-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-[11px] font-bold">
                      <span className="material-symbols-outlined text-[14px]">timelapse</span>
                      Safe for Harvest
                    </span>
                    <span className="font-body text-[11px] text-on-surface-variant">Zero Chemical Detected</span>
                  </div>
                </div>

                {/* Plot 2 */}
                <div className="bg-surface-container-low/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-outline-variant/20 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-secondary-fixed flex items-center justify-center flex-shrink-0 text-secondary">
                      <span className="material-symbols-outlined text-[28px]">coffee</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-headline font-bold text-sm text-primary">Koraput Shaded Arabica</h3>
                        <span className="px-2 py-0.5 rounded-full bg-secondary text-on-secondary font-label text-[10px] font-bold">
                          GI Tagged
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">
                        Plot #12B (Elevation 980m) • <strong>1.8 Hectares</strong> • High Altitude
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end gap-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label text-[11px] font-bold">
                      <span className="material-symbols-outlined text-[14px]">lock_clock</span>
                      PHI Lockout: 4d Left
                    </span>
                    <span className="font-body text-[11px] text-on-surface-variant">Bio-Trichoderma Spray</span>
                  </div>
                </div>
              </div>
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
                  Last: 15 Jan (Neem Oil)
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
                  <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-[11px] font-bold">
                    100% Safe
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
                    Instant algorithm validation against EU, UK, and Japanese Maximum Residue Limits (MRL).
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-secondary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  All limits passed
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>View Report</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </span>
              </div>
            </div>

            {/* Action 3: Harvest Countdown & PHI */}
            <div
              onClick={() => onNavigate('dashboard')}
              className="group bg-surface-container-lowest rounded-3xl p-6 shadow-sm hover:shadow-lg transition-all cursor-pointer border border-outline-variant/30 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center group-hover:bg-tertiary group-hover:text-on-tertiary transition-colors">
                    <span className="material-symbols-outlined text-[30px]">event_upcoming</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label text-[11px] font-bold">
                    Clean Window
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
                    Track exact safe harvest window to guarantee zero pesticide quarantine at port export docks.
                  </p>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-surface-container flex items-center justify-between">
                <span className="text-xs text-primary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">timer</span>
                  14 Days Clean
                </span>
                <span className="inline-flex items-center gap-1 font-label text-xs text-primary font-bold">
                  <span>Inspect Timeline</span>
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

        {/* 4. Complete Pesticide & Spray Application History Timeline */}
        <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm border border-outline-variant/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-surface-container">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                <h3 className="font-headline font-bold text-lg text-primary">
                  Spray History &amp; Pre-Harvest Log / ସ୍ପ୍ରେ ଇତିହାସ
                </h3>
              </div>
              <p className="font-body text-xs text-on-surface-variant mt-0.5">
                All records stored with cryptographic timestamp and verified safety interval.
              </p>
            </div>

            <button
              onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Record New Spray</span>
            </button>
          </div>

          <div className="mt-6 space-y-4">
            {pesticides.length === 0 ? (
              <div className="text-center py-8 text-xs text-on-surface-variant">
                No spray applications recorded yet. Click above to log your first organic application.
              </div>
            ) : (
              pesticides.map((pest) => (
                <div
                  key={pest.id}
                  className="p-4 sm:p-5 rounded-2xl bg-surface-container-low flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-outline-variant/20 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary flex-shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-[20px]">water_drop</span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-headline font-bold text-sm text-on-surface">
                          {pest.productName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            pest.isSafeForHarvest
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : 'bg-tertiary-fixed text-on-tertiary-fixed'
                          }`}
                        >
                          {pest.isSafeForHarvest ? 'Safe For Harvest' : 'PHI Lockout Active'}
                        </span>
                      </div>
                      <div className="font-body text-xs text-on-surface-variant mt-1">
                        Active Ingredient: <strong>{pest.activeIngredient}</strong> • Target Pest: {pest.targetPest}
                      </div>
                      <div className="font-body text-[11px] text-outline mt-0.5">
                        Plot: {pest.farmName} • Volume: {pest.volumeLiters} Liters ({pest.dosage}) • Date: {pest.applicationDate}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => { setEditingRecord(pest); setIsModalOpen(true); }}
                      className="p-2 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high transition-colors text-xs font-semibold"
                      title="Edit spray entry"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteRecord(pest.id)}
                      className="p-2 rounded-xl bg-surface-container text-error hover:bg-error-container transition-colors text-xs font-semibold"
                      title="Delete record"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Spray Record Form Modal */}
      <SprayRecordModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRecord(null); }}
        farms={farms}
        initialRecord={editingRecord}
      />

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
              <div className="p-3 bg-secondary-fixed/50 rounded-xl">
                <span className="font-bold text-secondary block mb-1">Neem Bio-Extract (3000 PPM):</span>
                <span>Minimum 3 days statutory waiting time before harvesting. Completely safe for export to EU.</span>
              </div>
              <div className="p-3 bg-surface-container-low rounded-xl">
                <span className="font-bold text-primary block mb-1">Jeevamrutha Ferment:</span>
                <span>Zero pre-harvest waiting interval. Can be applied continuously for soil microbial vitality.</span>
              </div>
              <div className="p-3 bg-tertiary-fixed/40 rounded-xl">
                <span className="font-bold text-tertiary block mb-1">Trichoderma Viride Bio-Fungicide:</span>
                <span>Requires 7-14 days pre-harvest degradation period before batch testing at NABL lab.</span>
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
    </div>
  );
};
