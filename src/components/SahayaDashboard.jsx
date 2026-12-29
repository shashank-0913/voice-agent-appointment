import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  AudioWaveform,
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  Gift,
  HeartHandshake,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  Sparkles,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { ScamAlertBanner } from './ScamAlertBanner';
import { SahayaDocumentsModal } from './SahayaDocumentsModal';
import { TalkToOfficerModal } from './TalkToOfficerModal';
import { SAHAYA_SCHEMES, SAHAYA_TEXT, formatINR } from '../lib/sahayaCopy';

const FONT_SCALES = [
  { id: 'normal', label: 'A', className: 'text-[100%]' },
  { id: 'large', label: 'A+', className: 'text-[108%]' },
  { id: 'xl', label: 'A++', className: 'text-[116%]' },
];

function SchemeIllustration({ kind }) {
  if (kind === 'pension') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 text-amber-700 border border-amber-200/70">
        <Users className="h-6 w-6" strokeWidth={1.8} />
      </div>
    );
  }
  if (kind === 'women') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-pink-100 text-rose-700 border border-rose-200/70">
        <HeartHandshake className="h-6 w-6" strokeWidth={1.8} />
      </div>
    );
  }
  if (kind === 'disability') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-blue-100 text-sky-700 border border-sky-200/70">
        <Accessibility className="h-6 w-6" strokeWidth={1.8} />
      </div>
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700 border border-emerald-200/70">
      <BookOpen className="h-6 w-6" strokeWidth={1.8} />
    </div>
  );
}

/* Subtle stylized Andhra Pradesh map silhouette SVG */
function AndhraMapSilhouette() {
  return (
    <svg
      viewBox="0 0 260 220"
      aria-hidden="true"
      className="pointer-events-none select-none h-full w-auto opacity-[0.14] text-[#0B3B8C]"
      fill="currentColor"
    >
      <path d="M196 16c10 4 24 8 34 15-7 13-18 26-28 38-8 10-16 20-21 31-6 13-10 26-18 37-8 11-22 18-32 29-9 10-14 23-24 31-11 9-28 11-41 6-8-3-12-13-18-20-6-7-17-9-21-18-4-9 3-20 1-30-2-9-11-16-11-25 0-9 10-15 17-21 10-8 19-16 32-19 13-3 28 3 40-3 10-5 15-17 24-24 10-8 23-12 34-18 11-6 21-17 32-13z" />
      <circle cx="195" cy="34" r="4" opacity="0.6" />
      <circle cx="152" cy="88" r="3.5" opacity="0.6" />
      <circle cx="118" cy="128" r="3.5" opacity="0.6" />
      <circle cx="88" cy="172" r="3.5" opacity="0.6" />
    </svg>
  );
}

/* Dignified neoclassical Secretariat / Sachivalayam silhouette SVG */
function SecretariatSilhouette() {
  return (
    <svg
      viewBox="0 0 520 260"
      aria-hidden="true"
      className="pointer-events-none select-none h-full w-auto opacity-[0.22]"
      fill="none"
    >
      {/* Soft clouds */}
      <ellipse cx="140" cy="58" rx="70" ry="18" fill="#FFFFFF" opacity="0.7" />
      <ellipse cx="380" cy="48" rx="85" ry="20" fill="#FFFFFF" opacity="0.6" />
      {/* Dome */}
      <path d="M210 112 C210 68, 310 68, 310 112 Z" fill="#1E40AF" opacity="0.45" />
      <rect x="256" y="42" width="8" height="24" rx="2" fill="#0B3B8C" opacity="0.55" />
      <circle cx="260" cy="40" r="5" fill="#0B3B8C" opacity="0.6" />
      {/* Pediment */}
      <polygon points="168,126 260,88 352,126" fill="#0B3B8C" opacity="0.5" />
      {/* Main building wings */}
      <rect x="52" y="138" width="416" height="96" rx="3" fill="#1E3A8A" opacity="0.32" />
      <rect x="160" y="126" width="200" height="108" fill="#0B3B8C" opacity="0.4" />
      {/* Pillars */}
      {[178, 206, 234, 262, 290, 318, 342].map((x) => (
        <rect key={x} x={x} y="134" width="9" height="96" rx="1.5" fill="#FFFFFF" opacity="0.55" />
      ))}
      {/* Side wing windows */}
      {[74, 102, 130, 376, 404, 432].map((x) => (
        <g key={x}>
          <rect x={x} y="156" width="16" height="24" rx="8" fill="#FFFFFF" opacity="0.45" />
          <rect x={x} y="192" width="16" height="24" rx="2" fill="#FFFFFF" opacity="0.4" />
        </g>
      ))}
      {/* Steps / base */}
      <rect x="34" y="232" width="452" height="10" rx="2" fill="#0B3B8C" opacity="0.35" />
      <rect x="20" y="242" width="480" height="14" rx="2" fill="#1E40AF" opacity="0.2" />
    </svg>
  );
}

