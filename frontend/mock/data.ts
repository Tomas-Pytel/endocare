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
