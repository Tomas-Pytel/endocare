import { Suspense } from "react";
import { VitalsForm } from "@/components/nurse/vitals-form";

export default function VitalyPage() {
  return (
    <Suspense
      fallback={
        <p className="text-xs text-muted" role="status">
          Načítavam…
        </p>
      }
    >
      <VitalsForm />
    </Suspense>
  );
}
