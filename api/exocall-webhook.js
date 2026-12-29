import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

function getOptionalSupabase() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key || url.startsWith('your_') || key.startsWith('your_')) {
    return null;
  }
  try {
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { transport: ws },
    });
  } catch {
    return null;
  }
}

// /api/exocall-webhook.js (Vercel API Route)
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const payload = req.body || {};

    // Log the incoming call.completed / call.analyzed payload in Vercel Logs
    console.log('ExoCall Webhook Received:', JSON.stringify(payload));

    const eventType = payload.event || payload.type || 'call.event';
    const callData = payload.data || payload;
    const phone = callData.phone || callData.to || callData.customer_phone || null;
    const summary = callData.summary || callData.analysis?.summary || null;
    const transcript = callData.transcript || null;
    const callId = callData.call_id || callData.id || null;

    // Optional Supabase persistence into call_logs (non-fatal if table doesn't exist yet)
    const supabase = getOptionalSupabase();
    if (supabase) {
      const { error } = await supabase.from('call_logs').insert({
        call_id: callId,
        event: eventType,
        phone,
        summary,
        transcript,
        payload,
      });
      if (error) {
        console.warn('[EXOCALL][webhook] call_logs insert skipped:', error.message);
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
}
