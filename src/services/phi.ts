import { CropBatch, PesticideApplication, PhiStatus, VerifiedPesticideLabel } from '../types';

export interface PhiCalculationResult {
  phiDays: number | null;
  earliestHarvestDate: string | null;
  remainingDays: number;
  phiStatus: PhiStatus;
  phiVerified: boolean;
  labelSource?: string;
}

export interface ResolvedSprayPhi extends PhiCalculationResult {
  spray: PesticideApplication;
  elapsedDays: number;
}

export interface BatchPhiSummary {
  batchId: string;
  cropName: string;
  farmName: string;
  fieldNames: string[];
  applicationCount: number;
  lastApplication: PesticideApplication | null;
  earliestHarvestDate: string | null;
  remainingDays: number;
  phiDays: number | null;
  phiStatus: PhiStatus;
  unverifiedCount: number;
  resolvedSprays: ResolvedSprayPhi[];
}

export const PHI_DISCLAIMER =
  'PHI completion tracks verified waiting intervals only and does not guarantee MRL laboratory compliance.';

/**
 * Computes earliest harvest date, remaining waiting days, and PHI status.
 * IMPORTANT: If verified label PHI data is missing (`null` or undefined),
 * returns `"Needs Verification"` rather than inventing any waiting interval.
 */
export function calculatePhiStatus(
  sprayDateOrIso: string,
  phiDays: number | null | undefined,
  referenceDate: Date = new Date(),
  labelSource?: string
): PhiCalculationResult {
  if (phiDays === null || phiDays === undefined || Number.isNaN(Number(phiDays)) || phiDays < 0) {
    return {
      phiDays: null,
      earliestHarvestDate: null,
      remainingDays: 0,
      phiStatus: 'Needs Verification',
      phiVerified: false,
    };
  }

  const parsedSpray = new Date(sprayDateOrIso);
  if (Number.isNaN(parsedSpray.getTime())) {
    return {
      phiDays: null,
      earliestHarvestDate: null,
      remainingDays: 0,
      phiStatus: 'Needs Verification',
      phiVerified: false,
    };
  }

  const sprayDay = new Date(parsedSpray.getFullYear(), parsedSpray.getMonth(), parsedSpray.getDate());
  const earliestDay = new Date(sprayDay);
  earliestDay.setDate(earliestDay.getDate() + Math.floor(phiDays));

  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;
  const remainingDays = Math.max(0, Math.ceil((earliestDay.getTime() - today.getTime()) / msPerDay));

  const yyyy = earliestDay.getFullYear();
  const mm = String(earliestDay.getMonth() + 1).padStart(2, '0');
  const dd = String(earliestDay.getDate()).padStart(2, '0');

  return {
    phiDays: Math.floor(phiDays),
    earliestHarvestDate: `${yyyy}-${mm}-${dd}`,
    remainingDays,
    phiStatus: remainingDays > 0 ? 'Waiting Period' : 'Harvest Date Reached',
    phiVerified: true,
    labelSource,
  };
}

/**
 * Matches a spray application against verified `pesticide_labels` rows from Supabase
 * if the record itself does not carry an already-verified label PHI value.
 */
