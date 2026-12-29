import React from 'react';
import { CalendarPlus, CheckCircle2, ClipboardList, FileText, Volume2, X } from 'lucide-react';
import { speakTelugu } from '../lib/speech';

export function SahayaDocumentsModal({
  scheme,
  language = 'te',
  isApplied = false,
  onClose,
  onBookSlot,
  onFillForm,
}) {
  if (!scheme) return null;

  const title = scheme.title?.[language] || scheme.title?.en || scheme.name;
  const amount = scheme.amountLabel?.[language] || scheme.amountLabel?.en;
  const description =
    scheme.description?.[language] || scheme.description?.en || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFF] px-6 py-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                scheme.accentBg || 'bg-blue-50'
              } ${scheme.accentText || 'text-[#0B3B8C]'}`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#0B3B8C]">{title}</h2>
                {amount && (
                  <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-xs font-semibold text-[#1D4ED8]">
                    {amount}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">{scheme.department}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-white hover:text-[#0F172A] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-sm leading-relaxed text-[#334155]">{description}</p>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
              Documents needed
            </h3>
            <ul className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              {(scheme.requiredDocs || []).map((doc, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-[#1E293B]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
            <strong>Simulated / Prototype:</strong> Final eligibility and benefit amounts
            are verified officially at Grama/Ward Sachivalayam or MeeSeva.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
          <button
            type="button"
            onClick={() =>
              speakTelugu(
                `${title}. ${description} Documents needed: ${(scheme.requiredDocs || []).join(', ')}.`
              )
            }
            className="mr-auto inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B8C] hover:bg-[#EFF6FF] transition"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Listen
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] transition"
          >
            Close
          </button>
          {onFillForm && (
            <button
              type="button"
              onClick={() => {
                onFillForm(scheme);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0E4194]/40 bg-[#EFF6FF] px-4 py-2 text-xs font-semibold text-[#0B3B8C] hover:bg-[#DBEAFE] transition"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Fill Application Form
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onBookSlot(scheme);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            {isApplied ? 'Book Another Slot' : 'Book Sachivalayam Slot'}
          </button>
        </div>
      </div>
    </div>
  );
}
