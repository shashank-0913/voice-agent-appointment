import React, { useEffect, useRef } from 'react';
import { ChevronDown, Trash2, Wrench } from 'lucide-react';
import { TOOL_LABELS } from '../config/agent';

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TranscriptDrawer({ open, messages, onClose, onClear }) {
  const endRef = useRef(null);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages]);

  return (
    <div
      className={`w-full border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md transition-[max-height,opacity] duration-300 ease-out overflow-hidden ${
        open ? 'max-h-[300px] opacity-100' : 'max-h-0 opacity-0 border-t-0'
      }`}
    >
      <div className="flex h-10 items-center justify-between border-b border-[var(--border)] px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-[var(--text)]">
            Live Transcript
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {messages.length} {messages.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              title="Clear transcript"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Collapse transcript"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-[258px] overflow-y-auto thin-scroll px-4 sm:px-6 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
            Conversation lines and tool events will appear here live.
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'tool') {
              return (
                <div
                  key={msg.id}
                  className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] animate-fade-in"
                >
                  <span className="h-px flex-1 bg-[var(--border)]" />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 font-mono">
                    <Wrench className="h-3 w-3 text-indigo-500" />
                    {TOOL_LABELS[msg.tool] || msg.tool}
                  </span>
                  <span className="h-px flex-1 bg-[var(--border)]" />
                </div>
              );
            }

            const isAgent = msg.role === 'agent';
            return (
              <div
                key={msg.id}
                className={`flex flex-col animate-fade-in ${
                  isAgent ? 'items-start' : 'items-end'
                }`}
              >
                <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">
                  <span className="font-semibold">{isAgent ? "Your'sమిత్ర" : 'Citizen'}</span>
                  <span>{formatTime(msg.timestamp)}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    isAgent
                      ? 'bg-[var(--surface-muted)] text-[var(--text)] rounded-tl-sm'
                      : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-tr-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
