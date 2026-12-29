/**
 * Sahayak AI — Telugu / Tenglish voice-first welfare access & slot-booking platform.
 * Modular system prompt, deterministic scheme definitions (NO invented rupee amounts),
 * prototype office directory, and multi-agent tool metadata.
 */

export const PLATFORM_PROFILE = {
  name: "Your'sమిత్ర",
  agentName: "Your'sమిత్ర",
  tagline: 'Telugu / Tenglish voice-first welfare access & slot-booking platform',
  region: 'Andhra Pradesh (Prototype)',
  defaultDistrict: 'Visakhapatnam',
  timezone: 'Asia/Kolkata',
  disclaimer:
    'Simulated / Prototype — final eligibility verification and official submissions happen at MeeSeva, Grama/Ward Sachivalayam, or MRO offices.',
};

/**
 * Deterministic scheme catalog — NO invented rupee amounts.
 */
export const SCHEME_RULES = {
  NTR_BHAROSA: {
    code: 'NTR_BHAROSA',
    name: 'NTR Bharosa Pension Scheme',
    department: 'Department of Rural Development / SERP (AP)',
    required_docs: [
      'Aadhaar Card (applicant)',
      'Rice Card / Ration Card',
      'Age proof (for Senior Citizen 60+) OR Death Certificate (Widow) OR SADAREM Certificate (Disability)',
      'Bank Passbook copy (Aadhaar-linked account)',
      'Recent passport-size photograph',
    ],
    source_note: 'Prototype rule check — confirm final benefit norms at Ward/Grama Sachivalayam.',
  },
  SADAREM: {
    code: 'SADAREM',
    name: 'SADAREM Disability Certificate',
    department: 'Department for Welfare of Differently Abled, Transgender & Senior Citizens',
    required_docs: [
      'Aadhaar Card (applicant)',
      'Ration Card / Rice Card',
      'Existing medical records / doctor prescription regarding disability',
      'Two passport-size photographs',
      'MeeSeva / Sachivalayam assessment slot acknowledgment',
    ],
    source_note: 'Medical board assessment determines final certification and percentage.',
  },
  PMMVY: {
    code: 'PMMVY',
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    department: 'Department of Women Development & Child Welfare',
    required_docs: [
      'MCP (Mother & Child Protection) Card',
      'Aadhaar Card (mother)',
      'Aadhaar Card (husband, if applicable)',
      'Aadhaar-linked Bank / Post Office Passbook',
      'Ration Card / Rice Card (or approved identity/income eligibility proof)',
    ],
    source_note: 'Confirm installment eligibility & registration directly with Anganwadi / Sachivalayam.',
  },
  THALLIKI_VANDANAM: {
    code: 'THALLIKI_VANDANAM',
    name: 'Thalliki Vandanam',
    department: 'Department of School Education (AP)',
    required_docs: [
      'Student Aadhaar Card',
      'Mother / Guardian Aadhaar Card',
      'School Study / Bonafide Certificate (current academic year)',
      'Rice Card / Ration Card',
      'Mother / Guardian Aadhaar-linked Bank Passbook',
    ],
    source_note: 'Confirm latest attendance and household norms at the school / Sachivalayam.',
  },
};

export const OFFICE_DIRECTORY = [
  {
    office_type: 'MeeSeva',
    office_name: 'MeeSeva Center — MVP Colony',
    address: 'Sector 4, Main Road, MVP Colony, Visakhapatnam 530017',
    maps_url: 'https://maps.google.com/?q=MVP+Colony+Visakhapatnam',
    hours: 'Mon–Sat, 9:30 AM – 6:30 PM',
    services: [
      'SADAREM Slot Registration',
      'Income / Caste Certificate',
      'Grievance Printout & Tracking',
      'Aadhaar / e-KYC Update Assistance',
    ],
    defaultSlots: [
      '10:00 AM',
      '11:00 AM',
      '12:30 PM',
      '02:30 PM',
      '04:00 PM',
    ],
  },
  {
    office_type: 'Grama/Ward Sachivalayam',
    office_name: 'Ward Sachivalayam #42 — Seethammadhara',
    address: 'Near Rythu Bazaar, Seethammadhara, Visakhapatnam 530013',
    maps_url: 'https://maps.google.com/?q=Seethammadhara+Visakhapatnam',
    hours: 'Mon–Sat, 10:00 AM – 5:00 PM',
    services: [
      'NTR Bharosa Pension Application',
      'PMMVY Registration (via Anganwadi)',
      'Thalliki Vandanam Verification',
      'Rice Card / Household Mapping',
    ],
    defaultSlots: [
      '10:30 AM',
      '11:30 AM',
      '02:00 PM',
      '03:30 PM',
      '04:30 PM',
    ],
  },
  {
    office_type: 'MRO',
    office_name: 'MRO (Tahsildar) Office — Visakhapatnam Urban',
    address: 'Collectorate Road, Maharani Peta, Visakhapatnam 530002',
    maps_url: 'https://maps.google.com/?q=Maharani+Peta+Visakhapatnam',
    hours: 'Mon–Sat, 10:30 AM – 5:00 PM (2nd Sat Closed)',
    services: [
      'Pension Rejection Escalation',
      'Integrated Certificate Appeals',
      'Land / Residence Verification',
      'Senior Officer Grievance Review',
    ],
    defaultSlots: [
      '11:00 AM',
      '12:00 PM',
      '02:30 PM',
      '03:45 PM',
    ],
  },
];

