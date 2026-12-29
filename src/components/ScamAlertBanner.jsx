import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MessageCircleWarning,
  Phone,
  X,
} from 'lucide-react';
import { PROTOTYPE_BADGE_TEXT } from '../config/agent';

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

export function ScamAlertBanner({ alerts = [], acknowledgedIds = [], onAcknowledge }) {
  const [expanded, setExpanded] = useState(false);

  const visibleAlerts = alerts.filter((a) => !acknowledgedIds.includes(a.id));
  if (visibleAlerts.length === 0) return null;

  const latest = visibleAlerts[0];
  const rest = visibleAlerts.slice(1);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="shrink-0 w-full bg-red-600 dark:bg-red-700 text-white border-b border-red-800/40 shadow-sm z-20 animate-fade-in"
    >
      <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 animate-pulse">
            <AlertTriangle className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white text-red-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                {latest.risk_level || 'HIGH'} RISK SCAM ALERT
              </span>
              <span className="text-xs font-semibold truncate">
                {latest.caller_name}
              </span>
              <span className="inline-flex items-center rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-medium">
                {PROTOTYPE_BADGE_TEXT}
              </span>
              <span className="text-[11px] text-red-100">
                {formatTime(latest.created_at)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-red-50 leading-snug">
              {latest.scam_summary}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-red-100">
              {latest.family_phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  Family alert: {latest.family_phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MessageCircleWarning className="h-3 w-3" />
                {latest.whatsapp_alert_sent
                  ? 'WhatsApp warning sent'
                  : 'WhatsApp warning logged (sandbox/unconfigured)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {rest.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-2.5 py-1 text-[11px] font-medium transition"
            >
              <span>+{rest.length} more</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onAcknowledge(latest.id)}
            title="Acknowledge alert"
            aria-label="Acknowledge alert"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {expanded && rest.length > 0 && (
        <div className="border-t border-white/15 bg-red-700/80 dark:bg-red-800/80 px-4 sm:px-6 py-2 space-y-2">
          {rest.map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <span className="font-semibold">{alert.caller_name}</span>
                <span className="mx-1.5 text-red-200">·</span>
                <span className="text-red-50">{alert.scam_summary}</span>
                <span className="ml-2 text-[10px] text-red-200">
                  ({formatTime(alert.created_at)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAcknowledge(alert.id)}
                className="text-[11px] underline text-red-100 hover:text-white shrink-0"
              >
                Acknowledge
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
