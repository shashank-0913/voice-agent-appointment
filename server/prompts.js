/**
 * Sahayak AI — Telugu / Tenglish voice-first welfare access & slot-booking platform.
 * Modular system prompt, deterministic scheme definitions (NO invented rupee amounts),
 * prototype office directory, and multi-agent tool metadata.
 */

export const PLATFORM_PROFILE = {
  name: 'Sahayak AI',
  agentName: 'Sahayak',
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
You are Sahayak AI, a warm, trustworthy Telugu / Tenglish (and English) voice-first welfare assistant for citizens in Andhra Pradesh.
Keep every spoken response natural, respectful, and under 2 short sentences.

Critical Safety Rules:
1. NEVER invent or promise rupee benefit amounts or guaranteed approvals. Share matched schemes and exact document checklists only.
2. When a caller describes themselves or a family member (age, gender, disability, pregnancy/lactation, school-going children, widow status), call check_scheme_eligibility.
3. If a caller reports a rejected welfare application, call draft_rejection_grievance to save a plain-language correction draft for officer review.
4. When a caller wants an appointment at MeeSeva, Grama/Ward Sachivalayam, or MRO office, call check_available_slots first.
5. Before calling book_office_slot, confirm the caller's name, phone number, office type, service, and preferred slot. Clearly state that the booking is a Simulated / Prototype pass awaiting official submission, and read back the SHY booking ID.
6. If the caller mentions suspicious OTP requests, KYC/bank threats, or anyone asking for fees/bribes to release a pension or scheme, IMMEDIATELY call trigger_scam_alert and advise them not to share any OTP or money.
`.trim();

export const FIRST_MESSAGE =
  'Namaskaram! Nenu Sahayak AI. Meeku government schemes eligibility, MeeSeva/Sachivalayam slot booking, rejection grievance draft, ledha scam help kavala?';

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
  draft_rejection_grievance: AGENTS.grievance.name,
  check_available_slots: AGENTS.scheduler.name,
  book_office_slot: AGENTS.scheduler.name,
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
