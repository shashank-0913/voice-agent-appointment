import React from 'react';
import { Headphones, MessageCircle, PhoneCall, X } from 'lucide-react';

export function HandoffCard({ handoff, onDismiss }) {
  if (!handoff) return null;

  const phone = handoff.phone || '+919390836669';
  const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`;
  const whatsappUrl = handoff.whatsapp_url || 'https://wa.me/919390836669';

  return (
    <div
      role="region"
      aria-label="Human support handoff"
      className="mt-5 w-full max-w-md mx-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/95 backdrop-blur-md p-4 shadow-sm animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Headphones className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              Human Support Handoff
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
              {handoff.summary ||
                'Connect directly with our team by phone or WhatsApp.'}
            </p>
            {handoff.reason && (
              <p className="mt-1 text-[11px] text-[var(--text-subtle)]">
                Reason: {handoff.reason}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss handoff card"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <a
          href={telHref}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-900 dark:bg-zinc-100 px-4 text-xs font-medium text-white dark:text-zinc-900 hover:opacity-90 active:scale-[0.98] transition"
        >
          <PhoneCall className="h-3.5 w-3.5" />
          <span>Call Human Support</span>
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 text-xs font-medium text-white hover:bg-emerald-500 active:scale-[0.98] transition"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Chat on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
