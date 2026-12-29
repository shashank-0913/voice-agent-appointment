import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  MessageSquareText,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { TOOL_AGENT_MAP, TOOL_LABELS } from '../config/agent';

const ORB_STYLE = {
  idle: {
    ring: 'bg-[#EFF6FF] border-[#BFDBFE]',
    core: 'from-[#334155] to-[#1E3A5F]',
    label: 'Ready',
    dot: 'bg-slate-400',
  },
  listening: {
    ring: 'bg-emerald-50 border-emerald-300',
    core: 'from-emerald-400 to-teal-600',
    label: 'Listening',
    dot: 'bg-emerald-500 animate-pulse',
  },
  thinking: {
    ring: 'bg-amber-50 border-amber-300',
    core: 'from-amber-400 to-indigo-600',
    label: 'Thinking',
    dot: 'bg-amber-500 animate-pulse',
  },
  speaking: {
    ring: 'bg-indigo-50 border-indigo-300',
    core: 'from-sky-500 to-[#1E3A5F]',
    label: 'Speaking',
    dot: 'bg-indigo-500 animate-pulse',
  },
};

const AGENT_BADGE_STYLES = {
  'Eligibility Agent': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Grievance Agent': 'bg-violet-50 text-violet-700 border-violet-200',
  'Scheduler Agent': 'bg-sky-50 text-sky-700 border-sky-200',
  'Safety Agent': 'bg-rose-50 text-rose-700 border-rose-200',
};

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function VoiceAssistantDrawer({
  open,
  onClose,
  orbState,
  orbSubtitle,
  isCallActive,
  isConnecting,
  isMuted,
  isSimulating,
  demoCallActive,
  isLiveConnected,
  transcript,
  activity,
  onStartCall,
  onEndCall,
  onToggleMute,
  onSimulateCall,
  onDemoQuickTool,
}) {
  const [drawerTab, setDrawerTab] = useState('transcript');
  const [expandedId, setExpandedId] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && drawerTab === 'transcript' && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, drawerTab, transcript]);

  if (!open) return null;

  const visual = ORB_STYLE[orbState] || ORB_STYLE.idle;

  return (
    <div
      role="dialog"
      aria-label="Your'sమిత్ర AI Voice Assistant"
      className="fixed bottom-4 right-4 z-40 flex h-[580px] max-h-[calc(100vh-5.5rem)] w-[calc(100vw-2rem)] max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.22)] animate-fade-in"
    >
      {/* Header with Mini Animated Voice Orb */}
      <div className="shrink-0 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${visual.ring} transition-colors`}
            >
              <div
                className={`flex h-7 w-7 items-center justify-center bg-gradient-to-br ${visual.core} orb-morph transition-all`}
              >
                {orbState === 'speaking' && (
                  <div className="flex items-center gap-0.5 h-3.5">
                    {[0.6, 1, 0.7].map((h, i) => (
                      <span
                        key={i}
                        className="eq-bar w-0.5 rounded-full bg-white"
                        style={{
                          height: `${Math.round(h * 12)}px`,
                          animationDelay: `${i * 0.12}s`,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#111827] truncate">
                  Your&apos;sమిత్ర AI
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-medium text-[#4B5563]">
                  <span className={`h-1.5 w-1.5 rounded-full ${visual.dot}`} />
                  {isMuted && orbState === 'listening' ? 'Muted' : visual.label}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#6B7280] truncate">
                Telugu / Tenglish Welfare Voice Assistant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#E5E7EB]/60 hover:text-[#111827] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live caption */}
        <p className="mt-2.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs leading-relaxed text-[#374151] line-clamp-2">
          {orbSubtitle}
        </p>

        {/* Controls */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {!isCallActive ? (
            <button
              type="button"
              onClick={onStartCall}
              disabled={isConnecting || isSimulating}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162C48] transition disabled:opacity-45"
            >
              <Phone className="h-3.5 w-3.5" />
              {isConnecting ? 'Connecting…' : 'Start Call'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onEndCall}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-500 transition"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              End Call
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            disabled={!isCallActive && !isSimulating}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:opacity-35 ${
              isMuted
                ? 'border-red-300 bg-red-50 text-red-600'
                : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onSimulateCall}
            disabled={isCallActive || isConnecting || isSimulating}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] transition disabled:opacity-45"
          >
            <Sparkles className={`h-3.5 w-3.5 text-[#1E3A5F] ${isSimulating ? 'animate-spin' : ''}`} />
            {isSimulating ? 'Simulating…' : 'Simulate Full Call'}
          </button>
        </div>

        {/* Quick-test tool chips during Demo Mode */}
        {demoCallActive && !isLiveConnected && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[
              { id: 'eligibility', label: 'Eligibility' },
              { id: 'grievance', label: 'Grievance' },
              { id: 'slots', label: 'MeeSeva slots' },
              { id: 'book', label: 'Book SHY' },
              { id: 'scam', label: 'Scam alert' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onDemoQuickTool(chip.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                  chip.id === 'scam'
                    ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                    : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#1E3A5F]/40 hover:text-[#111827]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Drawer Tabs: Transcript / Activity Feed */}
      <div className="shrink-0 grid grid-cols-2 gap-1 border-b border-[#E5E7EB] bg-white p-1.5">
        <button
          type="button"
          onClick={() => setDrawerTab('transcript')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            drawerTab === 'transcript'
              ? 'bg-[#F3F4F6] text-[#111827]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          Transcript
          {transcript.length > 0 && (
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#374151] border border-[#E5E7EB]">
              {transcript.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setDrawerTab('activity')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
            drawerTab === 'activity'
              ? 'bg-[#F3F4F6] text-[#111827]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Activity Feed
          {activity.length > 0 && (
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#374151] border border-[#E5E7EB]">
              {activity.length}
            </span>
          )}
        </button>
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-2.5 bg-[#FFFFFF]">
        {drawerTab === 'transcript' ? (
          transcript.length === 0 ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-xs text-[#6B7280]">
              Click <strong>Start Call</strong> for live voice or{' '}
              <strong>Simulate Full Call</strong> to preview all 5 welfare tools.
            </div>
          ) : (
            <>
              {transcript.map((msg) => {
                if (msg.role === 'tool') {
                  return (
                    <div
                      key={msg.id}
                      className="flex items-center gap-2 text-[10.5px] text-[#6B7280]"
                    >
                      <span className="h-px flex-1 bg-[#E5E7EB]" />
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-mono">
                        <Wrench className="h-3 w-3 text-[#1E3A5F]" />
                        {TOOL_LABELS[msg.tool] || msg.tool}
                      </span>
                      <span className="h-px flex-1 bg-[#E5E7EB]" />
                    </div>
                  );
                }

                const isAgent = msg.role === 'agent';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'}`}
                  >
                    <span className="mb-1 text-[10px] text-[#9CA3AF]">
                      {isAgent ? "Your'sమిత్ర" : 'Citizen'} · {formatTime(msg.timestamp)}
                    </span>
                    <div
                      className={`max-w-[86%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        isAgent
                          ? 'bg-[#F3F4F6] text-[#111827] rounded-tl-sm'
                          : 'bg-[#1E3A5F] text-white rounded-tr-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </>
          )
        ) : activity.length === 0 ? (
          <div className="flex h-full items-center justify-center px-6 text-center text-xs text-[#6B7280]">
            Tool calls from Eligibility, Grievance, Scheduler, and Safety agents will be logged here.
          </div>
        ) : (
          activity.map((entry) => {
            const isOpen = expandedId === entry.id;
            const ok = entry.status === 'success';
            const toolName = entry.toolName || entry.tool;
            const agentName = entry.agent || TOOL_AGENT_MAP[toolName] || 'Eligibility Agent';
            const badgeStyle =
              AGENT_BADGE_STYLES[agentName] || 'bg-slate-50 text-slate-700 border-slate-200';

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : entry.id)}
                  className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-[#F9FAFB] transition"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      ok ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${badgeStyle}`}
                      >
                        {agentName}
                      </span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">
                        {entry.durationMs ?? 0}ms
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#111827] truncate">
                      {TOOL_LABELS[toolName] || toolName}{' '}
                      <code className="text-[10px] font-normal text-[#6B7280]">{toolName}</code>
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 mt-1 text-[#9CA3AF]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 mt-1 text-[#9CA3AF]" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] p-2.5">
                    <pre className="max-h-40 overflow-auto thin-scroll rounded-lg border border-[#E5E7EB] bg-white p-2 font-mono text-[10px] text-[#1F2937]">
                      {JSON.stringify(entry.result ?? {}, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
