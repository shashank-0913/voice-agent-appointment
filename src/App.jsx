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
  patchGrievanceStatus,
  resetAllState,
  sendCitizenSummary,
  confirmSlotBookingWhatsApp,
} from './lib/api';
import { buildSahayakSimulationScript } from './lib/demoEngine';
import { DEFAULT_SCHEMES, UI_COPY } from './lib/i18n';
import {
  isRealtimeConfigured,
  subscribeToOfficerDashboard,
  supabaseClient,
} from './lib/supabaseClient';
import { PortalHeader } from './components/PortalHeader';
import { ScamAlertBanner } from './components/ScamAlertBanner';
import { SchemeDetailModal } from './components/SchemeDetailModal';
import { VoiceAssistantDrawer } from './components/VoiceAssistantDrawer';
import { LoginGate } from './components/LoginGate';
import { SahayaDashboard } from './components/SahayaDashboard';
import { LiveApplicationFormDrawer } from './components/LiveApplicationFormDrawer';
import { WaveformBackground } from './components/WaveformBackground';
import {
  clearSavedSession,
  loadSavedSession,
  saveSession,
} from './lib/identity';
import { createSpeechRecognizer, speakTelugu, stopSpeaking } from './lib/speech';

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
  call_logs: [],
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
    call_logs: incoming.call_logs || [],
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

  // Citizen-only routing: / -> Citizen Login (or /portal if logged in), /portal -> Sahaya Dashboard
  useEffect(() => {
    if (session && (pathname === '/' || pathname === '/login')) {
      navigate('/portal', { replace: true });
    } else if (!session && pathname !== '/') {
      navigate('/', { replace: true });
    } else if (session && pathname !== '/portal') {
      navigate('/portal', { replace: true });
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
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const [formDrawerOpen, setFormDrawerOpen] = useState(false);
  const [applicationForm, setApplicationForm] = useState({
    scheme_name: '',
    full_name: '',
    age: '',
    gender: '',
    phone: '',
    village_or_ward: '',
    district: '',
    annual_income: '',
    ration_card_type: '',
    bank_account_last4: '',
  });
  const [highlightedFields, setHighlightedFields] = useState([]);
  const simAbortRef = useRef(false);

  const appendTranscript = useCallback((entry) => {
    setTranscript((prev) => [
      ...prev,
      { id: makeTranscriptId(), timestamp: new Date().toISOString(), ...entry },
    ]);
  }, []);

  // Load latest ExoCall call.analyzed transcript & listen live via Supabase Realtime
  const isCallActiveRef = useRef(false);
  const isSimulatingRef = useRef(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    function applyTranscriptRecord(data) {
      if (!data?.transcript || isCallActiveRef.current || isSimulatingRef.current) return;
      try {
        const parsed =
          typeof data.transcript === 'string'
            ? JSON.parse(data.transcript)
            : data.transcript;

        if (Array.isArray(parsed) && parsed.length > 0) {
          const formatted = parsed
            .map((msg, i) => ({
              id: `exo_${data.id || 'latest'}_${i}`,
              role:
                msg.role === 'agent' || msg.role === 'assistant' ? 'agent' : 'user',
              text: msg.text || msg.content || msg.message || '',
              timestamp: msg.timestamp || data.created_at || new Date().toISOString(),
            }))
            .filter((m) => m.text);
          if (formatted.length > 0 && !cancelled) {
            setTranscript(formatted);
          }
        }
      } catch (e) {
        // Fallback if transcript is plain text rather than a JSON array
        if (typeof data.transcript === 'string' && data.transcript.trim() && !cancelled) {
          setTranscript([
            {
              id: `exo_${data.id || 'latest'}_0`,
              role: 'agent',
              text: data.transcript.trim(),
              timestamp: data.created_at || new Date().toISOString(),
            },
          ]);
        } else {
          console.error('Failed to parse transcript:', e);
        }
      }
    }

    async function loadLatestTranscript() {
      if (supabaseClient) {
        try {
          const { data, error } = await supabaseClient
            .from('call_logs')
            .select('id, transcript, created_at, phone, scheme_name')
            .eq('event', 'call.analyzed')
            .not('transcript', 'is', null)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          if (!error && data?.transcript) {
            applyTranscriptRecord(data);
            return;
          }
        } catch (err) {
          console.warn('Supabase transcript load skipped:', err?.message || err);
        }
      }

      // Graceful backend API fallback when browser anon key isn't configured
      try {
        const res = await fetch('/api/transcript/latest');
        if (!res.ok) return;
        const json = await res.json();
        if (json?.transcript) {
          applyTranscriptRecord(json.transcript);
        }
      } catch {
        // Ignore offline API errors
      }
    }

    loadLatestTranscript();

    if (!supabaseClient) return () => { cancelled = true; };

    const channel = supabaseClient
      .channel('live-transcript-feed')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_logs',
          filter: 'event=eq.call.analyzed',
        },
        () => loadLatestTranscript()
      )
      .subscribe();

    return () => {
      cancelled = true;
      try {
        supabaseClient.removeChannel(channel);
      } catch {
        // Ignore cleanup errors
      }
    };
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
      fill_scheme_application_form: async (args = {}) => {
        const allowedKeys = [
          'scheme_name',
          'full_name',
          'age',
          'gender',
          'phone',
          'village_or_ward',
          'district',
          'annual_income',
          'ration_card_type',
          'bank_account_last4',
        ];
        const updates = {};
        const updatedKeys = [];
        for (const key of allowedKeys) {
          const val = args[key];
          if (val !== undefined && val !== null && String(val).trim() !== '') {
            // Safety guard: never store more than 4 trailing digits for bank_account_last4
            updates[key] =
              key === 'bank_account_last4' && /\d{5,}/.test(String(val))
                ? `Ending in ${String(val).replace(/\D/g, '').slice(-4)}`
                : String(val).trim();
            updatedKeys.push(key);
          }
        }

        if (updatedKeys.length > 0) {
          setApplicationForm((prev) => ({ ...prev, ...updates }));
          setHighlightedFields(updatedKeys);
          setFormDrawerOpen(true);
          setTimeout(() => {
            setHighlightedFields((cur) =>
              cur.filter((k) => !updatedKeys.includes(k))
            );
          }, 2200);
        } else {
          setFormDrawerOpen(true);
        }

        appendTranscript({ role: 'tool', tool: 'fill_scheme_application_form' });
        setDashboardState((prev) => ({
          ...prev,
          activity: [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              agent: 'Eligibility Agent',
              toolName: 'fill_scheme_application_form',
              tool: 'fill_scheme_application_form',
              status: 'success',
              source: 'live',
              timestamp: new Date().toISOString(),
              durationMs: 2,
              args: updates,
              result: {
                updated_fields: updatedKeys,
                summary: updatedKeys.length
                  ? `Updated on-screen form: ${updatedKeys.join(', ')}.`
                  : 'Opened live application form.',
              },
            },
            ...prev.activity,
          ],
        }));

        return updatedKeys.length
          ? `Updated form fields: ${updatedKeys.join(', ')}. Continue asking for the next missing detail.`
          : 'Application form opened on screen.';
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
      send_slot_booking_whatsapp: async (args = {}) => {
        setOverrideOrbState('thinking');
        appendTranscript({ role: 'tool', tool: 'send_slot_booking_whatsapp' });

        const res = await confirmSlotBookingWhatsApp({
          phone: args.phone || verifiedPhone,
          citizen_name: args.citizen_name || session?.full_name || 'Citizen',
          scheme_name: args.scheme_name || 'Welfare Service',
          center_name: args.center_name || 'Grama/Ward Sachivalayam',
          slot_date: args.slot_date || new Date().toISOString().slice(0, 10),
          slot_time: args.slot_time || '10:30 AM',
          booking_id: args.booking_id,
        });

        setOverrideOrbState(null);

        if (!res.ok) {
          const msg = `I could not confirm the slot booking: ${res.error}`;
          appendTranscript({ role: 'agent', text: msg });
          return msg;
        }

        if (res.state) {
          setDashboardState((prev) => mergeServerState(prev, res.state));
        }

        const spoken = res.whatsapp_sent
          ? `Slot booked with token ${res.booking_id} and WhatsApp confirmation sent to ${res.sent_to}.`
          : `Slot booked with token ${res.booking_id} for ${res.sent_to}. WhatsApp delivery status: ${res.meta_response?.error?.message || res.meta_response?.error || 'pending sandbox setup'}.`;

        setBookingConfirmation({
          booking_id: res.booking_id,
          sent_to: res.sent_to,
          whatsapp_sent: Boolean(res.whatsapp_sent),
          scheme_name: args.scheme_name || 'Welfare Service',
          center_name: args.center_name || 'Grama/Ward Sachivalayam',
          slot_date: args.slot_date || new Date().toISOString().slice(0, 10),
          slot_time: args.slot_time || '10:30 AM',
          timestamp: Date.now(),
        });

        appendTranscript({ role: 'agent', text: spoken });
        return spoken;
      },
      trigger_scam_alert: async (args) => {
        const res = await runTool('trigger_scam_alert', args || {}, 'live');
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
    }),
    [runTool, verifiedPhone, session, appendTranscript]
  );

  // @elevenlabs/react conversation hook
  const conversation = useConversation({
    micMuted,
    clientTools,
    onConnect: () => {
      setDemoCallActive(false);
      setIsConnecting(false);
      setOverrideOrbState(null);
      setStatusNote("Connected to Your'sమిత్ర voice agent.");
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

  useEffect(() => {
    isCallActiveRef.current = isCallActive;
  }, [isCallActive]);

  useEffect(() => {
    isSimulatingRef.current = isSimulating;
  }, [isSimulating]);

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
        (conversation.isSpeaking ? "Your'sమిత్ర is speaking…" : 'Listening to your voice…')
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
    setStatusNote("Connecting to Your'sమిత్ర…");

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

    // Graceful Demo Fallback + browser SpeechRecognition listener
    setDemoCallActive(true);
    setIsConnecting(false);
    setMicMuted(false);
    setOverrideOrbState('speaking');
    setStatusNote(
      signedRes.message ||
        "Demo Mode active — test all Your'sమిత్ర tools without spending credits."
    );
    const demoGreeting =
      "Namaskaram! Nenu Your'sమిత్ర. Meeku schemes eligibility, slot booking, grievance draft, ledha scam help kavala?";
    appendTranscript({
      role: 'agent',
      text: demoGreeting,
    });
    speakTelugu(demoGreeting);

    // Start local SpeechRecognition loop (auto-restarts while call is active)
    if (!recognitionRef.current) {
      const recognizer = createSpeechRecognizer({
        lang: 'te-IN',
        isCallActiveRef,
        onResult: (spokenText) => {
          appendTranscript({ role: 'user', text: spokenText });
        },
      });
      if (recognizer) {
        recognitionRef.current = recognizer;
        isCallActiveRef.current = true;
        try {
          recognizer.start();
        } catch {
          // Ignore start errors when mic permission denied
        }
      }
    }

    setTimeout(() => {
      setOverrideOrbState((cur) => (cur === 'speaking' ? 'listening' : cur));
    }, 1000);
  }, [appendTranscript, conversation]);

  const handleEndCall = useCallback(async () => {
    simAbortRef.current = true;
    isCallActiveRef.current = false;
    setIsSimulating(false);
    setOverrideOrbState(null);
    setMicMuted(false);
    stopSpeaking();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }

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
    setStatusNote("Running full Your'sమిత్ర simulation…");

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
      const saved = saveSession(nextSession);
      setSession(saved);
      refreshState();
      navigate('/portal', { replace: true });
    },
    [refreshState, navigate]
  );

  const handleLogout = useCallback(async () => {
    simAbortRef.current = true;
    setIsSimulating(false);
    setAssistantOpen(false);
    setFormDrawerOpen(false);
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

  // No valid citizen session -> always show Citizen Login at /
  if (!session) {
    return (
      <div className="relative min-h-screen">
        <WaveformBackground />
        <div className="relative z-10">
          <LoginGate onVerified={handleVerifiedCitizenLogin} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <WaveformBackground />
      <div className="relative z-10">
      <SahayaDashboard
        session={session}
        dashboardState={dashboardState}
        orbState={orbState}
        orbSubtitle={orbSubtitle}
        isCallActive={isCallActive}
        isConnecting={isConnecting}
        isMuted={micMuted}
        isSimulating={isSimulating}
        acknowledgedAlertIds={acknowledgedAlertIds}
        onAcknowledgeAlert={(id) =>
          setAcknowledgedAlertIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
        onToggleVoice={isCallActive ? handleEndCall : handleStartCall}
        onOpenAssistant={() => setAssistantOpen(true)}
        onBookOfficeSlot={async (payload) =>
          runTool('book_office_slot', payload, 'live')
        }
        onStartApplicationForm={(scheme) => {
          const name = scheme?.title?.en || scheme?.name || '';
          setApplicationForm((prev) => ({
            ...prev,
            scheme_name: name,
            phone: prev.phone || session?.phone || '',
          }));
          setHighlightedFields(['scheme_name']);
          setFormDrawerOpen(true);
          setTimeout(() => {
            setHighlightedFields((cur) => cur.filter((k) => k !== 'scheme_name'));
          }, 2200);
        }}
        onSendSummary={sendCitizenSummary}
        bookingConfirmation={bookingConfirmation}
        onDismissBookingConfirmation={() => setBookingConfirmation(null)}
        onLogout={handleLogout}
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

      {/* Live Voice-Filled Scheme Application Form Drawer */}
      <LiveApplicationFormDrawer
        open={formDrawerOpen}
        formData={applicationForm}
        highlightedFields={highlightedFields}
        onChangeField={(key, val) =>
          setApplicationForm((prev) => ({ ...prev, [key]: val }))
        }
        onConfirmAndBook={async (payload) => {
          const res = await confirmSlotBookingWhatsApp(payload);
          if (res.ok) {
            if (res.state) {
              setDashboardState((prev) => mergeServerState(prev, res.state));
            }
            setBookingConfirmation({
              booking_id: res.booking_id,
              sent_to: res.sent_to,
              whatsapp_sent: Boolean(res.whatsapp_sent),
              scheme_name: payload.scheme_name,
              center_name: payload.center_name,
              slot_date: payload.slot_date,
              slot_time: payload.slot_time,
              timestamp: Date.now(),
            });
            setFormDrawerOpen(false);
          }
        }}
        onClose={() => setFormDrawerOpen(false)}
      />

      {/* Compact floating launcher pills when drawers are closed */}
      {!formDrawerOpen && (
        <button
          type="button"
          onClick={() => setFormDrawerOpen(true)}
          className="fixed bottom-5 left-5 z-30 inline-flex h-10 items-center gap-2 rounded-full border border-[#BFDBFE] bg-white px-4 text-xs font-semibold text-[#0B3B8C] shadow-md hover:bg-[#EFF6FF] transition"
        >
          <span>Live Application Form</span>
        </button>
      )}
      {!assistantOpen && (
        <button
          type="button"
          onClick={() => setAssistantOpen(true)}
          className="fixed bottom-5 right-5 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-[#0B3B8C] px-4 text-xs font-semibold text-white shadow-lg hover:bg-[#1D4ED8] transition"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isCallActive ? 'bg-emerald-400 animate-pulse' : 'bg-sky-300'
            }`}
          />
          <Mic className="h-3.5 w-3.5" />
          <span>{isCallActive ? 'Call Active · Transcript' : "Your'sమిత్ర AI"}</span>
        </button>
      )}
      </div>
    </div>
  );
}
