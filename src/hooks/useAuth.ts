"use client";

import { useCallback, useEffect, useMemo } from "react";
import { authClient } from "@/lib/auth-client";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
  avatar?: string | null;
  role?: string;
}

export function useAuth() {
  const { data: session, isPending, error, refetch } = authClient.useSession();

  // Re-check the cookie when the tab regains focus. Never delete local state
  // on a failed/aborted request: a single network blip used to look like a
  // full logout.
  useEffect(() => {
    const refresh = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      void Promise.resolve(refetch()).catch(() => {});
    };

    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refetch]);

  const sessionUser = session?.user ?? null;
  const user = useMemo(() => {
    return sessionUser
      ? ({ ...sessionUser, avatar: sessionUser.image } as AuthUser)
      : null;
  }, [sessionUser]);
  const loading = isPending;

  const login = useCallback((provider: "google" | "discord" = "google") => {
    sessionStorage.setItem("returnUrl", window.location.pathname);
    authClient.signIn.social({ provider, callbackURL: window.location.origin });
  }, []);

  const logout = useCallback(async () => {
    await authClient.signOut();
  }, []);

  return { user, loading, error, login, logout };
}
