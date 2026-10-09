import type { UserRole } from "@/types/auth";

const HOME_PATHS: Record<UserRole, string> = {
  admin: "/pouzivatelia",
  doctor: "/cakaren",
  nurse: "/cakaren",
  reception: "/cakaren",
};

export function getHomePath(role: UserRole): string {
  return HOME_PATHS[role];
}
