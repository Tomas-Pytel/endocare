import type { LoginResponse, RoleCode, SessionUser } from "@/types/auth";
import { apiSend } from "@/lib/api";

export class AuthError extends Error {
  constructor(public readonly status: number) {
    super(`Authentication request failed with status ${status}.`);
    this.name = "AuthError";
  }
}

function getApiUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  return apiUrl.replace(/\/$/, "");
}

function isRoleCode(value: unknown): value is RoleCode {
  return (
    value === "RECEPTION" ||
    value === "NURSE" ||
    value === "DOCTOR" ||
    value === "ADMIN"
  );
}

function isLoginResponse(value: unknown): value is LoginResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const response = value as Record<string, unknown>;
  return (
    typeof response.expires_at === "string" &&
    isRoleCode(response.role) &&
    typeof response.given_name === "string" &&
    typeof response.family_name === "string"
  );
}

function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "string" &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    isRoleCode(user.role)
  );
}

export async function loginUser(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await fetch(`${getApiUrl()}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new AuthError(response.status);
  }

  const body: unknown = await response.json();
  if (!isLoginResponse(body)) {
    throw new Error("Invalid login response.");
  }

  return body;
}

export async function logoutUser(): Promise<void> {
  const response = await fetch(`${getApiUrl()}/api/v1/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new AuthError(response.status);
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const response = await fetch(`${getApiUrl()}/api/v1/auth/me`, {
    method: "GET",
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new AuthError(response.status);
  }

  const body: unknown = await response.json();
  if (!isSessionUser(body)) {
    throw new Error("Invalid current user response.");
  }

  return body;
}

export async function requestPasswordReset(email: string): Promise<void> {
  throw new Error("Function not implemented.");
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiSend<void>("POST", "/api/v1/auth/change-password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
}
