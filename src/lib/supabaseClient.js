import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '');
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim().replace(/^["']|["']$/g, '');

function isValidHttpUrl(value) {
  if (!value || value.startsWith('your_')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const hasValidKey = Boolean(rawAnonKey && !rawAnonKey.startsWith('your_'));
const hasValidUrl = isValidHttpUrl(rawUrl);

function initSupabaseClient() {
  if (!hasValidUrl || !hasValidKey) {
    console.warn(
      "[Your'sమిత్ర] Supabase Realtime disabled: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing or invalid. Falling back to /api/state polling."
    );
    return null;
  }

  try {
    return createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  } catch (err) {
    console.warn(
      "[Your'sమిత్ర] Failed to initialize Supabase client; falling back to /api/state polling:",
      err?.message || err
    );
    return null;
  }
}

export const supabaseClient = initSupabaseClient();
export const isRealtimeConfigured = Boolean(supabaseClient);

const REALTIME_TABLES = [
  'scam_alerts',
  'eligibility_checks',
  'grievances',
  'office_appointments',
  'call_logs',
];

/**
 * Subscribe to Supabase Realtime postgres_changes across Sahayak AI tables.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToOfficerDashboard(onChange, onStatus) {
  if (!supabaseClient) {
    onStatus?.('api-poll');
    return () => {};
  }

  try {
    let channel = supabaseClient.channel('sahayak-officer-dashboard');
    for (const table of REALTIME_TABLES) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        (payload) => onChange({ table, payload })
      );
    }

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        onStatus?.('realtime-live');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatus?.('api-poll');
      }
    });

    return () => {
      try {
        supabaseClient.removeChannel(channel);
      } catch {
        // Ignore cleanup errors
      }
    };
  } catch (err) {
    console.warn("[Your'sమిత్ర] Realtime subscription failed:", err?.message || err);
    onStatus?.('api-poll');
    return () => {};
  }
}
