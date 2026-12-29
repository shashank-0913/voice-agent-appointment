import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { sendOtpWhatsApp } from './whatsapp.js';

dotenv.config();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const otpStore = new Map();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabase =
  supabaseUrl &&
  supabaseServiceRoleKey &&
  !supabaseUrl.startsWith('your_') &&
  !supabaseServiceRoleKey.startsWith('your_')
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: { transport: ws },
      })
    : null;

export function normalizeIndianPhone10(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  return /^[6-9][0-9]{9}$/.test(digits) ? digits : null;
}

export function normalizeEmail(rawEmail) {
  const value = String(rawEmail || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? value : null;
}

export function maskPhone(phone10) {
  return `+91 ••••••${String(phone10 || '').slice(-4)}`;
}

export function maskEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  const [local = '', domain = ''] = value.split('@');
  if (!domain) return value;
  const first = local.slice(0, 1);
  return `${first}•••@${domain}`;
}

function makeStoreKey(channel, normalizedContact) {
  return `${channel}:${normalizedContact}`;
}

/**
 * Generates a random 6-digit OTP, stores { contact, channel, otp, expiresAt },
 * logs it to the server console for local demo fallback, and delivers via:
 *  - Meta WhatsApp Cloud API when channel === "phone"
 *  - Supabase Auth signInWithOtp (or console fallback) when channel === "email"
 */
export async function sendLoginOtp({ channel = 'phone', contact }) {
  const resolvedChannel = channel === 'email' ? 'email' : 'phone';

  if (resolvedChannel === 'phone') {
    const cleanPhone = normalizeIndianPhone10(contact);
    if (!cleanPhone) {
      const err = new Error('Enter a valid 10-digit Indian mobile number.');
      err.statusCode = 400;
      throw err;
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = Date.now() + OTP_TTL_MS;
    otpStore.set(makeStoreKey('phone', cleanPhone), {
      channel: 'phone',
      contact: cleanPhone,
      otp,
      expiresAt,
    });

    const contactMasked = maskPhone(cleanPhone);
    console.log(`[OTP] phone ${contactMasked} -> OTP: ${otp} (valid 5m)`);

    const waResult = await sendOtpWhatsApp({ phone: cleanPhone, otp });

    return {
      ok: true,
      channel: 'phone',
      contact_masked: contactMasked,
      message: 'OTP sent to WhatsApp',
      expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
      delivered: Boolean(waResult.sent),
      whatsapp_sent: Boolean(waResult.sent),
      whatsapp_method: waResult.method || null,
      whatsapp_message_id: waResult.message_id || null,
      whatsapp_error: waResult.error || null,
    };
  }

  // channel === "email"
  const cleanEmail = normalizeEmail(contact);
  if (!cleanEmail) {
    const err = new Error('Enter a valid email address.');
    err.statusCode = 400;
    throw err;
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;
  otpStore.set(makeStoreKey('email', cleanEmail), {
    channel: 'email',
    contact: cleanEmail,
    otp,
    expiresAt,
  });

  const contactMasked = maskEmail(cleanEmail);
  console.log(`[OTP] email ${contactMasked} -> OTP: ${otp} (valid 5m)`);

  // Attempt Supabase Auth email OTP if configured; gracefully fall back to console log
  let emailDelivered = false;
  let emailError = null;
  if (supabase) {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: true },
      });
      if (error) {
        emailError = error.message;
      } else {
        emailDelivered = true;
      }
    } catch (err) {
      emailError = err?.message || 'Supabase email OTP unavailable';
    }
  }

  return {
    ok: true,
    channel: 'email',
    contact_masked: contactMasked,
    message: 'OTP sent to your email',
    expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
    delivered: emailDelivered,
    email_sent: emailDelivered,
    email_error: emailError,
  };
}

/**
 * Verifies a submitted 6-digit OTP against otpStore (5-minute TTL, single use).
 * Also accepts "123456" when process.env.ALLOW_DEMO_OTP === "true".
 */
