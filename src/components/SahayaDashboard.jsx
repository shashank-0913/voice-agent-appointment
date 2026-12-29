import React, { useMemo, useState } from 'react';
import {
  BadgeIndianRupee,
  Check,
  CheckCircle2,
  CreditCard,
  FileBadge2,
  FileText,
  Flame,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  User,
  Users,
  Volume2,
  WalletCards,
} from 'lucide-react';
import { ScamAlertBanner } from './ScamAlertBanner';
import { SahayaDocumentsModal } from './SahayaDocumentsModal';
import { TalkToOfficerModal } from './TalkToOfficerModal';
import {
  CALL_OUTCOMES_I18N,
  SAHAYA_SCHEMES,
  SAHAYA_TEXT,
  SCHEME_CATEGORIES,
} from '../lib/sahayaCopy';
import { speakTelugu } from '../lib/speech';

const FONT_SCALES = [
  { id: 'normal', label: 'A±', className: 'text-[100%]' },
  { id: 'large', label: 'A+', className: 'text-[106%]' },
  { id: 'xl', label: 'A++', className: 'text-[112%]' },
];

/* Warm caring-hands + golden person brand mark matching the Sahaya reference */
function SahayaLogoMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0" aria-hidden="true">
      {/* Golden person */}
      <circle cx="24" cy="12" r="5" fill="#F59E0B" />
      <path
        d="M16 26c0-5 3.5-8 8-8s8 3 8 8v3H16v-3z"
        fill="#FBBF24"
      />
      {/* Soft light lavender caring hands */}
      <path
        d="M8 22c0 8 4 15 13 18l2-5c-6-2-9-6-10-12l-5-1z"
        fill="#C3B1E1"
      />
      <path
        d="M40 22c0 8-4 15-13 18l-2-5c6-2 9-6 10-12l5-1z"
        fill="#C3B1E1"
      />
      <path d="M12 31c3 5 7 8 12 9 5-1 9-4 12-9l-3 1c-2.5 3-5.5 4.5-9 5-3.5-.5-6.5-2-9-5l-3-1z" fill="#D4C4FB" />
    </svg>
  );
}

/* Official-style circular green & gold emblem badge */
function GovernmentEmblem() {
  return (
    <svg viewBox="0 0 44 44" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#ECFDF5" stroke="#15803D" strokeWidth="2" />
      <circle cx="22" cy="22" r="16" fill="none" stroke="#15803D" strokeWidth="1" strokeDasharray="2 2" />
      {/* Stylized Purna Ghatam vessel */}
      <ellipse cx="22" cy="25" rx="6" ry="7" fill="#D97706" opacity="0.9" />
      <rect x="19" y="15" width="6" height="4" rx="1" fill="#B45309" />
      <path d="M16 15c2-3 4-4 6-4s4 1 6 4" stroke="#15803D" strokeWidth="1.8" fill="none" />
      <circle cx="22" cy="11" r="2" fill="#15803D" />
    </svg>
  );
}

