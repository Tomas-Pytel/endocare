"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSessionUser } from "@/components/common/auth-gate";
import { canAccessSection, getHomePath } from "@/lib/auth/access";

// Skryje obsah stránky, ktorú rola nemá v navigácii.
// Dáta chráni backend ([Authorize(Roles)]); toto len zabráni zobrazeniu
// nefunkčnej stránky a zbytočným volaniam API, ktoré by skončili 403.
export function RouteAccessGuard({ children }: { children: ReactNode }) {
  const sessionUser = useSessionUser();
  const section = usePathname().split("/")[1];

  if (!canAccessSection(sessionUser.role, section)) {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        <p>Na túto stránku nemáte oprávnenie.</p>
        <Link
          href={getHomePath(sessionUser.role)}
          className="inline-block rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
        >
          Prejsť na úvodnú stránku
        </Link>
      </div>
    );
  }

  return children;
}
