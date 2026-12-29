import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isRealtimeConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.startsWith('your_') &&
    !supabaseAnonKey.startsWith('your_')
);

export const supabaseClient = isRealtimeConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

const REALTIME_TABLES = [
  'scam_alerts',
  'eligibility_checks',
  'grievances',
  'office_appointments',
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
    supabaseClient.removeChannel(channel);
  };
}
