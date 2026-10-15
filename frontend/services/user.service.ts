import { AppUser } from "@/types/common";

export async function getUsers(): Promise<AppUser[]> {
  throw new Error("User API is not implemented yet.");
}

export async function getCurrentUser(): Promise<AppUser> {
  throw new Error("Current user API is not implemented yet.");
}
