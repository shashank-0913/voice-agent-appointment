import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { PROMPT_METADATA } from './prompts.js';
import {
  consumeLoginOtp,
  consumeOfficerLoginOtp,
  sendLoginOtp,
  sendOfficerLoginOtp,
} from './otp.js';
import { sendSummaryMessage } from './whatsapp.js';
import {
  SUPPORTED_TOOLS,
  confirmSlotBookingAndNotify,
  getStateSnapshot,
  isSupabaseConfigured,
  resetStore,
  runTool,
  updateAppointmentStatus,
  updateGrievanceStatus,
  verifyCitizenIdentity,
} from './tools.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Configure CORS from ALLOWED_ORIGINS (or allow all in local dev)
const rawOrigins = (process.env.ALLOWED_ORIGINS || '').trim();
const allowedOrigins = rawOrigins
  ? rawOrigins.split(',').map((s) => s.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins
      ? (origin, callback) => {
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error(`Origin ${origin} not allowed by CORS`));
          }
        }
      : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

function isConfiguredApiKey(value) {
  const key = (value || '').trim();
  return Boolean(key && key !== 'your_new_key_here' && !key.startsWith('your_'));
}

/**
 * Health check & configuration readiness
 */
app.get('/api/health', (_req, res) => {
  const hasApiKey = isConfiguredApiKey(process.env.ELEVENLABS_API_KEY);
  const hasAgentId = Boolean(process.env.ELEVENLABS_AGENT_ID?.trim());
  const hasWhatsApp =
    isConfiguredApiKey(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    isConfiguredApiKey(process.env.WHATSAPP_TOKEN);

  res.json({
    ok: true,
    service: 'sahayak-ai-api',
    elevenlabsConfigured: hasApiKey && hasAgentId,
    supabaseConfigured: isSupabaseConfigured,
    whatsappConfigured: hasWhatsApp,
    supportedTools: SUPPORTED_TOOLS,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Sahayak AI prompt, scheme catalog, office directory, and tool schemas
 */
app.get('/api/prompts', (_req, res) => {
  res.json({ ok: true, ...PROMPT_METADATA });
});

/**
 * Full Officer / Volunteer Dashboard state snapshot
 */
app.get('/api/state', async (_req, res) => {
  const state = await getStateSnapshot();
  res.json({ ok: true, ...state });
});

/**
 * POST /api/auth/send-otp
 * Accepts { channel: "phone" | "email", contact }.
 * Generates a random 6-digit OTP (5m TTL), logs it locally, and sends via:
 *  - Meta WhatsApp Cloud API (channel === "phone")
 *  - Supabase Auth email OTP / console fallback (channel === "email")
 */
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const { channel = 'phone', contact, phone } = req.body || {};
    const result = await sendLoginOtp({
      channel: channel === 'email' ? 'email' : 'phone',
      contact: contact || phone,
    });
    return res.json(result);
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      error: err.message || 'Unable to send OTP.',
    });
  }
});

/**
 * POST /api/auth/verify-otp
 * Accepts { channel: "phone" | "email", contact, otp, full_name? }.
 * Verifies the 6-digit OTP (or "123456" if ALLOW_DEMO_OTP=true), deletes it,
 * and upserts the verified citizen record in Supabase.
 */
app.post('/api/auth/verify-otp', async (req, res) => {
  const { channel = 'phone', contact, phone, otp, full_name } = req.body || {};
  const resolvedChannel = channel === 'email' ? 'email' : 'phone';
  const resolvedContact = contact || phone;

  const check = consumeLoginOtp({
    channel: resolvedChannel,
    contact: resolvedContact,
    otp,
  });

  if (!check.valid) {
    return res.status(400).json({
      ok: false,
      error: check.error || 'Invalid or expired OTP',
    });
  }

  try {
    const result = await verifyCitizenIdentity({
      channel: check.channel,
      contact: check.contact,
      full_name,
    });
    return res.json({
      ...result,
      ok: true,
      verified: true,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      error: err.message || 'Invalid or expired OTP',
    });
  }
});

