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
