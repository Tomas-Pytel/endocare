import { Suspense } from "react";
import { ActiveExamination } from "@/components/doctor/active-examination/active-examination";

export default function VysetreniePage() {
  return (
    <Suspense
      fallback={
        <p className="text-xs text-muted" role="status">
          Načítavam…
        </p>
      }
    >
      <ActiveExamination />
    </Suspense>
  );
}
