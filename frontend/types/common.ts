import { LucideIcon } from "lucide-react";
import { RoleCode } from "./auth";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
}

export type AppSection =
  | "cakaren"
  | "pacienti"
  | "kalendar"
  | "vitaly"
  | "ziadanky"
  | "vysledky"
  | "pacient-karta"
  | "vysetrenie"
  | "dokumenty"
  | "pouzivatelia"
  | "audit";

export interface Patient {
  id: number;
  active: boolean;
  family_name: string;
  given_name: string;
  rc: string;
  birth_date: string;
}

export interface AppUser {
  id: number;
  role: RoleCode;
  email: string;
  given_name: string;
  family_name: string;
  license_number?: string;
  specialty?: string;
}

export type EncounterStatus =
  | "arrived"
  | "in_progress"
  | "finished"
  | "cancelled";
export type EncounterClass = "consultation" | "blood_draw";
export interface Encounter {
  id: number;
  patient_id: number;
  doctor_id?: number;
  class: EncounterClass;
  status: EncounterStatus;
  arrived_at: string;
  started_at?: string;
  ended_at?: string;
  reason?: string;
}
export type AppointmentStatus =
  | "booked"
  | "arrived"
  | "fulfilled"
  | "cancelled"
  | "noshow";

export interface Appointment {
  id: number;
  patient_id: number;
  status: AppointmentStatus;
  reason: string;
}
