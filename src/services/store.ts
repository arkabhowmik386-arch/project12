import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  CropBatch,
  ExportConsignment,
  Farm,
  PesticideApplication,
  PublicCropPassport,
  ResidueTest,
  SprayAuditEntry,
  UserProfile,
  UserRole,
  VerifiedPesticideLabel,
  WeatherPreference,
} from '../types';
import { calculatePhiStatus, resolveSprayPhi } from './phi';
import { supabaseApi } from './supabaseApi';

const INITIAL_FARMS: Farm[] = [
  {
    id: 'FARM-01',
    name: 'Plot #84A — Daringbadi Valley',
    farmerName: 'Bikash Pradhan',
    farmerPhone: '+91 94371 88219',
    village: 'Badapanga',
    district: 'Kandhamal',
    khataNumber: 'Khata No. 412/18',
    areaHa: 2.4,
    primaryCrop: 'Kandhamal Organic Haldi (Curcuma longa L.)',
    giCertified: true,
    giCode: 'GI-AU-2018-592',
    krushakOdishaId: 'KRO-8821902',
    boundary: {
      type: 'Polygon',
      coordinates: [
        [20.1412, 84.1489],
        [20.1435, 84.1520],
        [20.1450, 84.1495],
        [20.1440, 84.1460],
        [20.1420, 84.1450],
        [20.1412, 84.1489]
      ]
    },
    centroid: [20.1431, 84.1483],
    bufferIntegrity: '100m Permanent Flora Buffer (Silver Oak & Nilgiri)',
    createdAt: '2024-11-14'
  },
  {
    id: 'FARM-02',
    name: 'Plot #12B — Semiliguda Highlands',
    farmerName: 'Laxman Muduli',
    farmerPhone: '+91 98612 43109',
    village: 'Semiliguda',
    district: 'Koraput',
    khataNumber: 'Khata No. 209/04',
    areaHa: 1.8,
    primaryCrop: 'Koraput Shaded Arabica Coffee',
    giCertified: true,
    giCode: 'GI-IN-2019-612',
    krushakOdishaId: 'KRO-7419921',
    boundary: {
      type: 'Polygon',
      coordinates: [
        [18.7050, 82.8550],
        [18.7075, 82.8580],
        [18.7090, 82.8540],
        [18.7065, 82.8520],
        [18.7050, 82.8550]
      ]
    },
    centroid: [18.7070, 82.8548],
    bufferIntegrity: 'Native Forest Shaded Canopy (Natural Windbreak)',
    createdAt: '2024-10-20'
  },
  {
    id: 'FARM-03',
    name: 'Plot #34C — Phulbani Sub-Division',
    farmerName: 'Sunita Majhi',
    farmerPhone: '+91 94390 12054',
    village: 'G. Udayagiri',
    district: 'Kandhamal',
    khataNumber: 'Khata No. 118/32',
    areaHa: 1.2,
    primaryCrop: 'Daringbadi Hill Organic Ginger',
    giCertified: true,
    giCode: 'GI-OD-2021-704',
    krushakOdishaId: 'KRO-6628104',
    boundary: {
      type: 'Polygon',
      coordinates: [
        [20.1250, 84.1350],
        [20.1280, 84.1375],
        [20.1295, 84.1330],
        [20.1265, 84.1310],
        [20.1250, 84.1350]
      ]
    },
    centroid: [20.1272, 84.1341],
    bufferIntegrity: 'Riverine Bamboo Living Fence (Zero Drift)',
    createdAt: '2024-12-05'
  }
];

const INITIAL_PESTICIDES: PesticideApplication[] = [
  {
    id: 'PEST-01',
    farmerId: 'KRO-8821902',
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    fieldName: 'Terrace Block A',
    cropName: 'Kandhamal Organic Haldi',
    batchId: 'OD-KND-2025-084',
    productName: 'Cold-Pressed Neem Oil (3000 PPM)',
    activeIngredient: 'Azadirachtin (Bio-Extract)',
    targetPest: 'Rhizome Scale & Shoot Borer',
    applicationDate: '2025-01-15',
    sprayDateTime: '2025-01-15T07:30:00',
    quantityAmount: 30,
    quantityUnit: 'Liters',
    volumeLiters: 30,
    dosage: '5ml / Liter',
    applicationMethod: 'Foliar Knapsack Spray',
    phiDays: null,
    earliestHarvestDate: null,
    phiStatus: 'Needs Verification',
    phiVerified: false,
    expectedHarvestDate: '2025-02-18',
    isSafeForHarvest: false,
    daysRemaining: 0,
    appliedBy: 'Bikash Pradhan (Preview Demo)',
    revisionNumber: 1,
    verificationStatus: 'warning',
    notes: 'Preview sample record — link verified pesticide label for PHI calculation'
  },
  {
    id: 'PEST-02',
    farmerId: 'KRO-8821902',
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    fieldName: 'Terrace Block B',
    cropName: 'Kandhamal Organic Haldi',
    batchId: 'OD-KND-2025-084',
    productName: 'Jeevamrutha Bio-Culture',
    activeIngredient: 'Microbial Bio-Drench',
    targetPest: 'Soil Bio-Activation & Wilt Prevention',
    applicationDate: '2025-01-28',
    sprayDateTime: '2025-01-28T08:00:00',
    quantityAmount: 50,
    quantityUnit: 'Liters',
    volumeLiters: 50,
    dosage: 'Soil Drench',
    applicationMethod: 'Root Zone Drench',
    phiDays: null,
    earliestHarvestDate: null,
    phiStatus: 'Needs Verification',
    phiVerified: false,
    expectedHarvestDate: '2025-02-18',
    isSafeForHarvest: false,
    daysRemaining: 0,
    appliedBy: 'Bikash Pradhan (Preview Demo)',
    revisionNumber: 1,
    verificationStatus: 'warning',
    notes: 'Preview sample record — awaiting verified label metadata'
  },
  {
    id: 'PEST-03',
    farmerId: 'KRO-7419921',
    farmId: 'FARM-02',
    farmName: 'Plot #12B — Semiliguda Highlands',
    fieldName: 'Shade Plot North',
    cropName: 'Koraput Shaded Arabica Coffee',
    batchId: 'OD-KRP-2025-112',
    productName: 'Trichoderma Viride Bio-Fungicide',
    activeIngredient: 'Trichoderma Viride 1.5% WP',
    targetPest: 'Coffee Berry Borer & Rust',
    applicationDate: '2025-02-10',
    sprayDateTime: '2025-02-10T06:45:00',
    quantityAmount: 25,
    quantityUnit: 'Liters',
    volumeLiters: 25,
    dosage: '2.5g / Liter',
    applicationMethod: 'Foliar Knapsack Spray',
    phiDays: null,
    earliestHarvestDate: null,
    phiStatus: 'Needs Verification',
    phiVerified: false,
    expectedHarvestDate: '2025-03-05',
    isSafeForHarvest: false,
    daysRemaining: 0,
    appliedBy: 'Laxman Muduli (Preview Demo)',
    revisionNumber: 1,
    verificationStatus: 'warning',
    notes: 'Preview sample record — awaiting verified label metadata'
  }
];

