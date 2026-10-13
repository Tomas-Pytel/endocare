import { RoleCode } from "@/types/auth";
import { EncounterStatus, InsurerCode } from "@/types/common";

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "—";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  } catch {
    return dateString;
  }
}

export function formatTime(dateString?: string | null): string {
  if (!dateString) return "—";
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return "—";
  return `${formatDate(dateString)} ${formatTime(dateString)}`;
}

export function getEncounterStatusBadge(status: EncounterStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "arrived":
      return {
        label: "Prítomný",
        className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      };
    case "in_progress":
      return {
        label: "Vo vyšetrení",
        className: "bg-blue-50 text-blue-700 border border-blue-200",
      };
    case "finished":
      return {
        label: "Dokončené",
        className: "bg-slate-100 text-slate-600 border border-slate-200",
      };
    case "cancelled":
      return {
        label: "Zrušené",
        className: "bg-rose-50 text-rose-700 border border-rose-200",
      };
    default:
      return { label: status, className: "bg-slate-100 text-slate-700" };
  }
}

export function getRoleLabel(role: RoleCode): string {
  switch (role) {
    case "DOCTOR":
      return "Lekár";
    case "NURSE":
      return "Sestra";
    case "RECEPTION":
      return "Recepčná";
    case "ADMIN":
      return "Administrátor";
  }
}

export function getInsurerName(code?: InsurerCode | string): string {
  switch (code) {
    case "24":
      return "Dôvera (24)";
    case "25":
      return "VšZP (25)";
    case "27":
      return "Union (27)";
    default:
      return code ? `Poisťovňa ${code}` : "Nezadaná";
  }
}

export function getSexLabel(sex: string): string {
  switch (sex) {
    case "female":
      return "Žena";
    case "male":
      return "Muž";
    case "other":
      return "Iné";
    default:
      return "Nezistené";
  }
}

export function maskRc(rc: string): string {
  if (!rc) return "—";
  const parts = rc.split("/");
  if (parts.length === 2) {
    return `${parts[0]}/••••`;
  }
  return rc.length > 6 ? `${rc.substring(0, 6)}/••••` : rc;
}

export function capitalizeFirstLetter(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function removeUnderscore(text: string): string {
  if (!text) return text;
  const withSpaces = text.replaceAll("_", " ");
  return withSpaces;
}
