import React from 'react';
import { Moon, RotateCcw, ShieldCheck, Sun } from 'lucide-react';
import { PROTOTYPE_BADGE_TEXT } from '../config/agent';

export function Header({
  theme,
  onToggleTheme,
  mode,
  syncStatus,
  isSimulating,
  onReset,
  hasData,
}) {
  const isLive = mode === 'live';

  const syncLabel =
    syncStatus === 'realtime-live'
      ? 'Realtime Live'
      : syncStatus === 'api-poll'
      ? 'API Sync'
      : 'Local Demo';

  return (
    <header className="h-14 shrink-0 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm shrink-0">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-tight text-sm text-[var(--text)] truncate">
              Your&apos;sమిత్ర
            </span>
            <span className="hidden md:inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              {PROTOTYPE_BADGE_TEXT}
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] truncate">
            Officer & Volunteer Welfare Dashboard · Telugu / Tenglish
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]"
          title="Supabase Realtime / API synchronization status"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              syncStatus === 'realtime-live'
                ? 'bg-emerald-500 animate-pulse'
                : syncStatus === 'api-poll'
                ? 'bg-sky-500'
                : 'bg-amber-500'
            }`}
          />
          <span>{syncLabel}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLive
                ? 'bg-emerald-500 animate-pulse'
                : isSimulating
                ? 'bg-indigo-500 animate-pulse'
                : 'bg-zinc-400 dark:bg-zinc-500'
            }`}
          />
          <span>
            {isLive ? 'Voice Live' : isSimulating ? 'Simulating' : 'Demo Ready'}
          </span>
        </div>

        {hasData && (
          <button
            type="button"
            onClick={onReset}
            disabled={isSimulating}
            title="Clear prototype records & transcript"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
}
