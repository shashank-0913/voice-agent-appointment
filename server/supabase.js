import { PostgrestClient } from '@supabase/postgrest-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseServiceKey &&
    !supabaseUrl.startsWith('your_') &&
    !supabaseServiceKey.startsWith('your_')
);

/**
 * PostgREST client targeting Supabase /rest/v1.
 * Avoids Node 20 WebSocket initialization errors from @supabase/realtime-js
 * while giving full typed access to slots, bookings, and feedback.
 */
export const db = isSupabaseConfigured
  ? new PostgrestClient(`${supabaseUrl}/rest/v1`, {
      headers: {
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
      },
    })
  : null;

/**
 * Row mappers matching the live Supabase tables:
 *   slots:    id, date, time, status
 *   bookings: booking_id, slot_id, customer_name, phone, date, time, created_at
 *   feedback: id, rating, comment, customer_name, created_at
 */
export function mapSlotFromDb(row) {
  return {
    id: row.id,
    date: row.date,
    time: row.time,
    status: row.status || 'available',
  };
}

export function mapBookingFromDb(row) {
  return {
    id: row.booking_id,
    confirmationCode: row.booking_id,
    slotId: row.slot_id || null,
    customerName: row.customer_name,
    service: 'Appointment',
    date: row.date,
    time: row.time,
    phone: row.phone || 'Not provided',
    notes: '',
    status: 'confirmed',
    createdAt: row.created_at,
  };
}

export function mapFeedbackFromDb(row) {
  return {
    id: row.id,
    customerName: row.customer_name || 'Caller',
    rating: row.rating,
    comment: row.comment || '',
    createdAt: row.created_at,
  };
}
