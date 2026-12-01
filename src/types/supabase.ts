export type DbUserRole = 'farmer' | 'officer' | 'laboratory' | 'exporter';
export type DbLanguage = 'en' | 'or';
export type DbPhiStatus = 'Waiting Period' | 'Harvest Date Reached' | 'Needs Verification';

export interface DbProfile {
  id: string;
  farmer_code: string | null;
  full_name: string;
  phone: string | null;
  village: string | null;
  district: string | null;
  role: DbUserRole;
  preferred_language: DbLanguage;
  created_at: string;
  updated_at: string;
}

export interface DbFarm {
  id: string;
  owner_id: string;
  farm_code: string;
  name: string;
  farmer_name: string;
  farmer_phone: string | null;
  village: string;
  district: string;
  khata_number: string | null;
  area_ha: number;
  primary_crop: string;
  gi_certified: boolean;
  gi_code: string | null;
  krushak_odisha_id: string | null;
  boundary_geojson: {
    type: 'Polygon';
    coordinates: [number, number][];
  };
  centroid_lat: number;
  centroid_lng: number;
  buffer_integrity: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPesticideLabel {
  id: string;
  product_name: string;
  active_ingredient: string;
  target_crop: string;
  phi_days: number | null;
  verification_status: 'verified_label' | 'needs_verification';
  label_source: string | null;
  verified_by: string | null;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCropBatch {
  id: string;
  batch_code: string;
  public_passport_id: string;
  farm_id: string;
  farmer_id: string;
  crop_name: string;
  variety: string;
  planting_date: string;
  harvest_date: string;
  quantity_tons: number;
  processing_facility: string | null;
  port_of_export: string | null;
  curcumin_percentage: number | null;
  grade: string;
  status: string;
  is_public_approved: boolean;
  token_hash: string;
  created_at: string;
  updated_at: string;
}

export interface DbSprayRecord {
  id: string;
  farmer_id: string;
  farm_id: string;
  batch_id: string | null;
  pesticide_label_id: string | null;
  crop_name: string;
  field_name: string;
  pesticide_name: string;
  active_ingredient: string;
  quantity_amount: number;
  quantity_unit: string;
  dosage: string;
  application_method: string;
  target_pest: string | null;
  spray_at: string;
  expected_harvest_date: string;
  phi_days: number | null;
  earliest_harvest_date: string | null;
  phi_status: DbPhiStatus;
  notes: string | null;
  revision_number: number;
  created_at: string;
  updated_at: string;
}

export interface DbSprayAuditHistory {
  id: string;
  spray_record_id: string;
  farmer_id: string;
  action: 'INSERT' | 'UPDATE';
  revision_number: number;
  previous_snapshot: Record<string, unknown>;
  changed_by: string | null;
  changed_at: string;
}

export interface DbLabReport {
  id: string;
  sample_id: string;
  batch_id: string;
  farmer_id: string;
  laboratory_name: string;
  tested_by: string | null;
  analyst_name: string;
  instrument: string;
  target_country: string;
  test_date: string;
  analytes: Array<{
    name: string;
    compoundClass: string;
    measuredResidue: number;
    mrlLimit: number;
    unit: string;
    isCompliant: boolean;
    percentageOfLimit: number;
  }>;
  curcumin_percentage: number | null;
  overall_status: 'compliant' | 'near_limit' | 'exceeds_limit' | 'pending';
  report_file_name: string | null;
  report_file_url: string | null;
  certificate_hash: string;
  created_at: string;
  updated_at: string;
}

export interface DbExportConsignment {
  id: string;
  consignment_number: string;
  exporter_id: string;
  exporter_name: string;
  destination_country: string;
  destination_port: string;
  total_volume_tons: number;
  shipping_line: string | null;
  vessel_name: string | null;
  container_id: string | null;
  reefer_temp_c: number | null;
  status: 'Draft' | 'Pending_Verification' | 'Ready_For_Export' | 'At_Risk' | 'In_Transit' | 'Customs_Cleared';
  departure_date: string | null;
  eta_destination: string | null;
  phytosanitary_cert_id: string;
  bill_of_lading: string | null;
  created_at: string;
  updated_at: string;
  consignment_batches?: Array<{ batch_id: string }>;
}

export interface DbWeatherPreference {
  id: string;
  user_id: string;
  farm_id: string | null;
  district: string;
  latitude: number;
  longitude: number;
  use_gps: boolean;
  preferred_language: DbLanguage;
  updated_at: string;
}
