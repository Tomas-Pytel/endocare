import { RoleCode } from "./auth";

export interface AppUser {
  id: number;
  role: RoleCode;
  email: string;
  given_name: string;
  family_name: string;
  license_number: string | null;
  specialty: string | null;
  status: "active" | "disabled";
  last_login_at: string | null;
}

export interface Doctor {
  id: number;
  given_name: string;
  family_name: string;
  specialty: string | null;
}
