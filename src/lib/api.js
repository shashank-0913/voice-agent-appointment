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

export async function invokeAgentTool({ toolName, tool, args = {}, source = 'live', currentState }) {
  const resolvedTool = toolName || tool;
  try {
    const res = await fetch(buildUrl('/api/agent/tool'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: resolvedTool, args, source }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const log = data.log || data.activity || null;
      return {
        ok: false,
        backendOnline: true,
        toolName: resolvedTool,
        tool: resolvedTool,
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
    // Graceful client-side fallback when Express server isn't running
    const fallback = runLocalFallbackTool({
      toolName: resolvedTool,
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

export async function cancelBookingById(bookingId, currentState) {
  try {
    const res = await fetch(buildUrl(`/api/bookings/${encodeURIComponent(bookingId)}`), {
      method: 'DELETE',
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
        bookings: (currentState.bookings || []).filter((b) => b.id !== bookingId),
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
      state: { bookings: [], feedback: [], activity: [] },
    };
  }
}