/**
 * POST /api/officer/send-otp
 * Accepts { aadhaar_masked, aadhaar_hash, phone } (never raw Aadhaar).
 */
app.post('/api/officer/send-otp', async (req, res) => {
  try {
    const result = await sendOfficerLoginOtp(req.body || {});
    return res.json(result);
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      error: err.message || 'Unable to send officer OTP.',
    });
  }
});

/**
 * POST /api/officer/verify-otp
 * Verifies the 6-digit officer OTP (or "123456" if ALLOW_DEMO_OTP=true).
 */
app.post('/api/officer/verify-otp', async (req, res) => {
  const check = consumeOfficerLoginOtp(req.body || {});
  if (!check.valid) {
    return res.status(400).json({
      ok: false,
      error: check.error || 'Invalid or expired OTP',
    });
  }

  return res.json({
    ok: true,
    verified: true,
    session: {
      role: 'officer',
      full_name: 'Duty Officer',
      aadhaar_masked: check.aadhaar_masked,
      phone: check.phone,
      phone_masked: check.phone_masked,
      contact_masked: check.aadhaar_masked,
      verified_at: new Date().toISOString(),
    },
  });
});

/**
 * POST /api/citizen/send-summary
 * Sends eligible scheme summary via WhatsApp/SMS (console fallback if unconfigured).
 */
app.post('/api/citizen/send-summary', async (req, res) => {
  const { phone, schemes = [], missingTotal = 0, language = 'en' } = req.body || {};
  const schemeList = Array.isArray(schemes) && schemes.length
    ? schemes.map((s) => `• ${s.title || s.name} (${s.amountLabel || ''})`).join('\n')
    : '• Pension Scheme, YSR Cheyutha, Disability Benefit, Amma Vodi';

  const bodyText =
    `Sahayak AI / Sahaya Welfare Summary (${language.toUpperCase()}):\n` +
    `${schemeList}\n\n` +
    (Number(missingTotal) > 0
      ? `Estimated annual benefits (prototype): ₹${Number(missingTotal).toLocaleString('en-IN')}\n`
      : '') +
    `Visit your nearest Grama/Ward Sachivalayam or MeeSeva with Aadhaar & Rice Card for official verification.`;

  console.log(`[SUMMARY] -> ${phone || 'no-phone'}\n${bodyText}`);

  const waResult = phone
    ? await sendSummaryMessage({ phone, text: bodyText })
    : { sent: false, error: { message: 'No mobile number provided.' } };

  return res.json({
    ok: true,
    sent: Boolean(waResult.sent),
    message: waResult.sent
      ? 'Summary sent to your WhatsApp/SMS!'
      : 'Summary prepared & logged (WhatsApp sandbox not configured).',
    error: waResult.error || null,
  });
});

/**
 * POST /api/bookings/confirm
 * Accepts { phone, citizen_name, scheme_name, center_name, slot_date, slot_time, booking_id? }.
 * Normalizes spoken phone to E.164 digits without '+', saves booking in Supabase,
 * and sends a real WhatsApp confirmation via Meta Cloud API v25.0.
 */
app.post('/api/bookings/confirm', async (req, res) => {
  try {
    const result = await confirmSlotBookingAndNotify(req.body || {});
    return res.json(result);
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      ok: false,
      error: err.message || 'Unable to confirm slot booking.',
    });
  }
});

/**
 * Officer action: update an appointment/token status (Pending / Verified / Completed)
 */
