import { RoleCode } from "./auth";

export type LogItemAction =
  | "CREATE"
  | "READ"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGIN_FAILED"
  | "EXPORT";

export type AuditOutcome = "SUCCESS" | "DENIED" | "ERROR";

export interface AuditLogItem {
  id: number;
  occurred_at: string;
  actor_user_id: number | null;
  actor_name: string | null;
  actor_role: RoleCode | null;
  action: LogItemAction;
  outcome: AuditOutcome;
  resource_type: string | null;
  resource_id: number | null;
  patient_id: number | null;
  patient_name: string | null;
  ip_address: string | null;
  detail: Record<string, unknown> | null;
}
