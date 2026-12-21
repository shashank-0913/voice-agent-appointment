import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConversation } from '@elevenlabs/react';
import { ELEVENLABS_AGENT_ID } from './config/agent';
import {
  cancelBookingById,
  fetchServerState,
  fetchSignedUrl,
  invokeAgentTool,
  resetAllState,
} from './lib/api';
import {
  buildSimulationScript,
  getNextOpenDateISO,
  getNextOpenDayLabel,
} from './lib/demoEngine';
import { Header } from './components/Header';
import { VoiceOrb } from './components/VoiceOrb';
import { CallControls } from './components/CallControls';
import { TranscriptDrawer } from './components/TranscriptDrawer';
import { SidePanel } from './components/SidePanel';
import { HandoffCard } from './components/HandoffCard';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeTranscriptId() {
  return `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const EMPTY_STATE = {
  bookings: [],
  feedback: [],
  activity: [],
};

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
      localStorage.setItem('aura-theme', theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  // Dashboard data synced with Express server (with local demo fallback)
  const [dashboardState, setDashboardState] = useState(EMPTY_STATE);
  const stateRef = useRef(dashboardState);
  useEffect(() => {
    stateRef.current = dashboardState;
  }, [dashboardState]);

  const [backendOnline, setBackendOnline] = useState(true);
  const [activeTab, setActiveTab] = useState('activity');

  // Call, orb, transcript, and fallback states
  const [mode, setMode] = useState('demo'); // 'live' | 'demo'
  const [demoCallActive, setDemoCallActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [overrideOrbState, setOverrideOrbState] = useState(null); // null | 'idle' | 'listening' | 'thinking' | 'speaking'
  const [statusNote, setStatusNote] = useState('');
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcript, setTranscript] = useState([]);
  const [handoff, setHandoff] = useState(null);
  const simRunCountRef = useRef(0);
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

  // Load initial server state on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetchServerState();
      if (cancelled) return;
      setBackendOnline(res.backendOnline);
      if (res.ok && res.state) {
        setDashboardState({
          bookings: res.state.bookings || [],
          feedback: res.state.feedback || [],
          activity: res.state.activity || [],
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Shared tool executor calling POST /api/agent/tool with { toolName, args } and updating dashboard state live
  const runTool = useCallback(
    async (toolName, args = {}, source = 'live', options = {}) => {
      const prevOrb = options.keepOrb ? null : 'thinking';
      if (prevOrb) setOverrideOrbState('thinking');

      appendTranscript({ role: 'tool', tool: toolName });

      const response = await invokeAgentTool({
        toolName,
        args,
        source,
        currentState: stateRef.current,
      });

      setBackendOnline(response.backendOnline);

      const logEntry = response.log || response.activity;
      if (response.state) {
        setDashboardState({
          bookings: response.state.bookings || [],
          feedback: response.state.feedback || [],
          activity: response.state.activity || [],
        });
      } else if (logEntry) {
        setDashboardState((prev) => ({
          ...prev,
          activity: [logEntry, ...prev.activity],
        }));
      }

      if (options.focusTab) {
        setActiveTab(options.focusTab);
      }

      if (toolName === 'transfer_to_human' && response.ok && response.result) {
        setHandoff(response.result);
      }

      if (!options.keepOrb) {
        setOverrideOrbState(null);
      }

      return response;
    },
    [appendTranscript]
  );

  // Wire ElevenLabs clientTools to POST /api/agent/tool
  const clientTools = useMemo(
    () => ({
      get_business_timings: async (args) => {
        const res = await runTool('get_business_timings', args || {}, 'live', {
          focusTab: 'activity',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      check_available_slots: async (args) => {
        const res = await runTool('check_available_slots', args || {}, 'live', {
          focusTab: 'activity',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      book_appointment: async (args) => {
        const res = await runTool('book_appointment', args || {}, 'live', {
          focusTab: 'bookings',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      collect_feedback: async (args) => {
        const res = await runTool('collect_feedback', args || {}, 'live', {
          focusTab: 'feedback',
        });
        return JSON.stringify(res.ok ? res.result : { error: res.error });
      },
      transfer_to_human: async (args) => {
        const res = await runTool('transfer_to_human', args || {}, 'live', {
          focusTab: 'activity',
        });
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
      setMode('live');
      setDemoCallActive(false);
      setIsConnecting(false);
      setOverrideOrbState(null);
      setStatusNote('Connected to ElevenLabs agent.');
    },
    onDisconnect: () => {
      setMode('demo');
      setIsConnecting(false);
      setOverrideOrbState(null);
      setMicMuted(false);
      setStatusNote('Call ended.');
    },
    onError: (err) => {
      console.error('[ElevenLabs]', err);
      setIsConnecting(false);
      setOverrideOrbState(null);
      setStatusNote('Voice connection issue — you can still use Demo Mode or Simulate Full Call.');
    },
    onMessage: (message) => {
      if (!message?.message) return;
      const role = message.source === 'user' ? 'user' : 'agent';
      appendTranscript({ role, text: message.message });
    },
    onModeChange: ({ mode: nextMode }) => {
      if (nextMode === 'speaking') {
        setOverrideOrbState('speaking');
      } else if (nextMode === 'listening') {
        setOverrideOrbState('listening');
      }
    },
  });

  const isLiveConnected = conversation.status === 'connected';
  const isCallActive = isLiveConnected || demoCallActive;

  // Derive current orb state across Live ElevenLabs, Demo Call, and Simulator
  const orbState = useMemo(() => {
    if (overrideOrbState) return overrideOrbState;
    if (isLiveConnected) return conversation.isSpeaking ? 'speaking' : 'listening';
    if (demoCallActive) return 'listening';
    return 'idle';
  }, [overrideOrbState, isLiveConnected, conversation.isSpeaking, demoCallActive]);

  // Subtle status caption shown under the orb
  const orbSubtitle = useMemo(() => {
    const lastSpoken = [...transcript].reverse().find((m) => m.role !== 'tool');
    if (isSimulating && lastSpoken) {
      return lastSpoken.text;
    }
    if (isLiveConnected) {
      return lastSpoken?.text || (conversation.isSpeaking ? 'Clara is speaking…' : 'Listening to you…');
    }
    if (demoCallActive) {
      return (
        statusNote ||
        'Demo call active — tap any quick action below to test tools without spending credits.'
      );
    }
    return statusNote || 'Start a voice call with Clara, or simulate a full 4-tool booking flow.';
  }, [transcript, isSimulating, isLiveConnected, conversation.isSpeaking, demoCallActive, statusNote]);

  // Start Call (ElevenLabs Live with seamless Demo Fallback)
  const handleStartCall = useCallback(async () => {
    setIsConnecting(true);
    setStatusNote('Checking ElevenLabs connection…');

    const signedRes = await fetchSignedUrl();
    setBackendOnline(signedRes.backendOnline);

    // 1. Authenticated ElevenLabs session via signed URL from /api/get-signed-url
    if (signedRes.signedUrl) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ signedUrl: signedRes.signedUrl });
        setTranscriptOpen(true);
        return;
      } catch (err) {
        console.warn('[StartCall] Signed URL session failed, falling back to demo:', err);
      }
    }

    // 2. Optional public ElevenLabs session using VITE_ELEVENLABS_AGENT_ID
    if (ELEVENLABS_AGENT_ID) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        await conversation.startSession({ agentId: ELEVENLABS_AGENT_ID });
        setTranscriptOpen(true);
        return;
      } catch (err) {
        console.warn('[StartCall] Public agent session failed, falling back to demo:', err);
      }
    }

    // 3. Graceful Demo / Mock Fallback (no credits required)
    setMode('demo');
    setDemoCallActive(true);
    setIsConnecting(false);
    setMicMuted(false);
    setOverrideOrbState('speaking');
    setTranscriptOpen(true);
    setStatusNote(
      signedRes.message ||
        'Demo call active — no ElevenLabs credits required. Use the quick tool triggers below.'
    );
    appendTranscript({
      role: 'agent',
      text: 'Hello! Thanks for calling. I can help you with our timings, booking an appointment, or taking feedback. How can I help today?',
    });
    setTimeout(() => {
      setOverrideOrbState((current) => (current === 'speaking' ? 'listening' : current));
    }, 1100);
  }, [appendTranscript, conversation]);

  // End Call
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
    setMode('demo');
    setStatusNote('Call ended.');
  }, [conversation, isLiveConnected]);

  // Mute / Unmute
  const handleToggleMute = useCallback(() => {
    setMicMuted((prev) => !prev);
  }, []);

  // Run one tool from the Demo Call quick-action pills
  const handleDemoQuickTool = useCallback(
    async (action) => {
      const nextDate = getNextOpenDateISO();
      const nextLabel = getNextOpenDayLabel();

      if (action === 'timings') {
        appendTranscript({ role: 'user', text: 'What are your business hours?' });
        const res = await runTool('get_business_timings', { day: 'all' }, 'demo', {
          focusTab: 'activity',
          keepOrb: true,
        });
        setOverrideOrbState('speaking');
        appendTranscript({
          role: 'agent',
          text: res.result?.summary || 'Checked business timings.',
        });
      } else if (action === 'slots') {
        appendTranscript({
          role: 'user',
          text: 'What appointment slots do you have available?',
        });
        const res = await runTool(
          'check_available_slots',
          { service: 'Initial Consultation' },
          'demo',
          { focusTab: 'activity', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({
          role: 'agent',
          text: res.result?.summary || 'Checked available slots.',
        });
      } else if (action === 'book') {
        const slotsRes = await runTool(
          'check_available_slots',
          { service: 'Initial Consultation' },
          'demo',
          { focusTab: 'activity', keepOrb: true }
        );
        const firstSlot = slotsRes.result?.slots?.[0];
        const targetDate = firstSlot?.date || slotsRes.result?.date || nextDate;
        const targetTime = firstSlot?.time || slotsRes.result?.availableSlots?.[0] || '10:00 AM';
        appendTranscript({
          role: 'user',
          text: `Please book ${targetTime} on ${targetDate} for Alex Rivera (+1 212-555-0199).`,
        });
        const res = await runTool(
          'book_appointment',
          {
            customerName: 'Alex Rivera',
            slotId: firstSlot?.id,
            date: targetDate,
            time: targetTime,
            service: 'Initial Consultation',
            phone: '+1 (212) 555-0199',
          },
          'demo',
          { focusTab: 'bookings', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({
          role: 'agent',
          text: res.ok
            ? res.result?.summary
            : res.error || 'Could not complete that booking.',
        });
      } else if (action === 'feedback') {
        appendTranscript({
          role: 'user',
          text: "Everything was smooth and clear — 5 stars!",
        });
        const res = await runTool(
          'collect_feedback',
          {
            customerName: 'Alex Rivera',
            rating: 5,
            comment: 'Smooth, friendly, and quick demo booking.',
          },
          'demo',
          { focusTab: 'feedback', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({
          role: 'agent',
          text: res.result?.summary || 'Recorded your feedback!',
        });
      } else if (action === 'human') {
        appendTranscript({
          role: 'user',
          text: 'Could I speak with a real person please?',
        });
        const res = await runTool(
          'transfer_to_human',
          { reason: 'Caller requested human support' },
          'demo',
          { focusTab: 'activity', keepOrb: true }
        );
        setOverrideOrbState('speaking');
        appendTranscript({
          role: 'agent',
          text:
            res.result?.summary ||
            'Connecting you to human support now.',
        });
      }

      setTimeout(() => {
        setOverrideOrbState((current) => (current === 'speaking' ? null : current));
      }, 1200);
    },
    [appendTranscript, runTool]
  );

  // "Simulate Full Call" — executes all 4 tools sequentially and updates all 3 tabs live
  const handleSimulateFullCall = useCallback(async () => {
    simAbortRef.current = false;
    setIsSimulating(true);
    setMode('demo');
    setTranscriptOpen(true);
    setActiveTab('activity');
    setStatusNote('Running full 4-tool simulated call…');

    const script = buildSimulationScript(simRunCountRef.current);
    simRunCountRef.current += 1;

    const ctx = {
      lastSlots: [],
      chosenSlot: '10:00 AM',
      chosenSlotId: null,
      chosenDate: script.date,
      confirmationCode: null,
    };

    try {
      for (const step of script.steps) {
        if (simAbortRef.current) break;

        if (step.type === 'say') {
          setOverrideOrbState(step.orbState);
          const text = step.dynamicText ? step.dynamicText(ctx) : step.text;
          appendTranscript({ role: step.role, text });
          await sleep(step.delayMs);
        } else if (step.type === 'tool') {
          setOverrideOrbState('thinking');
          const args = step.dynamicArgs ? step.dynamicArgs(ctx) : step.args;
          const res = await runTool(step.tool, args, 'simulated', {
            focusTab: step.targetTab,
            keepOrb: true,
          });

          if (step.tool === 'check_available_slots' && res.ok) {
            ctx.lastSlots = res.result?.availableSlots || [];
            const firstSlot = res.result?.slots?.[0];
            ctx.chosenSlot = firstSlot?.time || ctx.lastSlots[0] || '10:00 AM';
            ctx.chosenSlotId = firstSlot?.id || null;
            ctx.chosenDate = firstSlot?.date || res.result?.date || script.date;
          }
          if (step.tool === 'book_appointment' && res.ok) {
            ctx.confirmationCode = res.result?.booking?.confirmationCode || null;
          }

          await sleep(step.delayMs);
        }
      }

      if (!simAbortRef.current) {
        setStatusNote('Simulation complete — all 4 tools executed and logged live.');
      }
    } finally {
      setIsSimulating(false);
      setOverrideOrbState(null);
    }
  }, [appendTranscript, runTool]);

  const handleCancelBooking = useCallback(async (bookingId) => {
    const res = await cancelBookingById(bookingId, stateRef.current);
    setBackendOnline(res.backendOnline);
    if (res.state) {
      setDashboardState((prev) => ({
        ...prev,
        bookings: res.state.bookings || [],
        activity: res.state.activity || prev.activity,
      }));
    }
  }, []);

  const handleReset = useCallback(async () => {
    const res = await resetAllState();
    setBackendOnline(res.backendOnline);
    setDashboardState(EMPTY_STATE);
    setTranscript([]);
    setHandoff(null);
    setActiveTab('activity');
    setStatusNote('Cleared session history.');
  }, []);

  const hasData =
    dashboardState.activity.length > 0 ||
    dashboardState.bookings.length > 0 ||
    dashboardState.feedback.length > 0 ||
    transcript.length > 0;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] lg:overflow-hidden">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        mode={isLiveConnected ? 'live' : 'demo'}
        backendOnline={backendOnline}
        isSimulating={isSimulating}
        onReset={handleReset}
        hasData={hasData}
      />

      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_420px]">
        {/* Centered Voice Stage + Collapsible Transcript Drawer */}
        <section className="relative flex flex-col min-h-[540px] lg:min-h-0 stage-grid overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-10">
            <VoiceOrb
              state={orbState}
              subtitle={orbSubtitle}
              isMuted={micMuted}
            />

            <div className="mt-8 w-full max-w-xl">
              <CallControls
                isCallActive={isCallActive}
                isConnecting={isConnecting}
                isMuted={micMuted}
                isSimulating={isSimulating}
                transcriptOpen={transcriptOpen}
                transcriptCount={transcript.length}
                onStartCall={handleStartCall}
                onEndCall={handleEndCall}
                onToggleMute={handleToggleMute}
                onSimulateCall={handleSimulateFullCall}
                onToggleTranscript={() => setTranscriptOpen((o) => !o)}
              />

              {/* Contextual quick-test chips during Demo Fallback call */}
              {demoCallActive && !isLiveConnected && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 animate-fade-in">
                  {[
                    { id: 'timings', label: 'Ask hours' },
                    { id: 'slots', label: 'Check slots' },
                    { id: 'book', label: 'Book slot' },
                    { id: 'feedback', label: 'Leave 5★ feedback' },
                    { id: 'human', label: 'Human support' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => handleDemoQuickTool(chip.id)}
                      className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/90 px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:border-indigo-400/50 transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              <HandoffCard
                handoff={handoff}
                onDismiss={() => setHandoff(null)}
              />
            </div>
          </div>

          <TranscriptDrawer
            open={transcriptOpen}
            messages={transcript}
            onClose={() => setTranscriptOpen(false)}
            onClear={() => setTranscript([])}
          />
        </section>

        {/* Right Side Panel: Activity Feed / Bookings / Feedback */}
        <SidePanel
          activeTab={activeTab}
          onTabChange={setActiveTab}
          activity={dashboardState.activity}
          bookings={dashboardState.bookings}
          feedback={dashboardState.feedback}
          onCancelBooking={handleCancelBooking}
        />
      </main>
    </div>
  );
}
