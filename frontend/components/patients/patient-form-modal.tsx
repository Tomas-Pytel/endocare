"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Patient } from "@/types/patient";
import type {
  CreatePatientRequest,
  PatientRequest,
} from "@/services/patient.service";
import { X } from "lucide-react";
import { z } from "zod";
import {
  TextField,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import {
  createPatientSchema,
  NewPatientFormValues,
  patientSchema,
} from "@/schemas/patient.schema";

export type PatientFormSubmission =
  | { editingPatient: Patient; data: PatientRequest }
  | { editingPatient: null; data: CreatePatientRequest };

interface PatientFormModalProps {
  patient: Patient | null;
  error?: string | null;
  onClose: () => void;
  onSave: (submission: PatientFormSubmission) => void;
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
  error,
  onClose,
  onSave,
}: PatientFormModalProps) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<
    NewPatientFormValues,
    unknown,
    z.output<typeof patientSchema>
  >({
      resolver: zodResolver(patient ? patientSchema : createPatientSchema),
    defaultValues: {
      given_name: patient?.given_name ?? "",
      family_name: patient?.family_name ?? "",
      birth_date: patient?.birth_date ?? "",
      sex: patient?.sex ?? "female",
      birth_number: patient?.birth_number ?? "",
      insurer_code: patient ? patient.insurer_code ?? "" : "24",
      phone: patient?.phone ?? "",
      email: patient?.email ?? "",
      street: patient?.address?.street ?? "",
      city: patient?.address?.city ?? "",
      postal_code: patient?.address?.postal_code ?? "",
      consentDataProcessing:
        patient?.consents.some(
          (consent) => consent.scope === "data_processing",
        ) ?? true,
      consentEzdravie:
        patient?.consents.some(
          (consent) => consent.scope === "ezdravie_share",
        ) ?? true,
      consentResearch:
        patient?.consents.some((consent) => consent.scope === "research") ??
        false,
    },
  });

  // Extract the first error message just like the original logic
  const formError = Object.values(errors)[0]?.message;

  const onSubmit = (parsedData: z.output<typeof patientSchema>) => {
    const street = parsedData.street || null;
    const city = parsedData.city || null;
    const postalCode = parsedData.postal_code || null;
    const patientRequest: PatientRequest = {
      given_name: parsedData.given_name,
      family_name: parsedData.family_name,
      birth_date: parsedData.birth_date,
      sex: parsedData.sex,
      birth_number: parsedData.birth_number ?? null,
      insurer_code: parsedData.insurer_code ?? null,
      phone: parsedData.phone || null,
      email: parsedData.email || null,
      address:
        street || city || postalCode
          ? {
              street,
              city,
              postal_code: postalCode,
              country: "Slovenská republika",
            }
          : null,
    };

    if (patient) {
      onSave({ editingPatient: patient, data: patientRequest });
      return;
    }

    const consentScopes: CreatePatientRequest["consent_scopes"] = ["treatment"];
    if (parsedData.consentDataProcessing) {
      consentScopes.push("data_processing");
    }
    if (parsedData.consentEzdravie) {
      consentScopes.push("ezdravie_share");
    }
    if (parsedData.consentResearch) {
      consentScopes.push("research");
    }

    onSave({
      editingPatient: null,
      data: {
        ...patientRequest,
        consent_scopes: consentScopes,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-2xl w-full p-6 my-8 animate-in fade-in">
        {/** Modal Header */}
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

        {/** Form Validation Error */}
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md">
            {formError as string}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-4 p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md">
            {error}
          </div>
        )}

        {/** Patient Information Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/** Identification Details */}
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
                  Rodné číslo (formát XXXXXX/XXXX)
                </label>
                <Controller
                  name="birth_number"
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
                  Zdravotná poisťovňa
                </label>
                <Controller
                  name="insurer_code"
                  control={control}
                  render={({ field }) => (
                    <Select {...field} fullWidth sx={selectSx}>
                      <MenuItem value="" sx={{ fontSize: "0.75rem" }}>
                        Samoplatca
                      </MenuItem>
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

          {/** Contact Details and Address */}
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

          {/** Patient Consents */}
          {!patient && (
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
                          Súhlas so spracovaním osobných a zdravotných údajov
                          pre potreby ambulancie *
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
                          Súhlas so zdieľaním zdravotnej dokumentácie do
                          Národného portálu eZdravie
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
          )}

          {/** Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer"
            >
              {patient ? "Uložiť zmeny" : "Vytvoriť pacienta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
