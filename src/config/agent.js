export const ELEVENLABS_AGENT_ID =
  (import.meta.env.VITE_ELEVENLABS_AGENT_ID || '').trim();

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

export const TOOL_NAMES = [
  'check_scheme_eligibility',
  'draft_rejection_grievance',
  'check_available_slots',
  'book_office_slot',
  'trigger_scam_alert',
];

export const TOOL_LABELS = {
  check_scheme_eligibility: 'Scheme Eligibility',
  draft_rejection_grievance: 'Rejection Grievance',
  check_available_slots: 'Office Slots',
  book_office_slot: 'Book Office Slot',
  trigger_scam_alert: 'Scam Alert',
  update_grievance_status: 'Grievance Review',
};

export const TOOL_AGENT_MAP = {
  check_scheme_eligibility: 'Eligibility Agent',
  draft_rejection_grievance: 'Grievance Agent',
  check_available_slots: 'Scheduler Agent',
  book_office_slot: 'Scheduler Agent',
  trigger_scam_alert: 'Safety Agent',
  update_grievance_status: 'Grievance Agent',
};

export const PROTOTYPE_BADGE_TEXT = 'Simulated / Prototype';
