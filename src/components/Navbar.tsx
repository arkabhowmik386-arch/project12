import React, { useState, useEffect } from 'react';
import { store } from '../services/store';
import { UserRole } from '../types';
import { AuthModal } from './AuthModal';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate }) => {
  const [role, setRole] = useState<UserRole>(store.getRole());
  const [lang, setLang] = useState<'en' | 'or'>(store.getLanguage());
  const [authUser, setAuthUser] = useState(store.getAuthUser());
  const [profile, setProfile] = useState(store.getProfile());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setRole(store.getRole());
      setLang(store.getLanguage());
      setAuthUser(store.getAuthUser());
      setProfile(store.getProfile());
    });
    const onOpenAuth = () => setAuthModalOpen(true);
    window.addEventListener('agritrace:open-auth', onOpenAuth);
    return () => {
      unsub();
      window.removeEventListener('agritrace:open-auth', onOpenAuth);
    };
  }, []);

  const toggleLanguage = () => {
    const nextLang = lang === 'en' ? 'or' : 'en';
    store.setLanguage(nextLang);
  };

  const handleSelectRole = (newRole: UserRole) => {
    store.setRole(newRole);
    setRoleMenuOpen(false);

    // Auto-navigate to appropriate role dashboard when switching
    if (newRole === 'farmer') onNavigate('farmer');
    else if (newRole === 'officer') onNavigate('dashboard');
    else if (newRole === 'laboratory') onNavigate('lab');
    else if (newRole === 'exporter') onNavigate('exporter');
  };

  const roleLabels: Record<UserRole, { en: string; or: string; color: string; icon: string }> = {
    farmer: { en: 'Farmer', or: 'ଚାଷୀ', color: 'bg-primary text-on-primary', icon: 'agriculture' },
    officer: { en: 'Agri Officer', or: 'କୃଷି ଅଧିକାରୀ', color: 'bg-primary-container text-on-primary', icon: 'policy' },
    laboratory: { en: 'NABL Lab', or: 'ପରୀକ୍ଷାଗାର', color: 'bg-secondary text-on-secondary', icon: 'science' },
    exporter: { en: 'Exporter', or: 'ରପ୍ତାନିକାରୀ', color: 'bg-tertiary-container text-on-tertiary', icon: 'local_shipping' },
  };

  return (
    <>
    <header className="fixed top-0 left-0 w-full z-50 bg-[#edfdf5]/90 backdrop-blur-xl border-b border-[#bec9c4]/30 shadow-[0_1px_8px_rgba(23,107,91,0.06)]">
      <div className="h-20 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
        {/* Logo & Tagline */}
        <div 
          className="flex items-center gap-3 cursor-pointer select-none flex-shrink-0"
          onClick={() => onNavigate('home')}
        >
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[24px]">eco</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-headline font-bold text-[19px] sm:text-[21px] text-primary tracking-tight leading-none">
                AgriTrace Odisha
              </span>
              <span className="hidden md:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary-container text-on-secondary-fixed-variant">
                Govt of Odisha
              </span>
            </div>
            <span className="font-label text-[11px] text-on-surface-variant leading-tight hidden sm:block mt-0.5">
              {lang === 'en' ? 'From Farm to Export, Every Step Verified' : 'କ୍ଷେତରୁ ରପ୍ତାନି ଯାଏଁ ସମସ୍ତ ସୋପାନ ପ୍ରମାଣିତ'}
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden xl:flex items-center gap-1 bg-surface-container-low/80 p-1.5 rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
          <button
            onClick={() => onNavigate('home')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'home'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Home' : 'ମୁଖ୍ୟ ପୃଷ୍ଠା'}
          </button>
          <button
            onClick={() => onNavigate('farmer')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'farmer'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Farmer Portal' : 'ଚାଷୀ ପୋର୍ଟାଲ'}
          </button>
          <button
            onClick={() => onNavigate('farms')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'farms'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Farms & GIS' : 'ଜମି ଓ ମ୍ୟାପ୍'}
          </button>
          <button
            onClick={() => onNavigate('passport')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'passport'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Trace a Crop' : 'ଫସଲ ଯାଞ୍ଚ (QR)'}
          </button>
          <button
            onClick={() => onNavigate('lab')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'lab'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'NABL Lab' : 'ପରୀକ୍ଷାଗାର'}
          </button>
          <button
            onClick={() => onNavigate('dashboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'dashboard'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Command' : 'କମାଣ୍ଡ'}
          </button>
          <button
            onClick={() => onNavigate('exporter')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              currentPath === 'exporter'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {lang === 'en' ? 'Exporter Hub' : 'ରପ୍ତାନି'}
          </button>
        </nav>

        {/* Right Actions: Role Selector, Language, Get Started */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Active Role Selector Pill */}
          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen(!roleMenuOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm ${roleLabels[role].color}`}
              title="Switch user perspective role"
            >
              <span className="material-symbols-outlined text-[15px]">{roleLabels[role].icon}</span>
              <span>{lang === 'en' ? roleLabels[role].en : roleLabels[role].or}</span>
              <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 top-12 w-56 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/30 p-2 z-50 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-outline tracking-wider border-b border-surface-container">
                  {lang === 'en' ? 'Switch Role Perspective' : 'ଭୂମିକା ପରିବର୍ତ୍ତନ କରନ୍ତୁ'}
                </div>
                {(['farmer', 'officer', 'laboratory', 'exporter'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => handleSelectRole(r)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                      role === r
                        ? 'bg-surface-container text-primary font-bold'
                        : 'text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">{roleLabels[r].icon}</span>
                      <span>{lang === 'en' ? roleLabels[r].en : roleLabels[r].or}</span>
                    </div>
                    {role === r && <span className="material-symbols-outlined text-[16px] text-primary">check</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bilingual Switcher */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors text-xs font-semibold"
            title="Toggle English / Odia"
          >
            <span className="material-symbols-outlined text-[15px]">translate</span>
            <span>{lang === 'en' ? 'EN / ଓଡ଼ିଆ' : 'ଓଡ଼ିଆ / EN'}</span>
          </button>

          {/* Account / Supabase Sign In Button */}
          <button
            onClick={() => setAuthModalOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm ${
              authUser
                ? 'bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-container'
                : 'bg-surface-container-lowest text-primary border border-outline-variant/40 hover:bg-surface-container'
            }`}
            title={authUser ? `Signed in as ${authUser.email}` : 'Sign in to Supabase'}
          >
            <span className="material-symbols-outlined text-[15px]">
              {authUser ? 'account_circle' : 'login'}
            </span>
            <span className="hidden md:inline max-w-[110px] truncate">
              {authUser ? (profile?.fullName || authUser.email?.split('@')[0] || 'Account') : (lang === 'en' ? 'Sign In' : 'ଲଗଇନ୍')}
            </span>
          </button>

          {/* Primary CTA */}
          <button
            onClick={() => onNavigate('passport')}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-container text-on-primary text-xs font-bold hover:bg-primary shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            <span>{lang === 'en' ? 'Track Batch' : 'ଫସଲ ଯାଞ୍ଚ'}</span>
            <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
          </button>

          {/* Mobile hamburger menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <span className="material-symbols-outlined text-[20px]">{mobileMenuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-surface-container-lowest border-t border-outline-variant/30 px-4 py-4 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <div className="grid grid-cols-2 gap-2 pb-3 border-b border-surface-container">
            <button
              onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'home' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">home</span>
              Home
            </button>
            <button
              onClick={() => { onNavigate('farmer'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'farmer' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">agriculture</span>
              Farmer Portal
            </button>
            <button
              onClick={() => { onNavigate('farms'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'farms' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">map</span>
              Farms &amp; GIS
            </button>
            <button
              onClick={() => { onNavigate('passport'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'passport' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
              Crop Passport
            </button>
            <button
              onClick={() => { onNavigate('lab'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'lab' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">science</span>
              NABL Lab
            </button>
            <button
              onClick={() => { onNavigate('dashboard'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 ${
                currentPath === 'dashboard' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">policy</span>
              Command
            </button>
            <button
              onClick={() => { onNavigate('exporter'); setMobileMenuOpen(false); }}
              className={`p-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 col-span-2 ${
                currentPath === 'exporter' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              Exporter Consignment Hub
            </button>
          </div>
        </div>
      )}
    </header>
    <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  );
};
