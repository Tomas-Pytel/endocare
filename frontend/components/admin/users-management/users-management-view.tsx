"use client";

import { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, UserPlus, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { AppUser } from "@/types/user";
import {
  createUser,
  getUsers,
  resetUserPassword,
  setUserStatus,
  updateUser,
  type UserRequest,
} from "@/services/user.service";
import { ConfirmModal } from "@/components/common/confirm-modal";
import {
  NewUserFormModal,
} from "@/components/admin/users-management/new-user-form-modal";
import type { UserFormValues } from "@/schemas/user.schema";
import { UsersTable } from "@/components/admin/users-management/users-table";
import { useSessionUser } from "@/components/common/auth-gate";

type PendingAction =
  | { type: "status"; user: AppUser }
  | { type: "reset-password"; user: AppUser };

interface RevealedPassword {
  name: string;
  password: string;
}

export const UsersManagement = () => {
  const sessionUser = useSessionUser();
  const sessionUserId = Number(sessionUser.id);
  const currentUserId = Number.isFinite(sessionUserId) ? sessionUserId : null;
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [revealedPassword, setRevealedPassword] =
    useState<RevealedPassword | null>(null);

  useEffect(() => {
    let isActive = true;

    void getUsers()
      .then((loadedUsers) => {
        if (isActive) setUsers(loadedUsers);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof ApiError && error.status === 403
            ? "Na zobrazenie používateľov nemáte oprávnenie."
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
    setFormError(null);
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const openEditModal = (user: AppUser) => {
    setFormError(null);
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (formData: UserFormValues) => {
    setFormError(null);
    const isHealthcareRole =
      formData.role === "DOCTOR" || formData.role === "NURSE";
    const userData: UserRequest = {
      given_name: formData.given_name,
      family_name: formData.family_name,
      email: formData.email,
      role: formData.role,
      license_number: isHealthcareRole ? formData.license_number || null : null,
      specialty: isHealthcareRole ? formData.specialty || null : null,
    };

    try {
      if (editingUser) {
        await updateUser(editingUser.id, userData);
      } else {
        const result = await createUser(userData);
        setRevealedPassword({
          name: `${result.user.given_name} ${result.user.family_name}`,
          password: result.initial_password,
        });
      }
      setUsers(await getUsers());
      setIsModalOpen(false);
      setEditingUser(null);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Používateľa sa nepodarilo uložiť.",
      );
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;

    setActionError(null);
    try {
      if (pendingAction.type === "status") {
        await setUserStatus(
          pendingAction.user.id,
          pendingAction.user.status === "active" ? "disabled" : "active",
        );
      } else {
        const password = await resetUserPassword(pendingAction.user.id);
        setRevealedPassword({
          name: `${pendingAction.user.given_name} ${pendingAction.user.family_name}`,
          password,
        });
      }
      setUsers(await getUsers());
      setPendingAction(null);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Akciu sa nepodarilo vykonať.",
      );
      setPendingAction(null);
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

  const isDeactivation =
    pendingAction?.type === "status" &&
    pendingAction.user.status === "active";
  const isStatusAction = pendingAction?.type === "status";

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

      {revealedPassword && (
        <div className="p-3 bg-amber-50 rounded-md border border-amber-200">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" />
                <span>Heslo pre používateľa {revealedPassword.name}:</span>
              </div>
              <div className="font-mono font-bold text-sm text-foreground bg-white p-2 rounded border border-amber-300">
                {revealedPassword.password}
              </div>
              <div className="text-[10px] text-amber-800 mt-1">
                Heslo odovzdajte používateľovi. Zobrazí sa iba raz.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRevealedPassword(null)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-amber-900 border border-amber-300 rounded hover:bg-amber-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Skryť
            </button>
          </div>
        </div>
      )}

      <UsersTable
        users={users}
        currentUserId={currentUserId}
        onEdit={openEditModal}
        onToggleStatus={(user) => setPendingAction({ type: "status", user })}
        onResetPassword={(user) =>
          setPendingAction({ type: "reset-password", user })
        }
      />

      <NewUserFormModal
        isOpen={isModalOpen}
        user={editingUser}
        isSelf={editingUser?.id === currentUserId}
        error={formError}
        onClose={() => {
          setFormError(null);
          setIsModalOpen(false);
        }}
        onSave={handleSaveUser}
      />

      <ConfirmModal
        isOpen={pendingAction !== null}
        title={
          pendingAction?.type === "reset-password"
            ? "Resetovať heslo používateľa?"
            : isDeactivation
              ? "Deaktivácia používateľského účtu"
              : "Aktivácia používateľského účtu"
        }
        message={
          pendingAction?.type === "reset-password"
            ? "Pôvodné heslo prestane platiť."
            : isDeactivation
              ? "Používateľ sa nebude môcť prihlásiť. Údaje o ňom zostanú zachované pre zachovanie integrity auditnej stopy. Deaktivovať účet?"
              : "Používateľ sa bude môcť opäť prihlásiť. Aktivovať účet?"
        }
        confirmLabel={
          pendingAction?.type === "reset-password"
            ? "Resetovať heslo"
            : isDeactivation
              ? "Áno, deaktivovať"
              : "Áno, aktivovať"
        }
        cancelLabel="Zrušiť"
        isDestructive={isStatusAction ? isDeactivation : true}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};
