"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/lib/api";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/schemas/auth.schema";
import { changePassword } from "@/services/auth.service";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal = ({
  isOpen,
  onClose,
}: ChangePasswordModalProps) => {
  if (!isOpen) return null;

  return <ChangePasswordModalContent onClose={onClose} />;
};

const ChangePasswordModalContent = ({
  onClose,
}: Pick<ChangePasswordModalProps, "onClose">) => {
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setError(null);
    try {
      await changePassword(values.current_password, values.new_password);
      setIsSuccess(true);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 400) {
        setError("Súčasné heslo nie je správne.");
      } else if (
        requestError instanceof ApiError &&
        requestError.status === 403
      ) {
        setError("Zmena hesla je v ukážke vypnutá.");
      } else if (
        requestError instanceof ApiError &&
        requestError.status === 429
      ) {
        setError("Príliš veľa pokusov. Skúste to znova o minútu.");
      } else {
        setError("Heslo sa nepodarilo zmeniť.");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-lg w-full p-6 animate-in fade-in">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <h3 className="text-base font-bold text-foreground">
            Zmena hesla
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer disabled:opacity-50"
            aria-label="Zavrieť"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="space-y-4 text-xs">
            <p>Heslo bolo úspešne zmenené.</p>
            <div className="flex items-center justify-end pt-4 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer"
              >
                Zavrieť
              </button>
            </div>
          </div>
        ) : (
          <>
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
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4 text-xs"
            >
              <div>
                <label
                  htmlFor="current_password"
                  className="block font-medium text-foreground mb-1"
                >
                  Súčasné heslo <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="current_password"
                    type={showCurrentPassword ? "text" : "password"}
                    autoComplete="current-password"
                    {...register("current_password")}
                    aria-invalid={!!errors.current_password}
                    className="w-full text-xs rounded-md border border-border py-2 pl-2 pr-9 focus:ring-2 focus:ring-[#0F766E]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((v) => !v)}
                    aria-label={
                      showCurrentPassword
                        ? "Skryť súčasné heslo"
                        : "Zobraziť súčasné heslo"
                    }
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.current_password && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.current_password.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="new_password"
                  className="block font-medium text-foreground mb-1"
                >
                  Nové heslo <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="new_password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    {...register("new_password")}
                    aria-invalid={!!errors.new_password}
                    className="w-full text-xs rounded-md border border-border py-2 pl-2 pr-9 focus:ring-2 focus:ring-[#0F766E]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={
                      showNewPassword ? "Skryť nové heslo" : "Zobraziť nové heslo"
                    }
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.new_password && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.new_password.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm_password"
                  className="block font-medium text-foreground mb-1"
                >
                  Potvrdenie nového hesla{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="confirm_password"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  {...register("confirm_password")}
                  aria-invalid={!!errors.confirm_password}
                  className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
                />
                {errors.confirm_password && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.confirm_password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Zrušiť
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Mením heslo…" : "Zmeniť heslo"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
