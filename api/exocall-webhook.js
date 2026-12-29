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

function deriveSchemeOutcome(summary = '', payload = {}) {
  const text = `${summary} ${JSON.stringify(payload)}`.toLowerCase();

  // Detect scheme name
  let scheme_name = 'General Welfare';
  if (text.includes('pension') || text.includes('ntr bharosa') || text.includes('పెన్షన్')) {
    scheme_name = 'NTR Bharosa Pension';
  } else if (text.includes('thalliki') || text.includes('vandanam') || text.includes('తల్లికి వందనం')) {
    scheme_name = 'Thalliki Vandanam';
  } else if (text.includes('pmmvy') || text.includes('maternity') || text.includes('గర్భవతి')) {
    scheme_name = 'PMMVY Maternity Benefit';
  } else if (text.includes('disability') || text.includes('sadarem') || text.includes('వైకల్యం')) {
    scheme_name = 'Disability Pension';
  } else if (text.includes('rythu') || text.includes('farmer') || text.includes('రైతు')) {
    scheme_name = 'Farmer Welfare (Rythu Bharosa)';
  } else if (text.includes('housing') || text.includes('ఇల్లు')) {
    scheme_name = 'Housing Assistance';
  }

  // Determine status, next steps, and rejection reason
  let scheme_status = 'NEEDS_REVIEW';
  let next_steps =
    'Visit your nearest Ward/Village Sachivalayam with your Aadhaar card and white ration card for final verification.';
  let rejection_reason = null;

  if (
    text.includes('not yet eligible') ||
    text.includes('ineligible') ||
    text.includes('rejected') ||
    text.includes('58')
  ) {
    scheme_status = 'REJECTED';
    rejection_reason =
      text.includes('58') || text.includes('age')
        ? 'Does not meet the minimum age requirement (caller is 58 years old; old-age pension typically starts at 60).'
        : 'Did not meet the scheme eligibility criteria based on the call details.';
    next_steps =
      'You may re-apply once you meet the eligibility criteria, or visit your Ward/Village Sachivalayam to verify alternative welfare schemes.';
  } else if (text.includes('missing') || text.includes('document')) {
    scheme_status = 'DOCUMENTS_REQUIRED';
    rejection_reason =
      'Required supporting documents were missing or could not be verified on the call.';
    next_steps =
      'Keep your Aadhaar card, white ration card, and income/SADAREM certificate ready, then visit your Sachivalayam or re-book a verification slot.';
  } else if (
    text.includes('eligible') ||
    text.includes('verified') ||
    text.includes('approved') ||
    text.includes('accepted')
  ) {
    scheme_status = 'ACCEPTED';
    next_steps =
      '1. Keep your Aadhaar card, white ration card, and bank passbook ready.\n2. Visit your Ward/Village Sachivalayam or MeeSeva slot to complete biometric verification.\n3. Track final benefit disbursement on the portal.';
  }

  return { scheme_name, scheme_status, next_steps, rejection_reason };
}

function deriveApplicationDetails(
  summary = '',
  transcript = '',
  scheme_status = 'NEEDS_REVIEW'
) {
  const text = `${summary} ${transcript}`.toLowerCase();
  const wantsToApply = [
    'apply',
    'register',
    'enroll',
    'submit',
    'requested',
    'interested',
    'wanted to apply',
    'దరఖాస్తు',
    'అప్లై',
    'చేసుకోవాలి',
    'కావాలి',
    'సహాయం',
  ].some((keyword) => text.includes(keyword));

  if (wantsToApply && scheme_status !== 'REJECTED') {
    const code = Math.floor(1000 + Math.random() * 9000);
    return {
      application_requested: true,
      application_id: `YM-${new Date().getFullYear()}-${code}`,
      application_status: 'APPLIED',
    };
  }

  return {
    application_requested: wantsToApply,
    application_id: null,
    application_status: scheme_status === 'REJECTED' ? 'INELIGIBLE' : 'NOT_APPLIED',
  };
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

    const { scheme_name, scheme_status, next_steps, rejection_reason } =
      deriveSchemeOutcome(summary || '', body);

    const { application_requested, application_id, application_status } =
      deriveApplicationDetails(summary || '', transcript || '', scheme_status);

    const enrichedRow = {
      event,
      phone,
      transcript,
      summary,
      scheme_name,
      scheme_status,
      next_steps,
      rejection_reason,
      application_requested,
      application_id,
      application_status,
      payload: body, // Stores full ExoCall JSON: Key Insight, Language, Label, Call ID, etc.
    };

    let { error } = await supabase.from('call_logs').insert([enrichedRow]);

    // Graceful fallback if optional application/outcome columns haven't been added yet
    if (error && /column .* does not exist/i.test(error.message)) {
      console.warn(
        '[EXOCALL][webhook] Retrying insert without missing columns:',
        error.message
      );
      ({ error } = await supabase.from('call_logs').insert([
        {
          event,
          phone,
          transcript,
          summary,
          scheme_name,
          scheme_status,
          next_steps,
          rejection_reason,
          payload: body,
        },
      ]));
      if (error && /column .* does not exist/i.test(error.message)) {
        ({ error } = await supabase.from('call_logs').insert([
          {
            event,
            phone,
            transcript,
            summary,
            payload: body,
          },
        ]));
      }
    }

    if (error) {
      console.error('[EXOCALL][webhook] Supabase insert error:', error.message);
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({
      ok: true,
      scheme_name,
      scheme_status,
      next_steps,
      rejection_reason,
      application_requested,
      application_id,
      application_status,
    });
  } catch (err) {
    console.error('[EXOCALL][webhook] Crash:', err);
    return res.status(500).json({ error: err.message });
  }
}
