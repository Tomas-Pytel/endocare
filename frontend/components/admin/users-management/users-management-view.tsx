"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, UserPlus } from "lucide-react";
import { AppUser } from "@/types/common";
import {
  createUser,
  getUsers,
  toggleUserStatus,
  updateUser,
  type UserData,
} from "@/services/user.service";
import { ConfirmModal } from "@/components/common/confirm-modal";
import {
  UserFormData,
  NewUserFormModal,
} from "@/components/admin/users-management/new-user-form-modal";
import { UsersTable } from "@/components/admin/users-management/users-table";

export const UsersManagement = () => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState<number | null>(null);

  useEffect(() => {
    let isActive = true;

    void getUsers()
      .then((loadedUsers) => {
        if (isActive) setUsers(loadedUsers);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Nepodarilo sa načítať používateľov.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const openCreateModal = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const openEditModal = (user: AppUser) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (formData: UserFormData) => {
    const userData: Omit<UserData, "status"> = {
      given_name: formData.givenName,
      family_name: formData.familyName,
      email: formData.email,
      role: formData.role,
      license_number: formData.license || undefined,
      specialty: formData.specialty || undefined,
    };

    setActionError(null);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, userData);
      } else {
        await createUser({ ...userData, status: "active" });
      }
      setUsers(await getUsers());
      setIsModalOpen(false);
      setEditingUser(null);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Používateľa sa nepodarilo uložiť.",
      );
    }
  };

  const handleConfirmStatusChange = async () => {
    if (targetUserId === null) {
      setDeactivateModalOpen(false);
      return;
    }

    setActionError(null);
    try {
      await toggleUserStatus(targetUserId);
      setUsers(await getUsers());
      setTargetUserId(null);
      setDeactivateModalOpen(false);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Stav používateľa sa nepodarilo zmeniť.",
      );
    }
  };

  if (isLoading) {
    return <p role="status">Načítavam používateľov…</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3" role="alert">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="px-3 py-2 text-xs font-medium text-white bg-primary rounded-md cursor-pointer"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-danger"
        >
          {actionError}
        </p>
      )}
      <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                Správa používateľov a prístupových rolí
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Riadenie účtov, licenčných čísel a oprávnení v súlade s IEC
              81001-5-1 a GDPR
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Nový používateľ</span>
          </button>
        </div>
      </div>

      <UsersTable
        users={users}
        onEdit={openEditModal}
        onToggleStatus={(userId) => {
          setTargetUserId(userId);
          setDeactivateModalOpen(true);
        }}
      />

      <NewUserFormModal
        isOpen={isModalOpen}
        user={editingUser}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveUser}
      />

      <ConfirmModal
        isOpen={deactivateModalOpen}
        title="Deaktivácia používateľského účtu"
        message="Používateľ sa nebude môcť prihlásiť. Údaje o ňom zostanú zachované pre zachovanie integrity auditnej stopy. Deaktivovať účet?"
        confirmLabel="Áno, deaktivovať"
        cancelLabel="Ponechať aktívny"
        isDestructive={true}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          setDeactivateModalOpen(false);
          setTargetUserId(null);
        }}
      />
    </div>
  );
};
