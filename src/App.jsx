import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConversation } from '@elevenlabs/react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { ELEVENLABS_AGENT_ID } from './config/agent';
import {
  fetchServerState,
  fetchSignedUrl,
  invokeAgentTool,
  patchAppointmentStatus,
  patchGrievanceStatus,
  resetAllState,
} from './lib/api';
import { buildSahayakSimulationScript } from './lib/demoEngine';
import { DEFAULT_SCHEMES, UI_COPY } from './lib/i18n';
import {
  isRealtimeConfigured,
  subscribeToOfficerDashboard,
} from './lib/supabaseClient';
import { PortalHeader } from './components/PortalHeader';
import { ScamAlertBanner } from './components/ScamAlertBanner';
import { SchemeDetailModal } from './components/SchemeDetailModal';
import { VoiceAssistantDrawer } from './components/VoiceAssistantDrawer';
import { LoginGate } from './components/LoginGate';
import { RoleSelectionScreen } from './components/RoleSelectionScreen';
import { OfficerLoginGate } from './components/OfficerLoginGate';
import { OfficerDashboard } from './components/OfficerDashboard';
import {
  clearSavedSession,
  loadSavedSession,
  saveSession,
} from './lib/identity';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeTranscriptId() {
  return `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatDateShort(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

const EMPTY_STATE = {
  scam_alerts: [],
  eligibility_checks: [],
  citizens: [],
  households: [],
  grievances: [],
  office_appointments: [],
  activity: [],
};

function mergeServerState(prev, incoming) {
  if (!incoming) return prev;
  return {
    scam_alerts: incoming.scam_alerts || [],
    eligibility_checks: incoming.eligibility_checks || [],
    citizens: incoming.citizens || [],
    households: incoming.households || [],
    grievances: incoming.grievances || [],
    office_appointments: incoming.office_appointments || [],
    activity:
      Array.isArray(incoming.activity) && incoming.activity.length > 0
        ? incoming.activity
        : prev.activity,
  };
}

const CATEGORY_MAP = {
  NTR_BHAROSA: 'pension',
  SADAREM: 'disability',
  PMMVY: 'health',
  THALLIKI_VANDANAM: 'education',
};

function normalizePathname(raw) {
  const path = String(raw || '/').replace(/\/+$/, '');
  return path || '/';
}

export default function App() {
  const [session, setSession] = useState(() => loadSavedSession());
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/'
  );

  const navigate = useCallback((to, { replace = false } = {}) => {
    const target = normalizePathname(to);
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState({}, '', target);
      } else if (window.location.pathname !== target) {
        window.history.pushState({}, '', target);
      }
    }
    setPathname(target);
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Role-based route guards
  useEffect(() => {
    if (pathname === '/portal' && session?.role !== 'citizen') {
      navigate('/login', { replace: true });
    } else if (pathname === '/officer' && session?.role !== 'officer') {
      navigate('/officer/login', { replace: true });
    } else if (pathname === '/login' && session?.role === 'citizen') {
      navigate('/portal', { replace: true });
    } else if (pathname === '/officer/login' && session?.role === 'officer') {
      navigate('/officer', { replace: true });
    } else if (
      !['/', '/login', '/portal', '/officer/login', '/officer'].includes(pathname)
    ) {
      navigate('/', { replace: true });
    }
  }, [pathname, session, navigate]);

  const verifiedPhone = session?.phone || '9390836669';

  const [language, setLanguage] = useState('en');
  const t = UI_COPY[language] || UI_COPY.en;

  // Main left view: 'schemes' | 'applications' | 'profile'
  const [activeView, setActiveView] = useState('schemes');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [expandedGrievanceId, setExpandedGrievanceId] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Dashboard state synced via Supabase Realtime + Express API
  const [dashboardState, setDashboardState] = useState(EMPTY_STATE);
  const stateRef = useRef(dashboardState);
  useEffect(() => {
    stateRef.current = dashboardState;
  }, [dashboardState]);

  const [syncStatus, setSyncStatus] = useState(
    isRealtimeConfigured ? 'realtime-live' : 'api-poll'
  );
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState([]);
  const notificationsRef = useRef(null);

  // Voice / Call / Simulator states
  const [demoCallActive, setDemoCallActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [overrideOrbState, setOverrideOrbState] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const [transcript, setTranscript] = useState([]);
  const simAbortRef = useRef(false);

  const appendTranscript = useCallback((entry) => {
    setTranscript((prev) => [
      ...prev,
      { id: makeTranscriptId(), timestamp: new Date().toISOString(), ...entry },
    ]);
  }, []);

  const refreshState = useCallback(async () => {
    const res = await fetchServerState();
    if (res.ok && res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
      if (!isRealtimeConfigured) setSyncStatus('api-poll');
    } else if (!res.backendOnline) {
      setSyncStatus('local-demo');
    }
  }, []);

  // Supabase Realtime subscription + graceful API poll fallback
  useEffect(() => {
    refreshState();

    const unsubscribe = subscribeToOfficerDashboard(
      () => {
        refreshState();
      },
      (status) => setSyncStatus(status)
    );

    const pollInterval = setInterval(() => {
      if (!isRealtimeConfigured) refreshState();
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [refreshState]);

  // Shared tool executor calling POST /api/agent/tool
  const runTool = useCallback(
    async (toolName, args = {}, source = 'live', options = {}) => {
      if (!options.keepOrb) setOverrideOrbState('thinking');
      appendTranscript({ role: 'tool', tool: toolName });

      const response = await invokeAgentTool({
        toolName,
        args,
        source,
        currentState: stateRef.current,
      });

      if (response.state) {
        setDashboardState((prev) => mergeServerState(prev, response.state));
      } else if (response.log || response.activity) {
        const entry = response.log || response.activity;
        setDashboardState((prev) => ({
          ...prev,
          activity: [entry, ...prev.activity],
        }));
      }

      if (options.focusView) {
        setActiveView(options.focusView);
      }

      if (!options.keepOrb) setOverrideOrbState(null);
      return response;
    },
    [appendTranscript]
  );

  // Wire all 5 ElevenLabs Sahayak AI clientTools (100% preserved)
  const clientTools = useMemo(
    () => ({
      check_scheme_eligibility: async (args) => {
        const res = await runTool('check_scheme_eligibility', args || {}, 'live', {
          focusView: 'schemes',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      draft_rejection_grievance: async (args) => {
        const res = await runTool('draft_rejection_grievance', args || {}, 'live', {
          focusView: 'applications',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      check_available_slots: async (args) => {
        const res = await runTool('check_available_slots', args || {}, 'live', {
          focusView: 'applications',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      book_office_slot: async (args) => {
        const res = await runTool('book_office_slot', args || {}, 'live', {
          focusView: 'applications',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      trigger_scam_alert: async (args) => {
        const res = await runTool('trigger_scam_alert', args || {}, 'live');
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
    }),
    [runTool]
  );

  // @elevenlabs/react conversation hook
  const conversation = useConversation({
    micMuted,
    clientTools,
    onConnect: () => {
      setDemoCallActive(false);
      setIsConnecting(false);
      setOverrideOrbState(null);
      setStatusNote('Connected to Sahayak AI voice agent.');
    },
    onDisconnect: () => {
      setIsConnecting(false);
      setOverrideOrbState(null);
      setMicMuted(false);
      setStatusNote('Call ended.');
    },
    onError: (err) => {
      console.error('[ElevenLabs]', err);
      setIsConnecting(false);
      setOverrideOrbState(null);
      setStatusNote('Voice connection issue — Demo Mode & Simulate Full Call remain ready.');
    },
    onMessage: (message) => {
      if (!message?.message) return;
      appendTranscript({
        role: message.source === 'user' ? 'user' : 'agent',
        text: message.message,
      });
    },
    onModeChange: ({ mode: nextMode }) => {
      if (nextMode === 'speaking') setOverrideOrbState('speaking');
      else if (nextMode === 'listening') setOverrideOrbState('listening');
    },
  });

  const isLiveConnected = conversation.status === 'connected';
  const isCallActive = isLiveConnected || demoCallActive;

  const orbState = useMemo(() => {
    if (overrideOrbState) return overrideOrbState;
    if (isLiveConnected) return conversation.isSpeaking ? 'speaking' : 'listening';
    if (demoCallActive) return 'listening';
    return 'idle';
  }, [overrideOrbState, isLiveConnected, conversation.isSpeaking, demoCallActive]);

  const orbSubtitle = useMemo(() => {
    const lastSpoken = [...transcript].reverse().find((m) => m.role !== 'tool');
    if (isSimulating && lastSpoken) return lastSpoken.text;
    if (isLiveConnected) {
      return (
        lastSpoken?.text ||
        (conversation.isSpeaking ? 'Sahayak AI is speaking…' : 'Listening to your voice…')
      );
    }
    if (demoCallActive) {
      return (
        statusNote || 'Demo Mode active — use the quick tool chips or Simulate Full Call.'
      );
    }
    return (
      statusNote ||
      'Ask in Telugu, Tenglish, or English about schemes, slots, grievances, or scams.'
    );
  }, [
    transcript,
    isSimulating,
    isLiveConnected,
    conversation.isSpeaking,
    demoCallActive,
    statusNote,
  ]);

  // Start / End Voice Call
  const handleStartCall = useCallback(async () => {
    setAssistantOpen(true);
    setIsConnecting(true);
    setStatusNote('Connecting to Sahayak AI…');

    const signedRes = await fetchSignedUrl();

    if (signedRes.signedUrl) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ signedUrl: signedRes.signedUrl });
        return;
      } catch (err) {
        console.warn('[StartCall] Signed URL failed:', err);
      }
    }

    if (ELEVENLABS_AGENT_ID) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ agentId: ELEVENLABS_AGENT_ID });
        return;
      } catch (err) {
        console.warn('[StartCall] Public agent failed:', err);
      }
    }

    // Graceful Demo Fallback
    setDemoCallActive(true);
    setIsConnecting(false);
    setMicMuted(false);
    setOverrideOrbState('speaking');
    setStatusNote(
      signedRes.message ||
        'Demo Mode active — test all 5 Sahayak AI tools without spending credits.'
    );
    appendTranscript({
      role: 'agent',
      text: 'Namaskaram! Nenu Sahayak AI. Meeku schemes eligibility, slot booking, grievance draft, ledha scam help kavala?',
    });
    setTimeout(() => {
      setOverrideOrbState((cur) => (cur === 'speaking' ? 'listening' : cur));
    }, 1000);
  }, [appendTranscript, conversation]);

  const handleEndCall = useCallback(async () => {
    simAbortRef.current = true;
    setIsSimulating(false);
    setOverrideOrbState(null);
    setMicMuted(false);

    if (isLiveConnected) {
      try {
        await conversation.endSession();
      } catch (err) {
        console.warn('[EndCall]', err);
      }
    }
    setDemoCallActive(false);
    setStatusNote('Call ended.');
  }, [conversation, isLiveConnected]);

  const handleDemoQuickTool = useCallback(
    async (action) => {
      if (action === 'eligibility') {
        appendTranscript({
          role: 'user',
          text: 'Na peru Lakshmi Devi, 64 yrs, widow, school-going grandchild.',
        });
        const res = await runTool(
          'check_scheme_eligibility',
          {
            full_name: 'Lakshmi Devi',
            age: 64,
            gender: 'female',
            category: 'widow, senior',
            has_school_child: true,
            phone: verifiedPhone,
            family_alert_phone: verifiedPhone,
            village_or_ward: 'Seethammadhara Ward #42',
            district: 'Visakhapatnam',
          },
          'demo',
          { focusView: 'schemes', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Checked eligibility.' });
      } else if (action === 'grievance') {
        appendTranscript({
          role: 'user',
          text: 'My NTR Bharosa application was rejected due to Aadhaar spelling mismatch.',
        });
        const res = await runTool(
          'draft_rejection_grievance',
          {
            citizen_name: 'Lakshmi Devi',
            scheme_name: 'NTR Bharosa Pension Scheme',
            rejection_reason: 'Aadhaar and Rice Card name spelling mismatch',
          },
          'demo',
          { focusView: 'applications', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Drafted grievance.' });
      } else if (action === 'slots') {
        appendTranscript({ role: 'user', text: 'Check MeeSeva and Sachivalayam slots.' });
        const res = await runTool(
          'check_available_slots',
          { office_type: 'MeeSeva', service_type: 'SADAREM Slot Registration' },
          'demo',
          { focusView: 'applications', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Checked slots.' });
      } else if (action === 'book') {
        appendTranscript({ role: 'user', text: 'Book 10:30 AM at Ward Sachivalayam #42.' });
        const res = await runTool(
          'book_office_slot',
          {
            citizen_name: 'Lakshmi Devi',
            phone: verifiedPhone,
            office_type: 'Grama/Ward Sachivalayam',
            office_name: 'Ward Sachivalayam #42 — Seethammadhara',
            service_type: 'NTR Bharosa Pension Application',
            slot_time: '10:30 AM',
          },
          'demo',
          { focusView: 'applications', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Booked slot.' });
      } else if (action === 'scam') {
        appendTranscript({
          role: 'user',
          text: 'Someone asked for my OTP saying my pension will be blocked!',
        });
        const res = await runTool(
          'trigger_scam_alert',
          {
            caller_name: 'Lakshmi Devi',
            family_phone: verifiedPhone,
            scam_summary: 'Caller demanded OTP and fee citing fake pension freeze.',
          },
          'demo',
          { keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Scam alert raised.' });
      }

      setTimeout(() => {
        setOverrideOrbState((cur) => (cur === 'speaking' ? null : cur));
      }, 1100);
    },
    [appendTranscript, runTool, verifiedPhone]
  );

  // Full 5-tool Telugu/Tenglish Simulation
  const handleSimulateFullCall = useCallback(async () => {
    setAssistantOpen(true);
    simAbortRef.current = false;
    setIsSimulating(true);
    setStatusNote('Running full 5-tool Sahayak AI simulation…');

    const steps = buildSahayakSimulationScript(verifiedPhone);
    const ctx = { chosenSlot: '10:30 AM', bookingId: 'SHY-1042' };

    try {
      for (const step of steps) {
        if (simAbortRef.current) break;
        if (step.type === 'say') {
          setOverrideOrbState(step.orbState);
          const text = step.dynamicText ? step.dynamicText(ctx) : step.text;
          appendTranscript({ role: step.role, text });
          await sleep(step.delayMs);
        } else if (step.type === 'tool') {
          setOverrideOrbState('thinking');
          const args = step.dynamicArgs ? step.dynamicArgs(ctx) : step.args;
          const res = await runTool(step.toolName, args, 'simulated', {
            focusView:
              step.targetTab === 'welfare'
                ? 'schemes'
                : step.targetTab === 'grievances' || step.targetTab === 'slots'
                ? 'applications'
                : undefined,
            keepOrb: true,
          });
          if (step.toolName === 'check_available_slots' && res.ok) {
            const slots = res.result?.availableSlots || [];
            if (slots.length) ctx.chosenSlot = slots[0];
          }
          if (step.toolName === 'book_office_slot' && res.ok) {
            ctx.bookingId = res.result?.booking_id || ctx.bookingId;
          }
          await sleep(step.delayMs);
        }
      }
      if (!simAbortRef.current) {
        setStatusNote('Simulation complete — all 5 tools updated the portal live.');
      }
    } finally {
      setIsSimulating(false);
      setOverrideOrbState(null);
    }
  }, [appendTranscript, runTool, verifiedPhone]);

  const handleUpdateAppointmentStatus = useCallback(async (id, status) => {
    const res = await patchAppointmentStatus(id, status, stateRef.current);
    if (res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
    }
  }, []);

  const handleUpdateGrievanceStatus = useCallback(async (id, status) => {
    const res = await patchGrievanceStatus(id, status, stateRef.current);
    if (res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
    }
  }, []);

  const handleBookFromScheme = useCallback(
    async (scheme) => {
      setAssistantOpen(true);
      await runTool(
        'book_office_slot',
        {
          citizen_name: scheme.citizen_name || 'Citizen',
          phone: verifiedPhone,
          office_type:
            scheme.code === 'SADAREM' || scheme.scheme_code === 'SADAREM'
              ? 'MeeSeva'
              : 'Grama/Ward Sachivalayam',
          service_type: scheme.name || scheme.scheme_name || 'Welfare Service',
          slot_time: '10:30 AM',
        },
        'demo',
        { focusView: 'applications' }
      );
    },
    [runTool, verifiedPhone]
  );

  const handleReset = useCallback(async () => {
    const res = await resetAllState();
    setDashboardState(EMPTY_STATE);
    if (res.state) setDashboardState((prev) => mergeServerState(prev, res.state));
    setTranscript([]);
    setAcknowledgedAlertIds([]);
    setActiveView('schemes');
    setStatusNote('Cleared prototype records.');
  }, []);

  // Merge live eligibility_checks with curated default AP schemes (NO invented rupee amounts)
  const displayedSchemes = useMemo(() => {
    const liveChecks = dashboardState.eligibility_checks;
    const base = liveChecks.length
      ? liveChecks.map((check) => {
          const fallback = DEFAULT_SCHEMES.find((s) => s.code === check.scheme_code);
          return {
            id: check.id,
            code: check.scheme_code,
            name: check.scheme_name || fallback?.name || check.scheme_code,
            description: check.matched_reason || fallback?.description || '',
            category: CATEGORY_MAP[check.scheme_code] || fallback?.category || 'welfare',
            department: check.department || fallback?.department,
            required_docs: fallback?.required_docs || check.missing_docs || [],
            missing_docs: check.missing_docs || [],
            eligible: check.eligible,
            status: check.eligible ? 'Eligible' : 'Review',
            citizen_name: check.citizen_name,
            isLive: true,
          };
        })
      : DEFAULT_SCHEMES.map((s) => ({ ...s, id: s.code, eligible: true, isLive: false }));

    const q = searchQuery.trim().toLowerCase();
    return base.filter((s) => {
      const catOk = categoryFilter === 'all' || s.category === categoryFilter;
      const searchOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [dashboardState.eligibility_checks, searchQuery, categoryFilter]);

  // Group Family Welfare Graph by citizen/household
  const familyGraph = useMemo(() => {
    const map = new Map();
    for (const row of dashboardState.eligibility_checks) {
      const key = row.citizen_id || row.citizen_name || row.id;
      if (!map.has(key)) {
        map.set(key, {
          key,
          citizen_name: row.citizen_name || 'Citizen',
          citizen_age: row.citizen_age,
          citizen_category: row.citizen_category,
          village_or_ward: row.village_or_ward || 'Seethammadhara',
          district: row.district || 'Visakhapatnam',
          checks: [],
        });
      }
      map.get(key).checks.push(row);
    }
    return Array.from(map.values());
  }, [dashboardState.eligibility_checks]);

  // Live Recent Notifications (scam_alerts + grievances + office_appointments)
  const notifications = useMemo(() => {
    const items = [];
    for (const a of dashboardState.scam_alerts) {
      items.push({
        id: `n_scam_${a.id}`,
        dot: 'bg-red-500',
        title: `HIGH RISK Scam Alert · ${a.caller_name}`,
        body: a.scam_summary,
        date: formatDateShort(a.created_at),
        isScam: true,
      });
    }
    for (const g of dashboardState.grievances) {
      items.push({
        id: `n_grv_${g.id}`,
        dot: g.status === 'Approved' ? 'bg-emerald-500' : 'bg-orange-500',
        title: `Grievance ${g.status}`,
        body: `${g.citizen_name} — ${g.scheme_name}`,
        date: formatDateShort(g.created_at),
      });
    }
    for (const ap of dashboardState.office_appointments) {
      items.push({
        id: `n_ap_${ap.id || ap.booking_id}`,
        dot: 'bg-emerald-500',
        title: `Slot Booked (${ap.booking_id})`,
        body: `${ap.office_name} · ${ap.slot_time}`,
        date: formatDateShort(ap.created_at),
      });
    }
    if (!items.length) {
      return [
        {
          id: 'default_1',
          dot: 'bg-orange-500',
          title: 'Scheme Portal Ready',
          body: 'Use voice search or Simulate Full Call to check NTR Bharosa, SADAREM, PMMVY, and Thalliki Vandanam.',
          date: 'Simulated / Prototype',
        },
        {
          id: 'default_2',
          dot: 'bg-emerald-500',
          title: 'Realtime Scam Protection Active',
          body: 'Any OTP or bribe warning triggers a live HIGH-RISK red alert banner.',
          date: 'Simulated / Prototype',
        },
      ];
    }
    return items.slice(0, 5);
  }, [
    dashboardState.scam_alerts,
    dashboardState.grievances,
    dashboardState.office_appointments,
  ]);

  // Combined Application & Slot Status rows for right column card
  const statusItems = useMemo(() => {
    const rows = [];
    for (const ap of dashboardState.office_appointments) {
      rows.push({
        id: `st_ap_${ap.id || ap.booking_id}`,
        title: ap.service_type || ap.office_name,
        pill: 'simulated',
        pillLabel: 'simulated',
        ref: ap.booking_id,
        icon: 'simulated',
      });
    }
    for (const g of dashboardState.grievances) {
      const approved = g.status === 'Approved';
      rows.push({
        id: `st_g_${g.id}`,
        title: g.scheme_name,
        pill: approved ? 'approved' : 'pending',
        pillLabel: approved ? 'approved' : 'pending',
        ref: 'GRIEVANCE',
        icon: approved ? 'approved' : 'pending',
      });
    }
    return rows.slice(0, 5);
  }, [dashboardState.office_appointments, dashboardState.grievances]);

  const activeAlertsCount = dashboardState.scam_alerts.filter(
    (a) => !acknowledgedAlertIds.includes(a.id)
  ).length;

  const hasData =
    dashboardState.scam_alerts.length > 0 ||
    dashboardState.eligibility_checks.length > 0 ||
    dashboardState.grievances.length > 0 ||
    dashboardState.office_appointments.length > 0 ||
    dashboardState.activity.length > 0 ||
    transcript.length > 0;

  const handleVerifiedCitizenLogin = useCallback(
    (nextSession) => {
      const saved = saveSession({ ...nextSession, role: 'citizen' });
      setSession(saved);
      refreshState();
      navigate('/portal', { replace: true });
    },
    [refreshState, navigate]
  );

  const handleVerifiedOfficerLogin = useCallback(
    (nextSession) => {
      const saved = saveSession({ ...nextSession, role: 'officer' });
      setSession(saved);
      refreshState();
      navigate('/officer', { replace: true });
    },
    [refreshState, navigate]
  );

  const handleLogout = useCallback(async () => {
    simAbortRef.current = true;
    setIsSimulating(false);
    setAssistantOpen(false);
    if (isLiveConnected) {
      try {
        await conversation.endSession();
      } catch {
        // Ignore endSession errors on logout
      }
    }
    setDemoCallActive(false);
    clearSavedSession();
    setSession(null);
    navigate('/', { replace: true });
  }, [conversation, isLiveConnected, navigate]);

  // 1. Landing / Role Selection Screen (/)
  if (pathname === '/') {
    return (
      <RoleSelectionScreen
        onSelectCitizen={() =>
          navigate(session?.role === 'citizen' ? '/portal' : '/login')
        }
        onSelectOfficer={() =>
          navigate(session?.role === 'officer' ? '/officer' : '/officer/login')
        }
      />
    );
  }

  // 2. Citizen Portal Login (/login)
  if (pathname === '/login') {
    return (
      <LoginGate
        onVerified={handleVerifiedCitizenLogin}
        onBack={() => navigate('/')}
      />
    );
  }

  // 3. Government Officer Portal Login (/officer/login)
  if (pathname === '/officer/login') {
    return (
      <OfficerLoginGate
        onVerified={handleVerifiedOfficerLogin}
        onBack={() => navigate('/')}
      />
    );
  }

  // 4. Government Officer Dashboard (/officer — guarded for role === "officer")
  if (pathname === '/officer') {
    if (session?.role !== 'officer') {
      return (
        <OfficerLoginGate
          onVerified={handleVerifiedOfficerLogin}
          onBack={() => navigate('/')}
        />
      );
    }
    return (
      <OfficerDashboard
        session={session}
        dashboardState={dashboardState}
        syncStatus={syncStatus}
        acknowledgedAlertIds={acknowledgedAlertIds}
        onAcknowledgeAlert={(id) =>
          setAcknowledgedAlertIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
        onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
        onUpdateGrievanceStatus={handleUpdateGrievanceStatus}
        onRefresh={refreshState}
        onLogout={handleLogout}
      />
    );
  }

  // 5. Citizen Dashboard (/portal — guarded for role === "citizen")
  if (session?.role !== 'citizen') {
    return (
      <LoginGate
        onVerified={handleVerifiedCitizenLogin}
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col">
      {/* Top Scam Alert Banner (Supabase Realtime HIGH RISK) */}
      <ScamAlertBanner
        alerts={dashboardState.scam_alerts}
        acknowledgedIds={acknowledgedAlertIds}
        onAcknowledge={(id) =>
          setAcknowledgedAlertIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
      />

      {/* SmartSeva-style white top navbar */}
      <PortalHeader
        language={language}
        onLanguageChange={setLanguage}
        unreadAlertsCount={activeAlertsCount || notifications.length}
        onBellClick={() =>
          notificationsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
        syncStatus={syncStatus}
        hasData={hasData}
        isSimulating={isSimulating}
        onReset={handleReset}
        session={session}
        onLogout={handleLogout}
      />

      {/* Main Portal Body */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6 lg:px-8 py-7">
        {/* Hero Greeting */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#111827]">
                {t.greeting}
              </h1>
              {session.contact_masked && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-emerald-700">
                  Verified • {session.contact_masked}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#6B7280]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleSimulateFullCall}
            disabled={isSimulating}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#1E3A5F] shadow-sm hover:bg-[#F3F4F6] transition disabled:opacity-50"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            {isSimulating ? 'Simulating…' : t.simulateCall}
          </button>
        </div>

        {/* Full-width Search Bar with Mic (starts/stops ElevenLabs call) + Filter */}
        <div className="portal-card rounded-xl p-2.5 mb-6">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== 'schemes') setActiveView('schemes');
                }}
                placeholder={t.searchPlaceholder}
                className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1E3A5F]/40 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/10 transition"
              />
            </div>

            {/* Mic button directly starts/stops ElevenLabs voice call */}
            <button
              type="button"
              onClick={isCallActive ? handleEndCall : handleStartCall}
              title={
                isCallActive
                  ? 'Stop Sahayak AI voice call'
                  : 'Start Sahayak AI voice call (ElevenLabs)'
              }
              aria-label={isCallActive ? 'Stop voice call' : 'Start voice call'}
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition ${
                isCallActive
                  ? 'border-red-300 bg-red-50 text-red-600 animate-pulse'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#1E3A5F]/40 hover:bg-[#F3F4F6]'
              }`}
            >
              {isCallActive ? (
                <MicOff className="h-[18px] w-[18px]" />
              ) : (
                <Mic className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              title="Filter schemes by category"
              aria-label="Filter schemes"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition ${
                showFilters || categoryFilter !== 'all'
                  ? 'border-[#1E3A5F]/40 bg-[#EFF6FF] text-[#1E3A5F]'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]'
              }`}
            >
              <Filter className="h-[18px] w-[18px]" />
            </button>
          </div>

          {showFilters && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#F3F4F6] pt-2.5 px-1">
              {['all', 'pension', 'disability', 'health', 'education'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setActiveView('schemes');
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                    categoryFilter === cat
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2-Column Main Layout (~68% Left / ~32% Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_365px] gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="space-y-6 min-w-0">
            {/* 4 Quick Action Tile Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {[
                {
                  id: 'schemes',
                  label: t.tileAllSchemes,
                  icon: FileText,
                  active: activeView === 'schemes',
                  onClick: () => {
                    setActiveView('schemes');
                    setCategoryFilter('all');
                  },
                },
                {
                  id: 'applications',
                  label: t.tileMyApplications,
                  icon: Clock,
                  active: activeView === 'applications',
                  badge:
                    dashboardState.office_appointments.length +
                    dashboardState.grievances.length,
                  onClick: () => setActiveView('applications'),
                },
                {
                  id: 'profile',
                  label: t.tileFamilyProfile,
                  icon: User,
                  active: activeView === 'profile',
                  badge: familyGraph.length,
                  onClick: () => setActiveView('profile'),
                },
                {
                  id: 'assistant',
                  label: t.tileAiAssistant,
                  icon: MessageSquare,
                  active: assistantOpen,
                  onClick: () => setAssistantOpen(true),
                },
              ].map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={tile.onClick}
                    className={`group relative flex flex-col items-center justify-center rounded-xl border p-5 text-center transition ${
                      tile.active
                        ? 'border-[#1E3A5F] bg-white shadow-[0_2px_8px_rgba(30,58,95,0.08)] ring-1 ring-[#1E3A5F]/15'
                        : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:shadow-sm'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 transition ${
                        tile.active
                          ? 'text-[#1E3A5F]'
                          : 'text-[#374151] group-hover:text-[#1E3A5F]'
                      }`}
                      strokeWidth={1.8}
                    />
                    <span className="mt-2.5 text-[13px] font-medium text-[#111827]">
                      {tile.label}
                    </span>
                    {tile.badge > 0 && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1E3A5F]">
                        {tile.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* LEFT PRIMARY CONTENT CARD */}
            {activeView === 'schemes' && (
              <section className="portal-card rounded-2xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[17px] font-semibold text-[#111827]">
                      {t.eligibleSchemes}
                    </h2>
                    {dashboardState.eligibility_checks.length > 0 && (
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        {dashboardState.eligibility_checks.length} live match
                        {dashboardState.eligibility_checks.length > 1 ? 'es' : ''}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline"
                  >
                    {t.viewAll}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {displayedSchemes.map((scheme) => (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => setSelectedScheme(scheme)}
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white p-4 text-left flex items-center gap-4 hover:border-[#CBD5E1] hover:bg-[#FAFBFD] transition group"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E3A5F]">
                        <FileText className="h-5 w-5" strokeWidth={1.8} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15px] font-semibold text-[#111827] truncate">
                          {scheme.name}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-[#6B7280] line-clamp-1">
                          {scheme.description}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-[#374151] lowercase">
                            {scheme.category}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              scheme.eligible === false
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {scheme.status || 'Active'}
                          </span>
                          {scheme.isLive && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                              Simulated / Prototype
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 shrink-0 text-[#9CA3AF] group-hover:text-[#1E3A5F] group-hover:translate-x-0.5 transition" />
                    </button>
                  ))}
                  {displayedSchemes.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[#D1D5DB] py-10 text-center text-sm text-[#6B7280]">
                      No schemes matched your search. Clear filters to view all AP schemes.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeView === 'applications' && (
              <section className="portal-card rounded-2xl p-5 sm:p-6 space-y-6">
                <div>
                  <h2 className="text-[17px] font-semibold text-[#111827]">
                    {t.myApplicationsTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Live MeeSeva, Grama/Ward Sachivalayam, and MRO slots plus grievance drafts.
                  </p>
                </div>

                {/* Booked Office Appointments */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Office Slot Bookings ({dashboardState.office_appointments.length})
                  </h3>
                  {dashboardState.office_appointments.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D1D5DB] py-8 text-center text-xs text-[#6B7280]">
                      No slots booked yet. Open AI Assistant or click Simulate Full Call.
                    </div>
                  ) : (
                    dashboardState.office_appointments.map((ap) => (
                      <div
                        key={ap.id || ap.booking_id}
                        className="rounded-xl border border-[#E5E7EB] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E3A5F]">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[#1E3A5F]">
                                {ap.booking_id}
                              </span>
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                Simulated / Prototype
                              </span>
                            </div>
                            <p className="mt-0.5 text-sm font-semibold text-[#111827] truncate">
                              {ap.service_type} — {ap.citizen_name}
                            </p>
                            <p className="text-xs text-[#6B7280] truncate">
                              {ap.office_name} ({ap.office_type}) · {ap.slot_time} · {ap.phone}
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-amber-700">
                              {ap.status}
                            </p>
                          </div>
                        </div>
                        <span className="self-start sm:self-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                          {ap.whatsapp_sent ? 'WhatsApp Sent' : 'Pass Logged'}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {/* Grievances with Officer Review Controls */}
                <div className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Rejection Grievances ({dashboardState.grievances.length})
                  </h3>
                  {dashboardState.grievances.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D1D5DB] py-8 text-center text-xs text-[#6B7280]">
                      No rejection grievances drafted yet.
                    </div>
                  ) : (
                    dashboardState.grievances.map((g) => {
                      const isOpen = expandedGrievanceId === g.id;
                      const approved = g.status === 'Approved';
                      return (
                        <div
                          key={g.id}
                          className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden"
                        >
                          <div className="p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-[#111827]">
                                    {g.citizen_name} — {g.scheme_name}
                                  </span>
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                    Simulated / Prototype
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-[#6B7280]">
                                  Rejection reason: {g.rejection_reason}
                                </p>
                              </div>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  approved
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-700'
                                }`}
                              >
                                {g.status}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateGrievanceStatus(g.id, 'Approved')}
                                disabled={approved}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 transition disabled:opacity-40"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateGrievanceStatus(g.id, 'Under Review')
                                }
                                disabled={g.status === 'Under Review'}
                                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] transition disabled:opacity-40"
                              >
                                Mark Under Review
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedGrievanceId(isOpen ? null : g.id)
                                }
                                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline"
                              >
                                {isOpen ? 'Hide Draft' : 'View Draft'}
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition ${
                                    isOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                          {isOpen && (
                            <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] p-4">
                              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#374151] rounded-lg border border-[#E5E7EB] bg-white p-3">
                                {g.draft_text}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {activeView === 'profile' && (
              <section className="portal-card rounded-2xl p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-[17px] font-semibold text-[#111827]">
                    {t.familyProfileTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Connected households, citizens, and eligible scheme checklists from Supabase.
                  </p>
                </div>

                {familyGraph.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D1D5DB] py-10 text-center text-sm text-[#6B7280]">
                    No family profile records yet. Run an eligibility check via voice or Simulate Full Call.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {familyGraph.map((family) => (
                      <div
                        key={family.key}
                        className="rounded-xl border border-[#E5E7EB] bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#111827]">
                              {family.citizen_name}
                              {family.citizen_age ? ` · Age ${family.citizen_age}` : ''}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#6B7280]">
                              <MapPin className="h-3.5 w-3.5 text-[#1E3A5F]" />
                              {family.village_or_ward}, {family.district}
                            </p>
                          </div>
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-medium text-amber-800">
                            Simulated / Prototype
                          </span>
                        </div>

                        <div className="mt-3 ml-2 border-l-2 border-emerald-200 pl-4 space-y-2.5">
                          {family.checks.map((c) => (
                            <div
                              key={c.id}
                              className="relative rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3"
                            >
                              <span className="absolute -left-[21px] top-4 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#111827]">
                                  {c.scheme_name || c.scheme_code}
                                </span>
                                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                  {c.eligible ? 'Eligible' : 'Review'}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#6B7280]">
                                {c.matched_reason}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* RIGHT COLUMN (~32%, Stacked White Cards) */}
          <div className="space-y-5 min-w-0">
            {/* 1. Recent Notifications */}
            <section ref={notificationsRef} className="portal-card rounded-2xl p-5">
              <h2 className="text-[15px] font-semibold text-[#111827]">
                {t.recentNotifications}
              </h2>
              <div className="mt-4 space-y-4">
                {notifications.map((n) => (
                  <div key={n.id} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.dot}`}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#111827] leading-snug">
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B7280] leading-snug">
                        {n.body}
                      </p>
                      <p className="mt-1 text-[11px] text-[#9CA3AF]">{n.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Application & Slot Status */}
            <section className="portal-card rounded-2xl p-5">
              <h2 className="text-[15px] font-semibold text-[#111827]">
                {t.applicationStatus}
              </h2>

              <div className="mt-4 space-y-3.5">
                {statusItems.length === 0 ? (
                  <p className="text-xs leading-relaxed text-[#6B7280]">
                    No active bookings or grievances yet. Book a Sachivalayam/MeeSeva slot
                    via the AI Assistant.
                  </p>
                ) : (
                  statusItems.map((item) => (
                    <div key={item.id} className="flex items-start gap-2.5">
                      {item.icon === 'approved' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : item.icon === 'pending' ? (
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F]" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#111827] truncate">
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold lowercase ${
                              item.pill === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.pill === 'pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-[#EFF6FF] text-[#1E3A5F] border border-[#BFDBFE]'
                            }`}
                          >
                            {item.pillLabel}
                          </span>
                          <span className="font-mono text-[11px] text-[#6B7280]">
                            {item.ref}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-4 border-t border-[#E5E7EB] pt-3 text-center">
                <button
                  type="button"
                  onClick={() => setActiveView('applications')}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline"
                >
                  {t.viewAllApplications}
                </button>
              </div>
            </section>

            {/* 3. Help & Support */}
            <section className="portal-card rounded-2xl p-5">
              <h2 className="text-[15px] font-semibold text-[#111827]">
                {t.helpSupport}
              </h2>
              <div className="mt-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleStartCall}
                  className="flex h-10 w-full items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] hover:border-[#1E3A5F]/40 hover:bg-[#F9FAFB] transition"
                >
                  <Phone className="h-4 w-4 text-[#1E3A5F]" />
                  <span>{t.callHelpline}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAssistantOpen(true)}
                  className="flex h-10 w-full items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] hover:border-[#1E3A5F]/40 hover:bg-[#F9FAFB] transition"
                >
                  <MessageSquare className="h-4 w-4 text-[#1E3A5F]" />
                  <span>{t.chatAssistant}</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Scheme Detail & Document Checklist Modal */}
      <SchemeDetailModal
        scheme={selectedScheme}
        onClose={() => setSelectedScheme(null)}
        onBookSlot={handleBookFromScheme}
      />

      {/* Floating Voice Call, Simulate Full Call, Transcript & Activity Drawer */}
      <VoiceAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        orbState={orbState}
        orbSubtitle={orbSubtitle}
        isCallActive={isCallActive}
        isConnecting={isConnecting}
        isMuted={micMuted}
        isSimulating={isSimulating}
        demoCallActive={demoCallActive}
        isLiveConnected={isLiveConnected}
        transcript={transcript}
        activity={dashboardState.activity}
        onStartCall={handleStartCall}
        onEndCall={handleEndCall}
        onToggleMute={() => setMicMuted((m) => !m)}
        onSimulateCall={handleSimulateFullCall}
        onDemoQuickTool={handleDemoQuickTool}
      />

      {/* Compact floating launcher pill when drawer is closed */}
      {!assistantOpen && (
        <button
          type="button"
          onClick={() => setAssistantOpen(true)}
          className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2.5 rounded-full bg-[#1E3A5F] px-5 text-xs font-semibold text-white shadow-lg hover:bg-[#162C48] transition"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isCallActive ? 'bg-emerald-400 animate-pulse' : 'bg-sky-300'
            }`}
          />
          <Mic className="h-4 w-4" />
          <span>{isCallActive ? 'Call Active · Open' : 'Sahayak AI'}</span>
        </button>
      )}
    </div>
  );
}
