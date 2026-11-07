import { RoleCode } from "@/types/auth";
import { InsurerCode, PatientAddress, Patient } from "@/types/patient";
import { EncounterStatus } from "@/types/encounter";
import { AppointmentStatus } from "@/types/appointment";
import { ObservationInterpretation } from "@/types/observation";
import { ClinicalDocument, PatientMedicationRequest } from "@/types/clinical-document";

export function getAppointmentStatusLabel(
  status: AppointmentStatus,
): string {
  switch (status) {
    case "booked":
      return "Objednané";
    case "arrived":
      return "Prišiel";
    case "fulfilled":
      return "Vybavené";
    case "cancelled":
      return "Zrušené";
    case "noshow":
      return "Nepríchod";
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toDayRange(date: string): { from: string; to: string } {
  const from = new Date(`${date}T00:00:00`);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function formatAddress(address: PatientAddress | null): string {
  if (!address) return "";
  return [
    address.street,
    [address.postal_code, address.city]
      .filter((part) => part !== null && part !== "")
      .join(" "),
  ]
    .filter((part) => part !== null && part !== "")
    .join(", ");
}

export function getDocumentTitle(
  document: Pick<ClinicalDocument, "previous_id">,
): string {
  return document.previous_id
    ? "Dodatok k nálezu"
    : "Endokrinologický kontrolný nález";
}

export function formatReferenceRange(
  range: { low: number | null; high: number | null } | undefined,
  separator = " – ",
): string | null {
  if (!range || (range.low === null && range.high === null)) return null;
  if (range.low === null) return `< ${range.high}`;
  if (range.high === null) return `> ${range.low}`;
  return `${range.low}${separator}${range.high}`;
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "-";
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

export function matchesPatientSearch(patient: Patient, query: string): boolean {
  const normalizedQuery = query.toLowerCase();
  const fullName = `${patient.family_name} ${patient.given_name}`.toLowerCase();
  const cleanedRc = (patient.birth_number ?? "").replace(/[/ ]/g, "");
  const cleanedQuery = normalizedQuery.replace(/[/ ]/g, "");
  const matchesName =
    fullName.includes(normalizedQuery) ||
    patient.given_name.toLowerCase().includes(normalizedQuery);
  const matchesRc =
    cleanedQuery.length > 0 && cleanedRc.includes(cleanedQuery);
  const matchesPhone = patient.phone?.includes(normalizedQuery) ?? false;
  const matchesBirthDate = formatDate(patient.birth_date)
    .toLowerCase()
    .includes(normalizedQuery);

  return matchesName || matchesRc || matchesPhone || matchesBirthDate;
}

export function formatTime(dateString?: string | null): string {
  if (!dateString) return "-";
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
  if (!dateString) return "-";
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

export function getMedicationStatusBadge(
  status: PatientMedicationRequest["status"],
): {
  label: string;
  className: string;
} {
  switch (status) {
    case "active":
      return {
        label: "Aktívny",
        className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      };
    case "stopped":
      return {
        label: "Vysadený",
        className: "bg-rose-50 text-rose-700 border border-rose-200",
      };
    case "completed":
      return {
        label: "Ukončený",
        className: "bg-slate-100 text-slate-600 border border-slate-200",
      };
    case "entered_in_error":
      return {
        label: "Neplatný záznam",
        className: "bg-rose-50 text-rose-700 border border-rose-200",
      };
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

export function getInsurerName(code?: InsurerCode | string | null): string {
  switch (code) {
    case "24":
      return "Dôvera (24)";
    case "25":
      return "VšZP (25)";
    case "27":
      return "Union (27)";
    default:
      return code ? `Poisťovňa ${code}` : "Samoplatca";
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

export function maskRc(rc?: string | null): string {
  if (!rc) return "-";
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

export function getInterpretationBadge(
  interp?: ObservationInterpretation | null,
): {
  label: string;
  className: string;
  icon: string;
  isAbnormal: boolean;
} {
  switch (interp) {
    case "H":
      return {
        label: "↑H Zvýšené",
        className:
          "text-[#EA580C] font-semibold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200",
        icon: "↑",
        isAbnormal: true,
      };
    case "L":
      return {
        label: "↓L Znížené",
        className:
          "text-[#EA580C] font-semibold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200",
        icon: "↓",
        isAbnormal: true,
      };
    case "N":
      return {
        label: "V norme",
        className: "text-slate-600",
        icon: "",
        isAbnormal: false,
      };
    default:
      return {
        label: "-",
        className: "text-slate-400",
        icon: "",
        isAbnormal: false,
      };
  }
}
