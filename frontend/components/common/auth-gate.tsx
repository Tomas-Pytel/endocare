"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logoutUser } from "@/services/auth.service";
import type { SessionUser } from "@/types/auth";

type AuthGateState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "authenticated"; user: SessionUser };

const SessionUserContext = createContext<SessionUser | undefined>(undefined);

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AuthGateState>({ status: "loading" });
  const requestRef = useRef<{
    attempt: number;
    promise: ReturnType<typeof getCurrentUser>;
  } | null>(null);

  useEffect(() => {
    let active = true;

    const request =
      requestRef.current?.attempt === attempt
        ? requestRef.current.promise
        : getCurrentUser();
    requestRef.current = { attempt, promise: request };

    void request
      .then(async (user) => {
        if (!active) return;

        if (user === null) {
          try {
            await logoutUser();
          } catch {
            // Logout can fail for an invalid token; the user still needs to be redirected.
          }

          if (active) router.replace("/prihlasenie");
          return;
        }

        setState({ status: "authenticated", user });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });

    return () => {
      active = false;
    };
  }, [attempt, router]);

  if (state.status === "loading") {
    return <p aria-live="polite">Načítavam…</p>;
  }

  if (state.status === "error") {
    return (
      <div role="alert">
        <p>Nepodarilo sa načítať prihláseného používateľa.</p>
        <button
          type="button"
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((current) => current + 1);
          }}
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  return (
    <SessionUserContext.Provider value={state.user}>
      {children}
    </SessionUserContext.Provider>
  );
}

export function useSessionUser(): SessionUser {
  const user = useContext(SessionUserContext);
  if (user === undefined) {
    throw new Error("useSessionUser musí byť použitý v rámci AuthGate.");
  }
  return user;
}
