import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { BUSINESS_PROFILE, getAgentForTool } from './prompts.js';
import { mapBookingFromDb, mapFeedbackFromDb, mapSlotFromDb } from './supabase.js';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseServiceRoleKey &&
    !supabaseUrl.startsWith('your_') &&
    !supabaseServiceRoleKey.startsWith('your_')
);

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        transport: ws,
      },
    })
  : null;

const DEFAULT_SLOTS = ['09:30 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '04:45 PM'];
const SATURDAY_SLOTS = ['10:30 AM', '11:30 AM', '01:00 PM', '02:30 PM'];

function formatLocalDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultNextOpenDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatLocalDate(d);
}

function getDayNameFromISO(isoDate) {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
}

function generateBookingId() {
  return `APT-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeTime(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function normalizeWhatsAppPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function isConfiguredSecret(value) {
  const trimmed = String(value || '').trim();
  return Boolean(trimmed && !trimmed.startsWith('your_'));
}

async function sendWhatsAppConfirmation({
  phone,
  customerName,
  bookingId,
  date,
  time,
  service,
}) {
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const token = (process.env.WHATSAPP_TOKEN || '').trim();
  const templateName = (process.env.WHATSAPP_TEMPLATE_NAME || 'hello_world').trim();
  const languageCode = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();

  if (!isConfiguredSecret(phoneNumberId) || !isConfiguredSecret(token)) {
    return {
      whatsapp_sent: false,
      whatsapp_error: {
        message: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TOKEN is not configured.',
      },
    };
  }

  const to = normalizeWhatsAppPhone(phone);
  if (!to || to.length < 10) {
    return {
      whatsapp_sent: false,
      whatsapp_to: to || null,
      whatsapp_error: {
        message: 'Invalid phone number for WhatsApp confirmation.',
      },
    };
  }

  const url = `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`;
  const templatePayload =
    templateName === 'hello_world'
      ? {
          name: 'hello_world',
          language: { code: languageCode },
        }
      : {
          name: templateName,
          language: { code: languageCode },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: customerName },
                { type: 'text', text: bookingId },
                { type: 'text', text: date },
                { type: 'text', text: time },
                { type: 'text', text: service },
              ],
            },
          ],
        };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: templatePayload,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        whatsapp_sent: false,
        whatsapp_to: to,
        whatsapp_template: templateName,
        whatsapp_status: response.status,
        whatsapp_error: data?.error || data || { message: `Meta API returned ${response.status}` },
      };
    }

    return {
      whatsapp_sent: true,
      whatsapp_to: to,
      whatsapp_template: templateName,
      whatsapp_message_id: data?.messages?.[0]?.id || null,
    };
  } catch (err) {
    return {
      whatsapp_sent: false,
      whatsapp_to: to,
      whatsapp_template: templateName,
      whatsapp_error: {
        message: err?.message || 'Failed to reach Meta WhatsApp Cloud API.',
      },
    };
  }
}

function getFallbackSlotsForDate(date) {
  const dayName = getDayNameFromISO(date);
  if (!dayName) return { dayName: 'unknown', closed: false, allSlots: DEFAULT_SLOTS };
  const schedule = BUSINESS_PROFILE.weeklyHours[dayName];
  if (schedule?.closed) return { dayName, closed: true, allSlots: [] };
  if (dayName === 'saturday') return { dayName, closed: false, allSlots: SATURDAY_SLOTS };
  return { dayName, closed: false, allSlots: DEFAULT_SLOTS };
}

/**
 * In-memory mock fallback store used when SUPABASE_URL or
 * SUPABASE_SERVICE_ROLE_KEY is missing (or unreachable).
 * Activity logs are always kept in memory for the dashboard feed.
 */
const store = {
  bookings: [],
  feedback: [],
  activity: [],
};

function recordActivity(entry) {
  store.activity.unshift(entry);
  if (store.activity.length > 100) store.activity.length = 100;
}

export async function getStateSnapshot() {
  if (!supabase) {
    return {
      bookings: [...store.bookings],
      feedback: [...store.feedback],
      activity: [...store.activity],
      slots: [],
      storage: 'memory',
      business: {
        name: BUSINESS_PROFILE.name,
        agentName: BUSINESS_PROFILE.agentName,
        services: BUSINESS_PROFILE.services,
      },
    };
  }

  try {
    const [bookingsRes, feedbackRes, slotsRes] = await Promise.all([
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('feedback').select('*').order('created_at', { ascending: false }),
      supabase
        .from('slots')
        .select('*')
        .order('date', { ascending: true })
        .order('time', { ascending: true }),
    ]);

    if (bookingsRes.error) throw bookingsRes.error;
    if (feedbackRes.error) throw feedbackRes.error;
    if (slotsRes.error) throw slotsRes.error;

    return {
      bookings: (bookingsRes.data || []).map(mapBookingFromDb),
      feedback: (feedbackRes.data || []).map(mapFeedbackFromDb),
      slots: (slotsRes.data || []).map(mapSlotFromDb),
      activity: [...store.activity],
      storage: 'supabase',
      business: {
        name: BUSINESS_PROFILE.name,
        agentName: BUSINESS_PROFILE.agentName,
        services: BUSINESS_PROFILE.services,
      },
    };
  } catch (err) {
    console.warn('[supabase] getStateSnapshot failed, using memory fallback:', err.message);
    return {
      bookings: [...store.bookings],
      feedback: [...store.feedback],
      activity: [...store.activity],
      slots: [],
      storage: 'memory-fallback',
      business: {
        name: BUSINESS_PROFILE.name,
        agentName: BUSINESS_PROFILE.agentName,
        services: BUSINESS_PROFILE.services,
      },
    };
  }
}

export async function resetStore() {
  store.bookings = [];
  store.feedback = [];
  store.activity = [];

  if (supabase) {
    try {
      await supabase.from('bookings').delete().not('booking_id', 'is', null);
      await supabase.from('feedback').delete().not('id', 'is', null);
      await supabase.from('slots').update({ status: 'available' }).eq('status', 'booked');
    } catch (err) {
      console.warn('[supabase] resetStore error:', err.message);
    }
  }

  return getStateSnapshot();
}

export async function cancelBooking(bookingId) {
  if (supabase) {
    const { data: existing, error: fetchErr } = await supabase
      .from('bookings')
      .select('*')
      .eq('booking_id', bookingId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing) return null;

    const { error: deleteErr } = await supabase
      .from('bookings')
      .delete()
      .eq('booking_id', bookingId);
    if (deleteErr) throw deleteErr;

    if (existing.slot_id) {
      await supabase
        .from('slots')
        .update({ status: 'available' })
        .eq('id', existing.slot_id);
    }

    const removed = mapBookingFromDb(existing);
    recordActivity({
      id: makeId('act'),
      agent: getAgentForTool('cancel_booking'),
      toolName: 'cancel_booking',
      tool: 'cancel_booking',
      status: 'success',
      source: 'dashboard',
      timestamp: new Date().toISOString(),
      durationMs: 0,
      args: { bookingId },
      result: {
        cancelled: true,
        confirmationCode: removed.confirmationCode,
        slotId: removed.slotId,
      },
    });
    return removed;
  }

  const idx = store.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) return null;
  const [removed] = store.bookings.splice(idx, 1);
  recordActivity({
    id: makeId('act'),
    agent: getAgentForTool('cancel_booking'),
    toolName: 'cancel_booking',
    tool: 'cancel_booking',
    status: 'success',
    source: 'dashboard',
    timestamp: new Date().toISOString(),
    durationMs: 0,
    args: { bookingId },
    result: { cancelled: true, confirmationCode: removed.confirmationCode },
  });
  return removed;
}

/**
 * Individual tool handlers invoked via runTool(toolName, args, options).
 */
const toolHandlers = {
  async get_business_timings(args = {}) {
    const requestedDay = typeof args.day === 'string' ? args.day.trim().toLowerCase() : '';
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const resolvedDay = requestedDay === 'today' ? todayName : requestedDay;

    if (resolvedDay && BUSINESS_PROFILE.weeklyHours[resolvedDay]) {
      const info = BUSINESS_PROFILE.weeklyHours[resolvedDay];
      return {
        businessName: BUSINESS_PROFILE.name,
        address: BUSINESS_PROFILE.address,
        phone: BUSINESS_PROFILE.phone,
        timezone: BUSINESS_PROFILE.timezone,
        day: resolvedDay,
        hours: info.label,
        isClosed: Boolean(info.closed),
        services: BUSINESS_PROFILE.services,
        summary: info.closed
          ? `${BUSINESS_PROFILE.name} is closed on ${resolvedDay}.`
          : `${BUSINESS_PROFILE.name} is open ${info.label} on ${resolvedDay} (${BUSINESS_PROFILE.timezone}).`,
      };
    }

    return {
      businessName: BUSINESS_PROFILE.name,
      address: BUSINESS_PROFILE.address,
      phone: BUSINESS_PROFILE.phone,
      email: BUSINESS_PROFILE.email,
      timezone: BUSINESS_PROFILE.timezone,
      weeklyHours: BUSINESS_PROFILE.weeklyHours,
      services: BUSINESS_PROFILE.services,
      summary:
        'Open Mon–Wed 9 AM–7 PM, Thu 9 AM–8 PM, Fri 9 AM–6 PM, Sat 10 AM–4 PM. Closed Sundays.',
    };
  },

  async check_available_slots(args = {}) {
    const requestedDate =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())
        ? args.date.trim()
        : null;
    const service =
      typeof args.service === 'string' && args.service.trim()
        ? args.service.trim()
        : 'Initial Consultation';

    if (supabase) {
      let query = supabase
        .from('slots')
        .select('*')
        .eq('status', 'available')
        .order('date', { ascending: true })
        .order('time', { ascending: true });

      if (requestedDate) {
        query = query.eq('date', requestedDate);
      }

      const { data: availableRows, error } = await query;
      if (error) throw error;

      let rows = availableRows || [];
      let fallbackSuggestions = false;

      if (requestedDate && rows.length === 0) {
        const { data: upcoming } = await supabase
          .from('slots')
          .select('*')
          .eq('status', 'available')
          .order('date', { ascending: true })
          .order('time', { ascending: true });
        if (upcoming?.length) {
          rows = upcoming;
          fallbackSuggestions = true;
        }
      }

      const mapped = rows.map(mapSlotFromDb);
      const primaryDate = mapped[0]?.date || requestedDate || getDefaultNextOpenDate();
      const times = mapped.map((s) => s.time);

      return {
        date: primaryDate,
        requestedDate,
        day: getDayNameFromISO(primaryDate) || 'unknown',
        service,
        storage: 'supabase',
        closed: false,
        timezone: BUSINESS_PROFILE.timezone,
        slots: mapped,
        availableSlots: times,
        summary: mapped.length
          ? fallbackSuggestions
            ? `No open slots on ${requestedDate}. Next available on ${primaryDate}: ${times.join(', ')}.`
            : `${mapped.length} available ${mapped.length === 1 ? 'slot' : 'slots'} on ${primaryDate}: ${times.join(', ')}.`
          : 'No open slots are currently available in the schedule.',
      };
    }

    // In-memory mock fallback
    const date = requestedDate || getDefaultNextOpenDate();
    const { dayName, closed, allSlots } = getFallbackSlotsForDate(date);
    if (closed) {
      const fallbackDate = getDefaultNextOpenDate();
      return {
        date,
        day: dayName,
        service,
        storage: 'memory',
        closed: true,
        availableSlots: [],
        nextOpenDate: fallbackDate,
        summary: `We are closed on ${dayName} (${date}). Our next open day is ${fallbackDate}.`,
      };
    }

    const bookedTimes = new Set(
      store.bookings.filter((b) => b.date === date).map((b) => normalizeTime(b.time))
    );
    const availableSlots = allSlots.filter((slot) => !bookedTimes.has(normalizeTime(slot)));

    return {
      date,
      day: dayName,
      service,
      storage: 'memory',
      closed: false,
      timezone: BUSINESS_PROFILE.timezone,
      availableSlots,
      bookedCount: bookedTimes.size,
      summary: availableSlots.length
        ? `${availableSlots.length} slots open for ${service} on ${date}: ${availableSlots.join(', ')}.`
        : `No slots remain on ${date}. Please try another day.`,
    };
  },

  async book_appointment(args = {}) {
    const customerName = String(args.customerName || args.name || '').trim();
    const requestedSlotId = String(args.slotId || args.slot_id || '').trim();
    const requestedDate =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())
        ? args.date.trim()
        : '';
    const requestedTime = String(args.time || '').trim();
    const service = String(args.service || 'Appointment').trim();
    const phone = String(args.phone || '').trim();
    const notes = String(args.notes || '').trim();

    if (!customerName || !phone || (!requestedTime && !requestedSlotId)) {
      const error = new Error(
        'customerName, phone, and time (or slotId) are required to book an appointment.'
      );
      error.statusCode = 400;
      throw error;
    }

    if (supabase) {
      // 1. Find the requested slot in Supabase
      let slot = null;
      if (requestedSlotId) {
        const { data, error } = await supabase
          .from('slots')
          .select('*')
          .eq('id', requestedSlotId)
          .maybeSingle();
        if (error) throw error;
        slot = data;
      } else {
        let query = supabase.from('slots').select('*');
        if (requestedDate) query = query.eq('date', requestedDate);
        const { data, error } = await query;
        if (error) throw error;
        const target = normalizeTime(requestedTime);
        slot = (data || []).find((row) => normalizeTime(row.time) === target) || null;
      }

      if (!slot) {
        const error = new Error(
          requestedSlotId
            ? `Slot "${requestedSlotId}" was not found.`
            : `No slot found for ${requestedTime}${requestedDate ? ` on ${requestedDate}` : ''}. Call check_available_slots first.`
        );
        error.statusCode = 404;
        throw error;
      }

      if (slot.status !== 'available') {
        const error = new Error(
          `${slot.time} on ${slot.date} is already booked. Please choose another slot.`
        );
        error.statusCode = 409;
        throw error;
      }

      // 2. Mark the slot as 'booked' atomically
      const { data: claimedRows, error: claimErr } = await supabase
        .from('slots')
        .update({ status: 'booked' })
        .eq('id', slot.id)
        .eq('status', 'available')
        .select();

      if (claimErr) throw claimErr;
      if (!claimedRows || claimedRows.length === 0) {
        const error = new Error(
          `${slot.time} on ${slot.date} was just booked by someone else.`
        );
        error.statusCode = 409;
        throw error;
      }

      // 3. Insert into bookings with generated APT-xxxx booking_id
      const bookingId = generateBookingId();
      const { data: inserted, error: insertErr } = await supabase
        .from('bookings')
        .insert({
          booking_id: bookingId,
          slot_id: slot.id,
          customer_name: customerName,
          phone,
          date: slot.date,
          time: slot.time,
        })
        .select()
        .single();

      if (insertErr) {
        await supabase.from('slots').update({ status: 'available' }).eq('id', slot.id);
        throw insertErr;
      }

      const booking = {
        ...mapBookingFromDb(inserted),
        service,
        notes,
      };

      const whatsapp = await sendWhatsAppConfirmation({
        phone,
        customerName,
        bookingId,
        date: booking.date,
        time: booking.time,
        service,
      });

      return {
        confirmed: true,
        storage: 'supabase',
        booking_id: bookingId,
        booking,
        ...whatsapp,
        summary: `Booked ${service} for ${customerName} on ${booking.date} at ${booking.time}. Booking ID: ${bookingId}.${
          whatsapp.whatsapp_sent ? ' WhatsApp confirmation sent.' : ''
        }`,
      };
    }

    // In-memory mock fallback
    const date = requestedDate || getDefaultNextOpenDate();
    const { dayName, closed } = getFallbackSlotsForDate(date);
    if (closed) {
      const error = new Error(`Studio is closed on ${dayName} (${date}).`);
      error.statusCode = 409;
      throw error;
    }

    const alreadyBooked = store.bookings.some(
      (b) => b.date === date && normalizeTime(b.time) === normalizeTime(requestedTime)
    );
    if (alreadyBooked) {
      const error = new Error(
        `${requestedTime} on ${date} is already booked. Please choose another slot.`
      );
      error.statusCode = 409;
      throw error;
    }

    const bookingId = generateBookingId();
    const booking = {
      id: bookingId,
      confirmationCode: bookingId,
      customerName,
      service,
      date,
      time: normalizeTime(requestedTime),
      phone,
      notes,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    store.bookings.unshift(booking);

    return {
      confirmed: true,
      storage: 'memory',
      booking_id: bookingId,
      booking,
      summary: `Booked ${service} for ${customerName} on ${date} at ${booking.time}. Booking ID: ${bookingId}.`,
    };
  },

  async collect_feedback(args = {}) {
    const rawRating = Number(args.rating);
    const rating = Number.isFinite(rawRating)
      ? Math.max(1, Math.min(5, Math.round(rawRating)))
      : null;
    const comment = String(args.comment || '').trim();
    const customerName = String(args.customerName || args.name || 'Caller').trim();

    if (rating === null || !comment) {
      const error = new Error('rating (1–5) and comment are required.');
      error.statusCode = 400;
      throw error;
    }

    if (supabase) {
      const id = makeId('fb');
      const { data, error } = await supabase
        .from('feedback')
        .insert({
          id,
          rating,
          comment,
          customer_name: customerName,
        })
        .select()
        .single();

      if (error) throw error;

      const entry = mapFeedbackFromDb(data);
      return {
        recorded: true,
        storage: 'supabase',
        feedback: entry,
        summary: `Thank you, ${customerName}. Recorded ${rating}/5 feedback.`,
      };
    }

    // In-memory mock fallback
    const entry = {
      id: makeId('fb'),
      customerName,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };

    store.feedback.unshift(entry);

    return {
      recorded: true,
      storage: 'memory',
      feedback: entry,
      summary: `Thank you, ${customerName}. Recorded ${rating}/5 feedback.`,
    };
  },

  async transfer_to_human(args = {}) {
    const phone = (process.env.SUPPORT_PHONE || '+919390836669').trim();
    const digits = phone.replace(/[^\d]/g, '');
    const whatsappUrl = (
      process.env.SUPPORT_WHATSAPP_URL || `https://wa.me/${digits}`
    ).trim();
    const reason = String(args.reason || '').trim();
    const customerName = String(args.customerName || args.name || '').trim();

    return {
      transferred: true,
      phone,
      whatsapp_url: whatsappUrl,
      ...(customerName ? { customerName } : {}),
      ...(reason ? { reason } : {}),
      summary: `Connecting you to human support. You can call ${phone} or chat with our team on WhatsApp.`,
    };
  },
};

