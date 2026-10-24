"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { AppUser } from "@/types/common";
import { UserFormValues, userSchema } from "@/schemas/user.schema";
import { getRoleLabel } from "@/utils/formatters";

interface NewUserFormModalProps {
  isOpen: boolean;
  user: AppUser | null;
  isSelf: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (values: UserFormValues) => Promise<void>;
}

export const NewUserFormModal = ({
  isOpen,
  user,
  isSelf,
  error,
  onClose,
  onSave,
}: NewUserFormModalProps) => {
  if (!isOpen) return null;

  return (
    <UserFormModalContent
      key={user?.id ?? "new"}
      user={user}
      isSelf={isSelf}
      error={error}
      onClose={onClose}
      onSave={onSave}
    />
  );
};

type UserFormModalContentProps = Omit<NewUserFormModalProps, "isOpen">;

const UserFormModalContent = ({
  user,
  isSelf,
  error,
  onClose,
  onSave,
}: UserFormModalContentProps) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      email: user?.email ?? "",
      given_name: user?.given_name ?? "",
      family_name: user?.family_name ?? "",
      role: user?.role ?? "DOCTOR",
      license_number: user?.license_number ?? "",
      specialty: user?.specialty ?? (user ? "" : "Endokrinológia"),
    },
  });
  const role = useWatch({ control, name: "role" });
  const isHealthcareRole = role === "DOCTOR" || role === "NURSE";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-lg w-full p-6 animate-in fade-in">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <h3 className="text-base font-bold text-foreground">
            {user
              ? "Úprava používateľského účtu"
              : "Vytvorenie nového používateľa"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
            aria-label="Zavrieť"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md"
          >
            {error}
          </div>
        )}

        <form
          noValidate
          onSubmit={handleSubmit(onSave)}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="given_name"
                className="block font-medium text-foreground mb-1"
              >
                Meno <span className="text-rose-500">*</span>
              </label>
              <input
                id="given_name"
                type="text"
                {...register("given_name")}
                aria-invalid={!!errors.given_name}
                placeholder="Meno"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
              />
              {errors.given_name && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.given_name.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="family_name"
                className="block font-medium text-foreground mb-1"
              >
                Priezvisko <span className="text-rose-500">*</span>
              </label>
              <input
                id="family_name"
                type="text"
                {...register("family_name")}
                aria-invalid={!!errors.family_name}
                placeholder="Priezvisko"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
              />
              {errors.family_name && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.family_name.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block font-medium text-foreground mb-1"
            >
              E-mailová adresa (prihlasovacie meno){" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              aria-invalid={!!errors.email}
              placeholder="meno@endocare.sk"
              className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
            />
            {errors.email && (
              <p className="text-[11px] text-danger mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="role"
              className="block font-medium text-foreground mb-1"
            >
              Prístupová rola <span className="text-rose-500">*</span>
            </label>
            {isSelf ? (
              <p className="w-full text-xs rounded-md border border-border p-2 bg-slate-50">
                {getRoleLabel(role)}
              </p>
            ) : (
              <select
                id="role"
                {...register("role")}
                aria-invalid={!!errors.role}
                className="w-full text-xs rounded-md border border-border p-2 bg-white focus:ring-2 focus:ring-[#0F766E]/40"
              >
                <option value="DOCTOR">
                  Lekár (prístup k vyšetreniam, kartám, diagnózam)
                </option>
                <option value="NURSE">
                  Sestra (čakáreň, vitály, žiadanky, výsledky)
                </option>
                <option value="RECEPTION">
                  Recepčná (čakáreň, pacienti, kalendár)
                </option>
                <option value="ADMIN">
                  Administrátor (používatelia, audit trail)
                </option>
              </select>
            )}
            {errors.role && (
              <p className="text-[11px] text-danger mt-1">
                {errors.role.message}
              </p>
            )}
          </div>

          {isHealthcareRole && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
              <div>
                <label
                  htmlFor="license_number"
                  className="block font-medium text-foreground mb-1"
                >
                  Číslo licencie
                </label>
                <input
                  id="license_number"
                  type="text"
                  {...register("license_number")}
                  aria-invalid={!!errors.license_number}
                  placeholder="L-12345/SK"
                  className="w-full text-xs rounded-md border border-border p-2 font-mono focus:ring-2 focus:ring-[#0F766E]/40"
                />
                {errors.license_number && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.license_number.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="specialty"
                  className="block font-medium text-foreground mb-1"
                >
                  Špecializácia
                </label>
                <input
                  id="specialty"
                  type="text"
                  {...register("specialty")}
                  aria-invalid={!!errors.specialty}
                  placeholder="Endokrinológia"
                  className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
                />
                {errors.specialty && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.specialty.message}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting
                ? "Ukladám…"
                : user
                  ? "Uložiť zmeny"
                  : "Vytvoriť používateľa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