const INITIAL_TESTS: ResidueTest[] = [
  {
    id: 'TEST-01',
    sampleId: 'SAM-KND-2025-108',
    batchId: 'OD-KND-2025-084',
    crop: 'Kandhamal Golden Turmeric',
    farmerName: 'Bikash Pradhan',
    district: 'Kandhamal',
    laboratory: 'State Agricultural Toxicology & NABL Testing Facility, Bhubaneswar',
    testDate: '2025-02-19',
    instrument: 'Agilent 6470 Triple Quad LC-MS/MS & 7900 ICP-MS',
    curcuminPercentage: 5.82,
    testedBy: 'Dr. K. Pattnaik (Senior Chemist #CHM-09)',
    certificateHash: '0x81FA9E334D18BC92025A7C49D38E711A',
    targetMarket: 'European Union (EU Reg EC No 396/2005)',
    overallStatus: 'compliant',
    analytes: [
      {
        name: 'Azoxystrobin',
        compoundClass: 'Fungicide (Strobilurin)',
        measuredResidue: 0.008,
        mrlLimit: 0.050,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 16
      },
      {
        name: 'Chlorpyrifos',
        compoundClass: 'Organophosphate',
        measuredResidue: 0.0005,
        mrlLimit: 0.010,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 5
      },
      {
        name: 'Profenofos',
        compoundClass: 'Organothiophosphate',
        measuredResidue: 0.000,
        mrlLimit: 0.050,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 0
      },
      {
        name: 'Lead (Pb)',
        compoundClass: 'Heavy Metal Trace',
        measuredResidue: 0.012,
        mrlLimit: 0.200,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 6
      }
    ]
  },
  {
    id: 'TEST-02',
    sampleId: 'SAM-KRP-2025-042',
    batchId: 'OD-KRP-2025-112',
    crop: 'Koraput Arabica Coffee',
    farmerName: 'Laxman Muduli',
    district: 'Koraput',
    laboratory: 'State Agricultural Toxicology & NABL Testing Facility, Bhubaneswar',
    testDate: '2025-02-14',
    instrument: 'GC-MS Orbitrap Exactive',
    testedBy: 'Dr. S. Mohanty (Analyst #CHM-14)',
    certificateHash: '0x39BF0109DC726A09234856EAA441C29',
    targetMarket: 'United Kingdom (UK MRL Statutory)',
    overallStatus: 'compliant',
    analytes: [
      {
        name: 'Ochratoxin A',
        compoundClass: 'Mycotoxin Screen',
        measuredResidue: 0.001,
        mrlLimit: 0.005,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 20
      },
      {
        name: 'Endosulfan',
        compoundClass: 'Organochlorine',
        measuredResidue: 0.000,
        mrlLimit: 0.010,
        unit: 'mg/kg',
        isCompliant: true,
        percentageOfLimit: 0
      }
    ]
  }
];

const INITIAL_BATCHES: CropBatch[] = [
  {
    id: 'BATCH-01',
    publicPassportId: 'pub_8842knd084a1b2c3',
    batchId: 'OD-KND-2025-084',
    cropName: 'Kandhamal Golden Turmeric (Curcuma longa L.)',
    variety: 'GI Single Origin Organic Super-Grade',
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    farmerName: 'Bikash Pradhan',
    district: 'Kandhamal',
    quantityTons: 12.4,
    plantingDate: '2024-06-15',
    harvestDate: '2025-02-18',
    processingFacility: 'GI Certified Solar Dehydration Unit #04, Phulbani',
    portOfExport: 'Visakhapatnam Freight Corridor (Vizag Port)',
    curcuminPercentage: 5.82,
    grade: 'Export AAA',
    status: 'Passport_Issued',
    pesticideApplications: ['PEST-01', 'PEST-02'],
    testReportId: 'TEST-01',
    passportId: 'PASSPORT-OD-KND-8842',
    tokenHash: '0x81FA9E334D18BC92025A7C49D'
  },
  {
    id: 'BATCH-02',
    publicPassportId: 'pub_9112krp112d4e5f6',
    batchId: 'OD-KRP-2025-112',
    cropName: 'Koraput Shaded Arabica Coffee Beans',
    variety: 'High Altitude Washed Parchment Arabica',
    farmId: 'FARM-02',
    farmName: 'Plot #12B — Semiliguda Highlands',
    farmerName: 'Laxman Muduli',
    district: 'Koraput',
    quantityTons: 8.5,
    plantingDate: '2024-05-20',
    harvestDate: '2025-02-12',
    processingFacility: 'Koraput Agro Pulpery & Curing Facility #02',
    portOfExport: 'Visakhapatnam Freight Corridor (Vizag Port)',
    grade: 'Specialty Grade 1',
    status: 'Tested_Compliant',
    pesticideApplications: ['PEST-03'],
    testReportId: 'TEST-02',
    tokenHash: '0x39BF0109DC726A09234856EAA'
  },
  {
    id: 'BATCH-03',
    publicPassportId: 'pub_6099knd099a7b8c9',
    batchId: 'OD-KND-2025-099',
    cropName: 'Daringbadi Organic Ginger (Dry Flakes)',
    variety: 'Indigenous Tribal Rhizome',
    farmId: 'FARM-03',
    farmName: 'Plot #34C — Phulbani Sub-Division',
    farmerName: 'Sunita Majhi',
    district: 'Kandhamal',
    quantityTons: 6.2,
    plantingDate: '2024-06-05',
    harvestDate: '2025-02-22',
    processingFacility: 'Organic Tribal SHG Dryer Unit, G. Udayagiri',
    portOfExport: 'Paradeep / Vizag Seaport',
    grade: 'Export AA',
    status: 'Cultivating',
    pesticideApplications: [],
    tokenHash: '0x71AC4092E1148B902517F9A01'
  }
];

const INITIAL_CONSIGNMENTS: ExportConsignment[] = [
  {
    id: 'CONS-01',
    consignmentNumber: 'EXP-OD-2025-0442',
    exporterName: 'Odisha Organic Spices & Coffee Export Federation (OOSCEF)',
    destinationCountry: 'Netherlands (European Union)',
    destinationPort: 'Port of Rotterdam (Deepsea Terminal)',
    cropBatches: ['OD-KND-2025-084'],
    totalVolumeTons: 12.4,
    shippingLine: 'Maersk Line Cold-Chain Reefer',
    vesselName: 'MV Rotterdam Horizon',
    containerId: 'MRSK-EU-98214-0',
    reeferTempC: 12.4,
    status: 'Ready_For_Export',
    createdDate: '2025-02-20',
    departureDate: '2025-02-28',
    etaDestination: '2025-03-24',
    phytosanitaryCertId: 'OD-PHYTO-EU-2025-8819',
    billOfLading: 'BL-MAEU-2025-09148'
  }
];

export interface ActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  requiresAuth?: boolean;
  emailConfirmationRequired?: boolean;
}

// Unified Reactive Store (Supabase Live Persistence + Unauthenticated Preview Mode)
class DataStore {
  private farms: Farm[] = [];
  private pesticides: PesticideApplication[] = [];
  private tests: ResidueTest[] = [];
  private batches: CropBatch[] = [];
  private consignments: ExportConsignment[] = [];
  private auditHistory: SprayAuditEntry[] = [];
  private pesticideLabels: VerifiedPesticideLabel[] = [];

