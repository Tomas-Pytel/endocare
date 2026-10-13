"use client";

import { Patient } from "@/types/common";
import { formatDate } from "../../utils/formatters";
import { CheckCircle, FileCheck, XCircle } from "lucide-react";

interface PatientConsentListProps {
  patient: Patient;
  isDoctor: boolean;
  onRevoke: (consentKey: keyof Patient["consents"]) => void;
  onGrant: (consentKey: keyof Patient["consents"]) => void;
}

const consentTitles: Record<keyof Patient["consents"], string> = {
  treatment: "Súhlas s poskytovaním zdravotnej starostlivosti",
  data_processing: "Súhlas so spracovaním osobných údajov (GDPR)",
  ezdravie_share: "Zdieľanie údajov do Národného eZdravia",
  research: "Súhlas s výskumným využitím anonymizovaných dát",
};

export const PatientConsentList = ({
  patient,
  isDoctor,
  onRevoke,
  onGrant,
}: PatientConsentListProps) => (
  <div>
    {/** Consent Status */}
    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
      <FileCheck className="w-4 h-4 text-primary" />
      Udelené súhlasy a oprávnenia
    </h4>
    <div className="space-y-2 text-xs">
      {(Object.keys(patient.consents) as Array<keyof Patient["consents"]>).map(
        (key) => {
          const consent = patient.consents[key];

          return (
            <div
              key={key}
              className="flex items-center justify-between p-2.5 rounded-md border border-border bg-white"
            >
              <div className="flex items-center gap-2">
                {consent.granted ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div>
                  <div className="font-medium text-foreground">
                    {consentTitles[key]}
                  </div>
                  <div className="text-[11px] text-muted">
                    {consent.granted
                      ? `Udelené dňa ${formatDate(consent.date)}`
                      : "Neudelené / Odvolané"}
                  </div>
                </div>
              </div>

              {!isDoctor && (
                <button
                  type="button"
                  onClick={() =>
                    consent.granted ? onRevoke(key) : onGrant(key)
                  }
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                    consent.granted
                      ? "text-rose-600 hover:bg-rose-50 border border-rose-200"
                      : "text-primary hover:bg-primary-light border border-primary/30"
                  }`}
                >
                  {consent.granted ? "Odvolať súhlas" : "Udeliť súhlas"}
                </button>
              )}
            </div>
          );
        },
      )}
    </div>
  </div>
);
