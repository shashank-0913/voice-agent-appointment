import React, { useEffect, useRef, useState } from 'react';
import { Bell, Globe, LogOut, RotateCcw, Shield, ShieldCheck } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../lib/i18n';

export function PortalHeader({
  language,
  onLanguageChange,
  unreadAlertsCount,
  onBellClick,
  syncStatus,
  hasData,
  isSimulating,
  onReset,
  session,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const avatarLetter = (session?.full_name || 'C').trim()[0]?.toUpperCase() || 'C';

  return (
    <header className="sticky top-0 z-30 h-16 w-full border-b border-[#E5E7EB] bg-white">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Shield + Sahayak AI + Prototype Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A5F] to-[#334155] text-white shadow-sm ring-2 ring-[#F1F5F9]">
            <Shield className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-[17px] font-bold tracking-tight text-[#1E3A5F] truncate">
              Sahayak AI
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800 whitespace-nowrap">
              Simulated / Prototype
            </span>
          </div>
        </div>

        {/* Right: Language Dropdown + Sync Pill + Bell + Avatar Menu (with Logout) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <label className="relative inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] transition cursor-pointer">
            <Globe className="h-3.5 w-3.5 text-[#6B7280] mr-1.5 shrink-0" />
            <select
              aria-label="Select language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="appearance-none bg-transparent pr-4 text-xs font-medium text-[#111827] focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2 text-[10px] text-[#6B7280]">
              ▾
            </span>
          </label>

          <span
            title={
              syncStatus === 'realtime-live'
                ? 'Supabase Realtime Live'
                : syncStatus === 'api-poll'
                ? 'API Sync Active'
                : 'Local Demo Fallback'
            }
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                syncStatus === 'realtime-live'
                  ? 'bg-emerald-500'
                  : syncStatus === 'api-poll'
                  ? 'bg-sky-500'
                  : 'bg-amber-500'
              }`}
            />
            <span>
              {syncStatus === 'realtime-live'
                ? 'Realtime'
                : syncStatus === 'api-poll'
                ? 'Synced'
                : 'Demo'}
            </span>
          </span>

          <button
            type="button"
            onClick={onBellClick}
            aria-label="Notifications"
            title="Jump to Recent Notifications & Scam Alerts"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] transition"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadAlertsCount > 0 && (
              <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />
            )}
          </button>

          {/* Avatar dropdown menu with verified masked ID & Logout */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 hover:bg-[#F3F4F6] transition"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3A5F] text-xs font-semibold text-white">
                {avatarLetter}
              </div>
              <span className="hidden sm:inline text-xs font-medium text-[#374151]">
                {session?.full_name || 'Citizen'}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-lg animate-fade-in z-40">
                <div className="rounded-lg bg-[#F9FAFB] px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Verified Citizen Session</span>
                  </div>
                  {session?.doc_masked && (
                    <p className="mt-1 font-mono text-[11px] text-[#4B5563]">
                      {session.doc_type} • {session.doc_masked}
                    </p>
                  )}
                  {session?.phone_masked && (
                    <p className="font-mono text-[11px] text-[#6B7280]">
                      {session.phone_masked}
                    </p>
                  )}
                </div>

                {hasData && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReset();
                    }}
                    disabled={isSimulating}
                    className="mt-1.5 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] transition disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Prototype Records
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
