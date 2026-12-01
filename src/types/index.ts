export type UserRole = 'farmer' | 'officer' | 'laboratory' | 'exporter';
export type PhiStatus = 'Waiting Period' | 'Harvest Date Reached' | 'Needs Verification';

export interface UserProfile {
  id: string;
  farmerCode: string;
  fullName: string;
  phone?: string;
  village?: string;
  district: string;
  role: UserRole;
  preferredLanguage: 'en' | 'or';
}

export interface FarmBoundary {
  type: 'Polygon';
  coordinates: [number, number][]; // [lat, lng]
}

export interface Farm {
  id: string;
  dbId?: string; // Supabase UUID when persisted
  ownerId?: string;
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

export interface VerifiedPesticideLabel {
  id: string;
  productName: string;
  activeIngredient: string;
  targetCrop: string;
  phiDays: number | null;
  verificationStatus: 'verified_label' | 'needs_verification';
  labelSource?: string;
  notes?: string;
}

export interface PesticideApplication {
  id: string;
  farmerId: string;
  farmId: string;
  farmDbId?: string;
  farmName: string;
  fieldName: string;
  cropName: string;
  batchId?: string; // Batch code e.g. AT-OD-2026-001
  batchDbId?: string; // Supabase crop_batches.id
  pesticideLabelId?: string;
  productName: string;
  activeIngredient: string;
  targetPest: string;
  applicationDate: string; // YYYY-MM-DD
  sprayDateTime: string; // ISO datetime string
  quantityAmount: number;
  quantityUnit: string;
  volumeLiters: number;
  dosage: string;
  applicationMethod: string;
  phiDays: number | null;
  earliestHarvestDate: string | null;
  phiStatus: PhiStatus;
  phiVerified: boolean;
  expectedHarvestDate: string;
  isSafeForHarvest: boolean;
  daysRemaining: number;
  notes?: string;
  appliedBy: string;
  revisionNumber: number;
  verificationStatus: 'verified_clean' | 'phi_lockout' | 'warning';
}

export interface SprayAuditEntry {
  id: string;
  sprayRecordId: string;
  farmerId: string;
  action: 'INSERT' | 'UPDATE';
  revisionNumber: number;
  previousSnapshot: Record<string, unknown>;
  changedBy: string | null;
  changedAt: string;
}

export interface ResidueTest {
  id: string;
  dbId?: string;
  sampleId: string;
  batchId: string;
  batchDbId?: string;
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
  dbId?: string; // Supabase UUID
  publicPassportId?: string;
  batchId: string; // e.g. OD-KND-2025-084 or AT-OD-2026-001
  cropName: string;
  variety: string;
  farmId: string;
  farmDbId?: string;
  farmerId?: string;
  farmName: string;
  farmerName: string;
  district: string;
  quantityTons: number;
  plantingDate?: string;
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
  dbId?: string;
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

/**
 * Privacy-safe public representation returned by public QR scans (`get_public_crop_passport` RPC).
 * Excludes farmer phone numbers, personal IDs, home addresses, and private PII.
 */
export interface PublicCropPassport {
  publicPassportId: string;
  batchId: string;
  cropName: string;
  variety: string;
  plantingDate: string | null;
  harvestDate: string;
  quantityTons: number;
  grade: string;
  curcuminPercentage?: number;
  processingFacility: string;
  portOfExport: string;
  status: CropBatch['status'];
  tokenHash: string;
  farmOrigin: {
    farmCode: string;
    farmName: string;
    village: string;
    district: string;
    areaHa: number;
    giCertified: boolean;
    giCode?: string;
  };
  pesticideHistory: {
    pesticideName: string;
    activeIngredient: string;
    dosage: string;
    applicationMethod: string;
    fieldName: string;
    sprayAt: string;
    phiDays: number | null;
    earliestHarvestDate: string | null;
    phiStatus: PhiStatus;
  }[];
  labReport: {
    sampleId: string;
    laboratoryName: string;
    instrument: string;
    targetCountry: string;
    testDate: string;
    overallStatus: ResidueTest['overallStatus'];
    analytes: ResidueTest['analytes'];
    curcuminPercentage?: number;
    certificateHash: string;
  } | null;
  consignment: {
    consignmentNumber: string;
    exporterName: string;
    destinationCountry: string;
    destinationPort: string;
    status: ExportConsignment['status'];
    departureDate: string | null;
    phytosanitaryCertId: string;
  } | null;
}

export interface WeatherPreference {
  farmId?: string | null;
  district: string;
  latitude: number;
  longitude: number;
  useGps: boolean;
  preferredLanguage: 'en' | 'or';
  updatedAt?: string;
}