/* 3 playful amber spark rays */
function SparkRays({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M5 12L10 6" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M9 15L18 12" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M9 19L16 20" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/* Crisp blue vertical soundwave bars */
function SoundwaveIcon({ active = false }) {
  const heights = [6, 12, 18, 10, 16, 20, 12, 8];
  return (
    <svg viewBox="0 0 36 24" className="h-5 w-7 shrink-0" aria-hidden="true">
      {heights.map((h, i) => (
        <rect
          key={i}
          x={i * 4.4 + 1}
          y={(24 - h) / 2}
          width="2.6"
          height={h}
          rx="1.3"
          fill={active ? '#059669' : '#2563EB'}
          className={active ? 'animate-pulse' : ''}
          style={active ? { animationDelay: `${i * 0.09}s` } : undefined}
        />
      ))}
    </svg>
  );
}

/* Warm illustrated scheme avatars matching the reference screenshot */
function SchemeAvatar({ kind }) {
  if (kind === 'pension') {
    // Smiling senior citizen grandfather with glasses & purple kurta
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
        <path d="M12 60c0-13 9-20 20-20s20 7 20 20" fill="#7C3AED" />
        <path d="M26 40l6 9 6-9" fill="#FDE68A" />
        <circle cx="32" cy="25" r="13" fill="#FCD9BD" />
        <path d="M19 24c0-9 5-14 13-14s13 5 13 14c-3-4-8-6-13-6s-10 2-13 6z" fill="#CBD5E1" />
        <circle cx="27" cy="26" r="3.2" fill="none" stroke="#334155" strokeWidth="1.4" />
        <circle cx="37" cy="26" r="3.2" fill="none" stroke="#334155" strokeWidth="1.4" />
        <line x1="30.2" y1="26" x2="33.8" y2="26" stroke="#334155" strokeWidth="1.4" />
        <circle cx="27" cy="26" r="1" fill="#0F172A" />
        <circle cx="37" cy="26" r="1" fill="#0F172A" />
        <path d="M28 32c2 2 6 2 8 0" stroke="#9A3412" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'women') {
    // Smiling Andhra woman in yellow/pink saree
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
        <path d="M11 60c0-13 9-20 21-20s21 7 21 20" fill="#F43F5E" />
        <path d="M16 58c4-10 12-16 26-17l4 19H16z" fill="#FACC15" />
        <circle cx="32" cy="25" r="12.5" fill="#F7C9A9" />
        <path d="M19 26c0-10 5-16 13-16s13 6 13 16c-2-7-6-10-13-10s-11 3-13 10z" fill="#1E293B" />
        <circle cx="32" cy="21" r="1.4" fill="#DC2626" />
        <circle cx="27.5" cy="26" r="1.2" fill="#0F172A" />
        <circle cx="36.5" cy="26" r="1.2" fill="#0F172A" />
        <path d="M28 31.5c2 2 6 2 8 0" stroke="#9A3412" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'disability') {
    // Crisp soft light lavender wheelchair icon
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F5F0FF] border border-[#E5DCFA]">
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <circle cx="21" cy="10" r="4" fill="#B59DE6" />
          <path d="M20 16v13h12l4 9" stroke="#B59DE6" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 22h9" stroke="#B59DE6" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M17 24a10 10 0 1 0 13 13" stroke="#9F84D6" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  // Amma Vodi: smiling schoolboy with white shirt & blue backpack
  if (kind === 'education') {
    return (
      <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
        <rect x="16" y="38" width="32" height="22" rx="8" fill="#1D4ED8" />
        <path d="M21 40h22v20H21z" fill="#FFFFFF" />
        <path d="M17 40h5v18h-5zM42 40h5v18h-5z" fill="#2563EB" />
        <circle cx="32" cy="25" r="12" fill="#FCD9BD" />
        <path d="M20 23c0-8 5-13 12-13s12 5 12 13c-3-4-7-5-12-5s-9 1-12 5z" fill="#1E293B" />
        <circle cx="27.5" cy="26" r="1.2" fill="#0F172A" />
        <circle cx="36.5" cy="26" r="1.2" fill="#0F172A" />
        <path d="M28 31.5c2 2 6 2 8 0" stroke="#9A3412" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  const iconMap = {
    widow: { Icon: Users, bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200/70' },
    artisan: { Icon: Landmark, bg: 'bg-[#F5F0FF]', text: 'text-[#A78BFA]', border: 'border-[#E5DCFA]' },
    gas: { Icon: Flame, bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200/70' },
    loan: { Icon: BadgeIndianRupee, bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200/70' },
    nestham: { Icon: WalletCards, bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200/70' },
    tuition: { Icon: GraduationCap, bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200/70' },
    hostel: { Icon: Home, bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200/70' },
    farmer: { Icon: Sprout, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200/70' },
    insurance: { Icon: ShieldCheck, bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200/70' },
    croploan: { Icon: BadgeIndianRupee, bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200/70' },
    health: { Icon: HeartPulse, bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200/70' },
    housing: { Icon: Home, bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200/70' },
    certificate: { Icon: FileBadge2, bg: 'bg-slate-100', text: 'text-[#0B3B8C]', border: 'border-slate-200' },
    ration: { Icon: CreditCard, bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200/70' },
  };
  const cfg = iconMap[kind] || iconMap.certificate;
  const Icon = cfg.Icon;
  return (
    <div
      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="h-7 w-7" strokeWidth={1.9} />
    </div>
  );
}

/* Subtle faded Andhra Pradesh map silhouette */
function AndhraMapSilhouette() {
  return (
    <svg
      viewBox="0 0 260 220"
      aria-hidden="true"
      className="pointer-events-none select-none h-full w-auto opacity-[0.18] text-[#60A5FA]"
      fill="currentColor"
    >
      <path d="M196 16c10 4 24 8 34 15-7 13-18 26-28 38-8 10-16 20-21 31-6 13-10 26-18 37-8 11-22 18-32 29-9 10-14 23-24 31-11 9-28 11-41 6-8-3-12-13-18-20-6-7-17-9-21-18-4-9 3-20 1-30-2-9-11-16-11-25 0-9 10-15 17-21 10-8 19-16 32-19 13-3 28 3 40-3 10-5 15-17 24-24 10-8 23-12 34-18 11-6 21-17 32-13z" />
    </svg>
  );
}

/* Warm sandstone Secretariat / Sachivalayam building illustration matching screenshot */
function SecretariatBuilding() {
  return (
    <svg
      viewBox="0 0 540 230"
      aria-hidden="true"
      className="pointer-events-none select-none h-full w-auto opacity-75"
      fill="none"
    >
      {/* Perspective sunlit sandstone Secretariat blocks */}
      <polygon points="150,205 150,96 290,72 290,205" fill="#E8D5BE" />
      <polygon points="290,72 480,98 480,205 290,205" fill="#DFC7AB" />
      {/* Roof parapet */}
      <polygon points="146,96 290,68 484,96 484,104 290,77 146,104" fill="#C9AD8D" />
      {/* Subtle window grid left facade */}
      {[166, 192, 218, 244, 268].map((x) => (
        <g key={`l_${x}`} fill="#94A3B8" opacity="0.55">
          <rect x={x} y="114" width="14" height="14" rx="1" />
          <rect x={x} y="138" width="14" height="14" rx="1" />
          <rect x={x} y="162" width="14" height="14" rx="1" />
        </g>
      ))}
      {/* Subtle window grid right facade */}
      {[308, 336, 364, 392, 420, 448].map((x) => (
        <g key={`r_${x}`} fill="#64748B" opacity="0.45">
          <rect x={x} y="116" width="16" height="15" rx="1" />
          <rect x={x} y="140" width="16" height="15" rx="1" />
          <rect x={x} y="164" width="16" height="15" rx="1" />
        </g>
      ))}
      {/* Green civic lawn & trees */}
      <rect x="0" y="198" width="540" height="32" fill="#BBF7D0" opacity="0.55" />
      {[85, 130, 325, 495].map((tx, i) => (
        <g key={tx}>
          <rect x={tx - 2} y={162 + (i % 2) * 8} width="4" height="38" fill="#78716C" opacity="0.6" />
          <ellipse cx={tx} cy={156 + (i % 2) * 8} rx="18" ry="12" fill="#4ADE80" opacity="0.55" />
        </g>
      ))}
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
  onStartApplicationForm,
  onSendSummary,
  bookingConfirmation,
  onDismissBookingConfirmation,
  onLogout,
}) {
  // Default language is Telugu matching the reference screenshot
  const [language, setLanguage] = useState('te');
  const [fontScaleIdx, setFontScaleIdx] = useState(0);
  const [activeStep, setActiveStep] = useState(1);
  const [activeCategory, setActiveCategory] = useState('all');
  const [schemeSearch, setSchemeSearch] = useState('');
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [officerModalOpen, setOfficerModalOpen] = useState(false);
  const [sendingSummary, setSendingSummary] = useState(false);
  const [summaryToast, setSummaryToast] = useState(null);

  const t = SAHAYA_TEXT[language] || SAHAYA_TEXT.te;
  const co = CALL_OUTCOMES_I18N[language] || CALL_OUTCOMES_I18N.en;
  const fontScale = FONT_SCALES[fontScaleIdx];

  // Match booked appointments specifically to their exact scheme name / code
  const appliedSchemeIds = useMemo(() => {
    const matched = new Set();
    for (const appt of dashboardState.office_appointments || []) {
      const svc = String(appt.service_type || '').trim().toLowerCase();
      if (!svc) continue;
      for (const s of SAHAYA_SCHEMES) {
        const en = s.title.en.toLowerCase();
        const shortBase = en.split('(')[0].split('/')[0].trim();
        if (
          svc === en ||
          svc === s.code.toLowerCase() ||
          (shortBase.length >= 5 && svc.includes(shortBase))
        ) {
          matched.add(s.id);
        }
      }
    }
    return matched;
  }, [dashboardState.office_appointments]);

  const filteredSchemes = useMemo(() => {
    const q = schemeSearch.trim().toLowerCase();
    return SAHAYA_SCHEMES.filter((s) => {
      const catOk = activeCategory === 'all' || s.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        s.title.en.toLowerCase().includes(q) ||
        s.title.te.toLowerCase().includes(q) ||
        s.title['te-en'].toLowerCase().includes(q) ||
        s.amountLabel.en.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, schemeSearch]);

  const currentStep = useMemo(() => {
    if (appliedSchemeIds.size > 0 || (dashboardState.office_appointments || []).length > 0) {
      return 4;
    }
    if (selectedScheme) return 3;
    if ((dashboardState.eligibility_checks || []).length > 0) return 2;
    return activeStep;
  }, [
    appliedSchemeIds,
    dashboardState.office_appointments,
    selectedScheme,
    dashboardState.eligibility_checks,
    activeStep,
  ]);

  const micLabel = isCallActive
    ? orbState === 'speaking'
      ? t.speakingPill
      : t.listeningPill
    : isConnecting
    ? 'Connecting…'
    : t.speakPill;

  const livePromptText =
    isCallActive || isSimulating ? orbSubtitle || t.promptDefault : t.promptDefault;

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
      text: `Slot booked for ${title}! Open Live Transcript to view your SHY token.`,
    });
    setTimeout(() => setSummaryToast(null), 4500);
  };

  const handleSendSummary = async () => {
    setSendingSummary(true);
    const unapplied = SAHAYA_SCHEMES.filter((s) => !appliedSchemeIds.has(s.id));
    const res = await onSendSummary({
      phone: session?.phone || '',
      language,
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
    <div className={`min-h-screen bg-transparent text-[#0F172A] flex flex-col ${fontScale.className}`}>
      {/* Top Scam Alert Banner (Supabase Realtime HIGH RISK) */}
      <ScamAlertBanner
        alerts={dashboardState.scam_alerts || []}
        acknowledgedIds={acknowledgedAlertIds}
        onAcknowledge={onAcknowledgeAlert}
      />

      {/* 1. TOP HEADER BAR */}
      <header className="sticky top-0 z-30 border-b border-white/25 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Sahaya Logo + Divider + Govt of Andhra Pradesh Emblem */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <SahayaLogoMark />
              <div className="leading-tight">
                <div className="text-[19px] font-extrabold tracking-tight text-[#8F74C9]">
                  Your&apos;sమిత్ర
                </div>
                <div className="text-[10px] font-semibold text-[#475569] tracking-tight">
                  {t.tagline}
                </div>
              </div>
            </div>

            <span className="hidden sm:block h-8 w-px bg-[#CBD5E1] mx-1" />

            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <GovernmentEmblem />
              <span className="text-[11px] font-semibold leading-tight text-[#1E293B] max-w-[120px]">
                {t.govLabel}
              </span>
            </div>
          </div>

          {/* Right: Language Toggle (తెలుగు default active) + A± + Switch Portal */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language toggle"
              className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-white p-0.5 shadow-sm"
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
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#D6C6F2] text-[#2E1065] shadow-sm'
                        : 'text-[#334155] hover:text-[#5B21B6]'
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
              title="Toggle font size"
              aria-label="Toggle font size"
              className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-full border border-[#CBD5E1] bg-white px-2 text-xs font-bold text-[#0B3B8C] hover:bg-[#EFF6FF] transition"
            >
              A±
            </button>

            <button
              type="button"
              onClick={onLogout}
              title={t.logout}
              aria-label={t.logout}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 text-[11px] font-semibold text-[#475569] hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.logout}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION WITH CENTERED VOICE MIC */}
      <section className="relative overflow-hidden bg-transparent">
        {/* Subtle faded AP Map Silhouette behind left headline */}
        <div className="absolute left-6 top-0 bottom-4 hidden sm:block opacity-20">
          <AndhraMapSilhouette />
        </div>

        {/* Blended Secretariat / Sachivalayam building on right */}
        <div
          className="absolute right-0 bottom-0 h-[92%] hidden md:flex items-end opacity-20"
          style={{
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.95) 55%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(to left, rgba(0,0,0,0.95) 55%, rgba(0,0,0,0) 100%)',
          }}
        >
          <SecretariatBuilding />
        </div>

        <div className="relative mx-auto max-w-[1180px] px-4 sm:px-6 pt-5 pb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
            {/* Left Headline */}
            <div className="text-center md:text-left">
              <p className="text-base sm:text-lg font-bold text-purple-100 leading-tight drop-shadow-sm">
                {t.welcomeTo}
              </p>
              <h1 className="text-4xl sm:text-[46px] font-extrabold tracking-tight text-white leading-[1.05] drop-shadow-md">
                Your&apos;sమిత్ర
              </h1>
              <p className="mt-1 text-sm sm:text-[15px] font-medium text-purple-100/90 drop-shadow-sm">
                {t.heroSubtitle}
              </p>
            </div>

            {/* Centerpiece Light Lavender Voice Microphone Button + Pill */}
            <div className="flex flex-col items-center justify-center">
              <button
                type="button"
                onClick={onToggleVoice}
                aria-label={isCallActive ? 'Stop voice call' : 'Start voice call'}
                className="group relative flex h-[126px] w-[126px] items-center justify-center rounded-full focus:outline-none"
              >
                <span
                  className={`absolute inset-0 rounded-full bg-[#D8B4F8]/25 transition-transform duration-500 ${
                    isCallActive ? 'scale-125 animate-ping opacity-45' : 'scale-105'
                  }`}
                />
                <span className="absolute inset-2.5 rounded-full bg-[#D4C4FB]/35" />
                <span
                  className={`relative flex h-[96px] w-[96px] items-center justify-center rounded-full shadow-[0_0_32px_4px_rgba(216,180,248,0.55),0_14px_30px_-6px_rgba(195,177,225,0.5)] transition-transform group-hover:scale-[1.03] group-active:scale-95 ${
                    isCallActive
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                      : 'bg-gradient-to-b from-[#D4C4FB] to-[#C3B1E1]'
                  }`}
                >
                  {isCallActive && isMuted ? (
                    <MicOff
                      className={`h-11 w-11 ${isCallActive ? 'text-white' : 'text-[#2E1065]'}`}
                      strokeWidth={2.2}
                    />
                  ) : (
                    <Mic
                      className={`h-11 w-11 ${isCallActive ? 'text-white' : 'text-[#2E1065]'}`}
                      strokeWidth={2.2}
                    />
                  )}
                </span>
              </button>

              <div className="relative -mt-4 z-10 flex items-center">
                <span className="inline-flex items-center rounded-full border border-[#D8B4F8] bg-[#E8DCFA] px-4 py-1 text-xs font-bold text-[#2E1065] shadow-[0_4px_14px_-2px_rgba(195,177,225,0.55)]">
                  {micLabel}
                </span>
                <SparkRays className="ml-1 -mt-2 h-5 w-5" />
              </div>
            </div>

            <div className="hidden md:flex justify-end self-start pt-1">
              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#0B3B8C] shadow-sm hover:bg-white transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                Demo / Transcript
              </button>
            </div>
          </div>

          {/* Centered White Voice Prompt Pill */}
          <div className="mt-3.5 flex justify-center items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoice}
              className="inline-flex w-full max-w-[680px] items-center justify-center gap-3 rounded-xl border border-[#BFDBFE] bg-white/95 px-5 py-2.5 shadow-[0_4px_16px_-6px_rgba(11,59,140,0.18)] hover:border-[#2563EB] transition"
            >
              <SoundwaveIcon active={isCallActive || isSimulating} />
              <span className="text-sm sm:text-[15px] font-semibold text-[#1E293B] truncate">
                {livePromptText}
              </span>
            </button>
            <button
              type="button"
              onClick={() => speakTelugu(livePromptText)}
              title="Read prompt aloud"
              aria-label="Read prompt aloud"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#BFDBFE] bg-white/95 text-[#1D4ED8] shadow-[0_4px_16px_-6px_rgba(11,59,140,0.18)] hover:bg-[#EFF6FF] transition"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 sm:px-6 pt-3 pb-6 space-y-4">
        {/* Live WhatsApp Slot Booking Confirmation Card */}
        {bookingConfirmation && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 shadow-sm animate-fade-in"
          >
            <div className="flex items-start gap-3 min-w-0">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-emerald-900">
                  Slot Confirmed · Token{' '}
                  <span className="font-mono text-[#0B3B8C]">
                    {bookingConfirmation.booking_id}
                  </span>
                </p>
                <p className="text-xs text-emerald-800">
                  {bookingConfirmation.scheme_name} at {bookingConfirmation.center_name} (
                  {bookingConfirmation.slot_date} at {bookingConfirmation.slot_time}) ·{' '}
                  {bookingConfirmation.whatsapp_sent
                    ? `WhatsApp sent to +${bookingConfirmation.sent_to}`
                    : `Logged for +${bookingConfirmation.sent_to} (WhatsApp pending setup)`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissBookingConfirmation}
              className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition"
            >
              Dismiss
            </button>
          </div>
        )}

        {summaryToast && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold animate-fade-in ${
              summaryToast.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {summaryToast.text}
          </div>
        )}

        {/* 3. 4-STEP PROGRESS TRACKER */}
        <section aria-label="Progress steps" className="mx-auto max-w-[920px] pt-1">
          <div className="relative flex items-start justify-between">
            <div className="absolute left-[12.5%] right-[12.5%] top-[18px] h-[3px] bg-white/30 rounded-full">
              <div
                className="h-full bg-[#a855f7] rounded-full transition-all duration-500"
                style={{ width: `${Math.max(18, ((currentStep - 1) / 3) * 100)}%` }}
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
                  className="relative z-10 flex w-1/4 flex-col items-center gap-1.5 text-center"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-sm transition ${
                      isCurrent
                        ? 'bg-[#D4C4FB] text-[#2E1065] ring-4 ring-[#D8B4F8]/45'
                        : isCompleted
                        ? 'bg-[#C3B1E1] text-[#2E1065]'
                        : 'bg-[#D8C8F7]/85 text-[#2E1065]'
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={2.2} />
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-bold drop-shadow-sm ${
                      isCurrent || isCompleted ? 'text-white' : 'text-purple-100/80'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. "YOUR ELIGIBLE SCHEMES" EXPANDED 18-SCHEME DIRECTORY */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[17px] font-bold text-white drop-shadow-sm">
              <Sparkles className="h-4 w-4 text-[#F59E0B] fill-[#FBBF24]" />
              <span>{t.eligibleHeading}</span>
              <span className="ml-1 text-xs font-semibold text-purple-200">
                ({filteredSchemes.length})
              </span>
            </h2>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Simulated / Prototype
            </span>
          </div>

          {/* Category Filter Pill Bar + Compact Search Bar */}
          <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {SCHEME_CATEGORIES.map((cat) => {
                const count =
                  cat.id === 'all'
                    ? SAHAYA_SCHEMES.length
                    : SAHAYA_SCHEMES.filter((s) => s.category === cat.id).length;
                const active = activeCategory === cat.id;
                const label = cat.label[language] || cat.label.en;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-[#CBB6F2] to-[#D8C8F7] text-[#2E1065] shadow-sm'
                        : 'border border-[#CBD5E1] bg-white text-[#334155] hover:border-[#C3B1E1] hover:text-[#4C1D95]'
                    }`}
                  >
                    {cat.id === 'all' ? `${label} (${count})` : label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-64 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={schemeSearch}
                onChange={(e) => setSchemeSearch(e.target.value)}
                placeholder={t.searchPlaceholder || 'Search schemes...'}
                className="h-9 w-full rounded-full border border-[#CBD5E1] bg-white pl-8 pr-3.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredSchemes.map((scheme) => {
              const title = scheme.title[language] || scheme.title.en;
              const amount = scheme.amountLabel[language] || scheme.amountLabel.en;
              const isApplied = appliedSchemeIds.has(scheme.id);

              return (
                <div
                  key={scheme.id}
                  className="flex flex-col rounded-2xl border border-white/50 bg-white/95 backdrop-blur-sm p-4 shadow-[0_8px_24px_-8px_rgba(15,10,40,0.45)] hover:border-purple-300 transition"
                >
                  <div className="flex items-start gap-3">
                    <SchemeAvatar kind={scheme.iconKind} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13.5px] font-extrabold text-[#0F172A] leading-snug line-clamp-2 min-h-[2.3rem]">
                        {title}
                      </h3>
                      <p className="mt-1 text-[14px] font-extrabold text-[#0B3B8C]">
                        {amount}
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          isApplied
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" strokeWidth={2.5} />
                        {isApplied ? t.appliedBadge : t.eligibleBadge}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenDocs(scheme)}
                    className="mt-auto pt-3.5"
                  >
                    <span className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#D2C1F5] px-4 text-xs font-semibold text-[#2E1065] hover:bg-[#C3B1E1] transition">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{t.docsButton}</span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {filteredSchemes.length === 0 && (
            <div className="mt-4 rounded-2xl border border-dashed border-white/40 bg-white/90 backdrop-blur-sm py-10 text-center text-sm text-[#475569]">
              No schemes matched your search. Clear the filter to view all 18 schemes.
            </div>
          )}
        </section>

        {/* BOTTOM ACTION BAR */}
        <section className="pt-2">
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setOfficerModalOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0E4194] px-7 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] transition"
            >
              <Phone className="h-4 w-4" />
              <span>{t.talkToOfficer}</span>
            </button>

            <button
              type="button"
              onClick={handleSendSummary}
              disabled={sendingSummary}
              className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-[#0E4194]/40 bg-white px-7 text-sm font-semibold text-[#0B3B8C] hover:bg-[#EFF6FF] transition disabled:opacity-50"
            >
              <MessageSquare className="h-4 w-4 text-[#0E4194]" />
              <span>{sendingSummary ? t.sendingSummary : t.sendSummary}</span>
            </button>
          </div>
        </section>

        {/* RECENT CALL OUTCOMES TABLE (ExoCall call_logs) */}
        <section className="rounded-2xl border border-white/50 bg-white/95 backdrop-blur-sm shadow-[0_8px_24px_-8px_rgba(15,10,40,0.45)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#0E4194]" />
              <h2 className="text-sm font-bold text-[#0F172A]">{co.title}</h2>
              <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[10.5px] font-semibold text-[#1D4ED8]">
                {(dashboardState.call_logs || []).length}
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#64748B]">
              {co.subtitle}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-white text-[#475569] text-xs font-semibold">
                  <th className="p-3.5">{co.phone}</th>
                  <th className="p-3.5">{co.scheme}</th>
                  <th className="p-3.5">{co.status}</th>
                  <th className="p-3.5">{co.nextSteps}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                    {co.submittedForm}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(dashboardState.call_logs || []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-8 text-center text-xs text-[#64748B]"
                    >
                      {co.empty}
                    </td>
                  </tr>
                ) : (
                  (dashboardState.call_logs || []).map((log) => {
                    const statusKey = (log.scheme_status || 'NEEDS_REVIEW').toUpperCase();
                    const statusLabel =
                      co.statuses[statusKey] || log.scheme_status || co.statuses.NEEDS_REVIEW;
                    const schemeLabel =
                      co.schemes[log.scheme_name] ||
                      log.scheme_name ||
                      co.schemes['General Welfare'];
                    const isDefaultEnglishNextStep =
                      !log.next_steps ||
                      log.next_steps.startsWith(
                        'Visit your nearest Ward/Village Sachivalayam'
                      );
                    const nextStepsText = isDefaultEnglishNextStep
                      ? co.defaultNextSteps
                      : log.next_steps;

                    return (
                      <tr
                        key={log.id}
                        className="border-b border-[#F1F5F9] last:border-b-0 align-top hover:bg-[#F8FAFC]/60 transition"
                      >
                        <td className="p-3.5 font-mono text-xs text-[#0F172A] whitespace-nowrap">
                          {log.phone || '—'}
                        </td>
                        <td className="p-3.5 text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                          <div>{schemeLabel}</div>
                          {log.application_status?.toUpperCase() === 'APPLIED' && (
                            <p className="mt-1 text-xs font-semibold text-blue-700 font-mono">
                              ✅ {co.applied} — ID: {log.application_id}
                            </p>
                          )}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          {statusKey === 'ACCEPTED' && (
                            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              {statusLabel}
                            </span>
                          )}
                          {statusKey === 'REJECTED' && (
                            <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                              {statusLabel}
                            </span>
                          )}
                          {statusKey !== 'ACCEPTED' && statusKey !== 'REJECTED' && (
                            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              {statusLabel}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-xs text-[#334155] max-w-md whitespace-pre-line leading-relaxed">
                          {statusKey === 'REJECTED' ? (
                            <>
                              <p className="font-semibold text-red-700">
                                {co.whyRejected}:{' '}
                                {log.rejection_reason || 'Eligibility criteria not met.'}
                              </p>
                              <p className="mt-1 text-[#475569]">
                                {co.nextStepLabel}: {nextStepsText}
                              </p>
                            </>
                          ) : (
                            <p className="text-emerald-800">{nextStepsText}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                          {log.application_status?.toUpperCase() === 'APPLIED' ? (
                            <button
                              type="button"
                              onClick={() => setSelectedApplication(log)}
                              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition"
                            >
                              {co.viewForm} ({log.application_id})
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Submitted Application Form Modal (from ExoCall call_logs) */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4 animate-fade-in"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Submitted Application Form"
            className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFF] px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Submitted Application Record
                </p>
                <h2 className="mt-0.5 text-base font-bold text-[#0B3B8C]">
                  Submitted Application Form
                </h2>
                <p className="mt-1 font-mono text-xs font-semibold text-blue-700">
                  ✅ {selectedApplication.scheme_name || 'General Welfare'} — ID: {selectedApplication.application_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close submitted form"
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9] transition"
              >
                ✕ Close
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto thin-scroll px-6 py-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Phone Number
                  </span>
                  <span className="mt-0.5 block font-mono font-semibold text-[#0F172A]">
                    {selectedApplication.phone || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Status
                  </span>
                  <span className="mt-0.5 inline-flex rounded bg-green-100 px-2 py-0.5 text-[10.5px] font-semibold text-green-700">
                    Submitted on Portal
                  </span>
                </div>
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Application ID
                  </span>
                  <span className="mt-0.5 block font-mono font-semibold text-[#0B3B8C]">
                    {selectedApplication.application_id || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Scheme Name
                  </span>
                  <span className="mt-0.5 block font-semibold text-[#0F172A]">
                    {selectedApplication.scheme_name || 'General Welfare'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Call Summary
                </h3>
                <p className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs leading-relaxed text-[#334155]">
                  {selectedApplication.summary ||
                    'Application details captured via voice call.'}
                </p>
              </div>

              {selectedApplication.next_steps && (
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Next Steps
                  </h3>
                  <p className="whitespace-pre-line rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-900">
                    {selectedApplication.next_steps}
                  </p>
                </div>
              )}

              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                <strong>Simulated / Prototype:</strong> Final verification and submission
                occur at your nearest Ward/Village Sachivalayam or MeeSeva counter.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] transition"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                className="rounded-full bg-[#0E4194] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Documents Needed Modal */}
      <SahayaDocumentsModal
        scheme={selectedScheme}
        language={language}
        isApplied={selectedScheme ? appliedSchemeIds.has(selectedScheme.id) : false}
        onClose={() => setSelectedScheme(null)}
        onBookSlot={handleBookFromModal}
        onFillForm={(scheme) => {
          onStartApplicationForm?.(scheme);
        }}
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
            text: `Prototype slot booked at ${payload.office_type} (${payload.slot_time})! Open Demo / Transcript for your SHY token.`,
          });
          setTimeout(() => setSummaryToast(null), 4500);
        }}
        onStartVoice={onToggleVoice}
      />
    </div>
  );
}
