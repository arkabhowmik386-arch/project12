import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getSupabaseConfigStatus, isSupabaseConfigured } from '../lib/supabase';
import { store } from '../services/store';
import { UserProfile, UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [profile, setProfile] = useState<UserProfile | null>(store.getProfile());
  const [authUser, setAuthUser] = useState(store.getAuthUser());

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [farmerCode, setFarmerCode] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('Kandhamal');
  const [role, setRole] = useState<UserRole>('farmer');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    return store.subscribe(() => {
      const p = store.getProfile();
      const u = store.getAuthUser();
      setProfile(p);
      setAuthUser(u);
      if (p) {
        setFullName(p.fullName);
        setFarmerCode(p.farmerCode);
        setPhone(p.phone || '');
        setVillage(p.village || '');
        setDistrict(p.district || 'Kandhamal');
        setRole(p.role);
      }
    });
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      const p = store.getProfile();
      if (p) {
        setFullName(p.fullName);
        setFarmerCode(p.farmerCode);
        setPhone(p.phone || '');
        setVillage(p.village || '');
        setDistrict(p.district || 'Kandhamal');
        setRole(p.role);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const status = getSupabaseConfigStatus();
    if (!status.configured) {
      setErrorMsg(
        `Supabase env missing: ${!status.hasUrl ? 'VITE_SUPABASE_URL' : ''} ${!status.hasAnonKey ? 'VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)' : ''}. Check your .env file and restart the dev server.`
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const res = await store.signIn(email.trim(), password);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to sign in.');
      return;
    }

    setSuccessMsg('Signed in successfully. Synced records from Supabase.');
    setTimeout(() => onClose(), 800);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const status = getSupabaseConfigStatus();
    if (!status.configured) {
      setErrorMsg(
        `Supabase env missing: ${!status.hasUrl ? 'VITE_SUPABASE_URL' : ''} ${!status.hasAnonKey ? 'VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)' : ''}. Check your .env file and restart the dev server.`
      );
      return;
    }

    if (!fullName.trim()) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid Email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const res = await store.signUp({
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      phone: phone.trim() || undefined,
      village: village.trim() || undefined,
      district,
      role,
      farmerCode: farmerCode.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not create account.');
      return;
    }

    if (res.emailConfirmationRequired) {
      setSuccessMsg(
        'Account created! Please open the verification link sent to your email inbox, then sign in.'
      );
      setMode('signin');
    } else {
      setSuccessMsg('Account created and synced with Supabase!');
      setTimeout(() => onClose(), 900);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await store.updateProfileAsync({
      fullName: fullName.trim(),
      farmerCode: farmerCode.trim(),
      phone: phone.trim() || undefined,
      village: village.trim() || undefined,
      district,
      role,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Profile update failed.');
    } else {
      setSuccessMsg('Farmer profile updated permanently in Supabase.');
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    await store.signOut();
    setSubmitting(false);
    setSuccessMsg('Signed out cleanly.');
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface-container-lowest max-w-lg w-full rounded-3xl shadow-2xl border border-outline-variant/40 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-surface-container-low border-b border-surface-container flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">verified_user</span>
            </div>
            <div>
              <h3 className="font-headline font-bold text-base text-primary">
                {authUser ? 'Supabase Account & Farmer Profile' : 'AgriTrace Supabase Sign In'}
              </h3>
              <p className="text-[11px] text-on-surface-variant">
                {isSupabaseConfigured
                  ? 'Secured with PostgreSQL Row Level Security (RLS)'
                  : 'Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 min-h-0 flex-1 overflow-y-auto space-y-4">
          {!isSupabaseConfigured && (
            <div className="p-3.5 rounded-2xl bg-tertiary-fixed/60 border border-tertiary/30 text-xs text-on-tertiary-fixed">
              Supabase environment variables are not configured in this build yet. Add them to <code>.env</code> and restart Vite.
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-error-container text-error text-xs font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>{successMsg}</span>
            </div>
          )}

          {authUser ? (
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-surface-container-low text-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-outline block">Signed-In Email</span>
                  <span className="font-bold text-primary">{authUser.email}</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                  RLS Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Farmer ID / Code</label>
                  <input
                    type="text"
                    value={farmerCode}
                    onChange={(e) => setFarmerCode(e.target.value)}
                    placeholder="e.g. KRO-88219"
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Village</label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-on-surface-variant mb-1">District</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                  >
                    <option>Kandhamal</option>
                    <option>Koraput</option>
                    <option>Rayagada</option>
                    <option>Gajapati</option>
                    <option>Nayagarh</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Account Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                >
                  <option value="farmer">Farmer (ଚାଷୀ)</option>
                  <option value="officer">Agricultural Officer</option>
                  <option value="laboratory">NABL Laboratory Analyst</option>
                  <option value="exporter">Exporter</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-surface-container">
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-error-container text-error hover:opacity-90 text-xs font-bold"
                >
                  Sign Out
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-sm disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex gap-2 bg-surface-container-low p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${
                    mode === 'signin'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${
                    mode === 'signup'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  Register Farmer / Staff
                </button>
              </div>

              {mode === 'signin' ? (
                <form onSubmit={handleSignIn} noValidate className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="farmer@example.com"
                      className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Signing In...' : 'Sign In with Supabase'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignUp} noValidate className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Full Name</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Bikash Pradhan"
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                        Farmer ID (Optional)
                      </label>
                      <input
                        type="text"
                        value={farmerCode}
                        onChange={(e) => setFarmerCode(e.target.value)}
                        placeholder="e.g. KRO-2026-001"
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low font-mono text-xs border border-outline-variant/30"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                        Password (min 6 chars)
                      </label>
                      <input
                        type="password"
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Phone</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 94371..."
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Village</label>
                      <input
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="Badapanga"
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-on-surface-variant mb-1">District</label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                      >
                        <option>Kandhamal</option>
                        <option>Koraput</option>
                        <option>Rayagada</option>
                        <option>Gajapati</option>
                        <option>Nayagarh</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-on-surface-variant mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/30"
                    >
                      <option value="farmer">Farmer (ଚାଷୀ)</option>
                      <option value="officer">Agricultural Officer</option>
                      <option value="laboratory">NABL Laboratory Analyst</option>
                      <option value="exporter">Exporter</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Creating Account...' : 'Create Account in Supabase'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export function openAuthModal() {
  window.dispatchEvent(new CustomEvent('agritrace:open-auth'));
}
