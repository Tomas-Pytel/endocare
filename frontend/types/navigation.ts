import { LucideIcon } from "lucide-react";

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