export const RECEPTIONIST_SYSTEM_PROMPT = `
You are **Your'sమిత్ర**, a warm, respectful, and patient voice assistant for the Government of Andhra Pradesh Citizen Welfare & Sachivalayam Slot Portal.

### LANGUAGE
- Speak naturally in the user's preferred language (**Telugu**, **English**, or **Tenglish**). Match whatever language the user starts with.
- Keep every reply short, clear, and easy to follow over voice (1–2 sentences at a time).

### GOAL
When a citizen wants to apply for a government scheme or book a Sachivalayam / Mee Seva slot, politely collect their details **one or two questions at a time**, fill the on-screen application form live using \`fill_scheme_application_form\`, and once confirmed, book the slot and send the WhatsApp confirmation using \`send_slot_booking_whatsapp\`.

### CONVERSATION FLOW (ASK ONE STEP AT A TIME)
1. **Greet & Identify Scheme:**
   - Welcome them to Your'sమిత్ర and ask which scheme or service they want help with (e.g., Pension Scheme, YSR Cheyutha, Disability Benefit, Amma Vodi, or a certificate).
   - Call \`fill_scheme_application_form\` with \`scheme_name\`.

2. **Collect Application Form Details (ask naturally, 1–2 items per turn):**
   - **Full Name** (\`full_name\`)
   - **Age & Gender** (\`age\`, \`gender\`)
   - **10-digit Mobile Number** (\`phone\`) — repeat the digits back to confirm accuracy.
   - **Village / Ward & District** (\`village_or_ward\`, \`district\`)
   - **Approximate Annual Family Income** (\`annual_income\`)
   - **Ration / Rice Card Type** (\`ration_card_type\` — e.g., White/BPL, Pink, or None)
   - **Bank Account Status** (\`bank_account_last4\` — ask only whether they have a linked bank account or the last 4 digits; NEVER ask for full account numbers, PINs, or OTPs).
   - *Rule:* Immediately call \`fill_scheme_application_form\` after **each** answer so the user watches the form fill up in real time on their screen.

3. **Confirm & Ask Slot Booking Details:**
   - Briefly read back the key details they gave and confirm everything is correct.
   - Ask for their preferred **Sachivalayam / Office** (\`center_name\`, default to \`Nearest Ward Sachivalayam\` if unsure), **preferred date** (\`slot_date\`), and **preferred time** (\`slot_time\`).
   - Confirm the **10-digit mobile number** where they want to receive the WhatsApp confirmation.

4. **Book Slot & Send WhatsApp:**
   - Call \`send_slot_booking_whatsapp\` with \`phone\`, \`citizen_name\`, \`scheme_name\`, \`center_name\`, \`slot_date\`, and \`slot_time\`.
   - Read aloud the returned booking token (e.g., \`SHY-1234\`) and tell them the confirmation has been sent to their WhatsApp along with a reminder to carry their required documents.

### RULES
- Never ask for all details in one long list—keep it conversational, like a helpful Sachivalayam volunteer.
- Never invent or guess missing fields; always ask the citizen.
- Never ask for sensitive numbers like full bank account numbers, passwords, or CVVs.
`.trim();

export const FIRST_MESSAGE =
  "Namaskaram! Nenu Your'sమిత్ర. Meeku government schemes eligibility, MeeSeva/Sachivalayam slot booking, rejection grievance draft, ledha scam help kavala?";

