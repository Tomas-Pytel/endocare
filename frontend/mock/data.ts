import { AuditLogItem } from "@/types/auth";
import {
  AppUser,
  Patient,
  Encounter,
  Appointment,
  VitalObservation,
  LabOrder,
  ObservationCode,
  ReferenceRange,
  ClinicalDocument,
  Condition,
  MedicationRequest,
  Drug,
  ICD10,
  ExaminationDefaults,
  CdssAlert,
  Observation,
  Slot,
} from "@/types/common";

export const MOCK_BASE_TIME = new Date("2026-10-11T18:20:00.000Z");
const minusMinutes = (mins: number) =>
  new Date(MOCK_BASE_TIME.getTime() - mins * 60000).toISOString();
const defaultConsents: Patient["consents"] = {
  treatment: { granted: false, date: "" },
  data_processing: { granted: false, date: "" },
  ezdravie_share: { granted: false, date: "" },
  research: { granted: false, date: "" },
};

export const signedUser: AppUser = {
  id: 1,
  role: "NURSE",
  given_name: "Ján",
  family_name: "Novák",
  email: "jan.novak@endo-care.sk",
  license_number: "123456",
  specialty: "Endokrinológia",
  status: "active",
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
  },
  {
    id: 3,
    role: "NURSE",
    email: "anna.sikovna@endo-care.sk",
    given_name: "Anna",
    family_name: "Šikovná",
    status: "active",
  },
];

export const patients: Patient[] = [
  {
    id: 1,
    given_name: "Ján",
    family_name: "Novák",
    rc: "123456/7890",
    birth_date: "1980-01-01",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 2,
    given_name: "Jana",
    family_name: "Nováková",
    rc: "184355/7890",
    birth_date: "1980-01-01",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 3,
    given_name: "Jozef",
    family_name: "Veľký",
    rc: "751105/9876",
    birth_date: "1975-11-05",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 4,
    given_name: "Mária",
    family_name: "Horváthová",
    rc: "605130/1111",
    birth_date: "1960-01-30",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 5,
    given_name: "Marek",
    family_name: "Rýchly",
    rc: "000515/2222",
    birth_date: "2000-05-15",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 6,
    given_name: "Zuzana",
    family_name: "Meškajúca",
    rc: "886210/3333",
    birth_date: "1988-12-10",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 7,
    given_name: "Stanislav",
    family_name: "Hudák",
    rc: "550203/4444",
    birth_date: "1955-02-03",
    active: true,
    sex: "male",
    insurer_code: "24",
    consents: defaultConsents,
  },
  {
    id: 8,
    given_name: "Mia",
    family_name: "Testovacia",
    birth_date: "1994-05-15",
    active: true,
    sex: "female",
    consents: defaultConsents,
  },
];

export const encounters: Encounter[] = [
  // Patient 1: Waiting > 30 minutes (yellow/orange alert)
  {
    id: 101,
    patient_id: 1,
    doctor_id: 1,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(45),
    reason: "Kontrola štítnej žľazy",
  },
  // Patient 2: Waiting 20-30 minutes
  {
    id: 102,
    patient_id: 2,
    doctor_id: 1,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(25),
    reason: "Konzultácia výsledkov z laboratória",
  },
  // Patient 3: Just arrived (< 20 minutes, green in chart)
  {
    id: 103,
    patient_id: 3,
    doctor_id: 2,
    class: "consultation",
    status: "arrived",
    arrived_at: minusMinutes(10),
    reason: "Predpis liekov",
  },
  // Patient 4: In consultation
  {
    id: 104,
    patient_id: 4,
    doctor_id: 1,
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
    doctor_id: 2,
    class: "consultation",
    status: "finished",
    arrived_at: minusMinutes(150),
    started_at: minusMinutes(130),
    ended_at: minusMinutes(100),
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
    booked_by_id: 0,
    created_at: "",
  },
  // Fulfilled appointment
  {
    id: 1002,
    patient_id: 5,
    status: "fulfilled",
    reason: "Sono štítnej žľazy",
    slot_id: 0,
    booked_by_id: 0,
    created_at: "",
  },
  {
    id: 1003,
    patient_id: 1,
    status: "booked",
    reason: "Kontrola štítnej žľazy",
    slot_id: 2026100242,
    booked_by_id: signedUser.id,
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

export const vitalObservations: VitalObservation[] = [];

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
    specimen_barcode: "SK-2026-100001",
    items: [1, 2],
    note: "Kontrola pred vyšetrením",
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
    items: [1, 3],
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
    completed_at: "2026-10-14T11:15:00.000Z",
    items: [2, 4],
  },
];

