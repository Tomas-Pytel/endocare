export interface ICD10 {
  id: number;
  code: string;
  display_sk: string;
}

export interface Drug {
  id: number;
  sukl_code: string;
  name: string;
  atc_code: string | null;
  active_substance: string | null;
  strength: string | null;
}
