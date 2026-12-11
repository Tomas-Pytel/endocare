"use client";

import React, { useState } from "react";
import {
  FileDown,
  FileText,
  Pill,
  Activity,
  Calendar,
  Layers,
  FlaskConical,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";
import type { ClinicalDocument, PatientCondition, PatientMedicationRequest } from "@/types/clinical-document";
import { downloadDocumentPdf } from "@/utils/pdf-export";
import { toast } from "sonner";
import {
  formatDate,
  formatReferenceRange,
  formatTime,
  getDocumentTitle,
  getEncounterStatusBadge,
  getInterpretationBadge,
  getMedicationStatusBadge,
} from "../../../utils/formatters";
import { PatientCardVitals } from "./patient-card-vitals";

type PatientCardTab =
  | "visits"
  | "labs"
  | "vitals"
  | "diagnoses"
  | "prescriptions"
  | "docs";

const patientCardTabs: {
  id: PatientCardTab;
  label: string;
  icon: typeof Calendar;
}[] = [
  { id: "visits", label: "História návštev", icon: Calendar },
  { id: "labs", label: "Laboratórne vyšetrenia", icon: FlaskConical },
  { id: "vitals", label: "Vitálne funkcie", icon: Activity },
  { id: "diagnoses", label: "Diagnózy (MKCH-10)", icon: Layers },
  { id: "prescriptions", label: "Predpisy liekov (ŠÚKL)", icon: Pill },
  { id: "docs", label: "Lekárske správy", icon: FileText },
];

const PRESCRIPTIONS_PAGE_SIZE = 10;

interface PatientCardTabsProps {
  patient: Patient;
  patientEncounters: Encounter[];
  patientLabOrders: LabOrder[];
  patientConditions: PatientCondition[];
  patientPresc: PatientMedicationRequest[];
  patientDocs: ClinicalDocument[];
  patientObs: VitalObservation[];
  vitalsObs: VitalObservation[];
  observationCodes: ObservationCode[];
}

export const PatientCardTabs = ({
  patient,
  patientEncounters,
  patientLabOrders,
  patientConditions,
  patientPresc,
  patientDocs,
  patientObs,
  vitalsObs,
  observationCodes,
}: PatientCardTabsProps) => {
  const [activeTab, setActiveTab] = useState<PatientCardTab>("visits");
  const [exportingDocId, setExportingDocId] = useState<number | null>(null);
  const [prescriptionsPage, setPrescriptionsPage] = useState(1);
  const prescriptionsTotalPages = Math.max(
    1,
    Math.ceil(patientPresc.length / PRESCRIPTIONS_PAGE_SIZE),
  );
  const currentPrescriptionsPage = Math.min(
    Math.max(prescriptionsPage, 1),
    prescriptionsTotalPages,
  );
  const visiblePrescriptions = patientPresc.slice(
    (currentPrescriptionsPage - 1) * PRESCRIPTIONS_PAGE_SIZE,
    currentPrescriptionsPage * PRESCRIPTIONS_PAGE_SIZE,
  );
  const repeatedIds = new Set(
    patientPresc
      .map((prescription) => prescription.previous_request_id)
      .filter((id) => id !== null),
  );

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
      <div className="flex border-b border-border bg-background overflow-x-auto">
        {patientCardTabs.map((tab) => {
          const count = {
            visits: patientEncounters.length,
            labs: patientLabOrders.length,
            vitals: vitalsObs.length > 0 ? 1 : 0,
            diagnoses: patientConditions.length,
            prescriptions: patientPresc.length,
            docs: patientDocs.length,
          }[tab.id];
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "border-primary text-primary bg-white"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {count !== undefined && (
                <span className="text-[10px] font-mono bg-slate-200/70 text-slate-700 px-1.5 py-0.2 rounded-full">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-5">
        {/* Tab 1: Visits */}
        {activeTab === "visits" && (
          <div className="space-y-3">
            {patientEncounters.length === 0 ? (
              <div className="text-xs text-slate-400 italic">
                Žiadne zaznamenané návštevy.
              </div>
            ) : (
              patientEncounters.map((enc) => {
                const statusBadge = getEncounterStatusBadge(enc.status);
                return (
                  <div
                    key={enc.id}
                    className="p-3.5 rounded-lg border border-border flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-foreground">
                        {enc.reason || "Konzultácia"}
                      </div>
                      <div className="text-muted font-mono text-[11px] mt-0.5">
                        Príchod: {formatDate(enc.arrived_at)}{" "}
                        {formatTime(enc.arrived_at)}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded ${statusBadge.className}`}
                    >
                      Stav: {statusBadge.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Labs */}
        {activeTab === "labs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Všetky laboratórne žiadanky a výsledky ({patient.family_name}{" "}
                {patient.given_name})
              </h4>
            </div>

            {patientLabOrders.length === 0 ? (
              <div className="text-xs text-slate-400 italic py-6 text-center">
                Pre tohto pacienta nie sú evidované žiadne laboratórne žiadanky
                ani výsledky.
              </div>
            ) : (
              <div className="space-y-4">
                {patientLabOrders.map((ord) => {
                  const orderObs = patientObs.filter(
                    (o) => o.lab_order_id === ord.id,
                  );
                  return (
                    <div
                      key={ord.id}
                      className="p-4 rounded-lg border border-border bg-background space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 text-xs">
                        <div>
                          <span className="font-bold text-foreground">
                            Žiadanka #{ord.id}
                          </span>
                          <span className="font-mono text-primary ml-2">
                            Čiarový kód: {ord.specimen_barcode || "-"}
                          </span>
                          <span className="text-muted ml-2">
                            ({ord.priority === "urgent" ? "Statim" : "Rutinná"},{" "}
                            {ord.fasting ? "nalačno" : "po jedle"})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="text-muted">
                            {formatDate(ord.requested_at)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              ord.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {ord.status === "completed"
                              ? "Dokončené - výsledky zapísané"
                              : "Čaká na výsledok"}
                          </span>
                        </div>
                      </div>

                      {/* Analytes table */}
                      <div className="overflow-x-auto bg-white rounded border border-border">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="bg-slate-50 text-muted border-b border-border">
                              <th className="py-2 px-3 font-semibold">
                                Analyt
                              </th>
                              <th className="py-2 px-3 font-semibold">
                                Nameraná hodnota
                              </th>
                              <th className="py-2 px-3 font-semibold">
                                Referenčná norma
                              </th>
                              <th className="py-2 px-3 font-semibold">
                                Interpretácia
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {ord.code_ids.map((codeId) => {
                              const codeObj = observationCodes.find(
                                (c) => c.id === codeId,
                              );
                              const obs = orderObs.find(
                                (o) => o.code_id === codeId,
                              );
                              const badge = obs
                                ? getInterpretationBadge(obs.interpretation)
                                : null;
                              const referenceRangeText =
                                formatReferenceRange(
                                  obs
                                    ? {
                                        low: obs.ref_low,
                                        high: obs.ref_high,
                                      }
                                    : undefined,
                                );

                              return (
                                <tr key={codeId}>
                                  <td className="py-2 px-3 font-medium text-foreground">
                                    {codeObj?.display_sk}
                                  </td>
                                  <td className="py-2 px-3 font-mono tabular-nums font-bold">
                                    {obs ? (
                                      <span
                                        className={
                                          badge?.isAbnormal
                                            ? "text-danger"
                                            : "text-foreground"
                                        }
                                      >
                                        {obs.value_num !== null
                                          ? `${obs.value_num.toFixed(codeObj?.decimals ?? 1)} ${codeObj?.unit ?? ""}`
                                          : "-"}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 italic font-normal">
                                        Čaká na zápis
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-muted text-[11px]">
                                    {referenceRangeText
                                      ? `${referenceRangeText} ${codeObj?.unit || ""}`
                                      : "-"}
                                  </td>
                                  <td className="py-2 px-3">
                                    {badge ? (
                                      <span
                                        className={`text-[11px] px-1.5 py-0.5 rounded ${badge.className}`}
                                      >
                                        {badge.label}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">-</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Vitals */}
        {activeTab === "vitals" && (
          <PatientCardVitals
            observations={vitalsObs}
            observationCodes={observationCodes}
          />
        )}

        {/* Tab 2: Diagnoses */}
        {activeTab === "diagnoses" && (
          <div className="space-y-3">
            {patientConditions.length === 0 ? (
              <div className="text-xs text-slate-400 italic">
                Pacient nemá žiadne diagnózy.
              </div>
            ) : (
              patientConditions.map((c) => {
                const isActive = c.clinical_status === "active";
                return (
                  <div
                    key={c.id}
                    className={`p-3.5 rounded-lg border border-border flex items-start justify-between text-xs ${
                      isActive ? "bg-white" : "bg-slate-50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-primary-light text-primary px-2 py-0.5 rounded">
                          {c.icd10.code}
                          {c.icd10.dual_coding_mark}
                        </span>
                        <span className="font-bold text-foreground">
                          {c.icd10.display_sk}
                        </span>
                      </div>
                      {c.note && (
                        <p className="text-muted text-xs mt-1.5">{c.note}</p>
                      )}
                      <div className="text-[11px] text-slate-400 mt-1 font-mono">
                        Začiatok: {formatDate(c.onset_date)} · Zaznamenané:{" "}
                        {formatDate(c.recorded_at)}
                        {!isActive && (
                          <> · Vyriešená: {formatDate(c.resolved_at)}</>
                        )}
                      </div>
                    </div>
                    {isActive ? (
                      <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Aktívna
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        Vyriešená
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 3: Prescriptions */}
        {activeTab === "prescriptions" && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
              <span className="text-xs text-muted font-medium">
                Evidencia elektronických receptov ŠÚKL a chronickej liečby
                pacienta
              </span>
            </div>
            {patientPresc.length === 0 ? (
              <div className="text-xs text-slate-400 italic">
                Pacient nemá žiadne predpisy.
              </div>
            ) : (
              visiblePrescriptions.map((pr) => {
                const statusBadge = getMedicationStatusBadge(pr.status);
                return (
                  <div
                    key={pr.id}
                    className="p-3.5 rounded-lg border border-border bg-white flex items-start justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">
                          {pr.drug.name}
                        </span>
                        <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                          ATC: {pr.drug.atc_code ?? "-"}
                        </span>
                        {pr.is_chronic && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-medium border border-emerald-200">
                            Chronická liečba
                          </span>
                        )}
                      </div>
                      {pr.drug.supplement !== null && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {pr.drug.supplement}
                        </div>
                      )}
                      <div className="text-xs text-primary font-medium mt-1">
                        Dávkovanie: {pr.dosage_text}
                      </div>
                      <div className="text-[11px] text-muted font-mono mt-0.5">
                        Počet balení: {pr.packs} · Vystavené:{" "}
                        {formatDate(pr.created_at)}
                      </div>
                      {repeatedIds.has(pr.id) && (
                        <div className="text-[11px] text-slate-400 mt-1">
                          Zopakované neskorším predpisom
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded ${statusBadge.className}`}
                    >
                      {statusBadge.label}
                    </span>
                  </div>
                );
              })
            )}
            {patientPresc.length > PRESCRIPTIONS_PAGE_SIZE && (
              <div className="p-3 border-t border-border flex items-center justify-between text-xs text-muted">
                <div>
                  Strana{" "}
                  <span className="font-semibold text-foreground">
                    {currentPrescriptionsPage}
                  </span>{" "}
                  z{" "}
                  <span className="font-semibold text-foreground">
                    {prescriptionsTotalPages}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPrescriptionsPage <= 1}
                    onClick={() =>
                      setPrescriptionsPage(
                        Math.max(1, currentPrescriptionsPage - 1),
                      )
                    }
                    className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
                    aria-label="Predchádzajúca strana predpisov"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      currentPrescriptionsPage >= prescriptionsTotalPages
                    }
                    onClick={() =>
                      setPrescriptionsPage(
                        Math.min(
                          prescriptionsTotalPages,
                          currentPrescriptionsPage + 1,
                        ),
                      )
                    }
                    className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
                    aria-label="Nasledujúca strana predpisov"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Clinical Documents */}
        {activeTab === "docs" && (
          <div className="space-y-3">
            {patientDocs.length === 0 ? (
              <div className="text-xs text-slate-400 italic">
                Pacient nemá žiadne lekárske správy.
              </div>
            ) : (
              patientDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-4 rounded-lg border border-border bg-white text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm text-foreground">
                      {getDocumentTitle(doc)}
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.status === "final" && (
                        <button
                          type="button"
                          disabled={exportingDocId === doc.id}
                          onClick={async () => {
                            setExportingDocId(doc.id);
                            try {
                              await downloadDocumentPdf({
                                patient,
                                document: doc,
                                authorName: doc.author_name,
                              });
                              toast.success("PDF bolo stiahnuté.");
                            } catch (error: unknown) {
                              toast.error(
                                error instanceof Error
                                  ? error.message
                                  : "PDF sa nepodarilo vytvoriť.",
                              );
                            } finally {
                              setExportingDocId(null);
                            }
                          }}
                          className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          {exportingDocId === doc.id
                            ? "Generujem..."
                            : "PDF"}
                        </button>
                      )}
                      <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {doc.status === "final"
                          ? "Uzavretý nález"
                          : "Koncept (Draft)"}{" "}
                        · v{doc.version}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] text-muted font-mono">
                    Dátum: {formatDate(doc.created_at)}
                  </div>
                  <div className="p-3 bg-background rounded border border-border text-foreground space-y-1.5 leading-relaxed">
                    <div>
                      <strong>Anamnéza:</strong> {doc.content.anamnesis}
                    </div>
                    <div>
                      <strong>Objektívny nález:</strong> {doc.content.objective}
                    </div>
                    <div>
                      <strong>Zhodnotenie:</strong> {doc.content.evaluation}
                    </div>
                    <div>
                      <strong>Odporúčania:</strong> {doc.content.recommendations}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
