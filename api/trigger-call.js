// /api/trigger-call.js (Vercel API Route)
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { phone, name } = req.body || {};
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return res.status(400).json({
      ok: false,
      error: 'Please provide a valid 10-digit Indian mobile number.',
    });
  }

  const apiKey = (process.env.EXOCALL_API_KEY || '').trim();
  if (!apiKey || apiKey.startsWith('your_')) {
    return res.status(500).json({
      ok: false,
      error: 'EXOCALL_API_KEY is not configured on the server.',
    });
  }

  const endpoint = (
    process.env.EXOCALL_API_URL || 'https://app.exocall.io/api/v1/calls'
  ).trim();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone: digits, // 10-digit verified number (e.g. "9390836669")
        name: String(name || 'Citizen').trim(),
      }),
    });

    const rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { raw: rawText };
    }

    if (!response.ok) {
      console.error(
        `[EXOCALL] Failed status=${response.status} phone=+91******${digits.slice(-4)}`,
        data
      );
    } else {
      console.log(
        `[EXOCALL] Outbound call triggered phone=+91******${digits.slice(-4)} status=${response.status}`
      );
    }

    return res.status(response.status).json(data);
  } catch (err) {
    console.error('[EXOCALL] Network error:', err?.message || err);
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to reach Exocall API.',
    });
  }
}
