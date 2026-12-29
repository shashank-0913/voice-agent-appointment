import { API_BASE_URL } from '../config/agent';
import { runLocalFallbackTool } from './demoEngine';

function buildUrl(path) {
  return `${API_BASE_URL}${path}`;
}

export async function fetchServerState() {
  try {
    const res = await fetch(buildUrl('/api/state'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, backendOnline: true, state: data };
  } catch {
    return { ok: false, backendOnline: false, state: null };
  }
}

export async function fetchSignedUrl() {
  try {
    const res = await fetch(buildUrl('/api/get-signed-url'));
    const data = await res.json().catch(() => ({}));
    return {
      backendOnline: true,
      signedUrl: data.signedUrl || null,
      mode: data.mode || (data.signedUrl ? 'live' : 'demo'),
      message: data.message || data.error || null,
    };
  } catch {
    return {
      backendOnline: false,
      signedUrl: null,
      mode: 'demo',
      message: 'Backend API unavailable — running in local Demo Mode.',
    };
  }
}

export async function invokeAgentTool({
  toolName,
  args = {},
  source = 'live',
  currentState,
}) {
  try {
    const res = await fetch(buildUrl('/api/agent/tool'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName, args, source }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const log = data.log || data.activity || null;
      return {
        ok: false,
        backendOnline: true,
        toolName,
        error: data.error || `Tool error (${res.status})`,
        log,
        activity: log,
        state: data.state || currentState,
      };
    }

    return {
      ...data,
      backendOnline: true,
      offlineFallback: false,
    };
  } catch {
    const fallback = runLocalFallbackTool({
      toolName,
      args,
      currentState,
      source: `${source}-local`,
    });
    return {
      ...fallback,
      backendOnline: false,
    };
  }
}

export async function patchGrievanceStatus(id, status, currentState) {
  try {
    const res = await fetch(buildUrl(`/api/grievances/${encodeURIComponent(id)}`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, backendOnline: true, state: data.state };
  } catch {
    return {
      ok: true,
      backendOnline: false,
      state: {
        ...currentState,
        grievances: (currentState.grievances || []).map((g) =>
          g.id === id ? { ...g, status } : g
        ),
      },
    };
  }
}

export async function sendCitizenOtp({ channel = 'phone', contact }) {
  try {
    const res = await fetch(buildUrl('/api/auth/send-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel, contact }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Unable to send OTP.' };
    }
    return data;
  } catch {
    return {
      ok: false,
      error: 'Unable to reach OTP server. Make sure the backend server is running.',
    };
  }
}

export async function verifyCitizenOtp({
  channel = 'phone',
  contact,
  otp,
  full_name,
}) {
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  try {
    const res = await fetch(buildUrl('/api/auth/verify-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel,
        contact,
        otp: cleanOtp,
        full_name,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or expired OTP' };
    }
    return data;
  } catch {
    return {
      ok: false,
      error: 'Unable to reach OTP server. Make sure the backend server is running.',
    };
  }
}

export async function sendOfficerOtp({ aadhaar_masked, aadhaar_hash, phone }) {
  try {
    const res = await fetch(buildUrl('/api/officer/send-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aadhaar_masked, aadhaar_hash, phone }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Unable to send officer OTP.' };
    }
    return data;
  } catch {
    return {
      ok: false,
      error: 'Unable to reach OTP server. Make sure the backend server is running.',
    };
  }
}

export async function verifyOfficerOtp({ aadhaar_masked, aadhaar_hash, phone, otp }) {
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();
  try {
    const res = await fetch(buildUrl('/api/officer/verify-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aadhaar_masked, aadhaar_hash, phone, otp: cleanOtp }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or expired OTP' };
    }
    return data;
  } catch {
    return {
      ok: false,
      error: 'Unable to reach OTP server. Make sure the backend server is running.',
    };
  }
}

export async function patchAppointmentStatus(id, status, currentState) {
  try {
    const res = await fetch(buildUrl(`/api/appointments/${encodeURIComponent(id)}`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, backendOnline: true, appointment: data.appointment, state: data.state };
  } catch {
    return {
      ok: true,
      backendOnline: false,
      state: {
        ...currentState,
        office_appointments: (currentState.office_appointments || []).map((a) =>
          a.id === id || a.booking_id === id ? { ...a, status } : a
        ),
      },
    };
  }
}

export async function sendCitizenSummary({ phone, schemes, missingTotal, language }) {
  try {
    const res = await fetch(buildUrl('/api/citizen/send-summary'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, schemes, missingTotal, language }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Unable to send summary.' };
    }
    return data;
  } catch {
    return {
      ok: true,
      sent: false,
      message: 'Summary prepared locally (API server offline).',
    };
  }
}

export async function confirmSlotBookingWhatsApp(payload) {
  try {
    const res = await fetch(buildUrl('/api/bookings/confirm'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || `Booking confirmation failed (HTTP ${res.status})`,
      };
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Unable to reach /api/bookings/confirm.',
    };
  }
}

export async function resetAllState() {
  try {
    const res = await fetch(buildUrl('/api/reset'), { method: 'POST' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, backendOnline: true, state: data.state };
  } catch {
    return {
      ok: true,
      backendOnline: false,
      state: {
        scam_alerts: [],
        eligibility_checks: [],
        citizens: [],
        households: [],
        grievances: [],
        office_appointments: [],
        activity: [],
      },
    };
  }
}