  private activeRole: UserRole = 'farmer';
  private currentLanguage: 'en' | 'or' = 'en';
  private authUser: User | null = null;
  private profile: UserProfile | null = null;
  private weatherPreference: WeatherPreference | null = null;
  private loading = false;
  private syncError: string | null = null;
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadPreviewState();
    this.initSupabaseAuth();
  }

  private normalizePesticide(item: Partial<PesticideApplication>): PesticideApplication {
    const sprayDate = item.applicationDate || '2025-01-15';
    const sprayDateTime = item.sprayDateTime || `${sprayDate}T08:00:00`;
    const phiCalc = calculatePhiStatus(sprayDateTime, item.phiDays ?? null);
    return {
      id: item.id || 'PEST-LOCAL',
      farmerId: item.farmerId || 'KRO-PREVIEW',
      farmId: item.farmId || 'FARM-01',
      farmDbId: item.farmDbId,
      farmName: item.farmName || 'Registered Plot',
      fieldName: item.fieldName || 'Main Field',
      cropName: item.cropName || 'Crop',
      batchId: item.batchId,
      batchDbId: item.batchDbId,
      pesticideLabelId: item.pesticideLabelId,
      productName: item.productName || 'Input Product',
      activeIngredient: item.activeIngredient || 'Unspecified',
      targetPest: item.targetPest || '',
      applicationDate: sprayDate,
      sprayDateTime,
      quantityAmount: item.quantityAmount ?? item.volumeLiters ?? 1,
      quantityUnit: item.quantityUnit || 'Liters',
      volumeLiters: item.volumeLiters ?? item.quantityAmount ?? 1,
      dosage: item.dosage || 'As per label',
      applicationMethod: item.applicationMethod || 'Foliar Spray',
      phiDays: phiCalc.phiDays,
      earliestHarvestDate: phiCalc.earliestHarvestDate,
      phiStatus: phiCalc.phiStatus,
      phiVerified: phiCalc.phiVerified,
      expectedHarvestDate: item.expectedHarvestDate || sprayDate,
      isSafeForHarvest: phiCalc.phiStatus === 'Harvest Date Reached',
      daysRemaining: phiCalc.remainingDays,
      notes: item.notes,
      appliedBy: item.appliedBy || 'Farmer',
      revisionNumber: item.revisionNumber || 1,
      verificationStatus:
        phiCalc.phiStatus === 'Harvest Date Reached'
          ? 'verified_clean'
          : phiCalc.phiStatus === 'Waiting Period'
            ? 'phi_lockout'
            : 'warning',
    };
  }

  private loadPreviewState() {
    try {
      const storedFarms = localStorage.getItem('agritrace_farms');
      this.farms = storedFarms ? JSON.parse(storedFarms) : INITIAL_FARMS;

      const storedPest = localStorage.getItem('agritrace_pesticides');
      const rawPest = storedPest ? JSON.parse(storedPest) : INITIAL_PESTICIDES;
      this.pesticides = Array.isArray(rawPest) ? rawPest.map((p) => this.normalizePesticide(p)) : INITIAL_PESTICIDES;

      const storedTests = localStorage.getItem('agritrace_tests');
      this.tests = storedTests ? JSON.parse(storedTests) : INITIAL_TESTS;

      const storedBatches = localStorage.getItem('agritrace_batches');
      this.batches = storedBatches ? JSON.parse(storedBatches) : INITIAL_BATCHES;

      const storedCons = localStorage.getItem('agritrace_consignments');
      this.consignments = storedCons ? JSON.parse(storedCons) : INITIAL_CONSIGNMENTS;

      const storedAudit = localStorage.getItem('agritrace_spray_audit');
      this.auditHistory = storedAudit ? JSON.parse(storedAudit) : [];

      const storedRole = localStorage.getItem('agritrace_role');
      if (storedRole && ['farmer', 'officer', 'laboratory', 'exporter'].includes(storedRole)) {
        this.activeRole = storedRole as UserRole;
      }

      const storedLang = localStorage.getItem('agritrace_lang');
      if (storedLang && (storedLang === 'en' || storedLang === 'or')) {
        this.currentLanguage = storedLang as 'en' | 'or';
      }

      const storedWeather = localStorage.getItem('agritrace_weather_pref');
      this.weatherPreference = storedWeather ? JSON.parse(storedWeather) : null;
    } catch {
      this.farms = INITIAL_FARMS;
      this.pesticides = INITIAL_PESTICIDES;
      this.tests = INITIAL_TESTS;
      this.batches = INITIAL_BATCHES;
      this.consignments = INITIAL_CONSIGNMENTS;
      this.auditHistory = [];
    }
  }

  private initSupabaseAuth() {
    if (!isSupabaseConfigured) return;

    supabaseApi
      .getSession()
      .then(({ user }) => {
        this.authUser = user;
        if (user) {
          this.refreshFromSupabase();
        } else {
          this.notify();
        }
      })
      .catch((err) => {
        console.warn('Supabase session check error:', err);
      });

    supabaseApi.onAuthStateChange((session) => {
      const nextUser = session?.user ?? null;
      const changed = nextUser?.id !== this.authUser?.id;
      this.authUser = nextUser;
      if (nextUser && changed) {
        this.refreshFromSupabase();
      } else if (!nextUser && changed) {
        this.profile = null;
        this.weatherPreference = null;
        this.auditHistory = [];
        this.pesticideLabels = [];
        this.loadPreviewState();
        this.notify();
      }
    });
  }

  public async refreshFromSupabase(): Promise<void> {
    if (!isSupabaseConfigured || !this.authUser) return;
    this.loading = true;
    this.syncError = null;
    this.notify();

    try {
      const [profile, farms, labels, weatherPref] = await Promise.all([
        supabaseApi.fetchProfile(this.authUser.id),
        supabaseApi.fetchFarms(),
        supabaseApi.fetchPesticideLabels(),
        supabaseApi.fetchWeatherPreference(this.authUser.id).catch(() => null),
      ]);

      this.profile = profile;
      this.weatherPreference = weatherPref
        ? {
            farmId:
              farms.find((f) => f.dbId === weatherPref.farm_id || f.id === weatherPref.farm_id)?.id ||
              weatherPref.farm_id,
            district: weatherPref.district,
            latitude: weatherPref.latitude,
            longitude: weatherPref.longitude,
            useGps: weatherPref.use_gps,
            preferredLanguage: weatherPref.preferred_language,
            updatedAt: weatherPref.updated_at,
          }
        : null;
      if (weatherPref?.preferred_language) {
        this.currentLanguage = weatherPref.preferred_language;
      } else if (profile) {
        this.activeRole = profile.role;
        this.currentLanguage = profile.preferredLanguage;
      }
      if (profile) {
        this.activeRole = profile.role;
      }
      this.farms = farms;
      this.pesticideLabels = labels;

      const batches = await supabaseApi.fetchCropBatches(farms);
      const [sprays, audits, labReports, consignments] = await Promise.all([
        supabaseApi.fetchSprayRecords(farms, batches, profile),
        supabaseApi.fetchSprayAuditHistory(),
        supabaseApi.fetchLabReports(batches).catch(() => [] as ResidueTest[]),
        supabaseApi.fetchConsignments(batches).catch(() => [] as ExportConsignment[]),
      ]);

      // Attach linked spray IDs & lab report IDs to batches
      const syncedBatches = batches.map((b) => {
        const linkedLab = labReports.find((r) => r.batchDbId === b.dbId || r.batchId === b.batchId);
        return {
          ...b,
          pesticideApplications: sprays.filter((s) => s.batchId === b.batchId).map((s) => s.id),
          testReportId: linkedLab?.id || b.testReportId,
        };
      });

      this.batches = syncedBatches;
      this.pesticides = sprays;
      this.auditHistory = audits;
      this.tests = labReports;
      this.consignments = consignments;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sync records from Supabase.';
      this.syncError = message;
      console.error('Supabase sync error:', err);
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  private savePreviewState() {
    try {
      localStorage.setItem('agritrace_farms', JSON.stringify(this.farms));
      localStorage.setItem('agritrace_pesticides', JSON.stringify(this.pesticides));
      localStorage.setItem('agritrace_tests', JSON.stringify(this.tests));
      localStorage.setItem('agritrace_batches', JSON.stringify(this.batches));
      localStorage.setItem('agritrace_consignments', JSON.stringify(this.consignments));
      localStorage.setItem('agritrace_spray_audit', JSON.stringify(this.auditHistory));
      localStorage.setItem('agritrace_role', this.activeRole);
      localStorage.setItem('agritrace_lang', this.currentLanguage);
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(fn => fn());
  }

  // Supabase Auth & Sync State Getters
  public isUsingLiveSupabase(): boolean {
    return isSupabaseConfigured && Boolean(this.authUser);
  }

  public isAuthenticated(): boolean {
    return Boolean(this.authUser);
  }

  public getAuthUser(): User | null {
    return this.authUser;
  }

  public getProfile(): UserProfile | null {
    return this.profile;
  }

  public getWeatherPreference(): WeatherPreference | null {
    return this.weatherPreference;
  }

  public async saveWeatherPreferenceAsync(
    pref: Omit<WeatherPreference, 'updatedAt'>
  ): Promise<ActionResult<WeatherPreference>> {
    const selectedFarm = pref.farmId ? this.getFarm(pref.farmId) : undefined;

    if (isSupabaseConfigured && this.authUser) {
      try {
        const savedRow = await supabaseApi.upsertWeatherPreference(this.authUser.id, {
          farmDbId: selectedFarm?.dbId || null,
          district: pref.district,
          latitude: pref.latitude,
          longitude: pref.longitude,
          useGps: pref.useGps,
          preferredLanguage: pref.preferredLanguage,
        });
        const mapped: WeatherPreference = {
          farmId: selectedFarm?.id || savedRow.farm_id,
          district: savedRow.district,
          latitude: savedRow.latitude,
          longitude: savedRow.longitude,
          useGps: savedRow.use_gps,
          preferredLanguage: savedRow.preferred_language,
          updatedAt: savedRow.updated_at,
        };
        this.weatherPreference = mapped;
        this.currentLanguage = mapped.preferredLanguage;
        this.notify();
        return { ok: true, data: mapped };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save weather preference.';
        return { ok: false, error: msg };
      }
    }

    const localPref: WeatherPreference = {
      ...pref,
      updatedAt: new Date().toISOString(),
    };
    this.weatherPreference = localPref;
    this.currentLanguage = pref.preferredLanguage;
    try {
      localStorage.setItem('agritrace_weather_pref', JSON.stringify(localPref));
    } catch {
      // ignore storage error
    }
    this.savePreviewState();
    return { ok: true, data: localPref };
  }

  public isLoading(): boolean {
    return this.loading;
  }

  public getSyncError(): string | null {
    return this.syncError;
  }

  public clearSyncError() {
    this.syncError = null;
    this.notify();
  }

  public getPesticideLabels(): VerifiedPesticideLabel[] {
    return [...this.pesticideLabels];
  }

  public async createPesticideLabelAsync(
    label: Omit<VerifiedPesticideLabel, 'id'>
  ): Promise<ActionResult<VerifiedPesticideLabel>> {
    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in as an Officer or Laboratory user to save verified pesticide labels.',
        };
      }
      if (this.profile?.role !== 'officer' && this.profile?.role !== 'laboratory') {
        return {
          ok: false,
          error: 'Only authorized Officer or Laboratory accounts can verify pesticide label PHI values (enforced by Supabase RLS).',
        };
      }
      try {
        const created = await supabaseApi.createPesticideLabel(this.authUser.id, label);
        await this.refreshFromSupabase();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save verified pesticide label.';
        return { ok: false, error: msg };
      }
    }

    if (this.activeRole !== 'officer' && this.activeRole !== 'laboratory') {
      return {
        ok: false,
        error: 'Switch role to Agricultural Officer or NABL Lab to add verified label entries.',
      };
    }

    const localLabel: VerifiedPesticideLabel = {
      ...label,
      id: `LBL-${Date.now()}`,
    };
    this.pesticideLabels = [localLabel, ...this.pesticideLabels];
    this.notify();
    return { ok: true, data: localLabel };
  }

  public getAuditHistory(sprayRecordId?: string): SprayAuditEntry[] {
    if (!sprayRecordId) return [...this.auditHistory];
    return this.auditHistory.filter((a) => a.sprayRecordId === sprayRecordId);
  }

  // Auth Actions
  public async signIn(email: string, password: string): Promise<ActionResult> {
    try {
      this.loading = true;
      this.syncError = null;
      this.notify();
      const data = await supabaseApi.signIn(email, password);
      this.authUser = data.user;
      await this.refreshFromSupabase();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed';
      this.syncError = msg;
      this.loading = false;
      this.notify();
      return { ok: false, error: msg };
    }
  }

  public async signUp(params: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    village?: string;
    district?: string;
    role: UserRole;
    farmerCode?: string;
  }): Promise<ActionResult> {
    try {
      this.loading = true;
      this.syncError = null;
      this.notify();
      const data = await supabaseApi.signUp(params);
      if (data.session && data.user) {
        this.authUser = data.user;
        await this.refreshFromSupabase();
        return { ok: true, emailConfirmationRequired: false };
      }
      this.loading = false;
      this.notify();
      return { ok: true, emailConfirmationRequired: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      this.syncError = msg;
      this.loading = false;
      this.notify();
      return { ok: false, error: msg };
    }
  }

  public async signOut(): Promise<void> {
    if (!isSupabaseConfigured) return;
    await supabaseApi.signOut();
    this.authUser = null;
    this.profile = null;
    this.auditHistory = [];
    this.pesticideLabels = [];
    this.loadPreviewState();
    this.notify();
  }

  public async updateProfileAsync(updates: Partial<Omit<UserProfile, 'id'>>): Promise<ActionResult<UserProfile>> {
    if (!this.authUser) {
      return { ok: false, error: 'Please sign in first.', requiresAuth: true };
    }
    try {
      const updated = await supabaseApi.updateProfile(this.authUser.id, updates);
      this.profile = updated;
      this.activeRole = updated.role;
      this.currentLanguage = updated.preferredLanguage;
      this.notify();
      return { ok: true, data: updated };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update profile';
      return { ok: false, error: msg };
    }
  }

  // Role & Language
  public getRole(): UserRole {
    return this.activeRole;
  }

  public setRole(role: UserRole) {
    this.activeRole = role;
    if (!this.isUsingLiveSupabase()) {
      this.savePreviewState();
    } else {
      localStorage.setItem('agritrace_role', this.activeRole);
      this.notify();
    }
  }

  public getLanguage(): 'en' | 'or' {
    return this.currentLanguage;
  }

  public setLanguage(lang: 'en' | 'or') {
    this.currentLanguage = lang;
    localStorage.setItem('agritrace_lang', this.currentLanguage);
    if (this.isUsingLiveSupabase() && this.authUser) {
      supabaseApi.updateProfile(this.authUser.id, { preferredLanguage: lang }).catch(() => {});
    }
    this.notify();
  }

  // Farms
  public getFarms(): Farm[] {
    return [...this.farms];
  }

  public getFarm(id: string): Farm | undefined {
    return this.farms.find(f => f.id === id || f.dbId === id);
  }

  public addFarm(farm: Omit<Farm, 'id' | 'createdAt'>): Farm {
    const newFarm: Farm = {
      ...farm,
      id: `FARM-${String(this.farms.length + 1).padStart(2, '0')}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.farms.unshift(newFarm);
    this.savePreviewState();
    return newFarm;
  }

  public async createFarmAsync(farm: Omit<Farm, 'id' | 'createdAt' | 'dbId' | 'ownerId'>): Promise<ActionResult<Farm>> {
    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with your Supabase account to save farms permanently.',
        };
      }
      try {
        const created = await supabaseApi.createFarm(this.authUser.id, farm);
        this.farms = [created, ...this.farms];
        this.notify();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save farm to Supabase.';
        return { ok: false, error: msg };
      }
    }

    const localFarm = this.addFarm(farm);
    return { ok: true, data: localFarm };
  }

  // Pesticide Records (resolved live against verified labels & current date)
  public getPesticides(): PesticideApplication[] {
    return this.pesticides.map((p) => {
      const resolved = resolveSprayPhi(p, this.pesticideLabels);
      return {
        ...p,
        phiDays: resolved.phiDays,
        earliestHarvestDate: resolved.earliestHarvestDate,
        phiStatus: resolved.phiStatus,
        phiVerified: resolved.phiVerified,
        isSafeForHarvest: resolved.phiStatus === 'Harvest Date Reached',
        daysRemaining: resolved.remainingDays,
        verificationStatus:
          resolved.phiStatus === 'Harvest Date Reached'
            ? 'verified_clean'
            : resolved.phiStatus === 'Waiting Period'
              ? 'phi_lockout'
              : 'warning',
      };
    });
  }

  public addPesticide(record: Omit<PesticideApplication, 'id'>): PesticideApplication {
    const normalized = this.normalizePesticide({
      ...record,
      id: `PEST-${String(this.pesticides.length + 1).padStart(2, '0')}`,
    });
    this.pesticides.unshift(normalized);

    if (normalized.batchId) {
      const batch = this.batches.find(b => b.batchId === normalized.batchId);
      if (batch) {
        if (!batch.pesticideApplications.includes(normalized.id)) {
          batch.pesticideApplications.push(normalized.id);
        }
        if (normalized.phiStatus === 'Waiting Period') {
          batch.status = 'PHI_Lockout';
        }
      }
    }
    this.savePreviewState();
    return normalized;
  }

  public updatePesticide(id: string, updates: Omit<PesticideApplication, 'id'>): PesticideApplication | undefined {
    const index = this.pesticides.findIndex(p => p.id === id);
    if (index === -1) return undefined;

    const existing = this.pesticides[index];
    this.auditHistory.unshift({
      id: `AUD-${Date.now()}`,
      sprayRecordId: id,
      farmerId: existing.farmerId,
      action: 'UPDATE',
      revisionNumber: existing.revisionNumber || 1,
      previousSnapshot: { ...existing },
      changedBy: existing.farmerId,
      changedAt: new Date().toISOString(),
    });

    const updatedRecord = this.normalizePesticide({
      ...updates,
      id,
      revisionNumber: (existing.revisionNumber || 1) + 1,
    });
    this.pesticides[index] = updatedRecord;

    if (updatedRecord.batchId) {
      const batch = this.batches.find(b => b.batchId === updatedRecord.batchId);
      if (batch) {
        if (!batch.pesticideApplications.includes(id)) {
          batch.pesticideApplications.push(id);
        }
        if (updatedRecord.phiStatus === 'Waiting Period' && batch.status === 'Cultivating') {
          batch.status = 'PHI_Lockout';
        }
      }
    }

    this.savePreviewState();
    return updatedRecord;
  }

  public async createSprayRecordAsync(input: {
    farmId: string;
    batchId?: string;
    farmerId: string;
    fieldName: string;
    cropName: string;
    pesticideName: string;
    activeIngredient: string;
    quantityAmount: number;
    quantityUnit: string;
    dosage: string;
    applicationMethod: string;
    targetPest: string;
    sprayDateTime: string;
    expectedHarvestDate: string;
    phiDays: number | null;
    pesticideLabelId?: string;
    notes?: string;
  }): Promise<ActionResult<PesticideApplication>> {
    const farm = this.getFarm(input.farmId);
    const batch = input.batchId ? this.getBatch(input.batchId) : undefined;
    const phiCalc = calculatePhiStatus(input.sprayDateTime, input.phiDays);

    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with your Supabase account to save spray records permanently.',
        };
      }
      if (!farm?.dbId) {
        return {
          ok: false,
          error: 'Please select or register a Supabase-saved farm before logging a spray record.',
        };
      }
      try {
        const created = await supabaseApi.createSprayRecord(
          this.authUser.id,
          {
            farmDbId: farm.dbId,
            batchDbId: batch?.dbId || null,
            pesticideLabelId: input.pesticideLabelId || null,
            cropName: input.cropName,
            fieldName: input.fieldName,
            pesticideName: input.pesticideName,
            activeIngredient: input.activeIngredient,
            quantityAmount: input.quantityAmount,
            quantityUnit: input.quantityUnit,
            dosage: input.dosage,
            applicationMethod: input.applicationMethod,
            targetPest: input.targetPest,
            sprayAt: new Date(input.sprayDateTime).toISOString(),
            expectedHarvestDate: input.expectedHarvestDate,
            phiDays: phiCalc.phiDays,
            notes: input.notes,
          },
          this.farms,
          this.batches,
          this.profile
        );

        await this.refreshFromSupabase();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save spray record.';
        return { ok: false, error: msg };
      }
    }

    const createdLocal = this.addPesticide({
      farmerId: input.farmerId,
      farmId: farm?.id || input.farmId,
      farmName: farm?.name || 'Registered Farm',
      fieldName: input.fieldName,
      cropName: input.cropName,
      batchId: batch?.batchId || input.batchId,
      pesticideLabelId: input.pesticideLabelId,
      productName: input.pesticideName,
      activeIngredient: input.activeIngredient,
      targetPest: input.targetPest,
      applicationDate: input.sprayDateTime.split('T')[0],
      sprayDateTime: input.sprayDateTime,
      quantityAmount: input.quantityAmount,
      quantityUnit: input.quantityUnit,
      volumeLiters: input.quantityAmount,
      dosage: input.dosage,
      applicationMethod: input.applicationMethod,
      phiDays: phiCalc.phiDays,
      earliestHarvestDate: phiCalc.earliestHarvestDate,
      phiStatus: phiCalc.phiStatus,
      phiVerified: phiCalc.phiVerified,
      expectedHarvestDate: input.expectedHarvestDate,
      isSafeForHarvest: phiCalc.phiStatus === 'Harvest Date Reached',
      daysRemaining: phiCalc.remainingDays,
      appliedBy: farm?.farmerName || 'Farmer',
      revisionNumber: 1,
      verificationStatus:
        phiCalc.phiStatus === 'Harvest Date Reached'
          ? 'verified_clean'
          : phiCalc.phiStatus === 'Waiting Period'
            ? 'phi_lockout'
            : 'warning',
      notes: input.notes,
    });
    return { ok: true, data: createdLocal };
  }

  public async updateSprayRecordAsync(
    recordId: string,
    input: {
      farmId: string;
      batchId?: string;
      farmerId: string;
      fieldName: string;
      cropName: string;
      pesticideName: string;
      activeIngredient: string;
      quantityAmount: number;
      quantityUnit: string;
      dosage: string;
      applicationMethod: string;
      targetPest: string;
      sprayDateTime: string;
      expectedHarvestDate: string;
      phiDays: number | null;
      pesticideLabelId?: string;
      notes?: string;
    }
  ): Promise<ActionResult<PesticideApplication>> {
    const farm = this.getFarm(input.farmId);
    const batch = input.batchId ? this.getBatch(input.batchId) : undefined;
    const phiCalc = calculatePhiStatus(input.sprayDateTime, input.phiDays);

    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with your Supabase account to update spray records.',
        };
      }
      if (!farm?.dbId) {
        return { ok: false, error: 'Selected farm is not linked to a Supabase farm ID.' };
      }
      try {
        const updated = await supabaseApi.updateSprayRecord(
          recordId,
          {
            farmDbId: farm.dbId,
            batchDbId: batch?.dbId || null,
            pesticideLabelId: input.pesticideLabelId || null,
            cropName: input.cropName,
            fieldName: input.fieldName,
            pesticideName: input.pesticideName,
            activeIngredient: input.activeIngredient,
            quantityAmount: input.quantityAmount,
            quantityUnit: input.quantityUnit,
            dosage: input.dosage,
            applicationMethod: input.applicationMethod,
            targetPest: input.targetPest,
            sprayAt: new Date(input.sprayDateTime).toISOString(),
            expectedHarvestDate: input.expectedHarvestDate,
            phiDays: phiCalc.phiDays,
            notes: input.notes,
          },
          this.farms,
          this.batches,
          this.profile
        );

        await this.refreshFromSupabase();
        return { ok: true, data: updated };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update spray record.';
        return { ok: false, error: msg };
      }
    }

    const updatedLocal = this.updatePesticide(recordId, {
      farmerId: input.farmerId,
      farmId: farm?.id || input.farmId,
      farmName: farm?.name || 'Registered Farm',
      fieldName: input.fieldName,
      cropName: input.cropName,
      batchId: batch?.batchId || input.batchId,
      pesticideLabelId: input.pesticideLabelId,
      productName: input.pesticideName,
      activeIngredient: input.activeIngredient,
      targetPest: input.targetPest,
      applicationDate: input.sprayDateTime.split('T')[0],
      sprayDateTime: input.sprayDateTime,
      quantityAmount: input.quantityAmount,
      quantityUnit: input.quantityUnit,
      volumeLiters: input.quantityAmount,
      dosage: input.dosage,
      applicationMethod: input.applicationMethod,
      phiDays: phiCalc.phiDays,
      earliestHarvestDate: phiCalc.earliestHarvestDate,
      phiStatus: phiCalc.phiStatus,
      phiVerified: phiCalc.phiVerified,
      expectedHarvestDate: input.expectedHarvestDate,
      isSafeForHarvest: phiCalc.phiStatus === 'Harvest Date Reached',
      daysRemaining: phiCalc.remainingDays,
      appliedBy: farm?.farmerName || 'Farmer',
      revisionNumber: 1,
      verificationStatus:
        phiCalc.phiStatus === 'Harvest Date Reached'
          ? 'verified_clean'
          : phiCalc.phiStatus === 'Waiting Period'
            ? 'phi_lockout'
            : 'warning',
      notes: input.notes,
    });

    return updatedLocal ? { ok: true, data: updatedLocal } : { ok: false, error: 'Record not found.' };
  }

  public deletePesticide(id: string): boolean {
    if (this.isUsingLiveSupabase()) {
      // Audited records in Supabase preserve immutable audit compliance; editing logs a revision
      return false;
    }
    const prevLen = this.pesticides.length;
    this.pesticides = this.pesticides.filter(p => p.id !== id);
    if (this.pesticides.length !== prevLen) {
      this.batches.forEach(b => {
        b.pesticideApplications = b.pesticideApplications.filter(pId => pId !== id);
      });
      this.savePreviewState();
      return true;
    }
    return false;
  }

  // Lab Tests
  public getTests(): ResidueTest[] {
    return [...this.tests];
  }

  public getTestByBatch(batchId: string): ResidueTest | undefined {
    return this.tests.find(t => t.batchId === batchId);
  }

  public addTest(test: Omit<ResidueTest, 'id' | 'certificateHash'>): ResidueTest {
    const hash = '0x' + Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
    const newTest: ResidueTest = {
      ...test,
      id: `TEST-${String(this.tests.length + 1).padStart(2, '0')}`,
      certificateHash: hash
    };
    this.tests.unshift(newTest);

    const batch = this.batches.find(b => b.batchId === test.batchId);
    if (batch) {
      batch.testReportId = newTest.id;
      if (newTest.curcuminPercentage) {
        batch.curcuminPercentage = newTest.curcuminPercentage;
      }
      if (newTest.overallStatus === 'compliant' || newTest.overallStatus === 'near_limit') {
        batch.status = 'Tested_Compliant';
        if (!batch.passportId) {
          batch.passportId = `PASSPORT-${batch.batchId}`;
          batch.status = 'Passport_Issued';
        }
      } else if (newTest.overallStatus === 'exceeds_limit') {
        batch.status = 'PHI_Lockout';
      }
    }

    this.savePreviewState();
    return newTest;
  }

  // Crop Batches
  public getBatches(): CropBatch[] {
    return [...this.batches];
  }

  public getBatch(batchId: string): CropBatch | undefined {
    const q = batchId.trim().toLowerCase();
    return this.batches.find(
      (b) =>
        b.batchId.toLowerCase() === q ||
        b.id.toLowerCase() === q ||
        (b.dbId && b.dbId.toLowerCase() === q) ||
        (b.publicPassportId && b.publicPassportId.toLowerCase() === q) ||
        (b.passportId && b.passportId.toLowerCase() === q)
    );
  }

  public addBatch(batch: Omit<CropBatch, 'id' | 'tokenHash'>): CropBatch {
    const token = '0x' + Array.from({ length: 20 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
    const randomPublicSuffix = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const publicPassportId = batch.publicPassportId || `pub_${randomPublicSuffix}`;
    const newBatch: CropBatch = {
      ...batch,
      publicPassportId,
      passportId: batch.passportId || publicPassportId,
      id: `BATCH-${String(this.batches.length + 1).padStart(2, '0')}`,
      tokenHash: token
    };
    this.batches.unshift(newBatch);
    this.savePreviewState();
    return newBatch;
  }

  /**
   * Builds a sanitized, non-PII public passport model from local/authenticated records.
   * Strips farmerPhone, krushakOdishaId, farmerName, khataNumber, and polygonCoordinates.
   */
  public buildPublicPassportFromBatch(batch: CropBatch): PublicCropPassport {
    const farm = this.farms.find((f) => f.id === batch.farmId || f.dbId === batch.farmDbId);
    const linkedSprays = this.getPesticides().filter(
      (p) => p.batchId === batch.batchId || batch.pesticideApplications.includes(p.id)
    );
    const testReport = this.tests.find(
      (t) => t.batchId === batch.batchId || t.id === batch.testReportId
    );
    const linkedConsignment = this.consignments.find((c) => c.cropBatches.includes(batch.batchId));
    const labels = this.getPesticideLabels();

    return {
      publicPassportId: batch.publicPassportId || batch.passportId || batch.batchId,
      batchId: batch.batchId,
      cropName: batch.cropName,
      variety: batch.variety,
      plantingDate: batch.plantingDate || null,
      harvestDate: batch.harvestDate,
      quantityTons: batch.quantityTons,
      grade: batch.grade,
      curcuminPercentage: batch.curcuminPercentage,
      processingFacility: batch.processingFacility,
      portOfExport: batch.portOfExport,
      status: batch.status,
      tokenHash: batch.tokenHash,
      farmOrigin: {
        farmCode: farm?.id || batch.farmId,
        farmName: farm?.name || batch.farmName,
        village: farm?.village || 'Odisha Cluster',
        district: farm?.district || batch.district,
        areaHa: farm?.areaHa || 0,
        giCertified: Boolean(farm?.giCertified),
        giCode: farm?.giCode,
      },
      pesticideHistory: linkedSprays.map((s) => {
        const resolved = resolveSprayPhi(s, labels);
        return {
          pesticideName: s.productName,
          activeIngredient: s.activeIngredient,
          dosage: s.dosage,
          applicationMethod: s.applicationMethod,
          fieldName: s.fieldName,
          sprayAt: s.sprayDateTime || s.applicationDate,
          phiDays: resolved.phiDays,
          earliestHarvestDate: resolved.earliestHarvestDate,
          phiStatus: resolved.phiStatus,
        };
      }),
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
        : null,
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
        : null,
    };
  }

  /**
   * Fetches an approved privacy-safe public crop passport for QR scan verification.
   * Works anonymously via Supabase RPC (`get_public_crop_passport`) without user login,
   * and falls back cleanly for local preview sample batches.
   */
  public async fetchPublicPassportAsync(lookup: string): Promise<{
    ok: boolean;
    data?: PublicCropPassport;
    source: 'supabase' | 'preview';
    error?: string;
  }> {
    const trimmed = lookup.trim();
    if (!trimmed) {
      return { ok: false, source: isSupabaseConfigured ? 'supabase' : 'preview', error: 'No batch identifier provided.' };
    }

    if (isSupabaseConfigured) {
      try {
        const rpcData = await supabaseApi.fetchPublicCropPassport(trimmed);
        if (rpcData) {
          return { ok: true, data: rpcData, source: 'supabase' };
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to query public ledger.';
        const localFallback = this.getBatch(trimmed);
        if (localFallback && !this.authUser) {
          return { ok: true, data: this.buildPublicPassportFromBatch(localFallback), source: 'preview' };
        }
        return { ok: false, source: 'supabase', error: msg };
      }
    }

    const localMatch = this.getBatch(trimmed);
    if (localMatch) {
      return {
        ok: true,
        data: this.buildPublicPassportFromBatch(localMatch),
        source: 'preview',
      };
    }

    return {
      ok: false,
      source: isSupabaseConfigured ? 'supabase' : 'preview',
      error: `No approved public crop passport found for "${trimmed}".`,
    };
  }

  public async createLabReportAsync(
    report: Omit<ResidueTest, 'id' | 'dbId' | 'certificateHash'>
  ): Promise<ActionResult<ResidueTest>> {
    const targetBatch = this.getBatch(report.batchId);
    if (!targetBatch) {
      return { ok: false, error: 'Selected crop batch not found.' };
    }

    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with a Laboratory or Officer account to save lab reports to Supabase.',
        };
      }
      if (!targetBatch.dbId) {
        return {
          ok: false,
          error: 'Selected crop batch must be saved in Supabase before attaching a laboratory report.',
        };
      }
      try {
        const created = await supabaseApi.createLabReport(this.authUser.id, targetBatch, report);
        await this.refreshFromSupabase();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save laboratory report.';
        return { ok: false, error: msg };
      }
    }

    const createdLocal = this.addTest(report);
    return { ok: true, data: createdLocal };
  }

  public async createCropBatchAsync(input: {
    batchId: string;
    farmId: string;
    cropName: string;
    variety: string;
    plantingDate: string;
    harvestDate: string;
    quantityTons: number;
    processingFacility?: string;
    portOfExport?: string;
    grade?: string;
    pesticideApplications?: string[];
  }): Promise<ActionResult<CropBatch>> {
    const farm = this.getFarm(input.farmId);
    if (!farm) {
      return { ok: false, error: 'Selected farm not found.' };
    }

    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with your Supabase account to save crop batches permanently.',
        };
      }
      if (!farm.dbId) {
        return {
          ok: false,
          error: 'Selected farm must be saved in Supabase first before creating a crop batch.',
        };
      }
      try {
        const created = await supabaseApi.createCropBatch(
          this.authUser.id,
          farm.dbId,
          {
            batchId: input.batchId,
            cropName: input.cropName,
            variety: input.variety,
            plantingDate: input.plantingDate,
            harvestDate: input.harvestDate,
            quantityTons: input.quantityTons,
            processingFacility: input.processingFacility,
            portOfExport: input.portOfExport,
            grade: input.grade,
          },
          this.farms
        );
        await this.refreshFromSupabase();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create crop batch.';
        return { ok: false, error: msg };
      }
    }

    const createdLocal = this.addBatch({
      batchId: input.batchId,
      cropName: input.cropName,
      variety: input.variety,
      farmId: farm.id,
      farmName: farm.name,
      farmerName: farm.farmerName,
      district: farm.district,
      quantityTons: input.quantityTons,
      plantingDate: input.plantingDate,
      harvestDate: input.harvestDate,
      processingFacility: input.processingFacility || 'GI Processing Facility',
      portOfExport: input.portOfExport || 'Visakhapatnam Corridor',
      grade: input.grade || 'Export AAA',
      status: 'Cultivating',
      pesticideApplications: input.pesticideApplications || [],
    });
    return { ok: true, data: createdLocal };
  }

  public isBatchVerifiedForExport(batchId: string): { verified: boolean; reason?: string } {
    const batch = this.getBatch(batchId);
    if (!batch) return { verified: false, reason: 'Batch record not found' };
    const test = this.tests.find(t => t.batchId === batch.batchId || t.id === batch.testReportId);
    if (!test) return { verified: false, reason: 'No NABL laboratory residue test linked' };
    if (test.overallStatus === 'exceeds_limit') {
      return { verified: false, reason: 'Lab test exceeds demo MRL safety threshold' };
    }
    if (test.overallStatus === 'pending') {
      return { verified: false, reason: 'Laboratory residue test still pending' };
    }
    const unsafePest = this.getPesticides().find(
      p => (p.batchId === batch.batchId || batch.pesticideApplications.includes(p.id)) && p.phiStatus === 'Waiting Period'
    );
    if (unsafePest && batch.status === 'PHI_Lockout') {
      return { verified: false, reason: 'Active Pre-Harvest Interval waiting period unresolved' };
    }
    return { verified: true };
  }

  // Export Consignments
  public getConsignments(): ExportConsignment[] {
    return [...this.consignments];
  }

  public addConsignment(consignment: Omit<ExportConsignment, 'id' | 'phytosanitaryCertId'>): ExportConsignment {
    const phytoId = `OD-PHYTO-${consignment.destinationCountry.slice(0, 2).toUpperCase()}-2025-${Math.floor(1000 + Math.random() * 9000)}`;
    const allVerified =
      consignment.cropBatches.length > 0 &&
      consignment.cropBatches.every(bId => this.isBatchVerifiedForExport(bId).verified);

    const safeStatus: ExportConsignment['status'] =
      allVerified
        ? consignment.status
        : consignment.status === 'Ready_For_Export' || consignment.status === 'In_Transit' || consignment.status === 'Customs_Cleared'
          ? 'Pending_Verification'
          : consignment.status;

    const newConsignment: ExportConsignment = {
      ...consignment,
      status: safeStatus,
      id: `CONS-${String(this.consignments.length + 1).padStart(2, '0')}`,
      phytosanitaryCertId: phytoId
    };

    newConsignment.cropBatches.forEach(bId => {
      const batch = this.batches.find(b => b.batchId === bId);
      if (batch && this.isBatchVerifiedForExport(bId).verified) {
        batch.status = 'In_Consignment';
      }
    });

    this.consignments.unshift(newConsignment);
    this.savePreviewState();
    return newConsignment;
  }

  public updateConsignmentStatus(id: string, nextStatus: ExportConsignment['status']): { ok: boolean; error?: string } {
    const target = this.consignments.find(c => c.id === id);
    if (!target) return { ok: false, error: 'Consignment not found' };

    const requiresCompliance =
      nextStatus === 'Ready_For_Export' || nextStatus === 'In_Transit' || nextStatus === 'Customs_Cleared';

    if (requiresCompliance) {
      for (const bId of target.cropBatches) {
        const check = this.isBatchVerifiedForExport(bId);
        if (!check.verified) {
          return {
            ok: false,
            error: `Cannot mark ${nextStatus.replace(/_/g, ' ')}: Batch ${bId} — ${check.reason}.`,
          };
        }
      }
    }

    target.status = nextStatus;
    if (nextStatus === 'Customs_Cleared') {
      target.cropBatches.forEach(bId => {
        const batch = this.batches.find(b => b.batchId === bId);
        if (batch) batch.status = 'Export_Cleared';
      });
    }
    this.savePreviewState();
    return { ok: true };
  }

  public async createConsignmentAsync(
    consignment: Omit<ExportConsignment, 'id' | 'dbId' | 'phytosanitaryCertId'>
  ): Promise<ActionResult<ExportConsignment>> {
    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with an Exporter or Officer account to register consignments in Supabase.',
        };
      }

      const linkedBatches = consignment.cropBatches
        .map((code) => this.getBatch(code))
        .filter((b): b is CropBatch => Boolean(b));

      if (linkedBatches.some((b) => !b.dbId)) {
        return {
          ok: false,
          error: 'All attached crop batches must be saved in Supabase first.',
        };
      }

      const phytoId = `OD-PHYTO-${consignment.destinationCountry.slice(0, 2).toUpperCase()}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const allVerified =
        consignment.cropBatches.length > 0 &&
        consignment.cropBatches.every((bId) => this.isBatchVerifiedForExport(bId).verified);
      const safeStatus: ExportConsignment['status'] = allVerified
        ? consignment.status
        : consignment.status === 'Ready_For_Export' ||
            consignment.status === 'In_Transit' ||
            consignment.status === 'Customs_Cleared'
          ? 'Pending_Verification'
          : consignment.status;

      try {
        const created = await supabaseApi.createConsignment(
          this.authUser.id,
          { ...consignment, status: safeStatus, phytosanitaryCertId: phytoId },
          linkedBatches
        );
        await this.refreshFromSupabase();
        return { ok: true, data: created };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save export consignment.';
        return { ok: false, error: msg };
      }
    }

    const createdLocal = this.addConsignment(consignment);
    return { ok: true, data: createdLocal };
  }

  public async updateConsignmentStatusAsync(
    id: string,
    nextStatus: ExportConsignment['status']
  ): Promise<ActionResult<void>> {
    const target = this.consignments.find((c) => c.id === id || c.dbId === id);
    if (!target) {
      return { ok: false, error: 'Consignment not found.' };
    }

    const requiresCompliance =
      nextStatus === 'Ready_For_Export' || nextStatus === 'In_Transit' || nextStatus === 'Customs_Cleared';

    if (requiresCompliance) {
      for (const bId of target.cropBatches) {
        const check = this.isBatchVerifiedForExport(bId);
        if (!check.verified) {
          return {
            ok: false,
            error: `Cannot mark ${nextStatus.replace(/_/g, ' ')}: Batch ${bId} — ${check.reason}.`,
          };
        }
      }
    }

    if (isSupabaseConfigured) {
      if (!this.authUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Please sign in with an Exporter or Officer account to update consignment status.',
        };
      }
      if (!target.dbId) {
        return { ok: false, error: 'Consignment must be synced with Supabase before status updates.' };
      }
      try {
        const linkedBatches = target.cropBatches
          .map((code) => this.getBatch(code))
          .filter((b): b is CropBatch => Boolean(b));
        await supabaseApi.updateConsignmentStatus(target.dbId, nextStatus, linkedBatches);
        await this.refreshFromSupabase();
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update consignment status.';
        return { ok: false, error: msg };
      }
    }

    const localResult = this.updateConsignmentStatus(id, nextStatus);
    return localResult.ok ? { ok: true } : { ok: false, error: localResult.error };
  }

  public resetToDemo() {
    this.farms = INITIAL_FARMS;
    this.pesticides = INITIAL_PESTICIDES;
    this.tests = INITIAL_TESTS;
    this.batches = INITIAL_BATCHES;
    this.consignments = INITIAL_CONSIGNMENTS;
    this.auditHistory = [];
    this.savePreviewState();
  }
}

export const store = new DataStore();
