import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  FileWarning,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  PROTOTYPE_BADGE_TEXT,
  TOOL_AGENT_MAP,
  TOOL_LABELS,
} from '../config/agent';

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

function PrototypeBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-700 dark:text-amber-300 shrink-0">
      {PROTOTYPE_BADGE_TEXT}
    </span>
  );
}

const AGENT_BADGE_STYLES = {
  'Eligibility Agent':
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'Grievance Agent':
    'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
  'Scheduler Agent':
    'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'Safety Agent':
    'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
};

const GRIEVANCE_STATUS_STYLES = {
  'Pending Officer Review':
    'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  'Under Review':
    'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  Approved:
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  'Needs Info':
    'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
};

/* ---------------- Tab 1: Family Welfare Graph (eligibility_checks) ---------------- */
function WelfareGraphTab({ items }) {
  const grouped = useMemo(() => {
    const map = new Map();
    for (const row of items) {
      const key = row.citizen_id || row.citizen_name || row.id;
      if (!map.has(key)) {
        map.set(key, {
          key,
          citizen_name: row.citizen_name || 'Citizen',
          citizen_age: row.citizen_age,
          citizen_category: row.citizen_category,
          village_or_ward: row.village_or_ward,
          district: row.district || 'Visakhapatnam',
          created_at: row.created_at,
          checks: [],
        });
      }
      map.get(key).checks.push(row);
    }
    return Array.from(map.values());
  }, [items]);

  if (!grouped.length) {
    return (
      <EmptyState
        icon={Users}
        title="No Family Welfare Graph records yet"
        description="Run check_scheme_eligibility to match NTR Bharosa, SADAREM, PMMVY, and Thalliki Vandanam with exact document checklists."
      />
    );
  }

  return (
    <div className="space-y-3">
      {grouped.map((family) => (
        <div
          key={family.key}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 animate-fade-in"
        >
          {/* Household / Citizen Root Node */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text)]">
                  {family.citizen_name}
                </span>
                {family.citizen_age && (
                  <span className="text-[10.5px] text-[var(--text-muted)]">
                    · Age {family.citizen_age}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)] flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-teal-500" />
                {family.village_or_ward || 'Ward pending'}, {family.district}
              </p>
            </div>
            <PrototypeBadge />
          </div>

          {family.citizen_category && (
            <div className="mt-2">
              <span className="inline-flex rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                Profile: {family.citizen_category}
              </span>
            </div>
          )}

          {/* Connected Scheme Graph Nodes */}
          <div className="mt-3 ml-2 pl-3 border-l-2 border-emerald-500/30 space-y-2.5">
            {family.checks.map((check) => (
              <div
                key={check.id}
                className="relative rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/50 p-2.5"
              >
                <span className="absolute -left-[17px] top-3.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-[var(--surface)]" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-[var(--text)]">
                    {check.scheme_name || check.scheme_code}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                      check.eligible
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {check.eligible ? 'Eligible' : 'Manual Check'}
                  </span>
                </div>
                {check.matched_reason && (
                  <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--text-muted)]">
                    {check.matched_reason}
                  </p>
                )}

                {Array.isArray(check.missing_docs) && check.missing_docs.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[var(--border)]">
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-1 flex items-center gap-1">
                      <FileCheck2 className="h-3 w-3" />
                      Document Checklist ({check.missing_docs.length})
                    </p>
                    <ul className="space-y-0.5">
                      {check.missing_docs.map((doc, idx) => (
                        <li
                          key={idx}
                          className="text-[10.5px] text-[var(--text-muted)] flex items-start gap-1.5"
                        >
                          <span className="mt-1.5 h-1 w-1 rounded-full bg-teal-500 shrink-0" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="mt-2.5 text-[10px] text-[var(--text-subtle)]">
            No rupee amounts estimated · Verify officially at Sachivalayam / MeeSeva.
          </p>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Tab 2: Grievances (with Approve / Review) ---------------- */
function GrievancesTab({ items, onUpdateStatus }) {
  const [expandedId, setExpandedId] = useState(null);

  if (!items.length) {
    return (
      <EmptyState
        icon={FileWarning}
        title="No grievance drafts yet"
        description="Rejection correction drafts generated by draft_rejection_grievance will appear here for officer review."
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((g) => {
        const isOpen = expandedId === g.id;
        const statusStyle =
          GRIEVANCE_STATUS_STYLES[g.status] || GRIEVANCE_STATUS_STYLES['Pending Officer Review'];

        return (
          <div
            key={g.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden animate-fade-in"
          >
            <div className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {g.citizen_name}
                    </span>
                    <PrototypeBadge />
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {g.scheme_name}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold shrink-0 ${statusStyle}`}
                >
                  {g.status}
                </span>
              </div>

              <p className="mt-2 text-[11px] text-[var(--text-muted)] leading-relaxed">
                <span className="font-medium text-[var(--text)]">Reason:</span>{' '}
                {g.rejection_reason}
              </p>

              {/* Officer Review Action Buttons */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateStatus(g.id, 'Approved')}
                  disabled={g.status === 'Approved'}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[10.5px] font-medium transition disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(g.id, 'Under Review')}
                  disabled={g.status === 'Under Review'}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text)] px-2.5 py-1 text-[10.5px] font-medium transition disabled:opacity-40"
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : g.id)}
                  className="ml-auto inline-flex items-center gap-1 text-[10.5px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {isOpen ? 'Hide Draft' : 'View Draft'}
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {isOpen && (
              <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]/50 p-3">
                <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[var(--text)] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                  {g.draft_text}
                </pre>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Tab 3: Office Appointments (Sachivalayam / MeeSeva / MRO) ---------------- */
function AppointmentsTab({ items }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={Building2}
        title="No office slots booked yet"
        description="Booked MeeSeva, Grama/Ward Sachivalayam, and MRO slots will appear here with SHY booking IDs and WhatsApp pass status."
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((appt) => (
        <div
          key={appt.id || appt.booking_id}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 animate-fade-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {appt.booking_id}
                </span>
                <PrototypeBadge />
              </div>
              <h4 className="mt-1 text-xs font-semibold text-[var(--text)]">
                {appt.citizen_name}
              </h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                {appt.service_type}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20 px-2 py-0.5 text-[9.5px] font-semibold shrink-0">
              <CalendarClock className="h-3 w-3" />
              {appt.slot_time}
            </span>
          </div>

          <div className="mt-2.5 space-y-1 text-[11px] text-[var(--text-muted)]">
            <p className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
              <span className="truncate">
                <strong className="font-medium text-[var(--text)]">
                  {appt.office_type}:
                </strong>{' '}
                {appt.office_name}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 shrink-0" />
                {appt.phone}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="h-3 w-3 shrink-0" />
                {appt.whatsapp_sent
                  ? 'WhatsApp pass sent'
                  : 'WhatsApp pass pending/sandbox'}
              </span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[10px]">
            <span className="text-amber-700 dark:text-amber-300 font-medium truncate">
              {appt.status || 'Simulated / Prototype — awaiting official submission'}
            </span>
            <span className="text-[var(--text-subtle)] shrink-0">
              {formatShortTime(appt.created_at)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Tab 4: Agent Activity Feed ---------------- */
function ActivityTab({ items }) {
  const [expandedId, setExpandedId] = useState(null);

  if (!items.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No agent activity yet"
        description="Tool executions from Eligibility, Grievance, Scheduler, and Safety agents appear here with collapsible JSON."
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
          entry.agent || TOOL_AGENT_MAP[toolName] || 'Eligibility Agent';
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
                  <span>{formatShortTime(entry.timestamp)}</span>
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

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
        <Icon className="h-4 w-4" />
      </div>
      <h3 className="text-xs font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1.5 max-w-[270px] text-[11px] leading-relaxed text-[var(--text-muted)]">
        {description}
      </p>
    </div>
  );
}

export function SidePanel({
  activeTab,
  onTabChange,
  eligibilityChecks,
  grievances,
  officeAppointments,
  activity,
  scamAlertsCount,
  onUpdateGrievanceStatus,
}) {
  const tabs = [
    { id: 'welfare', label: 'Welfare', icon: Users, count: eligibilityChecks.length },
    { id: 'grievances', label: 'Grievances', icon: FileWarning, count: grievances.length },
    { id: 'slots', label: 'Slots', icon: Building2, count: officeAppointments.length },
    { id: 'activity', label: 'Activity', icon: Activity, count: activity.length },
  ];

  return (
    <aside className="flex flex-col border-t lg:border-t-0 lg:border-l border-[var(--border)] bg-[var(--surface)]/75 backdrop-blur-sm min-h-[420px] lg:min-h-0 lg:h-full overflow-hidden">
      {/* Compact panel header */}
      <div className="shrink-0 flex items-center justify-between px-3.5 pt-2.5 pb-1">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
          Officer Dashboard
        </span>
        {scamAlertsCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 px-2 py-0.5 text-[10px] font-semibold">
            <ShieldAlert className="h-3 w-3" />
            {scamAlertsCount} Scam {scamAlertsCount === 1 ? 'Alert' : 'Alerts'}
          </span>
        )}
      </div>

      {/* 4-tab segmented bar */}
      <div className="shrink-0 border-b border-[var(--border)] px-3 py-2">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[10.5px] font-medium transition ${
                  selected
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`rounded-full px-1 py-0.25 text-[9.5px] font-semibold leading-tight ${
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
        {activeTab === 'welfare' && <WelfareGraphTab items={eligibilityChecks} />}
        {activeTab === 'grievances' && (
          <GrievancesTab
            items={grievances}
            onUpdateStatus={onUpdateGrievanceStatus}
          />
        )}
        {activeTab === 'slots' && <AppointmentsTab items={officeAppointments} />}
        {activeTab === 'activity' && <ActivityTab items={activity} />}
      </div>
    </aside>
  );
}
