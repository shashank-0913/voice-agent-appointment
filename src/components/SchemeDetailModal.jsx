import React from 'react';
import { CalendarPlus, CheckCircle2, FileText, X } from 'lucide-react';

export function SchemeDetailModal({ scheme, onClose, onBookSlot }) {
  if (!scheme) return null;

  const docs = scheme.missing_docs?.length
    ? scheme.missing_docs
    : scheme.required_docs || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scheme-detail-title"
        className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E3A5F]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="scheme-detail-title"
                  className="text-base font-semibold text-[#111827]"
                >
                  {scheme.name || scheme.scheme_name}
                </h2>
                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  {scheme.eligible === false ? 'Manual Screening' : 'Eligible'}
                </span>
              </div>
              {scheme.department && (
                <p className="mt-0.5 text-xs text-[#6B7280]">{scheme.department}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-sm leading-relaxed text-[#374151]">
            {scheme.matched_reason || scheme.description}
          </p>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-2.5">
              Required Document Checklist
            </h3>
            <ul className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              {docs.map((doc, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1F2937]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <strong>Simulated / Prototype:</strong> No unverified rupee amounts are quoted.
            Confirm official benefit norms at Grama/Ward Sachivalayam or MeeSeva.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onBookSlot(scheme);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162C48] transition"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Book Sachivalayam Slot
          </button>
        </div>
      </div>
    </div>
  );
}
