import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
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
} from '../types';
import {
  DbCropBatch,
  DbExportConsignment,
  DbFarm,
  DbLabReport,
  DbPesticideLabel,
  DbProfile,
  DbSprayAuditHistory,
  DbSprayRecord,
  DbWeatherPreference,
} from '../types/supabase';
import { calculatePhiStatus } from './phi';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
  }
  return supabase;
}

function mapProfile(row: DbProfile): UserProfile {
  return {
    id: row.id,
    farmerCode: row.farmer_code || `KRO-${row.id.slice(0, 7).toUpperCase()}`,
    fullName: row.full_name,
    phone: row.phone || undefined,
    village: row.village || undefined,
    district: row.district || 'Kandhamal',
    role: row.role,
    preferredLanguage: row.preferred_language || 'en',
  };
}

function mapFarm(row: DbFarm): Farm {
  const coordinates = Array.isArray(row.boundary_geojson?.coordinates)
    ? row.boundary_geojson.coordinates
    : [
        [row.centroid_lat, row.centroid_lng] as [number, number],
      ];

  return {
    id: row.farm_code || row.id,
    dbId: row.id,
    ownerId: row.owner_id,
    name: row.name,
    farmerName: row.farmer_name,
    farmerPhone: row.farmer_phone || '',
    village: row.village,
    district: row.district,
    khataNumber: row.khata_number || '',
    areaHa: Number(row.area_ha),
    primaryCrop: row.primary_crop,
    giCertified: row.gi_certified,
    giCode: row.gi_code || '',
    krushakOdishaId: row.krushak_odisha_id || '',
    boundary: {
      type: 'Polygon',
      coordinates,
    },
    centroid: [row.centroid_lat, row.centroid_lng],
    bufferIntegrity: row.buffer_integrity || 'Verified Farm Boundary',
    createdAt: row.created_at.split('T')[0],
  };
}

function mapBatch(row: DbCropBatch, farms: Farm[]): CropBatch {
  const farm = farms.find((f) => f.dbId === row.farm_id || f.id === row.farm_id);
  return {
    id: row.id,
    dbId: row.id,
    publicPassportId: row.public_passport_id,
    batchId: row.batch_code,
    cropName: row.crop_name,
    variety: row.variety,
    farmId: farm?.id || row.farm_id,
    farmDbId: row.farm_id,
    farmerId: row.farmer_id,
    farmName: farm?.name || 'Registered Farm',
    farmerName: farm?.farmerName || 'Registered Farmer',
    district: farm?.district || 'Kandhamal',
    quantityTons: Number(row.quantity_tons),
    plantingDate: row.planting_date,
    harvestDate: row.harvest_date,
    processingFacility: row.processing_facility || 'State GI Processing Hub',
    portOfExport: row.port_of_export || 'Visakhapatnam Maritime Corridor',
    curcuminPercentage: row.curcumin_percentage ?? undefined,
    grade: row.grade,
    status: (row.status as CropBatch['status']) || 'Cultivating',
    pesticideApplications: [],
    passportId: row.public_passport_id,
    tokenHash: row.token_hash,
  };
}