export const SUPPORTED_TOOLS = Object.keys(toolHandlers);

/**
 * Executes a tool by name via runTool(toolName, args, options), logs a
 * structured entry in the Activity Feed, and returns the log + live state.
 */
export async function runTool(toolName, args = {}, options = {}) {
  const startedAt = Date.now();
  const normalizedName = String(toolName || '').trim();
  const source = options.source || 'live';
  const agent = getAgentForTool(normalizedName);
  const handler = toolHandlers[normalizedName];

  if (!handler) {
    const err = new Error(
      `Unknown tool "${normalizedName}". Supported tools: ${SUPPORTED_TOOLS.join(', ')}`
    );
    err.statusCode = 400;
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName || 'unknown',
      tool: normalizedName || 'unknown',
      status: 'error',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result: { error: err.message },
    };
    recordActivity(log);
    err.log = log;
    throw err;
  }

  try {
    const result = await handler(args);
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName,
      tool: normalizedName,
      status: 'success',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result,
    };
    recordActivity(log);

    return {
      ok: true,
      ...log,
      log,
      activity: log,
      state: await getStateSnapshot(),
    };
  } catch (err) {
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName,
      tool: normalizedName,
      status: 'error',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result: { error: err.message },
    };
    recordActivity(log);
    err.log = log;
    throw err;
  }
}

export function executeAgentTool({ toolName, tool, args = {}, source = 'live' }) {
  return runTool(toolName || tool, args, { source });
}
