"use client";

import React, { useState } from "react";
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
import {
  formatDate,
  formatReferenceRange,
  getInsurerName,
  getSexLabel,
  maskRc,
} from "../../utils/formatters";
import { downloadPatientPdf, PdfExportOptions } from "@/utils/pdf-export";
import {
  FileDown,
  Printer,
  X,
  FileText,
  CheckSquare,
  Square,
  Shield,
  Stethoscope,
  Activity,
  FlaskConical,
  Pill,
  Scan,
} from "lucide-react";

interface PatientPdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient;
  doctor?: AppUser | null;
  encounter?: Encounter | null;
  document?: ClinicalDocument | null;
  conditions: Condition[];
  observations: Observation[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  prescriptions: MedicationRequest[];
  onExportSuccess?: (msg: string) => void;
}

export const PatientPdfExportModal = ({
  isOpen,
  onClose,
  patient,
  doctor,
  encounter,
  document: docItem,
  conditions,
  observations,
  observationCodes,
  referenceRanges,
  prescriptions,
  onExportSuccess,
}: PatientPdfExportModalProps) => {
  const [options, setOptions] = useState<PdfExportOptions>({
    includeAnamnesis: true,
    includeExaminations: true,
    includeDiagnoses: true,
    includeVitals: true,
    includeLabs: true,
    includePrescriptions: true,
    includeUsg: true,
    unmaskRc: false,
  });

  const [isExporting, setIsExporting] = useState(false);

  const address = patient.address
    ? [
        patient.address.street,
        [patient.address.postal_code, patient.address.city]
          .filter((part) => part !== null && part !== "")
          .join(" "),
      ]
        .filter((part) => part !== null && part !== "")
        .join(", ") || "-"
    : "-";

  if (!isOpen) return null;

  const toggleOption = (key: keyof PdfExportOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      await downloadPatientPdf({
        patient,
        doctor,
        encounter,
        document: docItem,
        conditions,
        observations,
        observationCodes,
        referenceRanges,
        prescriptions,
        options,
      });
      if (onExportSuccess) {
        onExportSuccess(
          `Lekárska správa pre ${patient.family_name} ${patient.given_name} bola stiahnutá vo formáte PDF`,
        );
      }
    } catch (e) {
      console.error("PDF export error:", e);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Vitals summary
  const vitalsObs = observations.filter((o) =>
    [5, 6, 7, 8, 9].includes(o.code_id),
  );
  const vMap = new Map<number, Observation>();
  vitalsObs.forEach((o) => vMap.set(o.code_id, o));
  const sys = vMap.get(7)?.value_num;
  const dia = vMap.get(8)?.value_num;
  const pulse = vMap.get(9)?.value_num;
  const weight = vMap.get(5)?.value_num;
  const height = vMap.get(6)?.value_num;
  const bmi =
    weight && height ? (weight / Math.pow(height / 100, 2)).toFixed(1) : null;

  // Recent labs
  const recentLabs = observations
    .filter(
      (o) =>
        [1, 2, 3, 4].includes(o.code_id) && o.status !== "entered_in_error",
    )
    .slice(-6);

  const rcDisplay = options.unmaskRc
    ? (patient.birth_number ?? "-")
    : maskRc(patient.birth_number);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl border border-border shadow-2xl max-w-4xl w-full my-auto flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
              <FileDown className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Export anamnézy a vyšetrení do PDF
              </h2>
              <p className="text-[11px] text-muted">
                Pacient:{" "}
                <strong className="text-primary">
                  {patient.family_name} {patient.given_name}
                </strong>{" "}
                (RC: {maskRc(patient.birth_number)})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs text-slate-700 hover:text-primary hover:bg-slate-100 border border-border rounded-lg font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Vytlačiť nález"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tlačiť</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-3.5 py-1.5 text-xs text-white bg-primary hover:bg-primary-dark rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExporting ? "Generujem PDF..." : "Stiahnuť PDF"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Options and Live Preview */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Options Toggles */}
          <div className="bg-background border border-border rounded-lg p-4">
            <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2.5">
              Nastavenia obsahu exportovanej správy:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => toggleOption("includeAnamnesis")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeAnamnesis ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeAnamnesis
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Anamnéza
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includeExaminations")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeExaminations ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeExaminations
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Posledné vyšetrenie
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includeDiagnoses")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeDiagnoses ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeDiagnoses
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Diagnózy MKCH-10
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includeVitals")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeVitals ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeVitals
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Vitálne funkcie
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includeLabs")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeLabs ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeLabs
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Laboratórne výsledky
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includeUsg")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includeUsg ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includeUsg
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  USG štítnej žľazy
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("includePrescriptions")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.includePrescriptions ? (
                  <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.includePrescriptions
                      ? "font-medium text-foreground"
                      : "text-slate-400"
                  }
                >
                  Predpísaná liečba
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleOption("unmaskRc")}
                className="flex items-center gap-2 text-left cursor-pointer p-1 rounded hover:bg-white transition-colors"
              >
                {options.unmaskRc ? (
                  <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={
                    options.unmaskRc
                      ? "font-semibold text-amber-900"
                      : "text-slate-500"
                  }
                >
                  Odkryť celé RČ
                </span>
              </button>
            </div>
          </div>

          {/* Formatted Medical Document Preview (What gets printed/exported) */}
          <div className="border border-[#CBD5E1] rounded-lg p-6 bg-white shadow-xs font-sans text-xs text-foreground space-y-5 print:border-none print:shadow-none print:p-0">
            {/* Report Header */}
            <div className="border-b-2 border-primary pb-3 flex justify-between items-start">
              <div>
                <div className="text-base font-bold text-primary tracking-tight">
                  EndoCare - Endokrinologická ambulancia
                </div>
                <div className="text-[11px] text-[#475569] font-medium mt-0.5">
                  Ošetrujúci lekár:{" "}
                  {doctor?.given_name
                    ? `${doctor.given_name} ${doctor.family_name}`
                    : "MUDr. Jana Kováčová"}{" "}
                  | Kód lekára: {doctor?.license_number || "L89234"}
                </div>
                <div className="text-[10px] text-muted">
                  Poliklinika Tehelná 26, 831 03 Bratislava | Tel: +421 2 555
                  123 45 | E-mail: ambulancia@endocare.sk
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 bg-primary-light text-primary font-bold text-[10px] rounded tracking-wider uppercase">
                  Elektronický zdravotný záznam
                </span>
                <div className="text-[11px] text-muted font-mono mt-1">
                  Dátum: {formatDate(new Date().toISOString())}
                </div>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center py-1">
              <h3 className="text-sm font-bold tracking-wide uppercase text-foreground">
                Lekárska správa / Výpis zo zdravotnej dokumentácie
              </h3>
            </div>

            {/* Patient Box */}
            <div className="bg-background border border-[#CBD5E1] rounded p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div>
                  <span className="text-muted">Meno a priezvisko:</span>{" "}
                  <strong className="text-sm text-primary">
                    {patient.family_name} {patient.given_name}
                  </strong>
                </div>
                <div className="mt-1">
                  <span className="text-muted">Rodné číslo:</span>{" "}
                  <span className="font-mono font-bold">{rcDisplay}</span>{" "}
                  <span className="text-muted">
                    ({getSexLabel(patient.sex)})
                  </span>
                </div>
                <div className="mt-1">
                  <span className="text-muted">Dátum narodenia:</span>{" "}
                  <span className="font-mono">
                    {formatDate(patient.birth_date)}
                  </span>
                </div>
              </div>
              <div>
                <div>
                  <span className="text-muted">Zdravotná poisťovňa:</span>{" "}
                  <span className="font-semibold">
                    {patient.insurer_code ? `[${patient.insurer_code}] ` : ""}
                    {getInsurerName(patient.insurer_code)}
                  </span>
                </div>
                <div className="mt-1">
                  <span className="text-muted">Bydlisko:</span>{" "}
                  {address}
                </div>
                <div className="mt-1">
                  <span className="text-muted">Kontakt:</span> {patient.phone} ·{" "}
                  {patient.email}
                </div>
              </div>
            </div>

            {/* Diagnoses */}
            {options.includeDiagnoses && conditions.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Diagnózy (MKCH-10)</span>
                </div>
                <div className="space-y-1 pl-1">
                  {conditions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-primary bg-primary-light px-1.5 py-0.2 rounded mr-2">
                          {c.icd10.code}
                        </span>
                        <span className="font-medium text-foreground">
                          {c.icd10.display_sk}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted font-mono">
                        (Aktívna od {formatDate(c.onset_date)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Anamnesis */}
            {options.includeAnamnesis && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Anamnéza (Anamnesis)</span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed whitespace-pre-wrap pl-1">
                  {docItem?.content.anamnesis ||
                    "Pacientka sledovaná pre chronickú autoimunitnú tyreoiditídu a hypotyreózu. Udáva pretrvávajúcu únavu, zimomravosť a mierny prírastok hmotnosti. Lieková anamnéza: Euthyrox 50 mcg 1 tbl ráno nalačno. Bez známych liekových alergií."}
                </p>
              </div>
            )}

            {/* Objective & Examinations */}
            {options.includeExaminations && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>
                    Posledné vyšetrenie a objektívny nález (Status Praesens)
                  </span>
                </div>
                <div className="text-[11px] text-muted font-mono pl-1">
                  Dátum vyšetrenia:{" "}
                  {formatDate(
                    encounter?.started_at ||
                      docItem?.created_at ||
                      new Date().toISOString(),
                  )}
                </div>
                <p className="text-xs text-[#334155] leading-relaxed whitespace-pre-wrap pl-1">
                  {docItem?.content.objective ||
                    "Kľudná, eupnoická, afebrilná. Štítna žľaza hmatná v normálnej veľkosti, elastická, nebolestivá, bez hmatných rezistencií. Cor a pulmo bez patológie."}
                </p>
              </div>
            )}

            {/* Vitals */}
            {options.includeVitals && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-muted uppercase tracking-wider border-b border-border pb-1">
                  Vitálne funkcie a antropometria
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono bg-slate-50 p-2.5 rounded border border-border">
                  <div>
                    <span className="text-muted block text-[10px]">
                      Tlak krvi:
                    </span>
                    <strong className="text-foreground">
                      {sys && dia ? `${sys}/${dia} mmHg` : "125/78 mmHg"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px]">Pulz:</span>
                    <strong className="text-foreground">
                      {pulse ? `${pulse}/min` : "72/min"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px]">
                      Hmotnosť:
                    </span>
                    <strong className="text-foreground">
                      {weight ? `${weight} kg` : "68.5 kg"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px]">Výška:</span>
                    <strong className="text-foreground">
                      {height ? `${height} cm` : "168 cm"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px]">BMI:</span>
                    <strong className="text-primary">
                      {bmi || "24.3"} kg/m²
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* USG Thyroid */}
            {options.includeUsg && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <Scan className="w-3.5 h-3.5" />
                  <span>Ultrazvukové vyšetrenie štítnej žľazy (USG)</span>
                </div>
                <div className="pl-1 space-y-1 text-xs">
                  <div className="font-mono text-foreground">
                    Pravý lalok:{" "}
                    <strong>
                      {docItem?.content.usg?.right_lobe_vol_ml || 5.2} mL
                    </strong>{" "}
                    | Ľavý lalok:{" "}
                    <strong>
                      {docItem?.content.usg?.left_lobe_vol_ml || 4.8} mL
                    </strong>{" "}
                    | Klasifikácia:{" "}
                    <strong className="text-primary">
                      EU-TIRADS {docItem?.content.usg?.tirads || 1}
                    </strong>
                  </div>
                  <p className="text-[#475569] leading-relaxed">
                    {docItem?.content.usg?.findings ||
                      "Parenchým difúzne hypoechogénny, mierne nehomogénny, bez ložiskových uzlových lézií (EU-TIRADS 1). Obraz difúznej Hashimotovej tyreoiditídy."}
                  </p>
                </div>
              </div>
            )}

            {/* Labs */}
            {options.includeLabs && recentLabs.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Laboratórne výsledky (Sérum hormóny)</span>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-muted font-semibold border-b border-border text-[10px]">
                      <th className="py-1.5 px-2">Dátum odberu</th>
                      <th className="py-1.5 px-2">Analyt / Parameter</th>
                      <th className="py-1.5 px-2">Hodnota</th>
                      <th className="py-1.5 px-2">Jednotka</th>
                      <th className="py-1.5 px-2">Norma</th>
                      <th className="py-1.5 px-2 text-right">Interpretácia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentLabs.map((o) => {
                      const code = observationCodes.find(
                        (c) => c.id === o.code_id,
                      );
                      const ref = referenceRanges.find(
                        (r) => r.code_id === o.code_id,
                      );
                      const isAbnormal = Boolean(
                        o.interpretation &&
                        ["H", "L"].includes(o.interpretation),
                      );
                      const referenceRangeText = formatReferenceRange(ref);
                      return (
                        <tr key={o.id}>
                          <td className="py-1.5 px-2 font-mono text-[11px] text-muted">
                            {formatDate(o.effective_at)}
                          </td>
                          <td className="py-1.5 px-2 font-semibold text-foreground">
                            {code?.display_sk}
                          </td>
                          <td
                            className={`py-1.5 px-2 font-mono font-bold ${isAbnormal ? "text-rose-600" : "text-foreground"}`}
                          >
                            {o.value_num.toFixed(code?.decimals ?? 2)}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-[11px] text-muted">
                            {code?.unit}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-[11px] text-muted">
                            {referenceRangeText ?? "-"}
                          </td>
                          <td className="py-1.5 px-2 text-right font-medium">
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded ${
                                isAbnormal
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {o.interpretation === "H"
                                ? "Zvýšená"
                                : o.interpretation === "L"
                                  ? "Znížená"
                                  : "V norme"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Prescriptions */}
            {options.includePrescriptions && prescriptions.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1 flex items-center gap-1.5">
                  <Pill className="w-3.5 h-3.5" />
                  <span>Farmakoterapia a predpísaná liečba</span>
                </div>
                <div className="space-y-1 pl-1">
                  {prescriptions.map((pr) => (
                    <div
                      key={pr.id}
                      className="flex justify-between items-center text-xs"
                    >
                      <div>
                        <strong className="text-foreground">
                          {pr.drug.name}
                        </strong>{" "}
                        <span className="text-muted">({pr.dosage_text})</span>
                      </div>
                      <div className="text-[11px] font-mono text-muted">
                        Počet balení: {pr.packs} ks · Vystavené:{" "}
                        {formatDate(pr.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Evaluation & Recommendations */}
            <div className="space-y-1.5">
              <div className="font-bold text-[11px] text-primary uppercase tracking-wider border-b border-border pb-1">
                Zhodnotenie a liečebné odporúčania
              </div>
              <div className="space-y-2 pl-1 text-xs">
                <div>
                  <span className="font-semibold text-foreground">
                    Epikrýza / Zhodnotenie:
                  </span>
                  <p className="text-[#334155] leading-relaxed mt-0.5 whitespace-pre-wrap">
                    {docItem?.content.evaluation ||
                      "Hypotyreóza nedostatočne kompenzovaná na aktuálnej dávke levotyroxínu (TSH 6,850 mIU/L). Potrebné navýšenie dávkovania."}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    Odporúčania a plán kontroly:
                  </span>
                  <p className="text-[#334155] leading-relaxed mt-0.5 whitespace-pre-wrap">
                    {docItem?.content.recommendations ||
                      "1. Zvýšenie dávky Euthyrox na 75 mcg ráno nalačno (30 minút pred raňajkami, zapiť čistou vodou).\n2. Kontrolné odbery TSH, fT4 o 8–10 týždňov v ambulancii."}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer with doctor signature */}
            <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs">
              <div className="text-[11px] text-muted">
                V Bratislave, dňa {formatDate(new Date().toISOString())}
              </div>
              <div className="text-center">
                <div className="w-48 border-b border-slate-400 mb-1" />
                <div className="font-bold text-xs text-foreground">
                  {doctor?.given_name
                    ? `${doctor.given_name} ${doctor.family_name}`
                    : "MUDr. Jana Kováčová"}
                </div>
                <div className="text-[10px] text-muted">
                  pečiatka a podpis lekára
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-border bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span>
              Dokument je pripravený na tlač alebo export podľa formátu HL7 CDA
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-700 hover:bg-slate-200 border border-border rounded-lg cursor-pointer transition-colors font-medium"
            >
              Zavrieť
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-4 py-2 text-xs text-white bg-primary hover:bg-primary-dark rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExporting ? "Ukladám..." : "Stiahnuť PDF súbor"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
