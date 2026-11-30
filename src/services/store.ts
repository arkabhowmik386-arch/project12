import { Farm, PesticideApplication, ResidueTest, CropBatch, ExportConsignment, UserRole } from '../types';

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
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    cropName: 'Kandhamal Organic Haldi',
    batchId: 'OD-KND-2025-084',
    productName: 'Cold-Pressed Neem Oil (3000 PPM)',
    activeIngredient: 'Azadirachtin (Bio-Extract)',
    targetPest: 'Rhizome Scale & Shoot Borer',
    applicationDate: '2025-01-15',
    volumeLiters: 30,
    dosage: '5ml / Liter',
    phiDays: 3,
    expectedHarvestDate: '2025-02-18',
    isSafeForHarvest: true,
    daysRemaining: 0,
    appliedBy: 'Bikash Pradhan (Self)',
    verificationStatus: 'verified_clean',
    notes: 'Certified NPOP Organic input from Block Agriculture Office'
  },
  {
    id: 'PEST-02',
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    cropName: 'Kandhamal Organic Haldi',
    batchId: 'OD-KND-2025-084',
    productName: 'Jeevamrutha Bio-Culture',
    activeIngredient: 'Desi Cow Dung & Microorganisms',
    targetPest: 'Soil Bio-Activation & Wilt Prevention',
    applicationDate: '2025-01-28',
    volumeLiters: 50,
    dosage: '100% Organic Drench',
    phiDays: 0,
    expectedHarvestDate: '2025-02-18',
    isSafeForHarvest: true,
    daysRemaining: 0,
    appliedBy: 'Bikash Pradhan (Self)',
    verificationStatus: 'verified_clean',
    notes: 'Traditional 10-day fermented input'
  },
  {
    id: 'PEST-03',
    farmId: 'FARM-02',
    farmName: 'Plot #12B — Semiliguda Highlands',
    cropName: 'Koraput Shaded Arabica Coffee',
    batchId: 'OD-KRP-2025-112',
    productName: 'Trichoderma Viride Bio-Fungicide',
    activeIngredient: 'Trichoderma Viride 1.5% WP',
    targetPest: 'Coffee Berry Borer & Rust',
    applicationDate: '2025-02-10',
    volumeLiters: 25,
    dosage: '2.5g / Liter',
    phiDays: 14,
    expectedHarvestDate: '2025-03-05',
    isSafeForHarvest: false,
    daysRemaining: 4,
    appliedBy: 'Laxman Muduli',
    verificationStatus: 'phi_lockout',
    notes: 'PHI active. Automatic harvest lockout until 24 Feb.'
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
    batchId: 'OD-KND-2025-084',
    cropName: 'Kandhamal Golden Turmeric (Curcuma longa L.)',
    variety: 'GI Single Origin Organic Super-Grade',
    farmId: 'FARM-01',
    farmName: 'Plot #84A — Daringbadi Valley',
    farmerName: 'Bikash Pradhan',
    district: 'Kandhamal',
    quantityTons: 12.4,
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
    batchId: 'OD-KRP-2025-112',
    cropName: 'Koraput Shaded Arabica Coffee Beans',
    variety: 'High Altitude Washed Parchment Arabica',
    farmId: 'FARM-02',
    farmName: 'Plot #12B — Semiliguda Highlands',
    farmerName: 'Laxman Muduli',
    district: 'Koraput',
    quantityTons: 8.5,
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
    batchId: 'OD-KND-2025-099',
    cropName: 'Daringbadi Organic Ginger (Dry Flakes)',
    variety: 'Indigenous Tribal Rhizome',
    farmId: 'FARM-03',
    farmName: 'Plot #34C — Phulbani Sub-Division',
    farmerName: 'Sunita Majhi',
    district: 'Kandhamal',
    quantityTons: 6.2,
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

// In-memory + localStorage unified reactive store
class DataStore {
  private farms: Farm[] = [];
  private pesticides: PesticideApplication[] = [];
  private tests: ResidueTest[] = [];
  private batches: CropBatch[] = [];
  private consignments: ExportConsignment[] = [];
  private activeRole: UserRole = 'farmer';
  private currentLanguage: 'en' | 'or' = 'en';
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedFarms = localStorage.getItem('agritrace_farms');
      this.farms = storedFarms ? JSON.parse(storedFarms) : INITIAL_FARMS;

      const storedPest = localStorage.getItem('agritrace_pesticides');
      this.pesticides = storedPest ? JSON.parse(storedPest) : INITIAL_PESTICIDES;

      const storedTests = localStorage.getItem('agritrace_tests');
      this.tests = storedTests ? JSON.parse(storedTests) : INITIAL_TESTS;

      const storedBatches = localStorage.getItem('agritrace_batches');
      this.batches = storedBatches ? JSON.parse(storedBatches) : INITIAL_BATCHES;

      const storedCons = localStorage.getItem('agritrace_consignments');
      this.consignments = storedCons ? JSON.parse(storedCons) : INITIAL_CONSIGNMENTS;

      const storedRole = localStorage.getItem('agritrace_role');
      if (storedRole && ['farmer', 'officer', 'laboratory', 'exporter'].includes(storedRole)) {
        this.activeRole = storedRole as UserRole;
      }

      const storedLang = localStorage.getItem('agritrace_lang');
      if (storedLang && (storedLang === 'en' || storedLang === 'or')) {
        this.currentLanguage = storedLang as 'en' | 'or';
      }
    } catch {
      this.farms = INITIAL_FARMS;
      this.pesticides = INITIAL_PESTICIDES;
      this.tests = INITIAL_TESTS;
      this.batches = INITIAL_BATCHES;
      this.consignments = INITIAL_CONSIGNMENTS;
    }
  }

  private saveState() {
    try {
      localStorage.setItem('agritrace_farms', JSON.stringify(this.farms));
      localStorage.setItem('agritrace_pesticides', JSON.stringify(this.pesticides));
      localStorage.setItem('agritrace_tests', JSON.stringify(this.tests));
      localStorage.setItem('agritrace_batches', JSON.stringify(this.batches));
      localStorage.setItem('agritrace_consignments', JSON.stringify(this.consignments));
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

  // Role & Language
  public getRole(): UserRole {
    return this.activeRole;
  }

  public setRole(role: UserRole) {
    this.activeRole = role;
    this.saveState();
  }

  public getLanguage(): 'en' | 'or' {
    return this.currentLanguage;
  }

  public setLanguage(lang: 'en' | 'or') {
    this.currentLanguage = lang;
    this.saveState();
  }

  // Farms
  public getFarms(): Farm[] {
    return [...this.farms];
  }

  public getFarm(id: string): Farm | undefined {
    return this.farms.find(f => f.id === id);
  }

  public addFarm(farm: Omit<Farm, 'id' | 'createdAt'>): Farm {
    const newFarm: Farm = {
      ...farm,
      id: `FARM-${String(this.farms.length + 1).padStart(2, '0')}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.farms.unshift(newFarm);
    this.saveState();
    return newFarm;
  }

  // Pesticide Records
  public getPesticides(): PesticideApplication[] {
    return [...this.pesticides];
  }

  public addPesticide(record: Omit<PesticideApplication, 'id'>): PesticideApplication {
    const newRecord: PesticideApplication = {
      ...record,
      id: `PEST-${String(this.pesticides.length + 1).padStart(2, '0')}`
    };
    this.pesticides.unshift(newRecord);

    // If batch linked, update batch
    if (newRecord.batchId) {
      const batch = this.batches.find(b => b.batchId === newRecord.batchId);
      if (batch) {
        if (!batch.pesticideApplications.includes(newRecord.id)) {
          batch.pesticideApplications.push(newRecord.id);
        }
        if (!newRecord.isSafeForHarvest) {
          batch.status = 'PHI_Lockout';
        }
      }
    }
    this.saveState();
    return newRecord;
  }

  public updatePesticide(id: string, updates: Omit<PesticideApplication, 'id'>): PesticideApplication | undefined {
    const index = this.pesticides.findIndex(p => p.id === id);
    if (index === -1) return undefined;

    const updatedRecord: PesticideApplication = {
      ...updates,
      id
    };
    this.pesticides[index] = updatedRecord;

    if (updatedRecord.batchId) {
      const batch = this.batches.find(b => b.batchId === updatedRecord.batchId);
      if (batch) {
        if (!batch.pesticideApplications.includes(id)) {
          batch.pesticideApplications.push(id);
        }
        if (!updatedRecord.isSafeForHarvest && batch.status === 'Cultivating') {
          batch.status = 'PHI_Lockout';
        }
      }
    }

    this.saveState();
    return updatedRecord;
  }

  public deletePesticide(id: string): boolean {
    const prevLen = this.pesticides.length;
    this.pesticides = this.pesticides.filter(p => p.id !== id);
    if (this.pesticides.length !== prevLen) {
      this.batches.forEach(b => {
        b.pesticideApplications = b.pesticideApplications.filter(pId => pId !== id);
      });
      this.saveState();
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

    // Update corresponding crop batch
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

    this.saveState();
    return newTest;
  }

  // Crop Batches
  public getBatches(): CropBatch[] {
    return [...this.batches];
  }

  public getBatch(batchId: string): CropBatch | undefined {
    return this.batches.find(b => b.batchId === batchId || b.id === batchId);
  }

  public addBatch(batch: Omit<CropBatch, 'id' | 'tokenHash'>): CropBatch {
    const token = '0x' + Array.from({ length: 20 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
    const newBatch: CropBatch = {
      ...batch,
      id: `BATCH-${String(this.batches.length + 1).padStart(2, '0')}`,
      tokenHash: token
    };
    this.batches.unshift(newBatch);
    this.saveState();
    return newBatch;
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
    const unsafePest = this.pesticides.find(
      p => (p.batchId === batch.batchId || batch.pesticideApplications.includes(p.id)) && !p.isSafeForHarvest
    );
    if (unsafePest && batch.status === 'PHI_Lockout') {
      return { verified: false, reason: 'Active Pre-Harvest Interval lockout unresolved' };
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

    // Mark included verified batches as In_Consignment
    newConsignment.cropBatches.forEach(bId => {
      const batch = this.batches.find(b => b.batchId === bId);
      if (batch && this.isBatchVerifiedForExport(bId).verified) {
        batch.status = 'In_Consignment';
      }
    });

    this.consignments.unshift(newConsignment);
    this.saveState();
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
    this.saveState();
    return { ok: true };
  }

  public resetToDemo() {
    this.farms = INITIAL_FARMS;
    this.pesticides = INITIAL_PESTICIDES;
    this.tests = INITIAL_TESTS;
    this.batches = INITIAL_BATCHES;
    this.consignments = INITIAL_CONSIGNMENTS;
    this.saveState();
  }
}

export const store = new DataStore();
