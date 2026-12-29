/**
 * Citizen contact verification & session helpers (Mobile WhatsApp OTP / Email OTP).
 */

export function validateIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!/^[6-9][0-9]{9}$/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
  }
  return null;
}

export function maskMobileNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(-10);
  const last4 = digits.slice(-4);
  return `+91 ••••••${last4 || '0000'}`;
}

export function validateEmail(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return 'Enter a valid email address (e.g., you@example.com).';
  }
  return null;
}

export function maskEmail(raw) {
  const value = String(raw || '').trim().toLowerCase();
  const [local = '', domain = ''] = value.split('@');
  if (!domain) return value;
  return `${local.slice(0, 1)}•••@${domain}`;
}

export const SESSION_STORAGE_KEY = 'sahayak-citizen-session';

export function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.contact_masked || !parsed?.channel) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  const channel = session.channel === 'email' ? 'email' : 'phone';
  const safeSession = {
    citizen_id: session.citizen_id || null,
    full_name: session.full_name || 'Citizen',
    channel,
    contact_masked:
      session.contact_masked ||
      (channel === 'email'
        ? maskEmail(session.contact)
        : maskMobileNumber(session.contact || session.phone)),
    phone:
      channel === 'phone'
        ? String(session.phone || session.contact || '').replace(/\D/g, '').slice(-10)
        : null,
    phone_masked: session.phone_masked || null,
    email_masked: session.email_masked || null,
    mobile_verified: Boolean(session.mobile_verified),
    email_verified: Boolean(session.email_verified),
    verified_at: session.verified_at || new Date().toISOString(),
  };
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeSession));
  } catch {
    // Ignore storage errors
  }
  return safeSession;
}

export function clearSavedSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
