import { Edit, KeyRound, UserCheck, UserX } from "lucide-react";
import { AppUser } from "@/types/common";
import { formatDateTime, getRoleLabel } from "../../../utils/formatters";

interface UsersTableProps {
  users: AppUser[];
  currentUserId: number | null;
  onEdit: (user: AppUser) => void;
  onToggleStatus: (user: AppUser) => void;
  onResetPassword: (user: AppUser) => void;
}

const getRoleClasses = (role: AppUser["role"]) => {
  switch (role) {
    case "DOCTOR":
      return "bg-[#CCFBF1] text-[#0F766E] border-[#0F766E]/30";
    case "NURSE":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "ADMIN":
      return "bg-purple-50 text-purple-700 border-purple-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
};

export const UsersTable = ({
  users,
  currentUserId,
  onEdit,
  onToggleStatus,
  onResetPassword,
}: UsersTableProps) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-background text-muted border-b border-border">
            <th className="py-3 px-4 font-semibold">Používateľ</th>
            <th className="py-3 px-4 font-semibold">E-mail</th>
            <th className="py-3 px-4 font-semibold">Rola</th>
            <th className="py-3 px-4 font-semibold">Špecializácia</th>
            <th className="py-3 px-4 font-semibold">Číslo licencie</th>
            <th className="py-3 px-4 font-semibold">Stav účtu</th>
            <th className="py-3 px-4 font-semibold">Posledné prihlásenie</th>
            <th className="py-3 px-4 font-semibold text-right">Akcie</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {users.map((user) => {
            const isActive = user.status === "active";
            const isSelf = user.id === currentUserId;

            return (
              <tr
                key={user.id}
                className="hover:bg-background transition-colors"
              >
                <td className="py-3 px-4 font-semibold text-foreground">
                  {user.given_name} {user.family_name}
                </td>
                <td className="py-3 px-4 font-mono text-muted">{user.email}</td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getRoleClasses(
                      user.role,
                    )}`}
                  >
                    {getRoleLabel(user.role)}
                  </span>
                </td>
                <td className="py-3 px-4 text-muted">
                  {user.specialty || "-"}
                </td>
                <td className="py-3 px-4 font-mono text-muted">
                  {user.license_number || "-"}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? "bg-emerald-600" : "bg-rose-600"
                      }`}
                    />
                    {isActive ? "Aktívny" : "Deaktivovaný"}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-muted tabular-nums">
                  {formatDateTime(user.last_login_at)}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(user)}
                      className="p-1.5 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded cursor-pointer"
                      title="Upraviť používateľa"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(user)}
                          className={`p-1.5 rounded border cursor-pointer ${
                            isActive
                              ? "text-rose-600 hover:bg-rose-50 border-rose-200"
                              : "text-emerald-600 hover:bg-emerald-50 border-emerald-200"
                          }`}
                          title={
                            isActive
                              ? "Deaktivovať používateľa"
                              : "Aktivovať používateľa"
                          }
                        >
                          {isActive ? (
                            <UserX className="w-3.5 h-3.5" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onResetPassword(user)}
                          className="p-1.5 text-amber-700 hover:bg-amber-50 border border-amber-200 rounded cursor-pointer"
                          title="Resetovať heslo"
                          aria-label="Resetovať heslo"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
