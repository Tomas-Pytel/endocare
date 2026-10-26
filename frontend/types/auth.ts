export type RoleCode = "RECEPTION" | "NURSE" | "DOCTOR" | "ADMIN";

export interface LoginResponse {
  expires_at: string;
  role: RoleCode;
  given_name: string;
  family_name: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: RoleCode;
}

export type LogItemAction =
  | "CREATE"
  | "READ"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGIN_FAILED"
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
