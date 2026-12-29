import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import {
  OFFICE_DIRECTORY,
  PLATFORM_PROFILE,
  SCHEME_RULES,
  getAgentForTool,
} from './prompts.js';
import {
  sendBookingPassTemplate,
  sendLocationPinTemplate,
  sendScamAlertTemplate,
} from './whatsapp.js';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseServiceRoleKey &&
    !supabaseUrl.startsWith('your_') &&
    !supabaseServiceRoleKey.startsWith('your_')
);

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        transport: ws,
      },
    })
  : null;

const PROTOTYPE_BOOKING_STATUS =
  'Simulated / Prototype — awaiting official submission';

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

function generateBookingId() {
  const num = crypto.randomInt(1000, 9999);
  return `SHY-${num}`;
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  const s = String(val || '').trim().toLowerCase();
  return ['true', 'yes', '1', 'y', 'avunu'].includes(s);
}

function findOffice(officeType, officeName) {
  const typeQuery = String(officeType || '').trim().toLowerCase();
  const nameQuery = String(officeName || '').trim().toLowerCase();

  if (nameQuery) {
    const byName = OFFICE_DIRECTORY.find((o) =>
      o.office_name.toLowerCase().includes(nameQuery)
    );
    if (byName) return byName;
  }

  if (typeQuery) {
    const byType = OFFICE_DIRECTORY.find((o) => {
      const t = o.office_type.toLowerCase();
      if (typeQuery.includes('meeseva') || typeQuery.includes('mee seva')) {
        return t.includes('meeseva');
      }
      if (
        typeQuery.includes('sachivalayam') ||
        typeQuery.includes('grama') ||
        typeQuery.includes('ward')
      ) {
        return t.includes('sachivalayam');
      }
      if (typeQuery.includes('mro') || typeQuery.includes('tahsildar')) {
        return t.includes('mro');
      }
      return t.includes(typeQuery);
    });
    if (byType) return byType;
  }

  return OFFICE_DIRECTORY[1]; // Default: Grama/Ward Sachivalayam
}

