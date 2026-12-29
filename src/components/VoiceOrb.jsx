import React from 'react';

const STATE_CONFIG = {
  idle: {
    label: 'Ready',
    dot: 'bg-zinc-400 dark:bg-zinc-500',
    glow: 'from-slate-300/40 via-indigo-200/30 to-sky-200/30 dark:from-indigo-500/20 dark:via-slate-500/15 dark:to-sky-500/15',
    core: 'from-white via-slate-100 to-indigo-100 dark:from-zinc-200 dark:via-indigo-300/90 dark:to-slate-500',
    innerOverlay: 'from-indigo-400/20 via-transparent to-sky-300/25',
    ringColor: 'border-zinc-300/60 dark:border-zinc-600/50',
    motion: 'animate-orb-breathe orb-morph',
  },
  listening: {
    label: 'Listening',
    dot: 'bg-emerald-500',
    glow: 'from-emerald-400/45 via-teal-300/35 to-cyan-300/30 dark:from-emerald-500/35 dark:via-teal-400/25 dark:to-cyan-500/25',
    core: 'from-emerald-100 via-teal-300 to-cyan-400 dark:from-emerald-200 dark:via-teal-400 dark:to-cyan-500',
    innerOverlay: 'from-white/50 via-transparent to-emerald-600/25',
    ringColor: 'border-emerald-400/55 dark:border-emerald-400/45',
    motion: 'animate-orb-listen orb-morph-fast',
  },
  thinking: {
    label: 'Thinking',
    dot: 'bg-amber-500',
    glow: 'from-violet-400/45 via-amber-300/35 to-indigo-400/35 dark:from-violet-500/35 dark:via-amber-400/25 dark:to-indigo-500/30',
    core: 'from-amber-200 via-violet-300 to-indigo-400 dark:from-amber-300 dark:via-violet-400 dark:to-indigo-500',
    innerOverlay: 'from-white/40 via-transparent to-violet-700/25',
    ringColor: 'border-violet-400/50 dark:border-violet-400/40',
    motion: 'animate-orb-breathe orb-morph-fast',
  },
  speaking: {
    label: 'Speaking',
    dot: 'bg-indigo-500',
    glow: 'from-sky-400/50 via-indigo-400/40 to-fuchsia-300/30 dark:from-sky-400/40 dark:via-indigo-500/35 dark:to-fuchsia-400/25',
    core: 'from-sky-200 via-indigo-400 to-blue-600 dark:from-sky-200 dark:via-indigo-400 dark:to-violet-600',
    innerOverlay: 'from-white/55 via-transparent to-indigo-900/25',
    ringColor: 'border-indigo-400/55 dark:border-sky-400/45',
    motion: 'animate-orb-speak orb-morph-fast',
  },
};

export function VoiceOrb({ state = 'idle', subtitle, isMuted = false }) {
  const visual = STATE_CONFIG[state] || STATE_CONFIG.idle;
  const active = state !== 'idle';

  return (
    <div className="flex flex-col items-center justify-center select-none">
      {/* Live status pill */}
      <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur px-3.5 py-1 text-xs font-medium text-[var(--text-muted)] shadow-sm">
        <span
          className={`h-2 w-2 rounded-full transition-colors ${
            isMuted && state === 'listening' ? 'bg-rose-500' : visual.dot
          } ${active ? 'animate-pulse' : ''}`}
        />
        <span className="tracking-wide uppercase text-[10px] font-semibold">
          {isMuted && state === 'listening' ? 'Muted' : visual.label}
        </span>
      </div>

      {/* Orb stage */}
      <div className="relative flex h-60 w-60 sm:h-64 sm:w-64 items-center justify-center">
        {/* Soft ambient aura */}
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-tr ${visual.glow} blur-3xl transition-all duration-700 ${
            active ? 'opacity-100 scale-110' : 'opacity-70 scale-95'
          }`}
        />

        {/* Ripple waves for listening & speaking */}
        {(state === 'listening' || state === 'speaking') && (
          <>
            <span
              className={`absolute h-40 w-40 rounded-full border ${visual.ringColor} animate-ripple`}
            />
            <span
              className={`absolute h-40 w-40 rounded-full border ${visual.ringColor} animate-ripple`}
              style={{ animationDelay: '0.8s' }}
            />
            <span
              className={`absolute h-40 w-40 rounded-full border ${visual.ringColor} animate-ripple`}
              style={{ animationDelay: '1.6s' }}
            />
          </>
        )}

        {/* Thinking orbital rings */}
        {state === 'thinking' && (
          <>
            <div className="absolute h-48 w-48 rounded-full border border-dashed border-violet-400/50 dark:border-violet-300/40 animate-orb-spin-slow" />
            <div
              className="absolute h-44 w-44 rounded-full p-[2px] animate-orb-spin-reverse opacity-75"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0%, rgba(139,92,246,0.65) 35%, rgba(251,191,36,0.65) 60%, transparent 100%)',
                WebkitMask:
                  'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
                mask: 'radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))',
              }}
            />
          </>
        )}

        {/* Subtle idle hairline ring */}
        {state === 'idle' && (
          <div className="absolute h-48 w-48 rounded-full border border-[var(--border)] opacity-80" />
        )}

        {/* Primary animated core */}
        <div
          className={`relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center bg-gradient-to-br ${visual.core} ${visual.motion} shadow-[0_20px_60px_-15px_rgba(79,70,229,0.28)] dark:shadow-[0_20px_70px_-15px_rgba(99,102,241,0.4)] transition-all duration-500 overflow-hidden`}
        >
          {/* Specular glass highlight */}
          <div
            className={`absolute inset-0 bg-gradient-to-tl ${visual.innerOverlay} transition-opacity duration-500`}
          />
          <div className="absolute -top-6 -left-6 h-24 w-24 rounded-full bg-white/50 dark:bg-white/30 blur-xl" />

          {/* Speaking harmonic bars */}
          {state === 'speaking' && (
            <div className="relative z-10 flex items-center gap-1.5 h-10">
              {[0.55, 0.9, 1, 0.78, 0.45].map((h, idx) => (
                <span
                  key={idx}
                  className="eq-bar w-1 rounded-full bg-white/90"
                  style={{
                    height: `${Math.round(h * 34)}px`,
                    animationDelay: `${idx * 0.12}s`,
                    animationDuration: `${0.75 + (idx % 2) * 0.25}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Listening subtle mic dot */}
          {state === 'listening' && (
            <div className="relative z-10 flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className={`h-2 w-2 rounded-full bg-white/90 ${
                    isMuted ? 'opacity-40' : 'animate-pulse'
                  }`}
                  style={{ animationDelay: `${idx * 0.2}s` }}
                />
              ))}
            </div>
          )}

          {/* Thinking subtle dot trio */}
          {state === 'thinking' && (
            <div className="relative z-10 flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className="h-2 w-2 rounded-full bg-white/90 animate-bounce"
                  style={{ animationDelay: `${idx * 0.14}s` }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Caption below orb */}
      <div className="mt-7 max-w-md px-4 text-center min-h-[3.25rem]">
        <p className="text-sm leading-relaxed text-[var(--text-muted)] transition-all">
          {subtitle || "Start a Telugu/Tenglish voice call with Your'sమిత్ర, or simulate a full welfare flow."}
        </p>
      </div>
    </div>
  );
}
