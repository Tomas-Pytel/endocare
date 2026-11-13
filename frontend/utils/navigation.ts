import { RoleCode } from "@/types/auth";
import { AppSection } from "@/types/navigation";

export function getSectionTitle(section: AppSection, role: RoleCode): string {
  switch (section) {
    case "cakaren":
      return role === "DOCTOR" ? "Moja čakáreň" : "Čakáreň";

    case "pacienti":
      return "Evidencia a správa pacientov";

    case "kalendar":
      return "Kalendár a objednávanie termínov";

    case "vitaly":
      return "Zápis vitálnych funkcií";

    case "ziadanky":
      return "Laboratórne žiadanky a odbery";

    case "vysledky":
      return "Zadávanie laboratórnych výsledkov";

    case "pacient-karta":
      return "Karta pacienta";

    case "vysetrenie":
      return "Aktívne endokrinologické vyšetrenie";

    case "dokumenty":
      return "Lekárske nálezy a dodatky";

    case "pouzivatelia":
      return "Správa používateľov a rolí";

    case "audit":
      return "Bezpečnostný audit log (Audit Trail)";

    default:
      return "EndoCare";
  }
}
