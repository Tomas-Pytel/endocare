import { auditLogs as initialAuditLogs } from "@/mock/data";
import type { AuditLogItem } from "@/types/audit-log";

export type NewAuditLogItem = Omit<AuditLogItem, "id" | "occurred_at">;

let auditLogs = [...initialAuditLogs];

export async function getAuditLogs(): Promise<AuditLogItem[]> {
  return [...auditLogs];
}

export async function addAuditLog(
  logData: NewAuditLogItem,
): Promise<AuditLogItem> {
  const newLog: AuditLogItem = {
    ...logData,
    id: Math.max(...auditLogs.map((log) => log.id), 0) + 1,
    occurred_at: new Date().toISOString(),
  };

  auditLogs = [newLog, ...auditLogs];
  return newLog;
}
