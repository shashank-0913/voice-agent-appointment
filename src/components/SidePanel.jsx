import React, { useState } from 'react';
import {
  Activity,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  MessageSquareHeart,
  Star,
  Trash2,
} from 'lucide-react';
import { TOOL_LABELS } from '../config/agent';

function formatShortTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

const AGENT_BADGE_STYLES = {
  'Receptionist Agent':
    'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'Scheduler Agent':
    'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  'Feedback Agent':
    'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
};

const FALLBACK_AGENT_BY_TOOL = {
  get_business_timings: 'Receptionist Agent',
  check_available_slots: 'Scheduler Agent',
  book_appointment: 'Scheduler Agent',
  cancel_booking: 'Scheduler Agent',
  collect_feedback: 'Feedback Agent',
  transfer_to_human: 'Receptionist Agent',
};

function ActivityTab({ items }) {
  const [expandedId, setExpandedId] = useState(null);

  if (!items.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No agent activity yet"
        description="Every call to get_business_timings, check_available_slots, book_appointment, or collect_feedback will be logged here."
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((entry) => {
        const isOpen = expandedId === entry.id;
        const ok = entry.status === 'success';
        const toolName = entry.toolName || entry.tool;
        const agentName =
          entry.agent || FALLBACK_AGENT_BY_TOOL[toolName] || 'Receptionist Agent';
        const badgeStyle =
          AGENT_BADGE_STYLES[agentName] ||
          'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/20';

        return (
          <div
            key={entry.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden animate-fade-in"
          >
            <button
              type="button"
              onClick={() => setExpandedId(isOpen ? null : entry.id)}
              aria-expanded={isOpen}
              className="w-full px-3.5 py-3 text-left flex items-start gap-2.5 hover:bg-[var(--surface-muted)]/60 transition"
            >
              {/* Status dot */}
              <span
                title={ok ? 'Success' : 'Error'}
                className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                  ok
                    ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.16)]'
                    : 'bg-rose-500 shadow-[0_0_0_3px_rgba(244,63,94,0.16)]'
                }`}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-tight ${badgeStyle}`}
                  >
                    {agentName}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-subtle)] shrink-0">
                    {entry.durationMs ?? 0}ms
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text)] truncate">
                    {TOOL_LABELS[toolName] || toolName}
                  </span>
                  <code className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                    {toolName}
                  </code>
                </div>

                {entry.result?.summary && (
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)] line-clamp-2">
                    {entry.result.summary}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[var(--text-subtle)]">
                  <div className="flex items-center gap-2">
                    <span>{formatShortTime(entry.timestamp)}</span>
                    <span className="rounded-full border border-[var(--border)] px-1.5 py-0.5 uppercase tracking-wider font-medium">
                      {entry.source || 'live'}
                    </span>
                  </div>
                  <span className="font-medium text-[var(--text-muted)]">
                    {isOpen ? 'Hide JSON' : 'View JSON'}
                  </span>
                </div>
              </div>

              <span className="mt-1 text-[var(--text-subtle)] shrink-0">
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-3 space-y-2 text-[11px]">
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    Arguments
                  </div>
                  <pre className="overflow-x-auto thin-scroll rounded-lg bg-[var(--surface)] border border-[var(--border)] p-2 font-mono text-[10.5px] text-[var(--text)]">
                    {JSON.stringify(entry.args ?? {}, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    JSON Result
                  </div>
                  <pre className="overflow-x-auto thin-scroll max-h-56 rounded-lg bg-[var(--surface)] border border-[var(--border)] p-2 font-mono text-[10.5px] text-[var(--text)]">
                    {JSON.stringify(entry.result ?? {}, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function BookingsTab({ items, onCancelBooking }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="No bookings yet"
        description="Confirmed appointments scheduled by Clara will appear here with confirmation codes."
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((booking) => (
        <div
          key={booking.id}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 animate-fade-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text)] truncate">
                  {booking.customerName}
                </span>
                <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-medium">
                  Confirmed
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {booking.service}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onCancelBooking(booking.id)}
              title="Cancel booking"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-subtle)] hover:text-rose-500 hover:bg-rose-500/10 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck className="h-3.5 w-3.5 text-indigo-500" />
              {booking.date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-indigo-500" />
              {booking.time}
            </span>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[10px]">
            <span className="font-mono font-medium text-[var(--text)]">
              {booking.confirmationCode}
            </span>
            <span className="text-[var(--text-subtle)] truncate max-w-[160px]">
              {booking.phone}
            </span>
          </div>
          {booking.notes && (
            <p className="mt-2 text-[11px] text-[var(--text-muted)] italic">
              “{booking.notes}”
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function FeedbackTab({ items }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={MessageSquareHeart}
        title="No feedback yet"
        description="Caller satisfaction ratings and comments captured via collect_feedback will show up here."
      />
    );
  }

  const average = (
    items.reduce((sum, entry) => sum + (Number(entry.rating) || 0), 0) / items.length
  ).toFixed(1);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Average Rating
          </p>
          <p className="mt-0.5 text-lg font-semibold tracking-tight text-[var(--text)]">
            {average}
            <span className="text-xs font-normal text-[var(--text-muted)]"> / 5.0</span>
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-0.5 justify-end">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-3.5 w-3.5 ${
                  n <= Math.round(Number(average))
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-zinc-300 dark:text-zinc-700'
                }`}
              />
            ))}
          </div>
          <p className="mt-1 text-[10px] text-[var(--text-muted)]">
            {items.length} {items.length === 1 ? 'review' : 'reviews'}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((entry) => (
          <div
            key={entry.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 animate-fade-in"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text)] truncate">
                {entry.customerName}
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-3 w-3 ${
                      n <= entry.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-zinc-300 dark:text-zinc-700'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
              “{entry.comment}”
            </p>
            <p className="mt-2 text-[10px] text-[var(--text-subtle)]">
              {formatShortTime(entry.createdAt)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
        <Icon className="h-4 w-4" />
      </div>
      <h3 className="text-xs font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-[11px] leading-relaxed text-[var(--text-muted)]">
        {description}
      </p>
    </div>
  );
}

export function SidePanel({
  activeTab,
  onTabChange,
  activity,
  bookings,
  feedback,
  onCancelBooking,
}) {
  const tabs = [
    { id: 'activity', label: 'Activity', icon: Activity, count: activity.length },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck, count: bookings.length },
    { id: 'feedback', label: 'Feedback', icon: MessageSquareHeart, count: feedback.length },
  ];

  return (
    <aside className="flex flex-col border-t lg:border-t-0 lg:border-l border-[var(--border)] bg-[var(--surface)]/70 backdrop-blur-sm min-h-[380px] lg:min-h-0 lg:h-full overflow-hidden">
      {/* Segmented tab bar */}
      <div className="shrink-0 border-b border-[var(--border)] px-3 py-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                  selected
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                      selected
                        ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                        : 'bg-[var(--bg)] text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active tab body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-3.5">
        {activeTab === 'activity' && <ActivityTab items={activity} />}
        {activeTab === 'bookings' && (
          <BookingsTab items={bookings} onCancelBooking={onCancelBooking} />
        )}
        {activeTab === 'feedback' && <FeedbackTab items={feedback} />}
      </div>
    </aside>
  );
}
