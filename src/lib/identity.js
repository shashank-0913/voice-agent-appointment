/**
 * Authorized Government ID formatting, validation, and strict masking helpers.
 * Raw document numbers are never persisted to Supabase or localStorage.
 */

export const DOC_TYPES = [
  { id: 'AADHAAR', label: 'Aadhaar', placeholder: '1234 5678 9012', maxLength: 14 },
  { id: 'PAN', label: 'PAN', placeholder: 'ABCDE1234F', maxLength: 10 },
  { id: 'PASSPORT', label: 'Passport', placeholder: 'A1234567', maxLength: 8 },
];

export function formatDocInput(docType, raw) {
  const value = String(raw || '');
  if (docType === 'AADHAAR') {
    const digits = value.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  if (docType === 'PAN') {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  }
  if (docType === 'PASSPORT') {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (!cleaned) return '';
    const first = cleaned[0].replace(/[^A-Z]/g, '');
    const rest = cleaned.slice(1).replace(/\D/g, '');
    return `${first}${rest}`.slice(0, 8);
  }
  return value;
}

export function validateDocNumber(docType, raw) {
  if (docType === 'AADHAAR') {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length !== 12) {
      return 'Enter a valid 12-digit Aadhaar number.';
    }
    return null;
  }
  if (docType === 'PAN') {
    const cleaned = String(raw || '').toUpperCase().trim();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleaned)) {
      return 'Enter a valid PAN format (e.g., ABCDE1234F).';
    }
    return null;
  }
  if (docType === 'PASSPORT') {
    const cleaned = String(raw || '').toUpperCase().trim();
    if (!/^[A-Z][0-9]{7}$/.test(cleaned)) {
      return 'Enter a valid Passport format (1 letter + 7 digits, e.g., A1234567).';
    }
    return null;
  }
  return 'Select a valid document type.';
}

export function maskDocNumber(docType, raw) {
  if (docType === 'AADHAAR') {
    const digits = String(raw || '').replace(/\D/g, '');
    const last4 = digits.slice(-4);
    return `XXXX-XXXX-${last4 || '0000'}`;
  }
  if (docType === 'PAN') {
    const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const last4 = cleaned.slice(-4);
    return `XXXXXX${last4 || '0000'}`;
  }
  if (docType === 'PASSPORT') {
    const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const last4 = cleaned.slice(-4);
    return `XXXX${last4 || '0000'}`;
  }
  return 'XXXX-XXXX';
}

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

export const SESSION_STORAGE_KEY = 'sahayak-citizen-session';

export function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.mobile_verified || !parsed?.doc_masked || !parsed?.phone) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  // Strictly whitelist fields — never allow a raw document number into localStorage
  const safeSession = {
    citizen_id: session.citizen_id || null,
    full_name: session.full_name || 'Citizen',
    doc_type: session.doc_type,
    doc_masked: session.doc_masked,
    phone: String(session.phone || '').replace(/\D/g, '').slice(-10),
    phone_masked: session.phone_masked || maskMobileNumber(session.phone),
    mobile_verified: true,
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