export const observationCodes: ObservationCode[] = [
  {
    id: 1,
    system: "LOINC",
    code: "2345-7",
    display_sk: "Glukóza",
    category: "laboratory",
    unit: "mmol/l",
    decimals: 1,
  },
  {
    id: 2,
    system: "LOINC",
    code: "3016-3",
    display_sk: "TSH",
    category: "laboratory",
    unit: "mIU/l",
    decimals: 2,
  },
  {
    id: 3,
    system: "LOINC",
    code: "4548-4",
    display_sk: "Glykovaný hemoglobín (HbA1c)",
    category: "laboratory",
    unit: "%",
    decimals: 1,
  },
  {
    id: 4,
    system: "LOINC",
    code: "3024-7",
    display_sk: "Voľný tyroxín (fT4)",
    category: "laboratory",
    unit: "pmol/l",
    decimals: 1,
  },
];

export const referenceRanges: ReferenceRange[] = [
  { code_id: 1, low: 3.9, high: 6.1, critical_low: 2.2, critical_high: 25 },
  { code_id: 2, low: 0.4, high: 4, critical_low: 0.01, critical_high: 100 },
  { code_id: 3, low: 4, high: 6, critical_low: 2, critical_high: 20 },
  { code_id: 4, low: 12, high: 22, critical_low: 2, critical_high: 100 },
];