function mapSprayRecord(row: DbSprayRecord, farms: Farm[], batches: CropBatch[], profile: UserProfile | null): PesticideApplication {
  const farm = farms.find((f) => f.dbId === row.farm_id || f.id === row.farm_id);
  const batch = batches.find((b) => b.dbId === row.batch_id || b.id === row.batch_id);
  const phiCalc = calculatePhiStatus(row.spray_at, row.phi_days);
  const appDate = row.spray_at.split('T')[0];

  return {
    id: row.id,
    farmerId: row.farmer_id,
    farmId: farm?.id || row.farm_id,
    farmDbId: row.farm_id,
    farmName: farm?.name || 'Registered Farm',
    fieldName: row.field_name,
    cropName: row.crop_name,
    batchId: batch?.batchId,
    batchDbId: row.batch_id || undefined,
    pesticideLabelId: row.pesticide_label_id || undefined,
    productName: row.pesticide_name,
    activeIngredient: row.active_ingredient,
    targetPest: row.target_pest || '',
    applicationDate: appDate,
    sprayDateTime: row.spray_at,
    quantityAmount: Number(row.quantity_amount),
    quantityUnit: row.quantity_unit,
    volumeLiters: Number(row.quantity_amount),
    dosage: row.dosage,
    applicationMethod: row.application_method,
    phiDays: row.phi_days,
    earliestHarvestDate: phiCalc.earliestHarvestDate || row.earliest_harvest_date,
    phiStatus: phiCalc.phiStatus,
    phiVerified: phiCalc.phiVerified,
    expectedHarvestDate: row.expected_harvest_date,
    isSafeForHarvest: phiCalc.phiStatus === 'Harvest Date Reached',
    daysRemaining: phiCalc.remainingDays,
    notes: row.notes || undefined,
    appliedBy: farm?.farmerName || profile?.fullName || 'Farmer',
    revisionNumber: row.revision_number || 1,
    verificationStatus:
      phiCalc.phiStatus === 'Harvest Date Reached'
        ? 'verified_clean'
        : phiCalc.phiStatus === 'Waiting Period'
          ? 'phi_lockout'
          : 'warning',
  };
}

function mapAuditRow(row: DbSprayAuditHistory): SprayAuditEntry {
  return {
    id: row.id,
    sprayRecordId: row.spray_record_id,
    farmerId: row.farmer_id,
    action: row.action,
    revisionNumber: row.revision_number,
    previousSnapshot: row.previous_snapshot,
    changedBy: row.changed_by,
    changedAt: row.changed_at,
  };
}

function mapPesticideLabel(row: DbPesticideLabel): VerifiedPesticideLabel {
  return {
    id: row.id,
    productName: row.product_name,
    activeIngredient: row.active_ingredient,
    targetCrop: row.target_crop,
    phiDays: row.phi_days,
    verificationStatus: row.verification_status,
    labelSource: row.label_source || undefined,
    notes: row.notes || undefined,
  };
}

function mapLabReport(row: DbLabReport, batches: CropBatch[]): ResidueTest {
  const batch = batches.find((b) => b.dbId === row.batch_id || b.id === row.batch_id);
  return {
    id: row.id,
    dbId: row.id,
    sampleId: row.sample_id,
    batchId: batch?.batchId || row.batch_id,
    batchDbId: row.batch_id,
    crop: batch?.cropName || 'Odisha Export Produce',
    farmerName: batch?.farmerName || 'Registered Grower',
    district: batch?.district || 'Odisha',
    laboratory: row.laboratory_name,
    testDate: row.test_date,
    instrument: row.instrument,
    analytes: Array.isArray(row.analytes) ? row.analytes : [],
    curcuminPercentage: row.curcumin_percentage ?? undefined,
    overallStatus: row.overall_status,
    testedBy: row.analyst_name,
    certificateHash: row.certificate_hash,
    targetMarket: row.target_country,
    attachedReportName: row.report_file_name || undefined,
  };
}

function mapConsignment(row: DbExportConsignment, batches: CropBatch[]): ExportConsignment {
  const linkedBatchCodes = (row.consignment_batches || [])
    .map((cb) => batches.find((b) => b.dbId === cb.batch_id || b.id === cb.batch_id)?.batchId)
    .filter((code): code is string => Boolean(code));

  return {
    id: row.id,
    dbId: row.id,
    consignmentNumber: row.consignment_number,
    exporterName: row.exporter_name,
    destinationCountry: row.destination_country,
    destinationPort: row.destination_port,
    cropBatches: linkedBatchCodes,
    totalVolumeTons: Number(row.total_volume_tons),
    shippingLine: row.shipping_line || 'Cold-Chain Maritime Liner',
    vesselName: row.vessel_name || 'Export Vessel',
    containerId: row.container_id || 'MSCU-482910',
    reeferTempC: row.reefer_temp_c ?? 14.0,
    status: row.status,
    createdDate: row.created_at.split('T')[0],
    departureDate: row.departure_date || '',
    etaDestination: row.eta_destination || '',
    phytosanitaryCertId: row.phytosanitary_cert_id,
    billOfLading: row.bill_of_lading || '',
  };
}

