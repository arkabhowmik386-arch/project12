export type UserRole = 'farmer' | 'officer' | 'laboratory' | 'exporter';

export interface FarmBoundary {
  type: 'Polygon';
  coordinates: [number, number][]; // [lat, lng]
}

export interface Farm {
  id: string;
  name: string;
  farmerName: string;
  farmerPhone: string;
  village: string;
  district: string;
  khataNumber: string;
  areaHa: number;
  primaryCrop: string;
  giCertified: boolean;
  giCode: string;
  krushakOdishaId: string;
  boundary: FarmBoundary;
  centroid: [number, number];
  bufferIntegrity: string;
  createdAt: string;
}

export interface PesticideApplication {
  id: string;
  farmId: string;
  farmName: string;
  cropName: string;
  batchId?: string;
  productName: string;
  activeIngredient: string;
  targetPest: string;
  applicationDate: string;
  volumeLiters: number;
  dosage: string;
  phiDays: number;
  expectedHarvestDate: string;
  isSafeForHarvest: boolean;
  daysRemaining: number;
  notes?: string;
  appliedBy: string;
  verificationStatus: 'verified_clean' | 'phi_lockout' | 'warning';
}

export interface ResidueTest {
  id: string;
  sampleId: string;
  batchId: string;
  crop: string;
  farmerName: string;
  district: string;
  laboratory: string;
  testDate: string;
  instrument: string;
  analytes: {
    name: string;
    compoundClass: string;
    measuredResidue: number; // mg/kg
    mrlLimit: number; // mg/kg
    unit: string;
    isCompliant: boolean;
    percentageOfLimit: number;
  }[];
  curcuminPercentage?: number;
  overallStatus: 'compliant' | 'near_limit' | 'exceeds_limit' | 'pending';
  testedBy: string;
  certificateHash: string;
  targetMarket: string;
  attachedReportName?: string;
}

export interface CropBatch {
  id: string;
  batchId: string; // e.g. OD-KND-2025-084
  cropName: string;
  variety: string;
  farmId: string;
  farmName: string;
  farmerName: string;
  district: string;
  quantityTons: number;
  harvestDate: string;
  processingFacility: string;
  portOfExport: string;
  curcuminPercentage?: number;
  grade: string;
  status: 'Cultivating' | 'PHI_Lockout' | 'Tested_Compliant' | 'Passport_Issued' | 'In_Consignment' | 'Export_Cleared';
  pesticideApplications: string[]; // IDs
  testReportId?: string;
  passportId?: string;
  tokenHash: string;
  qrCodeUrl?: string;
}

export interface ExportConsignment {
  id: string;
  consignmentNumber: string;
  exporterName: string;
  destinationCountry: string;
  destinationPort: string;
  cropBatches: string[]; // batch IDs
  totalVolumeTons: number;
  shippingLine: string;
  vesselName: string;
  containerId: string;
  reeferTempC: number;
  status: 'Draft' | 'Pending_Verification' | 'Ready_For_Export' | 'At_Risk' | 'In_Transit' | 'Customs_Cleared';
  createdDate: string;
  departureDate: string;
  etaDestination: string;
  phytosanitaryCertId: string;
  billOfLading: string;
}