function normalizeDocList(raw) {
  if (Array.isArray(raw)) {
    return raw.map((d) => String(d).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
  }
  return [];
}

function computeMissingDocs(requiredDocs, availableDocs) {
  if (!availableDocs.length) return [...requiredDocs];
  const lowerAvail = availableDocs.map((d) => d.toLowerCase());
  return requiredDocs.filter((reqDoc) => {
    const reqLower = reqDoc.toLowerCase();
    return !lowerAvail.some(
      (have) =>
        reqLower.includes(have) ||
        (have.includes('aadhaar') && reqLower.includes('aadhaar')) ||
        (have.includes('ration') && reqLower.includes('rice')) ||
        (have.includes('rice') && reqLower.includes('rice')) ||
        (have.includes('passbook') && reqLower.includes('passbook')) ||
        (have.includes('mcp') && reqLower.includes('mcp')) ||
        (have.includes('sadarem') && reqLower.includes('sadarem'))
    );
  });
}

/**
 * Deterministic rule engine for Sahayak AI welfare eligibility.
 * ZERO invented rupee amounts — matches schemes + exact document checklists only.
 */
function evaluateEligibilityRules(args = {}) {
  const age = Number(args.age ?? 0);
  const gender = String(args.gender || '').trim().toLowerCase();
  const category = String(args.category || '').trim().toLowerCase();
  const availableDocs = normalizeDocList(args.available_docs || args.documents);

  const isSenior =
    (Number.isFinite(age) && age >= 60) ||
    category.includes('senior') ||
    category.includes('old age') ||
    category.includes('elderly') ||
    parseBool(args.is_senior);

  const isWidow =
    category.includes('widow') ||
    category.includes('vithantu') ||
    parseBool(args.is_widow);

  const hasDisability =
    category.includes('disab') ||
    category.includes('pwd') ||
    category.includes('divyang') ||
    category.includes('sadarem') ||
    category.includes('handicap') ||
    parseBool(args.has_disability);

  const isPregnant =
    category.includes('pregnant') ||
    category.includes('pregnancy') ||
    category.includes('garbhini') ||
    parseBool(args.is_pregnant);

  const isLactating =
    category.includes('lactat') ||
    category.includes('maternity') ||
    category.includes('new mother') ||
    parseBool(args.is_lactating);

  const hasSchoolChild =
    category.includes('school') ||
    category.includes('student') ||
    category.includes('child') ||
    category.includes('guardian') ||
    parseBool(args.has_school_child) ||
    parseBool(args.school_going_child) ||
    Number(args.school_children_count || args.num_children || 0) > 0;

  const matches = [];

  // 1. NTR Bharosa (Senior citizen 60+ / Widow / Disability)
  if (isSenior || isWidow || hasDisability) {
    const reasons = [];
    if (isSenior) reasons.push(`Senior citizen (${age >= 60 ? `age ${age}` : '60+'})`);
    if (isWidow) reasons.push('Widow category');
    if (hasDisability) reasons.push('Person with disability');
    const rule = SCHEME_RULES.NTR_BHAROSA;
    matches.push({
      scheme_code: rule.code,
      name: rule.name,
      department: rule.department,
      eligible: true,
      matched_reason: reasons.join(' + '),
      required_docs: rule.required_docs,
      missing_docs: computeMissingDocs(rule.required_docs, availableDocs),
      source_note: rule.source_note,
    });
  }

  // 2. SADAREM (Disability certificate)
  if (hasDisability) {
    const rule = SCHEME_RULES.SADAREM;
    matches.push({
      scheme_code: rule.code,
      name: rule.name,
      department: rule.department,
      eligible: true,
      matched_reason: 'Disability reported — eligible for SADAREM medical board assessment & certificate',
      required_docs: rule.required_docs,
      missing_docs: computeMissingDocs(rule.required_docs, availableDocs),
      source_note: rule.source_note,
    });
  }

  // 3. PMMVY (Pregnant / Lactating mother)
  if ((isPregnant || isLactating) && gender !== 'male') {
    const rule = SCHEME_RULES.PMMVY;
    matches.push({
      scheme_code: rule.code,
      name: rule.name,
      department: rule.department,
      eligible: true,
      matched_reason: isPregnant
        ? 'Pregnant mother — eligible for PMMVY maternal support registration'
        : 'Lactating mother — eligible for PMMVY maternal support registration',
      required_docs: rule.required_docs,
      missing_docs: computeMissingDocs(rule.required_docs, availableDocs),
      source_note: rule.source_note,
    });
  }

  // 4. Thalliki Vandanam (School-going child / guardian)
  if (hasSchoolChild) {
    const rule = SCHEME_RULES.THALLIKI_VANDANAM;
    matches.push({
      scheme_code: rule.code,
      name: rule.name,
      department: rule.department,
      eligible: true,
      matched_reason: 'School-going child / guardian reported — eligible for Thalliki Vandanam verification',
      required_docs: rule.required_docs,
      missing_docs: computeMissingDocs(rule.required_docs, availableDocs),
      source_note: rule.source_note,
    });
  }

  return matches;
}

/**
 * In-memory fallback store used when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY
 * is missing (or unreachable). Activity logs are always stored in memory.
 */
const store = {
  households: [],
  citizens: [],
  eligibility_checks: [],
  grievances: [],
  office_appointments: [],
  scam_alerts: [],
  activity: [],
};

function recordActivity(entry) {
  store.activity.unshift(entry);
  if (store.activity.length > 120) store.activity.length = 120;
}

function enrichEligibilityRow(row, citizenMap, householdMap) {
  const citizen = citizenMap.get(row.citizen_id) || row.citizen || null;
  const household =
    (citizen?.household_id && householdMap.get(citizen.household_id)) ||
    row.household ||
    null;
  const scheme = SCHEME_RULES[row.scheme_code] || null;
  return {
    ...row,
    scheme_name: scheme?.name || row.scheme_code,
    department: scheme?.department || 'AP Welfare Department',
    required_docs: scheme?.required_docs || row.missing_docs || [],
    citizen_name: citizen?.full_name || row.citizen_name || 'Citizen',
    citizen_age: citizen?.age ?? null,
    citizen_category: citizen?.category || null,
    village_or_ward: household?.village_or_ward || null,
    district: household?.district || PLATFORM_PROFILE.defaultDistrict,
    family_alert_phone: household?.family_alert_phone || null,
    prototype: true,
  };
}

export async function getLatestAnalyzedTranscript() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('call_logs')
      .select('id, transcript, created_at, phone, scheme_name')
      .eq('event', 'call.analyzed')
      .not('transcript', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data?.transcript) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getStateSnapshot() {
  if (!supabase) {
    const citizenMap = new Map(store.citizens.map((c) => [c.id, c]));
    const householdMap = new Map(store.households.map((h) => [h.id, h]));
    return {
      scam_alerts: [...store.scam_alerts],
      eligibility_checks: store.eligibility_checks.map((r) =>
        enrichEligibilityRow(r, citizenMap, householdMap)
      ),
      citizens: [...store.citizens],
      households: [...store.households],
      grievances: [...store.grievances],
      office_appointments: [...store.office_appointments],
      activity: [...store.activity],
      storage: 'memory',
      platform: PLATFORM_PROFILE,
      offices: OFFICE_DIRECTORY,
    };
  }

  try {
    const [
      scamRes,
      eligRes,
      citRes,
      hhRes,
      grvRes,
      apptRes,
    ] = await Promise.all([
      supabase.from('scam_alerts').select('*').order('created_at', { ascending: false }).limit(50),
      supabase
        .from('eligibility_checks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('citizens').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('households').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('grievances').select('*').order('created_at', { ascending: false }).limit(60),
      supabase
        .from('office_appointments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60),
    ]);

    if (scamRes.error) throw scamRes.error;
    if (eligRes.error) throw eligRes.error;
    if (citRes.error) throw citRes.error;
    if (hhRes.error) throw hhRes.error;
    if (grvRes.error) throw grvRes.error;
    if (apptRes.error) throw apptRes.error;

    const citizens = citRes.data || [];
    const households = hhRes.data || [];
    const citizenMap = new Map(citizens.map((c) => [c.id, c]));
    const householdMap = new Map(households.map((h) => [h.id, h]));

    // Optional ExoCall call_logs table (non-fatal if not yet created)
    let callLogs = [];
    try {
      let { data: logsData, error: logsErr } = await supabase
        .from('call_logs')
        .select(
          'id, phone, scheme_name, scheme_status, summary, next_steps, rejection_reason, application_requested, application_id, application_status'
        )
        .order('created_at', { ascending: false })
        .limit(25);
      if (logsErr && /column .* does not exist/i.test(logsErr.message)) {
        ({ data: logsData, error: logsErr } = await supabase
          .from('call_logs')
          .select('id, phone, summary, created_at')
          .order('created_at', { ascending: false })
          .limit(25));
      }
      if (!logsErr && Array.isArray(logsData)) {
        callLogs = logsData;
      }
    } catch {
      callLogs = [];
    }

    return {
      scam_alerts: (scamRes.data || []).map((r) => ({ ...r, prototype: true })),
      eligibility_checks: (eligRes.data || []).map((r) =>
        enrichEligibilityRow(r, citizenMap, householdMap)
      ),
      citizens,
      households,
      grievances: (grvRes.data || []).map((r) => ({ ...r, prototype: true })),
      office_appointments: (apptRes.data || []).map((r) => ({ ...r, prototype: true })),
      call_logs: callLogs,
      activity: [...store.activity],
      storage: 'supabase',
      platform: PLATFORM_PROFILE,
      offices: OFFICE_DIRECTORY,
    };
  } catch (err) {
    console.warn('[supabase] getStateSnapshot failed, using memory fallback:', err.message);
    const citizenMap = new Map(store.citizens.map((c) => [c.id, c]));
    const householdMap = new Map(store.households.map((h) => [h.id, h]));
    return {
      scam_alerts: [...store.scam_alerts],
      eligibility_checks: store.eligibility_checks.map((r) =>
        enrichEligibilityRow(r, citizenMap, householdMap)
      ),
      citizens: [...store.citizens],
      households: [...store.households],
      grievances: [...store.grievances],
      office_appointments: [...store.office_appointments],
      activity: [...store.activity],
      storage: 'memory-fallback',
      platform: PLATFORM_PROFILE,
      offices: OFFICE_DIRECTORY,
    };
  }
}

const SPOKEN_DIGIT_WORDS = {
  zero: '0',
  oh: '0',
  o: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
};

/**
 * Normalize a spoken or typed phone number into E.164 digits without '+'.
 *  - Converts spoken digit words ("seven zero...") and strips spaces/dashes/+/words.
 *  - 10 digits (e.g. "7075076843") -> "917075076843".
 *  - 11 digits starting with "0" -> strip leading "0", prepend "91".
 *  - 12 digits starting with "91" -> keep as is.
 * Returns null if invalid.
 */
export function normalizeSpokenIndianPhone(rawPhone) {
  let str = String(rawPhone || '').trim().toLowerCase();
  if (!str) return null;

  // Replace spoken digit words with numeric digits
  str = str.replace(/\b(zero|oh|o|one|two|three|four|five|six|seven|eight|nine)\b/g, (w) =>
    SPOKEN_DIGIT_WORDS[w] ?? w
  );

  // Strip everything except digits (spaces, dashes, +, words, punctuation)
  let digits = str.replace(/\D/g, '');
  if (!digits) return null;

  // Handle international 00 prefix (e.g. 00917075076843)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  // Handle leading trunk 0 (e.g. 07075076843)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  // 10-digit Indian mobile -> prepend 91
  if (digits.length === 10) {
    if (!/^[6-9]\d{9}$/.test(digits)) return null;
    return `91${digits}`;
  }
  // 12 digits starting with 91 -> keep as is
  if (digits.length === 12 && digits.startsWith('91')) {
    if (!/^91[6-9]\d{9}$/.test(digits)) return null;
    return digits;
  }

  return null;
}

/**
 * Save a confirmed voice slot booking to Supabase (or memory fallback) and send
 * a real WhatsApp text confirmation via Meta WhatsApp Cloud API (v25.0).
 */
export async function confirmSlotBookingAndNotify({
  phone,
  citizen_name,
  scheme_name,
  center_name,
  slot_date,
  slot_time,
  booking_id,
}) {
  const startedAt = Date.now();
  const normalizedPhone = normalizeSpokenIndianPhone(phone);
  if (!normalizedPhone) {
    const err = new Error(
      `Invalid phone number "${phone || ''}". Please provide a valid 10-digit Indian mobile number.`
    );
    err.statusCode = 400;
    throw err;
  }

  const bookingId =
    typeof booking_id === 'string' && booking_id.trim()
      ? booking_id.trim().toUpperCase()
      : generateBookingId();
  const citizenName = String(citizen_name || 'Citizen').trim() || 'Citizen';
  const schemeName = String(scheme_name || 'Welfare Service').trim() || 'Welfare Service';
  const centerName =
    String(center_name || 'Grama/Ward Sachivalayam').trim() || 'Grama/Ward Sachivalayam';
  const slotDate =
    String(slot_date || new Date().toISOString().slice(0, 10)).trim();
  const slotTime = String(slot_time || '10:30 AM').trim();
  const combinedSlotTime = slotDate ? `${slotDate} at ${slotTime}` : slotTime;

  const messageBody =
    `Your'sమిత్ర Slot Confirmed\n\n` +
    `Token: ${bookingId}\n` +
    `Name: ${citizenName}\n` +
    `Service: ${schemeName}\n` +
    `Center: ${centerName}\n` +
    `Date & Time: ${slotDate} at ${slotTime}\n\n` +
    `Please bring your required documents to the counter.`;

  // 1. Send WhatsApp confirmation via Meta Cloud API v25.0
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const token = (process.env.WHATSAPP_TOKEN || '').trim();
  const waConfigured = Boolean(
    phoneNumberId &&
      token &&
      !phoneNumberId.startsWith('your_') &&
      !token.startsWith('your_')
  );

  let whatsappSent = false;
  let metaResponse = null;

  if (!waConfigured) {
    metaResponse = {
      skipped: true,
      error: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TOKEN is not configured.',
    };
    console.warn(
      `[WHATSAPP][confirm] Token ${bookingId} -> ${normalizedPhone}: skipped (Meta credentials not configured)`
    );
  } else {
    const url = `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: normalizedPhone,
          type: 'text',
          text: {
            body: messageBody,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      metaResponse = { status: response.status, ...data };

      if (response.ok) {
        whatsappSent = true;
        console.log(
          `[WHATSAPP][confirm] SUCCESS token=${bookingId} to=${normalizedPhone} message_id=${
            data?.messages?.[0]?.id || 'n/a'
          } status=${response.status}`
        );
      } else {
        console.error(
          `[WHATSAPP][confirm] META ERROR token=${bookingId} to=${normalizedPhone} status=${response.status} code=${
            data?.error?.code || 'unknown'
          } message=${data?.error?.message || JSON.stringify(data)}`
        );
      }
    } catch (err) {
      metaResponse = { error: { message: err?.message || 'Network error calling Meta API' } };
      console.error(
        `[WHATSAPP][confirm] NETWORK ERROR token=${bookingId} to=${normalizedPhone}:`,
        err?.message || err
      );
    }
  }

  // 2. Save booking to Supabase office_appointments (or memory fallback)
  const officeType = /meeseva|mee seva/i.test(centerName)
    ? 'MeeSeva'
    : /mro|tahsildar/i.test(centerName)
    ? 'MRO'
    : 'Grama/Ward Sachivalayam';

  let appointment = null;
  if (supabase) {
    const { data, error } = await supabase
      .from('office_appointments')
      .insert({
        booking_id: bookingId,
        citizen_name: citizenName,
        phone: normalizedPhone,
        office_type: officeType,
        office_name: centerName,
        service_type: schemeName,
        slot_time: combinedSlotTime,
        status: PROTOTYPE_BOOKING_STATUS,
        whatsapp_sent: whatsappSent,
      })
      .select()
      .single();

    if (error) {
      console.error(`[SUPABASE][confirm] Insert error token=${bookingId}:`, error.message);
      throw error;
    }
    appointment = { ...data, prototype: true };
  } else {
    appointment = {
      id: makeId('appt'),
      booking_id: bookingId,
      citizen_name: citizenName,
      phone: normalizedPhone,
      office_type: officeType,
      office_name: centerName,
      service_type: schemeName,
      slot_time: combinedSlotTime,
      status: PROTOTYPE_BOOKING_STATUS,
      whatsapp_sent: whatsappSent,
      created_at: new Date().toISOString(),
      prototype: true,
    };
    store.office_appointments.unshift(appointment);
  }

  const log = {
    id: makeId('act'),
    agent: 'Scheduler Agent',
    toolName: 'send_slot_booking_whatsapp',
    tool: 'send_slot_booking_whatsapp',
    status: 'success',
    source: 'live',
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    args: {
      phone,
      citizen_name: citizenName,
      scheme_name: schemeName,
      center_name: centerName,
      slot_date: slotDate,
      slot_time: slotTime,
    },
    result: {
      booking_id: bookingId,
      sent_to: normalizedPhone,
      whatsapp_sent: whatsappSent,
      summary: `Slot booked with token ${bookingId} ${
        whatsappSent
          ? `and WhatsApp confirmation sent to ${normalizedPhone}.`
          : `(WhatsApp confirmation logged for ${normalizedPhone}).`
      }`,
      meta_response: metaResponse,
    },
  };
  recordActivity(log);

  return {
    ok: true,
    booking_id: bookingId,
    sent_to: normalizedPhone,
    whatsapp_sent: whatsappSent,
    meta_response: metaResponse,
    appointment,
    log,
    activity: log,
    state: await getStateSnapshot(),
  };
}

export async function updateAppointmentStatus(identifier, status) {
  const allowed = ['Pending', 'Verified', 'Completed'];
  const nextStatus = allowed.includes(status) ? status : 'Pending';
  const normalizedId = String(identifier || '').trim();
  const isBookingCode = /^SHY-/i.test(normalizedId);

  if (supabase) {
    const query = supabase
      .from('office_appointments')
      .update({ status: nextStatus });

    const { data, error } = await (isBookingCode
      ? query.eq('booking_id', normalizedId.toUpperCase())
      : query.eq('id', normalizedId)
    )
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    recordActivity({
      id: makeId('act'),
      agent: 'Scheduler Agent',
      toolName: 'update_appointment_status',
      tool: 'update_appointment_status',
      status: 'success',
      source: 'officer-portal',
      timestamp: new Date().toISOString(),
      durationMs: 0,
      args: { id: normalizedId, status: nextStatus },
      result: {
        booking_id: data.booking_id,
        status: nextStatus,
        summary: `Token ${data.booking_id} marked "${nextStatus}".`,
      },
    });

    return { ...data, prototype: true };
  }

  const found = store.office_appointments.find(
    (a) =>
      a.id === normalizedId ||
      String(a.booking_id || '').toUpperCase() === normalizedId.toUpperCase()
  );
  if (!found) return null;
  found.status = nextStatus;

  recordActivity({
    id: makeId('act'),
    agent: 'Scheduler Agent',
    toolName: 'update_appointment_status',
    tool: 'update_appointment_status',
    status: 'success',
    source: 'officer-portal',
    timestamp: new Date().toISOString(),
    durationMs: 0,
    args: { id: normalizedId, status: nextStatus },
    result: {
      booking_id: found.booking_id,
      status: nextStatus,
      summary: `Token ${found.booking_id} marked "${nextStatus}".`,
    },
  });

  return found;
}

export async function updateGrievanceStatus(id, status) {
  const allowed = ['Pending Officer Review', 'Under Review', 'Approved', 'Needs Info'];
  const nextStatus = allowed.includes(status) ? status : 'Under Review';

  if (supabase) {
    const { data, error } = await supabase
      .from('grievances')
      .update({ status: nextStatus })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    recordActivity({
      id: makeId('act'),
      agent: getAgentForTool('draft_rejection_grievance'),
      toolName: 'update_grievance_status',
      tool: 'update_grievance_status',
      status: 'success',
      source: 'officer-dashboard',
      timestamp: new Date().toISOString(),
      durationMs: 0,
      args: { id, status: nextStatus },
      result: { id, status: nextStatus, summary: `Grievance marked "${nextStatus}".` },
    });
    return { ...data, prototype: true };
  }

  const found = store.grievances.find((g) => g.id === id);
  if (!found) return null;
  found.status = nextStatus;
  recordActivity({
    id: makeId('act'),
    agent: getAgentForTool('draft_rejection_grievance'),
    toolName: 'update_grievance_status',
    tool: 'update_grievance_status',
    status: 'success',
    source: 'officer-dashboard',
    timestamp: new Date().toISOString(),
    durationMs: 0,
    args: { id, status: nextStatus },
    result: { id, status: nextStatus, summary: `Grievance marked "${nextStatus}".` },
  });
  return found;
}

/**
 * Upsert verified citizen contact (mobile number or email) into Supabase `citizens`.
 * No government ID numbers (Aadhaar/PAN/Passport) are collected or stored.
 */
export async function verifyCitizenIdentity({
  channel = 'phone',
  contact,
  phone,
  full_name = 'Citizen',
}) {
  const resolvedChannel = channel === 'email' ? 'email' : 'phone';
  const rawContact = String(contact || phone || '').trim();
  const verifiedAt = new Date().toISOString();
  const safeName = String(full_name || 'Citizen').trim() || 'Citizen';

  let cleanPhone = null;
  let cleanEmail = null;
  let contactMasked = '';

  if (resolvedChannel === 'email') {
    cleanEmail = rawContact.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      const err = new Error('Enter a valid email address.');
      err.statusCode = 400;
      throw err;
    }
    const [local = '', domain = ''] = cleanEmail.split('@');
    contactMasked = `${local.slice(0, 1)}•••@${domain}`;
  } else {
    cleanPhone = rawContact.replace(/\D/g, '').slice(-10);
    if (!/^[6-9][0-9]{9}$/.test(cleanPhone)) {
      const err = new Error('Enter a valid 10-digit Indian mobile number.');
      err.statusCode = 400;
      throw err;
    }
    contactMasked = `+91 ••••••${cleanPhone.slice(-4)}`;
  }

  let citizen = null;
  let storage = 'memory';

  if (supabase) {
    storage = 'supabase';
    let existing = null;

    if (cleanPhone) {
      const { data } = await supabase
        .from('citizens')
        .select('*')
        .eq('phone', cleanPhone)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      existing = data || null;
    } else if (cleanEmail) {
      const { data } = await supabase
        .from('citizens')
        .select('*')
        .ilike('category', `%${contactMasked}%`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      existing = data || null;
    }

    const baseFields = {
      full_name: existing?.full_name || safeName,
      phone: cleanPhone || existing?.phone || null,
      category:
        existing?.category ||
        (resolvedChannel === 'email'
          ? `Verified Email (${contactMasked})`
          : `Verified Mobile (${contactMasked})`),
    };

    const attempt = existing
      ? await supabase.from('citizens').update(baseFields).eq('id', existing.id).select().single()
      : await supabase.from('citizens').insert(baseFields).select().single();

    if (attempt.error) {
      console.warn('[supabase] Citizen upsert warning:', attempt.error.message);
    } else {
      citizen = attempt.data;
    }
  } else {
    citizen = {
      id: makeId('cit'),
      full_name: safeName,
      phone: cleanPhone,
      email: cleanEmail,
      category:
        resolvedChannel === 'email'
          ? `Verified Email (${contactMasked})`
          : `Verified Mobile (${contactMasked})`,
      created_at: verifiedAt,
    };
    store.citizens.unshift(citizen);
  }

  return {
    ok: true,
    verified: true,
    storage,
    channel: resolvedChannel,
    citizen,
    session: {
      citizen_id: citizen?.id || null,
      full_name: citizen?.full_name || safeName,
      channel: resolvedChannel,
      contact: resolvedChannel === 'email' ? cleanEmail : cleanPhone,
      contact_masked: contactMasked,
      phone: cleanPhone,
      phone_masked: cleanPhone ? contactMasked : null,
      email_masked: cleanEmail ? contactMasked : null,
      mobile_verified: resolvedChannel === 'phone',
      email_verified: resolvedChannel === 'email',
      verified_at: verifiedAt,
    },
  };
}

export async function resetStore() {
  store.households = [];
  store.citizens = [];
  store.eligibility_checks = [];
  store.grievances = [];
  store.office_appointments = [];
  store.scam_alerts = [];
  store.activity = [];

  if (supabase) {
    try {
      await supabase.from('eligibility_checks').delete().not('id', 'is', null);
      await supabase.from('citizens').delete().not('id', 'is', null);
      await supabase.from('households').delete().not('id', 'is', null);
      await supabase.from('grievances').delete().not('id', 'is', null);
      await supabase.from('office_appointments').delete().not('id', 'is', null);
      await supabase.from('scam_alerts').delete().not('id', 'is', null);
    } catch (err) {
      console.warn('[supabase] resetStore warning:', err.message);
    }
  }

  return getStateSnapshot();
}

/**
 * The 5 Sahayak AI ElevenLabs client/server tools:
 *  1. check_scheme_eligibility
 *  2. draft_rejection_grievance
 *  3. check_available_slots
 *  4. book_office_slot
 *  5. trigger_scam_alert
 */
const toolHandlers = {
  async check_scheme_eligibility(args = {}) {
    const fullName = String(args.full_name || args.citizen_name || args.name || 'Citizen').trim();
    const age = args.age !== undefined && args.age !== '' ? Number(args.age) : null;
    const gender = String(args.gender || '').trim() || null;
    const category = String(args.category || '').trim() || null;
    const phone = String(args.phone || '').trim() || null;
    const villageOrWard = String(args.village_or_ward || args.ward || 'Seethammadhara').trim();
    const district = String(args.district || PLATFORM_PROFILE.defaultDistrict).trim();
    const familyAlertPhone = String(args.family_alert_phone || args.family_phone || phone || '').trim() || null;
    const headName = String(args.head_name || fullName).trim();

    const matched = evaluateEligibilityRules(args);
    const checksToPersist =
      matched.length > 0
        ? matched
        : [
            {
              scheme_code: 'GENERAL_REVIEW',
              name: 'Manual Sachivalayam Screening',
              department: 'Grama/Ward Sachivalayam',
              eligible: false,
              matched_reason:
                'No automatic rule matched the provided profile — recommend in-person screening with Rice Card & Aadhaar.',
              required_docs: ['Aadhaar Card', 'Rice Card / Ration Card'],
              missing_docs: ['Aadhaar Card', 'Rice Card / Ration Card'],
              source_note: 'No rupee amount quoted — official verification required.',
            },
          ];

    let household = null;
    let citizen = null;
    let savedChecks = [];

    if (supabase) {
      // Create household record for Family Welfare Graph
      const { data: hhRow, error: hhErr } = await supabase
        .from('households')
        .insert({
          head_name: headName,
          village_or_ward: villageOrWard,
          district,
          family_alert_phone: familyAlertPhone,
        })
        .select()
        .single();
      if (hhErr) throw hhErr;
      household = hhRow;

      // Create citizen record linked to household
      const { data: citRow, error: citErr } = await supabase
        .from('citizens')
        .insert({
          household_id: household.id,
          full_name: fullName,
          age: Number.isFinite(age) ? Math.round(age) : null,
          gender,
          category,
          phone,
        })
        .select()
        .single();
      if (citErr) throw citErr;
      citizen = citRow;

      // Save each eligibility evaluation to eligibility_checks
      const insertPayload = checksToPersist.map((item) => ({
        citizen_id: citizen.id,
        scheme_code: item.scheme_code,
        eligible: item.eligible,
        matched_reason: item.matched_reason,
        missing_docs: item.missing_docs,
      }));

      const { data: insertedChecks, error: checkErr } = await supabase
        .from('eligibility_checks')
        .insert(insertPayload)
        .select();
      if (checkErr) throw checkErr;

      savedChecks = (insertedChecks || []).map((row) => ({
        ...row,
        scheme_name: SCHEME_RULES[row.scheme_code]?.name || row.scheme_code,
        required_docs: SCHEME_RULES[row.scheme_code]?.required_docs || row.missing_docs || [],
        citizen_name: fullName,
        village_or_ward: villageOrWard,
        district,
        prototype: true,
      }));
    } else {
      const hhId = makeId('hh');
      household = {
        id: hhId,
        head_name: headName,
        village_or_ward: villageOrWard,
        district,
        family_alert_phone: familyAlertPhone,
        created_at: new Date().toISOString(),
      };
      store.households.unshift(household);

      const citId = makeId('cit');
      citizen = {
        id: citId,
        household_id: hhId,
        full_name: fullName,
        age: Number.isFinite(age) ? Math.round(age) : null,
        gender,
        category,
        phone,
        created_at: new Date().toISOString(),
      };
      store.citizens.unshift(citizen);

      savedChecks = checksToPersist.map((item) => {
        const row = {
          id: makeId('elig'),
          citizen_id: citId,
          scheme_code: item.scheme_code,
          eligible: item.eligible,
          matched_reason: item.matched_reason,
          missing_docs: item.missing_docs,
          created_at: new Date().toISOString(),
          citizen_name: fullName,
          scheme_name: item.name,
          required_docs: item.required_docs,
          village_or_ward: villageOrWard,
          district,
          prototype: true,
        };
        store.eligibility_checks.unshift(row);
        return row;
      });
    }

    const matchedNames = matched.map((m) => m.name);
    return {
      prototype: true,
      storage: supabase ? 'supabase' : 'memory',
      household,
      citizen,
      matchedSchemes: matched,
      checks: savedChecks,
      note: 'Simulated / Prototype rule evaluation — no rupee amounts quoted.',
      summary: matched.length
        ? `${fullName} matched ${matched.length} scheme${matched.length > 1 ? 's' : ''}: ${matchedNames.join(', ')}. Carry listed documents to verify at Sachivalayam/MeeSeva.`
        : `No automatic rule matched for ${fullName}. Please visit the nearest Ward/Grama Sachivalayam with Aadhaar and Rice Card for manual verification.`,
    };
  },

  async draft_rejection_grievance(args = {}) {
    const citizenName = String(args.citizen_name || args.customerName || args.name || '').trim();
    const schemeName = String(args.scheme_name || args.scheme || 'NTR Bharosa Pension Scheme').trim();
    const rejectionReason = String(args.rejection_reason || args.reason || '').trim();
    const extraNotes = String(args.notes || '').trim();

    if (!citizenName || !rejectionReason) {
      const err = new Error('citizen_name and rejection_reason are required to draft a grievance.');
      err.statusCode = 400;
      throw err;
    }

    const today = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const draftText = [
      `Date: ${today}`,
      `To: The Welfare / Grievance Officer, Grama/Ward Sachivalayam (or MRO Office)`,
      `Subject: Request for Re-verification & Correction — ${schemeName}`,
      ``,
      `Respected Sir/Madam,`,
      `I, ${citizenName}, respectfully request a review of my ${schemeName} application, which was rejected citing: "${rejectionReason}".`,
      extraNotes ? `Additional details: ${extraNotes}` : null,
      `I am ready to submit corrected supporting documents (Aadhaar, Rice Card, and scheme-specific proof) for re-verification.`,
      `Kindly reconsider this application and share the next verification step.`,
      ``,
      `Thank you,`,
      `${citizenName}`,
      `[Drafted by Your'sమిత్ర — Simulated / Prototype, Pending Review]`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const status = 'Pending Officer Review';
    let grievance;

    if (supabase) {
      const { data, error } = await supabase
        .from('grievances')
        .insert({
          citizen_name: citizenName,
          scheme_name: schemeName,
          rejection_reason: rejectionReason,
          draft_text: draftText,
          status,
        })
        .select()
        .single();
      if (error) throw error;
      grievance = { ...data, prototype: true };
    } else {
      grievance = {
        id: makeId('grv'),
        citizen_name: citizenName,
        scheme_name: schemeName,
        rejection_reason: rejectionReason,
        draft_text: draftText,
        status,
        created_at: new Date().toISOString(),
        prototype: true,
      };
      store.grievances.unshift(grievance);
    }

    return {
      prototype: true,
      storage: supabase ? 'supabase' : 'memory',
      grievance,
      draft_text: draftText,
      status,
      summary: `Drafted correction grievance for ${citizenName} (${schemeName}) with status "${status}".`,
    };
  },

  async check_available_slots(args = {}) {
    const requestedType = String(args.office_type || args.officeType || '').trim();
    const serviceType = String(args.service_type || args.service || 'Welfare Service').trim();
    const requestedDate =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date.trim())
        ? args.date.trim()
        : new Date().toISOString().slice(0, 10);

    const matchingOffices = requestedType
      ? [findOffice(requestedType, args.office_name)]
      : OFFICE_DIRECTORY;

    // Fetch already booked office_appointments to exclude taken slots
    let bookedSet = new Set();
    if (supabase) {
      const { data, error } = await supabase
        .from('office_appointments')
        .select('office_name, slot_time');
      if (!error && data) {
        bookedSet = new Set(
          data.map((r) => `${String(r.office_name || '').toLowerCase()}__${String(r.slot_time || '').toLowerCase()}`)
        );
      }
    } else {
      bookedSet = new Set(
        store.office_appointments.map(
          (r) => `${String(r.office_name || '').toLowerCase()}__${String(r.slot_time || '').toLowerCase()}`
        )
      );
    }

    const offices = matchingOffices.map((office) => {
      const openSlots = office.defaultSlots.filter(
        (slot) =>
          !bookedSet.has(`${office.office_name.toLowerCase()}__${slot.toLowerCase()}`)
      );
      return {
        office_type: office.office_type,
        office_name: office.office_name,
        address: office.address,
        maps_url: office.maps_url,
        hours: office.hours,
        services: office.services,
        availableSlots: openSlots,
      };
    });

    const primary = offices[0];
    return {
      prototype: true,
      storage: supabase ? 'supabase' : 'memory',
      date: requestedDate,
      service_type: serviceType,
      office_type: primary.office_type,
      office_name: primary.office_name,
      availableSlots: primary.availableSlots,
      offices,
      summary: requestedType
        ? `${primary.availableSlots.length} prototype slots open at ${primary.office_name} (${primary.office_type}): ${primary.availableSlots.join(', ')}.`
        : `Prototype slots available across MeeSeva, Grama/Ward Sachivalayam, and MRO offices.`,
    };
  },

  async book_office_slot(args = {}) {
    const citizenName = String(
      args.citizen_name || args.customerName || args.name || ''
    ).trim();
    const phone = String(args.phone || '').trim();
    const officeTypeRaw = String(args.office_type || args.officeType || 'Grama/Ward Sachivalayam').trim();
    const serviceType = String(args.service_type || args.service || 'Welfare Service').trim();
    const slotTime = String(args.slot_time || args.time || '').trim();

    if (!citizenName || !phone || !slotTime) {
      const err = new Error(
        'citizen_name, phone, and slot_time are required to book an office slot.'
      );
      err.statusCode = 400;
      throw err;
    }

    const office = findOffice(officeTypeRaw, args.office_name || args.officeName);
    const officeName = String(args.office_name || args.officeName || office.office_name).trim();
    const bookingId = generateBookingId();

    // Send Meta WhatsApp templates (booking pass + location pin)
    const [passRes, pinRes] = await Promise.all([
      sendBookingPassTemplate({
        phone,
        citizenName,
        bookingId,
        officeName,
        serviceType,
        slotTime,
      }),
      sendLocationPinTemplate({
        phone,
        officeName,
        address: office.address,
        mapsUrl: office.maps_url,
        bookingId,
      }),
    ]);

    const whatsappSent = Boolean(passRes.sent || pinRes.sent);
    let appointment;

    if (supabase) {
      const { data, error } = await supabase
        .from('office_appointments')
        .insert({
          booking_id: bookingId,
          citizen_name: citizenName,
          phone,
          office_type: office.office_type,
          office_name: officeName,
          service_type: serviceType,
          slot_time: slotTime,
          status: PROTOTYPE_BOOKING_STATUS,
          whatsapp_sent: whatsappSent,
        })
        .select()
        .single();
      if (error) throw error;
      appointment = { ...data, address: office.address, maps_url: office.maps_url, prototype: true };
    } else {
      appointment = {
        id: makeId('appt'),
        booking_id: bookingId,
        citizen_name: citizenName,
        phone,
        office_type: office.office_type,
        office_name: officeName,
        service_type: serviceType,
        slot_time: slotTime,
        status: PROTOTYPE_BOOKING_STATUS,
        whatsapp_sent: whatsappSent,
        address: office.address,
        maps_url: office.maps_url,
        created_at: new Date().toISOString(),
        prototype: true,
      };
      store.office_appointments.unshift(appointment);
    }

    return {
      prototype: true,
      storage: supabase ? 'supabase' : 'memory',
      booking_id: bookingId,
      status: PROTOTYPE_BOOKING_STATUS,
      appointment,
      whatsapp_sent: whatsappSent,
      whatsapp_booking_pass: passRes,
      whatsapp_location_pin: pinRes,
      summary: `Prototype booking ${bookingId} saved for ${citizenName} at ${officeName} (${slotTime}). Status: ${PROTOTYPE_BOOKING_STATUS}.${
        whatsappSent ? ' WhatsApp booking pass & location pin sent.' : ''
      }`,
    };
  },

  async trigger_scam_alert(args = {}) {
    const callerName = String(
      args.caller_name || args.customerName || args.name || 'Caller'
    ).trim();
    const familyPhone = String(
      args.family_phone || args.familyPhone || args.phone || ''
    ).trim();
    const scamSummary = String(
      args.scam_summary || args.summary || args.reason || 'Suspected OTP / pension fee scam reported.'
    ).trim();

    const riskLevel = 'HIGH';
    const warningResult = familyPhone
      ? await sendScamAlertTemplate({
          phone: familyPhone,
          callerName,
          scamSummary,
          riskLevel,
        })
      : {
          sent: false,
          error: { message: 'No family_phone provided for WhatsApp alert.' },
        };

    const whatsappAlertSent = Boolean(warningResult.sent);
    let alert;

    if (supabase) {
      const { data, error } = await supabase
        .from('scam_alerts')
        .insert({
          caller_name: callerName,
          family_phone: familyPhone || null,
          scam_summary: scamSummary,
          risk_level: riskLevel,
          whatsapp_alert_sent: whatsappAlertSent,
        })
        .select()
        .single();
      if (error) throw error;
      alert = { ...data, prototype: true };
    } else {
      alert = {
        id: makeId('scam'),
        caller_name: callerName,
        family_phone: familyPhone || null,
        scam_summary: scamSummary,
        risk_level: riskLevel,
        whatsapp_alert_sent: whatsappAlertSent,
        created_at: new Date().toISOString(),
        prototype: true,
      };
      store.scam_alerts.unshift(alert);
    }

    return {
      prototype: true,
      storage: supabase ? 'supabase' : 'memory',
      risk_level: riskLevel,
      alert,
      whatsapp_alert_sent: whatsappAlertSent,
      whatsapp_warning: warningResult,
      summary: `HIGH-RISK scam alert logged for ${callerName}. Advise caller NOT to share any OTP or money.${
        familyPhone
          ? whatsappAlertSent
            ? ` Family warning sent to ${familyPhone}.`
            : ` Attempted WhatsApp warning to ${familyPhone}.`
          : ''
      }`,
    };
  },
};

export const SUPPORTED_TOOLS = Object.keys(toolHandlers);

/**
 * Execute any of the 5 Sahayak AI tools via runTool(toolName, args, options),
 * append a structured log entry to the Activity Feed, and return the live state.
 */
export async function runTool(toolName, args = {}, options = {}) {
  const startedAt = Date.now();
  const normalizedName = String(toolName || '').trim();
  const source = options.source || 'live';
  const agent = getAgentForTool(normalizedName);
  const handler = toolHandlers[normalizedName];

  if (!handler) {
    const err = new Error(
      `Unknown tool "${normalizedName}". Supported tools: ${SUPPORTED_TOOLS.join(', ')}`
    );
    err.statusCode = 400;
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName || 'unknown',
      tool: normalizedName || 'unknown',
      status: 'error',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result: { error: err.message },
    };
    recordActivity(log);
    err.log = log;
    throw err;
  }

  try {
    const result = await handler(args);
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName,
      tool: normalizedName,
      status: 'success',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result,
    };
    recordActivity(log);

    return {
      ok: true,
      ...log,
      log,
      activity: log,
      state: await getStateSnapshot(),
    };
  } catch (err) {
    const log = {
      id: makeId('act'),
      agent,
      toolName: normalizedName,
      tool: normalizedName,
      status: 'error',
      source,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      args,
      result: { error: err.message },
    };
    recordActivity(log);
    err.log = log;
    throw err;
  }
}

export function executeAgentTool({ toolName, tool, args = {}, source = 'live' }) {
  return runTool(toolName || tool, args, { source });
}
