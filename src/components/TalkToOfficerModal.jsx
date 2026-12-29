import React, { useState } from 'react';
import { CalendarCheck, Phone, X } from 'lucide-react';

const OFFICE_OPTIONS = [
  'Grama/Ward Sachivalayam',
  'MeeSeva',
  'MRO',
];

const SLOT_OPTIONS = [
  '10:00 AM',
  '10:30 AM',
  '11:30 AM',
  '02:00 PM',
  '03:30 PM',
  '04:30 PM',
];

export function TalkToOfficerModal({
  open,
  defaultPhone = '',
  defaultService = 'Welfare Scheme Consultation',
  onClose,
  onSubmitBooking,
  onStartVoice,
}) {
  const [name, setName] = useState('Citizen');
  const [phone, setPhone] = useState(defaultPhone);
  const [officeType, setOfficeType] = useState(OFFICE_OPTIONS[0]);
  const [slotTime, setSlotTime] = useState(SLOT_OPTIONS[1]);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleBook = async (e) => {
    e.preventDefault();
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) return;
    setSubmitting(true);
    await onSubmitBooking({
      citizen_name: name.trim() || 'Citizen',
      phone: cleanPhone,
      office_type: officeType,
      service_type: defaultService,
      slot_time: slotTime,
    });
    setSubmitting(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFF] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1D4ED8] text-white">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0B3B8C]">Talk to an Officer</h2>
              <p className="text-[11px] text-[#64748B]">
                Book a Sachivalayam / MeeSeva slot or start voice help
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleBook} className="p-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#334155]">
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#334155]">
              Mobile Number (+91)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9390836669"
              className="h-10 w-full rounded-lg border border-[#CBD5E1] px-3 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#334155]">
                Office Type
              </label>
              <select
                value={officeType}
                onChange={(e) => setOfficeType(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs focus:border-[#1D4ED8] focus:outline-none"
              >
                {OFFICE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#334155]">
                Preferred Slot
              </label>
              <select
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs focus:border-[#1D4ED8] focus:outline-none"
              >
                {SLOT_OPTIONS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || phone.replace(/\D/g, '').length < 10}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#1D4ED8] text-xs font-semibold text-white hover:bg-[#1E40AF] transition disabled:opacity-50"
          >
            <CalendarCheck className="h-4 w-4" />
            {submitting ? 'Booking Slot…' : 'Book Prototype Slot (SHY Token)'}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartVoice();
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#1D4ED8]/30 bg-[#EFF6FF] text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] transition"
          >
            <Phone className="h-3.5 w-3.5" />
            Or Talk Now via Voice AI
          </button>
        </form>
      </div>
    </div>
  );
}