export function SahayaDashboard({
  session,
  dashboardState,
  orbState,
  orbSubtitle,
  isCallActive,
  isConnecting,
  isMuted,
  isSimulating,
  acknowledgedAlertIds,
  onAcknowledgeAlert,
  onToggleVoice,
  onOpenAssistant,
  onBookOfficeSlot,
  onSendSummary,
  onLogout,
}) {
  // Default language is Telugu as requested
  const [language, setLanguage] = useState('te');
  const [fontScaleIdx, setFontScaleIdx] = useState(0);
  const [activeStep, setActiveStep] = useState(1);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [officerModalOpen, setOfficerModalOpen] = useState(false);
  const [sendingSummary, setSendingSummary] = useState(false);
  const [summaryToast, setSummaryToast] = useState(null);

  const t = SAHAYA_TEXT[language] || SAHAYA_TEXT.te;
  const fontScale = FONT_SCALES[fontScaleIdx];

  // Track which schemes already have booked slots in office_appointments
  const appliedSchemeCodes = useMemo(() => {
    const codes = new Set();
    for (const appt of dashboardState.office_appointments || []) {
      const svc = String(appt.service_type || '').toLowerCase();
      if (svc.includes('pension') || svc.includes('ntr')) codes.add('NTR_BHAROSA');
      if (svc.includes('cheyutha')) codes.add('YSR_CHEYUTHA');
      if (svc.includes('sadarem') || svc.includes('disab')) codes.add('SADAREM');
      if (svc.includes('amma') || svc.includes('thalliki') || svc.includes('edu')) {
        codes.add('THALLIKI_VANDANAM');
      }
    }
    return codes;
  }, [dashboardState.office_appointments]);

  // Dynamic sum of unapplied eligible schemes
  const missingAnnualTotal = useMemo(() => {
    return SAHAYA_SCHEMES.reduce((sum, scheme) => {
      if (appliedSchemeCodes.has(scheme.code)) return sum;
      return sum + scheme.annualAmount;
    }, 0);
  }, [appliedSchemeCodes]);

  // Derive active progress step (1 -> 4)
  const currentStep = useMemo(() => {
    if (appliedSchemeCodes.size > 0 || (dashboardState.office_appointments || []).length > 0) {
      return 4;
    }
    if (selectedScheme) return 3;
    if ((dashboardState.eligibility_checks || []).length > 0) return 2;
    return activeStep;
  }, [appliedSchemeCodes, dashboardState.office_appointments, selectedScheme, dashboardState.eligibility_checks, activeStep]);

  const micLabel = isCallActive
    ? orbState === 'speaking'
      ? t.speakingPill
      : t.listeningPill
    : isConnecting
    ? 'Connecting…'
    : t.speakPill;

  const livePromptText =
    isCallActive || isSimulating
      ? orbSubtitle || t.promptDefault
      : t.promptDefault;

  const handleOpenDocs = (scheme) => {
    setSelectedScheme(scheme);
    setActiveStep(3);
  };

  const handleBookFromModal = async (scheme) => {
    setActiveStep(4);
    const title = scheme.title?.en || scheme.code;
    await onBookOfficeSlot({
      citizen_name: session?.full_name || 'Citizen',
      phone: session?.phone || '9390836669',
      office_type: scheme.code === 'SADAREM' ? 'MeeSeva' : 'Grama/Ward Sachivalayam',
      service_type: title,
      slot_time: '10:30 AM',
    });
    setSummaryToast({
      ok: true,
      text: `Slot booked for ${title}! Check AI Assistant drawer for your SHY token.`,
    });
    setTimeout(() => setSummaryToast(null), 4500);
  };

  const handleSendSummary = async () => {
    setSendingSummary(true);
    const unapplied = SAHAYA_SCHEMES.filter((s) => !appliedSchemeCodes.has(s.code));
    const res = await onSendSummary({
      phone: session?.phone || '',
      language,
      missingTotal: missingAnnualTotal,
      schemes: unapplied.map((s) => ({
        title: s.title.en,
        amountLabel: s.amountLabel.en,
      })),
    });
    setSendingSummary(false);
    setSummaryToast({
      ok: Boolean(res?.ok),
      text:
        res?.message ||
        'Summary prepared! (Configure WhatsApp credentials for live SMS/WhatsApp delivery.)',
    });
    setTimeout(() => setSummaryToast(null), 4500);
  };

  const stepIcons = [User, Gift, FileText, Check];

  return (
    <div className={`min-h-screen bg-white text-[#0F172A] flex flex-col ${fontScale.className}`}>
      {/* Prominent Red Scam Alert Banner whenever scam_alerts has records */}
      <ScamAlertBanner
        alerts={dashboardState.scam_alerts || []}
        acknowledgedIds={acknowledgedAlertIds}
        onAcknowledge={onAcknowledgeAlert}
      />

      {/* 1. TOP HEADER BAR */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1220px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Sahaya Logo + Divider + Govt of Andhra Pradesh */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3B8C] to-[#1D4ED8] text-white shadow-sm">
                <Mic className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </div>
              <div className="leading-tight">
                <div className="text-[17px] font-extrabold tracking-tight text-[#0B3B8C]">
                  Sahaya
                </div>
                <div className="text-[10px] font-medium text-[#64748B] tracking-wide">
                  {t.tagline}
                </div>
              </div>
            </div>

            <span className="hidden md:block h-7 w-px bg-[#CBD5E1] mx-1" />

            <div className="hidden md:flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-[10px] font-bold text-amber-800">
                AP
              </div>
              <span className="text-xs font-semibold text-[#334155] truncate">
                {t.govLabel}
              </span>
            </div>
          </div>

          {/* Right: Language Toggle (తెలుగు default active) + A± + Switch Portal */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language toggle"
              className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-[#F1F5F9] p-0.5"
            >
              {[
                { id: 'te', label: 'తెలుగు' },
                { id: 'en', label: 'English' },
                { id: 'te-en', label: 'Tenglish' },
              ].map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={`rounded-full px-2.5 sm:px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#1D4ED8] text-white shadow-sm'
                        : 'text-[#334155] hover:text-[#0B3B8C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setFontScaleIdx((i) => (i + 1) % FONT_SCALES.length)}
              title="Toggle font size for accessibility"
              aria-label="Toggle font size"
              className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-full border border-[#CBD5E1] bg-white px-2 text-xs font-bold text-[#0B3B8C] hover:bg-[#EFF6FF] transition"
            >
              A±
            </button>

            <button
              type="button"
              onClick={onLogout}
              title={t.switchPortal}
              aria-label={t.switchPortal}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#475569] hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION WITH CENTERED VOICE MIC */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#DCEBFF] via-[#EFF6FF] to-white border-b border-[#E2E8F0]/70">
        {/* Decorative Faded AP Map Silhouette (Left) */}
        <div className="absolute -left-6 top-2 bottom-2 hidden sm:block">
          <AndhraMapSilhouette />
        </div>

        {/* Decorative Secretariat / Sachivalayam Building (Right) */}
        <div className="absolute right-0 bottom-0 h-[88%] hidden md:flex items-end">
          <SecretariatSilhouette />
        </div>

        <div className="relative mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8 pt-10 pb-9">
          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6">
            {/* Left Headline */}
            <div className="text-center md:text-left">
              <p className="text-sm sm:text-base font-medium text-[#334155]">
                {t.welcomeTo}
              </p>
              <h1 className="mt-0.5 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0B3B8C]">
                Sahaya
              </h1>
              <p className="mt-2 text-sm sm:text-base font-medium text-[#475569]">
                {t.heroSubtitle}
              </p>
              {session?.contact_masked && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  {session.contact_masked}
                </p>
              )}
            </div>

            {/* Centerpiece Royal-Blue Voice Microphone Button */}
            <div className="flex flex-col items-center justify-center">
              <button
                type="button"
                onClick={onToggleVoice}
                aria-label={isCallActive ? 'Stop voice call' : 'Start voice call'}
                className="group relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full focus:outline-none"
              >
                {/* Soft glowing concentric rings */}
                <span
                  className={`absolute inset-0 rounded-full bg-[#1D4ED8]/15 transition-transform duration-500 ${
                    isCallActive ? 'scale-125 animate-ping opacity-40' : 'scale-110 group-hover:scale-125'
                  }`}
                />
                <span
                  className={`absolute inset-2 rounded-full bg-[#1D4ED8]/20 transition-transform duration-500 ${
                    isCallActive ? 'scale-110 animate-pulse' : 'scale-105'
                  }`}
                />
                <span
                  className={`relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full shadow-[0_14px_34px_-8px_rgba(29,78,216,0.55)] transition-transform group-active:scale-95 ${
                    isCallActive
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                      : 'bg-gradient-to-br from-[#2563EB] to-[#0B3B8C]'
                  }`}
                >
                  {isCallActive && isMuted ? (
                    <MicOff className="h-10 w-10 text-white" strokeWidth={2} />
                  ) : (
                    <Mic className="h-10 w-10 text-white" strokeWidth={2} />
                  )}
                </span>
              </button>

              <span className="-mt-3 relative z-10 inline-flex items-center rounded-full border border-[#BFDBFE] bg-white px-4 py-1 text-xs font-bold text-[#0B3B8C] shadow-sm">
                {micLabel}
              </span>
            </div>

            {/* Right balance spacer (keeps mic dead-center over Secretariat) */}
            <div className="hidden md:flex justify-end items-end self-end">
              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] shadow-sm hover:bg-white transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Live Transcript &amp; Demo
              </button>
            </div>
          </div>

          {/* Centered Rounded White Voice Prompt Pill */}
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={onToggleVoice}
              className="inline-flex max-w-2xl items-center gap-3 rounded-full border border-[#BFDBFE] bg-white px-5 py-3 shadow-[0_6px_22px_-8px_rgba(11,59,140,0.18)] hover:border-[#1D4ED8]/60 transition"
            >
              <AudioWaveform
                className={`h-5 w-5 shrink-0 ${
                  isCallActive ? 'text-emerald-600 animate-pulse' : 'text-[#1D4ED8]'
                }`}
              />
              <span className="text-sm sm:text-[15px] font-medium text-[#1E293B] text-left">
                {livePromptText}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Toast notification for SMS summary / Slot bookings */}
        {summaryToast && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${
              summaryToast.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {summaryToast.text}
          </div>
        )}

        {/* 3. 4-STEP PROGRESS TRACKER */}
        <section aria-label="Application progress" className="mx-auto max-w-4xl px-2">
          <div className="relative flex items-start justify-between">
            {/* Connecting track behind circles */}
            <div className="absolute left-8 right-8 top-5 h-0.5 bg-[#E2E8F0]">
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-500"
                style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
              />
            </div>

            {t.steps.map((label, idx) => {
              const stepNum = idx + 1;
              const Icon = stepIcons[idx];
              const isCompleted = stepNum < currentStep;
              const isCurrent = stepNum === currentStep;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveStep(stepNum)}
                  className="relative z-10 flex flex-col items-center gap-2 text-center w-1/4"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                      isCurrent
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-[0_0_0_4px_rgba(29,78,216,0.14)]'
                        : isCompleted
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#CBD5E1] bg-white text-[#94A3B8]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold leading-tight ${
                      isCurrent || isCompleted ? 'text-[#0B3B8C]' : 'text-[#64748B]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. "YOUR ELIGIBLE SCHEMES" 4-CARD GRID */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[#0F172A]">
              <Sparkles className="h-5 w-5 text-[#1D4ED8]" />
              <span>{t.eligibleHeading}</span>
            </h2>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-800">
              Simulated / Prototype Estimates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SAHAYA_SCHEMES.map((scheme) => {
              const title = scheme.title[language] || scheme.title.en;
              const amount = scheme.amountLabel[language] || scheme.amountLabel.en;
              const isApplied = appliedSchemeCodes.has(scheme.code);

              return (
                <div
                  key={scheme.id}
                  className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:border-[#93C5FD] transition"
                >
                  <div className="flex items-start gap-3">
                    <SchemeIllustration kind={scheme.iconKind} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-bold text-[#0F172A] leading-snug">
                        {title}
                      </h3>
                      <p className="mt-1 text-base font-extrabold text-[#0B3B8C]">
                        {amount}
                      </p>
                      <span
                        className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isApplied
                            ? 'border-sky-200 bg-sky-50 text-sky-700'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                        {isApplied ? t.appliedBadge : t.eligibleBadge}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenDocs(scheme)}
                    className="mt-5 flex h-10 w-full items-center justify-center rounded-xl bg-[#0B3B8C] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
                  >
                    {t.docsButton}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. BENEFIT HIGHLIGHT BANNER & BOTTOM ACTION BAR */}
        <section className="space-y-6 pb-8">
          {/* Full-width Soft Mint-Green Benefit Banner */}
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-5 py-4 text-center shadow-sm">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <p className="text-base sm:text-lg font-bold text-emerald-900">
              {missingAnnualTotal > 0 ? (
                <>
                  {t.missingPrefix}{' '}
                  <span className="text-emerald-700 underline decoration-emerald-400 underline-offset-4">
                    {formatINR(missingAnnualTotal)}
                  </span>{' '}
                  {t.missingSuffix}
                </>
              ) : (
                t.allAppliedMsg
              )}
            </p>
          </div>

          {/* Bottom Centered Button Pair */}
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setOfficerModalOpen(true)}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1D4ED8] px-7 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] transition"
            >
              <Phone className="h-4 w-4" />
              <span>{t.talkToOfficer}</span>
            </button>

            <button
              type="button"
              onClick={handleSendSummary}
              disabled={sendingSummary}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[#1D4ED8]/40 bg-white px-7 text-sm font-semibold text-[#0B3B8C] hover:bg-[#EFF6FF] transition disabled:opacity-50"
            >
              <MessageSquare className="h-4 w-4 text-[#1D4ED8]" />
              <span>{sendingSummary ? t.sendingSummary : t.sendSummary}</span>
            </button>
          </div>
        </section>
      </main>

      {/* Documents Needed Modal */}
      <SahayaDocumentsModal
        scheme={selectedScheme}
        language={language}
        isApplied={selectedScheme ? appliedSchemeCodes.has(selectedScheme.code) : false}
        onClose={() => setSelectedScheme(null)}
        onBookSlot={handleBookFromModal}
      />

      {/* Talk to an Officer / Quick Slot Modal */}
      <TalkToOfficerModal
        open={officerModalOpen}
        defaultPhone={session?.phone || ''}
        onClose={() => setOfficerModalOpen(false)}
        onSubmitBooking={async (payload) => {
          setActiveStep(4);
          await onBookOfficeSlot(payload);
          setSummaryToast({
            ok: true,
            text: `Prototype slot booked at ${payload.office_type} (${payload.slot_time})! Check Live Transcript for your SHY token.`,
          });
          setTimeout(() => setSummaryToast(null), 4500);
        }}
        onStartVoice={onToggleVoice}
      />
    </div>
  );
}
