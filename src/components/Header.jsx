import React from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';

export function Header({
  theme,
  onToggleTheme,
  mode,
  backendOnline,
  isSimulating,
  onReset,
  hasData,
}) {
  const isLive = mode === 'live';

  return (
    <header className="h-14 shrink-0 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between z-20">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-indigo-400 via-sky-300 to-emerald-300" />
        </div>
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-semibold tracking-tight text-sm text-[var(--text)] truncate">
            Aura
          </span>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)] truncate">
            Voice Receptionist
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]"
          title={
            backendOnline
              ? 'Connected to Express API server'
              : 'Express API offline — using local demo fallback'
          }
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLive
                ? 'bg-emerald-500 animate-pulse'
                : isSimulating
                ? 'bg-indigo-500 animate-pulse'
                : 'bg-amber-500'
            }`}
          />
          <span>
            {isLive ? 'ElevenLabs Live' : isSimulating ? 'Simulating Call' : 'Demo Mode'}
          </span>
        </div>

        {hasData && (
          <button
            type="button"
            onClick={onReset}
            disabled={isSimulating}
            title="Clear activity, bookings, feedback, and transcript"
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
