"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Patient, InsurerCode } from "@/types/common";
import { X } from "lucide-react";
import {
  TextField,
  Select,
  MenuItem,
  Checkbox,
  Button,
  FormControlLabel,
} from "@mui/material";
import { NewPatientFormValues, patientSchema } from "@/schemas/patient.schema";

type PatientFormData = Omit<Patient, "id" | "version" | "created_at">;

interface PatientFormModalProps {
  patient: Patient | null;
  onClose: () => void;
  onSave: (patient: PatientFormData) => void;
}

const baseInputSx = {
  "& .MuiOutlinedInput-root": {
    fontSize: "0.75rem",
    borderRadius: "0.375rem",
    backgroundColor: "white",
    "& fieldset": { borderColor: "#E2E8F0", borderWidth: "1px" },
    "&:hover fieldset": { borderColor: "#E2E8F0" },
    "&.Mui-focused fieldset": {
      borderWidth: "2px",
      borderColor: "rgba(15, 118, 110, 0.4)",
    },
  },
  "& .MuiOutlinedInput-input": { padding: "8px" },
};

const selectSx = {
  fontSize: "0.75rem",
  borderRadius: "0.375rem",
  backgroundColor: "white",
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "#E2E8F0",
    borderWidth: "1px",
  },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#E2E8F0" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderWidth: "2px",
    borderColor: "rgba(15, 118, 110, 0.4)",
  },
  "& .MuiSelect-select": { padding: "8px" },
};

const checkboxSx = {
  color: "#E2E8F0",
  padding: "4px",
  "&.Mui-checked": { color: "#0F766E" },
};

