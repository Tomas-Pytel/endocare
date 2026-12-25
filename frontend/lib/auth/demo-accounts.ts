export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

// Public synthetic accounts from the database seed.
export const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Lekár", email: "doctor1@endocare.local", password: "Test123!" },
  { label: "Sestra", email: "nurse@endocare.local", password: "Test123!" },
  {
    label: "Recepcia",
    email: "reception@endocare.local",
    password: "Test123!",
  },
  { label: "Admin", email: "admin@endocare.local", password: "Admin123!" },
];
