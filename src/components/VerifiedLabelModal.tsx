import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { store } from '../services/store';

interface VerifiedLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const VerifiedLabelModal: React.FC<VerifiedLabelModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [productName, setProductName] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [targetCrop, setTargetCrop] = useState('All Crops');
  const [phiDays, setPhiDays] = useState<string>('');
  const [labelSource, setLabelSource] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const role = store.getProfile()?.role || store.getRole();
  const isAuthorized = role === 'officer' || role === 'laboratory';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!productName.trim() || !activeIngredient.trim()) {
      setErrorMsg('Product name and active ingredient are required.');
      return;
    }
    if (!labelSource.trim()) {
      setErrorMsg('Please enter an official label citation / CIB&RC registration reference.');
      return;
    }

    const parsedPhi = phiDays.trim() === '' ? null : Number(phiDays);
    if (parsedPhi !== null && (Number.isNaN(parsedPhi) || parsedPhi < 0)) {
      setErrorMsg('PHI days must be a valid non-negative integer.');
      return;
    }

    setSubmitting(true);
    const res = await store.createPesticideLabelAsync({
      productName: productName.trim(),
      activeIngredient: activeIngredient.trim(),
      targetCrop: targetCrop.trim() || 'All Crops',
      phiDays: parsedPhi,
      verificationStatus: parsedPhi === null ? 'needs_verification' : 'verified_label',
      labelSource: labelSource.trim(),
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not save verified pesticide label.');
      return;
    }

    setProductName('');
    setActiveIngredient('');
    setPhiDays('');
    setLabelSource('');
    setNotes('');
    if (onSuccess) onSuccess();
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl shadow-2xl border border-outline-variant/40 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 sm:p-6 bg-surface-container-low border-b border-surface-container flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">verified</span>
            </div>
            <div>
              <h3 className="font-headline font-bold text-base text-primary">
                Register Verified Pesticide Label PHI
              </h3>
              <p className="text-[11px] text-on-surface-variant">
                Authorized Officer / Laboratory entry from official CIB&amp;RC or manufacturer product labels
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-on-surface-variant hover:text-primary"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 min-h-0 flex-1 overflow-y-auto space-y-4">
          {!isAuthorized && (
            <div className="p-3.5 rounded-2xl bg-tertiary-fixed/60 border border-tertiary/30 text-xs text-on-tertiary-fixed">
              Your active role is <strong>{role}</strong>. Only authorized <strong>Agricultural Officer</strong> or <strong>Laboratory</strong> roles can save verified label PHI values under Supabase RLS.
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-error-container text-error text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                Pesticide Product Name
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Exact product name"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                Active Ingredient
              </label>
              <input
                type="text"
                value={activeIngredient}
                onChange={(e) => setActiveIngredient(e.target.value)}
                placeholder="Exact active ingredient"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                Target Crop
              </label>
              <input
                type="text"
                value={targetCrop}
                onChange={(e) => setTargetCrop(e.target.value)}
                placeholder="e.g. Turmeric, Ginger, or All Crops"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                Verified Label PHI (Days)
              </label>
              <input
                type="number"
                min="0"
                value={phiDays}
                onChange={(e) => setPhiDays(e.target.value)}
                placeholder="From official product label"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
              Official Label Source / Citation
            </label>
            <input
              type="text"
              value={labelSource}
              onChange={(e) => setLabelSource(e.target.value)}
              placeholder="e.g. CIB&RC Label Reg No. / Manufacturer Leaflet Ref"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
              Verification Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Dosage conditions or verification date"
              className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface-variant text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !isAuthorized}
              className="px-5 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-sm disabled:opacity-60"
            >
              {submitting ? 'Saving Label...' : 'Verify & Save Label PHI'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