export const clinicalDocuments: ClinicalDocument[] = [
  {
    id: 7001,
    patient_id: 1,
    encounter_id: 101,
    author_id: signedUser.id,
    type_code: "consultation-summary",
    template_code: "ENDO_CHECKUP",
    title: "Kontrolné endokrinologické vyšetrenie",
    status: "final",
    content: {
      anamnesis: "Pacient prichádza na pravidelnú kontrolu štítnej žľazy.",
      objective: "Klinicky stabilný, bez známok akútneho ochorenia.",
      evaluation: "Hypotyreóza je kompenzovaná.",
      recommendations:
        "Pokračovať v nastavenej liečbe a absolvovať kontrolné odbery.",
      diagnoses: [{ icd10Id: 1001, role: "primary" }],
      prescriptions: [
        {
          drugId: 2001,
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
    type_code: "thyroid-ultrasound",
    template_code: "USG_THYROID",
    title: "Ultrazvukové vyšetrenie štítnej žľazy",
    status: "final",
    content: {
      anamnesis: "Kontrola uzla štítnej žľazy, bez nových ťažkostí.",
      objective: "Štítna žľaza bez zväčšenia, hmatný uzol v pravom laloku.",
      evaluation: "Stabilný uzol pravého laloka, bez suspektných znakov.",
      recommendations: "Kontrolné USG o 12 mesiacov.",
      diagnoses: [{ icd10Id: 1002, role: "primary" }],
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
    type_code: "consultation-summary",
    template_code: "ENDO_CHECKUP",
    title: "Kontrola metabolického profilu",
    status: "draft",
    content: {
      anamnesis: "Pacient na kontrole pre diabetes mellitus 2. typu.",
      objective: "Bez akútnych ťažkostí, klinický stav stabilný.",
      evaluation: "Glykemická kompenzácia vyžaduje úpravu režimových opatrení.",
      recommendations: "Dodržiavať diabetickú diétu a viesť záznamy glykémií.",
      diagnoses: [{ icd10Id: 1003, role: "primary" }],
    },
    version: 1,
    created_at: "2026-10-14T08:10:00.000Z",
  },
  {
    id: 7004,
    patient_id: 4,
    encounter_id: 104,
    author_id: signedUser.id,
    type_code: "11488-4",
    template_code: "ENDO_CHECKUP",
    title: "Rozpracované endokrinologické vyšetrenie",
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
      diagnoses: [{ icd10Id: 1002, role: "primary" }],
      prescriptions: [
        {
          drugId: 2002,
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
    icd10_id: 1001,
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
    icd10_id: 1002,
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
    icd10_id: 1003,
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
    drug_id: 2001,
    drug: {
      id: 2001,
      sukl_code: "0012345",
      name: "Euthyrox 50",
      atc_code: "H03AA01",
      active_substance: "levotyroxín",
      strength: "50 µg",
      form: "tableta",
      pack_size: "100 tabliet",
      reimbursed: true,
    },
    reason_condition_id: 8001,
    status: "active",
    is_chronic: true,
    dose_value: 50,
    dose_unit: "µg",
    frequency_per_day: 1,
    dosage_text: "1 tableta ráno nalačno",
    packs: 2,
    valid_from: "2026-10-15",
    created_at: "2026-10-15T08:25:00.000Z",
  },
  {
    id: 9002,
    patient_id: 4,
    encounter_id: 104,
    prescriber_id: signedUser.id,
    drug_id: 2002,
    drug: {
      id: 2002,
      sukl_code: "0023456",
      name: "Vigantol",
      atc_code: "A11CC05",
      active_substance: "cholekalciferol",
      strength: "0,5 mg/ml",
      form: "perorálne kvapky",
      pack_size: "10 ml",
      reimbursed: true,
    },
    status: "active",
    is_chronic: false,
    dosage_text: "2 kvapky denne",
    packs: 1,
    valid_from: "2026-10-14",
    created_at: "2026-10-14T09:35:00.000Z",
  },
  {
    id: 9003,
    patient_id: 5,
    encounter_id: 105,
    prescriber_id: users[1].id,
    drug_id: 2003,
    drug: {
      id: 2003,
      sukl_code: "0034567",
      name: "Metformin 500",
      atc_code: "A10BA02",
      active_substance: "metformín",
      strength: "500 mg",
      form: "filmom obalená tableta",
      pack_size: "60 tabliet",
      reimbursed: true,
    },
    reason_condition_id: 8003,
    status: "active",
    is_chronic: true,
    dose_value: 500,
    dose_unit: "mg",
    frequency_per_day: 2,
    dosage_text: "1 tableta ráno a večer s jedlom",
    packs: 2,
    valid_from: "2026-10-14",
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
    form: "tableta",
    pack_size: "100 tabliet",
    reimbursed: true,
  },
  {
    id: 2,
    sukl_code: "0000002",
    name: "Euthyrox 50",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "50 µg",
    form: "tableta",
    pack_size: "100 tabliet",
    reimbursed: true,
  },
  {
    id: 3,
    sukl_code: "0000003",
    name: "Levothyroxine",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "75 µg",
    form: "tableta",
    pack_size: "100 tabliet",
    reimbursed: true,
  },
  {
    id: 2001,
    sukl_code: "0012345",
    name: "Euthyrox 50",
    atc_code: "H03AA01",
    active_substance: "levotyroxín",
    strength: "50 µg",
    form: "tableta",
    pack_size: "100 tabliet",
    reimbursed: true,
  },
  {
    id: 2002,
    sukl_code: "0023456",
    name: "Vigantol",
    atc_code: "A11CC05",
    active_substance: "cholekalciferol",
    strength: "0,5 mg/ml",
    form: "perorálne kvapky",
    pack_size: "10 ml",
    reimbursed: true,
  },
  {
    id: 2003,
    sukl_code: "0034567",
    name: "Metformin 500",
    atc_code: "A10BA02",
    active_substance: "metformín",
    strength: "500 mg",
    form: "filmom obalená tableta",
    pack_size: "60 tabliet",
    reimbursed: true,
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

export const INITIAL_CDSS_ALERTS: CdssAlert[] = [];