export function resolveSprayPhi(
  spray: PesticideApplication,
  verifiedLabels: VerifiedPesticideLabel[] = [],
  referenceDate: Date = new Date()
): ResolvedSprayPhi {
  let effectivePhiDays = spray.phiDays;
  let labelSource: string | undefined;

  if (spray.pesticideLabelId) {
    const matchedById = verifiedLabels.find(
      (l) => l.id === spray.pesticideLabelId && l.verificationStatus === 'verified_label'
    );
    if (matchedById && matchedById.phiDays !== null) {
      effectivePhiDays = matchedById.phiDays;
      labelSource = matchedById.labelSource;
    }
  }

  if (effectivePhiDays === null || effectivePhiDays === undefined) {
    const prodLower = spray.productName.trim().toLowerCase();
    const ingLower = spray.activeIngredient.trim().toLowerCase();
    const cropLower = spray.cropName.trim().toLowerCase();

    const matchedByName = verifiedLabels.find(
      (l) =>
        l.verificationStatus === 'verified_label' &&
        l.phiDays !== null &&
        l.productName.trim().toLowerCase() === prodLower &&
        l.activeIngredient.trim().toLowerCase() === ingLower &&
        (l.targetCrop.trim().toLowerCase() === cropLower || l.targetCrop.trim().toLowerCase() === 'all crops')
    );

    if (matchedByName) {
      effectivePhiDays = matchedByName.phiDays;
      labelSource = matchedByName.labelSource;
    }
  }

  const calc = calculatePhiStatus(spray.sprayDateTime || spray.applicationDate, effectivePhiDays, referenceDate, labelSource);

  const parsedSpray = new Date(spray.sprayDateTime || spray.applicationDate);
  const sprayDay = Number.isNaN(parsedSpray.getTime())
    ? new Date()
    : new Date(parsedSpray.getFullYear(), parsedSpray.getMonth(), parsedSpray.getDate());
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const elapsedDays = Math.max(0, Math.floor((today.getTime() - sprayDay.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    ...calc,
    spray,
    elapsedDays,
  };
}

/**
 * Computes an aggregate PHI status summary for a single CropBatch across all linked sprays.
 */
export function calculateBatchPhiSummary(
  batch: CropBatch,
  allSprays: PesticideApplication[],
  verifiedLabels: VerifiedPesticideLabel[] = [],
  referenceDate: Date = new Date()
): BatchPhiSummary {
  const batchSprays = allSprays
    .filter(
      (s) =>
        s.batchId === batch.batchId ||
        (batch.dbId && s.batchDbId === batch.dbId) ||
        batch.pesticideApplications.includes(s.id)
    )
    .sort((a, b) => new Date(b.sprayDateTime || b.applicationDate).getTime() - new Date(a.sprayDateTime || a.applicationDate).getTime());

  const resolvedSprays = batchSprays.map((s) => resolveSprayPhi(s, verifiedLabels, referenceDate));
  const fieldNames = Array.from(new Set(batchSprays.map((s) => s.fieldName).filter(Boolean)));
  const lastApplication = batchSprays[0] || null;

  if (resolvedSprays.length === 0) {
    return {
      batchId: batch.batchId,
      cropName: batch.cropName,
      farmName: batch.farmName,
      fieldNames,
      applicationCount: 0,
      lastApplication: null,
      earliestHarvestDate: null,
      remainingDays: 0,
      phiDays: null,
      phiStatus: 'Needs Verification',
      unverifiedCount: 0,
      resolvedSprays: [],
    };
  }

  const waitingList = resolvedSprays.filter((r) => r.phiStatus === 'Waiting Period');
  const unverifiedList = resolvedSprays.filter((r) => r.phiStatus === 'Needs Verification');

  let overallStatus: PhiStatus;
  let earliestHarvestDate: string | null = null;
  let remainingDays = 0;
  let activePhiDays: number | null = null;

  const verifiedWithDates = resolvedSprays
    .filter((r) => r.phiVerified && r.earliestHarvestDate)
    .sort((a, b) => (b.earliestHarvestDate || '').localeCompare(a.earliestHarvestDate || ''));

  if (verifiedWithDates.length > 0) {
    earliestHarvestDate = verifiedWithDates[0].earliestHarvestDate;
    remainingDays = verifiedWithDates[0].remainingDays;
    activePhiDays = verifiedWithDates[0].phiDays;
  }

  if (waitingList.length > 0) {
    overallStatus = 'Waiting Period';
  } else if (unverifiedList.length > 0) {
    overallStatus = 'Needs Verification';
  } else {
    overallStatus = 'Harvest Date Reached';
  }

  return {
    batchId: batch.batchId,
    cropName: batch.cropName,
    farmName: batch.farmName,
    fieldNames,
    applicationCount: batchSprays.length,
    lastApplication,
    earliestHarvestDate,
    remainingDays,
    phiDays: activePhiDays,
    phiStatus: overallStatus,
    unverifiedCount: unverifiedList.length,
    resolvedSprays,
  };
}
