import { TOOL_AGENT_MAP } from '../config/agent';

const SCHEME_CATALOG = {
  NTR_BHAROSA: {
    name: 'NTR Bharosa Pension Scheme',
    department: 'Department of Rural Development / SERP (AP)',
    docs: [
      'Aadhaar Card (applicant)',
      'Rice Card / Ration Card',
      'Age proof (60+) OR Death Certificate (Widow) OR SADAREM Certificate',
      'Bank Passbook copy (Aadhaar-linked account)',
      'Recent passport-size photograph',
    ],
  },
  SADAREM: {
    name: 'SADAREM Disability Certificate',
    department: 'Welfare of Differently Abled, Transgender & Senior Citizens',
    docs: [
      'Aadhaar Card (applicant)',
      'Ration Card / Rice Card',
      'Medical records / doctor prescription',
      'Two passport-size photographs',
      'Assessment slot acknowledgment',
    ],
  },
  PMMVY: {
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    department: 'Women Development & Child Welfare',
    docs: [
      'MCP (Mother & Child Protection) Card',
      'Aadhaar Card (mother)',
      'Aadhaar Card (husband, if applicable)',
      'Aadhaar-linked Bank / Post Office Passbook',
      'Ration Card / Rice Card',
    ],
  },
  THALLIKI_VANDANAM: {
    name: 'Thalliki Vandanam',
    department: 'Department of School Education (AP)',
    docs: [
      'Student Aadhaar Card',
      'Mother / Guardian Aadhaar Card',
      'School Study / Bonafide Certificate',
      'Rice Card / Ration Card',
      'Mother / Guardian Aadhaar-linked Bank Passbook',
    ],
  },
};

