import { AppUser } from "@/types/common";
import { Doctor } from "@/types/common";
import { apiGet } from "@/lib/api";
import { signedUser, users as initialUsers } from "@/mock/data";

export type UserData = Omit<AppUser, "id">;

let users = [...initialUsers];

export async function getUsers(): Promise<AppUser[]> {
  return [...users];
}

export async function getDoctors(): Promise<Doctor[]> {
  return apiGet<Doctor[]>("/api/v1/users/doctors");
}

export async function getCurrentUser(): Promise<AppUser> {
  return signedUser;
}

export async function createUser(userData: UserData): Promise<AppUser> {
  if (users.some((user) => user.email.toLowerCase() === userData.email.toLowerCase())) {
    throw new Error("Používateľ s touto e-mailovou adresou už existuje.");
  }

  const newUser: AppUser = {
    ...userData,
    id: Math.max(...users.map((user) => user.id), 0) + 1,
  };
  users = [...users, newUser];
  return newUser;
}

export async function updateUser(
  userId: number,
  userData: Partial<UserData>,
): Promise<AppUser> {
  const existingUser = users.find((user) => user.id === userId);
  if (!existingUser) {
    throw new Error("Používateľ sa nenašiel.");
  }

  if (
    userData.email &&
    users.some(
      (user) =>
        user.id !== userId &&
        user.email.toLowerCase() === userData.email?.toLowerCase(),
    )
  ) {
    throw new Error("Používateľ s touto e-mailovou adresou už existuje.");
  }

  const updatedUser = { ...existingUser, ...userData };
  users = users.map((user) => (user.id === userId ? updatedUser : user));
  return updatedUser;
}

export async function toggleUserStatus(userId: number): Promise<AppUser> {
  const existingUser = users.find((user) => user.id === userId);
  if (!existingUser) {
    throw new Error("Používateľ sa nenašiel.");
  }

  const updatedUser: AppUser = {
    ...existingUser,
    status: existingUser.status === "active" ? "disabled" : "active",
  };
  users = users.map((user) => (user.id === userId ? updatedUser : user));
  return updatedUser;
}
