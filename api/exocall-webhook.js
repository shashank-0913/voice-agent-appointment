// api/exocall-webhook.js
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

function getSupabase() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key || url.startsWith('your_') || key.startsWith('your_')) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: ws },
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const event = body.event || 'unknown';
    const data = body.data || body;

    console.log('ExoCall Webhook Received:', JSON.stringify(body));

    // Skip ping test if you only want real calls stored
    if (event === 'ping') {
      return res.status(200).json({ ok: true, skipped: 'ping' });
    }

    const supabase = getSupabase();
    if (!supabase) {
      console.error(
        '[EXOCALL][webhook] Supabase env vars missing (SUPABASE_URL / key)'
      );
      return res.status(500).json({
        error: 'Supabase is not configured on the server.',
      });
    }

    const phone =
      data.phone ||
      data.to ||
      data.from ||
      data.customer_phone ||
      null;

    const transcript =
      typeof data.transcript === 'string'
        ? data.transcript
        : data.transcript
        ? JSON.stringify(data.transcript)
        : null;

    const summary =
      data.summary ||
      data.call_summary ||
      data.analysis?.summary ||
      null;

    const { error } = await supabase.from('call_logs').insert([
      {
        event,
        phone,
        transcript,
        summary,
        payload: body, // Stores full ExoCall JSON: Key Insight, Language, Label, Call ID, etc.
      },
    ]);

    if (error) {
      console.error('[EXOCALL][webhook] Supabase insert error:', error.message);
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[EXOCALL][webhook] Crash:', err);
    return res.status(500).json({ error: err.message });
  }
}
