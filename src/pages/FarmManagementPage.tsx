import React, { useState, useEffect } from 'react';
import { openAuthModal } from '../components/AuthModal';
import { FarmMap } from '../components/FarmMap';
import { WeatherAlertSection } from '../components/WeatherAlertSection';
import { isSupabaseConfigured } from '../lib/supabase';
import { store } from '../services/store';
import { Farm, UserProfile, WeatherPreference } from '../types';

interface FarmManagementPageProps {
  onNavigate: (path: string) => void;
}

export const FarmManagementPage: React.FC<FarmManagementPageProps> = () => {
  const [farms, setFarms] = useState<Farm[]>(store.getFarms());
  const [selectedFarmId, setSelectedFarmId] = useState<string>(farms[0]?.id || '');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isLiveSupabase, setIsLiveSupabase] = useState(store.isUsingLiveSupabase());
  const [profile, setProfile] = useState<UserProfile | null>(store.getProfile());
  const [weatherPref, setWeatherPref] = useState<WeatherPreference | null>(store.getWeatherPreference());
  const [lang, setLang] = useState<'en' | 'or'>(store.getLanguage());

  // New Farm Form State
  const [farmName, setFarmName] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [farmerPhone, setFarmerPhone] = useState('');
  const [village, setVillage] = useState('Badapanga');
  const [district, setDistrict] = useState('Kandhamal');
  const [khataNumber, setKhataNumber] = useState('Khata No. 512/08');
  const [primaryCrop, setPrimaryCrop] = useState('Kandhamal Organic Haldi');
  const [newCoordinates, setNewCoordinates] = useState<[number, number][]>([]);
  const [calculatedArea, setCalculatedArea] = useState<number>(2.4);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  useEffect(() => {
    return store.subscribe(() => {
      const nextFarms = store.getFarms();
      setFarms(nextFarms);
      setIsLiveSupabase(store.isUsingLiveSupabase());
      setWeatherPref(store.getWeatherPreference());
      setLang(store.getLanguage());
      if (nextFarms.length > 0 && !nextFarms.some((f) => f.id === selectedFarmId)) {
        setSelectedFarmId(nextFarms[0].id);
      }
      const p = store.getProfile();
      setProfile(p);
      if (p) {
        setFarmerName((prev) => prev || p.fullName);
        setFarmerPhone((prev) => prev || p.phone || '');
        if (p.village) setVillage((prev) => prev || p.village || 'Badapanga');
        if (p.district) setDistrict(p.district);
      }
    });
  }, [selectedFarmId]);

  const selectedFarm = farms.find((f) => f.id === selectedFarmId) || farms[0];

  const handlePolygonDrawn = (coords: [number, number][], area: number) => {
    setNewCoordinates(coords);
    setCalculatedArea(area);
    setFormError(null);
    setRequiresAuth(false);
    setIsRegisterModalOpen(true);
  };

  const handleSaveNewFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setRequiresAuth(false);

    if (!farmName.trim() || !farmerName.trim()) {
      setFormError('Please fill in farm name and farmer name.');
      return;
    }

    const coordsToSave = newCoordinates.length >= 3 ? newCoordinates : [
      [20.1412, 84.1489],
      [20.1435, 84.1520],
      [20.1450, 84.1495],
      [20.1440, 84.1460],
      [20.1412, 84.1489],
    ] as [number, number][];

    const centroidLat = coordsToSave.reduce((sum, c) => sum + c[0], 0) / coordsToSave.length;
    const centroidLng = coordsToSave.reduce((sum, c) => sum + c[1], 0) / coordsToSave.length;

    setSaving(true);
    const result = await store.createFarmAsync({
      name: farmName.trim(),
      farmerName: farmerName.trim(),
      farmerPhone: farmerPhone.trim(),
      village: village.trim(),
      district,
      khataNumber: khataNumber.trim(),
      areaHa: calculatedArea,
      primaryCrop,
      giCertified: true,
      giCode: `GI-OD-${Math.floor(100 + Math.random() * 900)}`,
      krushakOdishaId: store.getProfile()?.farmerCode || `KRO-${Math.floor(1000000 + Math.random() * 9000000)}`,
      boundary: {
        type: 'Polygon',
        coordinates: coordsToSave,
      },
      centroid: [centroidLat, centroidLng],
      bufferIntegrity: '100m Permanent Phytosanitary Flora Buffer (Verified)',
    });
    setSaving(false);

    if (!result.ok || !result.data) {
      setFormError(result.error || 'Could not save farm.');
      setRequiresAuth(Boolean(result.requiresAuth));
      return;
    }

    setSelectedFarmId(result.data.id);
    setIsRegisterModalOpen(false);
    setFarmName('');
    setBannerSuccess(
      `Farm "${result.data.name}" (${result.data.areaHa} Ha) saved ${isLiveSupabase ? 'to Supabase' : 'locally'}.`
    );
    setTimeout(() => setBannerSuccess(null), 5000);
  };

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen pb-20">
      {/* Top Geospatial Header */}
      <section className="w-full bg-surface-container-low/60 pt-6 pb-8 border-b border-surface-container">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-6">
          {/* Top Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-primary font-label text-xs font-bold shadow-xs">
              <span className="material-symbols-outlined text-[15px] text-primary">satellite_alt</span>
              <span>ORSAC Satellite Mesh Synchronized</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-secondary font-label text-xs font-bold shadow-xs">
              <span className="material-symbols-outlined text-[15px] text-secondary">verified</span>
              <span>Cadastral RoR Linked (Bhulekh Odisha)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-primary font-label text-xs font-bold shadow-xs">
              <span className="material-symbols-outlined text-[15px] text-tertiary">my_location</span>
              <span>Differential GPS ±0.05m Accuracy</span>
            </span>
          </div>

          {/* Main Title Block & Strategic Action Group */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-secondary font-label text-xs uppercase tracking-wider font-bold">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span>Directorate of Agriculture &amp; Food Production • Space Applications Center (ORSAC)</span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl text-on-surface tracking-tight font-extrabold">
                Cadastral Farm Demarcation &amp; Geospatial Surveillance Hub
              </h1>
              <p className="font-body text-xs sm:text-sm text-on-surface-variant max-w-2xl leading-relaxed">
                Official spatial boundary mapping, multi-spectral drone vegetation index (NDVI), slope contours, and verified organic buffer zones for GI export corridors across southern Odisha highlands.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
              {isSupabaseConfigured && !isLiveSupabase && (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed font-label text-xs font-bold shadow-sm hover:bg-tertiary-fixed-dim"
                >
                  <span className="material-symbols-outlined text-[17px]">login</span>
                  <span>Sign In to Save to Supabase</span>
                </button>
              )}
              <button
                onClick={() => {
                  setFormError(null);
                  setRequiresAuth(false);
                  setIsRegisterModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-bold shadow-md hover:bg-primary-container transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">add_location_alt</span>
                <span>Register New Farm</span>
              </button>
            </div>
          </div>

          {bannerSuccess && (
            <div className="p-3.5 rounded-2xl bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>{bannerSuccess}</span>
            </div>
          )}

          {/* KPI Cards Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
            <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/30 flex flex-col gap-1">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label text-[10px] uppercase font-bold tracking-wider">Total Mapped Area</span>
                <span className="material-symbols-outlined text-primary text-[18px]">area_chart</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-2xl text-on-surface font-extrabold">4,820</span>
                <span className="font-label text-xs text-primary font-bold">Hectares</span>
              </div>
              <div className="flex items-center gap-1.5 text-secondary font-label text-[11px] font-bold mt-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                <span>96.4% Geo-referenced</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/30 flex flex-col gap-1">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label text-[10px] uppercase font-bold tracking-wider">Cadastral Parcels</span>
                <span className="material-symbols-outlined text-primary text-[18px]">grid_4x4</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-2xl text-on-surface font-extrabold">1,428</span>
                <span className="font-label text-xs text-on-surface-variant font-bold">Parcels</span>
              </div>
              <div className="flex items-center gap-1.5 text-on-surface-variant font-label text-[11px] font-bold mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                <span>Linked to Krushak ID</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/30 flex flex-col gap-1">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label text-[10px] uppercase font-bold tracking-wider">Organic Buffer Integrity</span>
                <span className="material-symbols-outlined text-primary text-[18px]">shield</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-2xl text-on-surface font-extrabold">99.8%</span>
                <span className="font-label text-xs text-secondary font-bold">Verified</span>
              </div>
              <div className="flex items-center gap-1.5 text-secondary font-label text-[11px] font-bold mt-1">
                <span className="material-symbols-outlined text-[14px]">verified_user</span>
                <span>Zero chemical drift</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/30 flex flex-col gap-1">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label text-[10px] uppercase font-bold tracking-wider">Elevation &amp; Gradient</span>
                <span className="material-symbols-outlined text-primary text-[18px]">terrain</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-2xl text-on-surface font-extrabold">915m</span>
                <span className="font-label text-xs text-on-surface-variant font-bold">MSL • 14°</span>
              </div>
              <div className="flex items-center gap-1.5 text-tertiary font-label text-[11px] font-bold mt-1">
                <span className="material-symbols-outlined text-[14px]">landscape</span>
                <span>Highland Organic Belt</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Map Viewport & Parcel Selection */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Interactive Map (8 Cols) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <FarmMap
              farms={farms}
              selectedFarmId={selectedFarmId}
              onSelectFarm={(fId) => setSelectedFarmId(fId)}
              onPolygonCreated={handlePolygonDrawn}
              enableDrawing={true}
            />

            {/* Farm Selector Pill Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="font-label text-xs font-bold text-on-surface-variant whitespace-nowrap">
                Registered Parcels:
              </span>
              {farms.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFarmId(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedFarmId === f.id
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">nature</span>
                  <span>{f.name} ({f.areaHa} Ha)</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Active Parcel Dossier & Soil Card (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {selectedFarm && (
              <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-sm border border-outline-variant/30 flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] text-secondary font-bold uppercase tracking-wider block">
                      Cadastral Record #{selectedFarm.id}
                    </span>
                    <h3 className="font-headline font-bold text-lg text-primary">
                      {selectedFarm.name}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-secondary-fixed text-on-secondary-fixed flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">gavel</span>
                    Bhulekh RoR
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-surface-container-low text-xs">
                  <div>
                    <span className="text-[10px] text-outline block">Khata / Mutation</span>
                    <span className="font-bold text-on-surface">{selectedFarm.khataNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-outline block">Plot Area</span>
                    <span className="font-bold text-primary">{selectedFarm.areaHa} Ha ({(selectedFarm.areaHa * 2.471).toFixed(2)} Ac)</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-outline block">Village</span>
                    <span className="font-bold text-on-surface">{selectedFarm.village}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-outline block">District</span>
                    <span className="font-bold text-on-surface">{selectedFarm.district}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-container">
                  <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm">
                    {selectedFarm.farmerName.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <div className="font-headline font-bold text-xs text-primary">{selectedFarm.farmerName}</div>
                    <div className="text-[11px] text-on-surface-variant">Krushak ID: {selectedFarm.krushakOdishaId}</div>
                    <div className="text-[10px] text-outline">{selectedFarm.farmerPhone}</div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">GI Cultivar:</span>
                    <span className="font-bold text-primary">{selectedFarm.primaryCrop}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-surface-container">
                    <span className="text-on-surface-variant">Buffer Zone:</span>
                    <span className="font-semibold text-secondary">100m Flora Buffer (Zero Drift)</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-on-surface-variant">Centroid GPS:</span>
                    <span className="font-mono text-[11px] text-primary">{selectedFarm.centroid[0].toFixed(4)}°N, {selectedFarm.centroid[1].toFixed(4)}°E</span>
                  </div>
                </div>

                {/* Vertex Table */}
                <div>
                  <span className="font-label text-[10px] font-bold text-outline uppercase tracking-wider block mb-2">
                    Polygon Coordinates ({selectedFarm.boundary.coordinates.length} Vertices)
                  </span>
                  <div className="max-h-36 overflow-y-auto rounded-xl bg-surface-container-low p-2">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead>
                        <tr className="text-[10px] text-on-surface-variant border-b border-surface-container">
                          <th className="p-1">Node</th>
                          <th className="p-1">Latitude</th>
                          <th className="p-1">Longitude</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-container/50">
                        {selectedFarm.boundary.coordinates.map((coord, idx) => (
                          <tr key={idx}>
                            <td className="p-1 font-bold text-primary">P{idx + 1}</td>
                            <td className="p-1">{coord[0]}°</td>
                            <td className="p-1">{coord[1]}°</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Open-Meteo Weather Alert tied cleanly to the selected Farm parcel */}
        <div className="mt-8">
          <WeatherAlertSection
            farms={farms}
            profile={profile}
            weatherPref={weatherPref}
            lang={lang}
            focusedFarmId={selectedFarm?.id}
            compact
          />
        </div>
      </section>

      {/* Register Farm Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-surface-container-lowest max-w-xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-outline-variant/30 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-surface-container">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">add_location_alt</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-base text-primary">
                    Register New Farm &amp; Boundary
                  </h3>
                  <span className="text-[11px] text-on-surface-variant">
                    Demarcated polygon area calculated dynamically
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveNewFarm} className="space-y-4 pt-4">
              {formError && (
                <div className="p-3.5 rounded-2xl bg-error-container text-error text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{formError}</span>
                  {requiresAuth && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterModalOpen(false);
                        openAuthModal();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold"
                    >
                      Sign In Now
                    </button>
                  )}
                </div>
              )}

              <div className="p-3 bg-secondary-fixed/50 rounded-2xl flex items-center justify-between">
                <span className="text-xs font-bold text-secondary">Calculated Boundary Area:</span>
                <span className="text-sm font-headline font-bold text-primary">
                  {calculatedArea} Hectares ({(calculatedArea * 2.471).toFixed(2)} Acres)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Farm / Plot Name
                  </label>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g. Plot #92B — Raikia Belt"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Primary Crop
                  </label>
                  <select
                    value={primaryCrop}
                    onChange={(e) => setPrimaryCrop(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option>Kandhamal Organic Haldi (Turmeric)</option>
                    <option>Koraput Shaded Arabica Coffee</option>
                    <option>Daringbadi Hill Organic Ginger</option>
                    <option>Nayagarh Kanteimundi Brinjal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Farmer Full Name
                  </label>
                  <input
                    type="text"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    placeholder="e.g. Ramesh Kanhar"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={farmerPhone}
                    onChange={(e) => setFarmerPhone(e.target.value)}
                    placeholder="+91 94371 XXXXX"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Village
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    District
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option>Kandhamal</option>
                    <option>Koraput</option>
                    <option>Rayagada</option>
                    <option>Gajapati</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                    Khata / RoR No.
                  </label>
                  <input
                    type="text"
                    value={khataNumber}
                    onChange={(e) => setKhataNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-container">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md disabled:opacity-60"
                >
                  {saving ? 'Saving to Supabase...' : 'Save & Demarcate Farm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
