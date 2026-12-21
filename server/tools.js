import crypto from 'node:crypto';
import { BUSINESS_PROFILE, getAgentForTool } from './prompts.js';

/**
 * In-memory runtime store for the demo/full-stack server.
 * Structured so swapping in Postgres/Supabase/SQLite later is a drop-in change.
 */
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
  // Skip Sunday since the studio is closed
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatLocalDate(d);
}

function getDayNameFromISO(isoDate) {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
}

function makeConfirmationCode() {
  return `AURA-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

function createInitialState() {
  return {
    bookings: [],
    feedback: [],
    activity: [],
  };
}

const store = createInitialState();

export function getStateSnapshot() {
  return {
    bookings: [...store.bookings],
    feedback: [...store.feedback],
    activity: [...store.activity],
    business: {
      name: BUSINESS_PROFILE.name,
      agentName: BUSINESS_PROFILE.agentName,
      services: BUSINESS_PROFILE.services,
    },
  };
}

export function resetStore() {
  store.bookings = [];
  store.feedback = [];
  store.activity = [];
  return getStateSnapshot();
}

export function cancelBooking(bookingId) {
  const idx = store.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) return null;
  const [removed] = store.bookings.splice(idx, 1);
  store.activity.unshift({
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

function normalizeTime(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function getSlotsForDate(date) {
  const dayName = getDayNameFromISO(date);
  if (!dayName) {
    return { dayName: 'unknown', closed: false, allSlots: DEFAULT_SLOTS };
  }
  const schedule = BUSINESS_PROFILE.weeklyHours[dayName];
  if (schedule?.closed) {
    return { dayName, closed: true, allSlots: [] };
  }
  if (dayName === 'saturday') {
    return { dayName, closed: false, allSlots: SATURDAY_SLOTS };
  }
  return { dayName, closed: false, allSlots: DEFAULT_SLOTS };
}

/**
 * Individual tool handlers invoked via POST /api/agent/tool.
 */
const toolHandlers = {
  get_business_timings(args = {}) {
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

  check_available_slots(args = {}) {
    const date =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())
        ? args.date.trim()
        : getDefaultNextOpenDate();
    const service =
      typeof args.service === 'string' && args.service.trim()
        ? args.service.trim()
        : 'Initial Consultation';

    const { dayName, closed, allSlots } = getSlotsForDate(date);
    if (closed) {
      const fallbackDate = getDefaultNextOpenDate();
      return {
        date,
        day: dayName,
        service,
        closed: true,
        availableSlots: [],
        nextOpenDate: fallbackDate,
        summary: `We are closed on ${dayName} (${date}). Our next open day is ${fallbackDate}.`,
      };
    }

    const bookedTimes = new Set(
      store.bookings
        .filter((b) => b.date === date)
        .map((b) => normalizeTime(b.time))
    );
    const availableSlots = allSlots.filter((slot) => !bookedTimes.has(normalizeTime(slot)));

    return {
      date,
      day: dayName,
      service,
      closed: false,
      timezone: BUSINESS_PROFILE.timezone,
      availableSlots,
      bookedCount: bookedTimes.size,
      summary: availableSlots.length
        ? `${availableSlots.length} slots open for ${service} on ${date}: ${availableSlots.join(', ')}.`
        : `No slots remain on ${date}. Please try another day.`,
    };
  },

  book_appointment(args = {}) {
    const customerName = String(args.customerName || args.name || '').trim();
    const date =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())
        ? args.date.trim()
        : getDefaultNextOpenDate();
    const time = String(args.time || '').trim();
    const service = String(args.service || 'Initial Consultation').trim();
    const phone = String(args.phone || '').trim();
    const notes = String(args.notes || '').trim();

    if (!customerName || !time || !phone) {
      const error = new Error(
        'customerName, time, and phone are required to book an appointment.'
      );
      error.statusCode = 400;
      throw error;
    }

    const { dayName, closed } = getSlotsForDate(date);
    if (closed) {
      const error = new Error(`Studio is closed on ${dayName} (${date}).`);
      error.statusCode = 409;
      throw error;
    }

    const alreadyBooked = store.bookings.some(
      (b) => b.date === date && normalizeTime(b.time) === normalizeTime(time)
    );
    if (alreadyBooked) {
      const error = new Error(`${time} on ${date} is already booked. Please choose another slot.`);
      error.statusCode = 409;
      throw error;
    }

    const booking = {
      id: makeId('bk'),
      confirmationCode: makeConfirmationCode(),
      customerName,
      service,
      date,
      time: normalizeTime(time),
      phone: phone || 'Not provided',
      notes,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    store.bookings.unshift(booking);

    return {
      confirmed: true,
      booking,
      summary: `Booked ${service} for ${customerName} on ${date} at ${booking.time}. Confirmation code: ${booking.confirmationCode}.`,
    };
  },

  collect_feedback(args = {}) {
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
      feedback: entry,
      summary: `Thank you, ${customerName}. Recorded ${rating}/5 feedback.`,
    };
  },
};

export const SUPPORTED_TOOLS = Object.keys(toolHandlers);

/**
 * Executes a tool by name via runTool(toolName, args, options), appends a
 * structured log object to the Activity Feed, and returns that log object
 * along with the updated dashboard state snapshot.
 */
export function runTool(toolName, args = {}, options = {}) {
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
    store.activity.unshift(log);
    if (store.activity.length > 100) store.activity.length = 100;
    err.log = log;
    throw err;
  }

  try {
    const result = handler(args);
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
    store.activity.unshift(log);
    if (store.activity.length > 100) store.activity.length = 100;

    return {
      ok: true,
      ...log,
      log,
      activity: log,
      state: getStateSnapshot(),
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
    store.activity.unshift(log);
    if (store.activity.length > 100) store.activity.length = 100;
    err.log = log;
    throw err;
  }
}

export function executeAgentTool({ toolName, tool, args = {}, source = 'live' }) {
  return runTool(toolName || tool, args, { source });
}
