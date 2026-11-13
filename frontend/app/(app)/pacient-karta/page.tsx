import { Suspense } from "react";
import { PatientCard } from "@/components/doctor/patient-card/patient-card";

export default function PacientKartaPage() {
  return (
    <Suspense
      fallback={
        <p className="text-xs text-muted" role="status">
          Načítavam…
        </p>
      }
    >
      <PatientCard />
    </Suspense>
  );
}
