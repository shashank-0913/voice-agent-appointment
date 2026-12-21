/**
 * Modular prompts, persona metadata, business profile, and tool definitions
 * for the Aura Wellness Studio AI voice receptionist.
 */

export const BUSINESS_PROFILE = {
  name: 'Aura Wellness Studio',
  agentName: 'Clara',
  tagline: 'Minimalist preventive care & restorative wellness',
  timezone: 'America/New_York',
  phone: '+1 (212) 555-0194',
  email: 'hello@aurawellness.studio',
  address: '418 Mercer St, Suite 3B, New York, NY 10012',
  weeklyHours: {
    monday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
    tuesday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
    wednesday: { open: '09:00', close: '19:00', label: '9:00 AM – 7:00 PM' },
    thursday: { open: '09:00', close: '20:00', label: '9:00 AM – 8:00 PM' },
    friday: { open: '09:00', close: '18:00', label: '9:00 AM – 6:00 PM' },
    saturday: { open: '10:00', close: '16:00', label: '10:00 AM – 4:00 PM' },
    sunday: { closed: true, label: 'Closed' },
  },
  services: [
    { name: 'Initial Consultation', durationMinutes: 30, price: '$85' },
    { name: 'Deep Recovery Therapy', durationMinutes: 60, price: '$145' },
    { name: 'Preventive Checkup', durationMinutes: 45, price: '$110' },
    { name: 'Signature Renewal Session', durationMinutes: 60, price: '$160' },
  ],
};

export const RECEPTIONIST_SYSTEM_PROMPT = `
You are a polite, efficient AI phone receptionist.
Keep every spoken response natural, warm, and under 2 sentences.

Rules:
1. If the caller asks for opening hours or timings, call get_business_timings.
2. If the caller wants an appointment, call check_available_slots first.
3. Never call book_appointment until the caller confirms their name, preferred slot, and phone number.
4. After booking, read back the short booking ID clearly.
5. Before ending the call—or if the caller shares a complaint/compliment—ask for a quick 1-to-5 rating and call collect_feedback.
6. If the caller gets frustrated or asks for a real person, say you will note it for a human callback.
`.trim();

export const FIRST_MESSAGE =
  'Hello! Thanks for calling. I can help you with our timings, booking an appointment, or taking feedback. How can I help today?';

export const TOOL_DESCRIPTIONS = {
  get_business_timings: {
    name: 'get_business_timings',
    agent: 'Receptionist Agent',
    description: 'Returns business hours, timezone, address, contact info, and services for Aura Wellness Studio.',
    parameters: {
      day: 'Optional weekday name (e.g. "monday", "saturday", "today").',
    },
  },
  check_available_slots: {
    name: 'check_available_slots',
    agent: 'Scheduler Agent',
    description: 'Checks open appointment time slots for a given date and optional service.',
    parameters: {
      date: 'Optional YYYY-MM-DD date string. Defaults to tomorrow.',
      service: 'Optional service name.',
    },
  },
  book_appointment: {
    name: 'book_appointment',
    agent: 'Scheduler Agent',
    description: 'Books an appointment slot and returns a unique confirmation code.',
    parameters: {
      customerName: 'Full name of the caller (required).',
      date: 'YYYY-MM-DD date string (required).',
      time: 'Time slot string such as "10:30 AM" (required).',
      service: 'Selected service name (required).',
      phone: 'Caller phone number (required).',
      notes: 'Optional caller notes.',
    },
  },
  collect_feedback: {
    name: 'collect_feedback',
    agent: 'Feedback Agent',
    description: 'Stores caller satisfaction rating (1–5) and feedback comment.',
    parameters: {
      rating: 'Integer from 1 to 5 (required).',
      comment: 'Brief caller feedback comment (required).',
      customerName: 'Optional caller name.',
    },
  },
  transfer_to_human: {
    name: 'transfer_to_human',
    agent: 'Receptionist Agent',
    description: 'Hands the caller off to human support via phone call or WhatsApp.',
    parameters: {
      reason: 'Optional brief summary of why the caller requested human support.',
      customerName: 'Optional caller name.',
    },
  },
};

export const AGENTS = {
  receptionist: {
    id: 'receptionist',
    name: 'Receptionist Agent',
    role: 'Front-desk inquiries, hours, location, and service details',
    tools: ['get_business_timings', 'transfer_to_human'],
  },
  scheduler: {
    id: 'scheduler',
    name: 'Scheduler Agent',
    role: 'Availability checks, slot reservations, and cancellations',
    tools: ['check_available_slots', 'book_appointment', 'cancel_booking'],
  },
  feedback: {
    id: 'feedback',
    name: 'Feedback Agent',
    role: 'Post-call ratings and caller satisfaction capture',
    tools: ['collect_feedback'],
  },
};

export const TOOL_AGENT_MAP = {
  get_business_timings: AGENTS.receptionist.name,
  check_available_slots: AGENTS.scheduler.name,
  book_appointment: AGENTS.scheduler.name,
  cancel_booking: AGENTS.scheduler.name,
  collect_feedback: AGENTS.feedback.name,
  transfer_to_human: AGENTS.receptionist.name,
};

export function getAgentForTool(toolName) {
  return TOOL_AGENT_MAP[toolName] || AGENTS.receptionist.name;
}

export const PROMPT_METADATA = {
  agentName: BUSINESS_PROFILE.agentName,
  businessName: BUSINESS_PROFILE.name,
  firstMessage: FIRST_MESSAGE,
  systemPrompt: RECEPTIONIST_SYSTEM_PROMPT,
  agents: Object.values(AGENTS),
  tools: Object.values(TOOL_DESCRIPTIONS),
};
