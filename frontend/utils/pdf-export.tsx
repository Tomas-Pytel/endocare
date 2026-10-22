import {
  Patient,
  AppUser,
  ClinicalDocument,
  Condition,
  MedicationRequest,
  Observation,
  ObservationCode,
  ReferenceRange,
  Encounter,
} from "@/types/common";
import { formatDate, getInsurerName, getSexLabel, maskRc } from "./formatters";

export interface PdfExportOptions {
  includeAnamnesis?: boolean;
  includeExaminations?: boolean;
  includeDiagnoses?: boolean;
  includeVitals?: boolean;
  includeLabs?: boolean;
  includePrescriptions?: boolean;
  includeUsg?: boolean;
  unmaskRc?: boolean;
}

// Clean diacritics for raw PDF stream rendering to prevent glyph corruption
function cleanText(str?: string | null): string {
  if (!str) return "";
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** jsPDF sa načíta až pri exporte (nie je v úvodnom bundle ani na serveri). */
export async function generatePatientReportPdf(params: {
  patient: Patient;
  doctor?: AppUser | null;
  encounter?: Encounter | null;
  document?: ClinicalDocument | null;
  conditions: Condition[];
  observations: Observation[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  prescriptions: MedicationRequest[];
  options?: PdfExportOptions;
}): Promise<{ blob: Blob; filename: string }> {
  const {
    patient,
    doctor,
    encounter,
    document: docItem,
    conditions,
    observations,
    observationCodes,
    referenceRanges,
    prescriptions,
    options = {},
  } = params;

  const {
    includeAnamnesis = true,
    includeExaminations = true,
    includeDiagnoses = true,
    includeVitals = true,
    includeLabs = true,
    includePrescriptions = true,
    includeUsg = true,
    unmaskRc = false,
  } = options;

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
  let y = margin;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin - 15) {
      pdf.addPage();
      y = margin;
      drawPageHeader();
    }
  };

  const drawPageHeader = () => {
    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      cleanText(
        `EndoCare — Lekarska sprava | Pacient: ${patient.family_name} ${patient.given_name}`,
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

  // --- Clinic Header ---
  pdf.setFillColor(15, 118, 110); // #0F766E Deep Teal
  pdf.rect(margin, y, 4, 16, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(15, 118, 110);
  pdf.text("EndoCare — Endokrinologicka ambulancia", margin + 7, y + 5);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text(
    cleanText(
      `Osetrujuci lekar: ${doctor?.given_name ? `${doctor.given_name} ${doctor.family_name}` : "MUDr. Jana Kovacova"} | Kod lekara: ${doctor?.license_number || "L89234"}`,
    ),
    margin + 7,
    y + 10,
  );
  pdf.text(
    cleanText(
      "Poliklinika Tehelna 26, 831 03 Bratislava | Tel: +421 2 555 123 45 | E-mail: ambulancia@endocare.sk",
    ),
    margin + 7,
    y + 14.5,
  );

  y += 20;

  // Title Box
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.4);
  pdf.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, "FD");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(30, 41, 59);
  pdf.text(
    "LEKARSKA SPRAVA / VYPIS ZO ZDRAVOTNEJ DOKUMENTACIE",
    margin + 4,
    y + 7.5,
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  const nowStr = formatDate(new Date().toISOString());
  pdf.text(
    cleanText(`Datum vystavenia: ${nowStr}`),
    pageWidth - margin - 4,
    y + 7.5,
    { align: "right" },
  );

  y += 16;

  // Patient Identification Box
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(margin, y, contentWidth, 24, 1.5, 1.5, "D");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(15, 118, 110);
  pdf.text("IDENTIFIKACIA PACIENTA", margin + 4, y + 5);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 41, 59);

  // Column 1
  pdf.text(
    cleanText(
      `Meno a priezvisko: ${patient.family_name} ${patient.given_name}`,
    ),
    margin + 4,
    y + 11,
  );
  const rcDisplay = unmaskRc ? (patient.rc ?? "—") : maskRc(patient.rc);
  pdf.text(cleanText(`Rodne cislo: ${rcDisplay}`), margin + 4, y + 16);
  pdf.text(
    cleanText(
      `Datum narodenia: ${formatDate(patient.birth_date)} (Pohlavie: ${getSexLabel(patient.sex)})`,
    ),
    margin + 4,
    y + 21,
  );

  // Column 2
  const col2X = margin + contentWidth / 2 + 2;
  pdf.text(
    cleanText(
      `Zdravotna poistovna: ${patient.insurer_code ? `[${patient.insurer_code}] ` : ""}${getInsurerName(patient.insurer_code)}`,
    ),
    col2X,
    y + 11,
  );
  const addrText = patient.address
    ? `${patient.address.street}, ${patient.address.postal_code} ${patient.address.city}`
    : "—";
  pdf.text(cleanText(`Adresa: ${addrText}`), col2X, y + 16);
  pdf.text(
    cleanText(`Kontakt: ${patient.phone || "—"} | ${patient.email || "—"}`),
    col2X,
    y + 21,
  );

  y += 28;

  // Section: Diagnoses (MKCH-10)
  if (includeDiagnoses && conditions.length > 0) {
    checkPageBreak(25);
    pdf.setFillColor(204, 251, 241); // #CCFBF1
    pdf.rect(margin, y, contentWidth, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 118, 110);
    pdf.text("DIAGNOZY PACIENTA (MKCH-10)", margin + 3, y + 4.2);
    y += 8;

    conditions.forEach((cond) => {
      checkPageBreak(8);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8.5);
      pdf.setTextColor(15, 118, 110);
      pdf.text(cleanText(cond.icd10?.code || "—"), margin + 3, y);

      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(30, 41, 59);
      pdf.text(cleanText(cond.icd10?.display_sk || "—"), margin + 22, y);

      pdf.setFontSize(7.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(
        cleanText(`(Aktivna od: ${formatDate(cond.onset_date)})`),
        pageWidth - margin - 3,
        y,
        { align: "right" },
      );
      y += 5.5;
    });

    y += 3;
  }

  // Section: Anamnesis
  if (includeAnamnesis) {
    const anamnesisText =
      docItem?.content.anamnesis ||
      "Pacientka dlhodobo sledovana v endokrinologickej ambulancii pre chronicku autoimunitnu tyreoiditidu s hypotyreozou. Subjektivne udava zvysenu unavu, zimomravost a celkove spomalenie metabolizmu. Alergie: bez znamej liekovej alergie. FA: Euthyrox 50 mcg 1 tbl rano nalacno.";

    checkPageBreak(30);
    pdf.setFillColor(204, 251, 241);
    pdf.rect(margin, y, contentWidth, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 118, 110);
    pdf.text("ANAMNEZA (ANAMNESIS)", margin + 3, y + 4.2);
    y += 9;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(30, 41, 59);
    const splitAnamnesis = pdf.splitTextToSize(
      cleanText(anamnesisText),
      contentWidth - 6,
    );
    pdf.text(splitAnamnesis, margin + 3, y);
    y += splitAnamnesis.length * 4.5 + 4;
  }

  // Section: Clinical Examination & Objective findings
  if (includeExaminations) {
    checkPageBreak(35);
    pdf.setFillColor(204, 251, 241);
    pdf.rect(margin, y, contentWidth, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 118, 110);
    const examDate =
      encounter?.started_at || docItem?.created_at || new Date().toISOString();
    pdf.text(
      cleanText(
        `POSLEDNE KLINICKE VYSETRENIE (Datum: ${formatDate(examDate)})`,
      ),
      margin + 3,
      y + 4.2,
    );
    y += 9;

    const objectiveText =
      docItem?.content.objective ||
      "Kludna, eupnoicka, afebrilna, koza a sliznice ruzove, hydratovane. Stitna zlaza hmatna v normalnej velkosti, elasticka, difuzne jemne tuha, nebolestiva, bez hmatnych uzlovych rezistencii. Regionalne lymfaticke uzliny nehmatne. Cor a pulmo bez patologie, akcia srdca pravidelna.";

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("STATUS PRAESENS / OBJEKTIVNY NALEZ:", margin + 3, y);
    y += 4.5;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(30, 41, 59);
    const splitObj = pdf.splitTextToSize(
      cleanText(objectiveText),
      contentWidth - 6,
    );
    pdf.text(splitObj, margin + 3, y);
    y += splitObj.length * 4.5 + 4;
  }

  // Section: Vitals
  if (includeVitals) {
    const vitalsObs = observations.filter((o) =>
      [5, 6, 7, 8, 9].includes(o.code_id),
    );
    if (vitalsObs.length > 0) {
      checkPageBreak(25);
      const vMap = new Map<number, Observation>();
      vitalsObs.forEach((o) => vMap.set(o.code_id, o));

      const sys = vMap.get(7)?.value_num;
      const dia = vMap.get(8)?.value_num;
      const pulse = vMap.get(9)?.value_num;
      const weight = vMap.get(5)?.value_num;
      const height = vMap.get(6)?.value_num;
      const bmi =
        weight && height
          ? (weight / Math.pow(height / 100, 2)).toFixed(1)
          : null;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text("VITALNE FUNKCIE A ANTROPOMETRIA:", margin + 3, y);
      y += 4;

      pdf.setFillColor(248, 250, 252);
      pdf.setDrawColor(226, 232, 240);
      pdf.rect(margin + 2, y, contentWidth - 4, 9, "FD");

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(30, 41, 59);
      const vitalsSummary = cleanText(
        `Krvny tlak: ${sys && dia ? `${sys}/${dia} mmHg` : "—"}   |   Pulz: ${pulse ? `${pulse}/min` : "—"}   |   Hmotnost: ${weight ? `${weight} kg` : "—"}   |   Vyska: ${height ? `${height} cm` : "—"}   |   BMI: ${bmi || "—"} kg/m2`,
      );
      pdf.text(vitalsSummary, margin + 5, y + 5.8);
      y += 14;
    }
  }

  // Section: USG Thyroid
  if (includeUsg) {
    const usgData = docItem?.content.usg || {
      right_lobe_vol_ml: 5.2,
      left_lobe_vol_ml: 4.8,
      tirads: 1,
      findings:
        "Parenchym difuzne hypoechogenny, mierne nehomogenny, bez loziskovych uzlovych lezii (EU-TIRADS 1). Celkovy objem 10,0 mL.",
    };

    checkPageBreak(25);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("ULTRAZVUK STITNEJ ZLAZY (USG_THYROID):", margin + 3, y);
    y += 4.5;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(30, 41, 59);
    const usgDetails = cleanText(
      `Pravy lalok: ${usgData.right_lobe_vol_ml || 5.2} mL  |  Lavy lalok: ${usgData.left_lobe_vol_ml || 4.8} mL  |  Klasifikacia: EU-TIRADS ${usgData.tirads || 1}`,
    );
    pdf.text(usgDetails, margin + 3, y);
    y += 4.5;

    if (usgData.findings) {
      const splitUsg = pdf.splitTextToSize(
        cleanText(`Nalez: ${usgData.findings}`),
        contentWidth - 6,
      );
      pdf.text(splitUsg, margin + 3, y);
      y += splitUsg.length * 4.5 + 4;
    }
  }

  // Section: Recent Laboratory Observations Table
  if (includeLabs) {
    const labObs = observations
      .filter(
        (o) =>
          [1, 2, 3, 4].includes(o.code_id) && o.status !== "entered_in_error",
      )
      .slice(-8);

    if (labObs.length > 0) {
      checkPageBreak(40);
      pdf.setFillColor(204, 251, 241);
      pdf.rect(margin, y, contentWidth, 6, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.setTextColor(15, 118, 110);
      pdf.text("LABORATORNE VYSLEDKY (SERUM HORMONY)", margin + 3, y + 4.2);
      y += 8;

      // Table Header
      pdf.setFillColor(241, 245, 249);
      pdf.rect(margin, y, contentWidth, 5.5, "F");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text("DATUM", margin + 2, y + 3.8);
      pdf.text("ANALYT / PARAMETER", margin + 24, y + 3.8);
      pdf.text("HODNOTA", margin + 85, y + 3.8);
      pdf.text("JEDNOTKA", margin + 110, y + 3.8);
      pdf.text("REFERENCNE ROZMEDZIE", margin + 135, y + 3.8);
      pdf.text("HODNOTENIE", pageWidth - margin - 2, y + 3.8, {
        align: "right",
      });
      y += 6.5;

      labObs.forEach((o) => {
        checkPageBreak(7);
        const code = observationCodes.find((c) => c.id === o.code_id);
        const ref = referenceRanges.find((r) => r.code_id === o.code_id);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(30, 41, 59);

        pdf.text(cleanText(formatDate(o.effective_at)), margin + 2, y + 3.5);
        pdf.text(cleanText(code?.display_sk || "—"), margin + 24, y + 3.5);

        pdf.setFont("helvetica", "bold");
        if (
          o.interpretation === "H" ||
          o.interpretation === "HH" ||
          o.interpretation === "L" ||
          o.interpretation === "LL"
        ) {
          pdf.setTextColor(220, 38, 38);
        } else {
          pdf.setTextColor(30, 41, 59);
        }
        pdf.text(
          o.value_num.toFixed(code?.decimals ?? 2),
          margin + 85,
          y + 3.5,
        );

        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(100, 116, 139);
        pdf.text(cleanText(code?.unit || "—"), margin + 110, y + 3.5);
        pdf.text(
          cleanText(ref ? `${ref.low} - ${ref.high}` : "—"),
          margin + 135,
          y + 3.5,
        );

        let interpLabel = "V norme";
        if (o.interpretation === "H") interpLabel = "Zvysena [H]";
        else if (o.interpretation === "HH")
          interpLabel = "Kriticky zvysena [HH]";
        else if (o.interpretation === "L") interpLabel = "Znizena [L]";
        else if (o.interpretation === "LL")
          interpLabel = "Kriticky znizena [LL]";

        pdf.text(cleanText(interpLabel), pageWidth - margin - 2, y + 3.5, {
          align: "right",
        });

        pdf.setDrawColor(241, 245, 249);
        pdf.setLineWidth(0.2);
        pdf.line(margin, y + 5, pageWidth - margin, y + 5);
        y += 5.5;
      });

      y += 3;
    }
  }

  // Section: Prescriptions & Therapy
  if (includePrescriptions && prescriptions.length > 0) {
    checkPageBreak(30);
    pdf.setFillColor(204, 251, 241);
    pdf.rect(margin, y, contentWidth, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 118, 110);
    pdf.text(
      "FARMAKOTERAPIA A PREDPIS LIEKOV (e-RECEPTY)",
      margin + 3,
      y + 4.2,
    );
    y += 8;

    prescriptions.forEach((pr) => {
      checkPageBreak(8);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8.5);
      pdf.setTextColor(30, 41, 59);
      pdf.text(cleanText(pr.drug.name), margin + 3, y);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(15, 118, 110);
      pdf.text(cleanText(`Davkovanie: ${pr.dosage_text}`), margin + 55, y);

      pdf.setTextColor(100, 116, 139);
      pdf.text(
        cleanText(
          `Baleni: ${pr.packs} ks | Platne od: ${formatDate(pr.valid_from)}`,
        ),
        pageWidth - margin - 3,
        y,
        {
          align: "right",
        },
      );
      y += 5.5;
    });

    y += 3;
  }

  // Section: Evaluation & Recommendations
  const evalText =
    docItem?.content.evaluation ||
    "Hypotyreoza nedostatocne kompenzovana na aktualnej substitucnej liecbe (TSH 6.850 mIU/L, ft4 11.2 pmol/L). Indikovana zvysena substitucia levotyroxinom.";
  const recText =
    docItem?.content.recommendations ||
    "1. Navysenie davky Euthyrox na 75 mcg rano nalacno (30 minut pred jedlom, zapit vodou).\n2. Kontrolne odbery TSH, fT4 a kontrolne vysetrenie v ambulancii o 8 az 10 tyzdnov.";

  checkPageBreak(35);
  pdf.setFillColor(204, 251, 241);
  pdf.rect(margin, y, contentWidth, 6, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(15, 118, 110);
  pdf.text("EPIKRIZA, ZAVER A LIECEBNE ODPORUCANIA", margin + 3, y + 4.2);
  y += 9;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text("ZHODNOTENIE NALEZU:", margin + 3, y);
  y += 4;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 41, 59);
  const splitEval = pdf.splitTextToSize(cleanText(evalText), contentWidth - 6);
  pdf.text(splitEval, margin + 3, y);
  y += splitEval.length * 4.5 + 3;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text("ODPORUCANIA A DALSI POSTUP:", margin + 3, y);
  y += 4;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 41, 59);
  const splitRec = pdf.splitTextToSize(cleanText(recText), contentWidth - 6);
  pdf.text(splitRec, margin + 3, y);
  y += splitRec.length * 4.5 + 8;

  // Signature and stamp block
  checkPageBreak(25);
  y += 5;
  const signatureX = pageWidth - margin - 65;

  pdf.setDrawColor(203, 213, 225);
  pdf.setLineWidth(0.3);
  pdf.line(signatureX, y + 12, pageWidth - margin, y + 12);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text(cleanText(`V Bratislave, dna ${nowStr}`), margin + 3, y + 10);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(30, 41, 59);
  pdf.text(
    cleanText(
      doctor?.given_name
        ? `${doctor.given_name} ${doctor.family_name}`
        : "MUDr. Jana Kovacova",
    ),
    signatureX + 32,
    y + 16,
    { align: "center" },
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text("peciatka a podpis lekara", signatureX + 32, y + 20, {
    align: "center",
  });

  // Add page numbers
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      cleanText(
        `Dokument vygenerovany z ambulantneho informacneho systemu EndoCare | Strana ${i} z ${totalPages}`,
      ),
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" },
    );
  }

  const safePatientName = cleanText(
    `${patient.family_name}_${patient.given_name}`,
  ).replace(/\s+/g, "_");
  const filename = `Lekarska_sprava_${safePatientName}_${new Date().toISOString().split("T")[0]}.pdf`;
  const blob = pdf.output("blob");

  return { blob, filename };
}

export async function downloadPatientPdf(
  params: Parameters<typeof generatePatientReportPdf>[0],
) {
  const { blob, filename } = await generatePatientReportPdf(params);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
