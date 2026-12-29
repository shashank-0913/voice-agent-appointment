import dotenv from 'dotenv';

dotenv.config();

const GRAPH_VERSION = (process.env.WHATSAPP_GRAPH_VERSION || 'v25.0').trim();

/**
 * Normalize Indian 10-digit numbers (and leading 0 / 00 variants) to E.164 digits
 * without a leading '+'. Example: "9390836669" -> "919390836669".
 */
export function normalizeWhatsAppPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function getWhatsAppConfig() {
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const token = (process.env.WHATSAPP_TOKEN || '').trim();
  const configured = Boolean(
    phoneNumberId &&
      token &&
      !phoneNumberId.startsWith('your_') &&
      !token.startsWith('your_')
  );
  return { phoneNumberId, token, configured };
}

async function postTemplateMessage({ to, templateName, languageCode = 'en_US', components = [] }) {
  const { phoneNumberId, token, configured } = getWhatsAppConfig();
  const normalizedTo = normalizeWhatsAppPhone(to);

  if (!configured) {
    return {
      sent: false,
      to: normalizedTo || null,
      template: templateName,
      error: {
        message: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TOKEN is not configured.',
      },
    };
  }

  if (!normalizedTo || normalizedTo.length < 10) {
    return {
      sent: false,
      to: normalizedTo || null,
      template: templateName,
      error: { message: 'Invalid phone number for WhatsApp delivery.' },
    };
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`;
  const templatePayload = {
    name: templateName,
    language: { code: languageCode },
    ...(components.length > 0 ? { components } : {}),
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizedTo,
        type: 'template',
        template: templatePayload,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        sent: false,
        to: normalizedTo,
        template: templateName,
        status: response.status,
        error: data?.error || data || { message: `Meta API returned ${response.status}` },
      };
    }

    return {
      sent: true,
      to: normalizedTo,
      template: templateName,
      message_id: data?.messages?.[0]?.id || null,
    };
  } catch (err) {
    return {
      sent: false,
      to: normalizedTo,
      template: templateName,
      error: { message: err?.message || 'Failed to reach Meta WhatsApp Cloud API.' },
    };
  }
}

/**
 * Send Sahayak AI booking pass using Meta template `agentron_booking_pass`.
 */
export async function sendBookingPassTemplate({
  phone,
  citizenName,
  bookingId,
  officeName,
  serviceType,
  slotTime,
}) {
  const languageCode = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();
  const components = [
    {
      type: 'body',
      parameters: [
        { type: 'text', text: String(citizenName || 'Citizen') },
        { type: 'text', text: String(bookingId || 'SHY-0000') },
        { type: 'text', text: String(officeName || 'Grama/Ward Sachivalayam') },
        { type: 'text', text: String(serviceType || 'Welfare Service') },
        { type: 'text', text: String(slotTime || 'Scheduled slot') },
      ],
    },
  ];

  return postTemplateMessage({
    to: phone,
    templateName: 'agentron_booking_pass',
    languageCode,
    components,
  });
}

/**
 * Send office location pin using Meta template `agentron_location_pin`.
 */
export async function sendLocationPinTemplate({
  phone,
  officeName,
  address,
  mapsUrl,
  bookingId,
}) {
  const languageCode = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();
  const components = [
    {
      type: 'body',
      parameters: [
        { type: 'text', text: String(officeName || 'Grama/Ward Sachivalayam') },
        { type: 'text', text: String(address || 'Andhra Pradesh') },
        { type: 'text', text: String(mapsUrl || 'https://maps.google.com') },
        ...(bookingId ? [{ type: 'text', text: String(bookingId) }] : []),
      ],
    },
  ];

  return postTemplateMessage({
    to: phone,
    templateName: 'agentron_location_pin',
    languageCode,
    components,
  });
}

/**
 * Attempt a WhatsApp scam warning to the caller's family_phone.
 * Uses WHATSAPP_SCAM_TEMPLATE_NAME (defaults to `hello_world` for sandbox safety).
 */
export async function sendScamAlertTemplate({
  phone,
  callerName,
  scamSummary,
  riskLevel = 'HIGH',
}) {
  const templateName = (
    process.env.WHATSAPP_SCAM_TEMPLATE_NAME ||
    process.env.WHATSAPP_TEMPLATE_NAME ||
    'hello_world'
  ).trim();
  const languageCode = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();

  const components =
    templateName === 'hello_world'
      ? []
      : [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: String(riskLevel) },
              { type: 'text', text: String(callerName || 'Family member') },
              { type: 'text', text: String(scamSummary || 'Suspicious call detected') },
            ],
          },
        ];

  return postTemplateMessage({
    to: phone,
    templateName,
    languageCode,
    components,
  });
}

/**
 * Send a citizen welfare scheme summary via Meta WhatsApp Cloud API.
 */
export async function sendSummaryMessage({ phone, text }) {
  const { phoneNumberId, token, configured } = getWhatsAppConfig();
  const normalizedTo = normalizeWhatsAppPhone(phone);

  if (!configured) {
    return {
      sent: false,
      to: normalizedTo || null,
      error: { message: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TOKEN is not configured.' },
    };
  }

  if (!normalizedTo || normalizedTo.length < 10) {
    return {
      sent: false,
      to: normalizedTo || null,
      error: { message: 'Invalid phone number for summary delivery.' },
    };
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizedTo,
        type: 'text',
        text: { preview_url: false, body: String(text || '').slice(0, 4000) },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        sent: false,
        to: normalizedTo,
        status: response.status,
        error: data?.error || data || { message: `Meta API returned ${response.status}` },
      };
    }
    return {
      sent: true,
      to: normalizedTo,
      message_id: data?.messages?.[0]?.id || null,
    };
  } catch (err) {
    return {
      sent: false,
      to: normalizedTo,
      error: { message: err?.message || 'Failed to reach Meta WhatsApp Cloud API.' },
    };
  }
}

/**
 * Send a 6-digit login OTP via Meta WhatsApp Cloud API.
 * Uses WHATSAPP_OTP_TEMPLATE_NAME if configured (approved Authentication/Utility template),
 * otherwise sends a direct WhatsApp text message (works inside the 24-hour session window).
 */
export async function sendOtpWhatsApp({ phone, otp }) {
  const otpTemplateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || '').trim();
  const languageCode = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();
  const code = String(otp || '').trim();

  if (otpTemplateName && !otpTemplateName.startsWith('your_')) {
    const templateRes = await postTemplateMessage({
      to: phone,
      templateName: otpTemplateName,
      languageCode,
      components: [
        {
          type: 'body',
          parameters: [{ type: 'text', text: code }],
        },
      ],
    });
    return { ...templateRes, method: 'template' };
  }

  const { phoneNumberId, token, configured } = getWhatsAppConfig();
  const normalizedTo = normalizeWhatsAppPhone(phone);

  if (!configured) {
    return {
      sent: false,
      to: normalizedTo || null,
      method: 'text',
      error: {
        message: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TOKEN is not configured.',
      },
    };
  }

  if (!normalizedTo || normalizedTo.length < 10) {
    return {
      sent: false,
      to: normalizedTo || null,
      method: 'text',
      error: { message: 'Invalid phone number for WhatsApp OTP delivery.' },
    };
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizedTo,
        type: 'text',
        text: {
          preview_url: false,
          body: `Your Sahayak AI verification OTP is ${code}. Valid for 5 minutes. Do not share this code with anyone.`,
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        sent: false,
        to: normalizedTo,
        method: 'text',
        status: response.status,
        error: data?.error || data || { message: `Meta API returned ${response.status}` },
      };
    }

    return {
      sent: true,
      to: normalizedTo,
      method: 'text',
      message_id: data?.messages?.[0]?.id || null,
    };
  } catch (err) {
    return {
      sent: false,
      to: normalizedTo,
      method: 'text',
      error: { message: err?.message || 'Failed to reach Meta WhatsApp Cloud API.' },
    };
  }
}
