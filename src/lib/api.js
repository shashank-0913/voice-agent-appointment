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

export async function verifyCitizenOtp({ doc_type, doc_masked, phone, otp, full_name }) {
  try {
    const res = await fetch(buildUrl('/api/auth/verify-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ doc_type, doc_masked, phone, otp, full_name }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || 'OTP verification failed.' };
    }
    return data;
  } catch {
    // Graceful offline demo fallback when API server is not reachable
    if (String(otp || '').replace(/\D/g, '') !== '123456') {
      return { ok: false, error: 'Invalid OTP. For this prototype demo, enter 123456.' };
    }
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
    return {
      ok: true,
      storage: 'local-demo',
      session: {
        citizen_id: `cit_local_${Date.now()}`,
        full_name: full_name || 'Citizen',
        doc_type,
        doc_masked,
        phone: cleanPhone,
        phone_masked: `+91 ••••••${cleanPhone.slice(-4)}`,
        mobile_verified: true,
        verified_at: new Date().toISOString(),
      },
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
