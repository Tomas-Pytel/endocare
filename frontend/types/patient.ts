export type InsurerCode = "24" | "25" | "27"; // 24 = Dôvera, 25 = VšZP, 27 = Union

export type ConsentScope =
  | "treatment"
  | "data_processing"
  | "ezdravie_share"
  | "research";

export interface PatientConsent {
  scope: ConsentScope;
  granted_at: string;
}

export interface PatientAddress {
  street: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
}

export interface PatientSummary {
  given_name: string;
  family_name: string;
  birth_number: string | null;
  birth_date: string;
}

export interface Patient {
  id: number;
  birth_number: string | null;
  given_name: string;
  family_name: string;
  birth_date: string;
  sex: "male" | "female" | "other" | "unknown";
  insurer_code: InsurerCode | null;
  phone: string | null;
  email: string | null;
  address: PatientAddress | null;
  consents: PatientConsent[];
  active: boolean;
  created_at: string;
}

export interface PatientListResponse {
  items: Patient[];
  total_count: number;
}
