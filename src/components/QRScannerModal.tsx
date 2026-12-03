import React, { useState } from 'react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanResult: (batchId: string) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanResult,
}) => {
  const [manualInput, setManualInput] = useState('');
  const [isScanning, setIsScanning] = useState(true);

  if (!isOpen) return null;

  const demoQRCodes = [
    { id: 'pub_8842knd084a1b2c3', batchCode: 'OD-KND-2025-084', title: 'Kandhamal Golden Turmeric (EU Grade)' },
    { id: 'pub_9112krp112d4e5f6', batchCode: 'OD-KRP-2025-112', title: 'Koraput Shaded Arabica Coffee' },
    { id: 'pub_6099knd099a7b8c9', batchCode: 'OD-KND-2025-099', title: 'Daringbadi Organic Ginger (Dry)' },
  ];

  const extractLookupValue = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed.includes('passport=') || trimmed.includes('batch=')) {
      try {
        const url = new URL(trimmed.startsWith('http') ? trimmed : `https://local.test/${trimmed.replace(/^\//, '')}`);
        return (url.searchParams.get('passport') || url.searchParams.get('batch') || trimmed).trim();
      } catch {
        // Fallback if malformed URL
      }
    }
    if (trimmed.toLowerCase().startsWith('pub_')) {
      return `pub_${trimmed.slice(4).toLowerCase()}`;
    }
    return trimmed;
  };

  const handleSelectDemo = (lookupId: string) => {
    onScanResult(lookupId);
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = extractLookupValue(manualInput);
    if (cleaned) {
      onScanResult(cleaned);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest max-w-md w-full rounded-3xl shadow-2xl border border-outline-variant/40 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 bg-surface-container-low border-b border-surface-container flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
            </div>
            <h3 className="font-headline font-bold text-base text-primary">
              Scan Batch QR Passport
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Camera Viewport Simulation */}
        <div className="p-6 flex flex-col items-center">
          <div className="relative w-64 h-64 rounded-2xl bg-black overflow-hidden flex items-center justify-center shadow-inner mb-5">
            {/* Animated Laser Scanning Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#00ffcc] shadow-[0_0_12px_#00ffcc] animate-pulse transition-all duration-1000 transform translate-y-28" />

            {/* Target Reticle Corners */}
            <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-[#00ffcc]" />
            <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-[#00ffcc]" />
            <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-[#00ffcc]" />
            <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-[#00ffcc]" />

            <div className="text-center text-white/70 p-4">
              <span className="material-symbols-outlined text-[36px] text-[#9ce9d4] mb-2 animate-bounce">
                center_focus_strong
              </span>
              <p className="text-xs">
                Align QR Code within the frame to verify phytosanitary certificate
              </p>
            </div>
          </div>

          {/* Quick Demo Tag Pickers */}
          <div className="w-full mb-4">
            <span className="font-label text-[10px] uppercase font-bold text-outline block mb-2 text-center">
              Or Select Verified Demo Tag:
            </span>
            <div className="flex flex-col gap-1.5">
              {demoQRCodes.map((demo) => (
                <button
                  key={demo.id}
                  onClick={() => handleSelectDemo(demo.id)}
                  className="w-full p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-left transition-colors flex items-center justify-between border border-outline-variant/20"
                >
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-bold text-primary">
                      {demo.batchCode} <span className="text-[10px] font-normal text-outline">({demo.id})</span>
                    </span>
                    <span className="text-[11px] text-on-surface-variant">{demo.title}</span>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-primary">arrow_forward</span>
                </button>
              ))}
            </div>
          </div>

          {/* Manual Batch or Public Passport ID Input */}
          <form onSubmit={handleManualSubmit} className="w-full flex gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Public ID (pub_...), Batch ID, or QR URL"
              className="flex-1 h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
            />
            <button
              type="submit"
              className="px-4 h-10 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-all"
            >
              Verify
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
