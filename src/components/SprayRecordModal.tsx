import React, { useEffect, useState } from 'react';
import { calculatePhiStatus } from '../services/phi';
import { store } from '../services/store';
import { CropBatch, Farm, PesticideApplication, VerifiedPesticideLabel } from '../types';
import { openAuthModal } from './AuthModal';

interface SprayRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  farms: Farm[];
  initialRecord?: PesticideApplication | null;
  onSuccess?: (message?: string) => void;
}

const APPLICATION_METHODS = [
  'Foliar Knapsack Spray',
  'Battery Power Sprayer',
  'Root Zone Soil Drench',
  'Agricultural Drone Mist',
  'Basal Application',
  'Seed / Rhizome Treatment',
];

const QUANTITY_UNITS = ['Liters', 'ml', 'kg', 'g'];

export const SprayRecordModal: React.FC<SprayRecordModalProps> = ({
  isOpen,
  onClose,
  farms,
  initialRecord,
  onSuccess,
}) => {
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [verifiedLabels, setVerifiedLabels] = useState<VerifiedPesticideLabel[]>(store.getPesticideLabels());

  const [farmerId, setFarmerId] = useState('');
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [cropName, setCropName] = useState('');
  const [fieldName, setFieldName] = useState('Main Plot');

  const [selectedLabelId, setSelectedLabelId] = useState('');
  const [productName, setProductName] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [targetPest, setTargetPest] = useState('');
  const [quantityAmount, setQuantityAmount] = useState<number>(20);
  const [quantityUnit, setQuantityUnit] = useState<string>('Liters');
  const [dosage, setDosage] = useState('5 ml / Liter');
  const [applicationMethod, setApplicationMethod] = useState(APPLICATION_METHODS[0]);

  const [sprayDate, setSprayDate] = useState(new Date().toISOString().split('T')[0]);
  const [sprayTime, setSprayTime] = useState('07:30');
  const [expectedHarvestDate, setExpectedHarvestDate] = useState('2026-12-30');
  const [phiDays, setPhiDays] = useState<number | null>(null);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  const userRole = store.getRole();
  const isStaffRole = userRole === 'officer' || userRole === 'laboratory';

  useEffect(() => {
    setBatches(store.getBatches());
    setVerifiedLabels(store.getPesticideLabels());
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setRequiresAuth(false);

    const profile = store.getProfile();
    const defaultFarmerId = profile?.farmerCode || 'KRO-LOCAL';

    if (initialRecord) {
      setFarmerId(initialRecord.farmerId || defaultFarmerId);
      setSelectedFarmId(initialRecord.farmId);
      setSelectedBatchId(initialRecord.batchId || '');
      setCropName(initialRecord.cropName);
      setFieldName(initialRecord.fieldName || 'Main Plot');
      setSelectedLabelId(initialRecord.pesticideLabelId || '');
      setProductName(initialRecord.productName);
      setActiveIngredient(initialRecord.activeIngredient);
      setTargetPest(initialRecord.targetPest);
      setQuantityAmount(initialRecord.quantityAmount || initialRecord.volumeLiters || 20);
      setQuantityUnit(initialRecord.quantityUnit || 'Liters');
      setDosage(initialRecord.dosage);
      setApplicationMethod(initialRecord.applicationMethod || APPLICATION_METHODS[0]);
      const iso = initialRecord.sprayDateTime || `${initialRecord.applicationDate}T07:30:00`;
      setSprayDate(iso.split('T')[0]);
      setSprayTime((iso.split('T')[1] || '07:30').slice(0, 5));
      setExpectedHarvestDate(initialRecord.expectedHarvestDate);
      setPhiDays(initialRecord.phiDays);
      setNotes(initialRecord.notes || '');
    } else {
      const firstFarm = farms[0];
      const matchingBatch = store.getBatches().find((b) => b.farmId === firstFarm?.id);
      setFarmerId(defaultFarmerId);
      setSelectedFarmId(firstFarm?.id || '');
      setSelectedBatchId(matchingBatch?.batchId || store.getBatches()[0]?.batchId || '');
      setCropName(matchingBatch?.cropName || firstFarm?.primaryCrop || '');
      setFieldName('Main Plot');
      setSelectedLabelId('');
      setProductName('');
      setActiveIngredient('');
      setTargetPest('');
      setQuantityAmount(20);
      setQuantityUnit('Liters');
      setDosage('5 ml / Liter');
      setApplicationMethod(APPLICATION_METHODS[0]);
      setSprayDate(new Date().toISOString().split('T')[0]);
      setSprayTime('07:30');
      setExpectedHarvestDate(matchingBatch?.harvestDate || '2026-12-30');
      setPhiDays(null);
      setNotes('');
    }
  }, [initialRecord, isOpen, farms]);

  if (!isOpen) return null;

  const currentFarm = farms.find((f) => f.id === selectedFarmId || f.dbId === selectedFarmId) || farms[0];
  const combinedSprayDateTime = `${sprayDate}T${sprayTime || '07:30'}:00`;
  const phiPreview = calculatePhiStatus(combinedSprayDateTime, phiDays);

  const handleFarmSelect = (farmId: string) => {
    setSelectedFarmId(farmId);
    const chosenFarm = farms.find((f) => f.id === farmId || f.dbId === farmId);
    if (chosenFarm) {
      setCropName(chosenFarm.primaryCrop);
      const matchBatch = batches.find((b) => b.farmId === chosenFarm.id);
      if (matchBatch) {
        setSelectedBatchId(matchBatch.batchId);
        setExpectedHarvestDate(matchBatch.harvestDate);
      }
    }
  };

  const handleBatchSelect = (batchCode: string) => {
    setSelectedBatchId(batchCode);
    const chosenBatch = batches.find((b) => b.batchId === batchCode);
    if (chosenBatch) {
      setCropName(chosenBatch.cropName);
      setExpectedHarvestDate(chosenBatch.harvestDate);
      if (chosenBatch.farmId) setSelectedFarmId(chosenBatch.farmId);
    }
  };

  const handleLabelSelect = (labelId: string) => {
    setSelectedLabelId(labelId);
    if (!labelId) {
      setPhiDays(null);
      return;
    }
    const found = verifiedLabels.find((l) => l.id === labelId);
    if (found) {
      setProductName(found.productName);
      setActiveIngredient(found.activeIngredient);
      setPhiDays(found.verificationStatus === 'verified_label' ? found.phiDays : null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRequiresAuth(false);

    if (!currentFarm) {
      setErrorMsg('Please register at least one farm first before recording a spray.');
      return;
    }

    if (!productName.trim() || !activeIngredient.trim()) {
      setErrorMsg('Pesticide name and active ingredient are required.');
      return;
    }

    setSubmitting(true);

    const payload = {
      farmId: currentFarm.id,
      batchId: selectedBatchId || undefined,
      farmerId: farmerId.trim() || 'KRO-USER',
      fieldName: fieldName.trim() || 'Main Plot',
      cropName: cropName.trim() || currentFarm.primaryCrop,
      pesticideName: productName.trim(),
      activeIngredient: activeIngredient.trim(),
      quantityAmount: Number(quantityAmount) || 1,
      quantityUnit,
      dosage: dosage.trim(),
      applicationMethod,
      targetPest: targetPest.trim() || 'Preventive Protection',
      sprayDateTime: combinedSprayDateTime,
      expectedHarvestDate,
      phiDays: isStaffRole || selectedLabelId ? phiDays : null,
      pesticideLabelId: selectedLabelId || undefined,
      notes: notes.trim() || undefined,
    };

    const result = initialRecord
      ? await store.updateSprayRecordAsync(initialRecord.id, payload)
      : await store.createSprayRecordAsync(payload);

    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Could not save spray record.');
      setRequiresAuth(Boolean(result.requiresAuth));
      return;
    }

    if (onSuccess) {
      onSuccess(
        initialRecord
          ? 'Spray record updated. Previous entry preserved in Audit History.'
          : 'Spray record saved cleanly.'
      );
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest max-w-3xl w-full rounded-3xl shadow-2xl border border-outline-variant/40 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-surface-container-low border-b border-surface-container flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">water_drop</span>
            </div>
            <div>
              <h3 className="font-headline font-bold text-lg text-primary">
                {initialRecord
                  ? 'Edit Spray Record / ରେକର୍ଡ ସଂଶୋଧନ'
                  : 'Record Pesticide Application / ଔଷଧ ସ୍ପ୍ରେ ଲେଖନ୍ତୁ'}
              </h3>
              <p className="font-body text-xs text-on-surface-variant">
                {initialRecord
                  ? 'Editing preserves a read-only snapshot of the original record in audit history.'
                  : 'Saves directly to your farm batch audit trail and PHI tracker.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-error-container text-error text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{errorMsg}</span>
              </div>
              {requiresAuth && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuthModal();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold self-start sm:self-auto"
                >
                  Sign In Now
                </button>
              )}
            </div>
          )}

          {/* Step 1: Farmer, Farm, Field & Batch */}
          <div className="space-y-3">
            <div className="font-label text-xs font-bold text-primary">
              Step 1: Farmer, Farm, Field &amp; Crop Batch / ଚାଷୀ ଓ ଜମି
            </div>

            {farms.length === 0 ? (
              <div className="p-4 rounded-2xl bg-tertiary-fixed/50 text-xs text-on-tertiary-fixed">
                No farms registered yet for your account. Please go to <strong>Farms &amp; GIS</strong> to register a farm first.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Farmer ID
                  </label>
                  <input
                    type="text"
                    value={farmerId}
                    onChange={(e) => setFarmerId(e.target.value)}
                    placeholder="KRO-2026-001"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Farm ID / Plot
                  </label>
                  <select
                    value={selectedFarmId}
                    onChange={(e) => handleFarmSelect(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  >
                    {farms.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.district})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Field Name / କ୍ଷେତ ନାମ
                  </label>
                  <input
                    type="text"
                    value={fieldName}
                    onChange={(e) => setFieldName(e.target.value)}
                    placeholder="e.g. Terrace Block A"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Crop Batch ID
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => handleBatchSelect(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30"
                >
                  <option value="">No Specific Batch Linked</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.batchId}>
                      {b.batchId} — {b.cropName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Crop Name / ଫସଲ
                </label>
                <input
                  type="text"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  placeholder="e.g. Kandhamal Organic Turmeric"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>
            </div>
          </div>

          {/* Step 2: Pesticide Details & Verified Label Selector */}
          <div className="space-y-3">
            <div className="font-label text-xs font-bold text-primary">
              Step 2: Pesticide Name, Ingredient, Dosage &amp; Method / ଔଷଧ ବିବରଣୀ
            </div>

            {verifiedLabels.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Verified Pesticide Label Reference (from database)
                </label>
                <select
                  value={selectedLabelId}
                  onChange={(e) => handleLabelSelect(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-secondary-fixed/40 text-xs border border-secondary/30"
                >
                  <option value="">Custom Entry (PHI Needs Verification)</option>
                  {verifiedLabels.map((lbl) => (
                    <option key={lbl.id} value={lbl.id}>
                      {lbl.productName} ({lbl.activeIngredient}) —{' '}
                      {lbl.verificationStatus === 'verified_label' && lbl.phiDays !== null
                        ? `Verified PHI: ${lbl.phiDays} Days (${lbl.labelSource || 'Official Label'})`
                        : 'Needs Verification'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Pesticide Name
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Neem Oil 3000 PPM"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Active Ingredient
                </label>
                <input
                  type="text"
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                  placeholder="e.g. Azadirachtin"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Target Pest / Disease
                </label>
                <input
                  type="text"
                  value={targetPest}
                  onChange={(e) => setTargetPest(e.target.value)}
                  placeholder="e.g. Shoot Borer"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Quantity &amp; Unit
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={quantityAmount}
                    onChange={(e) => setQuantityAmount(Number(e.target.value))}
                    className="w-2/3 h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                  <select
                    value={quantityUnit}
                    onChange={(e) => setQuantityUnit(e.target.value)}
                    className="w-1/3 h-10 px-2 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  >
                    {QUANTITY_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Dosage Concentration
                </label>
                <input
                  type="text"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g. 5 ml / Liter"
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Application Method
                </label>
                <select
                  value={applicationMethod}
                  onChange={(e) => setApplicationMethod(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                >
                  {APPLICATION_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Step 3: Spray Date & Time, Harvest Date & Verified PHI */}
          <div className="space-y-3">
            <div className="font-label text-xs font-bold text-primary">
              Step 3: Spray Date, Time &amp; Harvest Schedule / ତାରିଖ ଓ ସମୟ
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Spray Date
                </label>
                <input
                  type="date"
                  value={sprayDate}
                  onChange={(e) => setSprayDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Spray Time
                </label>
                <input
                  type="time"
                  value={sprayTime}
                  onChange={(e) => setSprayTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Expected Harvest Date
                </label>
                <input
                  type="date"
                  value={expectedHarvestDate}
                  onChange={(e) => setExpectedHarvestDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  required
                />
              </div>
            </div>

            {isStaffRole && (
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Authorized Officer/Lab Label PHI (Days — leave blank if unverified)
                </label>
                <input
                  type="number"
                  min="0"
                  value={phiDays === null ? '' : phiDays}
                  onChange={(e) => setPhiDays(e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Leave blank -> Needs Verification"
                  className="w-full sm:w-1/2 h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                />
              </div>
            )}

            {/* Honest PHI Status Preview Box */}
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                phiPreview.phiStatus === 'Harvest Date Reached'
                  ? 'bg-secondary-fixed/50 border-secondary text-on-secondary-fixed'
                  : phiPreview.phiStatus === 'Waiting Period'
                    ? 'bg-tertiary-fixed/60 border-tertiary text-on-tertiary-fixed'
                    : 'bg-surface-container border-outline-variant text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[22px] flex-shrink-0">
                {phiPreview.phiStatus === 'Harvest Date Reached'
                  ? 'event_available'
                  : phiPreview.phiStatus === 'Waiting Period'
                    ? 'timer'
                    : 'help_outline'}
              </span>
              <div className="text-xs">
                <div className="font-bold">
                  PHI Status: {phiPreview.phiStatus}
                  {phiPreview.earliestHarvestDate && ` • Earliest Date: ${phiPreview.earliestHarvestDate}`}
                  {phiPreview.phiStatus === 'Waiting Period' && ` (${phiPreview.remainingDays} days remaining)`}
                </div>
                <p className="text-[11px] mt-0.5 text-on-surface-variant leading-relaxed">
                  {phiPreview.phiStatus === 'Needs Verification'
                    ? 'No verified product label PHI data is attached to this entry yet. An authorized officer/laboratory must verify label PHI data.'
                    : 'Note: Completing the waiting period does not by itself guarantee MRL laboratory residue compliance.'}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              Field Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Morning spray under calm wind conditions"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-container">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || farms.length === 0}
              className="px-6 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[16px]">
                {submitting ? 'sync' : 'save'}
              </span>
              <span>
                {submitting
                  ? 'Saving to Supabase...'
                  : initialRecord
                    ? 'Update Spray Record'
                    : 'Save Spray Record'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
