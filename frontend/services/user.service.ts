import { ApiError, apiGet, apiSend } from "@/lib/api";
import type { AppUser, Doctor } from "@/types/common";
import type { RoleCode } from "@/types/auth";
import { signedUser } from "@/mock/data";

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

export async function getCurrentUser(): Promise<AppUser> {
  return signedUser;
}

function translateWriteError(error: unknown): never {
  if (!(error instanceof ApiError)) {
    throw error;
  }

  const messages: Record<number, string> = {
    400: "Skontrolujte zadané údaje.",
    403: "Na túto akciu nemáte oprávnenie.",
    404: "Používateľ sa nenašiel.",
    409: "Používateľ s touto e-mailovou adresou už existuje.",
  };
  throw new Error(messages[error.status] ?? "Akciu sa nepodarilo vykonať.");
}

async function handleWrite<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    translateWriteError(error);
  }
}

export function createUser(
  data: UserRequest,
): Promise<CreateUserResponse> {
  return handleWrite(
    apiSend<CreateUserResponse>("POST", "/api/v1/users", data),
  );
}

export function updateUser(
  id: number,
  data: UserRequest,
): Promise<AppUser> {
  return handleWrite(apiSend<AppUser>("PUT", `/api/v1/users/${id}`, data));
}

export function setUserStatus(
  id: number,
  status: AppUser["status"],
): Promise<AppUser> {
  return handleWrite(
    apiSend<AppUser>("PUT", `/api/v1/users/${id}/status`, { status }),
  );
}

export async function resetUserPassword(id: number): Promise<string> {
  const response = await handleWrite(
    apiSend<ResetPasswordResponse>(
      "POST",
      `/api/v1/users/${id}/reset-password`,
    ),
  );
  return response.new_password;
}
