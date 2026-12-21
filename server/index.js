import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { PROMPT_METADATA } from './prompts.js';
import {
  SUPPORTED_TOOLS,
  cancelBooking,
  getStateSnapshot,
  isSupabaseConfigured,
  resetStore,
  runTool,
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
  res.json({
    ok: true,
    service: 'aura-voice-receptionist-api',
    elevenlabsConfigured: hasApiKey && hasAgentId,
    supabaseConfigured: isSupabaseConfigured,
    supportedTools: SUPPORTED_TOOLS,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Modular prompt & tool schema inspection endpoint
 */
app.get('/api/prompts', (_req, res) => {
  res.json({ ok: true, ...PROMPT_METADATA });
});

/**
 * Current server state for Activity Feed, Bookings, and Feedback tabs
 */
app.get('/api/state', async (_req, res) => {
  const state = await getStateSnapshot();
  res.json({ ok: true, ...state });
});

/**
 * Cancel a booking by ID (frees slot back to available in Supabase)
 */
app.delete('/api/bookings/:id', async (req, res) => {
  try {
    const removed = await cancelBooking(req.params.id);
    if (!removed) {
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    return res.json({ ok: true, removed, state: await getStateSnapshot() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

/**
 * Reset dashboard data (useful for repeated demos)
 */
app.post('/api/reset', async (_req, res) => {
  const state = await resetStore();
  res.json({ ok: true, state });
});

/**
 * GET /api/get-signed-url
 * Exchanges ELEVENLABS_API_KEY + ELEVENLABS_AGENT_ID for a short-lived signed URL.
 * Gracefully responds with mode: "demo" when credentials are absent so the UI
 * works cleanly without spending credits or throwing noisy errors.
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
 * calls runTool(toolName, args), and returns the structured log object.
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
      `[server] Aura API listening on http://localhost:${PORT} (ElevenLabs: ${
        configured ? 'configured' : 'demo fallback'
      }, Storage: ${isSupabaseConfigured ? 'supabase' : 'memory'})`
    );
  });
}

export default app;
