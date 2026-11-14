export interface ICD10 {
  id: number;
  code: string;
  display_sk: string;
  dual_coding_mark: "†" | "*" | "!" | null;
}

export interface Drug {
  id: number;
  sukl_code: string;
  name: string;
  supplement: string | null;
  atc_code: string | null;
  active_substance: string | null;
  strength: string | null;
  is_active: boolean;
}
