import crypto from 'node:crypto';
import { sendOtpWhatsApp } from './whatsapp.js';

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const otpStore = new Map();

function normalizeIndianPhone10(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  return /^[6-9][0-9]{9}$/.test(digits) ? digits : null;
}

function maskPhone(phone10) {
  return `+91 ••••••${String(phone10 || '').slice(-4)}`;
}

function defensiveMaskDoc(docType, docMasked) {
  const allowed = ['AADHAAR', 'PAN', 'PASSPORT'];
  const type = allowed.includes(String(docType || '').toUpperCase())
    ? String(docType).toUpperCase()
    : 'AADHAAR';
  const raw = String(docMasked || '').trim();
  if (raw.includes('X')) return { doc_type: type, doc_masked: raw };
  const last4 = raw.replace(/[^A-Z0-9]/gi, '').slice(-4).padStart(4, '0');
  return {
    doc_type: type,
    doc_masked: type === 'AADHAAR' ? `XXXX-XXXX-${last4}` : `XXXXXX${last4}`,
  };
}

/**
 * Generates a random 6-digit OTP, stores it in memory for 5 minutes,
 * logs it to the server console for local demo fallback, and sends it
 * to the user's WhatsApp via Meta Cloud API.
 */
export async function sendLoginOtp({ phone, doc_type, doc_masked }) {
  const cleanPhone = normalizeIndianPhone10(phone);
  if (!cleanPhone) {
    const err = new Error('Enter a valid 10-digit Indian mobile number.');
    err.statusCode = 400;
    throw err;
  }

  const safeDoc = defensiveMaskDoc(doc_type, doc_masked);
  const otp = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;

  otpStore.set(cleanPhone, {
    phone: cleanPhone,
    otp,
    doc_type: safeDoc.doc_type,
    doc_masked: safeDoc.doc_masked,
    expiresAt,
  });

  const phoneMasked = maskPhone(cleanPhone);

  // Local demo fallback log (never log raw government ID)
  console.log(
    `[OTP] ${phoneMasked} (${safeDoc.doc_type} • ${safeDoc.doc_masked}) -> OTP: ${otp} (valid 5m)`
  );

  const waResult = await sendOtpWhatsApp({ phone: cleanPhone, otp });

  return {
    ok: true,
    message: 'OTP sent to WhatsApp',
    phone_masked: phoneMasked,
    expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
    whatsapp_sent: Boolean(waResult.sent),
    whatsapp_method: waResult.method || null,
    whatsapp_message_id: waResult.message_id || null,
    whatsapp_error: waResult.error || null,
  };
}

/**
 * Verifies a submitted 6-digit OTP against the in-memory store.
 * Also accepts "123456" as a demo fallback when process.env.ALLOW_DEMO_OTP === "true".
 * Deletes the stored OTP upon successful match.
 */
export function consumeLoginOtp({ phone, otp }) {
  const cleanPhone = normalizeIndianPhone10(phone);
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!cleanPhone || cleanOtp.length !== 6) {
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  // Optional demo fallback for offline/sandbox demos
  if (process.env.ALLOW_DEMO_OTP === 'true' && cleanOtp === '123456') {
    otpStore.delete(cleanPhone);
    return { valid: true, phone: cleanPhone, usedDemoFallback: true };
  }

  const record = otpStore.get(cleanPhone);
  if (!record) {
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanPhone);
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  if (record.otp !== cleanOtp) {
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  otpStore.delete(cleanPhone);
  return {
    valid: true,
    phone: cleanPhone,
    doc_type: record.doc_type,
    doc_masked: record.doc_masked,
    usedDemoFallback: false,
  };
}
