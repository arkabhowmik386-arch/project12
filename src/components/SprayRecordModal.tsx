import React, { useEffect, useState } from 'react';
import { store } from '../services/store';
import { CropBatch, Farm, PesticideApplication } from '../types';

interface SprayRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  farms: Farm[];
  initialRecord?: PesticideApplication | null;
  onSuccess?: () => void;
}

export const SprayRecordModal: React.FC<SprayRecordModalProps> = ({
  isOpen,
  onClose,
  farms,
  initialRecord,
  onSuccess,
}) => {
  const [batches, setBatches] = useState<CropBatch[]>(store.getBatches());
  const [selectedFarmId, setSelectedFarmId] = useState(initialRecord?.farmId || (farms[0]?.id || ''));
  const [selectedBatchId, setSelectedBatchId] = useState(initialRecord?.batchId || 'OD-KND-2025-084');
  const [productType, setProductType] = useState(initialRecord?.productName || 'Cold-Pressed Neem Oil (3000 PPM)');
  const [activeIngredient, setActiveIngredient] = useState(initialRecord?.activeIngredient || 'Azadirachtin (Bio-Extract)');
  const [volumeLiters, setVolumeLiters] = useState<number>(initialRecord?.volumeLiters || 30);
  const [dosage, setDosage] = useState(initialRecord?.dosage || '5ml / Liter');
  const [targetPest, setTargetPest] = useState(initialRecord?.targetPest || 'Rhizome Scale & Shoot Borer');
  const [applicationDate, setApplicationDate] = useState(initialRecord?.applicationDate || new Date().toISOString().split('T')[0]);
  const [expectedHarvestDate, setExpectedHarvestDate] = useState(initialRecord?.expectedHarvestDate || '2025-03-20');
  const [phiDays, setPhiDays] = useState<number>(initialRecord?.phiDays || 3);
  const [notes, setNotes] = useState(initialRecord?.notes || '');
  const [voiceActive, setVoiceActive] = useState(false);

  useEffect(() => {
    setBatches(store.getBatches());
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialRecord) {
      setSelectedFarmId(initialRecord.farmId);
      setSelectedBatchId(initialRecord.batchId || '');
      setProductType(initialRecord.productName);
      setActiveIngredient(initialRecord.activeIngredient);
      setVolumeLiters(initialRecord.volumeLiters);
      setDosage(initialRecord.dosage);
      setTargetPest(initialRecord.targetPest);
      setApplicationDate(initialRecord.applicationDate);
      setExpectedHarvestDate(initialRecord.expectedHarvestDate);
      setPhiDays(initialRecord.phiDays);
      setNotes(initialRecord.notes || '');
    } else {
      const defaultFarmId = farms[0]?.id || '';
      setSelectedFarmId(defaultFarmId);
      const matchingBatch = store.getBatches().find((b) => b.farmId === defaultFarmId);
      setSelectedBatchId(matchingBatch?.batchId || store.getBatches()[0]?.batchId || '');
      setProductType('Cold-Pressed Neem Oil (3000 PPM)');
      setActiveIngredient('Azadirachtin (Bio-Extract)');
      setVolumeLiters(30);
      setDosage('5ml / Liter');
      setTargetPest('Rhizome Scale & Shoot Borer');
      setApplicationDate(new Date().toISOString().split('T')[0]);
      setExpectedHarvestDate('2026-12-20');
      setPhiDays(3);
      setNotes('');
    }
  }, [initialRecord, isOpen, farms]);

  if (!isOpen) return null;

  const currentFarm = farms.find((f) => f.id === selectedFarmId) || farms[0];

  // Pre-configured organic & approved demo products with verified demo PHI values
  const productPresets = [
    {
      name: 'Cold-Pressed Neem Oil (3000 PPM)',
      active: 'Azadirachtin (Bio-Extract)',
      pest: 'Rhizome Scale & Shoot Borer',
      dosage: '5ml / Liter',
      phi: 3,
      tag: 'NPOP Organic Approved',
    },
    {
      name: 'Jeevamrutha Bio-Culture',
      active: 'Beneficial Soil Microorganisms',
      pest: 'Soil Bio-Activation & Wilt Prevention',
      dosage: '100% Organic Drench',
      phi: 0,
      tag: 'Zero Chemical Residue',
    },
    {
      name: 'Trichoderma Viride 1.5% WP',
      active: 'Trichoderma Viride (Antagonist Fungi)',
      pest: 'Rhizome Rot (Pythium / Fusarium)',
      dosage: '2.5g / Liter',
      phi: 7,
      tag: 'Bio-Fungicide',
    },
    {
      name: 'Dashaparni Kashayam Extract',
      active: '10-Leaf Botanical Alkaloids',
      pest: 'Leaf Spot & Sucking Insects',
      dosage: '20ml / Liter',
      phi: 2,
      tag: 'Traditional Organic',
    },
  ];

  const handleSelectPreset = (preset: typeof productPresets[0]) => {
    setProductType(preset.name);
    setActiveIngredient(preset.active);
    setTargetPest(preset.pest);
    setDosage(preset.dosage);
    setPhiDays(preset.phi);
  };

  // Calculate safety window: days between application and expected harvest
  const appDateObj = new Date(applicationDate);
  const harvDateObj = new Date(expectedHarvestDate);
  const diffTime = harvDateObj.getTime() - appDateObj.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isSafe = diffDays >= phiDays;
  const daysRemaining = Math.max(0, phiDays - Math.max(0, Math.ceil((new Date().getTime() - appDateObj.getTime()) / (1000 * 60 * 60 * 24))));

  const handleVoiceAssistant = () => {
    setVoiceActive(true);
    // Voice prompt feedback
    setTimeout(() => {
      setVoiceActive(false);
      handleSelectPreset(productPresets[0]);
      setVolumeLiters(30);
      alert('ଓଡ଼ିଆ ସହାୟତା / Odia Voice: "ନିମ୍ ତେଲ ସ୍ପ୍ରେ (୩୦ ଲିଟର) ଫର୍ମରେ ପୂରଣ ହେଲା।" (Neem Oil 30 Liters loaded successfully)');
    }, 1200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;

    const payload = {
      farmId: currentFarm.id,
      farmName: currentFarm.name,
      cropName: currentFarm.primaryCrop,
      batchId: selectedBatchId || undefined,
      productName: productType,
      activeIngredient,
      targetPest,
      applicationDate,
      volumeLiters,
      dosage,
      phiDays,
      expectedHarvestDate,
      isSafeForHarvest: isSafe,
      daysRemaining,
      appliedBy: `${currentFarm.farmerName} (Farmer)`,
      verificationStatus: (isSafe ? 'verified_clean' : 'phi_lockout') as 'verified_clean' | 'phi_lockout',
      notes,
    };

    if (initialRecord) {
      store.updatePesticide(initialRecord.id, payload);
    } else {
      store.addPesticide(payload);
    }

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest max-w-2xl w-full rounded-3xl shadow-2xl border border-outline-variant/40 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-surface-container-low border-b border-surface-container flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">water_drop</span>
            </div>
            <div>
              <h3 className="font-headline font-bold text-lg text-primary">
                {initialRecord ? 'Edit Spray Record' : 'Record Crop Spray / ଔଷଧ ସ୍ପ୍ରେ ଲେଖନ୍ତୁ'}
              </h3>
              <p className="font-body text-xs text-on-surface-variant">
                Directly updates the immutable export batch record and statutory safety window
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleVoiceAssistant}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                voiceActive
                  ? 'bg-tertiary text-on-tertiary animate-pulse'
                  : 'bg-surface-container text-primary hover:bg-surface-container-high'
              }`}
              title="Speak in Odia or English"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">mic</span>
              <span>{voiceActive ? 'ଶୁଣୁଛି...' : 'ଓଡ଼ିଆ Voice'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Step 1: Select Farm & Crop */}
          <div>
            <label className="block font-label text-xs font-bold text-primary mb-2">
              Step 1: Select Registered Farm &amp; Plot / ଜମି ବାଛନ୍ତୁ
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {farms.map((farm) => (
                <div
                  key={farm.id}
                  onClick={() => setSelectedFarmId(farm.id)}
                  className={`p-3 rounded-2xl cursor-pointer transition-all border flex items-center justify-between ${
                    selectedFarmId === farm.id
                      ? 'bg-surface-container-high border-primary text-primary font-bold shadow-sm'
                      : 'bg-surface-container-low border-transparent text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-primary">spa</span>
                    <div>
                      <div className="text-xs font-bold">{farm.name}</div>
                      <div className="text-[11px] text-on-surface-variant font-normal">
                        {farm.areaHa} Ha • {farm.primaryCrop}
                      </div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[20px]">
                    {selectedFarmId === farm.id ? 'radio_button_checked' : 'radio_button_unchecked'}
                  </span>
                </div>
              ))}
            </div>

            {/* Crop Batch Selection */}
            <div className="mt-3">
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                Linked Crop Batch ID / ଫସଲ ବ୍ୟାଚ୍ (Optional)
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="">No Specific Batch Linked</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.batchId}>
                    {b.batchId} — {b.cropName} ({b.farmName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Formulation Presets */}
          <div>
            <label className="block font-label text-xs font-bold text-primary mb-2">
              Step 2: Select Organic / Demo Input Formulation / ପ୍ରୟୋଗ ସାମଗ୍ରୀ <span className="text-[10px] font-normal text-on-surface-variant">(Demo presets for demonstration)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
              {productPresets.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-3 rounded-2xl text-left transition-all border flex flex-col justify-between ${
                    productType === preset.name
                      ? 'bg-primary text-on-primary border-primary shadow-sm'
                      : 'bg-surface-container text-on-surface border-transparent hover:bg-surface-container-high'
                  }`}
                >
                  <div className="font-bold text-xs">{preset.name}</div>
                  <div className={`text-[10px] mt-1 ${productType === preset.name ? 'text-primary-fixed' : 'text-on-surface-variant'}`}>
                    Active: {preset.active} • PHI: {preset.phi} Days
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Active Ingredient
                </label>
                <input
                  type="text"
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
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
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>
            </div>
          </div>

          {/* Step 3: Application Details & Pre-Harvest Window */}
          <div>
            <label className="block font-label text-xs font-bold text-primary mb-2">
              Step 3: Dosage, Application Volume &amp; Dates / ପରିମାଣ ଓ ତାରିଖ
            </label>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[15, 30, 60].map((liters) => (
                <button
                  key={liters}
                  type="button"
                  onClick={() => setVolumeLiters(liters)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    volumeLiters === liters
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  {liters} Liters ({liters / 15} Tank{liters > 15 ? 's' : ''})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Application Date
                </label>
                <input
                  type="date"
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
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
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Pre-Harvest Interval (PHI Days)
                </label>
                <input
                  type="number"
                  min="0"
                  value={phiDays}
                  onChange={(e) => setPhiDays(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>
            </div>
          </div>

          {/* Dynamic Safety Warning Indicator */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 transition-all ${
              isSafe
                ? 'bg-secondary-fixed/50 border-secondary text-on-secondary-fixed'
                : 'bg-error-container/60 border-error text-error'
            }`}
          >
            <span className="material-symbols-outlined text-[24px] flex-shrink-0">
              {isSafe ? 'verified' : 'warning'}
            </span>
            <div>
              <div className="font-bold text-xs">
                {isSafe
                  ? 'Safe Application Interval (ଅମଳ ସୁରକ୍ଷିତ)'
                  : 'Your crop needs more time before harvesting! (ଅମଳ ପାଇଁ ଅଧିକ ସମୟ ଆବଶ୍ୟକ)'}
              </div>
              <p className="text-[11px] mt-0.5 leading-relaxed">
                {isSafe
                  ? `Harvest date is ${diffDays} days after spray, well clear of the ${phiDays}-day statutory PHI window. MRL clearance expected.`
                  : `Harvest date is scheduled only ${diffDays} days after application, but the safety window requires ${phiDays} full days. Harvest will be locked out.`}
              </p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              Field Notes / Operator Signature (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Applied during morning cool hours using knapsack sprayer"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-container">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">save</span>
              <span>{initialRecord ? 'Update Record' : 'Record Spray & Seal Batch'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
