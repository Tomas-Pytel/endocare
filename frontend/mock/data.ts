import { AuditLogItem } from "@/types/auth";
import {
  AppUser,
  Patient,
  Encounter,
  Appointment,
  LabOrder,
  ObservationCode,
  ReferenceRange,
  ClinicalDocument,
  Condition,
  MedicationRequest,
  Drug,
  ICD10,
  ExaminationDefaults,
  Observation,
  Slot,
} from "@/types/common";

export const MOCK_BASE_TIME = new Date("2026-10-11T18:20:00.000Z");
const minusMinutes = (mins: number) =>
  new Date(MOCK_BASE_TIME.getTime() - mins * 60000).toISOString();
export const signedUser: AppUser = {
  id: 1,
  role: "NURSE",
  given_name: "Ján",
  family_name: "Novák",
  email: "jan.novak@endo-care.sk",
  license_number: "123456",
  specialty: "Endokrinológia",
  status: "active",
  last_login_at: null,
};

export const users: AppUser[] = [
  signedUser,
  {
    id: 2,
    role: "DOCTOR",
    email: "eva.kovacova@endo-care.sk",
    given_name: "Eva",
    family_name: "Kováčová",
    license_number: "654321",
    specialty: "Diabetológia",
    status: "active",
    last_login_at: null,
  },
  {
    id: 3,
    role: "NURSE",
    email: "anna.sikovna@endo-care.sk",
    given_name: "Anna",
    family_name: "Šikovná",
    status: "active",
    license_number: null,
    specialty: null,
    last_login_at: null,
  },
];

