export const ELEVENLABS_AGENT_ID =
  (import.meta.env.VITE_ELEVENLABS_AGENT_ID || '').trim();

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

export const TOOL_NAMES = [
  'check_scheme_eligibility',
  'fill_scheme_application_form',
  'draft_rejection_grievance',
  'check_available_slots',
  'book_office_slot',
  'send_slot_booking_whatsapp',
  'trigger_scam_alert',
];

export const TOOL_LABELS = {
  check_scheme_eligibility: 'Scheme Eligibility',
  fill_scheme_application_form: 'Fill Application Form',
  draft_rejection_grievance: 'Rejection Grievance',
  check_available_slots: 'Office Slots',
  book_office_slot: 'Book Office Slot',
  send_slot_booking_whatsapp: 'WhatsApp Slot Confirmation',
  trigger_scam_alert: 'Scam Alert',
  update_grievance_status: 'Grievance Review',
  update_appointment_status: 'Token Status',
};

export const TOOL_AGENT_MAP = {
  check_scheme_eligibility: 'Eligibility Agent',
  fill_scheme_application_form: 'Eligibility Agent',
  draft_rejection_grievance: 'Grievance Agent',
  check_available_slots: 'Scheduler Agent',
  book_office_slot: 'Scheduler Agent',
  send_slot_booking_whatsapp: 'Scheduler Agent',
  trigger_scam_alert: 'Safety Agent',
  update_grievance_status: 'Grievance Agent',
  update_appointment_status: 'Scheduler Agent',
};

export const PROTOTYPE_BADGE_TEXT = 'Simulated / Prototype';