export const supabaseApi = {
  // ---------------------------------------------------------------------------
  // AUTHENTICATION & PROFILES
  // ---------------------------------------------------------------------------
  async getSession(): Promise<{ session: Session | null; user: User | null }> {
    const client = requireClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return { session: data.session, user: data.session?.user ?? null };
  },

  onAuthStateChange(callback: (session: Session | null) => void) {
    const client = requireClient();
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });
    return () => data.subscription.unsubscribe();
  },

  async signIn(email: string, password: string) {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signUp(params: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    village?: string;
    district?: string;
    role: UserRole;
    farmerCode?: string;
  }) {
    const client = requireClient();
    const { data, error } = await client.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          phone: params.phone || null,
          village: params.village || null,
          district: params.district || 'Kandhamal',
          role: params.role,
          farmer_code: params.farmerCode || undefined,
        },
      },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const client = requireClient();
    const { error } = await client.auth.signOut();
    if (error) throw error;
  },

  async fetchProfile(userId: string): Promise<UserProfile | null> {
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    return data ? mapProfile(data as DbProfile) : null;
  },

  async updateProfile(userId: string, updates: Partial<Omit<UserProfile, 'id'>>): Promise<UserProfile> {
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .update({
        farmer_code: updates.farmerCode,
        full_name: updates.fullName,
        phone: updates.phone ?? null,
        village: updates.village ?? null,
        district: updates.district,
        role: updates.role,
        preferred_language: updates.preferredLanguage,
      })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapProfile(data as DbProfile);
  },

  // ---------------------------------------------------------------------------
  // FARMS
  // ---------------------------------------------------------------------------
  async fetchFarms(): Promise<Farm[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('farms')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data as DbFarm[]) || []).map(mapFarm);
  },

  async createFarm(userId: string, farm: Omit<Farm, 'id' | 'createdAt' | 'dbId' | 'ownerId'>): Promise<Farm> {
    const client = requireClient();
    const farmCode = `FARM-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data, error } = await client
      .from('farms')
      .insert({
        owner_id: userId,
        farm_code: farmCode,
        name: farm.name,
        farmer_name: farm.farmerName,
        farmer_phone: farm.farmerPhone || null,
        village: farm.village,
        district: farm.district,
        khata_number: farm.khataNumber || null,
        area_ha: farm.areaHa,
        primary_crop: farm.primaryCrop,
        gi_certified: farm.giCertified,
        gi_code: farm.giCode || null,
        krushak_odisha_id: farm.krushakOdishaId || null,
        boundary_geojson: farm.boundary,
        centroid_lat: farm.centroid[0],
        centroid_lng: farm.centroid[1],
        buffer_integrity: farm.bufferIntegrity,
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapFarm(data as DbFarm);
  },

  // ---------------------------------------------------------------------------
  // VERIFIED PESTICIDE LABELS
  // ---------------------------------------------------------------------------
  async fetchPesticideLabels(): Promise<VerifiedPesticideLabel[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('pesticide_labels')
      .select('*')
      .order('product_name', { ascending: true });

    if (error) throw error;
    return ((data as DbPesticideLabel[]) || []).map(mapPesticideLabel);
  },

  async createPesticideLabel(
    verifiedBy: string,
    label: Omit<VerifiedPesticideLabel, 'id'>
  ): Promise<VerifiedPesticideLabel> {
    const client = requireClient();
    const { data, error } = await client
      .from('pesticide_labels')
      .insert({
        product_name: label.productName,
        active_ingredient: label.activeIngredient,
        target_crop: label.targetCrop,
        phi_days: label.phiDays,
        verification_status: label.verificationStatus,
        label_source: label.labelSource || null,
        verified_by: verifiedBy,
        verified_at: label.verificationStatus === 'verified_label' ? new Date().toISOString() : null,
        notes: label.notes || null,
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapPesticideLabel(data as DbPesticideLabel);
  },

  // ---------------------------------------------------------------------------
  // CROP BATCHES
  // ---------------------------------------------------------------------------
  async fetchCropBatches(farms: Farm[]): Promise<CropBatch[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('crop_batches')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data as DbCropBatch[]) || []).map((row) => mapBatch(row, farms));
  },

  async createCropBatch(
    userId: string,
    farmDbId: string,
    batch: {
      batchId: string;
      cropName: string;
      variety: string;
      plantingDate: string;
      harvestDate: string;
      quantityTons: number;
      processingFacility?: string;
      portOfExport?: string;
      grade?: string;
    },
    farms: Farm[]
  ): Promise<CropBatch> {
    const client = requireClient();
    const { data, error } = await client
      .from('crop_batches')
      .insert({
        batch_code: batch.batchId,
        farm_id: farmDbId,
        farmer_id: userId,
        crop_name: batch.cropName,
        variety: batch.variety,
        planting_date: batch.plantingDate,
        harvest_date: batch.harvestDate,
        quantity_tons: batch.quantityTons,
        processing_facility: batch.processingFacility || null,
        port_of_export: batch.portOfExport || null,
        grade: batch.grade || 'Export AAA',
        status: 'Cultivating',
        is_public_approved: true,
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapBatch(data as DbCropBatch, farms);
  },

  // ---------------------------------------------------------------------------
  // SPRAY RECORDS & AUDIT HISTORY
  // ---------------------------------------------------------------------------
  async fetchSprayRecords(
    farms: Farm[],
    batches: CropBatch[],
    profile: UserProfile | null
  ): Promise<PesticideApplication[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('spray_records')
      .select('*')
      .order('spray_at', { ascending: false });

    if (error) throw error;
    return ((data as DbSprayRecord[]) || []).map((row) => mapSprayRecord(row, farms, batches, profile));
  },

  async fetchSprayAuditHistory(sprayRecordId?: string): Promise<SprayAuditEntry[]> {
    const client = requireClient();
    let query = client
      .from('spray_audit_history')
      .select('*')
      .order('changed_at', { ascending: false });

    if (sprayRecordId) {
      query = query.eq('spray_record_id', sprayRecordId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return ((data as DbSprayAuditHistory[]) || []).map(mapAuditRow);
  },

  async createSprayRecord(
    userId: string,
    payload: {
      farmDbId: string;
      batchDbId?: string | null;
      pesticideLabelId?: string | null;
      cropName: string;
      fieldName: string;
      pesticideName: string;
      activeIngredient: string;
      quantityAmount: number;
      quantityUnit: string;
      dosage: string;
      applicationMethod: string;
      targetPest: string;
      sprayAt: string;
      expectedHarvestDate: string;
      phiDays: number | null;
      notes?: string;
    },
    farms: Farm[],
    batches: CropBatch[],
    profile: UserProfile | null
  ): Promise<PesticideApplication> {
    const client = requireClient();
    const phiCalc = calculatePhiStatus(payload.sprayAt, payload.phiDays);

    const { data, error } = await client
      .from('spray_records')
      .insert({
        farmer_id: userId,
        farm_id: payload.farmDbId,
        batch_id: payload.batchDbId || null,
        pesticide_label_id: payload.pesticideLabelId || null,
        crop_name: payload.cropName,
        field_name: payload.fieldName,
        pesticide_name: payload.pesticideName,
        active_ingredient: payload.activeIngredient,
        quantity_amount: payload.quantityAmount,
        quantity_unit: payload.quantityUnit,
        dosage: payload.dosage,
        application_method: payload.applicationMethod,
        target_pest: payload.targetPest || null,
        spray_at: payload.sprayAt,
        expected_harvest_date: payload.expectedHarvestDate,
        phi_days: phiCalc.phiDays,
        earliest_harvest_date: phiCalc.earliestHarvestDate,
        phi_status: phiCalc.phiStatus,
        notes: payload.notes || null,
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapSprayRecord(data as DbSprayRecord, farms, batches, profile);
  },

  async updateSprayRecord(
    recordId: string,
    payload: {
      farmDbId: string;
      batchDbId?: string | null;
      pesticideLabelId?: string | null;
      cropName: string;
      fieldName: string;
      pesticideName: string;
      activeIngredient: string;
      quantityAmount: number;
      quantityUnit: string;
      dosage: string;
      applicationMethod: string;
      targetPest: string;
      sprayAt: string;
      expectedHarvestDate: string;
      phiDays: number | null;
      notes?: string;
    },
    farms: Farm[],
    batches: CropBatch[],
    profile: UserProfile | null
  ): Promise<PesticideApplication> {
    const client = requireClient();
    const phiCalc = calculatePhiStatus(payload.sprayAt, payload.phiDays);

    // Trigger trg_spray_records_audit preserves OLD row in spray_audit_history automatically
    const { data, error } = await client
      .from('spray_records')
      .update({
        farm_id: payload.farmDbId,
        batch_id: payload.batchDbId || null,
        pesticide_label_id: payload.pesticideLabelId || null,
        crop_name: payload.cropName,
        field_name: payload.fieldName,
        pesticide_name: payload.pesticideName,
        active_ingredient: payload.activeIngredient,
        quantity_amount: payload.quantityAmount,
        quantity_unit: payload.quantityUnit,
        dosage: payload.dosage,
        application_method: payload.applicationMethod,
        target_pest: payload.targetPest || null,
        spray_at: payload.sprayAt,
        expected_harvest_date: payload.expectedHarvestDate,
        phi_days: phiCalc.phiDays,
        earliest_harvest_date: phiCalc.earliestHarvestDate,
        phi_status: phiCalc.phiStatus,
        notes: payload.notes || null,
      })
      .eq('id', recordId)
      .select('*')
      .single();

    if (error) throw error;
    return mapSprayRecord(data as DbSprayRecord, farms, batches, profile);
  },

  // ---------------------------------------------------------------------------
  // LABORATORY RESIDUE REPORTS
  // ---------------------------------------------------------------------------
  async fetchLabReports(batches: CropBatch[]): Promise<ResidueTest[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('lab_reports')
      .select('*')
      .order('test_date', { ascending: false });

    if (error) throw error;
    return ((data as DbLabReport[]) || []).map((row) => mapLabReport(row, batches));
  },

  async createLabReport(
    analystUserId: string,
    batch: CropBatch,
    report: Omit<ResidueTest, 'id' | 'dbId' | 'certificateHash'>
  ): Promise<ResidueTest> {
    const client = requireClient();
    if (!batch.dbId) {
      throw new Error('Target crop batch must be saved in Supabase before recording a laboratory report.');
    }

    const { data, error } = await client
      .from('lab_reports')
      .insert({
        sample_id: report.sampleId,
        batch_id: batch.dbId,
        farmer_id: batch.farmerId || analystUserId,
        laboratory_name: report.laboratory,
        tested_by: analystUserId,
        analyst_name: report.testedBy,
        instrument: report.instrument,
        target_country: report.targetMarket,
        test_date: report.testDate,
        analytes: report.analytes,
        curcumin_percentage: report.curcuminPercentage ?? null,
        overall_status: report.overallStatus,
        report_file_name: report.attachedReportName || null,
      })
      .select('*')
      .single();

    if (error) throw error;

    let nextBatchStatus: CropBatch['status'] = batch.status;
    if (report.overallStatus === 'compliant' || report.overallStatus === 'near_limit') {
      nextBatchStatus = 'Passport_Issued';
    } else if (report.overallStatus === 'exceeds_limit') {
      nextBatchStatus = 'PHI_Lockout';
    }

    await client
      .from('crop_batches')
      .update({
        status: nextBatchStatus,
        curcumin_percentage: report.curcuminPercentage ?? batch.curcuminPercentage ?? null,
      })
      .eq('id', batch.dbId);

    return mapLabReport(data as DbLabReport, [batch]);
  },

  // ---------------------------------------------------------------------------
  // EXPORT CONSIGNMENTS
  // ---------------------------------------------------------------------------
  async fetchConsignments(batches: CropBatch[]): Promise<ExportConsignment[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('export_consignments')
      .select('*, consignment_batches(batch_id)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data as DbExportConsignment[]) || []).map((row) => mapConsignment(row, batches));
  },

  async createConsignment(
    exporterUserId: string,
    consignment: Omit<ExportConsignment, 'id' | 'dbId'>,
    linkedBatches: CropBatch[]
  ): Promise<ExportConsignment> {
    const client = requireClient();
    const { data, error } = await client
      .from('export_consignments')
      .insert({
        consignment_number: consignment.consignmentNumber,
        exporter_id: exporterUserId,
        exporter_name: consignment.exporterName,
        destination_country: consignment.destinationCountry,
        destination_port: consignment.destinationPort,
        total_volume_tons: consignment.totalVolumeTons,
        shipping_line: consignment.shippingLine || null,
        vessel_name: consignment.vesselName || null,
        container_id: consignment.containerId || null,
        reefer_temp_c: consignment.reeferTempC ?? null,
        status: consignment.status,
        departure_date: consignment.departureDate || null,
        eta_destination: consignment.etaDestination || null,
        phytosanitary_cert_id: consignment.phytosanitaryCertId,
        bill_of_lading: consignment.billOfLading || null,
      })
      .select('*')
      .single();

    if (error) throw error;

    const batchDbIds = linkedBatches.map((b) => b.dbId).filter((id): id is string => Boolean(id));
    if (batchDbIds.length > 0) {
      const { error: linkErr } = await client
        .from('consignment_batches')
        .insert(batchDbIds.map((bDbId) => ({ consignment_id: (data as DbExportConsignment).id, batch_id: bDbId })));

      if (linkErr) throw linkErr;

      if (consignment.status === 'Ready_For_Export' || consignment.status === 'In_Transit') {
        await client.from('crop_batches').update({ status: 'In_Consignment' }).in('id', batchDbIds);
      }
    }

    return mapConsignment(
      {
        ...(data as DbExportConsignment),
        consignment_batches: batchDbIds.map((batch_id) => ({ batch_id })),
      },
      linkedBatches
    );
  },

  async updateConsignmentStatus(
    consignmentDbId: string,
    nextStatus: ExportConsignment['status'],
    linkedBatches: CropBatch[]
  ): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('export_consignments')
      .update({ status: nextStatus })
      .eq('id', consignmentDbId);

    if (error) throw error;

    const batchDbIds = linkedBatches.map((b) => b.dbId).filter((id): id is string => Boolean(id));
    if (batchDbIds.length > 0) {
      if (nextStatus === 'Customs_Cleared') {
        await client.from('crop_batches').update({ status: 'Export_Cleared' }).in('id', batchDbIds);
      } else if (nextStatus === 'Ready_For_Export' || nextStatus === 'In_Transit') {
        await client.from('crop_batches').update({ status: 'In_Consignment' }).in('id', batchDbIds);
      }
    }
  },

  // ---------------------------------------------------------------------------
  // PUBLIC QR CROP PASSPORT (PRIVACY-SAFE ANONYMOUS OR AUTHENTICATED LOOKUP)
  // ---------------------------------------------------------------------------
  async fetchPublicCropPassport(lookup: string): Promise<PublicCropPassport | null> {
    const client = requireClient();
    const trimmed = lookup.trim();
    if (!trimmed) return null;

    const { data, error } = await client.rpc('get_public_crop_passport', {
      p_lookup: trimmed,
    });

    if (error) throw error;
    if (!data) return null;

    const raw = data as Record<string, any>;
    const farmOriginRaw = (raw.farm_origin || {}) as Record<string, any>;
    const rawSprays = Array.isArray(raw.pesticide_history) ? raw.pesticide_history : [];
    const rawLab = raw.lab_report as Record<string, any> | null;
    const rawCons = raw.consignment as Record<string, any> | null;

    const pesticideHistory = rawSprays.map((s: Record<string, any>) => {
      const phiDays = typeof s.phi_days === 'number' ? s.phi_days : null;
      const sprayAt = String(s.spray_at || '');
      const phiCalc = calculatePhiStatus(sprayAt, phiDays);
      return {
        pesticideName: String(s.pesticide_name || ''),
        activeIngredient: String(s.active_ingredient || ''),
        dosage: String(s.dosage || ''),
        applicationMethod: String(s.application_method || ''),
        fieldName: String(s.field_name || ''),
        sprayAt,
        phiDays: phiCalc.phiDays,
        earliestHarvestDate: phiCalc.earliestHarvestDate || (s.earliest_harvest_date ? String(s.earliest_harvest_date) : null),
        phiStatus: phiCalc.phiStatus,
      };
    });

    return {
      publicPassportId: String(raw.public_passport_id || ''),
      batchId: String(raw.batch_code || ''),
      cropName: String(raw.crop_name || ''),
      variety: String(raw.variety || ''),
      plantingDate: raw.planting_date ? String(raw.planting_date) : null,
      harvestDate: String(raw.harvest_date || ''),
      quantityTons: Number(raw.quantity_tons || 0),
      grade: String(raw.grade || 'Export Standard'),
      curcuminPercentage: raw.curcumin_percentage !== null && raw.curcumin_percentage !== undefined
        ? Number(raw.curcumin_percentage)
        : undefined,
      processingFacility: String(raw.processing_facility || 'State GI Processing Hub'),
      portOfExport: String(raw.port_of_export || 'Visakhapatnam Maritime Corridor'),
      status: (raw.status as CropBatch['status']) || 'Cultivating',
      tokenHash: String(raw.token_hash || ''),
      farmOrigin: {
        farmCode: String(farmOriginRaw.farm_code || ''),
        farmName: String(farmOriginRaw.farm_name || 'Registered Odisha Farm'),
        village: String(farmOriginRaw.village || ''),
        district: String(farmOriginRaw.district || 'Odisha'),
        areaHa: Number(farmOriginRaw.area_ha || 0),
        giCertified: Boolean(farmOriginRaw.gi_certified),
        giCode: farmOriginRaw.gi_code ? String(farmOriginRaw.gi_code) : undefined,
      },
      pesticideHistory,
      labReport: rawLab
        ? {
            sampleId: String(rawLab.sample_id || ''),
            laboratoryName: String(rawLab.laboratory_name || ''),
            instrument: String(rawLab.instrument || ''),
            targetCountry: String(rawLab.target_country || ''),
            testDate: String(rawLab.test_date || ''),
            overallStatus: (rawLab.overall_status as ResidueTest['overallStatus']) || 'pending',
            analytes: Array.isArray(rawLab.analytes) ? rawLab.analytes : [],
            curcuminPercentage:
              rawLab.curcumin_percentage !== null && rawLab.curcumin_percentage !== undefined
                ? Number(rawLab.curcumin_percentage)
                : undefined,
            certificateHash: String(rawLab.certificate_hash || ''),
          }
        : null,
      consignment: rawCons
        ? {
            consignmentNumber: String(rawCons.consignment_number || ''),
            exporterName: String(rawCons.exporter_name || ''),
            destinationCountry: String(rawCons.destination_country || ''),
            destinationPort: String(rawCons.destination_port || ''),
            status: (rawCons.status as ExportConsignment['status']) || 'Pending_Verification',
            departureDate: rawCons.departure_date ? String(rawCons.departure_date) : null,
            phytosanitaryCertId: String(rawCons.phytosanitary_cert_id || ''),
          }
        : null,
    };
  },

  async fetchWeatherPreference(userId: string): Promise<DbWeatherPreference | null> {
    const client = requireClient();
    const { data, error } = await client
      .from('weather_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return (data as DbWeatherPreference | null) || null;
  },

  async upsertWeatherPreference(
    userId: string,
    pref: {
      farmDbId?: string | null;
      district: string;
      latitude: number;
      longitude: number;
      useGps: boolean;
      preferredLanguage: 'en' | 'or';
    }
  ): Promise<DbWeatherPreference> {
    const client = requireClient();
    const { data, error } = await client
      .from('weather_preferences')
      .upsert(
        {
          user_id: userId,
          farm_id: pref.farmDbId || null,
          district: pref.district,
          latitude: pref.latitude,
          longitude: pref.longitude,
          use_gps: pref.useGps,
          preferred_language: pref.preferredLanguage,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    return data as DbWeatherPreference;
  },
};