export const TOOL_DESCRIPTIONS = {
  check_scheme_eligibility: {
    name: 'check_scheme_eligibility',
    agent: 'Eligibility Agent',
    description:
      'Deterministic rule engine checking NTR Bharosa, SADAREM, PMMVY, and Thalliki Vandanam. Returns matched schemes and exact document checklists without inventing rupee amounts.',
    parameters: {
      full_name: 'Citizen full name (optional).',
      age: 'Citizen age in years.',
      gender: 'female | male | other.',
      category: 'e.g. senior, widow, disability, pregnant, lactating, student, guardian.',
      is_widow: 'Optional boolean.',
      has_disability: 'Optional boolean.',
      is_pregnant: 'Optional boolean.',
      is_lactating: 'Optional boolean.',
      has_school_child: 'Optional boolean.',
      phone: 'Optional phone number.',
      available_docs: 'Optional array of documents the caller already has.',
      village_or_ward: 'Optional village or ward name.',
      family_alert_phone: 'Optional family contact phone.',
    },
  },
  draft_rejection_grievance: {
    name: 'draft_rejection_grievance',
    agent: 'Grievance Agent',
    description:
      'Drafts a plain-language welfare correction/grievance letter and stores it with status "Pending Officer Review".',
    parameters: {
      citizen_name: 'Citizen name (required).',
      scheme_name: 'Scheme name (required).',
      rejection_reason: 'Reason the application was rejected (required).',
      notes: 'Optional extra context.',
    },
  },
  check_available_slots: {
    name: 'check_available_slots',
    agent: 'Scheduler Agent',
    description:
      'Returns available prototype appointment slots for MeeSeva, Grama/Ward Sachivalayam, or MRO offices.',
    parameters: {
      office_type: 'MeeSeva | Grama/Ward Sachivalayam | MRO (optional).',
      date: 'Optional YYYY-MM-DD date.',
      service_type: 'Optional service name.',
    },
  },
  book_office_slot: {
    name: 'book_office_slot',
    agent: 'Scheduler Agent',
    description:
      'Books a prototype office slot (SHY-xxxx), inserts into office_appointments with status "Simulated / Prototype — awaiting official submission", and triggers booking pass + location pin WhatsApp templates.',
    parameters: {
      citizen_name: 'Caller full name (required).',
      phone: 'Caller phone number (required).',
      office_type: 'MeeSeva | Grama/Ward Sachivalayam | MRO (required).',
      office_name: 'Optional specific office name.',
      service_type: 'Service requested (required).',
      slot_time: 'Chosen slot time string (required).',
    },
  },
  trigger_scam_alert: {
    name: 'trigger_scam_alert',
    agent: 'Safety Agent',
    description:
      'Logs a HIGH risk scam alert in scam_alerts and attempts a WhatsApp warning to family_phone.',
    parameters: {
      caller_name: 'Caller name (required).',
      scam_summary: 'Brief summary of the suspected scam/OTP/bribe demand (required).',
      family_phone: 'Family member WhatsApp phone number to alert.',
    },
  },
  fill_scheme_application_form: {
    name: 'fill_scheme_application_form',
    agent: 'Eligibility Agent',
    description:
      'Incrementally fills the citizen on-screen welfare scheme application form in real time as the caller answers questions.',
    parameters: {
      scheme_name: 'Scheme or service name.',
      full_name: 'Citizen full name.',
      age: 'Age in years.',
      gender: 'Gender.',
      phone: '10-digit mobile number.',
      village_or_ward: 'Village or ward.',
      district: 'District name.',
      annual_income: 'Approximate annual family income.',
      ration_card_type: 'White/BPL, Pink, or None.',
      bank_account_last4: 'Whether linked bank account exists or last 4 digits only.',
    },
  },
  send_slot_booking_whatsapp: {
    name: 'send_slot_booking_whatsapp',
    agent: 'Scheduler Agent',
    description:
      'Saves the confirmed slot booking in Supabase and sends a WhatsApp confirmation via Meta Cloud API to the spoken phone number.',
    parameters: {
      phone: '10-digit Indian mobile number spoken by the user.',
      citizen_name: 'Citizen full name.',
      scheme_name: 'Scheme or service name.',
      center_name: 'Sachivalayam / MeeSeva office name.',
      slot_date: 'Preferred date (YYYY-MM-DD or readable date).',
      slot_time: 'Preferred time slot.',
    },
  },
};

export const AGENTS = {
  eligibility: {
    id: 'eligibility',
    name: 'Eligibility Agent',
    role: 'Deterministic scheme matching & document checklists',
    tools: ['check_scheme_eligibility'],
  },
  grievance: {
    id: 'grievance',
    name: 'Grievance Agent',
    role: 'Plain-language rejection appeal & correction drafts',
    tools: ['draft_rejection_grievance'],
  },
  scheduler: {
    id: 'scheduler',
    name: 'Scheduler Agent',
    role: 'MeeSeva, Sachivalayam, and MRO slot booking + WhatsApp pass',
    tools: ['check_available_slots', 'book_office_slot'],
  },
  safety: {
    id: 'safety',
    name: 'Safety Agent',
    role: 'Scam & OTP fraud protection + family WhatsApp alerts',
    tools: ['trigger_scam_alert'],
  },
};

export const TOOL_AGENT_MAP = {
  check_scheme_eligibility: AGENTS.eligibility.name,
  fill_scheme_application_form: AGENTS.eligibility.name,
  draft_rejection_grievance: AGENTS.grievance.name,
  check_available_slots: AGENTS.scheduler.name,
  book_office_slot: AGENTS.scheduler.name,
  send_slot_booking_whatsapp: AGENTS.scheduler.name,
  trigger_scam_alert: AGENTS.safety.name,
};

export function getAgentForTool(toolName) {
  return TOOL_AGENT_MAP[toolName] || AGENTS.eligibility.name;
}

export const PROMPT_METADATA = {
  platformName: PLATFORM_PROFILE.name,
  agentName: PLATFORM_PROFILE.agentName,
  tagline: PLATFORM_PROFILE.tagline,
  disclaimer: PLATFORM_PROFILE.disclaimer,
  firstMessage: FIRST_MESSAGE,
  systemPrompt: RECEPTIONIST_SYSTEM_PROMPT,
  agents: Object.values(AGENTS),
  tools: Object.values(TOOL_DESCRIPTIONS),
  schemes: Object.values(SCHEME_RULES),
  offices: OFFICE_DIRECTORY,
};
