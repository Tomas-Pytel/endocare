import { apiGet } from "@/lib/api";
import type {
  AuditLogItem,
  AuditOutcome,
  LogItemAction,
} from "@/types/audit-log";

export interface AuditLogFilters {
  from: string;
  to: string;
  actorUserId?: number;
  patientId?: number;
  action?: LogItemAction;
  outcome?: AuditOutcome;
}

function toAuditLogQuery(filters: AuditLogFilters): string {
  const query = new URLSearchParams({ from: filters.from, to: filters.to });
  if (filters.actorUserId !== undefined) {
    query.set("actor_user_id", String(filters.actorUserId));
  }
  if (filters.patientId !== undefined) {
    query.set("patient_id", String(filters.patientId));
  }
  if (filters.action !== undefined) {
    query.set("action", filters.action);
  }
  if (filters.outcome !== undefined) {
    query.set("outcome", filters.outcome);
  }

  return query.toString();
}

export function getAuditLogs(
  filters: AuditLogFilters,
): Promise<AuditLogItem[]> {
  return apiGet<AuditLogItem[]>(`/api/v1/audit-logs?${toAuditLogQuery(filters)}`);
}

export function exportAuditLogs(
  filters: AuditLogFilters,
): Promise<AuditLogItem[]> {
  return apiGet<AuditLogItem[]>(
    `/api/v1/audit-logs/export?${toAuditLogQuery(filters)}`,
  );
}
