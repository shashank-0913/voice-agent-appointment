import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  RotateCw,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {
  DOC_TYPES,
  formatDocInput,
  maskDocNumber,
  maskMobileNumber,
  validateDocNumber,
  validateIndianMobile,
} from '../lib/identity';
import { sendCitizenOtp, verifyCitizenOtp } from '../lib/api';

export function LoginGate({ onVerified }) {
  const [step, setStep] = useState(1);
  const [docType, setDocType] = useState('AADHAAR');
  // Raw value is kept only in ephemeral Step 1 input state and cleared immediately on Step 2
  const [docNumber, setDocNumber] = useState('');
  const [docMasked, setDocMasked] = useState('');
  const [mobile, setMobile] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');

  // Step 2: 6-digit OTP boxes + 30s resend countdown
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpDeliveryInfo, setOtpDeliveryInfo] = useState(null);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (step !== 2 || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (step === 2) {
      setTimeout(() => inputRefs.current[0]?.focus(), 60);
    }
  }, [step]);

  const activeDocMeta = DOC_TYPES.find((d) => d.id === docType) || DOC_TYPES[0];

  const handleDocTypeChange = (nextType) => {
    setDocType(nextType);
    setDocNumber('');
    setError('');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const docError = validateDocNumber(docType, docNumber);
    if (docError) {
      setError(docError);
      return;
    }
    const mobileError = validateIndianMobile(mobile);
    if (mobileError) {
      setError(mobileError);
      return;
    }
    if (!consent) {
      setError('Please confirm consent for simulated identity verification.');
      return;
    }

    // Mask immediately before sending to backend (never send raw ID)
    const masked = maskDocNumber(docType, docNumber);
    setSending(true);
    setError('');
    const res = await sendCitizenOtp({
      phone: mobile,
      doc_type: docType,
      doc_masked: masked,
    });
    setSending(false);

    if (!res.ok) {
      setError(res.error || 'Unable to send OTP to WhatsApp.');
      return;
    }

    setDocMasked(masked);
    setDocNumber(''); // Wipe raw document number from state immediately
    setOtpDeliveryInfo(res);
    setOtpDigits(['', '', '', '', '', '']);
    setSecondsLeft(30);
    setError('');
    setStep(2);
  };

  const handleChangeDetails = () => {
    setStep(1);
    setError('');
    setOtpDigits(['', '', '', '', '', '']);
  };

  const handleOtpChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Handle pasting multiple digits
    if (cleaned.length > 1) {
      const slice = cleaned.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i += 1) {
          next[i] = slice[i] || '';
        }
        return next;
      });
      const focusIdx = Math.min(slice.length, 5);
      inputRefs.current[focusIdx]?.focus();
      setError('');
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    setError('');
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || sending) return;
    setSending(true);
    setError('');
    const res = await sendCitizenOtp({
      phone: mobile,
      doc_type: docType,
      doc_masked: docMasked,
    });
    setSending(false);

    if (!res.ok) {
      setError(res.error || 'Unable to resend OTP.');
      return;
    }

    setOtpDeliveryInfo(res);
    setOtpDigits(['', '', '', '', '', '']);
    setSecondsLeft(30);
    inputRefs.current[0]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('').trim();
    if (otp.length !== 6) {
      setError('Please enter all 6 digits of your OTP.');
      return;
    }

    setVerifying(true);
    setError('');
    const res = await verifyCitizenOtp({
      doc_type: docType,
      doc_masked: docMasked,
      phone: mobile,
      otp,
      full_name: 'Citizen',
    });
    setVerifying(false);

    if (!res.ok || !res.verified) {
      setError(res.error || 'Invalid or expired OTP');
      return;
    }

    onVerified(res.session);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        {/* Brand lockup above card */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#334155] text-white shadow-sm ring-4 ring-[#EFF6FF]">
            <Shield className="h-6 w-6" strokeWidth={2} />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#1E3A5F]">
              Sahayak AI
            </h1>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
              Prototype
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">
            Citizen Welfare Access & Sachivalayam Slot Portal
          </p>
        </div>

        {/* Centered Login Card */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-7 shadow-[0_4px_20px_-6px_rgba(17,24,39,0.06)]">
          {/* Step Progress */}
          <div className="mb-5 flex items-center justify-between text-[11px] font-medium">
            <span
              className={`inline-flex items-center gap-1.5 ${
                step === 1 ? 'text-[#1E3A5F]' : 'text-emerald-700'
              }`}
            >
              {step === 2 ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1E3A5F] text-[10px] text-white">
                  1
                </span>
              )}
              Government ID & Mobile
            </span>
            <span className="h-px flex-1 mx-3 bg-[#E5E7EB]" />
            <span
              className={`inline-flex items-center gap-1.5 ${
                step === 2 ? 'text-[#1E3A5F]' : 'text-[#9CA3AF]'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                  step === 2
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-[#F3F4F6] text-[#9CA3AF]'
                }`}
              >
                2
              </span>
              OTP Verify
            </span>
          </div>

          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#111827]">
                  Citizen Verification
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Enter an authorized Government ID and mobile number to receive a verification OTP.
                </p>
              </div>

              {/* Document Type Selector (Segmented Pills) */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#374151]">
                  Authorized Document Type
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F3F4F6] p-1">
                  {DOC_TYPES.map((type) => {
                    const selected = docType === type.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => handleDocTypeChange(type.id)}
                        className={`rounded-lg py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'bg-white text-[#1E3A5F] shadow-sm'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Number Input */}
              <div>
                <label
                  htmlFor="gov-doc-number"
                  className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#374151]"
                >
                  <span>{activeDocMeta.label} Number</span>
                  {docNumber && (
                    <span className="font-mono text-[10.5px] text-[#6B7280]">
                      Saved as: {maskDocNumber(docType, docNumber)}
                    </span>
                  )}
                </label>
                <input
                  id="gov-doc-number"
                  type="text"
                  autoComplete="off"
                  value={docNumber}
                  onChange={(e) => {
                    setDocNumber(formatDocInput(docType, e.target.value));
                    setError('');
                  }}
                  placeholder={activeDocMeta.placeholder}
                  maxLength={activeDocMeta.maxLength}
                  className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 font-mono text-sm tracking-wide text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1E3A5F]/50 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/10"
                />
              </div>

              {/* Mobile Number Input (+91 prefix) */}
              <div>
                <label
                  htmlFor="mobile-number"
                  className="mb-1.5 block text-xs font-medium text-[#374151]"
                >
                  Mobile Number
                </label>
                <div className="flex h-11 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white focus-within:border-[#1E3A5F]/50 focus-within:ring-2 focus-within:ring-[#1E3A5F]/10">
                  <span className="inline-flex items-center border-r border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm font-medium text-[#374151]">
                    +91
                  </span>
                  <input
                    id="mobile-number"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setError('');
                    }}
                    placeholder="9390836669"
                    maxLength={10}
                    className="h-full w-full bg-transparent px-3.5 font-mono text-sm tracking-wide text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Consent Checkbox */}
              <label className="flex items-start gap-2.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setError('');
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#1E3A5F] accent-[#1E3A5F]"
                />
                <span className="text-xs leading-relaxed text-[#4B5563]">
                  I consent to simulated identity verification for this prototype demo.
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] text-sm font-semibold text-white hover:bg-[#162C48] transition disabled:opacity-50"
              >
                <span>{sending ? 'Sending OTP…' : 'Send OTP'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] leading-snug text-amber-800">
                <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  A real 6-digit OTP is sent via WhatsApp Cloud API (and logged in the server
                  console for local demoing).
                </span>
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#111827]">
                  Enter Verification OTP
                </h2>
                <p className="mt-0.5 text-xs text-emerald-700 font-medium">
                  6-digit OTP sent to your WhatsApp ({maskMobileNumber(mobile)})
                </p>
                {otpDeliveryInfo && !otpDeliveryInfo.whatsapp_sent && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    WhatsApp API not delivered — check the server console for the 6-digit OTP.
                  </p>
                )}
              </div>

              {/* Masked Document & Mobile Summary */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] font-mono">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {docType} • {docMasked}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11.5px] text-[#6B7280]">
                    {maskMobileNumber(mobile)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleChangeDetails}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline shrink-0"
                >
                  Change
                </button>
              </div>

              {/* 6-digit OTP Boxes */}
              <div>
                <span className="mb-2 block text-xs font-medium text-[#374151]">
                  6-Digit OTP
                </span>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      aria-label={`OTP digit ${index + 1}`}
                      className="h-12 w-full rounded-lg border border-[#E5E7EB] bg-white text-center font-mono text-lg font-semibold text-[#111827] focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15 transition"
                    />
                  ))}
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] text-sm font-semibold text-white hover:bg-[#162C48] transition disabled:opacity-50"
              >
                <span>{verifying ? 'Verifying…' : 'Verify & Enter Portal'}</span>
                <CheckCircle2 className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between text-xs text-[#6B7280] pt-1">
                <span>Expires in 5 minutes</span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={secondsLeft > 0 || sending}
                  className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] hover:underline disabled:text-[#9CA3AF] disabled:no-underline"
                >
                  <RotateCw className="h-3 w-3" />
                  {sending
                    ? 'Sending…'
                    : secondsLeft > 0
                    ? `Resend OTP (${secondsLeft}s)`
                    : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-[#9CA3AF]">
          Raw government ID numbers are never stored in browser storage or Supabase.
        </p>
      </div>
    </div>
  );
}
