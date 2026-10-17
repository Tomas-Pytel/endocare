import React from "react";
import { PatientPdfExportModal } from "../../common/patient-pdf-export-modal";
import {
  AppUser,
  ClinicalDocument,
  Condition,
  Encounter,
  MedicationRequest,
  Observation,
  ObservationCode,
  Patient,
  ReferenceRange,
} from "@/types/common";

interface DocumentPdfExportModalProps {
  document: ClinicalDocument;
  patient: Patient;
  doctor: AppUser | null;
  encounters: Encounter[];
  conditions: Condition[];
  observations: Observation[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  prescriptions: MedicationRequest[];
  onClose: () => void;
  onExportSuccess: (message: string) => void;
}

export const DocumentPdfExportModal: React.FC<DocumentPdfExportModalProps> = ({
  document,
  patient,
  doctor,
  encounters,
  conditions,
  observations,
  observationCodes,
  referenceRanges,
  prescriptions,
  onClose,
  onExportSuccess,
}) => (
  <PatientPdfExportModal
    isOpen
    onClose={onClose}
    patient={patient}
    doctor={doctor}
    encounter={encounters.find((item) => item.id === document.encounter_id)}
    document={document}
    conditions={conditions.filter((item) => item.patient_id === patient.id)}
    observations={observations.filter((item) => item.patient_id === patient.id)}
    observationCodes={observationCodes}
    referenceRanges={referenceRanges}
    prescriptions={prescriptions.filter(
      (item) => item.patient_id === patient.id,
    )}
    onExportSuccess={onExportSuccess}
  />
);
