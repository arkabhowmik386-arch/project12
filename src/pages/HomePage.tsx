import React, { useState } from 'react';
import { Farm3DHero } from '../components/Farm3DHero';
import { store } from '../services/store';

interface HomePageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [activeStage, setActiveStage] = useState(0);
  const [searchBatchId, setSearchBatchId] = useState('OD-KND-2025-084');
  const [simulatedResult, setSimulatedResult] = useState<any>({
    batchId: 'OD-KND-2025-084',
    crop: 'Kandhamal Golden Turmeric (Curcuma longa L.)',
    farmer: 'Bikash Pradhan • Plot #84A (2.4 Ha)',
    status: 'EU MRL COMPLIANT • EXPORT-READY',
    curcumin: '5.82% w/w (Export AAA)',
    residue: '0.012 mg/kg (EU Cap: < 0.050)',
    phi: '14 Days Clean (Safe)',
    port: 'Visakhapatnam Corridor (Vizag Port)',
  });

  const stages = [
    {
      title: 'Soil & Farm Onboarding',
      icon: 'nature',
      chipText: 'Spatial GPS Polygon Tagging',
      heading: 'Farmer Identity & Geo-Demarcation',
      body: 'Growers in the tribal belts of Kandhamal and Koraput are enrolled through assisted biometric kiosks. High-precision GPS perimeter maps establish authenticated organic acreage and verify strict non-contamination buffers.',
      metric1: 'WGS-84 Cadastral Mesh',
      metric2: 'Immutable Block Seal',
      mockHeader: 'GPS Cadastral Polygon #KND-08',
      footerKey: 'Audited By: Field Ext. Officer #82',
      footerVal: 'Status: Passed',
    },
    {
      title: 'Guided Spray Audit',
      icon: 'sanitizer',
      chipText: 'Automated Degradation Curves',
      heading: 'Smart Pre-Harvest Lockout (PHI)',
      body: 'Every chemical and organic application triggers a strict mathematical degradation curve. Harvesting is cryptographically locked out until active ingredients metabolize safely below importing thresholds.',
      metric1: 'Statutory 14-Day Lockout',
      metric2: 'Zero Synthetic Residue',
      mockHeader: 'PHI Active: Neem Bio-Extract',
      footerKey: 'Lockout Timer: 0 Days Left',
      footerVal: 'Harvest Permitted',
    },
    {
      title: 'NABL Lab Residue Test',
      icon: 'biotech',
      chipText: 'ISO/IEC 17025 Spectrometry',
      heading: 'LC-MS/MS Multiresidue Analysis',
      body: 'Direct API pipelines ingest multi-analyte chromatograms from state toxicology laboratories in Bhubaneswar. Automated screening verifies 280+ chemical limits against European Union and APEDA protocols.',
      metric1: '0.0001 mg/kg Resolution',
      metric2: '100% EU MRL Compliant',
      mockHeader: 'Agilent 6470 Triple Quad Assay',
      footerKey: 'Chemist Signatory: Dr. K. Pattnaik',
      footerVal: 'Clearance Token Minted',
    },
    {
      title: 'Digital QR Passport',
      icon: 'qr_code',
      chipText: 'Cryptographic Provenance Token',
      heading: 'Verifiable Seed-to-Shelf Dossier',
      body: 'Generates an immutable public crop passport stamped with cadastral plot centroids, batch volume, test chromatograms, and phytosanitary clearance certificates accessible via high-density QR code.',
      metric1: '2048-Bit Crypto Stamp',
      metric2: 'Universal Camera Scanning',
      mockHeader: 'Batch QR #OD-KND-2025-084',
      footerKey: 'Affixed Sacks: 620 Cartons',
      footerVal: 'Passport Active',
    },
    {
      title: 'Customs Clearance',
      icon: 'sailing',
      chipText: 'Port Phytosanitary Corridor',
      heading: 'Container Freight Integration',
      body: 'Cold-chain telemetry accompanies maritime containers from Visakhapatnam to Rotterdam and Hamburg. Pre-cleared phytosanitary records ensure 99.4% first-pass border clearance rates.',
      metric1: 'Cold-Chain Reefer: 12.4°C',
      metric2: 'Rotterdam Port Ingest',
      mockHeader: 'Container MRSK-EU-98214-0',
      footerKey: 'Phytosanitary Cert #OD-8819',
      footerVal: 'Green Channel Approved',
    },
  ];

  const handleSimulate = (batchId: string) => {
    setSearchBatchId(batchId);
    if (batchId === 'OD-KND-2025-084') {
      setSimulatedResult({
        batchId: 'OD-KND-2025-084',
        crop: 'Kandhamal Golden Turmeric (Curcuma longa L.)',
        farmer: 'Bikash Pradhan • Plot #84A (2.4 Ha)',
        status: 'EU MRL COMPLIANT • EXPORT-READY',
        curcumin: '5.82% w/w (Export AAA)',
        residue: '0.012 mg/kg (EU Cap: < 0.050)',
        phi: '14 Days Clean (Safe)',
        port: 'Visakhapatnam Corridor (Vizag Port)',
      });
    } else if (batchId === 'OD-KRP-2025-112') {
      setSimulatedResult({
        batchId: 'OD-KRP-2025-112',
        crop: 'Koraput Shaded Arabica Coffee Beans',
        farmer: 'Laxman Muduli • Plot #12B (1.8 Ha)',
        status: 'UK MRL VERIFIED • SPECIALTY GRADE 1',
        curcumin: 'Ochratoxin A < 0.001 mg/kg',
        residue: 'Zero Chemical Detected',
        phi: '4 Days Left in Lockout',
        port: 'Visakhapatnam Freight Corridor',
      });
    } else {
      setSimulatedResult({
        batchId: 'OD-KND-2025-099',
        crop: 'Daringbadi Organic Ginger (Dry Flakes)',
        farmer: 'Sunita Majhi • Plot #34C (1.2 Ha)',
        status: 'FIELD CULTIVATING • NPOP ORGANIC',
        curcumin: 'Gingerol Assay: High Potency',
        residue: 'Bio-Inputs Only',
        phi: 'Vegetative Vigor: 0.78',
        port: 'Paradeep Seaport Route',
      });
    }
  };

  return (
    <div className="w-full bg-[#edfdf5] min-h-screen">
      {/* ========================================================= */}
      {/* 1. HERO SECTION WITH BESPOKE 3D FARM CANVAS */}
      {/* ========================================================= */}
      <section className="relative w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-10 pb-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Narrative Column (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col items-start z-10">
            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-container-high text-primary shadow-xs mb-6">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
              </span>
              <span className="font-label text-[11px] tracking-wider uppercase font-bold">
                Agricultural Traceability Platform • Odisha Govt Initiative
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[46px] text-primary tracking-tight font-extrabold mb-5 leading-[1.12]">
              Grow Safe.<br />
              <span className="text-tertiary-container">Trade with</span> Confidence.
            </h1>

            {/* Subtitle */}
            <p className="font-body text-base text-on-surface-variant mb-8 max-w-xl leading-relaxed">
              Empowering Odisha’s farmers and exporters in Kandhamal and Koraput to monitor pesticide usage, verify MRL compliance, and establish verifiable seed-to-shelf export pathways.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto mb-10">
              <button
                onClick={() => onNavigate('farms')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-on-primary font-label text-xs font-bold shadow-md hover:bg-primary-container transition-all hover:-translate-y-0.5"
              >
                <span>Explore AgriTrace</span>
                <span className="material-symbols-outlined text-[18px]">travel_explore</span>
              </button>

              <button
                onClick={() => onNavigate('passport', 'OD-KND-2025-084')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-surface-container-lowest text-primary font-label text-xs font-bold shadow-sm hover:bg-surface-container transition-all border border-outline-variant/30"
              >
                <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
                <span>Track My Crop</span>
              </button>

              <button
                onClick={() => onNavigate('farmer')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed font-label text-xs font-bold shadow-sm hover:bg-tertiary-fixed-dim transition-all"
              >
                <span>Farmer Portal</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>

            {/* Metric Badges Row */}
            <div className="grid grid-cols-3 gap-3 w-full bg-surface-container-low/70 rounded-2xl p-4 shadow-sm border border-outline-variant/20">
              <div>
                <div className="font-headline text-xl sm:text-2xl text-primary font-bold">12,400+</div>
                <div className="font-body text-[11px] text-on-surface-variant leading-snug mt-0.5">GI-Tagged Farmers</div>
              </div>
              <div>
                <div className="font-headline text-xl sm:text-2xl text-secondary font-bold">99.4%</div>
                <div className="font-body text-[11px] text-on-surface-variant leading-snug mt-0.5">MRL Compliance</div>
              </div>
              <div>
                <div className="font-headline text-xl sm:text-2xl text-tertiary-container font-bold">2 GI Hubs</div>
                <div className="font-body text-[11px] text-on-surface-variant leading-snug mt-0.5">Kandhamal &amp; Koraput</div>
              </div>
            </div>
          </div>

          {/* Right 3D Interactive Canvas Column (7 Cols) */}
          <div className="lg:col-span-7 relative w-full">
            <Farm3DHero onSelectBatch={(bId) => onNavigate('passport', bId)} />
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="w-full flex justify-center pt-10">
          <a
            href="#problem-vision"
            className="flex flex-col items-center gap-1 text-on-surface-variant hover:text-primary transition-colors text-xs font-bold tracking-wider uppercase"
          >
            <span>Scroll to explore the 5-stage traceability chain</span>
            <span className="material-symbols-outlined text-[20px] animate-bounce">arrow_downward</span>
          </a>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. SECTION A: THE PROBLEM & VISION */}
      {/* ========================================================= */}
      <section className="w-full bg-surface-container-low py-16 lg:py-24" id="problem-vision">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-3xl mx-auto text-center mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label text-xs font-bold mb-4">
              <span className="material-symbols-outlined text-[16px]">gavel</span>
              <span>Phytosanitary Export Integrity</span>
            </div>
            <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl text-primary font-bold mb-4">
              Every Farm Has a Story. We Make It Verifiable.
            </h2>
            <p className="font-body text-sm sm:text-base text-on-surface-variant leading-relaxed">
              International agricultural buyers in the European Union, UAE, and North America enforce stringent Maximum Residue Limits (MRLs). Odisha’s premier organic treasures—like Kandhamal Haldi and Koraput Arabica—deserve a tamper-proof digital paper trail that protects farmer revenue from sudden port rejections.
            </p>
          </div>

          {/* Comparative Bento Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {/* Unverified Traditional */}
            <div className="bg-surface-container-lowest rounded-3xl p-8 shadow-sm flex flex-col justify-between border border-outline-variant/30">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-error-container text-error flex items-center justify-center mb-6">
                  <span className="material-symbols-outlined text-[26px]">warning</span>
                </div>
                <h3 className="font-headline text-xl text-on-surface font-bold mb-3">
                  Unverified Supply Chains
                </h3>
                <p className="font-body text-xs sm:text-sm text-on-surface-variant mb-6 leading-relaxed">
                  Paper logbooks get lost, spraying timelines are unverified, and middleman pooling mixes compliant lots with high-chemical yield.
                </p>
                <ul className="flex flex-col gap-3 font-body text-xs sm:text-sm text-on-surface-variant">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-error text-[18px] mt-0.5">cancel</span>
                    <span>Unmonitored Pre-Harvest Intervals trigger surprise port quarantines</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-error text-[18px] mt-0.5">cancel</span>
                    <span>GI premiums lost due to lack of verifiable origin documentation</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-error text-[18px] mt-0.5">cancel</span>
                    <span>High testing costs duplicated by multiple aggregation agents</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 bg-surface-container-low rounded-2xl p-4 flex items-center gap-3">
                <span className="material-symbols-outlined text-error text-[20px]">trending_down</span>
                <span className="font-label text-xs text-error font-bold">
                  14.8% Average Consignment Rejection Risk Globally
                </span>
              </div>
            </div>

            {/* AgriTrace Verified Pipeline */}
            <div className="bg-primary text-on-primary rounded-3xl p-8 shadow-md flex flex-col justify-between relative overflow-hidden">
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mb-6">
                  <span className="material-symbols-outlined text-[26px]">verified_user</span>
                </div>
                <h3 className="font-headline text-xl font-bold mb-3 text-on-primary">
                  AgriTrace Verified Pipeline
                </h3>
                <p className="font-body text-xs sm:text-sm text-on-primary-container mb-6 leading-relaxed">
                  Automated chemical spray verification, geotagged harvest timestamps, and instant NABL lab linking in a unified export dossier.
                </p>
                <ul className="flex flex-col gap-3 font-body text-xs sm:text-sm text-surface-container-high">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-secondary-fixed text-[18px] mt-0.5">check_circle</span>
                    <span>Automated spray timer halts harvest until residue completely metabolizes</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-secondary-fixed text-[18px] mt-0.5">check_circle</span>
                    <span>Tamper-proof GI credential increases farmer realization by 22-38%</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-secondary-fixed text-[18px] mt-0.5">check_circle</span>
                    <span>Pre-cleared with APEDA, FSSAI, and international phytosanitary bodies</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 bg-primary-container rounded-2xl p-4 flex items-center gap-3 z-10">
                <span className="material-symbols-outlined text-secondary-fixed text-[20px]">task_alt</span>
                <span className="font-label text-xs text-secondary-fixed font-bold">
                  99.4% First-Pass Border Clearance Rate Across 18 Ports
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. SECTION B: 5-STAGE TRACEABILITY JOURNEY */}
      {/* ========================================================= */}
      <section className="w-full py-16 lg:py-24 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10" id="pipeline">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label text-xs font-bold mb-3">
            <span className="material-symbols-outlined text-[16px]">conversion_path</span>
            <span>End-to-End Governance</span>
          </div>
          <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl text-primary font-bold mb-3">
            The 5-Stage Verification Engine
          </h2>
          <p className="font-body text-sm text-on-surface-variant">
            Every metric in our ledger is cryptographically secured from tribal grower associations to overseas container freight.
          </p>
        </div>

        {/* Stepper Navigation Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
          {stages.map((stg, idx) => (
            <button
              key={stg.title}
              onClick={() => setActiveStage(idx)}
              className={`px-4 py-3 rounded-2xl text-left transition-all ${
                activeStage === idx
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              <span className="font-label text-[10px] block opacity-75">Stage 0{idx + 1}</span>
              <span className="font-label text-xs font-bold flex items-center justify-between mt-1">
                <span>{stg.title}</span>
                <span className="material-symbols-outlined text-[16px]">{stg.icon}</span>
              </span>
            </button>
          ))}
        </div>

        {/* Active Stage Detail Card */}
        <div className="w-full bg-surface-container-lowest rounded-3xl p-8 lg:p-12 shadow-sm border border-outline-variant/30">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-primary font-label text-xs font-bold mb-4">
                <span className="material-symbols-outlined text-[16px]">{stages[activeStage].icon}</span>
                <span>{stages[activeStage].chipText}</span>
              </div>
              <h3 className="font-headline text-2xl sm:text-3xl text-primary font-bold mb-4">
                {stages[activeStage].heading}
              </h3>
              <p className="font-body text-sm sm:text-base text-on-surface-variant mb-6 leading-relaxed">
                {stages[activeStage].body}
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-surface-container-low rounded-2xl p-4">
                  <span className="font-label text-[10px] text-on-surface-variant block mb-1">
                    Standard Protocol
                  </span>
                  <span className="font-headline text-sm sm:text-base text-primary font-bold">
                    {stages[activeStage].metric1}
                  </span>
                </div>
                <div className="bg-surface-container-low rounded-2xl p-4">
                  <span className="font-label text-[10px] text-on-surface-variant block mb-1">
                    Audit Ledger
                  </span>
                  <span className="font-headline text-sm sm:text-base text-secondary font-bold">
                    {stages[activeStage].metric2}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md bg-surface-container-low rounded-2xl p-6 shadow-sm flex flex-col gap-4 border border-outline-variant/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">
                      {stages[activeStage].icon}
                    </span>
                    <span className="font-label text-xs font-bold text-primary">
                      {stages[activeStage].mockHeader}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary-fixed text-on-secondary-fixed">
                    Active Node
                  </span>
                </div>

                {/* SVG Mockup */}
                <div className="w-full h-44 bg-surface-container-lowest rounded-xl flex items-center justify-center p-3 relative overflow-hidden border border-outline-variant/20">
                  <svg className="w-full h-full" fill="none" viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg">
                    <rect fill="#e7f7ef" height="150" rx="8" width="300" />
                    <path d="M40 30 L110 20 L240 45 L260 120 L160 135 L60 100 Z" fill="#cdebc4" stroke="#005144" strokeDasharray="4 2" strokeWidth="2" />
                    <circle cx="110" cy="20" fill="#176b5b" r="5" />
                    <circle cx="240" cy="45" fill="#176b5b" r="5" />
                    <circle cx="260" cy="120" fill="#176b5b" r="5" />
                    <circle cx="160" cy="135" fill="#176b5b" r="5" />
                    <circle cx="60" cy="100" fill="#176b5b" r="5" />
                    <circle cx="40" cy="30" fill="#176b5b" r="5" />
                    <text fill="#005144" fontSize="11" fontWeight="bold" x="110" y="75">Verified Polygon: 2.4 Ha</text>
                    <text fill="#3f4945" fontSize="10" x="110" y="95">Kandhamal GI Zone OD-612</text>
                  </svg>
                </div>

                <div className="flex items-center justify-between text-xs text-on-surface-variant pt-1">
                  <span>{stages[activeStage].footerKey}</span>
                  <span className="font-bold text-primary">{stages[activeStage].footerVal}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 4. SECTION C: CORE INFRASTRUCTURE BENTO */}
      {/* ========================================================= */}
      <section className="w-full bg-surface-container-low py-16 lg:py-24">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>Core Infrastructure</span>
            </div>
            <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl text-primary font-bold mb-3">
              Architected for Total Traceability
            </h2>
            <p className="font-body text-sm text-on-surface-variant">
              Engineered to satisfy APEDA organic trade specifications, NPOP standards, and European rapid alert phytosanitary guidelines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">qr_code_2</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Digital Crop Batch Generator</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Generates immutable QR credentials stamped with harvest timestamp, plot centroid coordinates, and farmer cluster ID.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-secondary font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">pin_drop</span>
                <span>Sub-meter Geofenced Resolution</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">timer</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Automated PHI Lockout</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Calculates exact chemical degradation curves. Automatically restricts batch QR generation until the safety interval passes.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-tertiary-container font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">lock_clock</span>
                <span>Zero Premature Harvesting</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">science</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Direct NABL Lab Integration</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Direct API pipelines from state accredited testing laboratories ingest LC-MS/MS and GC-MS residue chromatography results.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-primary font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">task_alt</span>
                <span>Cryptographic Signatures</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">badge</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Tamper-Proof Batch Passport</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Shareable export credentials available in high-res PDF and mobile digital card formats for instant scanning at logistics hubs.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-secondary font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">share</span>
                <span>Public One-Tap Verification</span>
              </div>
            </div>

            {/* Card 5 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">local_shipping</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Exporter Consignment Hub</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Allows bulk exporters to aggregate 200+ smallholder lots into unified export containers while preserving provenance trails.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-primary font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">inventory_2</span>
                <span>Multi-Lot Pallet Merging</span>
              </div>
            </div>

            {/* Card 6 */}
            <div className="bg-surface-container-lowest rounded-3xl p-7 shadow-sm border border-outline-variant/30 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-[24px]">record_voice_over</span>
                </div>
                <h3 className="font-headline font-bold text-base text-primary mb-2">Odia Voice &amp; IVR Logging</h3>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed mb-6">
                  Designed for rural adoption with zero friction: farmers can record spray activities in Odia via simple toll-free phone calls or voice.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-surface-container-low text-tertiary-container font-label text-[11px] font-bold inline-flex items-center gap-1.5 self-start">
                <span className="material-symbols-outlined text-[15px]">language</span>
                <span>100% Vernacular Accessibility</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. SECTION D: LIVE TRACEABILITY SIMULATOR */}
      {/* ========================================================= */}
      <section className="w-full py-16 lg:py-24 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10" id="trace-simulator">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label text-xs font-bold mb-3">
            <span className="material-symbols-outlined text-[16px]">search_check</span>
            <span>Simulate Live Provenance Check</span>
          </div>
          <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl text-primary font-bold mb-3">
            Test the Live Batch Verification
          </h2>
          <p className="font-body text-sm text-on-surface-variant">
            Type an export lot number or select sample consignments from Kandhamal or Koraput below.
          </p>
        </div>

        {/* Simulator Shell */}
        <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-3xl p-6 sm:p-10 shadow-lg border border-outline-variant/30">
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                qr_code_scanner
              </span>
              <input
                type="text"
                value={searchBatchId}
                onChange={(e) => setSearchBatchId(e.target.value)}
                placeholder="Enter Batch ID (e.g. OD-KND-2025-084)"
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-surface-container-low text-on-surface font-mono text-sm focus:bg-surface-container-lowest outline-none transition-all uppercase border border-outline-variant/20 focus:border-primary"
              />
            </div>
            <button
              onClick={() => handleSimulate(searchBatchId)}
              className="px-6 py-3 rounded-xl bg-primary text-on-primary font-label text-xs font-bold shadow-sm hover:bg-primary-container transition-all flex items-center justify-center gap-2"
            >
              <span>Verify Batch</span>
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </button>
          </div>

          {/* Quick Demo Pill Toggles */}
          <div className="flex flex-wrap items-center gap-2 mb-8">
            <span className="font-label text-xs text-on-surface-variant font-semibold">Test Presets:</span>
            <button
              onClick={() => handleSimulate('OD-KND-2025-084')}
              className={`px-3 py-1.5 rounded-full font-label text-xs font-semibold transition-colors ${
                searchBatchId === 'OD-KND-2025-084'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-primary hover:bg-surface-container-high'
              }`}
            >
              Kandhamal Haldi #084 (EU Grade)
            </button>
            <button
              onClick={() => handleSimulate('OD-KRP-2025-112')}
              className={`px-3 py-1.5 rounded-full font-label text-xs font-semibold transition-colors ${
                searchBatchId === 'OD-KRP-2025-112'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-primary hover:bg-surface-container-high'
              }`}
            >
              Koraput Arabica Coffee #112
            </button>
            <button
              onClick={() => handleSimulate('OD-KND-2025-099')}
              className={`px-3 py-1.5 rounded-full font-label text-xs font-semibold transition-colors ${
                searchBatchId === 'OD-KND-2025-099'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-primary hover:bg-surface-container-high'
              }`}
            >
              G. Udayagiri Ginger #209
            </button>
          </div>

          {/* Result Card */}
          {simulatedResult && (
            <div className="bg-surface-container-low rounded-2xl p-6 sm:p-8 border border-outline-variant/30">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-surface-container-highest">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-secondary-fixed text-on-secondary-fixed">
                      {simulatedResult.status}
                    </span>
                    <span className="font-mono text-xs font-bold text-primary">
                      {simulatedResult.batchId}
                    </span>
                  </div>
                  <h4 className="font-headline font-bold text-lg text-primary">
                    {simulatedResult.crop}
                  </h4>
                  <span className="text-xs text-on-surface-variant font-medium">
                    {simulatedResult.farmer}
                  </span>
                </div>

                <button
                  onClick={() => onNavigate('passport', simulatedResult.batchId)}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label text-xs font-bold shadow-sm hover:bg-primary-container transition-all flex items-center gap-1.5"
                >
                  <span>Open Full Crop Passport</span>
                  <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
                <div className="p-3 bg-surface-container-lowest rounded-xl">
                  <span className="font-label text-[10px] text-outline block">Potency / Curcumin</span>
                  <span className="font-body text-xs font-bold text-primary">{simulatedResult.curcumin}</span>
                </div>
                <div className="p-3 bg-surface-container-lowest rounded-xl">
                  <span className="font-label text-[10px] text-outline block">Measured Residue</span>
                  <span className="font-body text-xs font-bold text-secondary">{simulatedResult.residue}</span>
                </div>
                <div className="p-3 bg-surface-container-lowest rounded-xl">
                  <span className="font-label text-[10px] text-outline block">Pre-Harvest Safety</span>
                  <span className="font-body text-xs font-bold text-on-surface">{simulatedResult.phi}</span>
                </div>
                <div className="p-3 bg-surface-container-lowest rounded-xl">
                  <span className="font-label text-[10px] text-outline block">Export Route</span>
                  <span className="font-body text-xs font-bold text-primary truncate block">{simulatedResult.port}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
