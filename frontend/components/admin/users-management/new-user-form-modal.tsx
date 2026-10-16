import { FormEvent, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { AppUser } from "@/types/common";
import { RoleCode } from "@/types/auth";

export interface UserFormData {
  givenName: string;
  familyName: string;
  email: string;
  role: RoleCode;
  license: string;
  specialty: string;
}

interface NewUserFormModalProps {
  isOpen: boolean;
  user: AppUser | null;
  onClose: () => void;
  onSave: (formData: UserFormData) => void;
}

export const NewUserFormModal = ({
  isOpen,
  user,
  onClose,
  onSave,
}: NewUserFormModalProps) => {
  if (!isOpen) return null;

  return (
    <UserFormModalContent
      key={user?.id ?? "new"}
      user={user}
      onClose={onClose}
      onSave={onSave}
    />
  );
};

type UserFormModalContentProps = Omit<NewUserFormModalProps, "isOpen">;

const UserFormModalContent = ({
  user,
  onClose,
  onSave,
}: UserFormModalContentProps) => {
  const [givenName, setGivenName] = useState(user?.given_name ?? "");
  const [familyName, setFamilyName] = useState(user?.family_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<RoleCode>(user?.role ?? "DOCTOR");
  const [license, setLicense] = useState(user?.license_number ?? "");
  const [specialty, setSpecialty] = useState(
    user?.specialty ?? (user ? "" : "Endokrinológia"),
  );
  const [tempPassword] = useState(() =>
    user ? "" : `EndoCare${Math.floor(100 + Math.random() * 900)}!`,
  );
  const [formError, setFormError] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!givenName.trim() || !familyName.trim() || !email.trim()) {
      setFormError("Meno, priezvisko a e-mail sú povinné");
      return;
    }

    onSave({
      givenName: givenName.trim(),
      familyName: familyName.trim(),
      email: email.trim(),
      role,
      license: license.trim(),
      specialty: specialty.trim(),
    });
  };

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

        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-foreground mb-1">
                Meno <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={givenName}
                onChange={(event) => setGivenName(event.target.value)}
                placeholder="Meno"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
              />
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1">
                Priezvisko <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={familyName}
                onChange={(event) => setFamilyName(event.target.value)}
                placeholder="Priezvisko"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1">
              E-mailová adresa (prihlasovacie meno){" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="meno@endocare.sk"
              className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1">
              Prístupová rola <span className="text-rose-500">*</span>
            </label>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as RoleCode)}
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
          </div>

          {isHealthcareRole && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
              <div>
                <label className="block font-medium text-foreground mb-1">
                  Číslo licencie
                </label>
                <input
                  type="text"
                  value={license}
                  onChange={(event) => setLicense(event.target.value)}
                  placeholder="L-12345/SK"
                  className="w-full text-xs rounded-md border border-border p-2 font-mono focus:ring-2 focus:ring-[#0F766E]/40"
                />
              </div>
              <div>
                <label className="block font-medium text-foreground mb-1">
                  Špecializácia
                </label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(event) => setSpecialty(event.target.value)}
                  placeholder="Endokrinológia"
                  className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
                />
              </div>
            </div>
          )}

          {!user && tempPassword && (
            <div className="p-3 bg-amber-50 rounded-md border border-amber-200">
              <div className="font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" />
                <span>Vygenerované jednorazové počiatočné heslo:</span>
              </div>
              <div className="font-mono font-bold text-sm text-foreground bg-white p-2 rounded border border-amber-300">
                {tempPassword}
              </div>
              <div className="text-[10px] text-amber-800 mt-1">
                Heslo odovzdajte používateľovi. Pri prvom prihlásení bude
                vyzvaný na zmenu.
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
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer"
            >
              {user ? "Uložiť zmeny" : "Vytvoriť používateľa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
