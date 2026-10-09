import type { RoleCode } from "@/types/auth";
import { NavItem } from "@/types/common";
import {
  Clock,
  Users,
  Calendar,
  FlaskConical,
  ClipboardCheck,
  UserSquare2,
  Stethoscope,
  FileText,
  ShieldCheck,
  Activity,
  History,
} from "lucide-react";

const HOME_PATHS: Record<RoleCode, string> = {
  ADMIN: "/pouzivatelia",
  DOCTOR: "/cakaren",
  NURSE: "/cakaren",
  RECEPTION: "/cakaren",
};

export function getHomePath(role: RoleCode): string {
  return HOME_PATHS[role];
}

interface NavigationCounts {
  waitingCount: number;
  pendingLabCount: number;
}

export function getNavItems(
  role: RoleCode,
  counts: NavigationCounts,
): NavItem[] {
  const { waitingCount, pendingLabCount } = counts;

  const navigation: Record<RoleCode, NavItem[]> = {
    RECEPTION: [
      {
        id: "cakaren",
        label: "Čakáreň",
        icon: Clock,
        count: waitingCount,
      },
      {
        id: "pacienti",
        label: "Zoznam pacientov",
        icon: Users,
      },
      {
        id: "kalendar",
        label: "Kalendár a sloty",
        icon: Calendar,
      },
    ],

    NURSE: [
      {
        id: "cakaren",
        label: "Čakáreň",
        icon: Clock,
        count: waitingCount,
      },
      {
        id: "pacienti",
        label: "Zoznam pacientov",
        icon: Users,
      },
      {
        id: "kalendar",
        label: "Kalendár a sloty",
        icon: Calendar,
      },
      {
        id: "vitaly",
        label: "Zápis vitálov",
        icon: Activity,
      },
      {
        id: "ziadanky",
        label: "Lab. žiadanky",
        icon: FlaskConical,
        count: pendingLabCount,
      },
      {
        id: "vysledky",
        label: "Lab. výsledky",
        icon: ClipboardCheck,
      },
    ],

    DOCTOR: [
      {
        id: "cakaren",
        label: "Moja čakáreň",
        icon: Clock,
        count: waitingCount,
      },
      {
        id: "pacient-karta",
        label: "Karta pacienta",
        icon: UserSquare2,
      },
      {
        id: "vysetrenie",
        label: "Aktívne vyšetrenie",
        icon: Stethoscope,
      },
      {
        id: "dokumenty",
        label: "Moje záznamy",
        icon: FileText,
      },
    ],

    ADMIN: [
      {
        id: "pouzivatelia",
        label: "Správa používateľov",
        icon: ShieldCheck,
      },
      {
        id: "audit",
        label: "Bezpečnostný audit",
        icon: History,
      },
    ],
  };

  return navigation[role] ?? [];
}
