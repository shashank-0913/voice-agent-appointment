import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

const FORM_FIELDS = [
  { key: 'scheme_name', label: 'Scheme / Service', placeholder: 'e.g., Pension Scheme' },
  { key: 'full_name', label: 'Full Name', placeholder: 'Spoken by citizen' },
  { key: 'age', label: 'Age', placeholder: 'e.g., 64', half: true },
  { key: 'gender', label: 'Gender', placeholder: 'Female / Male / Other', half: true },
  { key: 'phone', label: '10-digit Mobile Number', placeholder: 'e.g., 7075076843' },
  { key: 'village_or_ward', label: 'Village / Ward', placeholder: 'e.g., Ward #42', half: true },
  { key: 'district', label: 'District', placeholder: 'e.g., Visakhapatnam', half: true },
  { key: 'annual_income', label: 'Approx. Annual Family Income', placeholder: 'e.g., Under ₹1,20,000' },
  { key: 'ration_card_type', label: 'Ration / Rice Card Type', placeholder: 'White (BPL) / Pink / None', half: true },
  { key: 'bank_account_last4', label: 'Linked Bank (Last 4 only)', placeholder: 'Yes / Last 4 digits', half: true },
];

export function LiveApplicationFormDrawer({
  open,
  formData,
  highlightedFields = [],
  onChangeField,
  onConfirmAndBook,
  onClose,
}) {
  const [centerName, setCenterName] = useState('Nearest Ward Sachivalayam');
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState('10:30 AM');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const filledCount = FORM_FIELDS.filter(
    (f) => String(formData[f.key] || '').trim().length > 0
  ).length;
  const pct = Math.round((filledCount / FORM_FIELDS.length) * 100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await onConfirmAndBook({
      phone: formData.phone,
      citizen_name: formData.full_name || 'Citizen',
      scheme_name: formData.scheme_name || 'Welfare Service',
      center_name: centerName,
      slot_date: slotDate,
      slot_time: slotTime,
    });
    setSubmitting(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Live Scheme Application Form"
      className="fixed bottom-4 left-4 z-40 flex h-[620px] max-h-[calc(100vh-5.25rem)] w-[calc(100vw-2rem)] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-[#BFDBFE] bg-white shadow-[0_20px_50px_-15px_rgba(11,59,140,0.25)] animate-fade-in"
    >
      {/* Header */}
      <div className="shrink-0 border-b border-[#E2E8F0] bg-gradient-to-r from-[#EFF6FF] to-white px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0E4194] text-white">
              <ClipboardList className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#0B3B8C] truncate">
                  Live Application Form
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[9.5px] font-semibold text-amber-800 shrink-0">
                  <Sparkles className="h-2.5 w-2.5" />
                  Voice Fill
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                {filledCount} of {FORM_FIELDS.length} fields filled ({pct}%)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className="h-full rounded-full bg-[#1D4ED8] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Scrollable Form Fields */}
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto thin-scroll p-4">
          <div className="grid grid-cols-2 gap-3">
            {FORM_FIELDS.map((field) => {
              const value = formData[field.key] ?? '';
              const isHighlighted = highlightedFields.includes(field.key);
              const isFilled = String(value).trim().length > 0;

              return (
                <div key={field.key} className={field.half ? 'col-span-1' : 'col-span-2'}>
                  <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                    <span>{field.label}</span>
                    {isFilled && (
                      <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                    )}
                  </label>
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => onChangeField(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className={`h-9 w-full rounded-lg border px-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:outline-none ${
                      isHighlighted
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#3B82F6]/30'
                        : isFilled
                        ? 'border-emerald-200 bg-emerald-50/30 focus:border-[#1D4ED8]'
                        : 'border-[#CBD5E1] bg-white focus:border-[#1D4ED8]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Slot Details */}
          <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Sachivalayam / MeeSeva Slot
            </p>
            <input
              type="text"
              value={centerName}
              onChange={(e) => setCenterName(e.target.value)}
              placeholder="Nearest Ward Sachivalayam"
              className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              <select
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                {['10:00 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'].map(
                  (slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10.5px] leading-snug text-amber-800">
            <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Never share full bank account numbers, PINs, OTPs, or CVVs. Prototype form only.
            </span>
          </p>
        </div>

        <div className="shrink-0 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <button
            type="submit"
            disabled={submitting || !String(formData.phone || '').trim()}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#0E4194] text-xs font-semibold text-white hover:bg-[#1D4ED8] transition disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting
              ? 'Booking & Sending WhatsApp…'
              : 'Confirm & Send WhatsApp Slot Token'}
          </button>
        </div>
      </form>
    </div>
  );
}
