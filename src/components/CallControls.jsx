import React from 'react';
import {
  MessageSquareText,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Sparkles,
} from 'lucide-react';

export function CallControls({
  isCallActive,
  isConnecting,
  isMuted,
  isSimulating,
  transcriptOpen,
  transcriptCount,
  onStartCall,
  onEndCall,
  onToggleMute,
  onSimulateCall,
  onToggleTranscript,
}) {
  return (
    <div className="flex flex-col items-center gap-3 w-full px-4">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {/* Start / End Call */}
        {!isCallActive ? (
          <button
            type="button"
            onClick={onStartCall}
            disabled={isConnecting || isSimulating}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-zinc-900 dark:bg-zinc-100 px-6 text-sm font-medium text-white dark:text-zinc-900 shadow-sm hover:opacity-90 active:scale-[0.98] transition disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Phone className="h-4 w-4" />
            <span>{isConnecting ? 'Connecting…' : 'Start Call'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onEndCall}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-rose-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-rose-500 active:scale-[0.98] transition"
          >
            <PhoneOff className="h-4 w-4" />
            <span>End Call</span>
          </button>
        )}

        {/* Mute toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          disabled={!isCallActive && !isSimulating}
          aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition disabled:opacity-35 disabled:cursor-not-allowed ${
            isMuted
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
          }`}
        >
          {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        {/* Simulate Full Call */}
        <button
          type="button"
          onClick={onSimulateCall}
          disabled={isCallActive || isConnecting || isSimulating}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] active:scale-[0.98] transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Sparkles className={`h-4 w-4 text-indigo-500 ${isSimulating ? 'animate-spin' : ''}`} />
          <span>{isSimulating ? 'Simulating…' : 'Simulate Full Call'}</span>
        </button>

        {/* Transcript drawer toggle */}
        <button
          type="button"
          onClick={onToggleTranscript}
          aria-expanded={transcriptOpen}
          className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition ${
            transcriptOpen
              ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
          }`}
        >
          <MessageSquareText className="h-4 w-4" />
          <span className="hidden sm:inline">Transcript</span>
          {transcriptCount > 0 && (
            <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text)]">
              {transcriptCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
