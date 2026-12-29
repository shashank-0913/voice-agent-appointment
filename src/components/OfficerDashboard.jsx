import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileWarning,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ScamAlertBanner } from './ScamAlertBanner';

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || '').toLowerCase();
  if (s === 'completed') return 'Completed';
  if (s === 'verified' || s === 'approved') return 'Verified';
  return 'Pending';
}

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Verified: 'bg-sky-50 text-sky-700 border-sky-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function OfficerDashboard({
  session,
  dashboardState,
  syncStatus,
  acknowledgedAlertIds,
  onAcknowledgeAlert,
  onUpdateAppointmentStatus,
  onUpdateGrievanceStatus,
  onRefresh,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' | 'grievances' | 'welfare'
  const [statusFilter, setStatusFilter] = useState('All');
  const [tokenQuery, setTokenQuery] = useState('');
  const [expandedGrievanceId, setExpandedGrievanceId] = useState(null);

  const appointments = dashboardState.office_appointments || [];
  const grievances = dashboardState.grievances || [];
  const eligibilityChecks = dashboardState.eligibility_checks || [];
  const scamAlerts = dashboardState.scam_alerts || [];

  const counts = useMemo(() => {
    let pending = 0;
    let verified = 0;
    let completed = 0;
    for (const a of appointments) {
      const st = normalizeStatus(a.status);
      if (st === 'Completed') completed += 1;
      else if (st === 'Verified') verified += 1;
      else pending += 1;
    }
    const pendingGrievances = grievances.filter((g) => g.status !== 'Approved').length;
    return {
      total: appointments.length,
      pending,
      verified,
      completed,
      pendingGrievances,
      alerts: scamAlerts.length,
    };
  }, [appointments, grievances, scamAlerts]);

  const matchedToken = useMemo(() => {
    const q = tokenQuery.trim().toUpperCase();
    if (!q) return null;
    return (
      appointments.find((a) => String(a.booking_id || '').toUpperCase() === q) ||
      appointments.find(
        (a) =>
          String(a.booking_id || '').toUpperCase().includes(q) ||
          String(a.phone || '').includes(q)
      ) ||
      null
    );
  }, [appointments, tokenQuery]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'All') return appointments;
    return appointments.filter((a) => normalizeStatus(a.status) === statusFilter);
  }, [appointments, statusFilter]);

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col">
      {/* Top Scam Alert Banner */}
      <ScamAlertBanner
        alerts={scamAlerts}
        acknowledgedIds={acknowledgedAlertIds}
        onAcknowledge={onAcknowledgeAlert}
      />

      {/* Officer Top Navbar */}
      <header className="sticky top-0 z-30 h-16 w-full border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A5F] to-[#334155] text-white shadow-sm">
              <Shield className="h-[18px] w-[18px]" strokeWidth={2} />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[17px] font-bold tracking-tight text-[#1E3A5F] truncate">
                Sahayak AI
              </span>
              <span className="inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1E3A5F] whitespace-nowrap">
                Officer Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  syncStatus === 'realtime-live' ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
              />
              {syncStatus === 'realtime-live' ? 'Realtime Live' : 'Synced'}
            </span>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {session?.aadhaar_masked || 'XXXX-XXXX-0000'}
            </span>

            <button
              type="button"
              onClick={onRefresh}
              title="Refresh incoming queue"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6] transition"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 hover:bg-red-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Government Officer Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Verify citizen slot tokens, update appointment statuses, and review pending welfare applications.
          </p>
        </div>

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Bookings', value: counts.total, color: 'text-[#111827]' },
            { label: 'Pending', value: counts.pending, color: 'text-amber-700' },
            { label: 'Verified', value: counts.verified, color: 'text-sky-700' },
            { label: 'Completed', value: counts.completed, color: 'text-emerald-700' },
            { label: 'Pending Grievances', value: counts.pendingGrievances, color: 'text-[#1E3A5F]' },
            { label: 'Scam Alerts', value: counts.alerts, color: 'text-red-600' },
          ].map((stat) => (
            <div key={stat.label} className="portal-card rounded-xl p-4">
              <p className="text-[11px] font-medium text-[#6B7280]">{stat.label}</p>
              <p className={`mt-1 text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Quick Token / Appointment Verification Panel */}
        <section className="portal-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#111827]">
            Quick Token / Appointment Verification
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Enter a citizen&apos;s booking ID (e.g. <code className="font-mono">SHY-1042</code>) or phone number to verify and update status immediately.
          </p>

          <div className="mt-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={tokenQuery}
                onChange={(e) => setTokenQuery(e.target.value)}
                placeholder="Search booking token (SHY-XXXX) or phone..."
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-10 pr-4 font-mono text-sm text-[#111827] placeholder:font-sans placeholder:text-[#9CA3AF] focus:border-[#1E3A5F]/50 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/10"
              />
            </div>
          </div>

          {tokenQuery.trim() && (
            <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              {!matchedToken ? (
                <p className="text-xs text-[#6B7280]">
                  No appointment found matching <strong className="font-mono">{tokenQuery}</strong>.
                </p>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#1E3A5F]">
                        {matchedToken.booking_id}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                          STATUS_BADGE[normalizeStatus(matchedToken.status)]
                        }`}
                      >
                        {normalizeStatus(matchedToken.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#111827]">
                      {matchedToken.citizen_name} · {matchedToken.service_type}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {matchedToken.office_name} · {matchedToken.slot_time} · {matchedToken.phone}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAppointmentStatus(matchedToken.booking_id, 'Verified')
                      }
                      className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 transition"
                    >
                      Mark Verified
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAppointmentStatus(matchedToken.booking_id, 'Completed')
                      }
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 transition"
                    >
                      Mark Completed
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Main Officer Workspace Tabs */}
        <section className="portal-card rounded-2xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-2.5">
            <div className="flex items-center gap-1 rounded-xl bg-[#E5E7EB]/60 p-1">
              {[
                { id: 'appointments', label: 'Citizen Bookings', icon: Building2, count: appointments.length },
                { id: 'grievances', label: 'Pending Applications', icon: FileWarning, count: grievances.length },
                { id: 'welfare', label: 'Eligibility Checks', icon: Users, count: eligibilityChecks.length },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-white text-[#1E3A5F] shadow-sm'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    <span className="rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#374151]">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'appointments' && (
              <div className="flex items-center gap-1">
                {['All', 'Pending', 'Verified', 'Completed'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      statusFilter === st
                        ? 'bg-[#1E3A5F] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-5">
            {activeTab === 'appointments' && (
              <div className="space-y-3">
                {filteredAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D1D5DB] py-10 text-center text-xs text-[#6B7280]">
                    No citizen bookings in this view yet.
                  </div>
                ) : (
                  filteredAppointments.map((ap) => {
                    const st = normalizeStatus(ap.status);
                    return (
                      <div
                        key={ap.id || ap.booking_id}
                        className="rounded-xl border border-[#E5E7EB] bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#1E3A5F]">
                              {ap.booking_id}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${STATUS_BADGE[st]}`}
                            >
                              {st}
                            </span>
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                              Simulated / Prototype
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#111827]">
                            {ap.citizen_name} — {ap.service_type}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B7280] flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>{ap.office_name} ({ap.office_type})</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {ap.slot_time}
                            </span>
                            <span className="font-mono">{ap.phone}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {['Pending', 'Verified', 'Completed'].map((next) => (
                            <button
                              key={next}
                              type="button"
                              disabled={st === next}
                              onClick={() =>
                                onUpdateAppointmentStatus(ap.booking_id, next)
                              }
                              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
                                next === 'Completed'
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                  : next === 'Verified'
                                  ? 'bg-sky-600 text-white hover:bg-sky-500'
                                  : 'border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]'
                              }`}
                            >
                              {next}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'grievances' && (
              <div className="space-y-3">
                {grievances.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D1D5DB] py-10 text-center text-xs text-[#6B7280]">
                    No pending grievances or applications yet.
                  </div>
                ) : (
                  grievances.map((g) => {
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
                              <p className="text-sm font-semibold text-[#111827]">
                                {g.citizen_name} — {g.scheme_name}
                              </p>
                              <p className="mt-0.5 text-xs text-[#6B7280]">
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
                              onClick={() => onUpdateGrievanceStatus(g.id, 'Approved')}
                              disabled={approved}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 transition disabled:opacity-40"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateGrievanceStatus(g.id, 'Under Review')}
                              disabled={g.status === 'Under Review'}
                              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] transition disabled:opacity-40"
                            >
                              Mark Under Review
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedGrievanceId(isOpen ? null : g.id)}
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline"
                            >
                              {isOpen ? 'Hide Draft' : 'View Draft'}
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition ${isOpen ? 'rotate-180' : ''}`}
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
            )}

            {activeTab === 'welfare' && (
              <div className="space-y-3">
                {eligibilityChecks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D1D5DB] py-10 text-center text-xs text-[#6B7280]">
                    No eligibility checks recorded yet.
                  </div>
                ) : (
                  eligibilityChecks.map((check) => (
                    <div
                      key={check.id}
                      className="rounded-xl border border-[#E5E7EB] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#111827]">
                            {check.citizen_name || 'Citizen'}
                          </span>
                          <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[10.5px] font-semibold text-[#1E3A5F]">
                            {check.scheme_name || check.scheme_code}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          {check.matched_reason}
                        </p>
                        {check.village_or_ward && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#9CA3AF]">
                            <MapPin className="h-3 w-3" />
                            {check.village_or_ward}, {check.district || 'Visakhapatnam'}
                          </p>
                        )}
                      </div>
                      <span
                        className={`self-start sm:self-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          check.eligible
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-zinc-50 text-zinc-600 border-zinc-200'
                        }`}
                      >
                        {check.eligible ? 'Eligible' : 'Manual Screening'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
