export const ELEVENLABS_AGENT_ID =
  (import.meta.env.VITE_ELEVENLABS_AGENT_ID || '').trim();

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/$/, '');

export const TOOL_NAMES = [
  'get_business_timings',
  'check_available_slots',
  'book_appointment',
  'collect_feedback',
];

export const TOOL_LABELS = {
  get_business_timings: 'Business Timings',
  check_available_slots: 'Available Slots',
  book_appointment: 'Book Appointment',
  collect_feedback: 'Collect Feedback',
  cancel_booking: 'Cancel Booking',
};
