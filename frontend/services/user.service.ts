import { apiGet, apiSend, handleWrite } from "@/lib/api";
import type { AppUser, Doctor } from "@/types/user";
import type { RoleCode } from "@/types/auth";

const userWriteErrorMessages = {
  403: "Akcia nie je povolená. Vo verejnej ukážke je úprava používateľov vypnutá.",
  404: "Používateľ sa nenašiel.",
  409: "Používateľ s touto e-mailovou adresou už existuje.",
};

export interface UserRequest {
  email: string;
  given_name: string;
  family_name: string;
  role: RoleCode;
  license_number: string | null;
  specialty: string | null;
}

export interface CreateUserResponse {
  user: AppUser;
  initial_password: string;
}

export interface ResetPasswordResponse {
  new_password: string;
}

export async function getUsers(): Promise<AppUser[]> {
  return apiGet<AppUser[]>("/api/v1/users");
}

export async function getDoctors(): Promise<Doctor[]> {
  return apiGet<Doctor[]>("/api/v1/users/doctors");
}

export function createUser(
  data: UserRequest,
): Promise<CreateUserResponse> {
  return handleWrite(
    apiSend<CreateUserResponse>("POST", "/api/v1/users", data),
    userWriteErrorMessages,
  );
}

export function updateUser(
  id: number,
  data: UserRequest,
): Promise<AppUser> {
  return handleWrite(
    apiSend<AppUser>("PUT", `/api/v1/users/${id}`, data),
    userWriteErrorMessages,
  );
}

export function setUserStatus(
  id: number,
  status: AppUser["status"],
): Promise<AppUser> {
  return handleWrite(
    apiSend<AppUser>("PUT", `/api/v1/users/${id}/status`, { status }),
    userWriteErrorMessages,
  );
}

export async function resetUserPassword(id: number): Promise<string> {
  const response = await handleWrite(
    apiSend<ResetPasswordResponse>(
      "POST",
      `/api/v1/users/${id}/reset-password`,
    ),
    userWriteErrorMessages,
  );
  return response.new_password;
}
