/**
 * Role-based session & verification helpers.
 *  - Citizens verify via Mobile (WhatsApp OTP) or Email.
 *  - Officers verify via masked + SHA-256 hashed Aadhaar + registered Mobile OTP.
 *  - Raw 12-digit Aadhaar numbers are NEVER persisted anywhere.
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

export function formatAadhaarInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function validateAadhaar12(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length !== 12) {
    return 'Enter a valid 12-digit Officer Aadhaar number.';
  }
  return null;
}

export function maskAadhaar(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return `XXXX-XXXX-${digits.slice(-4).padStart(4, '0')}`;
}

export async function sha256Hex(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const encoder = new TextEncoder();
  const data = encoder.encode(digits);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const SESSION_STORAGE_KEY = 'sahayak-portal-session';

export function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.role || (parsed.role !== 'citizen' && parsed.role !== 'officer')) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session.role === 'officer') {
    const safeOfficer = {
      role: 'officer',
      full_name: session.full_name || 'Duty Officer',
      aadhaar_masked: session.aadhaar_masked || 'XXXX-XXXX-0000',
      phone: String(session.phone || '').replace(/\D/g, '').slice(-10),
      phone_masked: session.phone_masked || maskMobileNumber(session.phone),
      contact_masked: session.aadhaar_masked || 'XXXX-XXXX-0000',
      verified_at: session.verified_at || new Date().toISOString(),
    };
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeOfficer));
    } catch {
      // Ignore storage errors
    }
    return safeOfficer;
  }

  const channel = session.channel === 'email' ? 'email' : 'phone';
  const safeCitizen = {
    role: 'citizen',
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
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeCitizen));
  } catch {
    // Ignore storage errors
  }
  return safeCitizen;
}

export function clearSavedSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
