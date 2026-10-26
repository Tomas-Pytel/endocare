import type { LabOrder, Observation, ReferenceRange } from "@/types/common";
import { apiGet } from "@/lib/api";
import { addAuditLog } from "@/services/audit-log.service";
import { completeLabOrder, getLabOrders } from "@/services/lab-order.service";
import { getCurrentUser } from "@/services/user.service";
import { patients } from "@/mock/data";

export interface LabResultInput {
  codeId: number;
  value: number;
}

let observations: Observation[] = [];

export async function getReferenceRanges(): Promise<ReferenceRange[]> {
  return apiGet<ReferenceRange[]>("/api/v1/reference-ranges");
}

export async function getPendingLabOrders(): Promise<LabOrder[]> {
  const orders = await getLabOrders();
  return orders.filter(
    (order) => order.status === "active" && Boolean(order.collected_at),
  );
}

export async function getLabObservations(): Promise<Observation[]> {
  return [...observations];
}

export async function submitLabResults(
  orderId: number,
  results: LabResultInput[],
): Promise<Observation[]> {
  const orders = await getLabOrders();
  const order = orders.find((item) => item.id === orderId);
  if (!order) {
    throw new Error("Laboratórna žiadanka sa nenašla.");
  }
  if (order.status !== "active" || !order.collected_at) {
    throw new Error("Výsledky možno zadať len k odobratej aktívnej žiadanke.");
  }
  if (
    results.length !== order.items.length ||
    new Set(results.map((result) => result.codeId)).size !== results.length ||
    order.items.some(
      (codeId) => !results.some((result) => result.codeId === codeId),
    )
  ) {
    throw new Error("Zadajte výsledok pre každý objednaný analyt.");
  }
  if (results.some((result) => !Number.isFinite(result.value))) {
    throw new Error("Výsledky musia byť platné číselné hodnoty.");
  }

  const currentUser = await getCurrentUser();
  const referenceRanges = await getReferenceRanges();
  const patient = patients.find((item) => item.id === order.patient_id);
  const now = new Date().toISOString();
  const newObservations: Observation[] = results.map((result, index) => {
    const range = referenceRanges.find(
      (item) => item.code_id === result.codeId,
    );
    let interpretation: Observation["interpretation"] = "N";
    if (range && range.high !== null && result.value > range.high) {
      interpretation = "H";
    } else if (range && range.low !== null && result.value < range.low) {
      interpretation = "L";
    }

    return {
      id: Date.now() + index,
      patient_id: order.patient_id,
      code_id: result.codeId,
      encounter_id: order.encounter_id,
      lab_order_id: order.id,
      performer_id: currentUser.id,
      value_num: result.value,
      effective_at: order.collected_at ?? now,
      issued_at: now,
      status: "final",
      interpretation,
      ref_low: range?.low ?? undefined,
      ref_high: range?.high ?? undefined,
    };
  });

  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "CREATE",
    outcome: "SUCCESS",
    resource_type: "Observation",
    patient_id: order.patient_id,
    patient_name: patient
      ? `${patient.given_name} ${patient.family_name}`
      : undefined,
    detail: { orderId, count: results.length },
  });
  await completeLabOrder(orderId);
  observations = [...observations, ...newObservations];

  return newObservations;
}