app.patch('/api/appointments/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!status || typeof status !== 'string') {
    return res.status(400).json({ ok: false, error: 'Missing status string.' });
  }
  try {
    const updated = await updateAppointmentStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Appointment not found.' });
    }
    return res.json({ ok: true, appointment: updated, state: await getStateSnapshot() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

/**
 * Officer action: update a grievance status (Approve / Under Review / Needs Info)
 */
app.patch('/api/grievances/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!status || typeof status !== 'string') {
    return res.status(400).json({ ok: false, error: 'Missing status string.' });
  }
  try {
    const updated = await updateGrievanceStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Grievance not found.' });
    }
    return res.json({ ok: true, grievance: updated, state: await getStateSnapshot() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

/**
 * Reset prototype data (useful for repeated hackathon demos)
 */
app.post('/api/reset', async (_req, res) => {
  const state = await resetStore();
  res.json({ ok: true, state });
});

/**
 * GET /api/get-signed-url
 * Exchanges ELEVENLABS_API_KEY + ELEVENLABS_AGENT_ID for a short-lived signed URL.
 */
app.get('/api/get-signed-url', async (_req, res) => {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const agentId = process.env.ELEVENLABS_AGENT_ID?.trim();

  if (!isConfiguredApiKey(apiKey) || !agentId) {
    return res.status(200).json({
      ok: true,
      signedUrl: null,
      mode: agentId ? 'public-or-demo' : 'demo',
      message: agentId
        ? 'ELEVENLABS_API_KEY is not set yet — trying public agent ID or falling back to Demo Mode.'
        : 'ELEVENLABS_API_KEY or ELEVENLABS_AGENT_ID not configured. Falling back to Demo Mode.',
    });
  }

  try {
    const endpoint = new URL(
      'https://api.elevenlabs.io/v1/convai/conversation/get-signed-url'
    );
    endpoint.searchParams.set('agent_id', agentId);

    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        'xi-api-key': apiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return res.status(response.status).json({
        ok: false,
        signedUrl: null,
        mode: 'demo',
        error: `ElevenLabs signed URL request failed (${response.status})`,
        details: errorText.slice(0, 300),
      });
    }

    const data = await response.json();
    return res.json({
      ok: true,
      signedUrl: data.signed_url,
      mode: 'live',
    });
  } catch (err) {
    console.error('[api/get-signed-url] Error:', err);
    return res.status(502).json({
      ok: false,
      signedUrl: null,
      mode: 'demo',
      error: 'Unable to reach ElevenLabs API. Falling back to Demo Mode.',
    });
  }
});

/**
 * POST /api/agent/tool
 * Accepts { toolName, args } (also accepts legacy { tool, args }),
 * invokes runTool(toolName, args, { source }), and returns structured log + state.
 */
app.post('/api/agent/tool', async (req, res) => {
  const { toolName: rawToolName, tool, args = {}, source = 'live' } = req.body || {};
  const toolName = typeof rawToolName === 'string' && rawToolName.trim() ? rawToolName : tool;

  if (!toolName || typeof toolName !== 'string') {
    return res.status(400).json({
      ok: false,
      error: 'Request body must include a string "toolName" field.',
      supportedTools: SUPPORTED_TOOLS,
    });
  }

  try {
    const structuredLog = await runTool(toolName, args, { source });
    return res.json(structuredLog);
  } catch (err) {
    const status = err.statusCode || 500;
    const log = err.log || null;
    return res.status(status).json({
      ok: false,
      ...(log || { toolName, status: 'error' }),
      error: err.message,
      log,
      activity: log,
      state: await getStateSnapshot(),
    });
  }
});

// 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API route not found.' });
});

// Only start the standalone listener outside Vercel serverless runtime
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    const configured =
      isConfiguredApiKey(process.env.ELEVENLABS_API_KEY) &&
      Boolean(process.env.ELEVENLABS_AGENT_ID?.trim());
    console.log(
      `[server] Sahayak AI API listening on http://localhost:${PORT} (ElevenLabs: ${
        configured ? 'configured' : 'demo fallback'
      }, Storage: ${isSupabaseConfigured ? 'supabase' : 'memory'})`
    );
  });
}

export default app;
