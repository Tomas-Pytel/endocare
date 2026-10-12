import { LucideIcon } from "lucide-react";

export type EncounterStatus =
  | "arrived"
  | "in_progress"
  | "finished"
  | "cancelled";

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

export type InsurerCode = "24" | "25" | "27"; // 24 = Dôvera, 25 = VšZP, 27 = Union

export interface PatientConsents {
  treatment: { granted: boolean; date: string };
  data_processing: { granted: boolean; date: string };
  ezdravie_share: { granted: boolean; date: string };
  research: { granted: boolean; date: string };
}

export interface Patient {
  id: number;
  given_name: string;
  family_name: string;
  birth_date: string; // YYYY-MM-DD
  sex: "male" | "female" | "other" | "unknown";
  insurer_code: InsurerCode;
  rc: string; // e.g. "850515/1234"
  phone?: string;
  email?: string;
  address?: {
    street: string;
    city: string;
    postal_code: string;
    country: string;
  };
  consents: PatientConsents;
  active: boolean;
}