export const patients: Patient[] = [
  {
    id: 1,
    given_name: "Ján",
    family_name: "Novák",
    birth_number: "123456/7890",
    birth_date: "1980-01-01",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 2,
    given_name: "Jana",
    family_name: "Nováková",
    birth_number: "184355/7890",
    birth_date: "1980-01-01",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 3,
    given_name: "Jozef",
    family_name: "Veľký",
    birth_number: "751105/9876",
    birth_date: "1975-11-05",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 4,
    given_name: "Mária",
    family_name: "Horváthová",
    birth_number: "605130/1111",
    birth_date: "1960-01-30",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 5,
    given_name: "Marek",
    family_name: "Rýchly",
    birth_number: "000515/2222",
    birth_date: "2000-05-15",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 6,
    given_name: "Zuzana",
    family_name: "Meškajúca",
    birth_number: "886210/3333",
    birth_date: "1988-12-10",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 7,
    given_name: "Stanislav",
    family_name: "Hudák",
    birth_number: "550203/4444",
    birth_date: "1955-02-03",
    active: true,
    sex: "male",
    insurer_code: "24",
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
  {
    id: 8,
    given_name: "Mia",
    family_name: "Testovacia",
    birth_date: "1994-05-15",
    active: true,
    sex: "female",
    birth_number: null,
    insurer_code: null,
    phone: null,
    email: null,
    address: null,
    consents: [],
    created_at: "2026-10-11T18:20:00.000Z",
  },
];

export const encounters: Encounter[] = [
  // Patient 1: Waiting > 30 minutes (yellow/orange alert)
  {
    id: 101,
    patient_id: 1,
    appointment_id: null,
    doctor_id: 1,
    nurse_id: null,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(45),
    started_at: null,
    reason: "Kontrola štítnej žľazy",
  },
  // Patient 2: Waiting 20-30 minutes
  {
    id: 102,
    patient_id: 2,
    appointment_id: null,
    doctor_id: 1,
    nurse_id: null,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(25),
    started_at: null,
    reason: "Konzultácia výsledkov z laboratória",
  },
  // Patient 3: Just arrived (< 20 minutes, green in chart)
  {
    id: 103,
    patient_id: 3,
    appointment_id: null,
    doctor_id: 2,
    nurse_id: null,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(10),
    started_at: null,
    reason: "Predpis liekov",
  },
  // Patient 4: In consultation
  {
    id: 104,
    patient_id: 4,
    appointment_id: null,
    doctor_id: 1,
    nurse_id: null,
    class: "consultation",
    status: "in_progress",
    arrived_at: minusMinutes(50),
    started_at: minusMinutes(15),
    reason: "Vstupné endokrinologické vyšetrenie",
  },
  // Patient 5: Finished visit
  {
    id: 105,
    patient_id: 5,
    appointment_id: null,
    doctor_id: 2,
    nurse_id: null,
    class: "consultation",
    status: "finished",
    arrived_at: minusMinutes(150),
    started_at: minusMinutes(130),
    reason: "Sono štítnej žľazy",
  },
];

export const appointments: Appointment[] = [
  // Missed appointment (No-show KPI)
  {
    id: 1001,
    patient_id: 7,
    status: "noshow",
    reason: "Pravidelná ročná kontrola",
    slot_id: 0,
    doctor_id: 1,
    booked_by_id: 0,
    note: null,
    created_at: "",
  },
  // Fulfilled appointment
  {
    id: 1002,
    patient_id: 5,
    status: "fulfilled",
    reason: "Sono štítnej žľazy",
    slot_id: 0,
    doctor_id: 2,
    booked_by_id: 0,
    note: null,
    created_at: "",
  },
  {
    id: 1003,
    patient_id: 1,
    status: "booked",
    reason: "Kontrola štítnej žľazy",
    slot_id: 2026100242,
    doctor_id: 1,
    booked_by_id: signedUser.id,
    note: null,
    created_at: MOCK_BASE_TIME.toISOString(),
  },
];

export const auditLogs: AuditLogItem[] = [
  {
    id: 3001,
    occurred_at: "2026-10-15T08:15:00.000Z",
    actor_user_id: signedUser.id,
    actor_name: `${signedUser.given_name} ${signedUser.family_name}`,
    actor_role: signedUser.role,
    action: "LOGIN",
    outcome: "SUCCESS",
    resource_type: "Session",
    detail: { method: "password" },
  },
  {
    id: 3002,
    occurred_at: "2026-10-15T08:42:00.000Z",
    actor_user_id: users[1].id,
    actor_name: `${users[1].given_name} ${users[1].family_name}`,
    actor_role: users[1].role,
    action: "READ",
    outcome: "SUCCESS",
    resource_type: "Patient",
    patient_id: patients[0].id,
    patient_name: `${patients[0].given_name} ${patients[0].family_name}`,
    detail: { section: "patient_record" },
  },
  {
    id: 3003,
    occurred_at: "2026-10-15T09:10:00.000Z",
    actor_user_id: users[2].id,
    actor_name: `${users[2].given_name} ${users[2].family_name}`,
    actor_role: users[2].role,
    action: "UPDATE",
    outcome: "SUCCESS",
    resource_type: "Encounter",
    patient_id: patients[1].id,
    patient_name: `${patients[1].given_name} ${patients[1].family_name}`,
    detail: { change: "vitals_recorded" },
  },
];

export const vitalObservations: Observation[] = [];

export const labOrders: LabOrder[] = [
  {
    id: 5001,
    patient_id: 1,
    encounter_id: 101,
    requester_id: signedUser.id,
    status: "active",
    priority: "routine",
    fasting: true,
    requested_at: "2026-10-15T07:45:00.000Z",
    specimen_barcode: null,
    collected_at: null,
    collected_by_id: null,
    code_ids: [1, 2],
  },
  {
    id: 5002,
    patient_id: 2,
    encounter_id: 102,
    requester_id: signedUser.id,
    status: "active",
    priority: "urgent",
    fasting: false,
    requested_at: "2026-10-15T08:10:00.000Z",
    specimen_barcode: "SK-2026-100002",
    collected_at: "2026-10-15T08:22:00.000Z",
    collected_by_id: users[2].id,
    code_ids: [1, 3],
  },
  {
    id: 5003,
    patient_id: 4,
    encounter_id: 104,
    requester_id: signedUser.id,
    status: "completed",
    priority: "routine",
    fasting: true,
    requested_at: "2026-10-14T09:30:00.000Z",
    specimen_barcode: "SK-2026-099876",
    collected_at: "2026-10-14T09:45:00.000Z",
    collected_by_id: users[2].id,
    code_ids: [2, 4],
  },
];

export const observationCodes: ObservationCode[] = [
  {
    id: 1,
    code: "2345-7",
    display_sk: "Glukóza",
    category: "laboratory",
    unit: "mmol/l",
    decimals: 1,
  },
  {
    id: 2,
    code: "3016-3",
    display_sk: "TSH",
    category: "laboratory",
    unit: "mIU/l",
    decimals: 2,
  },
  {
    id: 3,
    code: "4548-4",
    display_sk: "Glykovaný hemoglobín (HbA1c)",
    category: "laboratory",
    unit: "%",
    decimals: 1,
  },
  {
    id: 4,
    code: "3024-7",
    display_sk: "Voľný tyroxín (fT4)",
    category: "laboratory",
    unit: "pmol/l",
    decimals: 1,
  },
];

export const referenceRanges: ReferenceRange[] = [
  {
    id: 1,
    code_id: 1,
    sex: null,
    age_min_days: 0,
    age_max_days: null,
    low: 3.9,
    high: 6.1,
  },
  {
    id: 2,
    code_id: 2,
    sex: null,
    age_min_days: 0,
    age_max_days: null,
    low: 0.4,
    high: 4,
  },
  {
    id: 3,
    code_id: 3,
    sex: null,
    age_min_days: 0,
    age_max_days: null,
    low: 4,
    high: 6,
  },
  {
    id: 4,
    code_id: 4,
    sex: null,
    age_min_days: 0,
    age_max_days: null,
    low: 12,
    high: 22,
  },
];

export const clinicalDocuments: ClinicalDocument[] = [
  {
    id: 7001,
    patient_id: 1,
    encounter_id: 101,
    author_id: signedUser.id,
    status: "final",
    content: {
      anamnesis: "Pacient prichádza na pravidelnú kontrolu štítnej žľazy.",
      objective: "Klinicky stabilný, bez známok akútneho ochorenia.",
      evaluation: "Hypotyreóza je kompenzovaná.",
      recommendations:
        "Pokračovať v nastavenej liečbe a absolvovať kontrolné odbery.",
      diagnoses: [{ icd10Id: 1, role: "primary" }],
      prescriptions: [
        {
          drugId: 2,
          dosageText: "1 tableta ráno nalačno",
          packs: 2,
          isChronic: true,
        },
      ],
    },
    signed_at: "2026-10-15T08:30:00.000Z",
    version: 1,
    created_at: "2026-10-15T08:20:00.000Z",
  },
  {
    id: 7002,
    patient_id: 4,
    encounter_id: 104,
    author_id: signedUser.id,
    status: "final",
    content: {
      anamnesis: "Kontrola uzla štítnej žľazy, bez nových ťažkostí.",
      objective: "Štítna žľaza bez zväčšenia, hmatný uzol v pravom laloku.",
      evaluation: "Stabilný uzol pravého laloka, bez suspektných znakov.",
      recommendations: "Kontrolné USG o 12 mesiacov.",
      diagnoses: [{ icd10Id: 2, role: "primary" }],
      usg: {
        right_lobe_vol_ml: 8.4,
        left_lobe_vol_ml: 6.9,
        tirads: 2,
        findings: "Iz echoický uzol pravého laloka s priemerom 9 mm.",
      },
    },
    signed_at: "2026-10-14T09:45:00.000Z",
    version: 1,
    created_at: "2026-10-14T09:30:00.000Z",
  },
  {
    id: 7003,
    patient_id: 5,
    encounter_id: 105,
    author_id: users[1].id,
    status: "draft",
    content: {
      anamnesis: "Pacient na kontrole pre diabetes mellitus 2. typu.",
      objective: "Bez akútnych ťažkostí, klinický stav stabilný.",
      evaluation: "Glykemická kompenzácia vyžaduje úpravu režimových opatrení.",
      recommendations: "Dodržiavať diabetickú diétu a viesť záznamy glykémií.",
      diagnoses: [{ icd10Id: 6, role: "primary" }],
    },
    version: 1,
    created_at: "2026-10-14T08:10:00.000Z",
  },
  {
    id: 7004,
    patient_id: 4,
    encounter_id: 104,
    author_id: signedUser.id,
    status: "draft",
    content: {
      anamnesis:
        "Pacientka prichádza na vstupné vyšetrenie pre uzol štítnej žľazy. Udáva občasný pocit tlaku na krku, bez ťažkostí s prehĺtaním.",
      objective:
        "Štítna žľaza mierne zväčšená, v pravom laloku hmatný nebolestivý uzol. Bez krčných lymfadenopatií.",
      evaluation:
        "Solitárny uzol pravého laloka štítnej žľazy, bez suspektných klinických príznakov.",
      recommendations:
        "Doplniť laboratórne vyšetrenie TSH a fT4. Pokračovať v sledovaní a naplánovať kontrolné USG.",
      diagnoses: [{ icd10Id: 2, role: "primary" }],
      prescriptions: [
        {
          drugId: 4,
          dosageText: "2 kvapky denne",
          packs: 1,
          isChronic: false,
        },
      ],
      usg: {
        right_lobe_vol_ml: 8.4,
        left_lobe_vol_ml: 6.9,
        tirads: 2,
        findings: "Iz echoický uzol pravého laloka s priemerom 9 mm.",
      },
    },
    version: 1,
    created_at: "2026-10-15T09:50:00.000Z",
  },
];

export const conditions: Condition[] = [
  {
    id: 8001,
    patient_id: 1,
    icd10_id: 1,
    icd10: {
      id: 1001,
      code: "E03.9",
      display_sk: "Hypotyreóza, nešpecifikovaná",
    },
    clinical_status: "active",
    onset_date: "2022-04-12",
    recorded_by_id: signedUser.id,
    recorded_at: "2026-10-15T08:25:00.000Z",
    note: "Stav stabilizovaný substitučnou liečbou.",
  },
  {
    id: 8002,
    patient_id: 4,
    icd10_id: 2,
    icd10: {
      id: 1002,
      code: "E04.1",
      display_sk: "Netoxický solitárny uzol štítnej žľazy",
    },
    clinical_status: "active",
    onset_date: "2024-06-03",
    recorded_by_id: signedUser.id,
    recorded_at: "2026-10-14T09:40:00.000Z",
    note: "Uzol bez suspektných USG znakov, sledovaný.",
  },
  {
    id: 8003,
    patient_id: 5,
    icd10_id: 6,
    icd10: {
      id: 1003,
      code: "E11.9",
      display_sk: "Diabetes mellitus 2. typu bez komplikácií",
    },
    clinical_status: "active",
    onset_date: "2025-02-18",
    recorded_by_id: users[1].id,
    recorded_at: "2026-10-14T08:15:00.000Z",
    note: "Odporúčaná úprava stravovania a pravidelné meranie glykémie.",
  },
];

export const prescriptions: MedicationRequest[] = [
  {
    id: 9001,
    patient_id: 1,
    encounter_id: 101,
    prescriber_id: signedUser.id,
    drug_id: 2,
    drug: {
      id: 2001,
      sukl_code: "0012345",
      name: "Euthyrox 50",
      atc_code: "H03AA01",
      active_substance: "levotyroxín",
      strength: "50 µg",
    },
    status: "active",
    is_chronic: true,
    dosage_text: "1 tableta ráno nalačno",
    packs: 2,
    created_at: "2026-10-15T08:25:00.000Z",
  },
  {
    id: 9002,
    patient_id: 4,
    encounter_id: 104,
    prescriber_id: signedUser.id,
    drug_id: 4,
    drug: {
      id: 2002,
      sukl_code: "0023456",
      name: "Vigantol",
      atc_code: "A11CC05",
      active_substance: "cholekalciferol",
      strength: "0,5 mg/ml",
    },
    status: "active",
    is_chronic: false,
    dosage_text: "2 kvapky denne",
    packs: 1,
    created_at: "2026-10-14T09:35:00.000Z",
  },
  {
    id: 9003,
    patient_id: 5,
    encounter_id: 105,
    prescriber_id: users[1].id,
    drug_id: 5,
    drug: {
      id: 2003,
      sukl_code: "0034567",
      name: "Metformin 500",
      atc_code: "A10BA02",
      active_substance: "metformín",
      strength: "500 mg",
    },
    status: "active",
    is_chronic: true,
    dosage_text: "1 tableta ráno a večer s jedlom",
    packs: 2,
    created_at: "2026-10-14T08:20:00.000Z",
  },
];

export const icd10List: ICD10[] = [
  { id: 1, code: "E03.9", display_sk: "Hypotyreóza, nešpecifikovaná" },
  { id: 3, code: "E04.1", display_sk: "Netoxický uzol štítnej žľazy" },
  { id: 1001, code: "E03.9", display_sk: "Hypotyreóza, nešpecifikovaná" },
  {
    id: 1002,
    code: "E04.1",
    display_sk: "Netoxický solitárny uzol štítnej žľazy",
  },
  {
    id: 1003,
    code: "E11.9",
    display_sk: "Diabetes mellitus 2. typu bez komplikácií",
  },
];

export const drugs: Drug[] = [
  {
    id: 1,
    sukl_code: "0000001",
    name: "Euthyrox 25",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "25 µg",
  },
  {
    id: 2,
    sukl_code: "0000002",
    name: "Euthyrox 50",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "50 µg",
  },
  {
    id: 3,
    sukl_code: "0000003",
    name: "Levothyroxine",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "75 µg",
  },
  {
    id: 2001,
    sukl_code: "0012345",
    name: "Euthyrox 50",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "50 µg",
  },
  {
    id: 2002,
    sukl_code: "0023456",
    name: "Vigantol",
    atc_code: "A11CC05",
    active_substance: "cholekalciferol",
    strength: "0,5 mg/ml",
  },
  {
    id: 2003,
    sukl_code: "0034567",
    name: "Metformin 500",
    atc_code: "A10BA02",
    active_substance: "metformín",
    strength: "500 mg",
  },
];

export const activeExaminationDefaults: ExaminationDefaults = {
  content: {
    anamnesis:
      "Pacientka sledovaná pre chronickú autoimunitnú tyreoiditídu a hypotyreózu. Udáva pretrvávajúcu únavu a pocit chladu. Užíva Euthyrox 50 mcg ráno nalačno.",
    objective:
      "Kľudná, eupnoická, afebrilná. Štítna žľaza hmatná v normálnej veľkosti, elastická, nebolestivá, bez hmatných rezistencií. Pulz 72/min reg., TK 125/78 mmHg. Cor a pulmo bez patológie.",
    evaluation:
      "Hypotyreóza nedostatočne kompenzovaná na aktuálnej dávke levotyroxínu (TSH 6,850 mIU/L). Potrebné navýšenie dávkovania.",
    recommendations:
      "1. Zvýšenie dávky Euthyrox na 75 mcg ráno nalačno (30 minút pred raňajkami, zapiť vodou).\n2. Kontrola TSH a fT4 o 8–10 týždňov.",
    usg: {
      right_lobe_vol_ml: 5.2,
      left_lobe_vol_ml: 4.8,
      tirads: 1,
      findings:
        "Parenchým difúzne hypoechogénny, mierne nehomogénny, bez ložiskových uzlových lézií (EU-TIRADS 1).",
    },
  },
  diagnoses: [{ icd10Id: 1, role: "primary" }],
  prescriptions: [
    {
      drugId: 3,
      dosageText: "1 tbl ráno nalačno (30 minút pred raňajkami)",
      packs: 2,
      isChronic: true,
    },
  ],
};

export const INITIAL_USERS: AppUser[] = users;
export const INITIAL_PATIENTS: Patient[] = patients;
export const INITIAL_ENCOUNTERS: Encounter[] = encounters;
export const INITIAL_APPOINTMENTS: Appointment[] = appointments;
export const INITIAL_AUDIT_LOGS = auditLogs;
export const INITIAL_LAB_ORDERS: LabOrder[] = labOrders;
export const INITIAL_OBSERVATIONS: Observation[] = vitalObservations;
export const INITIAL_OBSERVATION_CODES: ObservationCode[] = observationCodes;
export const INITIAL_REFERENCE_RANGES: ReferenceRange[] = referenceRanges;
export const INITIAL_CLINICAL_DOCUMENTS: ClinicalDocument[] = clinicalDocuments;
export const INITIAL_CONDITIONS: Condition[] = conditions;
export const INITIAL_PRESCRIPTIONS: MedicationRequest[] = prescriptions;

export const INITIAL_SLOTS: Slot[] = [
  {
    id: 1,
    doctor_id: 1,
    start_at: "2026-10-15T09:00:00.000Z",
    end_at: "2026-10-15T09:30:00.000Z",
    status: "free",
  },
  {
    id: 2,
    doctor_id: 1,
    start_at: "2026-10-15T09:30:00.000Z",
    end_at: "2026-10-15T10:00:00.000Z",
    status: "busy",
  },
  {
    id: 3,
    doctor_id: 2,
    start_at: "2026-10-15T10:00:00.000Z",
    end_at: "2026-10-15T10:30:00.000Z",
    status: "free",
  },
];

export const INITIAL_ICD10: ICD10[] = icd10List;
export const INITIAL_DRUGS: Drug[] = drugs;
