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
