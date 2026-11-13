import type { Patient } from "@/types/patient";
import type { ClinicalDocument } from "@/types/clinical-document";
import type { Drug, ICD10 } from "@/types/reference-data";
import {
  formatAddress,
  formatDate,
  getDocumentTitle,
  getInsurerName,
  getLocalDateKey,
  getSexLabel,
} from "./formatters";

function cleanText(str?: string | null): string {
  if (!str) return "";
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export async function downloadDocumentPdf(params: {
  patient: Patient;
  document: ClinicalDocument;
  authorName: string | null;
  icd10List: ICD10[];
  drugs: Drug[];
}): Promise<void> {
  const { patient, document, authorName, icd10List, drugs } = params;

  if (document.status !== "final") {
    throw new Error("PDF je možné vytvoriť len z uzavretého záznamu.");
  }

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const lineHeight = 4.5;
  let y = margin;

  const drawPageHeader = () => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      cleanText(
        `EndoCare - Lekarska sprava | Pacient: ${patient.family_name} ${patient.given_name}`,
      ),
      margin,
      y,
    );
    pdf.text(
      cleanText(`Strana ${pdf.getNumberOfPages()}`),
      pageWidth - margin,
      y,
      { align: "right" },
    );
    y += 4;
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 6;
  };

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin - 15) {
      pdf.addPage();
      y = margin;
      drawPageHeader();
    }
  };

  const drawParagraph = (text: string, indent = 3) => {
    const lines = pdf.splitTextToSize(
      cleanText(text),
      contentWidth - indent * 2,
    ) as string[];
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(30, 41, 59);

    lines.forEach((line) => {
      checkPageBreak(lineHeight);
      pdf.text(line, margin + indent, y);
      y += lineHeight;
    });
    y += 1;
  };

  const drawSectionTitle = (title: string) => {
    checkPageBreak(10);
    pdf.setFillColor(204, 251, 241);
    pdf.rect(margin, y, contentWidth, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 118, 110);
    pdf.text(cleanText(title), margin + 3, y + 4.2);
    y += 9;
  };

  const drawTextSection = (title: string, value: string | null) => {
    drawSectionTitle(title);
    drawParagraph(value?.trim() ? value : "-");
  };

  pdf.setFillColor(15, 118, 110);
  pdf.rect(margin, y, 4, 16, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(15, 118, 110);
  pdf.text(
    cleanText("EndoCare - Endokrinologicka ambulancia"),
    margin + 7,
    y + 5,
  );
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text(cleanText(`Lekar: ${authorName ?? "-"}`), margin + 7, y + 11);
  y += 21;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(30, 41, 59);
  pdf.text(cleanText(getDocumentTitle(document)), margin, y + 5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text(
    cleanText(
      `Datum: ${formatDate(document.signed_at ?? document.created_at)}`,
    ),
    pageWidth - margin,
    y + 5,
    { align: "right" },
  );
  y += 12;

  drawSectionTitle("Identifikacia pacienta");
  drawParagraph(`Meno a priezvisko: ${patient.family_name} ${patient.given_name}`);
  drawParagraph(`Rodne cislo: ${patient.birth_number ?? "-"}`);
  drawParagraph(`Datum narodenia: ${formatDate(patient.birth_date)}`);
  drawParagraph(`Pohlavie: ${getSexLabel(patient.sex)}`);
  drawParagraph(`Zdravotna poistovna: ${getInsurerName(patient.insurer_code)}`);
  drawParagraph(`Adresa: ${formatAddress(patient.address) || "-"}`);
  drawParagraph(`Kontakt: ${patient.phone ?? "-"} | ${patient.email ?? "-"}`);

  drawTextSection("Anamneza", document.content.anamnesis);
  drawTextSection("Objektivny nalez", document.content.objective);
  drawTextSection("Zhodnotenie", document.content.evaluation);
  drawTextSection("Odporucania", document.content.recommendations);

  if (document.content.usg !== null) {
    const usg = document.content.usg;
    drawSectionTitle("USG stitnej zlazy");
    drawParagraph(
      `Pravy lalok: ${usg.right_lobe_vol_ml ?? "-"}${usg.right_lobe_vol_ml !== null ? " mL" : ""}`,
    );
    drawParagraph(
      `Lavy lalok: ${usg.left_lobe_vol_ml ?? "-"}${usg.left_lobe_vol_ml !== null ? " mL" : ""}`,
    );
    drawParagraph(`EU-TIRADS: ${usg.tirads ?? "-"}`);
    drawParagraph(`Nalez: ${usg.findings ?? "-"}`);
  }

  drawSectionTitle("Diagnozy (MKCH-10)");
  if (document.icd10_ids.length === 0) {
    drawParagraph("-");
  } else {
    document.icd10_ids.forEach((id) => {
      const diagnosis = icd10List.find((item) => item.id === id);
      drawParagraph(
        diagnosis
          ? `${diagnosis.code} – ${diagnosis.display_sk}`
          : `Neznamy kod (${id})`,
      );
    });
  }

  drawSectionTitle("Predpisane lieky");
  if (document.prescriptions.length === 0) {
    drawParagraph("-");
  } else {
    document.prescriptions.forEach((prescription) => {
      const drug = drugs.find((item) => item.id === prescription.drug_id);
      const chronicLabel = prescription.is_chronic
        ? " (chronicka liecba)"
        : "";
      const repeatLabel =
        prescription.previous_request_id !== null
          ? " · opakovany predpis"
          : "";
      drawParagraph(
        `${drug?.name ?? `Neznamy liek (${prescription.drug_id})`} – ${prescription.dosage_text}, ${prescription.packs} bal.${chronicLabel}${repeatLabel}`,
      );
    });
  }

  checkPageBreak(30);
  y += 4;
  const signatureX = pageWidth - margin - 75;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(30, 41, 59);
  pdf.text(
    cleanText(`Dna ${formatDate(getLocalDateKey())}`),
    signatureX + 37.5,
    y,
    { align: "center" },
  );
  y += 5;
  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.3);
  pdf.line(signatureX, y, pageWidth - margin, y);
  y += 5;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.text(cleanText(authorName ?? "-"), signatureX + 37.5, y, {
    align: "center",
  });
  y += 4;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text("peciatka a podpis lekara", signatureX + 37.5, y, {
    align: "center",
  });

  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      cleanText(`Strana ${i} z ${totalPages}`),
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" },
    );
  }

  const documentDate = document.signed_at ?? document.created_at;
  const safePatientName = cleanText(
    `${patient.family_name}_${patient.given_name}`,
  ).replace(/\s+/g, "_");
  const filename = `Lekarska_sprava_${safePatientName}_${getLocalDateKey(new Date(documentDate))}.pdf`;
  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = filename;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