const OFFICES = [
  {
    office_type: 'MeeSeva',
    office_name: 'MeeSeva Center — MVP Colony',
    address: 'Sector 4, Main Road, MVP Colony, Visakhapatnam 530017',
    maps_url: 'https://maps.google.com/?q=MVP+Colony+Visakhapatnam',
    defaultSlots: ['10:00 AM', '11:00 AM', '12:30 PM', '02:30 PM', '04:00 PM'],
  },
  {
    office_type: 'Grama/Ward Sachivalayam',
    office_name: 'Ward Sachivalayam #42 — Seethammadhara',
    address: 'Near Rythu Bazaar, Seethammadhara, Visakhapatnam 530013',
    maps_url: 'https://maps.google.com/?q=Seethammadhara+Visakhapatnam',
    defaultSlots: ['10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'],
  },
  {
    office_type: 'MRO',
    office_name: 'MRO (Tahsildar) Office — Visakhapatnam Urban',
    address: 'Collectorate Road, Maharani Peta, Visakhapatnam 530002',
    maps_url: 'https://maps.google.com/?q=Maharani+Peta+Visakhapatnam',
    defaultSlots: ['11:00 AM', '12:00 PM', '02:30 PM', '03:45 PM'],
  },
];

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function makeShyBookingId() {
  return `SHY-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function runLocalFallbackTool({
  toolName,
  args = {},
  currentState,
  source = 'demo-local',
}) {
  const next = {
    scam_alerts: [...(currentState.scam_alerts || [])],
    eligibility_checks: [...(currentState.eligibility_checks || [])],
    citizens: [...(currentState.citizens || [])],
    households: [...(currentState.households || [])],
    grievances: [...(currentState.grievances || [])],
    office_appointments: [...(currentState.office_appointments || [])],
    activity: [...(currentState.activity || [])],
  };

  let result;

  if (toolName === 'check_scheme_eligibility') {
    const fullName = args.full_name || 'Lakshmi Devi';
    const age = Number(args.age || 0);
    const cat = String(args.category || '').toLowerCase();
    const matchedCodes = [];
    if (age >= 60 || cat.includes('widow') || cat.includes('disab') || args.is_widow || args.has_disability) {
      matchedCodes.push('NTR_BHAROSA');
    }
    if (cat.includes('disab') || args.has_disability) matchedCodes.push('SADAREM');
    if (cat.includes('pregnan') || cat.includes('lactat') || args.is_pregnant || args.is_lactating) {
      matchedCodes.push('PMMVY');
    }
    if (cat.includes('school') || cat.includes('child') || args.has_school_child) {
      matchedCodes.push('THALLIKI_VANDANAM');
    }
    if (!matchedCodes.length) matchedCodes.push('NTR_BHAROSA');

    const hhId = makeId('hh');
    const citId = makeId('cit');
    next.households.unshift({
      id: hhId,
      head_name: fullName,
      village_or_ward: args.village_or_ward || 'Seethammadhara',
      district: args.district || 'Visakhapatnam',
      family_alert_phone: args.family_alert_phone || args.phone || null,
      created_at: new Date().toISOString(),
    });
    next.citizens.unshift({
      id: citId,
      household_id: hhId,
      full_name: fullName,
      age: age || null,
      gender: args.gender || null,
      category: args.category || null,
      phone: args.phone || null,
      created_at: new Date().toISOString(),
    });

    const checks = matchedCodes.map((code) => {
      const s = SCHEME_CATALOG[code];
      const row = {
        id: makeId('elig'),
        citizen_id: citId,
        citizen_name: fullName,
        citizen_age: age || null,
        citizen_category: args.category || null,
        village_or_ward: args.village_or_ward || 'Seethammadhara',
        district: args.district || 'Visakhapatnam',
        scheme_code: code,
        scheme_name: s.name,
        department: s.department,
        eligible: true,
        matched_reason: `Matched ${s.name} based on caller profile`,
        missing_docs: s.docs,
        required_docs: s.docs,
        created_at: new Date().toISOString(),
        prototype: true,
      };
      next.eligibility_checks.unshift(row);
      return row;
    });

    result = {
      prototype: true,
      storage: 'memory',
      checks,
      matchedSchemes: checks,
      summary: `${fullName} matched ${checks.length} scheme(s): ${checks.map((c) => c.scheme_name).join(', ')}. Carry listed documents to verify officially.`,
    };
  } else if (toolName === 'draft_rejection_grievance') {
    const grievance = {
      id: makeId('grv'),
      citizen_name: args.citizen_name || 'Lakshmi Devi',
      scheme_name: args.scheme_name || 'NTR Bharosa Pension Scheme',
      rejection_reason: args.rejection_reason || 'Aadhaar name mismatch on Rice Card',
      draft_text: `To: The Welfare Officer, Grama/Ward Sachivalayam\nSubject: Re-verification request for ${args.scheme_name || 'NTR Bharosa Pension Scheme'}\n\nRespected Sir/Madam,\nI, ${args.citizen_name || 'Lakshmi Devi'}, request a review of my rejected application (${args.rejection_reason || 'Aadhaar name mismatch'}). I am ready to submit corrected Aadhaar and Rice Card copies.\n\n[Drafted by Sahayak AI — Simulated / Prototype, Pending Officer Review]`,
      status: 'Pending Officer Review',
      created_at: new Date().toISOString(),
      prototype: true,
    };
    next.grievances.unshift(grievance);
    result = {
      prototype: true,
      storage: 'memory',
      grievance,
      status: 'Pending Officer Review',
      summary: `Drafted grievance for ${grievance.citizen_name} (${grievance.scheme_name}) — Pending Officer Review.`,
    };
  } else if (toolName === 'check_available_slots') {
    const q = String(args.office_type || '').toLowerCase();
    const matched =
      OFFICES.find((o) => q && o.office_type.toLowerCase().includes(q.replace(/\s+/g, ''))) ||
      OFFICES[1];
    result = {
      prototype: true,
      storage: 'memory',
      office_type: matched.office_type,
      office_name: matched.office_name,
      availableSlots: matched.defaultSlots,
      offices: OFFICES,
      summary: `${matched.defaultSlots.length} prototype slots open at ${matched.office_name}.`,
    };
  } else if (toolName === 'book_office_slot') {
    const bookingId = makeShyBookingId();
    const office =
      OFFICES.find((o) =>
        String(args.office_type || '').toLowerCase().includes('meeseva')
          ? o.office_type === 'MeeSeva'
          : String(args.office_type || '').toLowerCase().includes('mro')
          ? o.office_type === 'MRO'
          : o.office_type.includes('Sachivalayam')
      ) || OFFICES[1];
    const appointment = {
      id: makeId('appt'),
      booking_id: bookingId,
      citizen_name: args.citizen_name || 'Lakshmi Devi',
      phone: args.phone || '+919390836669',
      office_type: office.office_type,
      office_name: args.office_name || office.office_name,
      service_type: args.service_type || 'NTR Bharosa Pension Application',
      slot_time: args.slot_time || '10:30 AM',
      status: 'Simulated / Prototype — awaiting official submission',
      whatsapp_sent: false,
      address: office.address,
      maps_url: office.maps_url,
      created_at: new Date().toISOString(),
      prototype: true,
    };
    next.office_appointments.unshift(appointment);
    result = {
      prototype: true,
      storage: 'memory',
      booking_id: bookingId,
      appointment,
      whatsapp_sent: false,
      summary: `Prototype booking ${bookingId} created at ${appointment.office_name} (${appointment.slot_time}).`,
    };
  } else if (toolName === 'trigger_scam_alert') {
    const alert = {
      id: makeId('scam'),
      caller_name: args.caller_name || 'Surya Rao',
      family_phone: args.family_phone || '+919390836669',
      scam_summary:
        args.scam_summary ||
        'Unknown caller demanded OTP and ₹500 fee claiming pension KYC freeze.',
      risk_level: 'HIGH',
      whatsapp_alert_sent: false,
      created_at: new Date().toISOString(),
      prototype: true,
    };
    next.scam_alerts.unshift(alert);
    result = {
      prototype: true,
      storage: 'memory',
      risk_level: 'HIGH',
      alert,
      whatsapp_alert_sent: false,
      summary: `HIGH-RISK scam alert logged for ${alert.caller_name}. Do NOT share OTP or money.`,
    };
  } else {
    throw new Error(`Unsupported tool "${toolName}"`);
  }

  const log = {
    id: makeId('act'),
    agent: TOOL_AGENT_MAP[toolName] || 'Eligibility Agent',
    toolName,
    tool: toolName,
    status: 'success',
    source,
    timestamp: new Date().toISOString(),
    durationMs: Math.floor(20 + Math.random() * 25),
    args,
    result,
  };
  next.activity.unshift(log);

  return {
    ok: true,
    ...log,
    log,
    activity: log,
    state: next,
    offlineFallback: true,
  };
}

export function buildSahayakSimulationScript(verifiedPhone = '9390836669') {
  const phone = String(verifiedPhone || '9390836669').replace(/\D/g, '').slice(-10) || '9390836669';
  return [
    {
      type: 'say',
      role: 'agent',
      orbState: 'speaking',
      text: 'Namaskaram! Nenu Sahayak AI. Meeku schemes eligibility, slot booking, grievance draft, ledha scam help kavala?',
      delayMs: 900,
    },
    {
      type: 'say',
      role: 'user',
      orbState: 'listening',
      text: 'Na peru Lakshmi Devi, vayasu 64, vidhava. Na manumaralu school ki veltundi. E schemes vastayi?',
      delayMs: 950,
    },
    {
      type: 'tool',
      toolName: 'check_scheme_eligibility',
      args: {
        full_name: 'Lakshmi Devi',
        age: 64,
        gender: 'female',
        category: 'widow, senior',
        has_school_child: true,
        phone,
        village_or_ward: 'Seethammadhara Ward #42',
        district: 'Visakhapatnam',
        available_docs: ['Aadhaar Card'],
      },
      targetTab: 'welfare',
      delayMs: 850,
    },
    {
      type: 'say',
      role: 'agent',
      orbState: 'speaking',
      text: 'Meeru NTR Bharosa mariyu Thalliki Vandanam ki eligible! Official documents list dashboard lo save chesanu.',
      delayMs: 1000,
    },
    {
      type: 'say',
      role: 'user',
      orbState: 'listening',
      text: 'Na patha pension application Aadhaar name mismatch valla reject ayyindi.',
      delayMs: 900,
    },
    {
      type: 'tool',
      toolName: 'draft_rejection_grievance',
      args: {
        citizen_name: 'Lakshmi Devi',
        scheme_name: 'NTR Bharosa Pension Scheme',
        rejection_reason: 'Aadhaar and Rice Card name spelling mismatch',
        notes: 'Caller ready with corrected Aadhaar copy for Ward Sachivalayam verification.',
      },
      targetTab: 'grievances',
      delayMs: 850,
    },
    {
      type: 'say',
      role: 'agent',
      orbState: 'speaking',
      text: 'Nenu MeeSeva / Sachivalayam review kosam plain-language grievance draft save chesanu — Pending Officer Review.',
      delayMs: 950,
    },
    {
      type: 'say',
      role: 'user',
      orbState: 'listening',
      text: `Repu Ward Sachivalayam lo appointment kavali, na number ${phone}.`,
      delayMs: 900,
    },
    {
      type: 'tool',
      toolName: 'check_available_slots',
      args: {
        office_type: 'Grama/Ward Sachivalayam',
        service_type: 'NTR Bharosa Pension Application',
      },
      targetTab: 'slots',
      delayMs: 750,
    },
    {
      type: 'tool',
      toolName: 'book_office_slot',
      dynamicArgs: (ctx) => ({
        citizen_name: 'Lakshmi Devi',
        phone,
        office_type: 'Grama/Ward Sachivalayam',
        office_name: 'Ward Sachivalayam #42 — Seethammadhara',
        service_type: 'NTR Bharosa Pension Application',
        slot_time: ctx.chosenSlot || '10:30 AM',
      }),
      targetTab: 'slots',
      delayMs: 850,
    },
    {
      type: 'say',
      role: 'agent',
      orbState: 'speaking',
      dynamicText: (ctx) =>
        `Prototype slot booked! Mee booking ID ${ctx.bookingId || 'SHY-1042'}. WhatsApp lo pass mariyu location pin pampataniki try chesanu.`,
      delayMs: 1050,
    },
    {
      type: 'say',
      role: 'user',
      orbState: 'listening',
      text: 'Inkoka call vachindi — pension freeze avutundi, OTP cheppi ₹500 pay cheyamannaru!',
      delayMs: 950,
    },
    {
      type: 'tool',
      toolName: 'trigger_scam_alert',
      args: {
        caller_name: 'Lakshmi Devi',
        family_phone: phone,
        scam_summary: 'Unknown caller threatened pension KYC freeze and demanded OTP + fee.',
      },
      targetTab: 'welfare',
      delayMs: 850,
    },
    {
      type: 'say',
      role: 'agent',
      orbState: 'speaking',
      text: 'Dayachesi OTP ledha dabbu evariki ivvakandi! HIGH-RISK scam alert officer dashboard lo raised ayyindi.',
      delayMs: 1000,
    },
  ];
}
