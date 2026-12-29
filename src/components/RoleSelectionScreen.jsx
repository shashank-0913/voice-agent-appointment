import React from 'react';
import { ArrowRight, Shield, ShieldCheck, UserRound } from 'lucide-react';

export function RoleSelectionScreen({ onSelectCitizen, onSelectOfficer }) {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[820px]">
        {/* Brand Header */}
        <div className="mb-9 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#334155] text-white shadow-sm ring-4 ring-[#EFF6FF]">
            <Shield className="h-7 w-7" strokeWidth={2} />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E3A5F]">
              Sahayak AI
            </h1>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
              Simulated / Prototype
            </span>
          </div>
          <p className="mt-2 max-w-md text-sm text-[#6B7280]">
            Telugu / Tenglish voice-first welfare access &amp; slot-booking platform. Choose your portal to continue.
          </p>
        </div>

        {/* Two Side-by-Side Portal Entry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Citizen Portal Card */}
          <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-[0_4px_20px_-6px_rgba(17,24,39,0.06)] hover:border-[#1E3A5F]/40 transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A5F]">
              <UserRound className="h-6 w-6" strokeWidth={1.9} />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-[#111827]">
              Citizen Portal
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#6B7280]">
              Book Sachivalayam slots, check scheme eligibility, and track appointments.
            </p>
            <p className="mt-4 text-[11px] font-medium text-[#9CA3AF]">
              Mobile (WhatsApp OTP) or Email Login
            </p>
            <button
              type="button"
              onClick={onSelectCitizen}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-semibold text-white hover:bg-[#162C48] transition"
            >
              <span>Enter as Citizen</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Government Officer Portal Card */}
          <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-[0_4px_20px_-6px_rgba(17,24,39,0.06)] hover:border-[#1E3A5F]/40 transition">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0FDF4] text-emerald-700">
                <ShieldCheck className="h-6 w-6" strokeWidth={1.9} />
              </div>
              <span className="inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1E3A5F]">
                Officer Portal
              </span>
            </div>
            <h2 className="mt-5 text-lg font-semibold text-[#111827]">
              Government Officer Portal
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#6B7280]">
              Manage citizen appointments, verify slot tokens, and review pending applications.
            </p>
            <p className="mt-4 text-[11px] font-medium text-[#9CA3AF]">
              Officer Aadhaar (masked/SHA-256) + Registered Mobile OTP
            </p>
            <button
              type="button"
              onClick={onSelectOfficer}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#1E3A5F] bg-white px-4 text-sm font-semibold text-[#1E3A5F] hover:bg-[#EFF6FF] transition"
            >
              <span>Enter as Officer</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
