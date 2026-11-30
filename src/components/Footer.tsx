import React from 'react';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="w-full bg-[#101e1a] text-[#edfdf5] pt-14 pb-10 border-t border-[#176B5B]/30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-[#25332E]">
          {/* Col 1 & 2: Platform Mission */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">eco</span>
              </div>
              <span className="font-headline font-bold text-xl tracking-tight text-white">
                AgriTrace Odisha
              </span>
            </div>
            <p className="font-body text-xs text-[#bec9c4] leading-relaxed max-w-sm">
              State-of-the-art agricultural pesticide audit, cadastral plot demarcation, and export compliance verification platform. Safeguarding Odisha’s GI turmeric, shaded coffee, and organic ginger from port chemical rejections.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#176B5B]/30 text-[#9ce9d4] border border-[#176B5B]/40">
                APEDA &amp; NPOP Integrated
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#4b6546]/30 text-[#cdebc4] border border-[#4b6546]/40">
                ORSAC Geospatial Mesh
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#8a5211]/30 text-[#ffd1aa] border border-[#8a5211]/40">
                ISO/IEC 17025 Accredited
              </span>
            </div>
          </div>

          {/* Col 3: Portal Links */}
          <div className="flex flex-col gap-3">
            <span className="font-label text-xs uppercase tracking-wider font-bold text-[#a5f1dd]">
              Application Hubs
            </span>
            <ul className="flex flex-col gap-2 text-xs text-[#bec9c4]">
              <li>
                <button onClick={() => onNavigate('farmer')} className="hover:text-white transition-colors">
                  Farmer Portal &amp; Spray Log
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('farms')} className="hover:text-white transition-colors">
                  Farm GIS &amp; Boundary Mapping
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('passport')} className="hover:text-white transition-colors">
                  Digital Crop Passport (QR)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('lab')} className="hover:text-white transition-colors">
                  Residue Testing Laboratory
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('dashboard')} className="hover:text-white transition-colors">
                  District Command Center
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('exporter')} className="hover:text-white transition-colors">
                  Exporter Consignment Manager
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Agricultural Corridors */}
          <div className="flex flex-col gap-3">
            <span className="font-label text-xs uppercase tracking-wider font-bold text-[#a5f1dd]">
              GI Export Corridors
            </span>
            <ul className="flex flex-col gap-2 text-xs text-[#bec9c4]">
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E9A15B]"></span>
                Kandhamal Haldi (GI #610)
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A8C5A0]"></span>
                Koraput Arabica Coffee (GI #612)
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#176B5B]"></span>
                Daringbadi Organics (Ginger)
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A8C5A0]"></span>
                Nayagarh Kanteimundi Brinjal
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E9A15B]"></span>
                Visakhapatnam Maritime Route
              </li>
            </ul>
          </div>

          {/* Col 5: Support & Helpline */}
          <div className="flex flex-col gap-3">
            <span className="font-label text-xs uppercase tracking-wider font-bold text-[#a5f1dd]">
              Farmer Helpline &amp; Assistance
            </span>
            <div className="p-3 rounded-xl bg-[#141422] border border-[#25332E] text-xs">
              <span className="block font-bold text-white mb-0.5">Toll-Free Kisan Desk:</span>
              <span className="text-[#a5f1dd] font-mono font-bold text-sm block mb-1">
                1800-ODIA-FARM
              </span>
              <span className="text-[11px] text-[#bec9c4] block">
                7:00 AM – 8:00 PM (Odia &amp; English)
              </span>
            </div>
            <p className="text-[11px] text-[#bec9c4]">
              Department of Agriculture &amp; Farmers' Empowerment, Government of Odisha. Krushi Bhavan, Bhubaneswar.
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6f7975]">
          <div>
            © 2026 AgriTrace Odisha. Built for State Agricultural Export Modernization &amp; Hackathon Demonstration.
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[11px]">Demo Mode: Persistent Local Storage Enabled</span>
            <span>•</span>
            <span className="text-[11px]">WGS-84 Cadastral Ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