export function consumeLoginOtp({ channel = 'phone', contact, otp }) {
  const resolvedChannel = channel === 'email' ? 'email' : 'phone';
  const cleanContact =
    resolvedChannel === 'email'
      ? normalizeEmail(contact)
      : normalizeIndianPhone10(contact);
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!cleanContact || cleanOtp.length !== 6) {
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  const key = makeStoreKey(resolvedChannel, cleanContact);

  if (process.env.ALLOW_DEMO_OTP === 'true' && cleanOtp === '123456') {
    otpStore.delete(key);
    return {
      valid: true,
      channel: resolvedChannel,
      contact: cleanContact,
      usedDemoFallback: true,
    };
  }

  const record = otpStore.get(key);
  if (!record || Date.now() > record.expiresAt || record.otp !== cleanOtp) {
    if (record && Date.now() > record.expiresAt) {
      otpStore.delete(key);
    }
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  otpStore.delete(key);
  return {
    valid: true,
    channel: resolvedChannel,
    contact: cleanContact,
    usedDemoFallback: false,
  };
}

function sanitizeAadhaarMask(rawMasked) {
  const s = String(rawMasked || '').trim();
  if (/^XXXX-XXXX-\d{4}$/i.test(s)) return s.toUpperCase();
  const digits = s.replace(/\D/g, '');
  if (digits.length >= 4) return `XXXX-XXXX-${digits.slice(-4)}`;
  return 'XXXX-XXXX-0000';
}

function sanitizeSha256(rawHash) {
  const s = String(rawHash || '').trim().toLowerCase();
  return /^[a-f0-9]{64}$/.test(s) ? s : null;
}

/**
 * Generates and sends a 6-digit OTP for Government Officer login.
 * Never accepts, logs, or stores raw 12-digit Aadhaar numbers — only masked last 4 & SHA-256 hash.
 */
export async function sendOfficerLoginOtp({ aadhaar_masked, aadhaar_hash, phone }) {
  const cleanPhone = normalizeIndianPhone10(phone);
  if (!cleanPhone) {
    const err = new Error('Enter a valid 10-digit registered Indian mobile number.');
    err.statusCode = 400;
    throw err;
  }

  const safeMask = sanitizeAadhaarMask(aadhaar_masked);
  const safeHash = sanitizeSha256(aadhaar_hash);
  if (!safeHash) {
    const err = new Error('Missing valid SHA-256 Aadhaar hash.');
    err.statusCode = 400;
    throw err;
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;

  otpStore.set(`officer:${cleanPhone}`, {
    role: 'officer',
    phone: cleanPhone,
    aadhaar_masked: safeMask,
    aadhaar_hash: safeHash,
    otp,
    expiresAt,
  });

  const phoneMasked = maskPhone(cleanPhone);
  console.log(`[OFFICER OTP] ${phoneMasked} (${safeMask}) -> OTP: ${otp} (valid 5m)`);

  const waResult = await sendOtpWhatsApp({ phone: cleanPhone, otp });

  return {
    ok: true,
    channel: 'phone',
    phone_masked: phoneMasked,
    aadhaar_masked: safeMask,
    message: 'OTP sent to registered WhatsApp number',
    expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
    delivered: Boolean(waResult.sent),
    whatsapp_sent: Boolean(waResult.sent),
    whatsapp_error: waResult.error || null,
  };
}

/**
 * Verifies a Government Officer 6-digit OTP (allows "123456" if ALLOW_DEMO_OTP === "true").
 */
export function consumeOfficerLoginOtp({ aadhaar_masked, aadhaar_hash, phone, otp }) {
  const cleanPhone = normalizeIndianPhone10(phone);
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!cleanPhone || cleanOtp.length !== 6) {
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  const key = `officer:${cleanPhone}`;
  const record = otpStore.get(key);
  const safeMask = sanitizeAadhaarMask(aadhaar_masked || record?.aadhaar_masked);
  const safeHash = sanitizeSha256(aadhaar_hash) || record?.aadhaar_hash || null;

  if (process.env.ALLOW_DEMO_OTP === 'true' && cleanOtp === '123456') {
    otpStore.delete(key);
    return {
      valid: true,
      role: 'officer',
      phone: cleanPhone,
      phone_masked: maskPhone(cleanPhone),
      aadhaar_masked: safeMask,
      aadhaar_hash: safeHash,
      usedDemoFallback: true,
    };
  }

  if (!record || Date.now() > record.expiresAt || record.otp !== cleanOtp) {
    if (record && Date.now() > record.expiresAt) {
      otpStore.delete(key);
    }
    return { valid: false, error: 'Invalid or expired OTP' };
  }

  otpStore.delete(key);
  return {
    valid: true,
    role: 'officer',
    phone: cleanPhone,
    phone_masked: maskPhone(cleanPhone),
    aadhaar_masked: record.aadhaar_masked,
    aadhaar_hash: record.aadhaar_hash,
    usedDemoFallback: false,
  };
}
