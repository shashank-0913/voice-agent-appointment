/**
 * Local mock/demo fallback engine so the UI remains 100% functional even when
 * deployed as a static demo without a running Express backend or ElevenLabs credits.
 */

const WEEKLY_HOURS = {
  monday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
  tuesday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
  wednesday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
  thursday: { open: '09:00', close: '20:00', label: '9:00 AM – 8:00 PM' },
  friday: { open: '09:00', close: '18:00', label: '9:00 AM – 6:00 PM' },
  saturday: { open: '10:00', close: '16:00', label: '10:00 AM – 4:00 PM' },
  sunday: { closed: true, label: 'Closed' },
};

const SERVICES = [
  { name: 'Initial Consultation', durationMinutes: 30, price: '$85' },
  { name: 'Deep Recovery Therapy', durationMinutes: 60, price: '$145' },
  { name: 'Preventive Checkup', durationMinutes: 45, price: '$110' },
  { name: 'Signature Renewal Session', durationMinutes: 60, price: '$160' },
];

const DEFAULT_SLOTS = ['09:30 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '04:45 PM'];
const SATURDAY_SLOTS = ['10:30 AM', '11:30 AM', '01:00 PM', '02:30 PM'];

export function getNextOpenDateISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextOpenDayLabel() {
  const iso = getNextOpenDateISO();
  const parsed = new Date(`${iso}T12:00:00`);
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `APT-${out}`;
}

function makeLocalId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeTime(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

const TOOL_AGENT_MAP = {
  get_business_timings: 'Receptionist Agent',
  check_available_slots: 'Scheduler Agent',
  book_appointment: 'Scheduler Agent',
  cancel_booking: 'Scheduler Agent',
  collect_feedback: 'Feedback Agent',
  transfer_to_human: 'Receptionist Agent',
};

export function getAgentForTool(toolName) {
  return TOOL_AGENT_MAP[toolName] || 'Receptionist Agent';
}

export function runLocalFallbackTool({ toolName, tool, args = {}, currentState, source = 'demo-fallback' }) {
  const resolvedTool = toolName || tool;
  const nextBookings = [...(currentState.bookings || [])];
  const nextFeedback = [...(currentState.feedback || [])];
  const nextActivity = [...(currentState.activity || [])];
  let result;

  if (resolvedTool === 'get_business_timings') {
    const requestedDay = typeof args.day === 'string' ? args.day.trim().toLowerCase() : '';
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const resolvedDay = requestedDay === 'today' ? todayName : requestedDay;

    if (resolvedDay && WEEKLY_HOURS[resolvedDay]) {
      const info = WEEKLY_HOURS[resolvedDay];
      result = {
        businessName: 'Aura Wellness Studio',
        address: '418 Mercer St, Suite 3B, New York, NY 10012',
        phone: '+1 (212) 555-0194',
        timezone: 'America/New_York',
        day: resolvedDay,
        hours: info.label,
        isClosed: Boolean(info.closed),
        services: SERVICES,
        summary: info.closed
          ? `Aura Wellness Studio is closed on ${resolvedDay}.`
          : `Aura Wellness Studio is open ${info.label} on ${resolvedDay} (America/New_York).`,
      };
    } else {
      result = {
        businessName: 'Aura Wellness Studio',
        address: '418 Mercer St, Suite 3B, New York, NY 10012',
        phone: '+1 (212) 555-0194',
        timezone: 'America/New_York',
        weeklyHours: WEEKLY_HOURS,
        services: SERVICES,
        summary: 'Open Mon–Wed 9 AM–7 PM, Thu 9 AM–8 PM, Fri 9 AM–6 PM, Sat 10 AM–4 PM. Closed Sundays.',
      };
    }
  } else if (resolvedTool === 'check_available_slots') {
    const date = args.date || getNextOpenDateISO();
    const service = args.service || 'Initial Consultation';
    const dayName = new Date(`${date}T12:00:00`)
      .toLocaleDateString('en-US', { weekday: 'long' })
      .toLowerCase();
    const pool = dayName === 'saturday' ? SATURDAY_SLOTS : DEFAULT_SLOTS;
    const booked = new Set(
      nextBookings.filter((b) => b.date === date).map((b) => normalizeTime(b.time))
    );
    const availableSlots =
      dayName === 'sunday' ? [] : pool.filter((s) => !booked.has(normalizeTime(s)));

    result = {
      date,
      day: dayName,
      service,
      closed: dayName === 'sunday',
      availableSlots,
      summary: availableSlots.length
        ? `${availableSlots.length} slots open for ${service} on ${date}: ${availableSlots.join(', ')}.`
        : `No slots remain on ${date}.`,
    };
  } else if (resolvedTool === 'book_appointment') {
    const date = args.date || getNextOpenDateISO();
    const time = normalizeTime(args.time || '10:30 AM');
    const booking = {
      id: makeLocalId('bk'),
      confirmationCode: makeCode(),
      customerName: args.customerName || 'Guest Caller',
      service: args.service || 'Initial Consultation',
      date,
      time,
      phone: args.phone || 'Not provided',
      notes: args.notes || '',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    nextBookings.unshift(booking);
    result = {
      confirmed: true,
      booking,
      summary: `Booked ${booking.service} for ${booking.customerName} on ${date} at ${time}. Confirmation code: ${booking.confirmationCode}.`,
    };
  } else if (resolvedTool === 'collect_feedback') {
    const entry = {
      id: makeLocalId('fb'),
      customerName: args.customerName || 'Caller',
      rating: Math.max(1, Math.min(5, Math.round(Number(args.rating) || 5))),
      comment: args.comment || 'Great experience!',
      createdAt: new Date().toISOString(),
    };
    nextFeedback.unshift(entry);
    result = {
      recorded: true,
      feedback: entry,
      summary: `Thank you, ${entry.customerName}. Recorded ${entry.rating}/5 feedback.`,
    };
  } else if (resolvedTool === 'transfer_to_human') {
    const phone = '+919390836669';
    const whatsappUrl = 'https://wa.me/919390836669';
    const reason = String(args.reason || '').trim();
    const customerName = String(args.customerName || args.name || '').trim();
    result = {
      transferred: true,
      phone,
      whatsapp_url: whatsappUrl,
      ...(customerName ? { customerName } : {}),
      ...(reason ? { reason } : {}),
      summary: `Connecting you to human support. You can call ${phone} or chat with our team on WhatsApp.`,
    };
  } else {
    throw new Error(`Unsupported tool "${resolvedTool}"`);
  }

  const log = {
    id: makeLocalId('act'),
    agent: getAgentForTool(resolvedTool),
    toolName: resolvedTool,
    tool: resolvedTool,
    status: 'success',
    source,
    timestamp: new Date().toISOString(),
    durationMs: Math.floor(18 + Math.random() * 24),
    args,
    result,
  };
  nextActivity.unshift(log);

  return {
    ok: true,
    ...log,
    log,
    activity: log,
    state: {
      bookings: nextBookings,
      feedback: nextFeedback,
      activity: nextActivity,
    },
    offlineFallback: true,
  };
}

const SAMPLE_CALLERS = [
  { name: 'Maya Lin', phone: '+1 (212) 555-0148', service: 'Deep Recovery Therapy', notes: 'Prefers a quiet room', comment: 'Super quick and calm booking experience — Clara felt genuinely helpful.' },
  { name: 'Daniel Brooks', phone: '+1 (646) 555-0182', service: 'Initial Consultation', notes: 'First-time visitor', comment: 'Loved how effortlessly she checked open times and confirmed my slot.' },
  { name: 'Sofia Patel', phone: '+1 (917) 555-0126', service: 'Signature Renewal Session', notes: 'Returning member', comment: 'Clear, polite, and zero hold time. Five stars.' },
  { name: 'Ethan Morales', phone: '+1 (212) 555-0173', service: 'Preventive Checkup', notes: 'Morning preferred', comment: 'Fast, accurate answers about hours and availability.' },
];

export function buildSimulationScript(runIndex = 0) {
  const caller = SAMPLE_CALLERS[runIndex % SAMPLE_CALLERS.length];
  const date = getNextOpenDateISO();
  const dayLabel = getNextOpenDayLabel();

  return {
    caller,
    date,
    dayLabel,
    steps: [
      {
        type: 'say',
        role: 'agent',
        orbState: 'speaking',
        text: 'Hello! Thanks for calling. I can help you with our timings, booking an appointment, or taking feedback. How can I help today?',
        delayMs: 950,
      },
      {
        type: 'say',
        role: 'user',
        orbState: 'listening',
        text: 'Hey Clara, what are your hours this week?',
        delayMs: 900,
      },
      {
        type: 'tool',
        tool: 'get_business_timings',
        args: { day: 'all' },
        targetTab: 'activity',
        delayMs: 650,
      },
      {
        type: 'say',
        role: 'agent',
        orbState: 'speaking',
        text: "We're open Monday through Wednesday 9 AM to 7 PM, Thursday until 8 PM, Friday until 6 PM, and Saturday 10 to 4. We're closed Sundays.",
        delayMs: 1100,
      },
      {
        type: 'say',
        role: 'user',
        orbState: 'listening',
        text: `Great — do you have any ${caller.service} slots open on ${dayLabel}?`,
        delayMs: 950,
      },
      {
        type: 'tool',
        tool: 'check_available_slots',
        args: { service: caller.service },
        targetTab: 'activity',
        delayMs: 700,
      },
      {
        type: 'say',
        role: 'agent',
        orbState: 'speaking',
        dynamicText: (ctx) => {
          const slots = ctx.lastSlots || [];
          if (!slots.length) {
            return `It looks like we're fully booked right now. Would you like to check another day?`;
          }
          const preview = slots.slice(0, 3).join(', ');
          const when = ctx.chosenDate || dayLabel;
          return `I have ${preview} open on ${when}. Which slot works, and what name and phone number should I book it under?`;
        },
        delayMs: 1050,
      },
      {
        type: 'say',
        role: 'user',
        orbState: 'listening',
        dynamicText: (ctx) => {
          const chosen = ctx.chosenSlot || '10:00 AM';
          return `${chosen} works! My name is ${caller.name} and my number is ${caller.phone}.`;
        },
        delayMs: 900,
      },
      {
        type: 'tool',
        tool: 'book_appointment',
        dynamicArgs: (ctx) => ({
          customerName: caller.name,
          slotId: ctx.chosenSlotId || undefined,
          date: ctx.chosenDate || date,
          time: ctx.chosenSlot || '10:00 AM',
          service: caller.service,
          phone: caller.phone,
          notes: caller.notes,
        }),
        targetTab: 'bookings',
        delayMs: 750,
      },
      {
        type: 'say',
        role: 'agent',
        orbState: 'speaking',
        dynamicText: (ctx) => {
          const code = ctx.confirmationCode || 'APT-DEMO';
          const slot = ctx.chosenSlot || '10:00 AM';
          const when = ctx.chosenDate || dayLabel;
          return `You're all set for ${caller.service} on ${when} at ${slot}. Your booking ID is ${code}. How was your call today?`;
        },
        delayMs: 1150,
      },
      {
        type: 'say',
        role: 'user',
        orbState: 'listening',
        text: `Five out of five — ${caller.comment}`,
        delayMs: 900,
      },
      {
        type: 'tool',
        tool: 'collect_feedback',
        args: {
          customerName: caller.name,
          rating: 5,
          comment: caller.comment,
        },
        targetTab: 'feedback',
        delayMs: 700,
      },
      {
        type: 'say',
        role: 'agent',
        orbState: 'speaking',
        text: `Thank you so much, ${caller.name}! We look forward to seeing you on ${dayLabel}. Have a wonderful day.`,
        delayMs: 950,
      },
    ],
  };
}