export const PatientFormModal = ({
  patient,
  onClose,
  onSave,
}: PatientFormModalProps) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      given_name: patient?.given_name ?? "",
      family_name: patient?.family_name ?? "",
      birth_date: patient?.birth_date ?? "",
      sex: patient?.sex ?? "female",
      rc: patient?.rc ?? "",
      insurer_code: (patient?.insurer_code ?? "24") as "24" | "25" | "27",
      phone: patient?.phone ?? "",
      email: patient?.email ?? "",
      street: patient?.address?.street ?? "",
      city: patient?.address?.city ?? "",
      postal_code: patient?.address?.postal_code ?? "",
      consentDataProcessing: patient?.consents.data_processing.granted ?? true,
      consentEzdravie: patient?.consents.ezdravie_share.granted ?? true,
      consentResearch: patient?.consents.research.granted ?? false,
    },
  });

  // Extract the first error message just like the original logic
  const formError = Object.values(errors)[0]?.message;

  const onSubmit = (data: NewPatientFormValues) => {
    const parsedData = patientSchema.parse(data);
    const todayStr = new Date().toISOString().split("T")[0];

    onSave({
      given_name: parsedData.given_name,
      family_name: parsedData.family_name,
      birth_date: parsedData.birth_date,
      sex: parsedData.sex as Patient["sex"],
      insurer_code: parsedData.insurer_code as InsurerCode,
      rc: parsedData.rc,
      phone: parsedData.phone || undefined,
      email: parsedData.email || undefined,
      address: {
        street: parsedData.street,
        city: parsedData.city,
        postal_code: parsedData.postal_code,
        country: "Slovenská republika",
      },
      active: patient?.active ?? true,
      consents: {
        treatment: patient?.consents.treatment ?? {
          granted: true,
          date: todayStr,
        },
        data_processing: {
          granted: parsedData.consentDataProcessing,
          date: parsedData.consentDataProcessing
            ? patient?.consents.data_processing.date || todayStr
            : "",
        },
        ezdravie_share: {
          granted: parsedData.consentEzdravie,
          date: parsedData.consentEzdravie
            ? patient?.consents.ezdravie_share.date || todayStr
            : "",
        },
        research: {
          granted: parsedData.consentResearch,
          date: parsedData.consentResearch
            ? patient?.consents.research.date || todayStr
            : "",
        },
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-2xl w-full p-6 my-8 animate-in fade-in">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <h3 className="text-base font-bold text-foreground">
            {patient ? "Úprava údajov pacienta" : "Nový pacient"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md">
            {formError as string}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              1. Základné identifikačné údaje
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Meno <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="given_name"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="Jana"
                      fullWidth
                      sx={baseInputSx}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Priezvisko <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="family_name"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="Kováčová"
                      fullWidth
                      sx={baseInputSx}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Dátum narodenia <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="birth_date"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="date"
                      fullWidth
                      sx={baseInputSx}
                      slotProps={{ htmlInput: { className: "font-mono" } }}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Pohlavie <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="sex"
                  control={control}
                  render={({ field }) => (
                    <Select {...field} fullWidth sx={selectSx}>
                      <MenuItem value="female" sx={{ fontSize: "0.75rem" }}>
                        Žena
                      </MenuItem>
                      <MenuItem value="male" sx={{ fontSize: "0.75rem" }}>
                        Muž
                      </MenuItem>
                      <MenuItem value="other" sx={{ fontSize: "0.75rem" }}>
                        Iné
                      </MenuItem>
                      <MenuItem value="unknown" sx={{ fontSize: "0.75rem" }}>
                        Nezistené
                      </MenuItem>
                    </Select>
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Rodné číslo (formát XXXXXX/XXXX){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="rc"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="850515/7841"
                      fullWidth
                      sx={baseInputSx}
                      slotProps={{ htmlInput: { className: "font-mono" } }}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Zdravotná poisťovňa <span className="text-rose-500">*</span>
                </label>
                <Controller
                  name="insurer_code"
                  control={control}
                  render={({ field }) => (
                    <Select {...field} fullWidth sx={selectSx}>
                      <MenuItem value="24" sx={{ fontSize: "0.75rem" }}>
                        Dôvera (24)
                      </MenuItem>
                      <MenuItem value="25" sx={{ fontSize: "0.75rem" }}>
                        VšZP (25)
                      </MenuItem>
                      <MenuItem value="27" sx={{ fontSize: "0.75rem" }}>
                        Union (27)
                      </MenuItem>
                    </Select>
                  )}
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              2. Kontaktné údaje a adresa trvalého bydliska
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Telefónne číslo
                </label>
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="+421 905 123 456"
                      fullWidth
                      sx={baseInputSx}
                      slotProps={{ htmlInput: { className: "font-mono" } }}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  E-mailová adresa
                </label>
                <Controller
                  name="email"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="email"
                      placeholder="pacient@priklad.sk"
                      fullWidth
                      sx={baseInputSx}
                    />
                  )}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-foreground mb-1">
                  Ulica a číslo
                </label>
                <Controller
                  name="street"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="Hlavná 42"
                      fullWidth
                      sx={baseInputSx}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Mesto / obec
                </label>
                <Controller
                  name="city"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="Bratislava"
                      fullWidth
                      sx={baseInputSx}
                    />
                  )}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  PSČ
                </label>
                <Controller
                  name="postal_code"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      placeholder="811 01"
                      fullWidth
                      sx={baseInputSx}
                      slotProps={{ htmlInput: { className: "font-mono" } }}
                    />
                  )}
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              3. Súhlasy (GDPR, zákon č. 153/2013 Z. z. a EHDS)
            </h4>
            <div className="space-y-2 bg-background p-3 rounded-md border border-border text-xs">
              <Controller
                name="consentDataProcessing"
                control={control}
                render={({ field: { value, ...field } }) => (
                  <FormControlLabel
                    control={
                      <Checkbox {...field} checked={value} sx={checkboxSx} />
                    }
                    label={
                      <span className="text-foreground font-medium text-xs">
                        Súhlas so spracovaním osobných a zdravotných údajov pre
                        potreby ambulancie *
                      </span>
                    }
                    sx={{ margin: 0, gap: "8px", display: "flex" }}
                  />
                )}
              />
              <Controller
                name="consentEzdravie"
                control={control}
                render={({ field: { value, ...field } }) => (
                  <FormControlLabel
                    control={
                      <Checkbox {...field} checked={value} sx={checkboxSx} />
                    }
                    label={
                      <span className="text-foreground text-xs">
                        Súhlas so zdieľaním zdravotnej dokumentácie do Národného
                        portálu eZdravie
                      </span>
                    }
                    sx={{ margin: 0, gap: "8px", display: "flex" }}
                  />
                )}
              />
              <Controller
                name="consentResearch"
                control={control}
                render={({ field: { value, ...field } }) => (
                  <FormControlLabel
                    control={
                      <Checkbox {...field} checked={value} sx={checkboxSx} />
                    }
                    label={
                      <span className="text-foreground text-xs">
                        Súhlas s využitím anonymizovaných dát pre klinický
                        výskum a štatistiky
                      </span>
                    }
                    sx={{ margin: 0, gap: "8px", display: "flex" }}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
            <Button
              onClick={onClose}
              variant="outlined"
              sx={{
                color: "#334155",
                borderColor: "#E2E8F0",
                textTransform: "none",
                fontSize: "0.75rem",
                fontWeight: 500,
                padding: "8px 16px",
                borderRadius: "0.375rem",
                boxShadow: "none",
                "&:hover": {
                  backgroundColor: "#F8FAFC",
                  borderColor: "#E2E8F0",
                  boxShadow: "none",
                },
              }}
            >
              Zrušiť
            </Button>
            <Button
              type="submit"
              variant="contained"
              sx={{
                backgroundColor: "#0F766E",
                color: "white",
                textTransform: "none",
                fontSize: "0.75rem",
                fontWeight: 600,
                padding: "8px 16px",
                borderRadius: "0.375rem",
                boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
                "&:hover": {
                  backgroundColor: "rgba(15, 118, 110, 0.9)",
                  boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
                },
              }}
            >
              {patient ? "Uložiť zmeny" : "Vytvoriť pacienta"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
