import { addAuditLog } from "@/services/audit-log.service";
import { getCurrentUser } from "@/services/user.service";
import {
  encounters,
  patients,
  vitalObservations as initialVitalObservations,
} from "@/mock/data";
import type { VitalObservation } from "@/types/common";
import type { VitalsFormValues } from "@/schemas/vitals.schema";

let vitalObservations = [...initialVitalObservations];

export async function getVitalObservations(): Promise<VitalObservation[]> {
  return [...vitalObservations];
}

export async function recordVitals(
  encounterId: number,
  patientId: number,
  values: VitalsFormValues,
): Promise<VitalObservation[]> {
  const patient = patients.find((item) => item.id === patientId);
  if (!patient) {
    throw new Error("Pacient sa nenašiel.");
  }

  const encounter = encounters.find(
    (item) =>
      item.id === encounterId &&
      item.patient_id === patientId &&
      (item.status === "arrived" || item.status === "in_progress"),
  );
  if (!encounter) {
    throw new Error("Pacient nemá aktívnu návštevu.");
  }

  const measurements: {
    codeId: number;
    value: number | undefined;
    interpretation?: VitalObservation["interpretation"];
    refLow?: number;
    refHigh?: number;
  }[] = [
    { codeId: 5, value: values.weight },
    { codeId: 6, value: values.height },
    {
      codeId: 7,
      value: values.sys,
      interpretation: values.sys !== undefined && values.sys > 130 ? "H" : "N",
      refLow: 90,
      refHigh: 130,
    },
    {
      codeId: 8,
      value: values.dia,
      interpretation: values.dia !== undefined && values.dia > 85 ? "H" : "N",
      refLow: 60,
      refHigh: 85,
    },
    {
      codeId: 9,
      value: values.pulse,
      interpretation:
        values.pulse === undefined
          ? "N"
          : values.pulse > 90
            ? "H"
            : values.pulse < 60
              ? "L"
              : "N",
      refLow: 60,
      refHigh: 90,
    },
  ];
  const now = new Date().toISOString();
  const timestamp = Math.max(
    Date.now(),
    ...vitalObservations.map((observation) => observation.id),
  );
  const newObservations: VitalObservation[] = measurements.flatMap(
    ({ codeId, value, interpretation, refLow, refHigh }, index) =>
      value === undefined
        ? []
        : [
            {
              id: timestamp + index + 1,
              patient_id: patientId,
              encounter_id: encounterId,
              code_id: codeId,
              value_num: value,
              effective_at: now,
              issued_at: now,
              status: "final",
              ...(interpretation && { interpretation }),
              ...(refLow !== undefined && { ref_low: refLow }),
              ...(refHigh !== undefined && { ref_high: refHigh }),
              source: "clinic",
            },
          ],
  );

  if (newObservations.length === 0) {
    throw new Error("Zadajte aspoň jednu vitálnu hodnotu.");
  }

  const currentUser = await getCurrentUser();
  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "CREATE",
    outcome: "SUCCESS",
    resource_type: "Observation",
    patient_id: patientId,
    patient_name: `${patient.given_name} ${patient.family_name}`,
    detail: { category: "vital-signs", encounterId },
  });

  vitalObservations = [...vitalObservations, ...newObservations];
  return newObservations;
}
