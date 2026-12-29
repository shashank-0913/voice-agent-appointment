import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConversation } from '@elevenlabs/react';
import { ELEVENLABS_AGENT_ID } from './config/agent';
import {
  fetchServerState,
  fetchSignedUrl,
  invokeAgentTool,
  patchGrievanceStatus,
  resetAllState,
} from './lib/api';
import { buildSahayakSimulationScript } from './lib/demoEngine';
import {
  isRealtimeConfigured,
  subscribeToOfficerDashboard,
} from './lib/supabaseClient';
import { Header } from './components/Header';
import { ScamAlertBanner } from './components/ScamAlertBanner';
import { VoiceOrb } from './components/VoiceOrb';
import { CallControls } from './components/CallControls';
import { TranscriptDrawer } from './components/TranscriptDrawer';
import { SidePanel } from './components/SidePanel';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeTranscriptId() {
  return `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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

export default function App() {
  // Light / Dark theme toggle
  const [theme, setTheme] = useState(() => {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sahayak-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Dashboard state synced via Supabase Realtime + Express API
  const [dashboardState, setDashboardState] = useState(EMPTY_STATE);
  const stateRef = useRef(dashboardState);
  useEffect(() => {
    stateRef.current = dashboardState;
  }, [dashboardState]);

  const [syncStatus, setSyncStatus] = useState(
    isRealtimeConfigured ? 'realtime-live' : 'api-poll'
  );
  const [activeTab, setActiveTab] = useState('welfare');
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState([]);

  // Call, orb, transcript, simulator states
  const [demoCallActive, setDemoCallActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [overrideOrbState, setOverrideOrbState] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcript, setTranscript] = useState([]);
  const simAbortRef = useRef(false);

  const appendTranscript = useCallback((entry) => {
    setTranscript((prev) => [
      ...prev,
      {
        id: makeTranscriptId(),
        timestamp: new Date().toISOString(),
        ...entry,
      },
    ]);
  }, []);

  const refreshState = useCallback(async () => {
    const res = await fetchServerState();
    if (res.ok && res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
      if (!isRealtimeConfigured) {
        setSyncStatus('api-poll');
      }
    } else if (!res.backendOnline) {
      setSyncStatus('local-demo');
    }
  }, []);

  // Initial load + Supabase Realtime subscription (with graceful API poll fallback)
  useEffect(() => {
    refreshState();

    const unsubscribe = subscribeToOfficerDashboard(
      () => {
        refreshState();
      },
      (status) => setSyncStatus(status)
    );

    const pollInterval = setInterval(() => {
      if (!isRealtimeConfigured) {
        refreshState();
      }
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [refreshState]);

  // Shared tool runner wired to POST /api/agent/tool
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

      if (options.focusTab) {
        setActiveTab(options.focusTab);
      }

      if (!options.keepOrb) setOverrideOrbState(null);
      return response;
    },
    [appendTranscript]
  );

  // Wire all 5 ElevenLabs Sahayak AI clientTools
  const clientTools = useMemo(
    () => ({
      check_scheme_eligibility: async (args) => {
        const res = await runTool('check_scheme_eligibility', args || {}, 'live', {
          focusTab: 'welfare',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      draft_rejection_grievance: async (args) => {
        const res = await runTool('draft_rejection_grievance', args || {}, 'live', {
          focusTab: 'grievances',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      check_available_slots: async (args) => {
        const res = await runTool('check_available_slots', args || {}, 'live', {
          focusTab: 'slots',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      book_office_slot: async (args) => {
        const res = await runTool('book_office_slot', args || {}, 'live', {
          focusTab: 'slots',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      trigger_scam_alert: async (args) => {
        const res = await runTool('trigger_scam_alert', args || {}, 'live', {
          focusTab: 'activity',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
    }),
    [runTool]
  );

  // @elevenlabs/react hook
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
      setStatusNote('Voice connection issue — Demo Mode & Simulator remain ready.');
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
      return lastSpoken?.text || (conversation.isSpeaking ? 'Sahayak AI is speaking…' : 'Listening…');
    }
    if (demoCallActive) {
      return (
        statusNote ||
        'Demo call active — tap any welfare tool chip below without spending credits.'
      );
    }
    return (
      statusNote ||
      'Start a Telugu/Tenglish voice call with Sahayak AI, or run the 5-tool welfare simulation.'
    );
  }, [transcript, isSimulating, isLiveConnected, conversation.isSpeaking, demoCallActive, statusNote]);

  // Start Call (ElevenLabs Live with Demo Fallback)
  const handleStartCall = useCallback(async () => {
    setIsConnecting(true);
    setStatusNote('Connecting to Sahayak AI…');

    const signedRes = await fetchSignedUrl();

    if (signedRes.signedUrl) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ signedUrl: signedRes.signedUrl });
        setTranscriptOpen(true);
        return;
      } catch (err) {
        console.warn('[StartCall] Signed URL session failed:', err);
      }
    }

    if (ELEVENLABS_AGENT_ID) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ agentId: ELEVENLABS_AGENT_ID });
        setTranscriptOpen(true);
        return;
      } catch (err) {
        console.warn('[StartCall] Public agent session failed:', err);
      }
    }

    // Graceful Demo Fallback
    setDemoCallActive(true);
    setIsConnecting(false);
    setMicMuted(false);
    setOverrideOrbState('speaking');
    setTranscriptOpen(true);
    setStatusNote(
      signedRes.message ||
        'Demo Mode active — test all 5 Sahayak AI tools below without spending credits.'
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
            village_or_ward: 'Seethammadhara Ward #42',
            district: 'Visakhapatnam',
          },
          'demo',
          { focusTab: 'welfare', keepOrb: true }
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
          { focusTab: 'grievances', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Drafted grievance.' });
      } else if (action === 'slots') {
        appendTranscript({ role: 'user', text: 'Check MeeSeva and Sachivalayam slots.' });
        const res = await runTool(
          'check_available_slots',
          { office_type: 'MeeSeva', service_type: 'SADAREM Slot Registration' },
          'demo',
          { focusTab: 'slots', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Checked office slots.' });
      } else if (action === 'book') {
        appendTranscript({ role: 'user', text: 'Book 10:30 AM at Ward Sachivalayam #42.' });
        const res = await runTool(
          'book_office_slot',
          {
            citizen_name: 'Lakshmi Devi',
            phone: '9390836669',
            office_type: 'Grama/Ward Sachivalayam',
            office_name: 'Ward Sachivalayam #42 — Seethammadhara',
            service_type: 'NTR Bharosa Pension Application',
            slot_time: '10:30 AM',
          },
          'demo',
          { focusTab: 'slots', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Booked prototype slot.' });
      } else if (action === 'scam') {
        appendTranscript({
          role: 'user',
          text: 'Someone asked for my OTP saying my pension will be blocked!',
        });
        const res = await runTool(
          'trigger_scam_alert',
          {
            caller_name: 'Lakshmi Devi',
            family_phone: '9390836669',
            scam_summary: 'Caller demanded OTP and ₹500 fee citing fake pension freeze.',
          },
          'demo',
          { focusTab: 'activity', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({ role: 'agent', text: res.result?.summary || 'Scam alert triggered.' });
      }

      setTimeout(() => {
        setOverrideOrbState((cur) => (cur === 'speaking' ? null : cur));
      }, 1100);
    },
    [appendTranscript, runTool]
  );

  // Full 5-tool Sahayak AI Telugu/Tenglish Simulation
  const handleSimulateFullCall = useCallback(async () => {
    simAbortRef.current = false;
    setIsSimulating(true);
    setTranscriptOpen(true);
    setActiveTab('welfare');
    setStatusNote('Running full 5-tool Sahayak AI welfare simulation…');

    const steps = buildSahayakSimulationScript();
    const ctx = {
      chosenSlot: '10:30 AM',
      bookingId: 'SHY-1042',
    };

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
            focusTab: step.targetTab,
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
        setStatusNote('Simulation complete — all 5 Sahayak AI tools updated the Officer Dashboard live.');
      }
    } finally {
      setIsSimulating(false);
      setOverrideOrbState(null);
    }
  }, [appendTranscript, runTool]);

  const handleUpdateGrievanceStatus = useCallback(async (id, status) => {
    const res = await patchGrievanceStatus(id, status, stateRef.current);
    if (res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
    }
  }, []);

  const handleReset = useCallback(async () => {
    const res = await resetAllState();
    setDashboardState(EMPTY_STATE);
    if (res.state) {
      setDashboardState((prev) => mergeServerState(prev, res.state));
    }
    setTranscript([]);
    setAcknowledgedAlertIds([]);
    setActiveTab('welfare');
    setStatusNote('Cleared prototype records.');
  }, []);

  const hasData =
    dashboardState.scam_alerts.length > 0 ||
    dashboardState.eligibility_checks.length > 0 ||
    dashboardState.grievances.length > 0 ||
    dashboardState.office_appointments.length > 0 ||
    dashboardState.activity.length > 0 ||
    transcript.length > 0;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] lg:overflow-hidden">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        mode={isLiveConnected ? 'live' : 'demo'}
        syncStatus={syncStatus}
        isSimulating={isSimulating}
        onReset={handleReset}
        hasData={hasData}
      />

      {/* Prominent Red Scam Alert Banner across top */}
      <ScamAlertBanner
        alerts={dashboardState.scam_alerts}
        acknowledgedIds={acknowledgedAlertIds}
        onAcknowledge={(id) =>
          setAcknowledgedAlertIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
        }
      />

      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_460px] xl:grid-cols-[1fr_490px]">
        {/* Left Voice Stage */}
        <section className="relative flex flex-col min-h-[520px] lg:min-h-0 stage-grid overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
            <VoiceOrb
              state={orbState}
              subtitle={orbSubtitle}
              isMuted={micMuted}
            />

            <div className="mt-7 w-full max-w-xl">
              <CallControls
                isCallActive={isCallActive}
                isConnecting={isConnecting}
                isMuted={micMuted}
                isSimulating={isSimulating}
                transcriptOpen={transcriptOpen}
                transcriptCount={transcript.length}
                onStartCall={handleStartCall}
                onEndCall={handleEndCall}
                onToggleMute={() => setMicMuted((m) => !m)}
                onSimulateCall={handleSimulateFullCall}
                onToggleTranscript={() => setTranscriptOpen((o) => !o)}
              />

              {/* Demo Mode quick-test chips for all 5 Sahayak AI tools */}
              {demoCallActive && !isLiveConnected && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 animate-fade-in">
                  {[
                    { id: 'eligibility', label: 'Check eligibility' },
                    { id: 'grievance', label: 'Draft grievance' },
                    { id: 'slots', label: 'MeeSeva slots' },
                    { id: 'book', label: 'Book SHY slot' },
                    { id: 'scam', label: 'Trigger scam alert' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => handleDemoQuickTool(chip.id)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        chip.id === 'scam'
                          ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20'
                          : 'border-[var(--border-strong)] bg-[var(--surface)]/90 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-indigo-400/50'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <TranscriptDrawer
            open={transcriptOpen}
            messages={transcript}
            onClose={() => setTranscriptOpen(false)}
            onClear={() => setTranscript([])}
          />
        </section>

        {/* Right Officer / Volunteer Dashboard */}
        <SidePanel
          activeTab={activeTab}
          onTabChange={setActiveTab}
          eligibilityChecks={dashboardState.eligibility_checks}
          grievances={dashboardState.grievances}
          officeAppointments={dashboardState.office_appointments}
          activity={dashboardState.activity}
          scamAlertsCount={dashboardState.scam_alerts.length}
          onUpdateGrievanceStatus={handleUpdateGrievanceStatus}
        />
      </main>
    </div>
  );
}
