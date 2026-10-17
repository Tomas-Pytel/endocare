import type {
  LabOrder,
  LabOrderPriority,
  ObservationCode,
} from "@/types/common";
import { addAuditLog } from "@/services/audit-log.service";
import { getCurrentUser } from "@/services/user.service";
import {
  labOrders as initialLabOrders,
  encounters,
  observationCodes,
  patients,
} from "@/mock/data";

export interface CreateLabOrderInput {
  patientId: number;
  encounterId: number;
  items: number[];
  priority: LabOrderPriority;
  fasting: boolean;
  note?: string;
}

let labOrders = [...initialLabOrders];

export async function getLabOrders(): Promise<LabOrder[]> {
  return [...labOrders];
}

export async function getObservationCodes(): Promise<ObservationCode[]> {
  return [...observationCodes];
}

export async function createLabOrder(
  input: CreateLabOrderInput,
): Promise<LabOrder> {
  if (!patients.some((patient) => patient.id === input.patientId)) {
    throw new Error("Pacient sa nenašiel.");
  }
  if (
    !encounters.some(
      (encounter) =>
        encounter.id === input.encounterId &&
        encounter.patient_id === input.patientId &&
        (encounter.status === "arrived" || encounter.status === "in_progress"),
    )
  ) {
    throw new Error("Pacient nemá aktívnu návštevu.");
  }
  if (input.items.length === 0) {
    throw new Error("Vyberte aspoň jedno laboratórne vyšetrenie.");
  }
  if (
    input.items.some(
      (itemId) =>
        !observationCodes.some(
          (code) => code.id === itemId && code.category === "laboratory",
        ),
    )
  ) {
    throw new Error("Vybrané laboratórne vyšetrenie sa nenašlo.");
  }

  const currentUser = await getCurrentUser();
  const id = Math.max(...labOrders.map((order) => order.id), 0) + 1;
  const barcode = `SK-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const newOrder: LabOrder = {
    id,
    patient_id: input.patientId,
    encounter_id: input.encounterId,
    requester_id: currentUser.id,
    status: "active",
    priority: input.priority,
    fasting: input.fasting,
    requested_at: new Date().toISOString(),
    specimen_barcode: barcode,
    items: [...input.items],
    note: input.note,
  };

  const patient = patients.find((item) => item.id === input.patientId);
  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "CREATE",
    outcome: "SUCCESS",
    resource_type: "LabOrder",
    patient_id: input.patientId,
    patient_name: patient
      ? `${patient.given_name} ${patient.family_name}`
      : undefined,
    detail: { orderId: id, barcode },
  });

  labOrders = [newOrder, ...labOrders];
  return newOrder;
}

export async function confirmSpecimenCollection(
  orderId: number,
  barcode: string,
): Promise<LabOrder> {
  const normalizedBarcode = barcode.trim();
  if (!normalizedBarcode) {
    throw new Error("Čiarový kód skúmavky je povinný.");
  }

  const existingOrder = labOrders.find((order) => order.id === orderId);
  if (!existingOrder) {
    throw new Error("Laboratórna žiadanka sa nenašla.");
  }

  const currentUser = await getCurrentUser();
  const collectedOrder: LabOrder = {
    ...existingOrder,
    specimen_barcode: normalizedBarcode,
    collected_at: new Date().toISOString(),
    collected_by_id: currentUser.id,
  };
  const patient = patients.find((item) => item.id === existingOrder.patient_id);
  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "UPDATE",
    outcome: "SUCCESS",
    resource_type: "LabOrder",
    patient_id: existingOrder.patient_id,
    patient_name: patient
      ? `${patient.given_name} ${patient.family_name}`
      : undefined,
    detail: { orderId, action: "specimen_collected" },
  });

  labOrders = labOrders.map((order) =>
    order.id === orderId ? collectedOrder : order,
  );
  return collectedOrder;
}

export async function completeLabOrder(
  orderId: number,
  completedAt: string,
): Promise<LabOrder> {
  const existingOrder = labOrders.find((order) => order.id === orderId);
  if (!existingOrder) {
    throw new Error("Laboratórna žiadanka sa nenašla.");
  }

  const completedOrder: LabOrder = {
    ...existingOrder,
    status: "completed",
    completed_at: completedAt,
  };
  labOrders = labOrders.map((order) =>
    order.id === orderId ? completedOrder : order,
  );
  return completedOrder;
}
