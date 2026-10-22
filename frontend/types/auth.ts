export type RoleCode = "RECEPTION" | "NURSE" | "DOCTOR" | "ADMIN";

export type LogItemAction =
  | "CREATE"
  | "READ"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "TOKEN_REVOKED"
  | "EXPORT";

export interface AuditLogItem {
  id: number;
  occurred_at: string;
  actor_user_id: number;
  actor_name: string;
  actor_role: RoleCode;
  action: LogItemAction;
  outcome: "SUCCESS" | "DENIED" | "ERROR";
  resource_type: string;
  patient_id?: number;
  patient_name?: string;
  detail: Record<string, unknown>;
}
