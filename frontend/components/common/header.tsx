"use client";

import { useState } from "react";
import { getRoleLabel } from "@/utils/formatters";
import { Activity, KeyRound, LogOut } from "lucide-react";
import { getSectionTitle } from "@/utils/navigation";
import { usePathname } from "next/navigation";
import { AppSection } from "@/types/navigation";
import { useSessionUser } from "@/components/common/auth-gate";
import { logoutUser } from "@/services/auth.service";
import { ChangePasswordModal } from "@/components/common/change-password-modal";

export const Header = () => {
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const currentUser = useSessionUser();
  const activeSection: AppSection = usePathname()!.split("/")[1] as AppSection;

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // Redirect even when the logout request fails.
    }
    window.location.replace("/prihlasenie");
  };
  const initials = currentUser.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="h-16 bg-white border-b border-border px-6 flex items-center justify-between shrink-0 z-30 sticky top-0">
      {/** Brand & Section Title */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-base shadow-xs">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-primary tracking-tight text-lg block leading-none">
              EndoCare
            </span>
            <span className="text-[10px] text-muted font-medium tracking-wider uppercase block mt-0.5">
              Ambulantný IS
            </span>
          </div>
        </div>

        <div className="h-6 w-px bg-border" />

        {/** Current Page Indicator in Navbar */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider hidden md:inline">
            Modul:
          </span>
          <div className="flex items-center gap-2 bg-primary-light text-primary border border-primary/25 px-3 py-1.5 rounded-lg shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
            <span className="text-xs font-bold tracking-tight text-primary whitespace-nowrap">
              {getSectionTitle(activeSection, currentUser.role)}
            </span>
          </div>
        </div>
      </div>

      {/** User, Role & Actions */}
      <div className="flex items-center gap-3">
        {/** Current User Badge */}
        <div className="hidden md:flex items-center gap-2 pl-2">
          <div className="w-8 h-8 rounded-full bg-primary-light text-primary flex items-center justify-center font-semibold text-xs border border-primary/20">
            {initials}
          </div>
          <div className="text-left text-xs">
            <div className="font-semibold text-foreground leading-tight">
              {currentUser.name}
            </div>
            <div className="text-[11px] text-muted flex items-center gap-1">
              <span>{getRoleLabel(currentUser.role)}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPasswordModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
          title="Zmeniť heslo"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Zmeniť heslo</span>
        </button>

        {/** Logout */}
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-danger hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
          title="Odhlásiť sa zo systému"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Odhlásiť</span>
        </button>
      </div>
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </header>
  );
};
