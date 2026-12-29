import React from 'react';
import { Bell, Globe, RotateCcw, Shield } from 'lucide-react';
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
}) {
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

        {/* Right: Language Dropdown + Notification Bell + Avatar + Reset */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Language switcher */}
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

          {/* Subtle sync indicator dot on desktop */}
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

          {/* Notification bell with orange unread dot */}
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

          {/* User / Officer Avatar */}
          <div className="flex items-center gap-2 pl-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3A5F] text-xs font-semibold text-white">
              S
            </div>
            <span className="hidden sm:inline text-xs font-medium text-[#374151]">
              Citizen
            </span>
          </div>

          {/* Compact Reset button */}
          {hasData && (
            <button
              type="button"
              onClick={onReset}
              disabled={isSimulating}
              title="Reset prototype records"
              aria-label="Reset prototype records"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
